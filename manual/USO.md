# Manual de utilização

## Área pública

A página inicial oferece Estatísticas gerais (Partidas, Jogadores, Jogos, Jogo x Jogador), Características dos jogos (Mecânicas, Categorias, Designers e cruzamentos por jogador), Análises avançadas (Complexidade, Rating BGG e Desempenho ajustado) e Dashboards (Perfil e Evolução temporal).

Os filtros de ano, local e jogadores definem a base; locais e anos usam OU, jogadores permitem OU/ E. Modalidade, jogo, mecânica, categoria, designer, complexidade, rating e quantidade de jogadores refinam a seleção. Mecânicas e categorias permitem OU/E. Valores ausentes não satisfazem filtros numéricos de BGG. Limpar filtros mantém a aba; Restaurar padrões recupera as opções de `config.js` (2026, locais 2/6, jogadores 2/3). Esses IDs são específicos da base original. O mínimo de partidas tem interpretação conforme a tabela: confira o denominador e o contexto. A qualidade pode excluir erros ou erros e alertas; partidas invalidadas são excluídas mesmo no modo geral. A auditoria pode mostrar ocorrências de partidas excluídas.

Clique no sinal de expansão quando disponível. Sem DataTables, a tabela alternativa oferece busca, ordenação e detalhes, sem paginação. Sem Chart.js, gráficos podem ficar indisponíveis.

Em `awards.html`, selecione temporada, categoria e busque prêmio ou participante. O quadro de medalhas tem filtros próprios de período, Hall e tipo de concorrente. Somente publicações oficiais são lidas nessa página.

## Administração

Acesse `/admin/` com as credenciais configuradas. A sessão dura até oito horas; sair encerra a sessão. Use o mesmo navegador para continuar alterações locais. Não compartilhe credenciais. A autenticação é exclusivamente cliente.

- Elegibilidade: inative quem não concorre; isso não apaga suas partidas nem sua presença como adversário.
- Casais: cadastre os dois membros ou um participante solo. Evite sobreposição entre cadastros ativos.
- Premiações: escolha indicador, escopo, direção, amostra mínima, filtros e tipo de concorrente. Para casal, escolha agregação e participação conjunta/independente quando compatíveis. Simule antes de salvar.
- Qualidade: revise ocorrências e modalidade; prefira corrigir o BGStats. Revisões locais não modificam o JSON original. Use regras por jogo ou quantidade de jogadores apenas quando justificadas. Uma revisão ignorada não força o resultado.
- Central de dados: confira cobertura BGG, compare cadastros locais/publicados, exporte individualmente ou use Exportar tudo para o GitHub (ZIP). O backup completo reúne cinco cadastros, não inclui a base BGStats, BGG nem o histórico público.

## Procedimento anual

1. Atualize o BGStats e BGG, revise conflitos e exporte backup.
2. Confira elegibilidade, casais e critérios. Crie temporada com datas inclusivas, locais, qualidade e prêmios desejados. Para 2026, confirme explicitamente 01/01 a 30/11 se esse for o período oficial.
3. Sincronize jogadores e casais com os cadastros globais enquanto a temporada for editável. Selecione a temporada para as premiações e confira rankings, amostras, empates e dados ausentes.
4. Encerre a temporada. Se necessário, reabra antes de congelar. Confira novamente os critérios e faça backup. Use Congelar resultados; conflitos de modalidade pendentes nas partidas consideradas bloqueiam a operação. Não há descongelamento normal.
5. Abra Modo cerimônia na temporada congelada. Ajuste a ordem dos prêmios antes de iniciar; a ordem não persiste após recarregar. Use setas, Enter ou espaço; Esc sai da tela cheia. Confira a apresentação no equipamento real. A cerimônia não publica automaticamente.
6. Após a cerimônia, abra Temporadas > Publicação oficial, inclua/atualize a temporada e exporte `public_awards.json`. Faça commit em `docs/data/` e aguarde o deploy. Se houver divergência, reabra a tela e prepare novamente.
7. Confira os pódios e medalhas no site público. Exporte os cinco cadastros administrativos para arquivamento. Guarde cópia independente do GitHub.

Publicações antigas devem ser republicadas a partir do snapshot congelado para incluir pódio e identificação de concorrentes. Não recalcule temporadas históricas para esse fim.

## Temporadas de teste (v40.6)

Defina o tipo Teste antes de congelar para impedir publicação pelo sistema. Temporadas antigas sem tipo continuam legadas e exigem confirmação de que são oficiais antes da publicação. Temporadas congeladas não podem ser reclassificadas. O congelamento antes da data final exige confirmação adicional; partidas futuras não entram no snapshot. A proteção é local, não impede edição manual de JSON no GitHub.
