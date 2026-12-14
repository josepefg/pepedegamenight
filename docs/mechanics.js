
/* Load after app.js, before calling init(). */

let bggMetadata = {};
let metadataState = 'missing';

/* =========================
   METADADOS BGG
========================= */

const mechanicsFor = gid => {
  const id = sid(raw.gamesById.get(sid(gid))?.bggId);
  const values = bggMetadata[id]?.mechanics;

  return Array.isArray(values)
    ? [...new Set(
        values
          .filter(x => typeof x === 'string' && x.trim())
          .map(x => x.trim())
      )]
    : [];
};

async function loadBggMetadata() {
  try {
    const res = await fetch(
      'data/bgg_metadata.json',
      { cache: 'no-store' }
    );

    if (res.status === 404) return;

    if (!res.ok) {
      throw Error(`HTTP ${res.status}`);
    }

    const data = await res.json();

    if (
      !data ||
      typeof data !== 'object' ||
      Array.isArray(data)
    ) {
      throw Error('Formato inválido');
    }

    bggMetadata = data;
    metadataState = 'loaded';

  } catch (e) {
    metadataState = 'error';
    console.warn('BGG:', e);
  }
}

/* =========================
   OPÇÕES DOS FILTROS
========================= */

const originalOptions = buildFilterOptions;

buildFilterOptions = function () {
  originalOptions();

  const names = [
    ...new Set(
      raw.games.flatMap(g => mechanicsFor(g.id))
    )
  ].sort((a, b) => a.localeCompare(b));

  const select = el('fMechanics');

  select.replaceChildren(
    ...names.map(n => new Option(n, n))
  );

  select.disabled = !names.length;

  document
    .querySelectorAll('input[name="mechMode"]')
    .forEach(r => r.disabled = !names.length);
};

/* =========================
   FILTRO DE MECÂNICAS
========================= */

const originalApplyFilters = applyFilters;

applyFilters = function () {
  originalApplyFilters();

  const selected = [
    ...el('fMechanics').selectedOptions
  ].map(o => o.value);

  const mode = document.querySelector(
    'input[name="mechMode"]:checked'
  )?.value || 'OR';

  // Mantém o total de partidas do jogador
  // independente dos filtros de tipo e mecânica.

  if (selected.length) {
    filteredPlays = filteredPlays.filter(p => {
      const names = mechanicsFor(p.gameRefId);

      return mode === 'AND'
        ? selected.every(n => names.includes(n))
        : selected.some(n => names.includes(n));
    });
  }

  el('status').textContent =
    `Filtrado: ${filteredPlays.length} / ${raw.plays.length} partidas`;
};

/* =========================
   ABAS
========================= */

const originalActive = setActiveTab;

setActiveTab = function () {
  originalActive();

  const tabs = {
    mecanicas: 'btnMecanicas',
    mecanica_jogador: 'btnMecanicaJogador'
  };

  Object.values(tabs).forEach(id => {
    el(id).classList.remove('active');
  });

  if (tabs[view]) {
    document
      .querySelectorAll('.tabs .btn')
      .forEach(b => b.classList.remove('active'));

    el(tabs[view]).classList.add('active');
  }
};

/* =========================
   AGREGAÇÃO POR MECÂNICA
========================= */

function aggregateMechanics() {
  const result = new Map();

  for (const play of filteredPlays) {

    const gid = sid(play.gameRefId);
    const dur = durationMin(play);

    const participants = new Map();

    for (const ps of play.playerScores || []) {

      const pid = sid(ps.playerRefId);

      if (!pid) continue;

      const winner =
        ps.winner === true ||
        ps.winner === 1 ||
        ps.winner === 'true' ||
        ps.winner === '1';

      participants.set(
        pid,
        Boolean(participants.get(pid) || winner)
      );
    }

    for (const name of mechanicsFor(gid)) {

      if (!result.has(name)) {
        result.set(name, {
          name,
          partidas: 0,
          tempo: 0,
          games: new Set(),
          players: new Map()
        });
      }

      const m = result.get(name);

      m.partidas++;
      m.tempo += dur ?? 0;
      m.games.add(gid);

      for (const [pid, winner] of participants) {

        if (!m.players.has(pid)) {
          m.players.set(pid, {
            partidas: 0,
            vitorias: 0,
            tempo: 0,
            games: new Set()
          });
        }

        const p = m.players.get(pid);

        p.partidas++;
        p.vitorias += Number(winner);
        p.tempo += dur ?? 0;
        p.games.add(gid);
      }
    }
  }

  return result;
}

/* =========================
   ESTATÍSTICAS POR JOGADOR
========================= */

function mechanicPlayerRows(m, totals) {

  const min = getMinPlays() ?? 0;

  return [...m.players]

    .filter(([pid]) =>
      (totals.get(pid) || 0) >= min
    )

    .map(([pid, p]) => ({
      mecanica: m.name,
      jogador: safeNamePlayer(pid),
      partidas: p.partidas,
      jogos: p.games.size,
      vitorias: p.vitorias,
      winrate: pct(p.vitorias / p.partidas),
      tempo: (p.tempo / 60).toFixed(1),
      total: totals.get(pid) || 0
    }))

    .sort((a, b) =>
      b.partidas - a.partidas ||
      a.jogador.localeCompare(b.jogador)
    );
}

const playerColumns = [
  {
    title: 'Jogador',
    data: 'jogador'
  },
  {
    title: 'Partidas',
    data: 'partidas'
  },
  {
    title: 'Jogos diferentes',
    data: 'jogos'
  },
  {
    title: 'Vitórias',
    data: 'vitorias'
  },
  {
    title: 'Winrate',
    data: 'winrate'
  },
  {
    title: 'Tempo (h)',
    data: 'tempo'
  },
  {
    title: 'Partidas total (jogador)',
    data: 'total'
  }
];

