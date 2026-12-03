const STATES=["Lagos","FCT Abuja","Oyo","Osun","Ogun","Kano","Rivers","Enugu","Kaduna","Anambra"];
const CITY={Lagos:["Ikeja","Lekki","Surulere"],"FCT Abuja":["Garki","Gwarinpa","Kubwa"],Oyo:["Ibadan","Ogbomoso"],Osun:["Osogbo","Ilesa"],Ogun:["Abeokuta","Sagamu"],Kano:["Kano","Nassarawa"],Rivers:["Port Harcourt","Obio-Akpor"],Enugu:["Enugu","Nsukka"],Kaduna:["Kaduna","Zaria"],Anambra:["Awka","Onitsha"]};
const CATS={
pro:["Architect","Quantity Surveyor","Civil Engineer","Structural Engineer","Mechanical Engineer","Electrical Engineer","Project Manager","Interior Designer","Building Contractor","Construction Company"],
trade:["Carpenter","Plumber","Electrician","AC Technician","Painter","Tiler","Welder / Fabricator","Mason / Blocklayer","Roofer","POP Installer","Labourer"],
design:["Duplex","Bungalow","Detached house","Semi-detached","Apartment block","Commercial","Office building","Interior","Landscape","Renovation"],
supplier:["Cement","Blocks","Sand and granite","Reinforcement bars","Roofing","Tiles","Paint","Plumbing materials","Electrical materials","Doors and windows"],
equipment:["Crane","Excavator","Bulldozer","Tractor","Concrete mixer","Concrete pump","Scaffolding","Compactor","Generator","Forklift","Dump truck","Loader"],
transport:["Material delivery","Flatbed truck","Dump truck","Haulage","Equipment transport","Crane truck","General goods"]};
const TYPE={pro:"Professionals",trade:"Tradespeople",design:"Architectural designs",supplier:"Building-material suppliers",equipment:"Equipment rental",transport:"Transport and logistics"};
const N1=["Adebayo","Chioma","Ibrahim","Funke","Emeka","Zainab","Tunde","Ngozi","Musa","Bisi","Kelechi","Amina"];
const N2=["Okafor","Balogun","Yusuf","Adeyemi","Eze","Lawal","Nwosu","Ogunleye","Bello","Ibe"];
const BIZ=["Prime","Summit","Keystone","Delta","Alpha","Unity","Crest","Harmony","Pioneer","Gold"];
const SEED=(()=>{const out=[];const spec={pro:20,trade:22,design:16,supplier:20,equipment:16,transport:10};let i=0;
for(const t in spec)for(let k=0;k<spec[t];k++,i++){
const cats=CATS[t],cat=cats[k%cats.length],state=STATES[(i*7)%10],city=CITY[state][i%CITY[state].length];
const person=N1[i%12]+" "+N2[(i*3)%10],biz=BIZ[(i*3)%10]+" "+({pro:"Associates",supplier:"Supplies",equipment:"Plant Hire",transport:"Logistics"}[t]||"Works");
let name=person,desc="",extra="";
if(t==="pro"){if(cat==="Construction Company"||cat==="Building Contractor")name=biz.replace("Associates","Construction");desc=cat+" serving "+city+" and nearby areas. Open to new projects.";extra="Experience: "+(3+i%15)+" years";}
if(t==="trade"){desc="Experienced "+cat.toLowerCase()+". Photos of previous work available on request.";extra="Availability: "+(i%2?"This week":"Available now");}
if(t==="design"){const b=2+i%5;name=cat+", "+b+" bedrooms";desc="Concept design by "+person+". May need adaptation and professional approval before construction.";extra="Bedrooms: "+b;}
if(t==="supplier"){name=biz;desc="Suppliers of "+cat.toLowerCase()+" with indicative prices on request.";extra="Delivery: "+(i%3?"Available":"Pickup only");}
if(t==="equipment"){name=biz;desc=cat+" for hire, with or without operator.";extra="Rental: "+(i%2?"Request a quotation":"Daily rate on request");}
if(t==="transport"){name=biz;desc=cat+" across "+state+" and neighbouring states.";extra="Coverage: "+state+" and neighbours";}
out.push({id:"s"+i,type:t,name,cat,state,city,rating:+(3.6+(i*37%14)/10).toFixed(1),verified:i%3!==0,promo:i%9===0,desc,extra,phone:"234800"+(100000+i)});}
return out;})();
const SEED_POSTS=[
{id:"p1",kind:"Labour request",title:"Five experienced formworkers needed",state:"FCT Abuja",city:"Gwarinpa",budget:"Daily rate",desc:"Residential project, 3 months.",contact:"234800200001",date:"2026-11-20"},
{id:"p2",kind:"Project request",title:"Architect needed for a 4-bedroom duplex",state:"Oyo",city:"Ibadan",budget:"Discuss",desc:"Plot size 600 sqm. Need drawings and 3D views.",contact:"234800200002",date:"2026-11-24"},
{id:"p3",kind:"Job",title:"Quantity surveyor for BOQ preparation",state:"Lagos",city:"Lekki",budget:"Fixed fee",desc:"Commercial building BOQ.",contact:"234800200003",date:"2026-11-28"}];
