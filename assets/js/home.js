import {configured,getFeatures,card} from "./shared.js";
const featured=document.querySelector("#featuredGrid"),latest=document.querySelector("#latestGrid");
if(!configured){featured.innerHTML=latest.innerHTML='<div class="empty">Connect your Supabase project to display published photography. See README.md.</div>';}
else try{const [a,b]=await Promise.all([getFeatures({featured:true,limit:4}),getFeatures({limit:6})]);featured.innerHTML=a.length?a.map(card).join(""):'<div class="empty">No featured photography published yet.</div>';latest.innerHTML=b.length?b.map(card).join(""):'<div class="empty">New photography features will appear here soon.</div>';}catch(e){featured.innerHTML=latest.innerHTML=`<div class="empty">Could not load photography: ${e.message}</div>`;}