/* =========================
   DETALHES EXPANSÍVEIS
========================= */

function detailsNode(rows) {

  const wrapper = document.createElement('div');

  wrapper.style.padding = '10px';

  const t = document.createElement('table');

  t.style.width = '100%';

  const header = t.createTHead().insertRow();

  for (const c of playerColumns) {
    const th = document.createElement('th');
    th.textContent = c.title;
    header.append(th);
  }

  const body = t.createTBody();

  for (const r of rows) {

    const tr = body.insertRow();

    for (const c of playerColumns) {
      tr.insertCell().textContent = r[c.data];
    }
  }

  if (!rows.length) {
    wrapper.append(
      'Nenhum jogador atende ao mínimo de partidas.'
    );
  } else {
    wrapper.append(t);
  }

  return wrapper;
}

/* =========================
   RENDERIZAÇÃO DAS MECÂNICAS
========================= */

function renderMechanics(byPlayer) {

  destroyTable();

  const covered = filteredPlays.filter(
    p => mechanicsFor(p.gameRefId).length
  ).length;

  const notice = el('mechanicsNotice');

  notice.hidden = false;

  notice.textContent =
    metadataState === 'error'
      ? 'Não foi possível carregar os metadados BGG.'
      : metadataState === 'missing'
        ? 'Aguardando a primeira coleta de metadados do BGG.'
        : `Cobertura: ${covered}/${filteredPlays.length} partidas com mecânicas cadastradas. Uma partida pode contar em várias mecânicas.`;

  const totals =
    aggregatePlayersTotalsFromPlays(baseFilteredPlays);

  const groups = [
    ...aggregateMechanics().values()
  ];

  const escapeText = DataTable.render.text();

  /* =========================
     MECÂNICAS X JOGADOR
  ========================= */

  if (byPlayer) {

    table = new DataTable('#tabela', {

      data: groups.flatMap(
        m => mechanicPlayerRows(m, totals)
      ),

      columns: [
        {
          title: 'Mecânica',
          data: 'mecanica',
          render: escapeText
        },

        ...playerColumns.map(c =>
          c.data === 'jogador'
            ? { ...c, render: escapeText }
            : c
        )
      ],

      order: [
        [2, 'desc'],
        [0, 'asc']
      ],

      pageLength: 25
    });

    return;
  }

  /* =========================
     MECÂNICAS
  ========================= */

  const rows = groups

    .filter(m =>
      m.partidas >= (getMinPlays() ?? 0)
    )

    .map(m => {

      const ranking = [...m.players].sort(
        (a, b) => b[1].partidas - a[1].partidas
      );

      const top = ranking[0]?.[1].partidas || 0;

      return {
        mecanica: m.name,
        partidas: m.partidas,
        jogos: m.games.size,
        jogadores: m.players.size,
        tempo: (m.tempo / 60).toFixed(1),

        lider: ranking
          .filter(x => x[1].partidas === top)
          .map(x => safeNamePlayer(x[0]))
          .sort()
          .join(', '),

        top,

        details: mechanicPlayerRows(m, totals)
      };
    });

  table = new DataTable('#tabela', {

    data: rows,

    columns: [
      {
        title: 'Mecânica',
        data: 'mecanica',
        render: escapeText
      },
      {
        title: 'Partidas',
        data: 'partidas'
      },
      {
        title: 'Jogos diferentes',
        data: 'jogos'
      },
      {
        title: 'Jogadores únicos',
        data: 'jogadores'
      },
      {
        title: 'Tempo (h)',
        data: 'tempo'
      },
      {
        title: 'Mais jogou',
        data: 'lider',
        render: escapeText
      },
      {
        title: 'Partidas (líder)',
        data: 'top'
      }
    ],

    order: [[1, 'desc']],

    pageLength: 25
  });

  /* Expansão das linhas */

  window.jQuery('#tabela tbody')
    .off('click')
    .on('click', 'tr', function (e) {

      if (e.target.closest('tr') !== this) {
        return;
      }

      const row = table.row(this);
      const data = row.data();

      if (!data) return;

      if (row.child.isShown()) {
        row.child.hide();
      } else {
        row.child(
          detailsNode(data.details)
        ).show();
      }
    });
}

/* =========================
   INTEGRAÇÃO COM APP.JS
========================= */

const originalRender = render;

render = function () {

  el('mechanicsNotice').hidden = true;

  if (
    view === 'mecanicas' ||
    view === 'mecanica_jogador'
  ) {

    applyFilters();

    renderMechanics(
      view === 'mecanica_jogador'
    );

  } else {

    originalRender();
  }
};

/* =========================
   EVENTOS DA INTERFACE
========================= */

const originalWire = wireUI;

wireUI = function () {

  originalWire();

  el('btnMecanicas').onclick = () => {
    view = 'mecanicas';
    setActiveTab();
    render();
  };

  el('btnMecanicaJogador').onclick = () => {
    view = 'mecanica_jogador';
    setActiveTab();
    render();
  };

  el('fMechanics').addEventListener(
    'change',
    render
  );

  document
    .querySelectorAll('input[name="mechMode"]')
    .forEach(r => {
      r.addEventListener('change', render);
    });

  const clear = el('btnClear').onclick;

  el('btnClear').onclick = () => {

    setMultiSelect(el('fMechanics'), []);
    setRadio('mechMode', 'OR');

    clear();
  };
};

/* =========================
   INICIALIZAÇÃO
========================= */

loadBggMetadata().then(() => init());
