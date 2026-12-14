// metric: field produced by the engine; scope: competitive, cooperative or all.
export const DEFAULT_AWARDS = [
 ['champion','fame','🏆','Game Time Champion','wins','competitive',1, 'Premia o jogador com mais vitórias competitivas.'],
 ['mastermind','fame','👑','The Mastermind','performanceIndex','adjusted',30, 'Premia o jogador com a maior proporção entre vitórias obtidas e esperadas, considerando o número de participantes.'],
 ['specialist','fame','🎯','The Specialist','winrate','game',10, 'Reconhece o jogador com a maior taxa de vitórias competitivas em um jogo específico.'],
 ['unstoppable','fame','🔥','Unstoppable','winStreak','competitive',1, 'Premia a maior sequência consecutiva de vitórias competitivas.'],
 ['heavy','fame','🧠','Heavy Gamer','averageWeight','all',20, 'Reconhece o jogador com a maior complexidade média dos jogos disputados.'],
 ['marathon','fame','⏳','Marathon Gamer','totalHours','all',1, 'Premia o casal ou solo que mais dedicou tempo aos jogos de tabuleiro.'],
 ['explorer','fame','🎲','The Explorer','uniqueGames','all',1, 'Reconhece o casal ou solo que explorou a maior variedade de jogos diferentes.'],
 ['team','fame','🤝','Team Player','wins','cooperative',1, 'Premia o casal ou solo com mais vitórias cooperativas.'],
 ['raspberry','shame','🏆','Framboesa de Ouro','losses','competitive',1, 'Premia o jogador com mais derrotas competitivas.'],
 ['ultimate','shame','💀','The Ultimate Loser','lossIndex','adjusted',30, 'Reconhece o jogador com a maior proporção entre derrotas obtidas e esperadas, considerando o número de participantes.'],
 ['titanic','shame','📉','The Titanic','lossStreak','competitive',1, 'Premia a maior sequência consecutiva de derrotas competitivas.'],
 ['spoon','shame','🥄','Colher de Pau','loserate','competitive',20, 'Premia o jogador com a maior proporção de derrotas competitivas.'],
 ['nemesis','shame','🧱','The Nemesis','losses','game',1, 'Reconhece o jogador com mais derrotas em um jogo específico.'],
 ['never','shame','🪦','Never Give Up','lossStreak','game',1, 'Premia a maior sequência de derrotas em um mesmo jogo competitivo.'],
 ['failed','shame','💣','Mission Failed','losses','cooperative',1, 'Premia o casal ou solo com mais derrotas cooperativas.'],
 ['boss','shame','🐉','The Final Boss Victim','losses','opponent',1, 'Reconhece o jogador que mais perdeu diante de um mesmo adversário vencedor.']
].map(([id,category,icon,name,metric,scope,minPlays,description])=>({id,category,icon,name,metric,scope,minPlays,description,active:true,direction:'desc',competitor:['marathon','explorer','team','failed'].includes(id)?'couple':'individual',aggregation:'min',allowSolo:true}));
