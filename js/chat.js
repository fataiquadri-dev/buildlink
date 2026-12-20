/* Cytadel Messages. Loaded before app.js; app.js calls chatInit(). */
let CHAT=null;
const mtime=d=>{const x=new Date(d),t=x.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});return x.toDateString()===new Date().toDateString()?t:x.toLocaleDateString([],{day:"numeric",month:"short"})+" "+t};
const avatarOf=(p,cls="cav")=>p&&p.avatar_url?`<img class="${cls}" src="${esc(p.avatar_url)}" alt="">`:`<div class="${cls}" style="display:grid;place-items:center;color:#fff;font-weight:700;background:linear-gradient(135deg,#1B4DB8,#0B1B33);border-radius:50%">${esc(ini(p&&p.full_name||"?"))}</div>`;
async function unreadMap(){const[un,st]=await Promise.all([sb.from("messages").select("conversation_id,created_at").is("read_at",null).neq("sender",me.id).limit(1000),sb.from("conversation_state").select("conversation_id,cleared_at")]);
const clr=Object.fromEntries((st.data||[]).map(x=>[x.conversation_id,x.cleared_at])),cnt={};(un.data||[]).forEach(m=>{if(!clr[m.conversation_id]||new Date(m.created_at)>new Date(clr[m.conversation_id]))cnt[m.conversation_id]=(cnt[m.conversation_id]||0)+1});return cnt}
async function updateMsgBadge(){const d=document.querySelector("#mdot");if(!d)return;if(!me){setBadge(d,0,"messages");return}try{const cnt=await unreadMap();setBadge(d,Object.values(cnt).reduce((a,b)=>a+b,0),"messages")}catch{}}
async function messages(){if(!me)return location.hash="#/login";
const[cv,st,cnt]=await Promise.all([sb.from("conversations").select("*").order("last_message_at",{ascending:false}),sb.from("conversation_state").select("*"),unreadMap()]);
const clr=Object.fromEntries((st.data||[]).map(x=>[x.conversation_id,x.cleared_at])),rows=(cv.data||[]).filter(c=>c.last_text&&(!clr[c.id]||new Date(c.last_message_at)>new Date(clr[c.id])));
const others=rows.map(c=>c.user_a===me.id?c.user_b:c.user_a);let P={};
if(others.length){const{data}=await sb.from("profiles").select("id,full_name,avatar_url").in("id",others);(data||[]).forEach(p=>P[p.id]=p)}
msg(`<div style="max-width:640px;margin:0 auto"><h1>Messages</h1><input id="msearch" placeholder="Search conversations" style="margin-bottom:12px">${rows.map(c=>{const o=P[c.user_a===me.id?c.user_b:c.user_a]||{},n=cnt[c.id];return`<a class="mrow${n?" unread":""}" href="#/chat/${c.id}" data-mrow="${esc((o.full_name||"").toLowerCase())}">${avatarOf(o)}<div class="mt"><b>${esc(o.full_name||"Cytadel user")}</b><span>${esc(c.last_text)}</span></div><div class="small">${mtime(c.last_message_at)}</div>${n?`<span class="un" aria-label="${n} unread">${n>99?"99+":n}</span>`:""}</a>`}).join("")||`<div class="empty">${ic("comment")}<h3>No messages yet</h3><p>Open a profile and tap Message to start a conversation.</p><a class="btn sm" href="#/list/pro">Find professionals</a></div>`}</div>`)}
async function chat(id){if(!me)return location.hash="#/login";
const{data:c}=await sb.from("conversations").select("*").eq("id",id).maybeSingle();if(!c)return msg("<h1>Conversation not found</h1><p><a href='#/messages'>Back to messages</a></p>");
const other=c.user_a===me.id?c.user_b:c.user_a;
const[a,b]=await Promise.all([sb.from("profiles").select("id,full_name,avatar_url,is_professional").eq("id",other).maybeSingle(),sb.from("blocks").select("blocked").eq("blocker",me.id).eq("blocked",other).maybeSingle()]);
const op=a.data||{};CHAT={id,other,name:op.full_name||"Cytadel user",blocked:!!b.data,pro:!!op.is_professional};
app.innerHTML=`<div class="chatwrap"><div class="chathead"><a class="ib" href="#/messages" aria-label="Back">&larr;</a>${avatarOf(op)}${op.is_professional?`<a class="nm" href="#/profile/${other}">${esc(CHAT.name)}</a>`:`<span class="nm">${esc(CHAT.name)}</span>`}<button class="ib" data-act="chatmenu" aria-label="Options">${ic("more")}</button></div><div id="msgs" class="msgs"></div>${CHAT.blocked?'<p class="small center" style="padding:12px">You blocked this user. Open the menu to unblock.</p>':`<form class="chatform" data-form="sendmsg" data-id="${id}"><label class="ib cimg" aria-label="Attach photo">${ic("image")}<input type="file" name="image" accept="image/*" hidden></label><input name="body" placeholder="Message" autocomplete="off"><button class="btn sm">Send</button></form>`}</div>`;
await renderMsgs(true)}
let RSEQ=0;
async function renderMsgs(scroll){const seq=++RSEQ;const box=document.querySelector("#msgs");if(!CHAT||!box)return;
const{data:st}=await sb.from("conversation_state").select("cleared_at").eq("conversation_id",CHAT.id).maybeSingle();
let q=sb.from("messages").select("*").eq("conversation_id",CHAT.id).order("created_at").limit(300);if(st&&st.cleared_at)q=q.gt("created_at",st.cleared_at);
const list=(await q).data||[];if(seq!==RSEQ)return;const paths=list.filter(m=>m.image).map(m=>m.image),urls={};
if(paths.length){const{data:s}=await sb.storage.from("chat").createSignedUrls(paths,3600);(s||[]).forEach(x=>{if(x.signedUrl)urls[x.path]=x.signedUrl})}
box.innerHTML=list.map(m=>{const mine=m.sender===me.id;return`<div class="bub ${mine?"bme":"bthem"}">${m.image&&urls[m.image]?`<img src="${esc(urls[m.image])}" alt="">`:""}${m.body?`<span>${esc(m.body)}</span>`:""}<small>${mtime(m.created_at)}${mine?(m.read_at?" &middot; Seen":" &middot; Sent"):""}</small></div>`}).join("")||'<p class="small center">No messages yet. Say hello.</p>';
if(list.some(m=>m.sender!==me.id&&!m.read_at)){await sb.from("messages").update({read_at:new Date().toISOString()}).eq("conversation_id",CHAT.id).neq("sender",me.id).is("read_at",null);updateMsgBadge()}
if(scroll)box.scrollTop=box.scrollHeight}
function chatInit(){
Object.assign(views,{messages,chat});Object.assign(TITLES,{messages:"Messages",chat:"Chat"});
Object.assign(ACT,{
messages:()=>go("#/messages"),
startchat:async b=>{if(!me)return go("#/login");const{data,error}=await sb.rpc("start_conversation",{other:b.dataset.id});if(error)throw error;if(dlg.open)dlg.close();go("#/chat/"+data)},
chatmenu:()=>{if(!CHAT)return;dlg.innerHTML=`<h2>${esc(CHAT.name)}</h2><div class="btns" style="flex-direction:column;align-items:stretch">${CHAT.pro?`<a class="btn sm line" href="#/profile/${CHAT.other}" data-act="close">View profile</a>`:""}<button class="btn sm line" data-act="${CHAT.blocked?"unblockuser":"blockuser"}">${CHAT.blocked?"Unblock user":"Block user"}</button><button class="btn sm line" data-act="reportuser">Report user</button><button class="btn sm line" data-act="delconv">Delete conversation</button><button class="btn sm line" data-act="close">Cancel</button></div><p class="small">Deleting only clears the conversation from your inbox. The other person keeps their copy.</p>`;dlg.showModal()},
blockuser:async()=>{const{error}=await sb.from("blocks").insert({blocked:CHAT.other});if(error)throw error;dlg.close();toast("User blocked");route()},
unblockuser:async()=>{const{error}=await sb.from("blocks").delete().eq("blocked",CHAT.other);if(error)throw error;dlg.close();toast("User unblocked");route()},
reportuser:async()=>{const r=prompt("Why are you reporting this user?");if(!r)return;const{error}=await sb.from("reports").insert({target_type:"profile",target_id:CHAT.other,reason:r});if(error)throw error;dlg.close();toast("Thank you. An administrator will review it.")},
delconv:async()=>{if(!confirm("Delete this conversation from your inbox?"))return;const{error}=await sb.from("conversation_state").upsert({conversation_id:CHAT.id,user_id:me.id,cleared_at:new Date().toISOString()},{onConflict:"conversation_id,user_id"});if(error)throw error;dlg.close();go("#/messages")}});
Object.assign(FORM,{sendmsg:async(f,d,fd)=>{const body=(d.body||"").trim(),img=fd.get("image");if(!body&&!(img&&img.size))return;let path=null;
if(img&&img.size){const file=await prep(img,1400,false);path=`${f.dataset.id}/${me.id}/${Date.now()}-${Math.random().toString(36).slice(2,7)}.jpg`;const{error:ue}=await sb.storage.from("chat").upload(path,file,{contentType:"image/jpeg"});if(ue)throw ue}
const{error}=await sb.from("messages").insert({conversation_id:f.dataset.id,body:body||null,image:path});if(error)throw error;f.reset();await renderMsgs(true)}});
document.addEventListener("input",e=>{if(e.target.id==="msearch"){const q=e.target.value.toLowerCase();document.querySelectorAll("[data-mrow]").forEach(r=>r.style.display=r.dataset.mrow.includes(q)?"":"none")}});
document.addEventListener("change",e=>{const t=e.target;if(t.name==="image"&&t.closest(".chatform")&&t.files&&t.files[0])toast("Photo attached. Tap Send.")});
try{sb.channel("messages-live").on("postgres_changes",{event:"INSERT",schema:"public",table:"messages"},p=>{if(!me)return;const m=p.new||{};if(m.sender!==me.id){updateMsgBadge();if(!(CHAT&&m.conversation_id===CHAT.id&&location.hash.startsWith("#/chat/"+CHAT.id)))toast("New message")}const h=location.hash;if(CHAT&&h.startsWith("#/chat/"+CHAT.id))renderMsgs(true);else if(h==="#/messages")route()}).on("postgres_changes",{event:"UPDATE",schema:"public",table:"messages"},()=>{if(CHAT&&location.hash.startsWith("#/chat/"+CHAT.id))renderMsgs(false);updateMsgBadge()}).subscribe();
sb.channel("social-live").on("postgres_changes",{event:"INSERT",schema:"public",table:"social_posts"},()=>{const h=location.hash.replace(/^#\/?/,"");if(!h||h==="/")socialNewPosts()}).subscribe()}catch{}}
