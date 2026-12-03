/* BuildLink front-end demo. Data is saved in the browser (localStorage) only. */
const $=s=>document.querySelector(s),app=$("#app"),dlg=$("#dlg");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const me=()=>ls("bl_me",null),users=()=>ls("bl_users",[]),posts=()=>[...ls("bl_posts",[]),...SEED_POSTS].filter(p=>!ls("bl_gone",[]).includes(p.id));
const rawAll=()=>{const o=ls("bl_ovr",{});return [...SEED,...ls("bl_list",[])].map(l=>({...l,...(o[l.id]||{})}))};
const all=()=>rawAll().filter(l=>!l.hidden);
const opts=(a,sel,ph)=>(ph?`<option value="">${ph}</option>`:"")+a.map(x=>`<option${x===sel?" selected":""}>${esc(x)}</option>`).join("");
const hue=s=>[...s].reduce((a,c)=>a+c.charCodeAt(0)*7,0)%360;
let tt;function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>e.classList.remove("on"),2500)}
function rating(l){const r=ls("bl_rev",{})[l.id]||[];const s=r.reduce((a,x)=>a+x.s,0);return{avg:((l.rating*3+s)/(3+r.length)).toFixed(1),n:r.length}}
function card(l){const r=rating(l);return`<article class="card"><div class="thumb" style="background:hsl(${hue(l.id)} 35% 36%)">${esc(l.name.split(/[ ,]/).filter(Boolean).map(w=>w[0]).slice(0,2).join(""))}</div><div class="cb"><div class="tags">${l.promo?'<span class="tag sp">Sponsored</span>':""}${l.verified?'<span class="tag ok">Verified</span>':""}</div><h3>${esc(l.name)}</h3><p class="m">${esc(l.cat)}</p><p class="m">${esc(l.city)}, ${esc(l.state)}</p><p class="m">Rating ${r.avg} (${r.n} reviews)</p><button class="btn sm" data-open="${l.id}">View and contact</button></div></article>`}
function nav(){const u=me();$("#auth").innerHTML=u?`<a href="#/${u.role==="admin"?"admin":"dashboard"}">${u.role==="admin"?"Admin":"Dashboard"}</a> <a href="#/" data-act="logout">Log out</a>`:`<a href="#/login">Log in</a> <a class="btn sm acc" href="#/register">Join free</a>`;document.body.classList.remove("open")}

function home(){
const feat=t=>all().filter(l=>l.type===t).sort((a,b)=>(b.promo-a.promo)||(b.verified-a.verified)||b.rating-a.rating).slice(0,3).map(card).join("");
const blocks=[["pro","Featured professionals and companies"],["design","Featured architectural designs"],["supplier","Featured suppliers"],["equipment","Featured equipment"]].map(([t,h])=>`<section><div class="wrap"><div class="head"><h2>${h}</h2><a href="#/list/${t}">See all</a></div><div class="grid">${feat(t)}</div></div></section>`).join("");
const mineIds=new Set(ls("bl_list",[]).map(l=>l.id));const recent=all().filter(l=>mineIds.has(l.id)).slice(-3).reverse().map(card).join("");
app.innerHTML=`<div class="hero"><div class="wrap"><h1>Everything You Need to Build, Connect and Create.</h1><p>Find architects, engineers, tradespeople, materials, equipment and transport in the place where your project is, not only where you are.</p>
<form class="search" data-form="homesearch"><select name="type" aria-label="What are you looking for">${Object.entries(TYPE).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select><select name="state" aria-label="Project state">${opts(STATES,"","Any state")}</select><input name="q" placeholder="Name, trade or material, for example carpenter" aria-label="Search"><button class="btn acc">Search</button></form></div></div>
<section><div class="wrap"><h2>Browse by category</h2><div class="tiles">${Object.entries(TYPE).map(([k,v])=>`<a class="tile" href="#/list/${k}">${v}</a>`).join("")}<a class="tile" href="#/projects">Projects and jobs</a></div></div></section>
${blocks}
${recent?`<section><div class="wrap"><h2>Recently added</h2><div class="grid">${recent}</div></div></section>`:""}
<section><div class="wrap cols"><div><h2>About BuildLink</h2><p>BuildLink helps clients, contractors, tradespeople, suppliers, equipment owners and transport providers find each other and do business. A contractor in Osun who wins a job in Abuja can find local workers, suppliers and machines in Abuja.</p><p>Registration and basic listings are free.</p></div><div><h2>Advertise with us</h2><p>Promoted listings are always labelled Sponsored. Contact us to feature your profile, design, supplier page or equipment.</p><a class="btn line" href="#contact">Contact us</a></div></div></section>`}

