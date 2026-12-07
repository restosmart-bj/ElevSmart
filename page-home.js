import { db } from "./firebase.js";
import { collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, opts, SERIES, MATIERES, ANNEES } from "./ui.js";
import { card, bindCards } from "./card.js";
export async function homePage(root){
  root.innerHTML=`<div class="card filters"><select id="fx">${opts(["BEPC","BAC"],"Examen")}</select><select id="fs">${opts(SERIES,"Série")}</select>
  <select id="fm">${opts(MATIERES,"Matière")}</select><select id="fa">${opts(ANNEES,"Année")}</select></div><div id="list"><p class="empty">Chargement…</p></div>`;
  const s=await getDocs(query(collection(db,"epreuves"),orderBy("createdAt","desc"),limit(200)));
  const all=s.docs.map(d=>({id:d.id,...d.data()}));
  const draw=()=>{const f={exam:$("#fx").value,serie:$("#fs").value,matiere:$("#fm").value,annee:$("#fa").value};
    const shown=all.filter(e=>Object.entries(f).every(([k,v])=>!v||String(e[k])===v));
    $("#list").innerHTML=shown.length?shown.map(e=>card(e)).join(""):'<p class="empty">Aucune épreuve trouvée.</p>'};
  root.querySelectorAll("select").forEach(x=>x.onchange=()=>{if($("#fx").value==="BEPC")$("#fs").value="";draw()});
  draw();bindCards(root,()=>all);
}
