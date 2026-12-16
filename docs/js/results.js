import { asBoolean } from './utils.js?v=40.6';
import { SCORING_SETTINGS } from './scoring-config.js?v=40.6';
import { GAME_OVERRIDES } from './game-overrides.js?v=40.6';
import { getReview, reviews } from './reviews.js?v=40.6';
export function normalizeResults(play,game,participants){
 const n=participants.length, code=Number(play.scoringSetting??0), setting=SCORING_SETTINGS[code], review=getReview(play);
 const inherited=asBoolean(game?.cooperative);
 const declared=setting?.cooperative??inherited;
 const modalityConflict=!!game&&setting?.cooperative!=null&&declared!==inherited;
 // In a conflict, use the game mode provisionally until an explicit rule resolves it.
 let cooperative=modalityConflict?inherited:declared, modalitySource=modalityConflict?'game-provisional':setting?.cooperative!=null?'play':'game';
 const scoring=setting?.scoring??(asBoolean(game?.noPoints)?'none':game?.highestWins===false?'lowest':'highest');
 const override=GAME_OVERRIDES[String(game?.id)];
 if(override&&(!override.playerCount||override.playerCount===n)){cooperative=override.cooperative;modalitySource='builtin-rule';}
 const rules=reviews.gameRules.filter(r=>String(r.gameId)===String(game?.bggId)&&typeof r.cooperative==='boolean');
 const rule=rules.filter(r=>r.playerCount===n).at(-1)??rules.filter(r=>!r.playerCount).at(-1);
 if(rule){cooperative=rule.cooperative;modalitySource='custom-rule';}
 if(typeof review?.cooperative==='boolean'&&['validated','corrected'].includes(review.status)){cooperative=review.cooperative;modalitySource='manual';}
 const unresolvedModality=modalityConflict&&modalitySource==='game-provisional';
 const corrected=cooperative!==declared;
 const teams=play.usesTeams==null?asBoolean(game?.usesTeams):asBoolean(play.usesTeams), k=participants.filter(p=>p.winner).length, known=n>0&&participants.every(p=>p.winnerKnown);
 let valid=!!setting&&known&&(setting.hasWinner?(cooperative?k===0||k===n:k>0):k===0), neutral=setting?.hasWinner===false&&valid;
 let forced=['validated','corrected'].includes(review?.status)?review.result:null; if(['all_loss','all_win','neutral'].includes(forced)&&n>0){valid=true;neutral=forced==='neutral';}
 for(const p of participants)p.result=!valid?'unknown':neutral?'neutral':forced==='all_loss'?'loss':forced==='all_win'?'win':p.winner?'win':'loss';
 const wins=participants.filter(p=>p.result==='win').length;
 return {cooperative,scoring,code,corrected,modalityConflict,unresolvedModality,modalitySource,declaredCooperative:declared,gameCooperative:inherited,teams,valid,neutral,review,probability:valid&&!neutral&&!cooperative&&!teams&&n>=2&&wins===1?1/n:null,presumedLoss:cooperative&&valid&&!neutral&&wins===0&&forced!=='all_loss'};
}
