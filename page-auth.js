import { auth, db } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, opts, DEPTS, MATIERES, CLASSES, toast } from "./ui.js";
const ERR={"auth/invalid-credential":"Email ou mot de passe incorrect","auth/email-already-in-use":"Cet email est déjà utilisé","auth/weak-password":"Mot de passe trop court (6 caractères min.)"};
export function authPage(root){
  let signup=false,type="eleve";
  const draw=()=>{
    root.innerHTML=`<main><img src="logo.png" alt="ElevSmart" style="display:block;margin:14px auto;width:70%;max-width:260px"><div class="card"><h2>${signup?"Créer un compte":"Connexion"}</h2><form id="f">
    <div class="${signup?"":"hide"}" id="su"><div class="tabs"><button type="button" data-t="eleve" class="on">Élève</button><button type="button" data-t="prof">Professeur / Pro</button></div>
    <input name="name" placeholder="Nom"><div id="ce"><select name="classe">${opts(CLASSES,"Classe")}</select></div>
    <div id="cp" class="hide"><select name="matiere">${opts(MATIERES,"Matière enseignée")}</select></div>
    <input name="etab" placeholder="Établissement"><select name="dept">${opts(DEPTS,"Département")}</select><input name="ville" placeholder="Ville / Village"></div>
    <input name="email" type="email" placeholder="Email" required><input name="pw" type="password" placeholder="Mot de passe" required minlength="6">
    <button class="btn full">${signup?"S'inscrire":"Se connecter"}</button></form>
    <button class="link" id="sw">${signup?"J'ai déjà un compte":"Créer un compte"}</button></div></main>`;
    root.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{type=b.dataset.t;
      root.querySelectorAll("[data-t]").forEach(x=>x.classList.toggle("on",x===b));
      $("#ce").classList.toggle("hide",type!=="eleve");$("#cp").classList.toggle("hide",type!=="prof")});
    $("#sw").onclick=()=>{signup=!signup;draw()};
    $("#f").onsubmit=async ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target));
      try{
        if(!signup)return void await signInWithEmailAndPassword(auth,d.email,d.pw);
        const need=type==="eleve"?["name","classe","etab","dept","ville"]:["name","matiere","etab","dept","ville"];
        if(need.some(k=>!d[k]?.trim()))return toast("Remplis tous les champs du profil");
        const c=await createUserWithEmailAndPassword(auth,d.email,d.pw);
        const p={type,name:d.name.trim(),etab:d.etab.trim(),dept:d.dept,ville:d.ville.trim(),role:"user",verified:false,createdAt:serverTimestamp()};
        if(type==="eleve")p.classe=d.classe;else p.matiere=d.matiere;
        await setDoc(doc(db,"users",c.user.uid),p);location.reload();
      }catch(e){toast(ERR[e.code]||e.message)}};
  };draw();
}