function list(type,q){
if(!CATS[type])return home();
const f=Object.fromEntries(q);let rows=all().filter(l=>l.type===type);
if(f.cat)rows=rows.filter(l=>l.cat===f.cat);if(f.state)rows=rows.filter(l=>l.state===f.state);
if(f.city)rows=rows.filter(l=>l.city.toLowerCase().includes(f.city.toLowerCase()));
if(f.q){const s=f.q.toLowerCase();rows=rows.filter(l=>(l.name+l.cat+l.desc).toLowerCase().includes(s))}
if(f.v)rows=rows.filter(l=>l.verified);
rows.sort(f.sort==="name"?(a,b)=>a.name.localeCompare(b.name):(a,b)=>(b.promo-a.promo)||rating(b).avg-rating(a).avg);
app.innerHTML=`<div class="wrap"><section><h1>${TYPE[type]}</h1>
<form class="filters" data-form="filter" data-type="${type}"><div><label>Search</label><input name="q" value="${esc(f.q)}" placeholder="Name or keyword"></div><div><label>Category</label><select name="cat">${opts(CATS[type],f.cat,"All")}</select></div><div><label>State</label><select name="state">${opts(STATES,f.state,"Any state")}</select></div><div><label>City or town</label><input name="city" value="${esc(f.city)}"></div><div><label>Sort by</label><select name="sort"><option value="rating">Rating</option><option value="name"${f.sort==="name"?" selected":""}>Name</option></select></div><label class="chk"><input type="checkbox" name="v" value="1"${f.v?" checked":""}> Verified only</label><button class="btn">Apply</button></form>
<p class="small">${rows.length} result${rows.length===1?"":"s"}. Sponsored listings are labelled.</p>
${rows.length?`<div class="grid">${rows.map(card).join("")}</div>`:`<div class="box"><p>No matches. Try another state, remove the city, or <a href="#/projects">post a request</a> and let providers reach you.</p></div>`}</section></div>`}

function openDetail(id){const l=all().find(x=>x.id===id);if(!l)return;const r=rating(l),rev=ls("bl_rev",{})[id]||[];
dlg.innerHTML=`<h2>${esc(l.name)}</h2><div class="tags">${l.verified?'<span class="tag ok">Verified</span>':""}${l.promo?'<span class="tag sp">Sponsored</span>':""}</div><p class="m">${esc(l.cat)}, ${esc(l.city)}, ${esc(l.state)}. Rating ${r.avg} (${r.n} reviews)</p><p>${esc(l.desc)}</p><p class="m">${esc(l.extra||"")}</p>
<p><a class="btn sm" href="https://wa.me/${esc(l.phone)}" target="_blank" rel="noopener">WhatsApp</a> <a class="btn sm line" href="tel:+${esc(l.phone)}">Call</a></p>
${enqForm(id)}
<h3>Reviews</h3>${rev.map(x=>`<p><b>${"★".repeat(x.s)}</b> ${esc(x.t)} <span class="small">by ${esc(x.n)}</span></p>`).join("")||'<p class="small">No reviews yet.</p>'}
<form data-form="review" data-id="${id}"><label>Your name</label><input name="n" required><label>Stars</label><select name="s"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select><label>Review</label><textarea name="t" required></textarea><p class="small">Demo: reviews are saved in this browser only.</p><button class="btn sm">Post review</button></form>
<p><button class="btn line" data-act="close">Close</button></p>`;if(!dlg.open)dlg.showModal()}
const enqForm=id=>`<form data-form="enquiry" data-id="${id}"><h3>Send a message</h3><label>Request type</label><select name="k"><option>Enquiry</option><option>Quotation request</option><option>Consultation request</option></select><label>Your name</label><input name="n" required><label>Phone or email</label><input name="c" required><label>Project location</label><input name="loc" placeholder="City, state"><label>Message</label><textarea name="m" required></textarea><button class="btn">Send</button></form>`;

