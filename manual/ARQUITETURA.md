# Arquitetura e dados

Aplicação estática em HTML/CSS e módulos ES JavaScript. Sem backend. `docs/index.html` inicia a área pública; `docs/admin/index.html` inicia administração; `docs/admin/ceremony.html` apresenta snapshots; `docs/awards.html` lê histórico publicado. DataTables/jQuery e Chart.js são dependências externas; tabelas possuem fallback nativo. As referências de módulos e estilos permanecem em `v=40.4` nesta entrega exclusivamente documental, evitando mudança desnecessária de código.

| Módulos em docs/js | Responsabilidade |
|---|---|
| config, utils, data | padrões, normalização, leitura BGStats/BGG |
| scoring-config, results, game-overrides, reviews, quality | classificação e auditoria |
| filters, statistics | seleção e agregação |
| app, ui, charts, views/ | navegação, tabelas, gráficos e telas |
| award-rules, awards-config, award-registry, awards-engine | critérios e cálculo |
| couples, eligibility, seasons, frozen-results | concorrentes, temporadas e snapshots |
| publication, published, medals | publicação, histórico e medalhas |
| admin-integrity, zip-export | proteção de cadastros e exportação |
| docs/admin/auth*, admin, ceremony* | sessão administrativa e apresentação |

## Arquivos em docs/data

| Arquivo | Estrutura e finalidade |
|---|---|
| bgstats.json | exportação original; jogos, jogadores, locais, partidas e playerScores |
| bgg_metadata.json | objeto indexado por BGG ID; metadados como mecânicas, categorias, designers, weight e rating |
| reviews.json | version, playReviews, gameRules, history |
| couples.json | version, couples; composição e estado ativo |
| player_eligibility.json | version, inactivePlayerIds |
| awards.json | version, awards; critérios parametrizados |
| seasons.json | version, selectedId, seasons; período, status, concorrentes, prêmios e frozen |
| public_awards.json | version, seasons; somente dados preparados para divulgação, pódios e identificação dos concorrentes |

Os cinco cadastros administrativos usam localStorage com prioridade sobre a versão publicada. A exportação não grava no GitHub. A página pública de premiações usa o arquivo publicado, não os cadastros locais. Snapshots preservam critérios e rankings do congelamento. A proteção contra substituição de snapshots funciona na aplicação, não contra edição manual do JSON ou do repositório.

Não altere IDs manualmente. Para novos campos, preserve compatibilidade, valide importação, escreva migração e teste dados antigos. Ao mudar módulos, atualize consistentemente os parâmetros de versão de todos os imports e entradas HTML; referências diferentes podem criar instâncias distintas de um mesmo módulo.
