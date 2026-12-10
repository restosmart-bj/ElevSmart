import { cloudinary } from "./config.js";
export const DEPTS=["Alibori","Atacora","Atlantique","Borgou","Collines","Couffo","Donga","Littoral","Mono","Ouémé","Plateau","Zou"];
export const MATIERES=["Maths","Physique-Chimie","SVT","Français","Anglais","Histoire-Géo","Philosophie","Économie","Allemand","Espagnol"];
export const CLASSES=["6ème","5ème","4ème","3ème","2nde","1ère","Tle"];
export const SERIES=["A","B","C","D"];
export const ANNEES=Array.from({length:12},(_,i)=>String(2026-i));
export const state={user:null,profile:null};
export const isAdmin=()=>state.profile?.role==="admin";
export const su=u=>/^https:\/\/res\.cloudinary\.com\/hpibh5ar\/(image|video)\/upload\//.test(u||"")?esc(u):"#";
export const errMsg=e=>{const m=String(e?.message||"");return e&&e.name==="Error"&&!e.code&&m&&!/^Firebase|permission|network|fetch|Failed|undefined|null/i.test(m)?m:"Une erreur est survenue, réessayez."};
export const $=(s,r=document)=>r.querySelector(s);
export const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const opts=(a,ph)=>`<option value="">${ph}</option>`+a.map(v=>`<option>${esc(v)}</option>`).join("");
export const titre=e=>[e.matiere,e.exam,e.serie,e.annee].filter(Boolean).join(" - ");
export const mask=n=>{const p=(n||"").trim().split(/\s+/);return p.length>1?`${p[0]} ${p.slice(1).join("").slice(0,3)}...`:p[0]||""};
export const label=p=>`${mask(p.name)}${p.type==="prof"?" (Prof de "+p.matiere+")":""} - ${p.etab}`;
export const cegOf=e=>e.etab||e.authorEtab||"";
export const ago=t=>{const s=Math.max(0,Date.now()/1000-(t?.seconds||Date.now()/1000)),m=s/60,h=m/60,d=h/24;return d>=1?Math.floor(d)+"j":h>=1?Math.floor(h)+"h":Math.max(1,Math.floor(m))+"min"};
export async function compress(file){
  if(!file.type.startsWith("image/"))return file;
  try{const b=await createImageBitmap(file),k=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement("canvas");
    c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext("2d").drawImage(b,0,0,c.width,c.height);
    const bl=await new Promise(r=>c.toBlob(r,"image/jpeg",.82));return bl?new File([bl],file.name.replace(/\.\w+$/,"")+".jpg",{type:"image/jpeg"}):file}catch{return file}
}
export function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),5000)}
export async function uploadMany(folder,list){
  const fl=[...list];if(!fl.length)throw new Error("Choisis au moins un fichier");
  const pdf=fl.filter(f=>f.type==="application/pdf").length;
  if(pdf&&pdf!==fl.length)throw new Error("Choisis soit des photos, soit des PDF (pas les deux)");
  if(pdf>2)throw new Error("2 PDF maximum à la fois");
  if(!pdf&&fl.length>10)throw new Error("10 photos maximum à la fois");
  const urls=[];for(let i=0;i<fl.length;i++){toast(`Envoi ${i+1}/${fl.length}…`);urls.push(await upload(folder,await compress(fl[i])))}
  return{urls,type:pdf?"pdf":"image"};
}
export async function upload(folder,file,kinds=["image/","application/pdf"],max=10){
  if(!file) throw new Error("Choisis un fichier");
  if(!kinds.some(k=>file.type.startsWith(k))) throw new Error("Format non autorisé (photo ou PDF uniquement)");
  if(file.size>max*1048576) throw new Error(`Fichier trop gros (max ${max} Mo)`);
  const fd=new FormData();fd.append("file",file);fd.append("upload_preset",cloudinary.preset);fd.append("folder",`elevsmart/${folder}`);
  const r=await fetch(`https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/${file.type.startsWith("video/")?"video":"image"}/upload`,{method:"POST",body:fd});
  const j=await r.json();if(!r.ok)throw new Error("Échec de l'envoi du fichier");
  return j.secure_url;
}