function projects(a,q){const st=q.get("state")||"";const rows=posts().filter(p=>!st||p.state===st);
app.innerHTML=`<div class="wrap"><section><h1>Projects and job opportunities</h1><div class="cols"><div><form class="filters" data-form="pfilter"><div><label>State</label><select name="state">${opts(STATES,st,"Any state")}</select></div><button class="btn">Filter</button></form>${rows.map(p=>`<div class="row"><div><b>${esc(p.title)}</b><p class="m">${esc(p.kind)}, ${esc(p.city)}, ${esc(p.state)}. Budget: ${esc(p.budget||"not stated")}</p><p class="m">${esc(p.desc)}</p></div><button class="btn sm" data-reply="${p.id}">Respond</button></div>`).join("")||"<p>No posts for this state yet.</p>"}</div>
<form class="box" data-form="post"><h2>Post a request</h2><label>Type</label><select name="kind"><option>Project request</option><option>Labour request</option><option>Contract</option><option>Job</option><option>Apprenticeship</option></select><label>Title</label><input name="title" required><label>State</label><select name="state" required>${opts(STATES,"","Choose")}</select><label>City or town</label><input name="city" required><label>Budget (optional)</label><input name="budget"><label>Details</label><textarea name="desc" required></textarea><label>Contact (phone or email)</label><input name="contact" required><button class="btn">Publish</button></form></div></section></div>`}

function register(){app.innerHTML=`<div class="wrap"><section><form class="box" data-form="register"><h1>Create a free account</h1><label>I am a</label><select name="acc" required><option value="client|">Client / property owner</option>${["pro","trade"].map(t=>`<optgroup label="${TYPE[t]}">${CATS[t].map(c=>`<option value="${t}|${c}">${c}</option>`).join("")}</optgroup>`).join("")}${[["supplier","Supplier"],["equipment","Equipment rental"],["transport","Transport"]].map(([t,l])=>`<optgroup label="${TYPE[t]}">${CATS[t].map(c=>`<option value="${t}|${c}">${l}: ${c}</option>`).join("")}</optgroup>`).join("")}</select>
<label>Full or business name</label><input name="name" required><label>Email</label><input name="email" type="email" required><label>Phone (with country code)</label><input name="phone" required><label>State</label><select name="state" required>${opts(STATES,"","Choose")}</select><label>City or town</label><input name="city" required><label>Password</label><input name="pw" type="password" minlength="6" required><button class="btn">Create account</button><p class="small">Demo only: accounts live in this browser. A real launch needs a backend for secure sign-up, email and phone verification.</p></form></section></div>`}
function login(){app.innerHTML=`<div class="wrap"><section><form class="box" data-form="login"><h1>Log in</h1><label>Email</label><input name="email" type="email" required><label>Password</label><input name="pw" type="password" required><button class="btn">Log in</button><p class="small">No account? <a href="#/register">Join free</a>. Admin demo: admin@buildlink.ng / admin123</p></form></section></div>`}

