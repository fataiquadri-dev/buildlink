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
return`<div class="cmt2" data-c="${c.id}"><a href="#/user/${c.author}" data-act="cmtclose" aria-label="View profile">${avatarOf(au,"cav")}</a><div class="cbody"><div class="cmeta"><a class="uname" href="#/user/${c.author}" data-act="cmtclose"><b>${esc(au.full_name||"Cytadel user")}</b></a><span>${timeago(c.created_at)}</span></div><p>${richText(c.text)}</p></div>${can?`<button class="cdel" data-act="delcmt" data-id="${c.id}" data-post="${c.post_id}" aria-label="Delete comment">${ic("trash")}</button>`:""}</div>`};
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
const[en,rv,vr,ap,mine,fw]=await Promise.all([
val(sb.from("enquiries").select("*").eq("to_profile",uid).order("created_at",{ascending:false}).limit(15)),
me.p.is_professional?val(sb.from("reviews").select("*").eq("profile_id",uid).order("created_at",{ascending:false}).limit(8)):[],
me.p.is_professional?val(sb.from("verification_requests").select("*").eq("profile_id",uid).in("status",["approved","rejected","more_info"]).order("reviewed_at",{ascending:false}).limit(3)):[],
val(sb.from("job_applications").select("*,jobs(title,employer)").order("created_at",{ascending:false}).limit(15)),
val(sb.from("social_posts").select("id,text").eq("author",uid).order("created_at",{ascending:false}).limit(60)),
val(sb.from("follows").select("follower,created_at,profiles!follows_follower_fkey(full_name)").eq("followee",uid).order("created_at",{ascending:false}).limit(20))]);
fw.forEach(f=>out.push({t:f.created_at,k:"user",h:`${esc((f.profiles&&f.profiles.full_name)||"Someone")} started following you`,href:"#/user/"+f.follower}));
en.forEach(e=>out.push({t:e.created_at,k:"clipboard",h:`New ${esc(e.kind||"enquiry").toLowerCase()} from ${esc(e.name||"someone")}`,s:e.project_location,href:"#/dashboard"}));
rv.forEach(r=>out.push({t:r.created_at,k:"star",h:`New review: ${"★".repeat(r.rating||0)}`,s:r.comment,href:"#/dashboard"}));
vr.forEach(r=>out.push({t:r.reviewed_at||r.created_at,k:"shield",h:r.status==="approved"?"Your verification was approved":r.status==="rejected"?"Your verification was not approved":"More information needed for your verification",s:r.note,href:"#/dashboard"}));
ap.forEach(a=>{const t=(a.jobs&&a.jobs.title)||"a job";if(a.applicant===uid){if(a.status!=="Submitted")out.push({t:a.updated_at||a.created_at,k:"briefcase",h:`Your application for ${esc(t)} is now ${esc(a.status)}`,href:"#/myjobs?tab=applied"})}else if(a.jobs&&a.jobs.employer===uid&&a.status==="Submitted")out.push({t:a.created_at,k:"briefcase",h:`New application for ${esc(t)}`,s:a.applicant_name,href:"#/applicants/"+a.job_id})});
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
setInterval(tick,60000);document.addEventListener("visibilitychange",tick);addEventListener("focus",tick);addEventListener("online",tick);socialInit2()}

