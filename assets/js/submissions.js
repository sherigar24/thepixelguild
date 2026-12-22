import {supabase,requireAdmin,escapeHtml,notice} from "./shared.js";
const session=await requireAdmin();if(!session)throw new Error("Admin login required");
const rows=document.querySelector("#submissionRows"),filter=document.querySelector("#statusFilter"),detail=document.querySelector("#submissionDetail");
let submissions=[];
async function load(){
 rows.innerHTML='<tr><td colspan="6">Loading…</td></tr>';
 let q=supabase.from("photo_submissions").select("*").order("submitted_at",{ascending:false});
 if(filter.value!=="all")q=q.eq("status",filter.value);
 const {data,error}=await q;
 if(error){rows.innerHTML=`<tr><td colspan="6">${escapeHtml(error.message)}</td></tr>`;return;}
 submissions=data||[];
 if(!submissions.length){rows.innerHTML='<tr><td colspan="6">No submissions in this view.</td></tr>';return;}
 rows.innerHTML=submissions.map(s=>`<tr><td>${escapeHtml(s.photo_title)}<br><span class="hint">${escapeHtml(s.id.slice(0,8))}</span></td><td>${escapeHtml(s.photographer_name)}<br><span class="hint">${escapeHtml(s.email)}</span></td><td>${escapeHtml(s.category)}</td><td>${new Date(s.submitted_at).toLocaleDateString()}</td><td>${escapeHtml(s.status)}</td><td><button class="outline" data-view="${s.id}">Review</button></td></tr>`).join("");
}
function esc(v){return escapeHtml(v||"");}
rows.addEventListener("click",e=>{const id=e.target.dataset.view;if(id)showDetail(id);});
async function showDetail(id){
 const s=submissions.find(x=>x.id===id);if(!s)return;
 const {data:img,error}=await supabase.storage.from("photo-submissions").createSignedUrl(s.image_path,300);
 if(error){notice(error.message,true);return;}
 detail.classList.remove("hidden");
 detail.innerHTML=`<p class="eyebrow">Submission review</p><h2 class="section-title">${esc(s.photo_title)}</h2><img src="${img.signedUrl}" alt="" style="max-width:100%;max-height:520px;object-fit:contain;background:#080808"><p><strong>Photographer:</strong> ${esc(s.photographer_name)} · ${esc(s.country)}</p><p><strong>Email:</strong> <a class="credit" href="mailto:${encodeURIComponent(s.email)}">${esc(s.email)}</a></p><p><strong>Instagram:</strong> ${esc(s.instagram)}</p><p><strong>Category:</strong> ${esc(s.category)}</p><p><strong>Story:</strong><br>${esc(s.story)}</p><p><strong>Submitted:</strong> ${new Date(s.submitted_at).toLocaleString()}</p><div class="actions"><button class="gold" id="approveSubmission" ${s.status==="approved"?"disabled":""}>Approve & add to gallery</button><button class="outline" id="rejectSubmission" ${s.status==="rejected"?"disabled":""}>Reject</button><button class="danger" id="deleteSubmission">Delete submission</button></div><p class="hint">Approval copies the photograph to the public photography bucket and creates a published feature. Confirm you have permission to publish before approving.</p>`;
 document.querySelector("#approveSubmission").addEventListener("click",()=>approve(s));
 document.querySelector("#rejectSubmission").addEventListener("click",()=>changeStatus(s,"rejected"));
 document.querySelector("#deleteSubmission").addEventListener("click",()=>remove(s));
 detail.scrollIntoView({behavior:"smooth",block:"start"});
}
async function approve(s){
 if(!confirm("Approve this photograph and publish it in the public gallery? Confirm that publication permission is in place."))return;
 const b=document.querySelector("#approveSubmission");b.disabled=true;
 try{
  const {data:file,error:downErr}=await supabase.storage.from("photo-submissions").download(s.image_path);if(downErr)throw downErr;
  const ext=(s.image_path.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");
  const publicPath=`submission-${s.id}.${ext}`;
  const {error:upErr}=await supabase.storage.from("photography").upload(publicPath,file,{upsert:true,contentType:file.type||"image/jpeg"});if(upErr)throw upErr;
  const slug=(s.photo_title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"photograph")+"-"+s.id.slice(0,6);
  const {error:featureErr}=await supabase.from("features").insert({title:s.photo_title,slug,excerpt:s.story?.slice(0,280)||null,appreciation:s.story||null,category:s.category,photographer_name:s.photographer_name,photographer_country:s.country,image_path:publicPath,image_alt:s.photo_title,image_credit:`Photograph by ${s.photographer_name}`,permission_note:"Approved by The Pixel Guild editorial team following contributor submission.",published_at:new Date().toISOString(),is_published:true,is_featured:false});
  if(featureErr){await supabase.storage.from("photography").remove([publicPath]);throw featureErr;}
  const {error:statusErr}=await supabase.from("photo_submissions").update({status:"approved",reviewed_at:new Date().toISOString()}).eq("id",s.id);if(statusErr)throw statusErr;
  notice("Approved and published successfully.");detail.classList.add("hidden");await load();
 }catch(err){notice(err.message||"Could not approve submission.",true);b.disabled=false;}
}
async function changeStatus(s,status){
 const {error}=await supabase.from("photo_submissions").update({status,reviewed_at:new Date().toISOString()}).eq("id",s.id);
 if(error){notice(error.message,true);return;}notice(`Submission marked ${status}.`);detail.classList.add("hidden");await load();
}
async function remove(s){
 if(!confirm("Permanently delete this submission and its private uploaded photograph?"))return;
 const {error:storageError}=await supabase.storage.from("photo-submissions").remove([s.image_path]);if(storageError){notice(storageError.message,true);return;}
 const {error}=await supabase.from("photo_submissions").delete().eq("id",s.id);
 if(error){notice(error.message,true);return;}notice("Submission deleted.");detail.classList.add("hidden");await load();
}
filter.addEventListener("change",load);await load();