function dashboard(){const u=me();if(!u||u.role==="admin")return location.hash="#/login";
const mine=rawAll().find(l=>l.owner===u.id),mp=ls("bl_posts",[]).filter(p=>p.owner===u.id),enq=ls("bl_enq",[]).filter(e=>(mine&&e.to===mine.id)||mp.some(p=>p.id===e.to));
app.innerHTML=`<div class="wrap"><section><h1>Welcome, ${esc(u.name)}</h1><div class="cols"><form class="box" data-form="profile"><h2>My profile</h2><p class="m">${esc(u.catLabel)}. ${mine?(mine.verified?'<span class="tag ok">Verified</span>':"Not verified yet"):""}</p><label>Name</label><input name="name" value="${esc(u.name)}"><label>Phone</label><input name="phone" value="${esc(u.phone)}"><label>City</label><input name="city" value="${esc(u.city)}"><label>About you or your business</label><textarea name="bio">${esc(mine?mine.desc:"")}</textarea><button class="btn">Save changes</button> ${mine&&!mine.verified?`<button type="button" class="btn line" data-act="verify">Request verification</button>`:""}</form>
<div><h2>Enquiries received (${enq.length})</h2>${enq.map(e=>`<div class="row"><div><b>${esc(e.k)}</b> from ${esc(e.n)} (${esc(e.c)})<p class="m">${esc(e.m)}</p></div></div>`).join("")||'<p class="small">None yet. Your profile appears in search once saved.</p>'}<h2>My posts (${mp.length})</h2>${mp.map(p=>`<div class="row">${esc(p.title)}</div>`).join("")||'<p class="small">None. <a href="#/projects">Post a request</a>.</p>'}</div></div></section></div>`}

function admin(){const u=me();if(!u||u.role!=="admin")return location.hash="#/login";
const L=rawAll(),req=users().filter(x=>x.vreq);
app.innerHTML=`<div class="wrap"><section><h1>Admin panel</h1><p class="small">${users().length} users, ${L.length} listings, ${posts().length} posts, ${ls("bl_enq",[]).length} enquiries.</p>
<h2>Verification requests (${req.length})</h2>${req.map(x=>`<div class="row"><span>${esc(x.name)}, ${esc(x.catLabel)}</span><button class="btn sm" data-ver="${x.id}">Approve</button></div>`).join("")||'<p class="small">None pending.</p>'}
<h2>Users</h2>${users().map(x=>`<div class="row"><span>${esc(x.name)}, ${esc(x.email)}, ${esc(x.catLabel)}</span><button class="btn sm line" data-sus="${x.id}">${x.suspended?"Reinstate":"Suspend"}</button></div>`).join("")||'<p class="small">No registered users yet.</p>'}
<h2>Listings</h2>${L.map(l=>`<div class="row"><span>${esc(l.name)} (${esc(l.type)}) ${l.hidden?"[hidden]":""}</span><span><button class="btn sm line" data-ovr="${l.id}|verified">${l.verified?"Unverify":"Verify"}</button> <button class="btn sm line" data-ovr="${l.id}|promo">${l.promo?"Unfeature":"Feature"}</button> <button class="btn sm line" data-ovr="${l.id}|hidden">${l.hidden?"Show":"Delete"}</button></span></div>`).join("")}
<h2>Project posts</h2>${posts().map(p=>`<div class="row"><span>${esc(p.title)}</span><button class="btn sm line" data-gone="${p.id}">Remove</button></div>`).join("")}</section></div>`}

const views={home,list,projects,register,login,dashboard,admin};
function route(force){const h=location.hash;if(!force&&h&&!h.startsWith("#/"))return;const[path,qs]=h.slice(2).split("?");const[v,a]=path.split("/");const fn=Object.prototype.hasOwnProperty.call(views,v||"home")?views[v||"home"]:home;fn(a,new URLSearchParams(qs||""));nav();scrollTo(0,0)}
addEventListener("hashchange",()=>route());

document.addEventListener("click",e=>{const t=e.target,g=a=>t.closest(`[data-${a}]`);let b;
if(b=g("open"))openDetail(b.dataset.open);
else if(b=g("reply")){dlg.innerHTML=enqForm(b.dataset.reply)+`<p><button class="btn line" data-act="close">Close</button></p>`;if(!dlg.open)dlg.showModal()}
else if(b=g("ver")){const us=users();const x=us.find(u=>u.id===b.dataset.ver);x.vreq=false;x.verified=true;save("bl_users",us);const o=ls("bl_ovr",{});o["l"+x.id]={...o["l"+x.id],verified:true};save("bl_ovr",o);admin()}
else if(b=g("sus")){const us=users();const x=us.find(u=>u.id===b.dataset.sus);x.suspended=!x.suspended;save("bl_users",us);admin()}
else if(b=g("ovr")){const[id,k]=b.dataset.ovr.split("|");const o=ls("bl_ovr",{});const cur=rawAll().find(l=>l.id===id);o[id]={...o[id],[k]:!cur[k]};save("bl_ovr",o);admin()}
else if(b=g("gone")){save("bl_gone",[...ls("bl_gone",[]),b.dataset.gone]);admin()}
else if(b=g("act")){const a=b.dataset.act;
if(a==="close")dlg.close();
if(a==="logout"){localStorage.removeItem("bl_me");nav();toast("Logged out")}
if(a==="verify"){const u=me(),us=users();const x=us.find(y=>y.id===u.id);x.vreq=true;save("bl_users",us);toast("Verification requested")}}});

