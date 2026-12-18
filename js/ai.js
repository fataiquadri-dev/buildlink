/* Cytadel AI (client). Loaded before app.js; app.js calls aiInit(). */
const AI_NO_SCREEN=["chat","messages","admin","myjobs","dashboard","login","register","reset"];
const AI_CHIPS=["Explain this page to me","Write a professional summary for my CV","Calculate concrete for a 6 m x 4 m slab, 150 mm thick","Draft a BOQ outline for a 2-bedroom bungalow","Write a post about my latest project","Give me interview questions for a site engineer"];
const AI={history:[],busy:false};
function mdHtml(t){const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/`([^`]+)`/g,"<code>$1</code>");let out="",list=null,tbl=[];
const fl=()=>{if(list){out+=`</${list}>`;list=null}},ft=()=>{if(tbl.length){const rows=tbl.filter(r=>!/^\s*\|?\s*:?-{2,}/.test(r)).map(r=>r.trim().replace(/^\||\|$/g,"").split("|").map(c=>inl(c.trim())));out+=`<div class="aitbl"><table>${rows.map((r,i)=>`<tr>${r.map(c=>i?`<td>${c}</td>`:`<th>${c}</th>`).join("")}</tr>`).join("")}</table></div>`;tbl=[]}};
for(const ln of String(t||"").split("\n")){if(/^\s*\|.*\|\s*$/.test(ln)){fl();tbl.push(ln);continue}ft();let m;
if(m=ln.match(/^\s*[-*]\s+(.*)/)){if(list!=="ul"){fl();out+="<ul>";list="ul"}out+=`<li>${inl(m[1])}</li>`}
else if(m=ln.match(/^\s*\d+[.)]\s+(.*)/)){if(list!=="ol"){fl();out+="<ol>";list="ol"}out+=`<li>${inl(m[1])}</li>`}
else{fl();if(m=ln.match(/^#{1,4}\s+(.*)/))out+=`<h4>${inl(m[1])}</h4>`;else if(ln.trim())out+=`<p>${inl(ln)}</p>`}}
fl();ft();return out}
function screenText(){const v=location.hash.slice(2).split("/")[0]||"";if(AI_NO_SCREEN.includes(v))return"";const el=document.querySelector("#app");return("Page: "+document.title+" ("+(location.hash||"#/")+")\n"+(el?el.innerText||"":"")).replace(/\n{3,}/g,"\n\n").slice(0,6000)}
async function aiCall(body){const{data:{session}}=await sb.auth.getSession();if(!session)throw new Error("Please log in to use Cytadel AI.");
const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),58000);let r;try{r=await fetch("/api/ai",{method:"POST",signal:ctl.signal,headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify(body)})}catch(e){throw new Error(e&&e.name==="AbortError"?"Cytadel AI took too long. Please try again.":"No connection. Please try again.")}finally{clearTimeout(tm)}
let j={};try{j=await r.json()}catch{}if(!r.ok)throw new Error(j.error||"Cytadel AI is unavailable right now.");return j.reply}
const fileData=f=>new Promise((res,rej)=>{if(f.size>3e6)return rej(new Error("Attach a file under 3 MB."));if(!/^(image\/(jpeg|png|webp)|application\/pdf|text\/(plain|csv))$/.test(f.type))return rej(new Error("Attach an image, PDF, TXT or CSV file."));const r=new FileReader();r.onload=()=>res({mime:f.type,data:String(r.result).split(",")[1]});r.onerror=()=>rej(new Error("Could not read the file."));r.readAsDataURL(f)});
function aiRender(){const box=document.querySelector("#aimsgs");if(!box)return;
box.innerHTML=AI.history.map((m,i)=>m.role==="user"?`<div class="aimsg user">${esc(m.content)}</div>`:`<div class="aimsg bot">${mdHtml(m.content)}<button class="aicopy" data-act="aicopy" data-i="${i}">Copy</button></div>`).join("")+(AI.busy?'<div class="aimsg bot typing"><i></i><i></i><i></i></div>':"")||`<div class="aiintro"><h3>Hi, I'm Cytadel AI</h3><p>Ask me about quantities and costs, drawings, CVs and jobs, safety, materials, tendering, or writing posts. I can read the page you are on if you let me.</p></div>`;
box.scrollTop=box.scrollHeight}
async function aiOpen(){const p=document.querySelector("#aipanel");
if(!me){p.innerHTML=`<div class="aiwrap"><div class="aihead"><div class="aitit"><b>Cytadel AI</b><small>Your intelligent assistant for the built environment</small></div><button class="ib" data-act="aiclose" aria-label="Close">&times;</button></div><div class="aiintro" style="padding:24px"><h3>Log in to use Cytadel AI</h3><p>It is free for Cytadel members.</p><a class="btn" href="#/login" data-act="aiclose">Log in</a></div></div>`;p.showModal();return}
p.innerHTML=`<div class="aiwrap"><div class="aihead"><div class="aitit"><b>Cytadel AI</b><small>Your intelligent assistant for the built environment</small></div><button class="ib" data-act="aiclear" aria-label="Clear history" title="Clear history">${ic("trash")}</button><button class="ib" data-act="aiclose" aria-label="Close">&times;</button></div><div id="aimsgs" class="aimsgs"></div><div class="aichips">${AI_CHIPS.map(c=>`<button type="button" class="chipb" data-act="aichip" data-q="${esc(c)}">${esc(c)}</button>`).join("")}</div><form class="aiform" data-form="aisend"><label class="aictx"><input type="checkbox" id="aiscreen" checked> Use what's on my screen</label><div class="aiin"><label class="ib cimg" aria-label="Attach file">${ic("image")}<input type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf,text/plain,text/csv" hidden></label><textarea name="q" rows="1" placeholder="Ask Cytadel AI anything..."></textarea><button class="btn sm acc">Send</button></div><p class="small" style="margin:6px 0 0">AI can make mistakes. Check important details. Do not share private information.</p></form></div>`;
p.showModal();AI.busy=false;
const{data}=await sb.from("ai_messages").select("role,content").eq("kind","chat").order("created_at",{ascending:false}).limit(30);AI.history=(data||[]).reverse();aiRender()}
function aiInit(){
document.body.insertAdjacentHTML("beforeend",`<button id="aifab" data-act="aiopen" aria-label="Open Cytadel AI"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg><i></i></button><dialog id="aipanel" class="sheet aisheet"></dialog>`);
Object.assign(ACT,{
aiopen:()=>run(aiOpen),
aiclose:()=>{const p=document.querySelector("#aipanel");if(p)p.close()},
aichip:b=>{const t=document.querySelector("#aipanel textarea[name=q]");if(t){t.value=b.dataset.q;t.focus()}},
aicopy:async b=>{try{await navigator.clipboard.writeText(AI.history[+b.dataset.i].content);toast("Copied")}catch{toast("Could not copy")}},
aiclear:async()=>{if(!confirm("Delete your Cytadel AI history?"))return;const{error}=await sb.from("ai_messages").delete().eq("user_id",me.id);if(error)throw error;AI.history=[];aiRender();toast("History cleared")},
aiwrite:()=>{const w=document.querySelector("#aiwrite");if(w)w.hidden=!w.hidden},
aigen:async b=>{const f=b.closest("form"),ta=f.querySelector("textarea[name=text]"),q=document.querySelector("#aiwq"),m=b.dataset.m;
if(m==="write"&&!(q&&q.value.trim()))throw new Error("Tell the AI what the post is about.");if(m!=="write"&&!ta.value.trim())throw new Error("Write something in the post first.");
const old=b.textContent;b.textContent="Working...";b.disabled=true;try{const r=await aiCall({mode:"post",action:m,message:(q&&q.value.trim())||"",text:ta.value});ta.value=r;toast("Draft added. Review it before posting.")}finally{b.textContent=old;b.disabled=false}}});
Object.assign(FORM,{aisend:async(f,d,fd)=>{if(AI.busy)return;const q=(d.q||"").trim(),file=fd.get("file");if(!q&&!(file&&file.size))return;
let fo=null;if(file&&file.size)fo=await fileData(file);AI.history.push({role:"user",content:q||"(file attached)"});AI.busy=true;aiRender();f.reset();
try{const r=await aiCall({mode:"chat",message:q,file:fo,screen:document.querySelector("#aiscreen")&&document.querySelector("#aiscreen").checked?screenText():""});AI.history.push({role:"assistant",content:r})}
catch(e){AI.history.push({role:"assistant",content:"Sorry, "+e.message});throw e}finally{AI.busy=false;aiRender()}}})}
