/* Cytadel social: comments box, share and repost, image viewer, notifications with unread counts.
   Loaded before app.js; app.js calls socialInit(). */
const SOC={items:[],lb:{list:[],i:0}};
const PROF="profiles!social_posts_author_fkey(full_name,avatar_url,is_admin)";
const seenKey=()=>"cy_nseen_"+(me&&me.id);
const seenAt=()=>{try{return +localStorage.getItem(seenKey())||0}catch{return 0}};
const markSeen=()=>{try{localStorage.setItem(seenKey(),String(Date.now()))}catch{}};
function setBadge(el,n,label){if(!el)return;if(n>0){el.hidden=false;el.textContent=n>99?"99+":String(n);el.setAttribute("aria-label",n+" unread "+label)}else{el.hidden=true;el.textContent="";el.removeAttribute("aria-label")}}

/* ---------- comments ---------- */
const cmtRow=c=>{const au=c.profiles||{},can=me&&(c.author===me.id||me.p.is_admin);
return`<div class="cmt2" data-c="${c.id}">${avatarOf(au,"cav")}<div class="cbody"><div class="cmeta"><b>${esc(au.full_name||"Cytadel user")}</b><span>${timeago(c.created_at)}</span></div><p>${richText(c.text)}</p></div>${can?`<button class="cdel" data-act="delcmt" data-id="${c.id}" data-post="${c.post_id}" aria-label="Delete comment">${ic("trash")}</button>`:""}</div>`};
function setCmtCount(id,n){document.querySelectorAll(`[data-cmtcount="${id}"]`).forEach(e=>e.textContent=n||"")}
async function renderCmts(id,toEnd){const l=document.querySelector("#cmtlist");if(!l)return;
const{data,error}=await sb.from("post_comments").select("*,profiles!post_comments_author_fkey(full_name,avatar_url)").eq("post_id",id).order("created_at");
if(!document.querySelector("#cmtlist"))return;
if(error){l.innerHTML=`<p class="small center" style="padding:24px">Could not load comments. Check your connection and try again.</p>`;return}
const rows=data||[];
l.innerHTML=rows.length?rows.map(cmtRow).join(""):`<div class="empty cempty">${ic("comment")}<h3>No comments yet</h3><p>Be the first to share your thoughts.</p></div>`;
const n=document.querySelector("#cmtn");if(n)n.textContent=rows.length?"("+rows.length+")":"";
setCmtCount(id,rows.length);if(toEnd)l.scrollTop=l.scrollHeight}
async function openComments(id){const sh=document.querySelector("#cmtsheet");
sh.innerHTML=`<div class="csh"><div class="cshead"><b>Comments <span id="cmtn"></span></b><button class="ib" data-act="cmtclose" aria-label="Close comments">&times;</button></div><div class="cslist" id="cmtlist"><div class="skel"></div><div class="skel"></div></div>${me?`<form class="csform" data-form="comment2" data-id="${id}" autocomplete="off">${avatarOf(me.p,"cav")}<input name="text" placeholder="Write a comment..." maxlength="1000" required aria-label="Write a comment"><button class="csend" aria-label="Send comment">${ic("send")}</button></form>`:`<div class="csform"><a class="btn sm" href="#/login" data-act="cmtclose">Log in to comment</a></div>`}</div>`;
sh.showModal();await renderCmts(id,true)}

/* ---------- share and repost ---------- */
async function openShare(id){const sh=document.querySelector("#sharesheet"),url=location.origin+location.pathname+"#/post/"+id;
sh.innerHTML=`<div class="csh"><div class="cshead"><b>Share post</b><button class="ib" data-act="shclose" aria-label="Close">&times;</button></div><div class="shbody">${me?`<form class="repform" data-form="repost" data-id="${id}"><label for="rptext">Add your thoughts (optional)</label><textarea id="rptext" name="text" rows="3" maxlength="500" placeholder="Say something about this post..."></textarea><button class="btn acc full">${ic("repeat")} Repost to my feed</button></form>`:`<p class="small">Log in to repost this to your own feed.</p><a class="btn full" href="#/login" data-act="shclose">Log in</a>`}<div class="shopts"><button type="button" class="shopt" data-act="copylink" data-url="${esc(url)}">${ic("link")}<span>Copy link</span></button>${navigator.share?`<button type="button" class="shopt" data-act="nativeshare" data-url="${esc(url)}">${ic("share")}<span>Share to other apps</span></button>`:""}</div></div></div>`;
sh.showModal()}

