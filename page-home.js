import { db } from "./firebase.js";
import { collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, esc, opts, CLASSES, MATIERES, cegOf } from "./ui.js";
import { card, bindCards, previews } from "./card.js";
export async function homePage(root){
  let mat="";
  root.innerHTML=`<div class="info" style="border-radius:8px;margin-bottom:8px">Bienvenue sur ElevSmart. Cherche une épreuve par matière, CEG ou professeur.</div>
  <div class="chips" id="chips"><button class="chip on" data-m="">Toutes</button>${MATIERES.map(m=>`<button class="chip" data-m="${esc(m)}">${esc(m)}</button>`).join("")}</div>
  <div class="card filters"><input id="q" placeholder="🔍 Nom du professeur" style="grid-column:1/3"><select id="fc"><option value="">Tous les CEG</option></select>
  <select id="fk">${opts(CLASSES,"Classe")}</select></div><div id="list"><p class="empty">Chargement…</p></div>`;
  const s=await getDocs(query(collection(db,"epreuves"),orderBy("createdAt","desc"),limit(200)));
  const all=s.docs.map(d=>({id:d.id,...d.data()}));
  $("#fc").innerHTML+=[...new Set(all.map(cegOf).filter(Boolean))].sort().map(c=>`<option>${esc(c)}</option>`).join("");
  const draw=()=>{const q=$("#q").value.trim().toLowerCase(),c=$("#fc").value,k=$("#fk").value;
    const r=all.filter(e=>(!mat||e.matiere===mat)&&(!c||cegOf(e)===c)&&(!k||e.authorClasse===k)&&(!q||(e.authorType==="prof"&&(e.authorShort||"").toLowerCase().includes(q))));
    $("#list").innerHTML=r.length?r.map(e=>card(e)).join(""):`<div class="card empty">${all.length?"Aucune épreuve pour ce filtre.":"Pas encore d'épreuve publiée."}<br><small>Tu as des sujets ? Publie le tien avec le bouton +</small></div>`;
    previews(root)};
  $("#chips").onclick=ev=>{const b=ev.target.closest(".chip");if(!b)return;mat=b.dataset.m;
    root.querySelectorAll(".chip").forEach(x=>x.classList.toggle("on",x===b));draw()};
  root.querySelectorAll("select").forEach(x=>x.onchange=draw);$("#q").oninput=draw;draw();bindCards(root,()=>all);
}
