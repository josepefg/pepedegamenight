import { AUTH_CONFIG } from './auth-config.js?v=40.3';
const KEY='game-time-admin-v1';
export async function hashPassword(password){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(password));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
export function sessionExpiry(){try{const s=JSON.parse(sessionStorage.getItem(KEY));return s?.username===AUTH_CONFIG.username&&s?.credential===AUTH_CONFIG.passwordHash&&Number.isFinite(s.expires)&&s.expires>Date.now()?s.expires:0;}catch{return 0;}}
export async function login(username,password){
 if(username!==AUTH_CONFIG.username||await hashPassword(password)!==AUTH_CONFIG.passwordHash)return false;
 sessionStorage.setItem(KEY,JSON.stringify({username,credential:AUTH_CONFIG.passwordHash,expires:Date.now()+AUTH_CONFIG.sessionHours*3600000}));return true;
}
export function logout(){sessionStorage.removeItem(KEY);}
