import { cloudinary } from "./config.js";
export const DEPTS=["Alibori","Atacora","Atlantique","Borgou","Collines","Couffo","Donga","Littoral","Mono","Ouémé","Plateau","Zou"];
export const MATIERES=["Maths","Physique-Chimie","SVT","Français","Anglais","Histoire-Géo","Philosophie","Économie","Allemand","Espagnol"];
export const CLASSES=["3ème (BEPC)","Tle A","Tle B","Tle C","Tle D"];
export const SERIES=["A","B","C","D"];
export const ANNEES=Array.from({length:12},(_,i)=>String(2026-i));
export const state={user:null,profile:null};
export const isAdmin=()=>state.profile?.role==="admin";
export const $=(s,r=document)=>r.querySelector(s);
export const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const opts=(a,ph)=>`<option value="">${ph}</option>`+a.map(v=>`<option>${esc(v)}</option>`).join("");
export const titre=e=>`${e.matiere} - ${e.exam}${e.serie?" "+e.serie:""} ${e.annee}`;
export const label=p=>p.type==="prof"?`${p.name}, Prof de ${p.matiere} - ${p.ville}`:`${p.name}, Élève ${p.classe} - ${p.etab}`;
export function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2800)}
export async function upload(folder,file,kinds=["image/","application/pdf"],max=10){
  if(!file) throw new Error("Choisis un fichier");
  if(!kinds.some(k=>file.type.startsWith(k))) throw new Error("Format non autorisé (photo ou PDF uniquement)");
  if(file.size>max*1048576) throw new Error(`Fichier trop gros (max ${max} Mo)`);
  const fd=new FormData();fd.append("file",file);fd.append("upload_preset",cloudinary.preset);fd.append("folder",`elevsmart/${folder}`);
  const r=await fetch(`https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/auto/upload`,{method:"POST",body:fd});
  const j=await r.json();if(!r.ok)throw new Error(j.error?.message||"Échec de l'envoi du fichier");
  return j.secure_url;
}
