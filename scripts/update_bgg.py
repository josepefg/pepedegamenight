import os
import json
import time
import argparse
import urllib.request
import urllib.error
import urllib.parse
import xml.etree.ElementTree as ET

from pathlib import Path
from datetime import datetime, timezone, timedelta


ROOT = Path(__file__).resolve().parents[1]

BGSTATS_PATH = ROOT / "docs/data/bgstats.json"
METADATA_PATH = ROOT / "docs/data/bgg_metadata.json"

API_URL = "https://boardgamegeek.com/xmlapi2/thing"

BATCH_SIZE = 20
REQUEST_INTERVAL = 5
REFRESH_DAYS = 30
MAX_RETRIES = 5


def load_json(path, default):
    if not path.exists():
        return default

    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)

    temp = path.with_suffix(".tmp")

    with temp.open("w", encoding="utf-8") as f:
        json.dump(
            data,
            f,
            ensure_ascii=False,
            indent=2,
            sort_keys=True
        )
        f.write("\n")

    temp.replace(path)


def extract_bgg_ids(bgstats):
    ids = set()

    for game in bgstats.get("games", []):
        try:
            bgg_id = int(game.get("bggId", 0))

            if bgg_id > 0:
                ids.add(str(bgg_id))

        except (ValueError, TypeError):
            continue

    return sorted(ids, key=int)


def needs_refresh(metadata, bgg_id, refresh):
    if bgg_id not in metadata:
        return True

    if not refresh:
        return False

    updated_at = metadata[bgg_id].get("updated_at")

    if not updated_at:
        return True

    try:
        updated = datetime.fromisoformat(updated_at)

        return (
            datetime.now(timezone.utc) - updated
            >= timedelta(days=REFRESH_DAYS)
        )

    except (ValueError, TypeError):
        return True


def fetch_batch(ids, token):
    params = urllib.parse.urlencode({
        "id": ",".join(ids),
        "stats": 1
    })

    request = urllib.request.Request(
        f"{API_URL}?{params}",
        headers={
            "Authorization": f"Bearer {token}",
            "User-Agent": "GameTimeStatistics/1.0",
            "Accept": "application/xml"
        }
    )

    for attempt in range(MAX_RETRIES):
        try:
            with urllib.request.urlopen(
                request,
                timeout=60
            ) as response:

                if response.status == 202:
                    time.sleep(10 * (attempt + 1))
                    continue

                root = ET.fromstring(response.read())

                if root.tag != "items":
                    raise ValueError("XML inesperado")

                return root

        except urllib.error.HTTPError as error:

            if error.code in (401, 403):
                raise RuntimeError(
                    "Token BGG inválido ou sem autorização."
                ) from None

            if error.code not in (
                429, 500, 502, 503, 504
            ):
                raise

        except (
            urllib.error.URLError,
            TimeoutError,
            ET.ParseError
        ):
            pass

        wait = min(120, 10 * (2 ** attempt))

        print(f"Nova tentativa em {wait}s...")
        time.sleep(wait)

    raise RuntimeError(
        f"Falha ao consultar IDs: {ids}"
    )


def get_value(item, path, default=None):
    element = item.find(path)

    if element is None:
        return default

    return element.get("value", default)


def get_number(item, path, cast=float):
    value = get_value(item, path)

    try:
        return cast(value)
    except (ValueError, TypeError):
        return None


def get_links(item, link_type):
    return sorted({
        link.get("value")
        for link in item.findall("link")
        if link.get("type") == link_type
        and link.get("value")
    })


def parse_game(item):
    ratings = item.find("statistics/ratings")

    if ratings is None:
        ratings = ET.Element("ratings")

    rank = None

    for element in ratings.findall("ranks/rank"):
        if element.get("name") == "boardgame":
            try:
                rank = int(element.get("value"))
            except (ValueError, TypeError):
                pass

    return {
        "bgg_id": int(item.get("id")),

        "name": get_value(
            item,
            "name[@type='primary']"
        ),

        "mechanics": get_links(
            item, "boardgamemechanic"
        ),

        "categories": get_links(
            item, "boardgamecategory"
        ),

        "designers": get_links(
            item, "boardgamedesigner"
        ),

        "publishers": get_links(
            item, "boardgamepublisher"
        ),

        "year_published": get_number(
            item, "yearpublished", int
        ),

        "min_players": get_number(
            item, "minplayers", int
        ),

        "max_players": get_number(
            item, "maxplayers", int
        ),

        "playing_time": get_number(
            item, "playingtime", int
        ),

        "min_playtime": get_number(
            item, "minplaytime", int
        ),

        "max_playtime": get_number(
            item, "maxplaytime", int
        ),

        "rating": get_number(
            ratings, "average"
        ),

        "bayesian_rating": get_number(
            ratings, "bayesaverage"
        ),

        "weight": get_number(
            ratings, "averageweight"
        ),

        "users_rated": get_number(
            ratings, "usersrated", int
        ),

        "rank": rank,

        "thumbnail": item.findtext("thumbnail"),

        "image": item.findtext("image"),

        "updated_at": datetime.now(
            timezone.utc
        ).isoformat()
    }


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--refresh",
        action="store_true",
        help="Atualiza metadados com mais de 30 dias."
    )

    args = parser.parse_args()

    token = os.environ.get("BGG_API_TOKEN", "").strip()

    if not token:
        raise RuntimeError(
            "Configure o secret BGG_API_TOKEN."
        )

    bgstats = load_json(BGSTATS_PATH, {})
    metadata = load_json(METADATA_PATH, {})

    ids = extract_bgg_ids(bgstats)

    pending = [
        bgg_id
        for bgg_id in ids
        if needs_refresh(
            metadata, bgg_id, args.refresh
        )
    ]

    print(f"Jogos com BGG ID: {len(ids)}")
    print(f"Jogos em cache: {len(metadata)}")
    print(f"Jogos para consultar: {len(pending)}")

    missing = set()

    for start in range(0, len(pending), BATCH_SIZE):

        batch = pending[start:start + BATCH_SIZE]

        print(f"Consultando: {', '.join(batch)}")

        root = fetch_batch(batch, token)

        returned = set()

        for item in root.findall("item"):
            game = parse_game(item)
            bgg_id = str(game["bgg_id"])

            metadata[bgg_id] = game
            returned.add(bgg_id)

            print(f"OK: {game['name']}")

        missing.update(set(batch) - returned)

        save_json(METADATA_PATH, metadata)

        time.sleep(REQUEST_INTERVAL)

    if not METADATA_PATH.exists():
        save_json(METADATA_PATH, metadata)

    if missing:
        print(
            "IDs não retornados pelo BGG:",
            ", ".join(sorted(missing))
        )

    print("Atualização concluída.")


if __name__ == "__main__":
    main()
