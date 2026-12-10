import { auth, db } from "./firebase.js";
import { doc, getDoc, setDoc, deleteDoc, onSnapshot, addDoc, collection } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { state, toast } from "./ui.js";
const W=900000,IDLE=1800000,MAXF=5,key=e=>e.trim().toLowerCase(),aref=e=>doc(db,"attempts",key(e));
export const RESET_MS=900000;
export function resetExpired(continueUrl,now=Date.now()){try{const t=Number(new URL(continueUrl).searchParams.get("rt"));return !t||t>now+60000||now-t>RESET_MS}catch{return true}}
export const sendReset=email=>sendPasswordResetEmail(auth,email.trim(),{url:location.origin+location.pathname.replace(/[^/]*$/,"")+"?rt="+Date.now()});
export const LOCKMSG="Trop de tentatives. Réessayez dans 15 minutes.";
export function pwError(p){
  if(p.length<8||!/\d/.test(p))return "Mot de passe : 8 caractères minimum avec au moins 1 chiffre.";
  if(/azerty|123456|qwerty|password|motdepasse/i.test(p)||/^(.)\1+$/.test(p))return "Mot de passe trop simple (évite 123456, azerty…).";
  return "";
}
export async function lockInfo(email){
  const s=await getDoc(aref(email)),d=s.exists()?s.data():{count:0,lastFail:0,lockedUntil:0},now=Date.now();
  if(d.lockedUntil>now)return{locked:true,count:d.count};
  return{locked:false,count:now-(d.lastFail||0)>W?0:d.count};
}
export async function recordFail(email,count){
  const n=count+1,now=Date.now(),lock=n>=MAXF;
  await setDoc(aref(email),{count:n,lastFail:now,lockedUntil:lock?now+W:0});
  if(lock)await addDoc(collection(db,"alerts"),{email:key(email),count:n,at:now}).catch(()=>{});
  return{n,lock};
}
export const clearAttempts=email=>deleteDoc(aref(email)).catch(()=>{});
let timers=[],unsub=null,listening=false;
const pref=()=>doc(db,"presence",state.user.uid);
const beat=()=>{if(!document.hidden&&state.user)setDoc(pref(),{lastSeen:Date.now()},{merge:true}).catch(()=>{})};
const IDLEMSG="Déconnexion automatique après 30 minutes d'inactivité.";
export async function endSession(msg,mine=true){
  timers.forEach(clearInterval);timers=[];unsub?.();unsub=null;
  if(mine&&state.user)await setDoc(pref(),{lastSeen:0},{merge:true}).catch(()=>{});
  localStorage.removeItem("es_sid");localStorage.removeItem("es_act");
  await signOut(auth);if(msg)toast(msg);
}
export async function startSession(){
  const u=state.user,p=state.profile,sref=doc(db,"sessions",u.uid),last=+localStorage.es_act||0;
  if(last&&Date.now()-last>IDLE)return endSession(IDLEMSG);
  try{
    if(!localStorage.es_sid){
      const sid=(crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2))+Date.now();
      localStorage.es_sid=sid;await setDoc(sref,{sid,at:Date.now()});
      await setDoc(pref(),{name:p.name,etab:p.etab,photoUrl:p.photoUrl||"",loginAt:Date.now(),lastSeen:Date.now()});
    }
    unsub=onSnapshot(sref,s=>{if(s.exists()&&s.data().sid!==localStorage.es_sid)endSession("Connexion détectée sur un autre appareil : tu as été déconnecté.",false)});
  }catch(e){console.warn("session",e)}
  const touch=()=>{localStorage.es_act=Date.now()};touch();
  if(!listening){listening=true;["click","keydown","touchstart","scroll"].forEach(ev=>addEventListener(ev,touch,{passive:true}))}
  timers.push(setInterval(()=>{if(Date.now()-(+localStorage.es_act||0)>IDLE)endSession(IDLEMSG)},30000),setInterval(beat,120000));beat();
}
