import { auth, db } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, deleteUser, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, setDoc, getDoc, deleteDoc, getDocs, collection, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, esc, opts, DEPTS, MATIERES, CLASSES, toast, upload, compress, su, errMsg } from "./ui.js";
import { pwError, lockInfo, recordFail, clearAttempts, sendReset, LOCKMSG } from "./security.js";
const ERR={"auth/invalid-credential":"Email ou mot de passe incorrect","auth/email-already-in-use":"Cet email est déjà utilisé","auth/weak-password":"Mot de passe trop faible","auth/too-many-requests":LOCKMSG};
const RULES=["Ne publier que de vraies épreuves.","Ne pas usurper un CEG.","Photo de profil = soi-même.","3 signalements = compte bloqué.","Tes données ne sont jamais vendues.","Tu peux demander la suppression de ton compte en contactant l'administrateur d'ElevSmart sur WhatsApp : <a href='https://wa.me/2290148953713' target='_blank'>+229 01 48 95 37 13</a>."];
function rules(){
  const o=document.createElement("div");o.className="ov";
  o.innerHTML=`<h2>Politique de Confidentialité et Règles de la Communauté</h2><ol>${RULES.map(r=>`<li>${r}</li>`).join("")}</ol><button class="btn full" id="x">J'ai compris</button>`;
  document.body.appendChild(o);o.querySelector("#x").onclick=()=>o.remove();
}
const invite=()=>window.open("https://wa.me/?text="+encodeURIComponent("Rejoins-moi sur ElevSmart, l'appli pour partager et télécharger les épreuves : "+location.origin+location.pathname));
export function authPage(root){
  let signup=false,type="eleve",cap={a:0,b:0},last=null,mode="login",menu=false;
  try{last=JSON.parse(localStorage.es_last||"null")}catch{}
  const say=t=>{$("#err").textContent=t};
  const showCap=()=>{cap={a:2+Math.floor(Math.random()*7),b:2+Math.floor(Math.random()*7)};$("#cap").classList.remove("hide");$("#q").textContent=`${cap.a} + ${cap.b} = ?`;$("#ans").value="";$("#robot").checked=false};
  const capOk=()=>$("#robot").checked&&+$("#ans").value===cap.a+cap.b;
  const CAP='<div id="cap" class="hide card"><label class="chk"><input type="checkbox" id="robot"> Je ne suis pas un robot</label><p id="q"></p><input id="ans" inputmode="numeric" placeholder="Réponse"></div>';
  async function tryLogin(em,pw){
    const li=await lockInfo(em);
    if(li.locked){say(LOCKMSG);return false}
    if(li.count>=2&&!capOk()){showCap();say("Coche « Je ne suis pas un robot » et réponds au calcul.");return false}
    try{await signInWithEmailAndPassword(auth,em,pw);clearAttempts(em);return true}
    catch(e){
      if(["auth/invalid-credential","auth/wrong-password","auth/user-not-found"].includes(e.code)){
        const r=await recordFail(em,li.count);if(r.lock){say(LOCKMSG);return false}
        if(r.n>=2)showCap();say(`Email ou mot de passe incorrect (${r.n}/5)`);return false}
      say(ERR[e.code]||errMsg(e));return false}
  }
  async function wipe(){
    const u=auth.currentUser,uid=u.uid,pr=(await getDoc(doc(db,"users",uid))).data()||{};
    if(pr.blocked||pr.status==="refused")throw new Error("Suppression impossible : contacte l'administrateur.");
    const m=await getDocs(query(collection(db,"epreuves"),where("authorId","==",uid)));
    await Promise.all(m.docs.map(d=>deleteDoc(d.ref)));
    await Promise.all(["profiles","presence","sessions","notices"].map(c=>deleteDoc(doc(db,c,uid)).catch(()=>{})));
    await deleteDoc(doc(db,"users",uid));await deleteUser(u);
    ["es_last","es_sid","es_act"].forEach(k=>localStorage.removeItem(k));
  }
  const draw=()=>{
    const pick=last&&!signup,del=mode==="delete";
    root.innerHTML=pick?`<main><img src="logo.png" alt="ElevSmart" style="display:block;margin:14px auto;width:50%;max-width:110px">
    <div class="card c" style="position:relative"><button class="ib mn" id="mn" title="Menu">⋯</button>
    ${menu?'<div class="menu"><button id="del">🗑️ Supprimer mon compte</button><button id="rm">Retirer ce compte de cet appareil</button></div>':""}
    ${last.photoUrl?`<img class="av big" src="${su(last.photoUrl)}" alt="">`:`<span class="av big">${esc((last.first||"?")[0])}</span>`}
    <h2>${esc(last.first)}</h2><p class="by">${esc(last.email)}</p>
    ${del?'<p class="warn">Supprimer définitivement ton compte ? Tes épreuves publiées seront aussi supprimées. Entre ton mot de passe pour confirmer.</p>':""}
    <form id="f"><input type="hidden" name="email" value="${esc(last.email)}"><input name="pw" type="password" placeholder="Mot de passe" required>${CAP}<p class="err" id="err"></p>
    <button class="btn full ${del?"danger":""}" id="sb">${del?"Supprimer définitivement":"Se connecter"}</button></form>
    ${del?'<button class="link" id="cn">Annuler</button>':'<button class="link" id="fg">Mot de passe oublié ?</button><button class="btn ghost full" id="inv">👋 Inviter un ami sur ElevSmart</button><button class="link" id="nw">Créer un compte</button>'}</div></main>`
    :`<main><img src="logo.png" alt="ElevSmart" style="display:block;margin:14px auto;width:50%;max-width:120px"><div class="card"><h2>${signup?"Créer un compte":"Connexion"}</h2><form id="f">
    <div class="${signup?"":"hide"}" id="su"><div class="tabs"><button type="button" data-t="eleve" class="on">Élève</button><button type="button" data-t="prof">Professeur / Pro</button></div>
    <input name="name" placeholder="Prénom et Nom (ex : Hermann Agbamate)"><div id="ce"><select name="classe">${opts(CLASSES,"Classe")}</select></div>
    <div id="cp" class="hide"><select name="matiere">${opts(MATIERES,"Matière enseignée")}</select><input name="wa" type="tel" placeholder="Numéro WhatsApp (+229...)"><label class="by">🪪 Photo de ta carte professeur / enseignant (obligatoire)</label><input type="file" name="carte" accept="image/*"></div>
    <input name="etab" placeholder="Établissement"><select name="dept">${opts(DEPTS,"Département")}</select><input name="ville" placeholder="Ville / Village">
    <label class="by">📷 Photo de profil (toi-même, optionnel)</label><input type="file" name="photo" accept="image/*"></div>
    <input name="email" type="email" placeholder="Email" required><input name="pw" type="password" placeholder="Mot de passe" required>
    ${signup?'<p class="by">8 caractères minimum, avec au moins 1 chiffre.</p>':""}${CAP}
    ${signup?'<div class="chk"><input type="checkbox" id="pol"><span>J\'ai lu et j\'accepte la <a href="#" id="pl">Politique de Confidentialité et les Règles de la Communauté</a> d\'ElevSmart.</span></div>':""}
    <p class="err" id="err"></p><button class="btn full" id="sb" ${signup?"disabled":""}>${signup?"Créer mon compte":"Se connecter"}</button></form>
    ${signup?"":'<button class="link" type="button" id="fg2">Mot de passe oublié ?</button>'}<button class="link" id="sw">${signup?"J'ai déjà un compte":"Créer un compte"}</button></div></main>`;
    if(pick){
      $("#mn").onclick=()=>{menu=!menu;draw()};
      if(menu){$("#del").onclick=()=>{mode="delete";menu=false;draw()};$("#rm").onclick=()=>{localStorage.removeItem("es_last");last=null;menu=false;draw()}}
      if(del)$("#cn").onclick=()=>{mode="login";draw()};
      else{$("#inv").onclick=invite;$("#nw").onclick=()=>{signup=true;draw()};
        $("#fg").onclick=()=>sendReset(last.email).then(()=>toast("Email de réinitialisation envoyé")).catch(()=>toast("Réessaie dans quelques minutes"))}
    }else{
      root.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{type=b.dataset.t;
        root.querySelectorAll("[data-t]").forEach(x=>x.classList.toggle("on",x===b));
        $("#ce").classList.toggle("hide",type!=="eleve");$("#cp").classList.toggle("hide",type!=="prof")});
      const f2=$("#fg2");if(f2)f2.onclick=()=>{const em=$("[name=email]").value.trim();if(!em)return say("Entre ton email ci-dessus.");sendReset(em).then(()=>toast("Si ce compte existe, un email vient d'être envoyé.")).catch(()=>toast("Une erreur est survenue, réessayez."))};
      $("#sw").onclick=()=>{signup=!signup;draw()};
      if(signup){$("#pol").onchange=e=>{$("#sb").disabled=!e.target.checked};$("#pl").onclick=e=>{e.preventDefault();rules()}}
    }
    $("#f").onsubmit=async ev=>{ev.preventDefault();say("");const f=ev.target,d=Object.fromEntries(new FormData(f)),em=d.email.trim().toLowerCase();
      try{
        if(!signup){
          if(del)window.__deleting=true;
          if(!await tryLogin(em,d.pw)){window.__deleting=false;return}
          if(del){
            try{await wipe();window.__deleting=false;toast("Ton compte a été supprimé.");setTimeout(()=>location.reload(),1500)}
            catch(e){window.__deleting=false;await signOut(auth).catch(()=>{});toast(errMsg(e))}
          }
          return;
        }
        const need=type==="eleve"?["name","classe","etab","dept","ville"]:["name","matiere","etab","dept","ville"];
        if(need.some(k=>!d[k]?.trim()))return say("Remplis tous les champs du profil.");
        const wa=(d.wa||"").replace(/[\s.-]/g,"");
        if(type==="prof"){if(!/^\+?\d{8,15}$/.test(wa))return say("Numéro WhatsApp invalide (ex : +22901xxxxxxxx).");if(!f.carte.files[0])return say("La photo de ta carte professeur est obligatoire.")}
        const pe=pwError(d.pw);if(pe)return say(pe);
        if(!$("#pol").checked)return say("Accepte la politique pour continuer.");
        let photoUrl="";if(f.photo.files[0])photoUrl=await upload("profils",f.photo.files[0],["image/"],5);
        let carteUrl="";if(type==="prof")carteUrl=await upload("cartes",await compress(f.carte.files[0]),["image/"],10);
        const c=await createUserWithEmailAndPassword(auth,em,d.pw);
        const p={type,name:d.name.trim(),etab:d.etab.trim(),dept:d.dept,ville:d.ville.trim(),email:em,photoUrl,role:"user",verified:false,policyAcceptedAt:serverTimestamp(),createdAt:serverTimestamp()};
        if(type==="eleve")p.classe=d.classe;else{p.matiere=d.matiere;p.whatsapp=wa;p.carteUrl=carteUrl;p.status="pending"}
        await setDoc(doc(db,"users",c.user.uid),p);await sendEmailVerification(c.user).catch(()=>{});location.reload();
      }catch(e){window.__deleting=false;say(ERR[e.code]||errMsg(e))}};
  };draw();
}
