import {supabase,configured} from "./shared.js";
const form=document.querySelector("#photoSubmissionForm");
const notice=document.querySelector("#submissionNotice");
const button=document.querySelector("#submitPhotoButton");
const fileInput=document.querySelector("#photo_file");
const preview=document.querySelector("#filePreview");
function show(message,error=false){notice.textContent=message;notice.style.display="block";notice.style.borderColor=error?"#8b4141":"#76643a";notice.scrollIntoView({behavior:"smooth",block:"center"});}
fileInput.addEventListener("change",()=>{
 const f=fileInput.files?.[0]; preview.textContent="";
 if(!f)return;
 if(!["image/jpeg","image/png","image/webp"].includes(f.type)){fileInput.value="";show("Please choose a JPG, PNG or WebP image.",true);return;}
 if(f.size>10*1024*1024){fileInput.value="";show("The image is larger than 10 MB. Please choose a smaller file.",true);return;}
 preview.textContent=`Selected: ${f.name} (${(f.size/1024/1024).toFixed(2)} MB)`;
});
form.addEventListener("submit",async e=>{
 e.preventDefault();
 if(form.website.value.trim())return; // honeypot
 if(!configured){show("The submission service is not configured. Please try again later or email the editorial team.",true);return;}
 const file=fileInput.files?.[0];
 if(!file){show("Please choose a photograph to upload.",true);return;}
 if(file.size>10*1024*1024){show("The image must be 10 MB or smaller.",true);return;}
 button.disabled=true;button.textContent="Submitting…";
 let uploadedPath=null;
 try{
  const cleanName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-").slice(-90);
  uploadedPath=`${crypto.randomUUID()}-${cleanName}`;
  const {error:uploadError}=await supabase.storage.from("photo-submissions").upload(uploadedPath,file,{contentType:file.type,upsert:false});
  if(uploadError)throw uploadError;
  const row={
   photographer_name:form.photographer_name.value.trim(),
   email:form.email.value.trim(),
   instagram:form.instagram.value.trim()||null,
   country:form.country.value.trim()||null,
   category:form.category.value,
   photo_title:form.photo_title.value.trim(),
   story:form.story.value.trim()||null,
   image_path:uploadedPath,
   status:"pending"
  };
  const {data,error}=await supabase.from("photo_submissions").insert(row).select("id").single();
  if(error)throw error;
  // Email is sent by the database-triggered Supabase Edge Function, not from browser code.
  show("Thank you! Your photograph has been submitted for editorial review. We will contact you by email if we need more information.");
  form.reset();preview.textContent="";
 }catch(err){
  if(uploadedPath)await supabase.storage.from("photo-submissions").remove([uploadedPath]).catch(()=>{});
  show(err?.message||"We could not submit your photograph. Please try again.",true);
 }finally{button.disabled=false;button.textContent="Submit Your Photograph";}
});
