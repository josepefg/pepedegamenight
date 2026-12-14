import { asBoolean } from './utils.js';
import { SCORING_SETTINGS } from './scoring-config.js';
import { GAME_OVERRIDES } from './game-overrides.js';
import { getReview, reviews } from './reviews.js';
export function normalizeResults(play,game,participants){
 const n=participants.length, code=Number(play.scoringSetting??0), setting=SCORING_SETTINGS[code], review=getReview(play);
 const inherited=asBoolean(game?.cooperative);let cooperative=setting?.cooperative??inherited;
 const scoring=setting?.scoring??(asBoolean(game?.noPoints)?'none':game?.highestWins===false?'lowest':'highest');
 const override=GAME_OVERRIDES[String(game?.id)];let corrected=false;
 if(override&&(!override.playerCount||override.playerCount===n)){corrected=cooperative!==override.cooperative;cooperative=override.cooperative;}
 for(const r of reviews.gameRules){if(String(r.gameId)===String(game?.bggId)&&(!r.playerCount||r.playerCount===n)&&typeof r.cooperative==='boolean'){corrected ||= cooperative!==r.cooperative;cooperative=r.cooperative;}}
 if(typeof review?.cooperative==='boolean'){corrected ||= cooperative!==review.cooperative;cooperative=review.cooperative;}
 const teams=play.usesTeams==null?asBoolean(game?.usesTeams):asBoolean(play.usesTeams), k=participants.filter(p=>p.winner).length, known=n>0&&participants.every(p=>p.winnerKnown);
 let valid=!!setting&&known&&(setting.hasWinner?(cooperative?k===0||k===n:k>0):k===0), neutral=setting?.hasWinner===false&&valid;
 let forced=review?.result; if(['all_loss','all_win','neutral'].includes(forced)&&n>0){valid=true;neutral=forced==='neutral';}
 for(const p of participants)p.result=!valid?'unknown':neutral?'neutral':forced==='all_loss'?'loss':forced==='all_win'?'win':p.winner?'win':'loss';
 const wins=participants.filter(p=>p.result==='win').length;
 return {cooperative,scoring,code,corrected,teams,valid,neutral,review,probability:valid&&!neutral&&!cooperative&&!teams&&n>=2&&wins===1?1/n:null,presumedLoss:cooperative&&valid&&!neutral&&wins===0&&forced!=='all_loss'};
}