/* ---------- member profiles, follow, people search, saved posts ---------- */
const FOL={ok:true};
const noTable=e=>e&&/does not exist|schema cache|relation|42P01|PGRST205/i.test((e.message||"")+(e.code||""));
async function enrichPosts(rows){const ids=rows.map(x=>x.id);if(!ids.length)return[];const rids=[...new Set(rows.map(x=>x.repost_of).filter(Boolean))];
const[lk,cm,og]=await Promise.all([sb.from("post_likes").select("post_id,user_id").in("post_id",ids),sb.from("post_comments").select("id,post_id").in("post_id",ids),rids.length?sb.from("social_posts").select("*,"+PROF).in("id",rids):Promise.resolve({data:[]})]);
const O={};(og.data||[]).forEach(x=>O[x.id]=x);
return rows.map(p=>({...p,_likes:(lk.data||[]).filter(l=>l.post_id===p.id),_cmts:(cm.data||[]).filter(c=>c.post_id===p.id),_orig:O[p.repost_of]}))}
async function countOf(q){try{const r=await q;if(r.error){if(noTable(r.error))FOL.ok=false;return null}return r.count||0}catch{return null}}
async function memberPage(id){const{data:p}=await sb.from("profiles").select("*").eq("id",id).maybeSingle();
if(!p)return msg(`<h1>Profile not found</h1><p>This person may have removed their account. <a href="#/">Back home</a></p>`);
document.title=(p.full_name||"Member")+" | Cytadel";
const own=me&&me.id===id;
const[np,nf,ng,iF,iB,rows]=await Promise.all([
countOf(sb.from("social_posts").select("id",{count:"exact",head:true}).eq("author",id)),
countOf(sb.from("follows").select("follower",{count:"exact",head:true}).eq("followee",id)),
countOf(sb.from("follows").select("followee",{count:"exact",head:true}).eq("follower",id)),
me&&!own?sb.from("follows").select("followee").eq("follower",me.id).eq("followee",id).maybeSingle().then(r=>!!r.data,()=>false):false,
me&&!own?sb.from("blocks").select("blocked").eq("blocker",me.id).eq("blocked",id).maybeSingle().then(r=>!!r.data,()=>false):false,
sb.from("social_posts").select("*,"+PROF).eq("author",id).order("created_at",{ascending:false}).limit(25).then(r=>r.data||[],()=>[])]);
const posts=await enrichPosts(rows);
const pro=p.is_professional,where=[p.city,p.state].filter(Boolean).join(", "),role=pro?[p.category,where].filter(Boolean).join(" · "):(where||"Cytadel member");
const stats=`<div class="mstats"><div><b>${np??posts.length}</b><span>Posts</span></div>${FOL.ok?`<div><b id="fcount">${nf??0}</b><span>Followers</span></div><div><b>${ng??0}</b><span>Following</span></div>`:""}</div>`;
const acts=own?`<a class="btn sm" href="#/dashboard">Edit profile</a>`:`${FOL.ok?`<button class="btn sm${iF?" line":""}" id="folbtn" data-act="follow" data-id="${id}" data-on="${iF?1:0}">${iF?"Following":"Follow"}</button>`:""}${me?`<button class="btn sm line" data-act="startchat" data-id="${id}">Message</button>`:`<a class="btn sm" href="#/login">Log in to follow or message</a>`}${pro?`<a class="btn sm line" href="#/profile/${id}">Professional profile</a>`:""}${me?`<button class="btn sm line more2" data-act="membermenu" data-id="${id}" data-blocked="${iB?1:0}" aria-label="More options">${ic("more")}</button>`:""}`;
app.innerHTML=`<div class="wrap" style="max-width:640px;padding-top:20px"><section class="mhero">${avatarOf(p,"mav")}<div class="mname"><h1>${esc(p.full_name||"Cytadel user")}${p.is_admin?vmark({is_admin:true}):""}</h1><p class="mrole">${esc(role)}</p><div class="mbadges">${badges(p,true)}</div></div>${p.bio?`<p class="mbio">${richText(p.bio)}</p>`:""}${stats}<div class="btns mact">${acts}</div><p class="small mjoin">Joined ${esc(new Date(p.created_at).toLocaleDateString([],{month:"long",year:"numeric"}))}</p></section><h2 class="msec">Posts</h2>${posts.length?posts.map(socialCard).join(""):`<div class="empty cempty">${ic("clipboard")}<h3>No posts yet</h3><p>${own?"Share an update from the Home page.":"They haven't posted anything yet."}</p></div>`}</div>`}
async function peoplePage(a,q){const term=((q&&q.get("q"))||"").trim();let list=[];
if(term.length>=2){const r=await sb.from("profiles").select("id,full_name,avatar_url,category,city,state,is_professional,is_admin,verified,badges").ilike("full_name","%"+term.replace(/[%_,()]/g,"")+"%").limit(30);list=r.data||[]}
app.innerHTML=`<div class="wrap" style="max-width:640px;padding-top:20px"><h1 style="font-size:1.3rem">People</h1><form class="peoplesrch" data-form="peoplesearch"><input name="q" value="${esc(term)}" placeholder="Search people by name" autocomplete="off"><button class="btn sm">Search</button></form>${term.length<2?`<div class="empty cempty">${ic("user")}<h3>Find people</h3><p>Type at least two letters of a name.</p></div>`:list.length?list.map(x=>`<a class="mrow" href="#/user/${x.id}">${avatarOf(x)}<div class="mt"><b>${esc(x.full_name||"Cytadel user")}${x.is_admin?vmark({is_admin:true}):""}</b><span>${esc(x.is_professional?[x.category,x.city].filter(Boolean).join(" · ")||"Professional":"Member")}</span></div></a>`).join(""):`<div class="empty cempty">${ic("search")}<h3>No one found</h3><p>Try a different spelling.</p></div>`}</div>`}
async function savedPage(){if(!me)return location.hash="#/login";
const r=await sb.from("post_saves").select("post_id,created_at").eq("user_id",me.id).order("created_at",{ascending:false}).limit(40);
if(r.error&&noTable(r.error))return msg(`<h1>Saved posts</h1><p>This feature needs the latest database update (stage 11). See SETUP.md.</p>`);
const ids=(r.data||[]).map(x=>x.post_id);let posts=[];
if(ids.length){const pr=await sb.from("social_posts").select("*,"+PROF).in("id",ids);const order=Object.fromEntries(ids.map((x,i)=>[x,i]));posts=await enrichPosts((pr.data||[]).sort((a,b)=>order[a.id]-order[b.id]))}
app.innerHTML=`<div class="wrap" style="max-width:640px;padding-top:20px"><h1 style="font-size:1.3rem">Saved posts</h1>${posts.length?posts.map(socialCard).join(""):`<div class="empty cempty">${ic("clipboard")}<h3>Nothing saved yet</h3><p>Open a post's menu and tap Save post.</p></div>`}</div>`}
function socialInit2(){
Object.assign(views,{user:memberPage,people:peoplePage,saved:savedPage,settings:settingsPage});
Object.assign(TITLES,{user:"Profile",people:"People",saved:"Saved posts",settings:"Settings"});
Object.assign(ACT,{
feedtab:b=>{window.FEEDTAB=b.dataset.t;try{sessionStorage.setItem("cy_feedtab",b.dataset.t)}catch{}route()},
follow:async b=>{if(!me)return go("#/login");if(b.dataset.busy)return;b.dataset.busy="1";try{const id=b.dataset.id,on=b.dataset.on==="1";
const{error}=on?await sb.from("follows").delete().eq("follower",me.id).eq("followee",id):await sb.from("follows").insert({follower:me.id,followee:id});
if(error)throw new Error(noTable(error)?"Following needs the latest database update (stage 11).":error.message);
b.dataset.on=on?"0":"1";b.textContent=on?"Follow":"Following";b.classList.toggle("line",!on);const c=document.querySelector("#fcount");if(c)c.textContent=Math.max(0,(+c.textContent||0)+(on?-1:1))}finally{delete b.dataset.busy}},
savepost:async b=>{const id=b.dataset.id;const ex=await sb.from("post_saves").select("post_id").eq("user_id",me.id).eq("post_id",id).maybeSingle();
if(ex.error&&noTable(ex.error))throw new Error("Saving posts needs the latest database update (stage 11).");
if(ex.data){const{error}=await sb.from("post_saves").delete().eq("user_id",me.id).eq("post_id",id);if(error)throw error;toast("Removed from saved")}
else{const{error}=await sb.from("post_saves").insert({post_id:id});if(error)throw error;toast("Saved")}
if(dlg.open)dlg.close()},
membermenu:b=>{const id=b.dataset.id,bl=b.dataset.blocked==="1";dlg.innerHTML=`<h2>Options</h2><div class="btns" style="flex-direction:column;align-items:stretch"><button class="btn sm line" data-act="${bl?"unblockmember":"blockmember"}" data-id="${id}">${bl?"Unblock this person":"Block this person"}</button><button class="btn sm line" data-act="reportmember" data-id="${id}">Report this person</button><button class="btn sm line" data-act="close">Cancel</button></div><p class="small">Blocking stops them from messaging you.</p>`;dlg.showModal()},
blockmember:async b=>{const{error}=await sb.from("blocks").insert({blocked:b.dataset.id});if(error)throw error;dlg.close();toast("Blocked");route()},
unblockmember:async b=>{const{error}=await sb.from("blocks").delete().eq("blocked",b.dataset.id);if(error)throw error;dlg.close();toast("Unblocked");route()},
reportmember:async b=>{const r=prompt("Why are you reporting this person?");if(!r)return;const{error}=await sb.from("reports").insert({target_type:"profile",target_id:b.dataset.id,reason:r});if(error)throw error;dlg.close();toast("Thank you. An administrator will review it.")}});
Object.assign(FORM,{peoplesearch:async(f,d)=>{go("#/people?q="+encodeURIComponent((d.q||"").trim()))},
setpass:async(f,d)=>{if(d.password!==d.again)throw new Error("The two passwords do not match.");if(String(d.password).length<8)throw new Error("Use at least 8 characters.");const{error}=await sb.auth.updateUser({password:d.password});if(error)throw error;f.reset();toast("Password changed")}})}

/* ---------- account settings ---------- */
function settingsPage(){if(!me)return location.hash="#/login";const p=me.p||{},row=(l,v)=>`<div class="srow"><span>${l}</span><b>${v?esc(v):'<i class="small">Not added</i>'}</b></div>`,joined=p.created_at?new Date(p.created_at).toLocaleDateString([],{day:"numeric",month:"long",year:"numeric"}):"";
app.innerHTML=`<div class="wrap" style="max-width:640px;padding-top:20px"><h1 style="font-size:1.3rem">Settings</h1>
<section class="box sbox"><h2>Account</h2>${row("Email",me.email)}${row("Name",p.full_name)}${row("Phone",p.phone)}${row("Location",[p.city,p.state].filter(Boolean).join(", "))}${row("Account type",p.is_admin?"Administrator":p.is_professional?"Professional"+(p.category?" ("+p.category+")":""):"Member")}${row("Member since",joined)}<div class="btns"><a class="btn sm" href="#/dashboard">Edit my profile</a><a class="btn sm line" href="#/user/${me.id}">View my public profile</a></div></section>
<section class="box sbox"><h2>Password</h2><form data-form="setpass"><label for="np">New password (at least 8 characters)</label><input id="np" name="password" type="password" minlength="8" autocomplete="new-password" required><label for="np2">Confirm new password</label><input id="np2" name="again" type="password" minlength="8" autocomplete="new-password" required><p></p><button class="btn sm">Change password</button></form></section>
<section class="box sbox"><h2>My activity</h2><div class="slinks"><a href="#/myjobs?tab=posted">Jobs I posted and applicants</a><a href="#/myjobs?tab=applied">My job applications</a><a href="#/saved">Saved posts</a><a href="#/messages">Messages</a></div></section>
<section class="box sbox"><h2>Privacy and legal</h2><div class="slinks"><a href="#/privacy">Privacy policy</a><a href="#/terms">Terms of use</a><a href="#" data-act="locsettings">Location settings</a></div></section>
<section class="box sbox"><button class="btn line full" data-act="logout">Log out</button></section></div>`}
