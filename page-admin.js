import { db } from "./firebase.js";
import { collection, query, orderBy, limit, where, getDocs, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { esc, isAdmin, titre, toast } from "./ui.js";
export async function adminPage(root){
  if(!isAdmin())return void(root.innerHTML='<p class="empty">Accès réservé à l\'administrateur.</p>');
  root.innerHTML='<p class="empty">Chargement…</p>';
  const [sos,cor,usr]=await Promise.all([
    getDocs(query(collection(db,"epreuves"),orderBy("sos","desc"),limit(20))),
    getDocs(collection(db,"corrections")),
    getDocs(query(collection(db,"users"),where("type","==","prof")))]);
  const profs=usr.docs.filter(d=>!d.data().verified);
  root.innerHTML=`<div class="card"><h2>🆘 Épreuves les plus bloquantes</h2><p class="by">Pour savoir quelle vidéo faire.</p>
  ${sos.docs.filter(d=>d.data().sos>0).map(d=>`<div class="row"><span>${esc(titre(d.data()))}</span><span class="badge red">🆘 ${d.data().sos}</span></div>`).join("")||'<p class="empty">Aucun SOS</p>'}</div>
  <div class="card"><h2>Corrections à valider (${cor.size})</h2>${cor.docs.map(d=>{const c=d.data();
    return `<div class="row"><span>${esc(c.epreuveTitre)}<br><small>${esc(c.authorLabel)}</small></span><span><a class="btn sm ghost" href="${esc(c.fileUrl)}" target="_blank">Voir</a>
    <button class="btn sm" data-ok="${d.id}" data-e="${c.epreuveId}" data-u="${esc(c.fileUrl)}">Valider</button><button class="btn sm orange" data-no="${d.id}">Rejeter</button></span></div>`}).join("")||'<p class="empty">Rien à valider</p>'}</div>
  <div class="card"><h2>Profs à vérifier (${profs.length})</h2>${profs.map(d=>{const p=d.data();
    return `<div class="row"><span>${esc(p.name)} - ${esc(p.matiere)}<br><small>${esc(p.etab)}, ${esc(p.ville)}</small></span><button class="btn sm" data-v="${d.id}">Vérifier</button></div>`}).join("")||'<p class="empty">Aucun</p>'}</div>`;
  root.onclick=async ev=>{const b=ev.target.closest("button");if(!b)return;
    try{
      if(b.dataset.ok){await updateDoc(doc(db,"epreuves",b.dataset.e),{correctionUrl:b.dataset.u});await deleteDoc(doc(db,"corrections",b.dataset.ok))}
      else if(b.dataset.no)await deleteDoc(doc(db,"corrections",b.dataset.no));
      else if(b.dataset.v){await updateDoc(doc(db,"users",b.dataset.v),{verified:true});
        const m=await getDocs(query(collection(db,"epreuves"),where("authorId","==",b.dataset.v)));
        await Promise.all(m.docs.map(x=>updateDoc(x.ref,{authorVerified:true})))}
      toast("Fait ✅");adminPage(root);
    }catch(e){toast(e.message)}};
}
