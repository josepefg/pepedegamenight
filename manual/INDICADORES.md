# Indicadores e regras

## Participações e resultados

Uma participação corresponde a um jogador em uma partida normalizada. Vitórias, derrotas, neutras e desconhecidas são classes distintas. Winrate = vitórias/(vitórias + derrotas); Loserate = derrotas/(vitórias + derrotas). Sem resultados válidos, a taxa é indisponível. Partidas neutras e desconhecidas contam como participações, não no denominador. Solo pode entrar em indicadores gerais; o escopo competitivo multiplayer exige pelo menos dois jogadores. Equipes e múltiplos vencedores podem entrar nas taxas simples, mas não no modelo ajustado.

Modalidade: revisão validada/corrigida > regra personalizada específica por quantidade > regra personalizada geral > regra interna > configuração da partida/jogo. Conflitos não resolvidos usam provisoriamente a modalidade do jogo e são sinalizados. Cooperativa com todos perdedores pode ser derrota presumida; resultado competitivo sem vencedor é desconhecido, salvo revisão explícita. O código 0 herda a configuração do jogo. Códigos 1–3: competitivo; 4–6: cooperativo; 7–8: neutro com modalidade herdada; 9–11: competitivo neutro; 12–14: cooperativo neutro. Cada grupo de três representa pontuação maior, menor ou sem pontos. O código 7 herda a pontuação; 8 não usa pontos.

## Desempenho ajustado

Somente partidas competitivas individuais, com vencedor único e pelo menos dois jogadores. Para cada partida i, p_i = 1/n_i. Vitórias esperadas = soma(p_i); derrotas esperadas = soma(1-p_i). Índice de desempenho = 100 × vitórias observadas / esperadas; índice de derrotas = 100 × derrotas observadas / esperadas. Z-score = (vitórias observadas − esperadas)/sqrt(soma(p_i × (1-p_i))). Não mede habilidade absoluta: não controla adversários, jogo, experiência nem dependência entre partidas. A análise avançada sinaliza amostras pequenas (menos de 30 partidas ou 5 vitórias esperadas); critérios de premiação são configuráveis e não equivalem a teste de significância.

## Tempo e BGG

Horas = soma das durações positivas em minutos / 60. Duração média usa somente partidas com duração válida. Jogos distintos usam IDs; mecânicas e categorias podem se sobrepor. Complexidade e rating são médias por participação/partida conforme a visão, excluindo valores ausentes; não são necessariamente médias por jogo distinto. Faixas de complexidade: [1,2), [2,2.5), [2.5,3.5), [3.5,4), [4,5.01). BGG ausente não equivale a zero.

## Premiações

Cada regra define indicador, escopo, direção, amostra e filtros. A amostra mínima depende do indicador (por exemplo, resultados válidos para taxas e cobertura de peso para complexidade). Sequências são ordenadas por data/hora e identificador; registros no mesmo horário podem não refletir a ordem real. Resultados desconhecidos/neutros interrompem sequências. Para casais, MIN/MAX/AVG/SUM agregam indicadores dos membros; UNION/INTERSECTION agregam conjuntos compatíveis; COMBINED agrega numeradores e denominadores de taxas. Participação conjunta restringe às partidas em que os membros estão presentes. Solo concorre conforme a regra configurada. Não confunda média de taxas com taxa combinada.

O pódio usa as posições congeladas, inclusive empates: 1,1,3 ou 1,2,2, sem preencher posições ausentes. Publicação inclui posições 1–3, não o ranking integral. Medalhas são separadas por Hall e tipo de concorrente; uma melhor medalha por concorrente/prêmio/temporada, mesmo com múltiplos contextos. Ordenação ouro, prata, bronze; igualdade nos três mantém empate. Composição diferente de casal é outro concorrente. Publicações antigas sem tipo de concorrente não entram no quadro até atualização.
