# Testes v40.5

Node 22.16.0. Doze execuções com código de saída 0. Fetch e armazenamento simulados; sem BGG real. A regressão usa concorrentes simulados, não os cadastros reais. Heavy Gamer sem candidatos na regressão. Sem teste de navegador.

```text
=== regression | bgstats.json ===
Metadados BGG indisponíveis: file:///mnt/data/v405/docs/data/bgg_metadata.json: HTTP 404
champion 49 valores alterados: 0 posições alteradas: 0
mastermind 10 valores alterados: 10 posições alteradas: 0
specialist 28 valores alterados: 0 posições alteradas: 0
unstoppable 49 valores alterados: 0 posições alteradas: 0
heavy 0 valores alterados: 0 posições alteradas: 0
marathon 25 valores alterados: 0 posições alteradas: 0
explorer 71 valores alterados: 0 posições alteradas: 0
team 44 valores alterados: 0 posições alteradas: 0
raspberry 63 valores alterados: 0 posições alteradas: 0
ultimate 10 valores alterados: 10 posições alteradas: 0
titanic 63 valores alterados: 0 posições alteradas: 0
spoon 13 valores alterados: 0 posições alteradas: 0
nemesis 920 valores alterados: 0 posições alteradas: 0
never 920 valores alterados: 0 posições alteradas: 0
failed 21 valores alterados: 0 posições alteradas: 0
boss 275 valores alterados: 0 posições alteradas: 0
Cenários sintéticos OK; partidas: 1406 posições alteradas: 0
exit=0
=== regression | bgstats(1).json ===
Metadados BGG indisponíveis: file:///mnt/data/v405/docs/data/bgg_metadata.json: HTTP 404
champion 49 valores alterados: 0 posições alteradas: 0
mastermind 10 valores alterados: 10 posições alteradas: 0
specialist 25 valores alterados: 0 posições alteradas: 0
unstoppable 49 valores alterados: 0 posições alteradas: 0
heavy 0 valores alterados: 0 posições alteradas: 0
marathon 25 valores alterados: 0 posições alteradas: 0
explorer 71 valores alterados: 0 posições alteradas: 0
team 44 valores alterados: 0 posições alteradas: 0
raspberry 63 valores alterados: 0 posições alteradas: 0
ultimate 10 valores alterados: 10 posições alteradas: 0
titanic 63 valores alterados: 0 posições alteradas: 0
spoon 13 valores alterados: 0 posições alteradas: 0
nemesis 925 valores alterados: 0 posições alteradas: 0
never 925 valores alterados: 0 posições alteradas: 0
failed 21 valores alterados: 0 posições alteradas: 0
boss 271 valores alterados: 0 posições alteradas: 0
Cenários sintéticos OK; partidas: 1420 posições alteradas: 0
exit=0
=== statistics | bgstats.json ===
Metadados BGG indisponíveis: file:///mnt/data/v405/docs/data/bgg_metadata.json: HTTP 404
Integridade estatística: OK 1406 partidas; 72 jogadores
exit=0
=== statistics | bgstats(1).json ===
Metadados BGG indisponíveis: file:///mnt/data/v405/docs/data/bgg_metadata.json: HTTP 404
Integridade estatística: OK 1420 partidas; 72 jogadores
exit=0
=== modality | bgstats.json ===
Metadados BGG indisponíveis: file:///mnt/data/v405/docs/data/bgg_metadata.json: HTTP 404
Conflitos: 31 pendentes: 29
Lucas 16 47 34.04255319148936
Alessandro 7 19 36.8421052631579
Liege 11 32 34.375
exit=0
=== modality | bgstats(1).json ===
Metadados BGG indisponíveis: file:///mnt/data/v405/docs/data/bgg_metadata.json: HTTP 404
Conflitos: 31 pendentes: 29
Lucas 16 47 34.04255319148936
Alessandro 7 19 36.8421052631579
Liege 11 32 34.375
exit=0
=== freeze | bgstats.json ===
Metadados BGG indisponíveis: file:///mnt/data/v405/docs/data/bgg_metadata.json: HTTP 404
Congelamento, bloqueio, persistência JSON e independência da base: OK
exit=0
=== freeze | bgstats(1).json ===
Metadados BGG indisponíveis: file:///mnt/data/v405/docs/data/bgg_metadata.json: HTTP 404
Congelamento, bloqueio, persistência JSON e independência da base: OK
exit=0
=== ceremony ===
Cerimônia: empates, posições, ordem e formatação OK
exit=0
=== publication ===
Publication tests passed
Pódio, empates, legado e limite de posições OK
exit=0
=== medals ===
Medal tests passed
exit=0
=== admin-integrity ===
Proteção de congelamento, rollback e falha HTTP: OK
exit=0
```

## v40.6

Com os dados reais fornecidos (1.416 partidas), os oito scripts anteriores executaram sem falha. A referência antiga arredonda o índice ajustado a uma casa decimal e produz um empate artificial no Ultimate Loser; o motor atual mantém a precisão. O novo teste `node --experimental-default-type=module tests/integration-bgg.mjs /caminho/data` verificou 39 rankings congelados, comparando registros independentemente da ordem de empates, e cobertura BGG de 1.416/1.416 partidas. Testes de navegador permanecem pendentes. Os dados reais não integram o pacote.