document.addEventListener("change",e=>{const f=e.target.closest("form[data-form=filter]");if(f)f.requestSubmit()});
document.addEventListener("submit",e=>{const f=e.target.closest("form[data-form]");if(!f)return;e.preventDefault();const d=Object.fromEntries(new FormData(f)),k=f.dataset.form;
if(k==="homesearch"){const p=new URLSearchParams();if(d.state)p.set("state",d.state);if(d.q)p.set("q",d.q);location.hash=`#/list/${d.type}?${p}`}
if(k==="filter"){const p=new URLSearchParams();for(const x in d)if(d[x])p.set(x,d[x]);location.hash=`#/list/${f.dataset.type}?${p}`}
if(k==="pfilter")location.hash="#/projects"+(d.state?"?state="+encodeURIComponent(d.state):"");
if(k==="enquiry"){save("bl_enq",[...ls("bl_enq",[]),{...d,to:f.dataset.id,at:Date.now()}]);dlg.close();toast("Message sent")}
if(k==="review"){const r=ls("bl_rev",{});(r[f.dataset.id]=r[f.dataset.id]||[]).push({n:d.n,s:+d.s,t:d.t});save("bl_rev",r);openDetail(f.dataset.id);toast("Review posted")}
if(k==="post"){const me_=me();save("bl_posts",[{...d,id:"u"+Date.now(),date:new Date().toISOString().slice(0,10),owner:me_&&me_.id},...ls("bl_posts",[])]);toast("Published");projects("",new URLSearchParams())}
if(k==="register"){if(users().some(u=>u.email===d.email.toLowerCase()))return toast("That email is already registered");
const[type,cat]=d.acc.split("|"),id="u"+Date.now(),u={id,name:d.name,email:d.email.toLowerCase(),pw:d.pw,phone:d.phone,state:d.state,city:d.city,type,catLabel:cat||"Client"};
save("bl_users",[...users(),u]);
if(type!=="client")save("bl_list",[...ls("bl_list",[]),{id:"l"+id,owner:id,type,name:d.name,cat,state:d.state,city:d.city,rating:4,verified:false,desc:"New member on BuildLink.",extra:"",phone:d.phone.replace(/\D/g,"")}]);
save("bl_me",{id,name:u.name,role:"user",catLabel:u.catLabel,phone:u.phone,city:u.city});toast("Welcome to BuildLink");location.hash="#/dashboard"}
if(k==="login"){if(d.email==="admin@buildlink.ng"&&d.pw==="admin123"){save("bl_me",{role:"admin",name:"Admin"});return location.hash="#/admin"}
const u=users().find(x=>x.email===d.email.toLowerCase()&&x.pw===d.pw);if(!u)return toast("Email or password is wrong");if(u.suspended)return toast("This account is suspended");
save("bl_me",{id:u.id,name:u.name,role:"user",catLabel:u.catLabel,phone:u.phone,city:u.city});location.hash="#/dashboard"}
if(k==="profile"){const m=me(),us=users();const x=us.find(y=>y.id===m.id);Object.assign(x,{name:d.name,phone:d.phone,city:d.city});save("bl_users",us);save("bl_me",{...m,name:d.name,phone:d.phone,city:d.city});
save("bl_list",ls("bl_list",[]).map(l=>l.owner===m.id?{...l,name:d.name,city:d.city,desc:d.bio||l.desc,phone:d.phone.replace(/\D/g,"")}:l));toast("Changes saved");dashboard()}});
route(true);
