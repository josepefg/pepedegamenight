# Manutenção e recuperação

## Atualização de dados

Exporte o BGStats e substitua somente `docs/data/bgstats.json`, preservando a versão anterior. Confira o diff, faça commit e aguarde deploy. Na Central de dados, confira cobertura BGG e divergências. Para BGG, utilize o workflow existente no repositório e o secret `BGG_API_TOKEN`; nunca publique o token. O workflow e o script não estão neste pacote e devem ser conferidos no repositório. Se o token ainda não estiver disponível, os indicadores dependentes de BGG podem ficar vazios. Não substitua metadados válidos por `{}` para contornar falhas.

## Backup e recuperação

Antes de importações, congelamento e atualização, exporte Backup completo dos cadastros e Exportar tudo para o GitHub (ZIP). Guarde também cópias independentes de BGStats, BGG e public_awards.json. Na restauração, o sistema valida os cinco cadastros, referências e temporadas congeladas; tenta reverter falhas de gravação e exporta backup preventivo. Não apague o localStorage antes de salvar os dados. Se a restauração bloquear a remoção de snapshot, preserve o snapshot atual e investigue a divergência; não force a exclusão. O rollback não é garantia transacional se o navegador continuar falhando.

## Diagnóstico

| Sintoma | Verificação |
|---|---|
| Tela vazia | Console do navegador, rede, caminho de arquivos e deploy; teste atualização forçada |
| Tabela sem paginação | DataTables indisponível; fallback nativo |
| Gráficos ausentes | Chart.js e rede |
| BGG vazio | Token, logs do workflow, IDs, estrutura e cobertura do JSON |
| Ranking divergente | Período, locais, elegibilidade, modalidade, qualidade, amostra e regra do prêmio |
| Cadastro diferente em outro computador | Compare versão local e GitHub; exporte antes de recarregar |
| Congelamento bloqueado | Resolva conflitos de modalidade nas partidas consideradas |
| Publicação bloqueada | Reabra a tela, carregue o histórico atual e prepare novamente |
| Medalhas incompletas | Republique snapshots antigos com pódio e tipo de concorrente |

## Homologação manual (ainda pendente)

- Desktop e celular: login, filtros, navegação, tabelas, gráficos e fallback sem CDN.
- Dados reais: última exportação corrigida, cobertura BGG, cadastros e critérios personalizados.
- Administração: exportação, importação, backup, restauração e proteção de snapshot; use uma cópia de teste.
- Cerimônia: tela cheia, teclado, empates, nomes longos, ordem e projeção real.
- Publicação: teste em cópia do site, histórico anterior preservado, pódios e medalhas conferidos manualmente.

A versão é candidata à homologação final, não certificada em produção. GitHub Pages não oferece sigilo de JSON nem sincronização transacional entre computadores. A checagem de publicação ocorre antes da exportação, não no commit.