/* ---------- image viewer ---------- */
function lbShow(){const lb=document.querySelector("#lightbox"),L=SOC.lb,u=L.list[L.i];if(!u)return;
lb.innerHTML=`<button class="lbx" data-act="lbclose" aria-label="Close image viewer">&times;</button>${L.list.length>1?`<button class="lbn lbp" data-act="lbprev" aria-label="Previous image">&lsaquo;</button><button class="lbn lbnx" data-act="lbnext" aria-label="Next image">&rsaquo;</button><div class="lbc">${L.i+1} / ${L.list.length}</div>`:""}<img src="${esc(u)}" alt="Full size image">`;if(!lb.open)lb.showModal()}

/* ---------- notifications ---------- */
async function getNotifs(){if(!me)return[];const uid=me.id,out=[],val=async p=>{try{const r=await p;return(r&&r.data)||[]}catch{return[]}};
const[en,rv,vr,ap,mine]=await Promise.all([
val(sb.from("enquiries").select("*").eq("to_profile",uid).order("created_at",{ascending:false}).limit(15)),
me.p.is_professional?val(sb.from("reviews").select("*").eq("profile_id",uid).order("created_at",{ascending:false}).limit(8)):[],
me.p.is_professional?val(sb.from("verification_requests").select("*").eq("profile_id",uid).in("status",["approved","rejected","more_info"]).order("reviewed_at",{ascending:false}).limit(3)):[],
val(sb.from("job_applications").select("*,jobs(title,employer)").order("created_at",{ascending:false}).limit(15)),
val(sb.from("social_posts").select("id,text").eq("author",uid).order("created_at",{ascending:false}).limit(60))]);
en.forEach(e=>out.push({t:e.created_at,k:"clipboard",h:`New ${esc(e.kind||"enquiry").toLowerCase()} from ${esc(e.name||"someone")}`,s:e.project_location,href:"#/dashboard"}));
rv.forEach(r=>out.push({t:r.created_at,k:"star",h:`New review: ${"★".repeat(r.rating||0)}`,s:r.comment,href:"#/dashboard"}));
vr.forEach(r=>out.push({t:r.reviewed_at||r.created_at,k:"shield",h:r.status==="approved"?"Your verification was approved":r.status==="rejected"?"Your verification was not approved":"More information needed for your verification",s:r.note,href:"#/dashboard"}));
ap.forEach(a=>{const t=(a.jobs&&a.jobs.title)||"a job";if(a.applicant===uid){if(a.status!=="Submitted")out.push({t:a.updated_at||a.created_at,k:"briefcase",h:`Your application for ${esc(t)} is now ${esc(a.status)}`,href:"#/myjobs"})}else if(a.jobs&&a.jobs.employer===uid&&a.status==="Submitted")out.push({t:a.created_at,k:"briefcase",h:`New application for ${esc(t)}`,s:a.applicant_name,href:"#/myjobs"})});
const ids=mine.map(x=>x.id),snip=id=>{const p=mine.find(x=>x.id===id);const t=((p&&p.text)||"").replace(/\s+/g," ").trim();return t?`"${esc(t.slice(0,60))}${t.length>60?"...":""}"`:"your post"};
if(ids.length){const[lk,cm,rp]=await Promise.all([
val(sb.from("post_likes").select("post_id,user_id,created_at").in("post_id",ids).neq("user_id",uid).order("created_at",{ascending:false}).limit(80)),
val(sb.from("post_comments").select("post_id,text,created_at,author,profiles!post_comments_author_fkey(full_name)").in("post_id",ids).neq("author",uid).order("created_at",{ascending:false}).limit(30)),
val(sb.from("social_posts").select("id,repost_of,created_at,author,profiles!social_posts_author_fkey(full_name)").in("repost_of",ids).neq("author",uid).order("created_at",{ascending:false}).limit(20))]);
const g={};lk.forEach(l=>{(g[l.post_id]=g[l.post_id]||[]).push(l)});
Object.entries(g).forEach(([pid,a])=>{const n=a.length;out.push({t:a[0].created_at,k:"heart",h:`${n>1?n+" people":"Someone"} liked ${snip(pid)}`,href:"#/post/"+pid})});
cm.forEach(c=>out.push({t:c.created_at,k:"comment",h:`${esc((c.profiles&&c.profiles.full_name)||"Someone")} commented on ${snip(c.post_id)}`,s:c.text,href:"#/post/"+c.post_id}));
rp.forEach(r=>out.push({t:r.created_at,k:"repeat",h:`${esc((r.profiles&&r.profiles.full_name)||"Someone")} reposted ${snip(r.repost_of)}`,href:"#/post/"+r.id}))}
return out.filter(x=>x.t).sort((a,b)=>new Date(b.t)-new Date(a.t))}
async function refreshNotifBadge(){const d=document.querySelector("#ndot");if(!d)return;if(!me){setBadge(d,0);return}
try{SOC.items=await getNotifs();const s=seenAt()||Date.now()-7*864e5;setBadge(d,SOC.items.filter(x=>+new Date(x.t)>s).length,"notifications")}catch{}}
async function openNotifPanel(){if(!me){dlg.innerHTML=`<h2>Notifications</h2><p class="small">Log in to see your notifications.</p><p><a class="btn sm" href="#/login" data-act="close">Log in</a></p>`;dlg.showModal();return}
const items=await getNotifs(),s=seenAt()||Date.now()-7*864e5;SOC.items=items;
dlg.innerHTML=`<div class="nhead"><h2>Notifications</h2><button class="ib" data-act="close" aria-label="Close">&times;</button></div>${items.length?`<div class="nlist">${items.map(x=>{const un=+new Date(x.t)>s;return`<a class="notif2${un?" unread":""}" href="${esc(x.href||"#/")}" data-act="close"><span class="nic">${ic(x.k)}</span><span class="nbody"><b>${x.h}</b>${x.s?`<span class="ns">${esc(String(x.s).slice(0,140))}</span>`:""}<span class="nt">${timeago(x.t)}</span></span>${un?'<i class="nun" aria-label="Unread"></i>':""}</a>`}).join("")}</div>`:`<div class="empty cempty">${ic("bell")}<h3>You're all caught up</h3><p>Likes, comments, enquiries, reviews and job updates will show here.</p></div>`}`;
dlg.showModal();markSeen();setBadge(document.querySelector("#ndot"),0,"notifications")}

