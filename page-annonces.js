import { db } from "./firebase.js";
import { collection, query, orderBy, getDocs, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, esc, errMsg, isAdmin, toast } from "./ui.js";
export async function annoncesPage(root){
  root.innerHTML=(isAdmin()?`<div class="card"><h2>Publier une annonce</h2><form id="f"><input name="t" placeholder="Titre" required><textarea name="x" placeholder="Texte" required></textarea><button class="btn full">Publier</button></form></div>`:"")+'<div id="l"><p class="empty">Chargement…</p></div>';
  const load=async()=>{const s=await getDocs(query(collection(db,"annonces"),orderBy("at","desc")));
    $("#l").innerHTML=s.empty?'<p class="empty">Aucune annonce.</p>':s.docs.map(d=>{const a=d.data();
      return `<div class="card"><h3>${esc(a.title)}</h3><p style="white-space:pre-wrap;margin:6px 0">${esc(a.text)}</p><small class="by">${new Date(a.at).toLocaleDateString("fr-FR")}</small></div>`}).join("")};
  if(isAdmin())$("#f").onsubmit=async ev=>{ev.preventDefault();const f=ev.target;
    try{await addDoc(collection(db,"annonces"),{title:f.t.value,text:f.x.value,at:Date.now()});f.reset();toast("Annonce publiée ✅");load()}catch(e){toast(errMsg(e))}};
  load();
}
