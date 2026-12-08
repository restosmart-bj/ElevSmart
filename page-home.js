import { db } from "./firebase.js";
import { collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, esc, opts, CLASSES, MATIERES, cegOf } from "./ui.js";
import { card, bindCards, previews } from "./card.js";
export async function homePage(root){
  root.innerHTML=`<div class="card filters"><input id="q" placeholder="🔍 Nom du professeur" style="grid-column:1/3"><select id="fc"><option value="">Tous les CEG</option></select>
  <select id="fk">${opts(CLASSES,"Classe")}</select><select id="fm" style="grid-column:1/3">${opts(MATIERES,"Matière")}</select></div><div id="list"><p class="empty">Chargement…</p></div>`;
  const s=await getDocs(query(collection(db,"epreuves"),orderBy("createdAt","desc"),limit(200)));
  const all=s.docs.map(d=>({id:d.id,...d.data()}));
  $("#fc").innerHTML+=[...new Set(all.map(cegOf).filter(Boolean))].sort().map(c=>`<option>${esc(c)}</option>`).join("");
  const draw=()=>{const q=$("#q").value.trim().toLowerCase(),c=$("#fc").value,k=$("#fk").value,m=$("#fm").value;
    const r=all.filter(e=>(!c||cegOf(e)===c)&&(!k||e.authorClasse===k)&&(!m||e.matiere===m)&&(!q||(e.authorType==="prof"&&(e.authorShort||"").toLowerCase().includes(q))));
    $("#list").innerHTML=r.length?r.map(e=>card(e)).join(""):'<p class="empty">Aucune épreuve trouvée.</p>';previews(root)};
  root.querySelectorAll("select").forEach(x=>x.onchange=draw);$("#q").oninput=draw;draw();bindCards(root,()=>all);
}
