import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET } from "./config.js";
export const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
export const supabase = configured ? createClient(SUPABASE_URL,SUPABASE_ANON_KEY) : null;
export const bucket = STORAGE_BUCKET;
export const $ = s => document.querySelector(s);
export function notice(message, error=false){const el=$("#notice");if(!el)return;el.textContent=message;el.style.display="block";el.style.borderColor=error?"#8b4141":"#76643a";}
export function escapeHtml(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
export function slugify(v=""){return v.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"photography-feature";}
export function imageUrl(path){if(!path)return "";return path.startsWith("http")?path:supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;}
export async function getFeatures({published=true,limit=100,featured=false}={}){if(!supabase)return [];let q=supabase.from("features").select("*").order("created_at",{ascending:false}).limit(limit);if(published)q=q.eq("is_published",true);if(featured)q=q.eq("is_featured",true);const {data,error}=await q;if(error)throw error;return data||[];}
export function card(f){return `<a class="photo" href="feature.html?slug=${encodeURIComponent(f.slug)}"><img src="${escapeHtml(imageUrl(f.image_path)||"assets/images/placeholder.svg")}" alt="${escapeHtml(f.image_alt||f.title||"Photography")}" loading="lazy"><p class="eyebrow">${escapeHtml(f.category||"Photography")}</p><h3>${escapeHtml(f.title||"Untitled feature")}</h3><p class="muted">By ${escapeHtml(f.photographer_name||"Photographer")}</p></a>`;}
export async function requireAdmin(){
  if(!supabase){
    location.href="login.html";
    return null;
  }

  const {
    data: { session },
    error: sessionError
  } = await supabase.auth.getSession();

  if(sessionError || !session){
    location.href="login.html";
    return null;
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_pixel_guild_admin");

  if(adminError || isAdmin !== true){
    await supabase.auth.signOut();
    location.href="login.html";
    return null;
  }

  return session;
}
document.addEventListener("DOMContentLoaded",()=>{const b=$("#menuButton"),n=$("#mobileNav");if(b&&n)b.addEventListener("click",()=>n.classList.toggle("open"));});
