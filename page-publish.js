import { db } from "./firebase.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, opts, MATIERES, ANNEES, state, mask, uploadMany, errMsg, toast } from "./ui.js";
export function publishPage(root){
  const p=state.profile;
  if(p.type==="prof"&&p.status==="pending")return void(root.innerHTML='<div class="card"><h2>En attente de validation</h2><p>Votre carte est en cours de vérification par ElevSmart. Vous serez débloqué sous 24h.</p></div>');
  root.innerHTML=`<div class="card"><h2>Publier une épreuve</h2><form id="f">
  <select name="matiere" required>${opts(MATIERES,"Matière (obligatoire)")}</select>
  <input name="etab" placeholder="CEG / Établissement (facultatif)"><select name="annee">${opts(ANNEES,"Année de l'épreuve (facultatif)")}</select>
  <label class="by">📷 Jusqu'à 10 photos à la fois, ou 2 PDF maximum</label><input type="file" name="files" accept="image/*,application/pdf" multiple required>
  <p class="by" id="cnt"></p><button class="btn full" id="go">Publier</button></form></div>`;
  $("[name=files]").onchange=e=>{$("#cnt").textContent=e.target.files.length?`${e.target.files.length} fichier(s) choisi(s)`:""};
  $("#f").onsubmit=async ev=>{ev.preventDefault();const f=ev.target,d=Object.fromEntries(new FormData(f));
    $("#go").disabled=true;
    try{const r=await uploadMany("epreuves",f.files.files);
      await addDoc(collection(db,"epreuves"),{matiere:d.matiere,etab:d.etab.trim(),annee:d.annee,fileUrl:r.urls[0],fileUrls:r.urls,fileType:r.type,correctionUrl:null,
        authorId:state.user.uid,authorShort:mask(p.name),authorPhoto:p.photoUrl||"",authorEtab:p.etab,authorType:p.type,authorClasse:p.type==="eleve"?p.classe:"",authorVerified:!!p.verified,
        likes:0,merci:0,sos:0,downloads:0,createdAt:serverTimestamp()});
      toast("Épreuve publiée ✅");location.hash="#/home";
    }catch(e){toast(errMsg(e));$("#go").disabled=false}};
}
