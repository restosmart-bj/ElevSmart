import { db } from "./firebase.js";
import { doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs, getCountFromServer } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, esc, state, toast } from "./ui.js";
import { card, bindCards, previews } from "./card.js";
export async function profilPage(root,uid){
  if(!uid||uid==="me")uid=state.user.uid;
  root.innerHTML='<p class="empty">Chargement…</p>';
  const s=await getDoc(doc(db,"profiles",uid));
  if(!s.exists())return void(root.innerHTML='<p class="empty">Profil introuvable.</p>');
  const p=s.data(),mine=uid===state.user.uid,fid=`${state.user.uid}_${uid}`;
  const n=(await getCountFromServer(query(collection(db,"epreuves"),where("authorId","==",uid)))).data().count;
  let friend=!mine&&(await getDoc(doc(db,"friends",fid))).exists(),list=null;
  const av=p.photoUrl?`<img class="av big" src="${esc(p.photoUrl)}" alt="">`:`<span class="av big">${esc((p.first||"?")[0])}</span>`;
  root.innerHTML='<div id="top"></div><div id="mine"></div>';
  const draw=()=>{
    $("#top").innerHTML=`<div class="card c">${av}<h2>${esc(p.first)} ${p.verified?'<span class="vf">✓ Prof Vérifié</span>':""}</h2><p class="by">${esc(p.etab)}</p>
    <p class="cnt" title="Épreuves publiées">📚 <b>${n}</b> <button class="lk" id="voir">Voir</button></p>
    ${mine?"":`<button class="btn ${friend?"ghost":""}" id="fr">${friend?"Ami ✓":"Ajouter en ami"}</button>`}</div>`;
  };
  draw();bindCards($("#mine"),()=>list||[]);
  $("#top").onclick=async ev=>{const id=ev.target.id;
    if(id==="voir"){const m=$("#mine");if(list){list=null;m.innerHTML="";return}
      m.innerHTML='<p class="empty">Chargement…</p>';
      const r=await getDocs(query(collection(db,"epreuves"),where("authorId","==",uid)));
      list=r.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
      m.innerHTML=list.length?list.map(e=>card(e)).join(""):'<p class="empty">Aucune épreuve publiée.</p>';previews(m)}
    if(id==="fr"){try{
      if(friend)await deleteDoc(doc(db,"friends",fid));else await setDoc(doc(db,"friends",fid),{from:state.user.uid,to:uid,at:Date.now()});
      friend=!friend;draw()}catch{toast("Erreur réseau")}}};
}