/* ---------- new posts pill (instead of jumping the page) ---------- */
function socialNewPosts(){const h=location.hash.replace(/^#\/?/,"");if(h&&h!=="/")return;const fb=document.querySelector("#feedbox");if(!fb||document.querySelector("#newposts"))return;
fb.insertAdjacentHTML("beforebegin",`<button id="newposts" class="newposts" data-act="refreshfeed">${ic("arrow")} New posts. Tap to refresh</button>`)}

function socialInit(){
Object.assign(IC,{
repeat:'<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
link:'<path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"/>',
send:'<path d="m22 2-11 11"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2 2 9.3l6.9-1Z"/>',
check:'<path d="M20 6 9 17l-5-5"/>',plus:'<path d="M12 5v14M5 12h14"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'});
document.body.insertAdjacentHTML("beforeend",'<dialog id="cmtsheet" class="cmtsheet" aria-label="Comments"></dialog><dialog id="sharesheet" class="cmtsheet" aria-label="Share post"></dialog><dialog id="lightbox" class="lightbox" aria-label="Image viewer"></dialog>');
/* keep sheets above the on-screen keyboard */
if(window.visualViewport){const f=()=>{const v=visualViewport,r=document.documentElement.style;r.setProperty("--vvh",v.height+"px");r.setProperty("--kb",Math.max(0,innerHeight-v.height-v.offsetTop)+"px")};visualViewport.addEventListener("resize",f);visualViewport.addEventListener("scroll",f);f()}
Object.assign(ACT,{
cmtopen:b=>openComments(b.dataset.id),
cmtclose:()=>{const s=document.querySelector("#cmtsheet");if(s.open)s.close()},
delcmt:async b=>{if(!confirm("Delete this comment?"))return;const{error}=await sb.from("post_comments").delete().eq("id",b.dataset.id);if(error)throw error;await renderCmts(b.dataset.post,false)},
sharepost:b=>openShare(b.dataset.id),
shclose:()=>{const s=document.querySelector("#sharesheet");if(s.open)s.close()},
copylink:async b=>{const u=b.dataset.url;try{await navigator.clipboard.writeText(u);toast("Link copied")}catch{const t=document.createElement("textarea");t.value=u;document.body.appendChild(t);t.select();try{document.execCommand("copy");toast("Link copied")}catch{toast(u)}t.remove()}},
nativeshare:async b=>{try{await navigator.share({title:"Cytadel post",url:b.dataset.url})}catch(e){if(e&&e.name!=="AbortError")toast("Could not open sharing")}},
refreshfeed:()=>route(),
lbclose:()=>{const l=document.querySelector("#lightbox");if(l.open)l.close()},
lbnext:()=>{const L=SOC.lb;L.i=(L.i+1)%L.list.length;lbShow()},
lbprev:()=>{const L=SOC.lb;L.i=(L.i-1+L.list.length)%L.list.length;lbShow()},
openpost:b=>go("#/post/"+b.dataset.id)});
Object.assign(FORM,{
comment2:async(f,d)=>{const text=(d.text||"").trim();if(!text)return;const{error}=await sb.from("post_comments").insert({post_id:f.dataset.id,text});if(error)throw error;f.reset();await renderCmts(f.dataset.id,true);const i=f.querySelector("input");if(i)i.focus()},
repost:async(f,d)=>{if(!me)return go("#/login");const id=f.dataset.id,thought=(d.text||"").trim();
const g=async x=>(await sb.from("social_posts").select("*,"+PROF).eq("id",x).maybeSingle()).data;
let p=await g(id);if(!p)throw new Error("That post is no longer available.");
let orig=p;if(p.repost_of){orig=await g(p.repost_of);if(!orig)throw new Error("The original post was removed.")}
let dupe=false;try{const r=await sb.from("social_posts").select("id").eq("author",me.id).eq("repost_of",orig.id).limit(1);dupe=!!(r.data&&r.data.length)}catch{}
if(dupe)throw new Error("You already reposted this post.");
let{error}=await sb.from("social_posts").insert({text:thought,images:[],repost_of:orig.id});
if(error&&/repost_of|schema cache|column/i.test(error.message||"")){const nm=(orig.profiles&&orig.profiles.full_name)||"Cytadel user";
({error}=await sb.from("social_posts").insert({text:(thought?thought+"\n\n":"")+"Reposted from "+nm+":\n"+(orig.text||""),images:orig.images||[],video:orig.video||null}))}
if(error)throw error;const s=document.querySelector("#sharesheet");if(s.open)s.close();toast("Reposted to your feed");
const h=location.hash.replace(/^#\/?/,"");if(!h||h==="/")route()}});
/* image viewer: tap any image marked data-lb */
document.addEventListener("click",e=>{const im=e.target.closest("img[data-lb]");if(im){e.preventDefault();const scope=im.closest(".gal"),set=scope?[...scope.querySelectorAll("img")]:[im];SOC.lb={list:set.map(x=>x.currentSrc||x.src),i:Math.max(0,set.indexOf(im))};lbShow();return}
const t=e.target;if(t.tagName==="DIALOG"&&(t.id==="cmtsheet"||t.id==="sharesheet"||t.id==="lightbox"))t.close()});
document.addEventListener("keydown",e=>{const l=document.querySelector("#lightbox");if(!l||!l.open)return;if(e.key==="ArrowRight"&&SOC.lb.list.length>1)ACT.lbnext();else if(e.key==="ArrowLeft"&&SOC.lb.list.length>1)ACT.lbprev()});
/* unread counts stay fresh */
const tick=()=>{if(document.hidden||!me)return;refreshNotifBadge();if(typeof updateMsgBadge==="function")updateMsgBadge()};
setInterval(tick,60000);document.addEventListener("visibilitychange",tick);addEventListener("focus",tick);addEventListener("online",tick)}
