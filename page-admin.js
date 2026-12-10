import { db } from "./firebase.js";
import { collection, query, orderBy, limit, where, getDocs, doc, updateDoc, deleteDoc, setDoc, Timestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { $, esc, su, errMsg, isAdmin, titre, toast } from "./ui.js";
const hm=t=>new Date(t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
const av=p=>p.photoUrl?`<img class="av" src="${su(p.photoUrl)}" alt="">`:`<span class="av">${esc((p.name||"?")[0])}</span>`;
export async function adminPage(root){
  if(!isAdmin())return void(root.innerHTML='<p class="empty">Accès réservé à l\'administrateur.</p>');
  root.innerHTML='<p class="empty">Chargement…</p>';
  const d0=new Date();d0.setHours(0,0,0,0);const D=d0.getTime(),now=Date.now(),DAY=864e5;
  const [sos,cor,us,pr,ep,rp,al]=await Promise.all([
    getDocs(query(collection(db,"epreuves"),orderBy("sos","desc"),limit(20))),
    getDocs(collection(db,"corrections")),getDocs(collection(db,"users")),getDocs(collection(db,"presence")),
    getDocs(query(collection(db,"epreuves"),where("createdAt",">=",Timestamp.fromMillis(D)))),
    getDocs(query(collection(db,"reports"),where("status","==","pending"))),
    getDocs(query(collection(db,"alerts"),orderBy("at","desc"),limit(20)))]);
  const U=us.docs.map(d=>({id:d.id,...d.data()})),ms=u=>u.createdAt?.toMillis?.()||0;
  const P=pr.docs.map(d=>d.data()),online=P.filter(p=>p.lastSeen>=now-300000).sort((a,b)=>b.loginAt-a.loginAt);
  const R=rp.docs.map(d=>({id:d.id,...d.data()})),G={};
  R.forEach(r=>{const g=G[r.targetId]??={label:r.targetLabel,by:new Set(),n:0};g.by.add(r.reporterId);g.n++});
  for(const [t,g] of Object.entries(G)){const u=U.find(x=>x.id===t);
    if(g.by.size>=3&&u&&!u.blocked&&u.role!=="admin"){await updateDoc(doc(db,"users",t),{blocked:true});u.blocked=true}}
  const days=[...Array(7)].map((_,i)=>{const s=D-(6-i)*DAY;return{l:new Date(s).toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit"}),n:U.filter(u=>ms(u)>=s&&ms(u)<s+DAY).length}});
  const mx=Math.max(1,...days.map(x=>x.n)),cegs=[...new Set(U.map(u=>u.etab).filter(Boolean))].sort();
  const profs=U.filter(u=>u.type==="prof"&&(u.status==="pending"||(!u.status&&!u.verified))),bl=U.filter(u=>u.blocked);
  const st=(n,l)=>`<div class="stat"><b>${n}</b><small>${l}</small></div>`;
  root.innerHTML=`<div class="card"><h2>📊 Tableau de bord</h2><div class="stats">
  ${st(U.length,"Inscrits au total")}${st(U.filter(u=>ms(u)>=D).length,"Nouveaux aujourd'hui")}${st(U.filter(u=>ms(u)>=D-6*DAY).length,"Nouveaux cette semaine")}
  ${st(online.length,"En ligne maintenant")}${st(P.filter(p=>p.lastSeen>=D||p.loginAt>=D).length,"Connectés aujourd'hui")}${st(ep.size,"Épreuves publiées aujourd'hui")}${st(R.length,"Signalements en attente")}</div></div>
  <div class="card"><h2>🟢 En ligne maintenant</h2>${online.map(p=>`<div class="row"><span>${av(p)}${esc(p.name)}<br><small>${esc(p.etab)}</small></span><small>${hm(p.loginAt)}</small></div>`).join("")||'<p class="empty">Personne</p>'}</div>
  <div class="card"><h2>Inscriptions sur 7 jours</h2><div class="chart">${days.map(x=>`<div class="bar"><b>${x.n}</b><i style="height:${x.n/mx*80}px"></i><small>${x.l}</small></div>`).join("")}</div></div>
  <div class="card"><h2>Inscrits par CEG</h2><select id="ceg"><option value="">Tous les CEG</option>${cegs.map(c=>`<option>${esc(c)}</option>`).join("")}</select><div id="cegl"></div></div>
  <div class="card"><h2>🔔 Alertes de sécurité (${al.size})</h2>${al.docs.map(d=>{const a=d.data(),u=U.find(x=>x.email===a.email);
    return `<div class="row"><span>Tentative suspecte sur le compte de ${esc(u?.name||a.email)} à ${hm(a.at)}, ${a.count} échecs, CEG : ${esc(u?.etab||"inconnu")}</span><button class="btn sm" data-al="${esc(d.id)}">Vu</button></div>`}).join("")||'<p class="empty">Aucune alerte</p>'}</div>
  <div class="card"><h2>🚩 Signalements (${Object.keys(G).length})</h2><p class="by">3 personnes différentes = blocage automatique à l'ouverture de cette page.</p>${Object.entries(G).map(([t,g])=>
    `<div class="row"><span>${esc(g.label)}<br><small>${g.n} signalement(s), ${g.by.size} personne(s)</small></span><span><button class="btn sm orange" data-ban="${esc(t)}">Bloquer</button> <button class="btn sm ghost" data-ig="${esc(t)}">Ignorer</button></span></div>`).join("")||'<p class="empty">Aucun</p>'}
    ${bl.map(u=>`<div class="row"><span>⛔ ${esc(u.name)}</span><button class="btn sm" data-ub="${esc(u.id)}">Débloquer</button></div>`).join("")}</div>
  <div class="card"><h2>🆘 Épreuves les plus bloquantes</h2><p class="by">Pour savoir quelle vidéo faire.</p>
  ${sos.docs.filter(d=>d.data().sos>0).map(d=>`<div class="row"><span>${esc(titre(d.data()))}</span><span class="badge red">🆘 ${d.data().sos}</span></div>`).join("")||'<p class="empty">Aucun SOS</p>'}</div>
  <div class="card"><h2>Corrections à valider (${cor.size})</h2>${cor.docs.map(d=>{const c=d.data();
    return `<div class="row"><span>${esc(c.epreuveTitre)}<br><small>${esc(c.authorLabel)}</small></span><span>${(c.fileUrls||[c.fileUrl]).map((u,i)=>`<a class="btn sm ghost" href="${su(u)}" target="_blank">Voir${(c.fileUrls||[]).length>1?" "+(i+1):""}</a>`).join(" ")}
    <button class="btn sm" data-ok="${esc(d.id)}" data-e="${esc(c.epreuveId)}" data-u="${esc(c.fileUrl)}">Valider</button><button class="btn sm orange" data-no="${esc(d.id)}">Rejeter</button></span></div>`}).join("")||'<p class="empty">Rien à valider</p>'}</div>
  <div class="card"><h2>Professeurs en attente (${profs.length})</h2>${profs.map(p=>`<div class="pf"><b>${esc(p.name)}</b><br><small>CEG : ${esc(p.etab)} · Matière : ${esc(p.matiere)}</small><br><small>WhatsApp : ${esc(p.whatsapp||"non renseigné")}</small>${p.carteUrl?`<a href="${su(p.carteUrl)}" target="_blank"><img class="carte" src="${su(p.carteUrl)}" alt="Carte professeur"></a>`:'<p class="by">Pas de carte (ancien compte)</p>'}<div class="acts"><button class="btn sm" data-v="${esc(p.id)}">VALIDER</button><button class="btn sm orange" data-rf="${esc(p.id)}">REFUSER</button></div></div>`).join("")||'<p class="empty">Aucun</p>'}</div>`;
  root.onchange=e=>{if(e.target.id!=="ceg")return;const v=e.target.value,L=U.filter(u=>!v||u.etab===v);
    $("#cegl").innerHTML=v?`<p class="by">${L.length} inscrit(s)</p>`+L.map(u=>`<div class="row"><span>${av(u)}${esc(u.name)}<br><small>${esc(u.type==="prof"?"Prof de "+u.matiere:u.classe)} - ${esc(u.ville)}</small></span></div>`).join("")
      :cegs.map(c=>`<div class="row"><span>${esc(c)}</span><b>${U.filter(u=>u.etab===c).length}</b></div>`).join("")};
  root.onchange({target:{id:"ceg",value:""}});
  const close=async(t)=>Promise.all(R.filter(r=>r.targetId===t).map(r=>updateDoc(doc(db,"reports",r.id),{status:"closed"})));
  root.onclick=async ev=>{const b=ev.target.closest("button");if(!b)return;const k=b.dataset;
    try{
      if(k.ok){await updateDoc(doc(db,"epreuves",k.e),{correctionUrl:k.u,correctionUrls:cor.docs.find(x=>x.id===k.ok)?.data().fileUrls||[k.u]});await deleteDoc(doc(db,"corrections",k.ok))}
      else if(k.no)await deleteDoc(doc(db,"corrections",k.no));
      else if(k.al)await deleteDoc(doc(db,"alerts",k.al));
      else if(k.ban){await updateDoc(doc(db,"users",k.ban),{blocked:true});await close(k.ban)}
      else if(k.ig)await close(k.ig);
      else if(k.ub)await updateDoc(doc(db,"users",k.ub),{blocked:false});
      else if(k.v){await updateDoc(doc(db,"users",k.v),{verified:true,status:"approved"});await setDoc(doc(db,"notices",k.v),{text:"Votre compte Professeur est validé",at:Date.now()});await setDoc(doc(db,"profiles",k.v),{verified:true},{merge:true});
        const m=await getDocs(query(collection(db,"epreuves"),where("authorId","==",k.v)));
        await Promise.all(m.docs.map(x=>updateDoc(x.ref,{authorVerified:true})))}
      else if(k.rf){await updateDoc(doc(db,"users",k.rf),{status:"refused"});await setDoc(doc(db,"notices",k.rf),{text:"Votre carte n'a pas été acceptée",at:Date.now()})}
      else return;
      toast("Fait ✅");adminPage(root);
    }catch(e){toast(errMsg(e))}};
}
