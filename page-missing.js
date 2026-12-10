import { db } from "./firebase.js";
import { collection, query, where, getDocs, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { state, label, titre, uploadMany, errMsg, toast } from "./ui.js";
import { card, bindCards, previews } from "./card.js";
export async function missingPage(root){
  root.innerHTML='<p class="empty">Chargement…</p>';
  const s=await getDocs(query(collection(db,"epreuves"),where("correctionUrl","==",null)));
  const all=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
  root.innerHTML=all.length?all.map(e=>card(e,"missing")).join(""):'<p class="empty">Toutes les épreuves ont une correction 🎉</p>';
  bindCards(root,()=>all);previews(root);
  root.addEventListener("change",async ev=>{
    const inp=ev.target;if(inp.type!=="file")return;const e=all.find(x=>x.id===inp.closest(".ep").dataset.id);
    try{const r=await uploadMany("corrections",inp.files);
      await addDoc(collection(db,"corrections"),{epreuveId:e.id,epreuveTitre:titre(e),fileUrl:r.urls[0],fileUrls:r.urls,fileType:r.type,authorId:state.user.uid,authorLabel:label(state.profile),createdAt:serverTimestamp()});
      toast("Correction envoyée, en attente de validation ✅");
    }catch(x){toast(errMsg(x))}});
}
