import { db } from "./firebase.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, opts, SERIES, MATIERES, ANNEES, state, label, upload, toast } from "./ui.js";
export function publishPage(root){
  const p=state.profile;
  root.innerHTML=`<div class="card"><h2>Publier une épreuve</h2><form id="f">
  <select name="exam" required>${opts(["BEPC","BAC"],"Examen")}</select><select name="serie" id="se">${opts(SERIES,"Série (BAC)")}</select>
  <select name="matiere" required>${opts(MATIERES,"Matière")}</select><select name="annee" required>${opts(ANNEES,"Année")}</select>
  <input name="etab" placeholder="Établissement d'origine (si possible)">
  <label>📷 Photo ou PDF de l'épreuve</label><input type="file" name="file" accept="image/*,application/pdf" required>
  <label>✅ Correction (optionnel)</label><input type="file" name="corr" accept="image/*,application/pdf">
  <button class="btn full" id="go">Publier</button></form></div>`;
  $("[name=exam]").onchange=e=>{$("#se").classList.toggle("hide",e.target.value==="BEPC")};
  $("#f").onsubmit=async ev=>{ev.preventDefault();const f=ev.target,d=Object.fromEntries(new FormData(f));
    if(d.exam==="BAC"&&!d.serie)return toast("Choisis la série");
    $("#go").disabled=true;toast("Envoi en cours…");
    try{
      const fileUrl=await upload("epreuves",f.file.files[0]);
      const correctionUrl=f.corr.files[0]?await upload("epreuves",f.corr.files[0]):null;
      await addDoc(collection(db,"epreuves"),{exam:d.exam,serie:d.exam==="BAC"?d.serie:"",matiere:d.matiere,annee:d.annee,etab:d.etab||"",
        fileUrl,correctionUrl,fileType:f.file.files[0].type,authorId:state.user.uid,authorLabel:label(p),authorVerified:!!p.verified,
        likes:0,merci:0,sos:0,downloads:0,createdAt:serverTimestamp()});
      toast("Épreuve publiée ✅");location.hash="#/home";
    }catch(e){toast(e.message);$("#go").disabled=false}};
}
