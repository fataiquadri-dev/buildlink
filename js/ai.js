/* Cytadel AI (client). Loaded before app.js; app.js calls aiInit(). */
const AI_NO_SCREEN=["chat","messages","admin","myjobs","dashboard","login","register","reset"];
const AI_CHIPS=["Explain this page to me","Write a professional summary for my CV","Calculate concrete for a 6 m x 4 m slab, 150 mm thick","Draft a BOQ outline for a 2-bedroom bungalow","Write a post about my latest project","Give me interview questions for a site engineer"];
const AI={file:null,history:[],busy:false,view:"chat",uid:null,past:[],startTs:Date.now()};
const aiStarts=()=>{try{return JSON.parse(localStorage.getItem("cy_ai_starts")||"[]")}catch{return[]}};
function aiMarkStart(){AI.startTs=Date.now();try{const a=aiStarts();a.push(AI.startTs);localStorage.setItem("cy_ai_starts",JSON.stringify(a.slice(-300)))}catch{}}
function cleanMath(t){let s=String(t||"");
const tex=x=>x.replace(/\\text\{([^}]*)\}/g,"$1").replace(/\\mathrm\{([^}]*)\}/g,"$1").replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g,"($1) / ($2)").replace(/\\sqrt\{([^}]*)\}/g,"√($1)").replace(/\\times/g,"×").replace(/\\div/g,"÷").replace(/\\cdot/g,"·").replace(/\\approx/g,"≈").replace(/\\pm/g,"±").replace(/\\leq?/g,"≤").replace(/\\geq?/g,"≥").replace(/\\(left|right|quad|qquad|,|;|!)/g," ").replace(/\\%/g,"%").replace(/\\_/g,"_").replace(/\\\\/g," ").replace(/\^\{?2\}?/g,"²").replace(/\^\{?3\}?/g,"³").replace(/[{}]/g,"").replace(/ {2,}/g," ").trim();
s=s.replace(/\$\$([\s\S]+?)\$\$/g,(m,x)=>"\n"+tex(x)+"\n").replace(/\\\[([\s\S]+?)\\\]/g,(m,x)=>"\n"+tex(x)+"\n").replace(/\\\(([\s\S]+?)\\\)/g,(m,x)=>tex(x));
s=s.replace(/\$([^$\n]+?)\$/g,(m,x)=>(/\\[a-zA-Z]+|[\^_=]/.test(x)||/^\s*[A-Za-z]{1,3}\s*$/.test(x))?tex(x):m);
return s.replace(/\n{3,}/g,"\n\n")}
function aiGroups(rows){const st=aiStarts(),out=[];let g=null,prev=0;for(const r of rows){const t=new Date(r.created_at).getTime();
if(!g||t-prev>30*60*1000||st.some(x=>x>prev&&x<=t)){g={start:t,msgs:[]};out.push(g)}g.msgs.push({role:r.role,content:r.content});prev=t}return out}
function mdHtml(t){const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/`([^`]+)`/g,"<code>$1</code>").replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g,"$1<i>$2</i>");let out="",list=null,tbl=[];
const fl=()=>{if(list){out+=`</${list}>`;list=null}},ft=()=>{if(tbl.length){const rows=tbl.filter(r=>!/^\s*\|?\s*:?-{2,}/.test(r)).map(r=>r.trim().replace(/^\||\|$/g,"").split("|").map(c=>inl(c.trim())));out+=`<div class="aitbl"><table>${rows.map((r,i)=>`<tr>${r.map(c=>i?`<td>${c}</td>`:`<th>${c}</th>`).join("")}</tr>`).join("")}</table></div>`;tbl=[]}};
for(const ln of String(t||"").split("\n")){if(/^\s*\|.*\|\s*$/.test(ln)){fl();tbl.push(ln);continue}ft();let m;
if(m=ln.match(/^\s*[-*]\s+(.*)/)){if(list!=="ul"){fl();out+="<ul>";list="ul"}out+=`<li>${inl(m[1])}</li>`}
else if(m=ln.match(/^\s*\d+[.)]\s+(.*)/)){if(list!=="ol"){fl();out+="<ol>";list="ol"}out+=`<li>${inl(m[1])}</li>`}
else{fl();if(/^\s*([-*_])\1{2,}\s*$/.test(ln))out+="<hr>";else if(m=ln.match(/^#{1,4}\s+(.*)/))out+=`<h4>${inl(m[1])}</h4>`;else if(ln.trim())out+=`<p>${inl(ln)}</p>`}}
fl();ft();return out}
function screenText(){const v=location.hash.slice(2).split("/")[0]||"";if(AI_NO_SCREEN.includes(v))return"";const el=document.querySelector("#app");return("Page: "+document.title+" ("+(location.hash||"#/")+")\n"+(el?el.innerText||"":"")).replace(/\n{3,}/g,"\n\n").slice(0,6000)}
async function aiCall(body){const{data:{session}}=await sb.auth.getSession();if(!session)throw new Error("Please log in to use Cytadel AI.");
const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),58000);let r;try{r=await fetch("/api/ai",{method:"POST",signal:ctl.signal,headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify(body)})}catch(e){throw new Error(e&&e.name==="AbortError"?"Cytadel AI took too long. Please try again.":"No connection. Please try again.")}finally{clearTimeout(tm)}
let j={};try{j=await r.json()}catch{}if(!r.ok)throw new Error(j.error||"Cytadel AI is unavailable right now.");return j.reply}
const b64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]);r.onerror=()=>rej(new Error("Could not read the file."));r.readAsDataURL(blob)});
function aiShrink(f){return new Promise((res,rej)=>{const u=URL.createObjectURL(f),img=new Image();img.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,1600/Math.max(img.width,img.height)),w=Math.max(1,Math.round(img.width*k)),h=Math.max(1,Math.round(img.height*k)),c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);c.toBlob(bl=>bl?res(bl):rej(new Error("Could not process that image.")),"image/jpeg",.85)};img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error("Could not open that image. Use a JPG, PNG or WebP photo."))};img.src=u})}
async function aiAttach(f){if(!f)return;
 try{let mime=f.type,blob=f;
  if(/^image\//.test(mime)){if(f.size>25*1048576)throw new Error("That image is over 25 MB.");blob=await aiShrink(f);mime="image/jpeg"}
  else if(/^(application\/pdf|text\/(plain|csv))$/.test(mime)){if(f.size>2.5*1048576)throw new Error("Attach a PDF or text file under 2.5 MB.")}
  else throw new Error("Attach an image, PDF, TXT or CSV file.");
  AI.file={mime,data:await b64(blob),name:f.name||"attachment",thumb:/^image\//.test(mime)?URL.createObjectURL(blob):null};aiAttView()}
 catch(e){AI.file=null;aiAttView();aiNote(e.message)}}
function aiAttView(){const el=document.querySelector("#aiatt");if(!el)return;const f=AI.file;if(!f){el.hidden=true;el.innerHTML="";const i=document.querySelector("#aipanel input[name=file]");if(i)i.value="";return}
 el.hidden=false;el.innerHTML=`<div class="aiatc">${f.thumb?`<img src="${esc(f.thumb)}" alt="">`:`<span class="aidoc">${ic("clipboard")}</span>`}<span class="ainame">${esc(f.name)}</span><button type="button" class="aix" data-act="aiunattach" aria-label="Remove attachment">&times;</button></div>`}
function aiNote(t){const el=document.querySelector("#ainote");if(!el)return;el.textContent=t;el.hidden=false;clearTimeout(aiNote.t);aiNote.t=setTimeout(()=>{el.hidden=true},6000)}
function aiRender(){const box=document.querySelector("#aimsgs");if(!box)return;
if(AI.view==="hist"){box.innerHTML=AI.past.length?AI.past.map((g,i)=>{const f=g.msgs.find(m=>m.role==="user")||g.msgs[0];return`<button type="button" class="aihrow" data-act="aiload" data-g="${i}"><b>${esc(String(f.content).slice(0,70))}</b><small>${esc(new Date(g.start).toLocaleString([], {day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}))} · ${g.msgs.length} messages</small></button>`}).join(""):'<div class="aiintro"><h3>No earlier chats</h3><p>Your past conversations will appear here.</p></div>';box.scrollTop=0;return}
box.innerHTML=AI.history.map((m,i)=>m.role==="user"?`<div class="aimsg user">${m.thumb?`<img class="aithumb" src="${esc(m.thumb)}" alt="Attached image">`:""}${esc(m.content)}</div>`:`<div class="aimsg bot">${mdHtml(cleanMath(m.content))}<button class="aicopy" data-act="aicopy" data-i="${i}">Copy</button></div>`).join("")+(AI.busy?'<div class="aimsg bot typing"><i></i><i></i><i></i></div>':"")||`<div class="aiintro"><h3>Hi, I'm Cytadel AI</h3><p>Ask me about quantities and costs, drawings, CVs and jobs, safety, materials, tendering, or writing posts. I can read the page you are on if you let me.</p></div>`;
box.scrollTop=box.scrollHeight}
async function aiOpen(){const p=document.querySelector("#aipanel");
if(!me){p.innerHTML=`<div class="aiwrap"><div class="aihead"><div class="aitit"><b>Cytadel AI</b><small>Your intelligent assistant for the built environment</small></div><button class="ib" data-act="aiclose" aria-label="Close">&times;</button></div><div class="aiintro" style="padding:24px"><h3>Log in to use Cytadel AI</h3><p>It is free for Cytadel members.</p><a class="btn" href="#/login" data-act="aiclose">Log in</a></div></div>`;p.showModal();return}
p.innerHTML=`<div class="aiwrap"><div class="aihead"><div class="aitit"><b>Cytadel AI</b><small>Your intelligent assistant for the built environment</small></div><button class="ib" data-act="ainew" aria-label="New chat" title="New chat"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button class="ib" data-act="aihist" aria-label="Past chats" title="Past chats"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></button><button class="ib" data-act="aiclear" aria-label="Clear history" title="Clear history">${ic("trash")}</button><button class="ib" data-act="aiclose" aria-label="Close">&times;</button></div><div id="aimsgs" class="aimsgs"></div><div class="aichips">${AI_CHIPS.map(c=>`<button type="button" class="chipb" data-act="aichip" data-q="${esc(c)}">${esc(c)}</button>`).join("")}</div><form class="aiform" data-form="aisend"><div id="ainote" class="ainote" role="alert" hidden></div><div id="aiatt" class="aiatt" hidden></div><label class="aictx"><input type="checkbox" id="aiscreen" checked> Use what's on my screen</label><div class="aiin"><label class="ib cimg" aria-label="Attach file">${ic("image")}<input type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf,text/plain,text/csv" hidden></label><textarea name="q" rows="1" placeholder="Ask Cytadel AI anything..."></textarea><button class="btn sm acc">Send</button></div><p class="small" style="margin:6px 0 0">AI can make mistakes. Check important details. Do not share private information.</p></form></div>`;
p.showModal();AI.busy=false;if(AI.uid!==me.id){AI.uid=me.id;AI.history=[];AI.view="chat"}aiRender()}
function aiDrag(b){const K="cy_ai_pos";let st=null,moved=false;
const W=()=>Math.max(16,innerWidth-b.offsetWidth),H=()=>Math.max(16,innerHeight-b.offsetHeight);
const put=(x,y)=>{x=Math.min(Math.max(8,x),W()-8);y=Math.min(Math.max(8,y),H()-8);b.style.left=x+"px";b.style.top=y+"px";b.style.right="auto";b.style.bottom="auto";return[x,y]};
const save=(x,y)=>{try{localStorage.setItem(K,JSON.stringify({fx:x/W(),fy:y/H()}))}catch{}};
const restore=()=>{try{const s=JSON.parse(localStorage.getItem(K)||"null");if(s&&typeof s.fx==="number")put(s.fx*W(),s.fy*H())}catch{}};
b.addEventListener("pointerdown",e=>{if(e.button&&e.button!==0)return;const r=b.getBoundingClientRect();st={x:e.clientX,y:e.clientY,l:r.left,t:r.top,id:e.pointerId};moved=false;try{b.setPointerCapture(e.pointerId)}catch{}});
b.addEventListener("pointermove",e=>{if(!st)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;if(!moved&&Math.hypot(dx,dy)<8)return;moved=true;b.classList.add("dragging");put(st.l+dx,st.t+dy)});
const end=()=>{if(!st)return;try{b.releasePointerCapture(st.id)}catch{}const was=moved;st=null;b.classList.remove("dragging");if(was){const r=b.getBoundingClientRect();save(r.left,r.top);setTimeout(()=>{moved=false},50)}};
b.addEventListener("pointerup",end);b.addEventListener("pointercancel",end);
b.addEventListener("click",e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);
b.addEventListener("keydown",e=>{const k={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];if(!k||!e.shiftKey)return;e.preventDefault();const r=b.getBoundingClientRect(),[x,y]=put(r.left+k[0],r.top+k[1]);save(x,y)});
addEventListener("resize",restore);restore()}
function aiInit(){
aiMarkStart();
document.addEventListener("change",e=>{const t=e.target;if(t&&t.name==="file"&&t.closest("#aipanel")){const f=t.files&&t.files[0];t.value="";aiAttach(f)}});
document.body.insertAdjacentHTML("beforeend",`<button id="aifab" data-act="aiopen" aria-label="Open Cytadel AI. Drag to move it."><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg><i></i></button><dialog id="aipanel" class="sheet aisheet"></dialog>`);
aiDrag(document.querySelector("#aifab"));
Object.assign(ACT,{
aiopen:()=>run(aiOpen),
aiclose:()=>{const p=document.querySelector("#aipanel");if(p)p.close()},
aichip:b=>{const t=document.querySelector("#aipanel textarea[name=q]");if(t){t.value=b.dataset.q;t.focus()}},
aicopy:async b=>{try{await navigator.clipboard.writeText(cleanMath(AI.history[+b.dataset.i].content));toast("Copied")}catch{toast("Could not copy")}},
aiunattach:()=>{AI.file=null;aiAttView()},
ainew:()=>{if(AI.busy)return;AI.history=[];AI.file=null;aiAttView();AI.view="chat";aiMarkStart();aiRender()},
aihist:async()=>{if(AI.view==="hist"){AI.view="chat";aiRender();return}const{data,error}=await sb.from("ai_messages").select("role,content,created_at").eq("kind","chat").order("created_at",{ascending:false}).limit(400);if(error)throw error;
AI.past=aiGroups((data||[]).reverse()).filter(g=>g.start<AI.startTs).reverse();AI.view="hist";aiRender()},
aiload:b=>{const g=AI.past[+b.dataset.g];if(!g)return;AI.history=g.msgs.slice();AI.view="chat";aiRender()},
aiclear:async()=>{if(!confirm("Delete your Cytadel AI history?"))return;const{error}=await sb.from("ai_messages").delete().eq("user_id",me.id);if(error)throw error;AI.history=[];AI.past=[];AI.view="chat";aiRender();toast("History cleared")},
aiwrite:()=>{const w=document.querySelector("#aiwrite");if(w)w.hidden=!w.hidden},
aigen:async b=>{const f=b.closest("form"),ta=f.querySelector("textarea[name=text]"),q=document.querySelector("#aiwq"),m=b.dataset.m;
if(m==="write"&&!(q&&q.value.trim()))throw new Error("Tell the AI what the post is about.");if(m!=="write"&&!ta.value.trim())throw new Error("Write something in the post first.");
const old=b.textContent;b.textContent="Working...";b.disabled=true;try{const r=await aiCall({mode:"post",action:m,message:(q&&q.value.trim())||"",text:ta.value});ta.value=r;toast("Draft added. Review it before posting.")}finally{b.textContent=old;b.disabled=false}}});
Object.assign(FORM,{aisend:async(f,d)=>{if(AI.busy)return;const q=(d.q||"").trim(),att=AI.file;if(!q&&!att)return;
if(AI.view!=="chat"){AI.view="chat"}
const ctx=AI.history.filter(m=>!/^Sorry, /.test(m.content)).slice(-10).map(m=>({role:m.role,content:m.content}));
AI.history.push({role:"user",content:(q?q+"\n":"")+(att?"[Attached: "+att.name+"]":""),thumb:att&&att.thumb||null});AI.busy=true;aiRender();f.reset();AI.file=null;aiAttView();
try{const r=await aiCall({mode:"chat",message:q,history:ctx,file:att?{mime:att.mime,data:att.data}:null,screen:document.querySelector("#aiscreen")&&document.querySelector("#aiscreen").checked?screenText():""});AI.history.push({role:"assistant",content:r})}
catch(e){AI.history.push({role:"assistant",content:"Sorry, "+e.message})}finally{AI.busy=false;aiRender()}}})}
