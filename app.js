import { auth, db } from "./firebase.js";
import { onAuthStateChanged, sendEmailVerification } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, deleteDoc, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, esc, state, isAdmin, toast } from "./ui.js";
import { startSession, endSession } from "./security.js";
import { authPage } from "./page-auth.js";
import { homePage } from "./page-home.js";
import { publishPage } from "./page-publish.js";
import { missingPage } from "./page-missing.js";
import { videosPage } from "./page-videos.js";
import { adminPage } from "./page-admin.js";
import { annoncesPage } from "./page-annonces.js";
import { profilPage } from "./page-profil.js";
import { setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const routes={home:homePage,profil:profilPage,annonces:annoncesPage,missing:missingPage,videos:videosPage,publish:publishPage,admin:adminPage};
let prompt;addEventListener("beforeinstallprompt",e=>{e.preventDefault();prompt=e;$("#inst")?.classList.remove("hide")});
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js");
function shell(){
  $("#app").innerHTML=`<header><a class="logo" href="#/home"><img src="logo-mark.png" alt="" height="44"><span>ElevSmart</span></a><div class="hbtn"><button id="inst" class="ib ${prompt?"":"hide"}" title="Installer l'appli"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#1E40AF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button><a class="ib" href="#/profil/me" title="Mon profil"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#1E40AF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></a><button id="out" class="outb">Déconnexion</button></div></header>
  <nav><a href="#/home" data-r="home">Accueil</a><a href="#/annonces" data-r="annonces">Annonces</a><a href="#/missing" data-r="missing">Corrections manquantes</a><a href="#/videos" data-r="videos">Vidéos de l'Admin</a>${isAdmin()?'<a href="#/admin" data-r="admin">Admin</a>':""}</nav>
  <div id="ban"></div><main id="page"></main><a class="fab" href="#/publish" title="Publier une épreuve" aria-label="Publier une épreuve">+</a>`;
  $("#out").onclick=()=>endSession();
  $("#inst").onclick=async()=>{prompt.prompt();prompt=null;$("#inst").classList.add("hide")};
}
function route(){
  const [r,arg]=(location.hash.slice(2)||"home").split("/");const old=$("#page"),p=document.createElement("main");p.id="page";old.replaceWith(p);
  document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("on",a.dataset.r===r));
  (routes[r]||homePage)(p,arg);
}
function verifyScreen(){
  $("#app").innerHTML=`<main><div class="card"><h2>Vérifie ton email</h2><p>Nous avons envoyé un lien de vérification à <b>${esc(state.user.email)}</b>. Ouvre-le, puis reviens ici. Regarde aussi dans les spams.</p><button class="btn full" id="vk">J'ai vérifié mon email</button><button class="link" id="vr">Renvoyer le lien</button><button class="link" id="vo">Sortir</button></div></main>`;
  $("#vk").onclick=async()=>{await auth.currentUser.reload();if(auth.currentUser.emailVerified)location.reload();else toast("Email pas encore vérifié")};
  $("#vr").onclick=()=>sendEmailVerification(auth.currentUser).then(()=>toast("Lien envoyé à "+auth.currentUser.email+". Regarde aussi dans les spams.")).catch(e=>toast("Échec : "+(e.code||e.message)));
  $("#vo").onclick=()=>endSession(null,false);
}
async function banner(){
  let h="";const n=await getDoc(doc(db,"notices",state.user.uid)).catch(()=>null);
  if(n?.exists())h+=`<div class="info"><span>${esc(n.data().text)}</span><button id="nok">OK</button></div>`;
  if(state.profile.type==="prof"&&state.profile.status==="pending")h+='<div class="info">Votre carte est en cours de vérification par ElevSmart. Vous serez débloqué sous 24h.</div>';
  $("#ban").innerHTML=h;const o=$("#nok");if(o)o.onclick=()=>{deleteDoc(doc(db,"notices",state.user.uid)).catch(()=>{});o.parentElement.remove()};
}
let ua;
function watchAlerts(){let first=true;ua?.();ua=onSnapshot(collection(db,"alerts"),s=>{const l=$("[data-r=admin]");if(l)l.textContent=s.size?`Admin 🔔${s.size}`:"Admin";
  if(first&&s.size)toast(`🔔 ${s.size} alerte(s) de sécurité`);else if(!first&&s.docChanges().some(c=>c.type==="added"))toast("🔔 Tentative suspecte : un compte vient d'être bloqué");first=false},()=>{})}
onAuthStateChanged(auth,async u=>{
  if(window.__deleting)return;
  state.user=u;if(!u){ua?.();state.profile=null;return authPage($("#app"))}
  for(let i=0;i<6&&!state.profile;i++){const s=await getDoc(doc(db,"users",u.uid));if(s.exists())state.profile=s.data();else await new Promise(r=>setTimeout(r,700))}
  if(!state.profile)return void($("#app").innerHTML='<div class="card">Profil introuvable. <button class="btn" onclick="location.reload()">Réessayer</button></div>');
  if(state.profile.blocked){await endSession("Ton compte est bloqué suite à des signalements. Contacte l'administrateur.",false);return}
  if(state.profile.status==="refused"){await endSession("Votre carte n'a pas été acceptée.",false);return}
  if(!state.user.emailVerified&&!isAdmin())return verifyScreen();
  setDoc(doc(db,"profiles",state.user.uid),{first:state.profile.name.trim().split(/\s+/)[0],etab:state.profile.etab,photoUrl:state.profile.photoUrl||"",type:state.profile.type},{merge:true}).catch(()=>{});
  localStorage.es_last=JSON.stringify({email:state.user.email,first:state.profile.name.trim().split(/\s+/)[0],photoUrl:state.profile.photoUrl||""});
  shell();banner();route();startSession();if(isAdmin())watchAlerts();
});
addEventListener("hashchange",()=>{if(state.profile)route()});
