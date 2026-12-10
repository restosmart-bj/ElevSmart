import { db } from "./firebase.js";
import { collection, query, orderBy, getDocs, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, esc, su, errMsg, isAdmin, upload, toast } from "./ui.js";
export async function videosPage(root){
  root.innerHTML=(isAdmin()?`<div class="card"><h2>Publier une vidéo</h2><form id="f"><input name="title" placeholder="Ex : Comment résoudre Maths BAC D 2024, Question 1" required>
  <input type="file" name="v" accept="video/*" required><button class="btn full">Publier une vidéo</button></form></div>`:"")+'<div id="vl"><p class="empty">Chargement…</p></div>';
  const load=async()=>{const s=await getDocs(query(collection(db,"videos"),orderBy("createdAt","desc")));
    $("#vl").innerHTML=s.empty?'<p class="empty">Aucune vidéo pour le moment.</p>':s.docs.map(d=>{const v=d.data();
      return `<div class="card"><h3>${esc(v.title)}</h3><video controls preload="metadata" src="${su(v.url)}"></video></div>`}).join("")};
  if(isAdmin())$("#f").onsubmit=async ev=>{ev.preventDefault();const f=ev.target;
    try{toast("Envoi de la vidéo…");const url=await upload("videos",f.v.files[0],["video/"],100);
      await addDoc(collection(db,"videos"),{title:f.title.value,url,createdAt:serverTimestamp()});f.reset();toast("Vidéo publiée ✅");load()}catch(e){toast(errMsg(e))}};
  load();
}
