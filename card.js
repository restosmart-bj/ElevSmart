import { db } from "./firebase.js";
import { doc, updateDoc, increment, addDoc, collection } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { esc, titre, toast, state } from "./ui.js";
export function card(e,mode){
  const done=!!e.correctionUrl;
  const badge=done?'<span class="badge ok">Avec correction ✅</span>':mode==="missing"?'<span class="badge red">SANS CORRECTION</span>':'<span class="badge warn">Sans correction ⚠️</span>';
  return `<article class="card ep" data-id="${e.id}"><h3>${esc(titre(e))}</h3>
  <p class="by">Posté par ${esc(e.authorLabel)} ${e.authorVerified?'<span class="badge ok">Prof Vérifié ✔</span>':""} <button class="rep" data-a="report">🚩 Signaler</button></p>
  ${e.etab?`<p class="by">Établissement d'origine : ${esc(e.etab)}</p>`:""}
  <p>${badge} <small>⬇ <b data-c="downloads">${e.downloads||0}</b> téléchargements</small></p>
  <div class="acts"><button class="btn" data-a="dl">Télécharger</button>
  ${done?'<button class="btn ghost" data-a="dlc">Voir la correction</button>':""}
  ${mode==="missing"?'<label class="btn orange">Proposer la correction<input type="file" accept="image/*,application/pdf" hidden></label>':""}</div>
  <div class="react"><button data-a="likes">👍 <b>${e.likes||0}</b></button><button data-a="merci">❤️ <b>${e.merci||0}</b></button>
  <button data-a="share">📤</button><button class="sos" data-a="sos">🆘 <b>${e.sos||0}</b> élèves bloqués</button></div></article>`;
}
async function bump(e,f,c){
  try{await updateDoc(doc(db,"epreuves",e.id),{[f]:increment(1)});e[f]=(e[f]||0)+1;
  c.querySelector(f==="downloads"?"[data-c=downloads]":`[data-a=${f}] b`).textContent=e[f]}catch{toast("Erreur réseau")}
}
export function bindCards(root,get){
  root.addEventListener("click",ev=>{
    const b=ev.target.closest("[data-a]"),c=b?.closest(".ep");if(!c)return;
    const e=get().find(x=>x.id===c.dataset.id),a=b.dataset.a;if(!e)return;
    if(a==="report"){if(e.authorId===state.user.uid)return toast("C'est ta propre épreuve");if(localStorage["rp_"+e.id])return toast("Déjà signalé");
      if(!confirm("Signaler l'auteur de cette épreuve (fausse épreuve, usurpation de CEG…) ?"))return;
      addDoc(collection(db,"reports"),{targetId:e.authorId,targetLabel:e.authorLabel,epreuveId:e.id,epreuveTitre:titre(e),reporterId:state.user.uid,status:"pending",at:Date.now()}).then(()=>{localStorage["rp_"+e.id]=1;toast("Signalement envoyé")}).catch(()=>toast("Erreur réseau"));return}
    if(a==="share")return void window.open("https://wa.me/?text="+encodeURIComponent(`${titre(e)} sur ElevSmart : ${location.origin}`));
    if(a==="dl"||a==="dlc"){window.open(a==="dl"?e.fileUrl:e.correctionUrl,"_blank");if(a==="dl")bump(e,"downloads",c);return}
    const k=`r_${e.id}_${a}`;if(localStorage[k])return toast(a==="sos"?"Tu as déjà signalé ce blocage":"Déjà fait ✔");
    localStorage[k]=1;bump(e,a,c);
  });
}
