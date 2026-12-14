// metric: field produced by the engine; scope: competitive, cooperative or all.
export const AWARDS = [
 ['champion','fame','🏆','Game Time Champion','wins','competitive',1],
 ['mastermind','fame','👑','The Mastermind','performanceIndex','adjusted',30],
 ['specialist','fame','🎯','The Specialist','winrate','game',10],
 ['unstoppable','fame','🔥','Unstoppable','winStreak','competitive',1],
 ['heavy','fame','🧠','Heavy Gamer','averageWeight','all',20],
 ['marathon','fame','⏳','Marathon Gamer','totalHours','all',1],
 ['explorer','fame','🎲','The Explorer','uniqueGames','all',1],
 ['team','fame','🤝','Team Player','wins','cooperative',1],
 ['raspberry','shame','🏆','Framboesa de Ouro','losses','competitive',1],
 ['ultimate','shame','💀','The Ultimate Loser','lossIndex','adjusted',30],
 ['titanic','shame','📉','The Titanic','lossStreak','competitive',1],
 ['spoon','shame','🥄','Colher de Pau','loserate','competitive',20],
 ['nemesis','shame','🧱','The Nemesis','losses','game',1],
 ['never','shame','🪦','Never Give Up','lossStreak','game',1],
 ['failed','shame','💣','Mission Failed','losses','cooperative',1],
 ['boss','shame','🐉','The Final Boss Victim','losses','opponent',1]
].map(([id,category,icon,name,metric,scope,minPlays])=>({id,category,icon,name,metric,scope,minPlays,direction:'desc',competitor:['marathon','explorer','team','failed'].includes(id)?'couple':'individual',aggregation:'min',allowSolo:true}));
