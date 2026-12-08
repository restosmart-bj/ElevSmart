import { db } from "./firebase.js";
import { doc, getDoc, setDoc, deleteDoc, collection, query, where, getCountFromServer } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, esc, state, toast } from "./ui.js";
export async function profilPage(root,uid){
  if(!uid||uid==="me")uid=state.user.uid;
  root.innerHTML='<p class="empty">Chargement…</p>';
  const s=await getDoc(doc(db,"profiles",uid));
  if(!s.exists())return void(root.innerHTML='<p class="empty">Profil introuvable.</p>');
  const p=s.data(),mine=uid===state.user.uid,fid=`${state.user.uid}_${uid}`;
  const n=(await getCountFromServer(query(collection(db,"epreuves"),where("authorId","==",uid)))).data().count;
  let friend=!mine&&(await getDoc(doc(db,"friends",fid))).exists();
  const av=p.photoUrl?`<img class="av big" src="${esc(p.photoUrl)}" alt="">`:`<span class="av big">${esc((p.first||"?")[0])}</span>`;
  const draw=()=>{
    root.innerHTML=`<div class="card c">${av}<h2>${esc(p.first)} ${p.verified?'<span class="vf">✓ Prof Vérifié</span>':""}</h2><p class="by">${esc(p.etab)}</p><p><b>${n}</b> épreuve(s) publiée(s)</p>
    ${mine?'<p class="by">C\'est ton profil.</p>':`<button class="btn ${friend?"ghost":""}" id="fr">${friend?"Ami ✓":"Ajouter en ami"}</button>`}</div>`;
    const b=$("#fr");if(b)b.onclick=async()=>{try{
      if(friend)await deleteDoc(doc(db,"friends",fid));else await setDoc(doc(db,"friends",fid),{from:state.user.uid,to:uid,at:Date.now()});
      friend=!friend;draw()}catch{toast("Erreur réseau")}};
  };draw();
}
