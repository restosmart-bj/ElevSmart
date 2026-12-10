import { db } from "./firebase.js";
import { doc, updateDoc, increment, addDoc, collection } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { esc, titre, toast, state, ago, cegOf, mask, su } from "./ui.js";
let pj;
const loadPdf=()=>pj??=new Promise((ok,ko)=>{const s=document.createElement("script"),B="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  s.src=B+"pdf.min.js";s.onload=()=>{pdfjsLib.GlobalWorkerOptions.workerSrc=B+"pdf.worker.min.js";ok(pdfjsLib)};s.onerror=ko;document.head.appendChild(s)});
export function previews(root){
  const io=new IntersectionObserver(es=>es.forEach(async en=>{if(!en.isIntersecting)return;const a=en.target;io.unobserve(a);
    try{const L=await loadPdf(),pg=await(await L.getDocument({url:a.dataset.pdf,isEvalSupported:false}).promise).getPage(1),vp=pg.getViewport({scale:1.4}),cv=document.createElement("canvas");
      cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
      a.prepend(cv);a.style.height=Math.round(cv.clientHeight/2)+"px"}catch{}}),{rootMargin:"200px"});
  root.querySelectorAll("[data-pdf]").forEach(a=>io.observe(a));
}
const att=u=>u.replace("/upload/","/upload/fl_attachment/");
const urls=e=>(e.fileUrls?.length?e.fileUrls:[e.fileUrl]).filter(u=>/^https:\/\/res\.cloudinary\.com\//.test(u||""));
export function card(e,mode){
  const U=urls(e),pdf=e.fileType==="pdf"||/\.pdf($|\?)/i.test(U[0]||""),who=e.authorShort||mask((e.authorLabel||"").split(",")[0])||"Utilisateur";
  const av=e.authorPhoto?`<img class="av" src="${su(e.authorPhoto)}" alt="">`:`<span class="av">${esc(who[0])}</span>`;
  const media=pdf?U.map(u=>`<a class="pdfprev" href="${su(u)}" target="_blank" data-pdf="${su(u)}"><span class="pi">📄 PDF</span><span class="po">Ouvrir l'épreuve</span></a>`).join("")
    :`<div class="imgs">${U.map(u=>`<a href="${su(u)}" target="_blank"><img src="${su(u)}" loading="lazy" alt=""></a>`).join("")}</div>${U.length>1?`<p class="by c">${U.length} photos · fais glisser →</p>`:""}`;
  const CU=e.correctionUrls?.length?e.correctionUrls:(e.correctionUrl?[e.correctionUrl]:[]);
  const note=CU.length?CU.map((u,i)=>`<a class="lk" href="${su(u)}" target="_blank">Voir la correction${CU.length>1?" "+(i+1):""}</a>`).join(" · ")
    :mode==="missing"?`<span class="tag">SANS CORRECTION</span> <label class="lk">Proposer la correction<input type="file" accept="image/*,application/pdf" multiple hidden></label>`:"La correction n'est pas publiée ici.";
  return `<article class="card ep" data-id="${esc(e.id)}"><div class="hd"><a class="plink" href="#/profil/${esc(e.authorId)}">${av}</a><div class="who"><a class="plink" href="#/profil/${esc(e.authorId)}"><b>${esc(who)}</b></a> ${e.authorVerified?'<span class="vf">✓ Prof Vérifié</span>':""} <small>· ${ago(e.createdAt)}</small><br><small>${esc(cegOf(e))}</small></div><button class="rep" data-a="report" title="Signaler">🚩</button></div>
  <h3>${esc(titre(e))}</h3>${media}<p class="by">${note}</p>
  <div class="act2"><button data-a="likes">👍 J'aime <b>${e.likes||0}</b></button><button data-a="share">↗️ Partager</button><button data-a="dl" title="Télécharger">⬇️</button><button class="sosb" data-a="sos" title="Élèves bloqués">🚨 <b>${e.sos||0}</b></button></div></article>`;
}
async function bump(e,f,c){
  try{await updateDoc(doc(db,"epreuves",e.id),{[f]:increment(1)});e[f]=(e[f]||0)+1;const n=c.querySelector(`[data-a=${f}] b`);if(n)n.textContent=e[f]}catch{toast("Erreur réseau")}
}
export function bindCards(root,get){
  root.addEventListener("click",ev=>{
    const b=ev.target.closest("[data-a]"),c=b?.closest(".ep");if(!c)return;
    const e=get().find(x=>x.id===c.dataset.id),a=b.dataset.a;if(!e)return;
    if(a==="report"){if(e.authorId===state.user.uid)return toast("C'est ta propre épreuve");if(localStorage["rp_"+e.id])return toast("Déjà signalé");
      if(!confirm("Signaler l'auteur de cette épreuve (fausse épreuve, usurpation de CEG…) ?"))return;
      addDoc(collection(db,"reports"),{targetId:e.authorId,targetLabel:e.authorShort||e.authorLabel||"",epreuveId:e.id,epreuveTitre:titre(e),reporterId:state.user.uid,status:"pending",at:Date.now()}).then(()=>{localStorage["rp_"+e.id]=1;toast("Signalement envoyé")}).catch(()=>toast("Erreur réseau"));return}
    if(a==="share")return void window.open("https://wa.me/?text="+encodeURIComponent(`${titre(e)} sur ElevSmart : ${location.origin+location.pathname}`));
    if(a==="dl"){urls(e).forEach((u,i)=>setTimeout(()=>{const l=document.createElement("a");l.href=att(u);l.download="";l.click()},i*600));bump(e,"downloads",c);return}
    const k=`r_${e.id}_${a}`;if(localStorage[k])return toast(a==="sos"?"Tu as déjà signalé ce blocage":"Déjà fait ✔");
    localStorage[k]=1;bump(e,a,c);
  });
}
