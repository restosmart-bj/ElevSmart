import { auth } from "./firebase.js";
import { verifyPasswordResetCode, confirmPasswordReset, applyActionCode } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { pwError, resetExpired } from "./security.js";
import { $ } from "./ui.js";
const q=new URLSearchParams(location.search),code=q.get("oobCode"),root=$("#app");
history.replaceState(null,"",location.pathname);
const show=h=>{root.innerHTML=`<main><img src="logo.png" alt="ElevSmart" style="display:block;margin:14px auto;width:50%;max-width:120px"><div class="card c">${h}</div></main>`};
const back='<a class="btn" href="./">Retour à la connexion</a>';
const expired=()=>show(`<h2>Lien expiré</h2><p>Lien expiré, demandez un nouveau lien.</p>${back}`);
(async()=>{
  if(q.get("mode")==="verifyEmail"&&code){try{await applyActionCode(auth,code);return show(`<h2>Email vérifié</h2><p>Tu peux maintenant te connecter.</p>${back}`)}catch{return expired()}}
  if(q.get("mode")!=="resetPassword"||!code||resetExpired(q.get("continueUrl")))return expired();
  try{await verifyPasswordResetCode(auth,code)}catch{return expired()}
  show('<h2>Nouveau mot de passe</h2><form id="f"><input id="p1" type="password" placeholder="Nouveau mot de passe" required><input id="p2" type="password" placeholder="Confirmer le mot de passe" required><p class="err" id="err"></p><button class="btn full">Enregistrer</button></form><p class="by">8 caractères minimum, avec au moins 1 chiffre.</p>');
  $("#f").onsubmit=async e=>{e.preventDefault();const a=$("#p1").value,err=m=>{$("#err").textContent=m};
    if(a!==$("#p2").value)return err("Les deux mots de passe sont différents.");
    const pe=pwError(a);if(pe)return err(pe);
    try{await confirmPasswordReset(auth,code,a);show(`<h2>Mot de passe modifié</h2><p>Tu peux te connecter.</p>${back}`)}catch{expired()}};
})();
