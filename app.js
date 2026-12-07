import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, state, isAdmin, toast } from "./ui.js";
import { startSession, endSession } from "./security.js";
import { authPage } from "./page-auth.js";
import { homePage } from "./page-home.js";
import { publishPage } from "./page-publish.js";
import { missingPage } from "./page-missing.js";
import { videosPage } from "./page-videos.js";
import { adminPage } from "./page-admin.js";
const routes={home:homePage,missing:missingPage,videos:videosPage,publish:publishPage,admin:adminPage};
let prompt;addEventListener("beforeinstallprompt",e=>{e.preventDefault();prompt=e;$("#inst")?.classList.remove("hide")});
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js");
function shell(){
  $("#app").innerHTML=`<header><a class="logo" href="#/home"><img src="logo-mark.png" alt="" height="44"><span>ElevSmart</span></a><div class="hbtn"><button id="inst" class="btn sm orange ${prompt?"":"hide"}">Installer l'appli</button><button id="out" class="btn sm ghost">Sortir</button></div></header>
  <nav><a href="#/home" data-r="home">Épreuves</a><a href="#/missing" data-r="missing">Corrections manquantes</a><a href="#/videos" data-r="videos">Vidéos de l'Admin</a>${isAdmin()?'<a href="#/admin" data-r="admin">Admin</a>':""}</nav>
  <main id="page"></main><a class="fab" href="#/publish">+ Publier</a>`;
  $("#out").onclick=()=>endSession();
  $("#inst").onclick=async()=>{prompt.prompt();prompt=null;$("#inst").classList.add("hide")};
}
function route(){
  const r=(location.hash.slice(2)||"home");const old=$("#page"),p=document.createElement("main");p.id="page";old.replaceWith(p);
  document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("on",a.dataset.r===r));
  (routes[r]||homePage)(p);
}
let ua;
function watchAlerts(){let first=true;ua?.();ua=onSnapshot(collection(db,"alerts"),s=>{const l=$("[data-r=admin]");if(l)l.textContent=s.size?`Admin 🔔${s.size}`:"Admin";
  if(first&&s.size)toast(`🔔 ${s.size} alerte(s) de sécurité`);else if(!first&&s.docChanges().some(c=>c.type==="added"))toast("🔔 Tentative suspecte : un compte vient d'être bloqué");first=false},()=>{})}
onAuthStateChanged(auth,async u=>{
  state.user=u;if(!u){ua?.();state.profile=null;return authPage($("#app"))}
  for(let i=0;i<6&&!state.profile;i++){const s=await getDoc(doc(db,"users",u.uid));if(s.exists())state.profile=s.data();else await new Promise(r=>setTimeout(r,700))}
  if(!state.profile)return void($("#app").innerHTML='<div class="card">Profil introuvable. <button class="btn" onclick="location.reload()">Réessayer</button></div>');
  if(state.profile.blocked){await endSession("Ton compte est bloqué suite à des signalements. Contacte l'administrateur.",false);return}
  shell();route();startSession();if(isAdmin())watchAlerts();
});
addEventListener("hashchange",()=>{if(state.profile)route()});
