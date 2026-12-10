"use strict";
// ================= utilidades =================
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const gid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)).replace(/-/g,"").slice(0,16);
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const today=()=>ymd(new Date());
const wk=s=>addD(s,-((pd(s).getDay()+6)%7)); // lunes de esa semana
const nf=new Intl.NumberFormat("es-MX");
const val=(f,n)=>(f.elements[n]&&f.elements[n].value||"").trim();
const ferr=(f,m)=>{const e=f.querySelector(".err");if(e)e.textContent=m};
let tt;function toast(m){const e=$("toast");e.textContent=m;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,3200)}
function say(){} // mensajes de estado de guardado (se muestran en Ajustes)
// horas: se guardan como minutos desde el mediodía (+1), así una noche que pasa de las 12 sigue siendo la misma noche
const toEnc=(hh,mm)=>((hh*60+mm-720+1440)%1440)+1;
const fromEnc=v=>{const m=(Math.round(v)-1+720)%1440;return[Math.floor(m/60),m%60]};
const hhmm=v=>{const[a,b]=fromEnc(v);return pad(a)+":"+pad(b)};
const fmtClock=v=>{const[a,b]=fromEnc(v);return new Date(2000,0,1,a,b).toLocaleTimeString("es-MX",{hour:"numeric",minute:"2-digit"})};
const encIn=str=>{const[a,b]=(str||"").split(":").map(Number);return isNaN(a)?0:toEnc(a,b||0)};
const IC={
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/></svg>',
  fire:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3-1-3 0-6.5 1-9.5z"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h11M4 12h8M4 17h6M14 19l1-4 5-5 3 3-5 5z"/></svg>'
};
const COLORS=[["Marino","#2e4472"],["Vino","#8c3446"],["Melón","#ee9a6f"],["Salvia","#6f9e80"],["Lavanda","#9486c4"],["Mostaza","#d4a23a"],["Petróleo","#2f7c80"],["Rosa palo","#d68a9c"],["Cielo","#6a9fd2"],["Grafito","#5a5f6b"]];
const KINDS={check:["Marcar hecho","Lo hiciste o no (levantarte temprano)"],count:["Contar","Vasos, pasos, páginas…"],time:["Tiempo","Minutos (leer, estudiar, meditar)"],quit:["Dejar un hábito","Cuenta los días sin hacerlo"],clock:["Hora","A qué hora te dormiste o despertaste"]};
const TPL=[
  {name:"Tomar agua",emoji:"💧",color:"#6a9fd2",kind:"count",goal:8,unit:"vasos",step:1,per:"day"},
  {name:"Pasos",emoji:"👟",color:"#6f9e80",kind:"count",goal:10000,unit:"pasos",step:1000,per:"day"},
  {name:"Leer",emoji:"📚",color:"#8c3446",kind:"time",goal:30,per:"day",step:5},
  {name:"Ejercicio",emoji:"🏋️",color:"#ee9a6f",kind:"check",goal:3,per:"week"},
  {name:"Meditar",emoji:"🧘",color:"#9486c4",kind:"time",goal:15,per:"day",step:5},
  {name:"Levantarme temprano",emoji:"☀️",color:"#d4a23a",kind:"check",goal:1,per:"day"},
  {name:"Estudiar",emoji:"🎓",color:"#2e4472",kind:"time",goal:180,per:"day",step:15},
  {name:"Diario",emoji:"📝",color:"#d68a9c",kind:"check",goal:3,per:"week"},
  {name:"Dormir temprano",emoji:"🌙",color:"#2e4472",kind:"clock",goal:toEnc(23,0),per:"day"},
  {name:"Sin refresco",emoji:"🥤",color:"#5a5f6b",kind:"quit"}
];

// ================= datos =================
let R={habits:[],logs:[],days:[],goals:[],set:null,gone:{}};
let LM=new Map(),LG=new Map(),DM=new Map(),FIRST={},loaded=false;
const H=()=>R.habits.filter(h=>!h.arch).sort((a,b)=>(a.o||0)-(b.o||0)||(a.c<b.c?-1:1));
const hab=id=>R.habits.find(h=>h.id===id);
function bump(){LM=new Map();LG=new Map();DM=new Map();FIRST={};for(const x of R.days||[])DM.set(x.id,x);for(const l of R.logs){LM.set(l.id,l.v);LG.set(l.id,l);if(l.v>0&&(!FIRST[l.h]||l.d<FIRST[l.h]))FIRST[l.h]=l.d}}
const V=(h,d)=>LM.get(h.id+"|"+d)||0;
function save(q){bump();Vault.store(R);Sync.soon();if(!q)render()}
function put(c,o,q){o._u=Date.now();const a=R[c],i=a.findIndex(x=>x.id===o.id);if(i<0)a.push(o);else a[i]=o;save(q)}
function del(c,id){R[c]=R[c].filter(x=>x.id!==id);R.gone[c+":"+id]=Date.now();save()}
function setV(h,d,v){v=Math.max(0,Math.round(v*100)/100);const o=LG.get(h.id+"|"+d);put("logs",{...(o||{}),id:h.id+"|"+d,h:h.id,d,v})}
function setNote(h,d,note){const o=LG.get(h.id+"|"+d);put("logs",{...(o||{v:0}),id:h.id+"|"+d,h:h.id,d,note},true)}
const dayRec=d=>DM.get(d)||null;
function setDay(d,ch,q){put("days",{...(dayRec(d)||{}),id:d,...ch},q)}
const isRest=d=>!!(dayRec(d)&&dayRec(d).rest);
const paused=(h,d)=>(h.pz||[]).some(([a,b])=>d>=a&&(!b||d<=b));
const isPaused=h=>paused(h,today());
const start=h=>{const f=FIRST[h.id];return f&&f<h.c?f:h.c};

// ================= metas y rachas =================
const isQ=h=>h.kind==="quit",isC=h=>h.kind==="clock";
const wdi=d=>(pd(d).getDay()+6)%7;
// ¿este día cuenta para el hábito? (no cuenta si está en pausa, si es día libre o si no le toca ese día)
function sched(h,d){if(paused(h,d))return false;if(isQ(h))return true;if(isRest(d))return false;if(h.per!=="week"&&h.days&&h.days.length&&h.days.length<7&&!h.days.includes(wdi(d)))return false;return true}
function wSched(h,ws){let n=0;for(let i=0;i<7;i++)if(!paused(h,addD(ws,i)))n++;return n>=4}
function clockDay(h){const n=new Date(),t=today();return n.getHours()<12&&(h.goal||0)<=720?addD(t,-1):t}
function wSum(h,ws){let s=0;for(let i=0;i<7;i++){const v=V(h,addD(ws,i));s+=h.kind==="check"?(v>0?1:0):v}return s}
function dayMet(h,d){if(isQ(h))return d>=h.c&&d<=today()&&!V(h,d);if(isC(h)){const v=V(h,d);return v>0&&v<=(h.goal||1440)}return V(h,d)>=(h.goal||1)}
const weekMet=(h,ws)=>wSum(h,ws)>=(h.goal||1);
// las rachas se saltan los días que no cuentan (pausa, día libre, días que no le tocan): no se rompen
function streak(h){const t=today(),s0=start(h);let n=0,k=0;if(isQ(h))return since(h).dd;
  if(h.per==="week"&&!isQ(h)){let w=wk(t);if(!weekMet(h,w))w=addD(w,-7);while(k++<1000&&w>=wk(s0)){if(weekMet(h,w))n++;else if(wSched(h,w))break;w=addD(w,-7)}return n}
  let d=t;if(!dayMet(h,d))d=addD(d,-1);while(k++<5000&&d>=s0){if(dayMet(h,d)&&sched(h,d)||isQ(h)&&dayMet(h,d))n++;else if(sched(h,d))break;d=addD(d,-1)}return n}
function best(h){let b=0,n=0;const t=today();
  if(h.per==="week"&&!isQ(h)){for(let w=wk(start(h));w<=t;w=addD(w,7)){if(weekMet(h,w))n++;else if(wSched(h,w)&&w!==wk(t))n=0;b=Math.max(b,n)}return b}
  for(let d=start(h);d<=t;d=addD(d,1)){if(dayMet(h,d))n++;else if(sched(h,d)&&d!==t)n=0;b=Math.max(b,n)}return b}
function pctR(h,a0,b0){const t=today();let a=start(h)>a0?start(h):a0,b=t<b0?t:b0;if(a>b)return null;let met=0,tot=0;
  if(h.per==="week"&&!isQ(h)){for(let w=wk(a);w<=b;w=addD(w,7)){const m=weekMet(h,w);if(w===wk(t)&&!m||!m&&!wSched(h,w))continue;tot++;if(m)met++}}
  else for(let d=a;d<=b;d=addD(d,1)){const m=dayMet(h,d);if(d===t&&!m||!sched(h,d))continue;tot++;if(m)met++}
  return tot?Math.round(met*100/tot):null}
const pct=(h,y)=>pctR(h,`${y}-01-01`,`${y}-12-31`);
function fmtMin(m){m=Math.round(m);if(m<60)return m+" min";const h=Math.floor(m/60),r=m%60;return h+" h"+(r?" "+r+" min":"")}
function fmtV(h,v){return isC(h)?fmtClock(v):h.kind==="time"?fmtMin(v):nf.format(v)}
function unitOf(h,n){if(h.kind==="time")return"";if(h.kind==="check")return n===1?" vez":" veces";return h.unit?" "+h.unit:""}
const daysTxt=h=>h.days&&h.days.length&&h.days.length<7&&h.per!=="week"?h.days.slice().sort().map(i=>DN[i]).join(", "):"";
function goalTxt(h){const dt=daysTxt(h),base=goalTxt0(h);return dt?base.replace(/ al día$|^Todos los días$/,"")+(base==="Todos los días"?"Los ":" · ")+dt:base}
function goalTxt0(h){if(isQ(h))return"Dejar de hacerlo";const g=h.goal||1,p=h.per==="week"?" a la semana":" al día";
  if(isC(h))return"Antes de las "+fmtClock(h.goal||1440);
  if(h.kind==="check")return h.per==="week"?`${g} ${g===1?"vez":"veces"} a la semana`:"Todos los días";
  return(h.kind==="time"?fmtMin(g):nf.format(g)+unitOf(h,g))+p}
function prog(h,d){if(isC(h))return{v:dayMet(h,d)?1:V(h,d)?.5:0,g:1};if(h.per==="week"){const s=wSum(h,wk(d));return{v:s,g:h.goal||1}}return{v:V(h,d),g:h.goal||1}}
function since(h){const ms=Date.now()-(h.since||pd(h.c).getTime());const dd=Math.floor(ms/864e5),hh=Math.floor(ms%864e5/36e5);return{dd,hh,txt:`${dd} ${dd===1?"día":"días"}, ${hh} ${hh===1?"hora":"horas"}`}}

// ================= vista =================
let tab="hoy",D=today(),Y=new Date().getFullYear(),sheet=null;
const DN=["lun","mar","mié","jue","vie","sáb","dom"];
function dayLbl(d){const t=today();if(d===t)return"Hoy";if(d===addD(t,-1))return"Ayer";return pd(d).toLocaleDateString("es-MX",{weekday:"short",day:"numeric",month:"short"})}
function render(){if(!loaded)return;const m=$("app");
  m.innerHTML=tab==="vistazo"?vVistazo():tab==="anio"?vStats():tab==="cal"?vCal():tab==="ajustes"?vAjustes():vHoy();
  for(const a of document.querySelectorAll("nav.tabs a"))a.toggleAttribute("aria-current",a.dataset.t===tab),a.dataset.t===tab?a.setAttribute("aria-current","page"):0;
  renderSheet()}
const cv=h=>`style="--c:${esc(h.color||"#2e4472")}"`;
function fire(h){const s=streak(h);return`<span class="fire${s>0?" hot":""}" title="Racha">${s} <em>🔥</em></span>`}
function head(title,sub,btn=true){return`<div class="head"><div class="sp"><h1>${title}</h1>${sub?`<p class="sub">${sub}</p>`:""}</div>${btn?`<button class="pri ic" data-act="new" aria-label="Nuevo hábito">+</button>`:""}${Sync.on()?`<span class="cl" title="Nube"><span class="dot" id="ghdot" data-s="${Sync.state()}"></span></span>`:""}</div>`}

function vHoy(){const t=today(),ws=wk(D);let s=head("Mis hábitos",pd(D).toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"long"}));
  s+=`<div class="week"><button class="nav" data-act="wk" data-n="-7" aria-label="Semana anterior">‹</button><div class="days">`;
  for(let i=0;i<7;i++){const d=addD(ws,i),dl=H().filter(h=>!isQ(h)&&h.per!=="week"&&sched(h,d)),all=dl.length&&dl.every(h=>dayMet(h,d));
    s+=`<button class="day${d===t?" tdy":""}" data-act="day" data-d="${d}" aria-pressed="${d===D}" ${d>t?"disabled":""}><small>${DN[i]}</small><b>${pd(d).getDate()}</b><i class="${all?"on":""}"></i></button>`}
  s+=`</div><button class="nav" data-act="wk" data-n="7" aria-label="Semana siguiente" ${addD(ws,7)>t?"disabled":""}>›</button></div>`;
  const hs=H();if(!hs.length)return s+empty();
  if(D===t)s+=alerts();
  const act=hs.filter(h=>!paused(h,D)),rest=isRest(D);
  const g={day:act.filter(h=>!isQ(h)&&h.per!=="week"&&sched(h,D)),week:act.filter(h=>!isQ(h)&&h.per==="week"),quit:act.filter(isQ),off:act.filter(h=>!isQ(h)&&h.per!=="week"&&!sched(h,D)&&!rest),pz:hs.filter(h=>paused(h,D))};
  if(rest)s+=`<div class="card note"><b>🌿 Día libre.</b> Hoy no cuenta para tus rachas ni tu %, así que descansa tranquila. Aun así puedes registrar lo que hagas.</div>`;
  if(g.day.length)s+=`<div class="sec">Metas diarias</div>`+g.day.map(card).join("");
  if(rest){const rd=act.filter(h=>!isQ(h)&&h.per!=="week");if(rd.length)s+=`<div class="sec">Metas diarias (día libre)</div>`+rd.map(card).join("")}
  if(g.week.length)s+=`<div class="sec">Metas semanales</div>`+g.week.map(card).join("");
  if(g.quit.length)s+=`<div class="sec">Dejando atrás</div>`+g.quit.map(card).join("");
  if(g.off.length)s+=`<div class="sec">No te tocan ${D===t?"hoy":"ese día"}</div><div class="muted">`+g.off.map(card).join("")+`</div>`;
  if(g.pz.length)s+=`<div class="sec">En pausa</div><div class="muted">`+g.pz.map(h=>`<div class="hb" ${cv(h)} data-act="open" data-id="${h.id}"><div class="tx"><span class="tag"><span class="chip">${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}</span></span><span class="pv">En pausa. Tu historial y tus rachas se guardan.</span></div><button class="sm" data-act="resume" data-id="${h.id}">Retomar</button></div>`).join("")+`</div>`;
  s+=dayCard(D);
  return s}
const MOODS=[[5,"🤩","Excelente"],[4,"🙂","Bien"],[3,"😐","Normal"],[2,"😪","Cansada"],[1,"😞","Mal"]];
function dayCard(d){const r=dayRec(d)||{};
  return`<div class="sec">${d===today()?"¿Cómo te fue hoy?":"¿Cómo te fue ese día?"}</div><div class="card"><div class="moods">${MOODS.map(([v,e,l])=>`<button data-act="mood" data-v="${v}" aria-pressed="${r.mood===v}"><span>${e}</span><small>${l}</small></button>`).join("")}</div>
  <div class="form" style="margin-top:14px"><label>¿Qué logré?<textarea data-df="a" rows="2" placeholder="Algo de lo que estés orgullosa">${esc(r.a||"")}</textarea></label><label>¿Qué me costó trabajo?<textarea data-df="b" rows="2">${esc(r.b||"")}</textarea></label><label>¿Qué puedo mejorar mañana?<textarea data-df="c" rows="2">${esc(r.c||"")}</textarea></label>
  <label class="chk"><input type="checkbox" data-act="rest" ${r.rest?"checked":""}> Día libre: no cuenta para rachas ni %</label></div></div>`}
// hábitos que llevas varios días sin hacer
function missed(h){if(isQ(h)||isPaused(h))return 0;const t=today();
  if(h.per==="week"){let n=0,w=addD(wk(t),-7);while(n<52&&w>=wk(start(h))&&!weekMet(h,w)&&wSum(h,w)===0){n++;w=addD(w,-7)}return n*7}
  let n=0,d=addD(t,-1),k=0;while(k++<120&&d>=start(h)){if(!sched(h,d)){d=addD(d,-1);continue}if(V(h,d)>0)break;n++;d=addD(d,-1)}return n}
function alerts(){const out=H().map(h=>({h,n:missed(h)})).filter(x=>x.h.per==="week"?x.n>=14:x.n>=4).sort((a,b)=>b.n-a.n).slice(0,3);
  if(!out.length)return"";
  return`<div class="card warn">${out.map(({h,n})=>`<div class="row" data-act="open" data-id="${h.id}" style="cursor:pointer"><span>⚠️</span><span class="sp">Llevas <b>${h.per==="week"?Math.round(n/7)+" semanas":n+" días"}</b> sin ${esc((h.emoji?h.emoji+" ":"")+h.name)}. ¿Lo retomas hoy o lo pausas?</span></div>`).join("")}</div>`}
function empty(){return`<div class="card empty"><h2>Empieza con un hábito</h2><p>Elige uno de estos o crea el tuyo con el botón +.</p><div class="tpl">${TPL.map((t,i)=>`<button data-act="tpl" data-i="${i}">${t.emoji} ${esc(t.name)}</button>`).join("")}</div></div>`}
function card(h){const name=`${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}`;
  if(isQ(h)){const q=since(h);return`<div class="hb" ${cv(h)} data-act="open" data-id="${h.id}"><div class="tx"><span class="tag"><span class="chip">${name}</span>${fire(h)}</span><span class="pv">Llevas <b>${q.txt}</b> sin hacerlo</span></div><button class="act full" data-act="open" data-id="${h.id}" aria-label="Ver">${IC.shield}</button></div>`}
  if(isC(h)){const v=V(h,D),ok=dayMet(h,D),lb=dayLbl(D);return`<div class="hb${ok?" done":""}" ${cv(h)} data-act="open" data-id="${h.id}"><div class="tx"><span class="tag"><span class="chip">${name}</span>${fire(h)}</span><span class="pv">${lb==="Hoy"?"Hoy":lb}, ${v?`<b>${fmtClock(v)}</b>`:"sin registrar"} · meta antes de las ${fmtClock(h.goal)}</span><div class="bar"><i style="width:${ok?100:v?50:0}%"></i></div></div><button class="act${v?" full":""}" data-act="hit" data-id="${h.id}" aria-label="Registrar la hora de ahora">${IC.clock}</button></div>`}
  const p=prog(h,D),done=p.v>=p.g,lbl=h.per==="week"?(wk(D)===wk(today())?"Esta semana":"Esa semana"):dayLbl(D);
  const txt=h.kind==="check"&&h.per!=="week"?(done?"hecho":"pendiente"):`<b>${fmtV(h,p.v)}</b> / ${h.kind==="time"?fmtMin(p.g):nf.format(p.g)+unitOf(h,p.g)}`;
  const btn=h.kind==="check"?(h.per==="week"?(V(h,D)?IC.check:IC.plus):IC.check):IC.plus;
  const full=h.kind==="check"?V(h,D)>0:done;
  return`<div class="hb${done?" done":""}" ${cv(h)} data-act="open" data-id="${h.id}"><div class="tx"><span class="tag"><span class="chip">${name}</span>${fire(h)}</span><span class="pv">${lbl}, ${txt}</span><div class="bar"><i style="width:${Math.min(100,p.v*100/p.g)}%"></i></div></div><button class="act${full?" full":""}" data-act="hit" data-id="${h.id}" aria-label="Registrar">${btn}</button></div>`}
function hit(h,d=D){
  if(h.kind==="check"){setV(h,d,V(h,d)?0:1);if(V(h,d))cheer(h,d);return}
  if(isQ(h)){openSheet({t:"hab",id:h.id});return}
  if(isC(h)){const cd=clockDay(h);if(d!==today()&&d!==cd||V(h,cd)){openSheet({t:"hab",id:h.id});return}const n=new Date();setV(h,cd,toEnc(n.getHours(),n.getMinutes()));toast(`Registré ${fmtClock(V(h,cd))}${cd!==today()?" (cuenta para la noche de ayer)":""}.`);if(dayMet(h,cd))cheer(h,cd);return}
  const was=prog(h,d);setV(h,d,V(h,d)+(h.step||1));const now=prog(h,d);if(was.v<was.g&&now.v>=now.g)cheer(h,d)}
function cheer(h,d){const p=prog(h,d);if(p.v>=p.g){const s=streak(h);toast(s>1?`¡Meta cumplida! Racha de ${s} ${h.per==="week"?"semanas":"días"} 🔥`:"¡Meta cumplida! 🎉");navigator.vibrate&&navigator.vibrate(20)}}

function vVistazo(){let s=head("Vistazo","Todo de un golpe, para hoy.");const hs=H();if(!hs.length)return s+empty();const d=today();
  s+=`<div class="wg">`+hs.map(h=>{let v,segs,btn;
    if(isQ(h)){v=since(h).txt;segs=`<div class="segs"><i class="on"></i></div>`;btn=IC.edit}
    else if(isC(h)){const cd=clockDay(h),x=V(h,cd);v=`${x?fmtClock(x):"–"} / ${fmtClock(h.goal)}`;segs=`<div class="segs"><i class="${dayMet(h,cd)?"on":""}"></i></div>`;btn=IC.clock}
    else{const p=prog(h,d),n=p.g<=12?p.g:10,on=Math.min(n,Math.floor(p.v/p.g*n+1e-9));v=`${fmtV(h,p.v)} / ${h.kind==="time"?fmtMin(p.g):nf.format(p.g)}`;
      segs=`<div class="segs">${Array.from({length:n},(_,i)=>`<i class="${i<on?"on":""}"></i>`).join("")}</div>`;btn=h.kind==="check"?IC.check:IC.plus}
    return`<div class="wr" ${cv(h)}><div class="wn" data-act="open" data-id="${h.id}">${h.emoji?esc(h.emoji):""}<span>${esc(h.name)}</span></div><div class="wv" data-act="open" data-id="${h.id}">${v}${segs}</div><button class="wb" data-act="${isQ(h)?"open":"hitT"}" data-id="${h.id}" aria-label="Registrar">${btn}</button></div>`}).join("")+`</div>`;
  s+=`<p class="sub" style="text-align:center;margin-top:14px">Consejo: instala la app en tu pantalla de inicio y abre esta vista para registrar todo en segundos.</p>`;
  return s}

let SV="res",PER=30;
function range(){const t=today();if(PER==="y")return[`${t.slice(0,4)}-01-01`,t];return[addD(t,-(PER-1)),t]}
function tip(t){return`data-act="tip" data-t="${esc(t)}"`}
function vStats(){let s=head("Estadísticas","",false);
  s+=`<div class="seg" style="margin-bottom:14px"><button data-act="sv" data-v="res" aria-pressed="${SV==="res"}">Resumen</button><button data-act="sv" data-v="evo" aria-pressed="${SV==="evo"}">Evolución</button><button data-act="sv" data-v="obj" aria-pressed="${SV==="obj"}">Objetivos</button><button data-act="sv" data-v="anio" aria-pressed="${SV==="anio"}">Mi año</button></div>`;
  if(SV==="anio")return s+vAnio();
  if(SV==="evo")return s+vEvo();
  if(SV==="obj")return s+vObj();
  const hs=H();if(!hs.length)return s+empty();
  const[a,b]=range(),t=today(),dl=hs.filter(h=>!isQ(h)&&h.per!=="week");
  s+=`<div class="seg" style="margin-bottom:14px">${[[7,"7 días"],[30,"30 días"],["y","Este año"]].map(([k,l])=>`<button data-act="per" data-p="${k}" aria-pressed="${PER===k}">${l}</button>`).join("")}</div>`;
  // cumplimiento por día (metas diarias)
  const days=[];for(let d=a;d<=t;d=addD(d,1)){const act=dl.filter(h=>start(h)<=d&&sched(h,d));if(!act.length){days.push({d,p:null});continue}const m=act.filter(h=>dayMet(h,d)).length;days.push({d,p:Math.round(m*100/act.length),m,n:act.length})}
  const cnt=days.filter(x=>x.p!=null&&!(x.d===t&&x.p<100));const avg=cnt.length?Math.round(cnt.reduce((q,x)=>q+x.p,0)/cnt.length):null;
  const perfect=days.filter(x=>x.p===100).length;
  const all=avgP(hs,a,b),[pa,pb]=prevRange(a,b),prev=avgP(hs,pa,pb);
  const rk=hs.map(h=>({h,p:pctR(h,a,b)})).filter(x=>x.p!=null).sort((x,y)=>y.p-x.p);
  const top=hs.map(h=>({h,s:streak(h)})).sort((x,y)=>y.s-x.s)[0];
  const hn=h=>esc((h.emoji?h.emoji+" ":"")+h.name);
  s+=`<div class="tiles"><div class="card"><small>Constancia</small><b>${all==null?"–":all+"%"}</b><span>${delta(all,prev,PER==="y"?"vs. año pasado":"vs. periodo anterior")}</span></div><div class="card"><small>Días perfectos</small><b>${perfect}</b><span>todas las metas diarias</span></div><div class="card"><small>Mejor racha activa</small><b>${top&&top.s?top.s:0}</b><span>${top&&top.s?hn(top.h):"aún sin racha"}</span></div></div>`;
  if(rk.length>=2)s+=`<div class="tiles" style="grid-template-columns:1fr 1fr"><div class="card"><small>💪 Más constante</small><b style="font-size:18px">${hn(rk[0].h)}</b><span>${rk[0].p}% del periodo</span></div><div class="card"><small>🌱 Más descuidado</small><b style="font-size:18px">${hn(rk[rk.length-1].h)}</b><span>${rk[rk.length-1].p}% · ¿le damos un empujón?</span></div></div>`;
  if(dl.length){let bars;
    if(PER==="y"){const ms={};for(const x of days){if(x.p==null||(x.d===t&&x.p<100))continue;const k=x.d.slice(0,7);(ms[k]=ms[k]||[]).push(x.p)}
      bars=Array.from({length:12},(_,i)=>{const k=`${t.slice(0,4)}-${pad(i+1)}`,v=ms[k],p=v?Math.round(v.reduce((q,x)=>q+x,0)/v.length):null,n=new Date(+t.slice(0,4),i,1).toLocaleDateString("es-MX",{month:"short"}).replace(".","");return{p,l:n,tt:p==null?`${n}: sin datos`:`${n}: ${p}% de tus metas diarias, en promedio`}})}
    else bars=days.map((x,i)=>{const dd=pd(x.d),l=PER===7||i%5===0||x.d===t?(PER===7?DN[(dd.getDay()+6)%7]:dd.getDate()):"";return{p:x.p,l,tt:x.p==null?"Sin hábitos ese día":`${dayLbl(x.d)}: ${x.m} de ${x.n} metas (${x.p}%)`}});
    s+=`<div class="card"><h2>Metas diarias cumplidas</h2><p class="sub">${PER==="y"?"Promedio por mes":"Porcentaje de tus metas diarias que cumpliste cada día"}${avg!=null?` · promedio ${avg}%`:""}</p>${chart(bars)}</div>`;
    // por día de la semana
    const wd=Array.from({length:7},()=>[]);for(const x of days){if(x.p==null||(x.d===t&&x.p<100))continue;wd[(pd(x.d).getDay()+6)%7].push(x.p)}
    const wv=wd.map(v=>v.length?Math.round(v.reduce((q,x)=>q+x,0)/v.length):null);const okv=wv.filter(v=>v!=null);
    if(okv.length>=3&&PER!==7){const mx=Math.max(...okv),mn=Math.min(...okv),FULL=["lunes","martes","miércoles","jueves","viernes","sábados","domingos"];
      s+=`<div class="card"><h2>Por día de la semana</h2><p class="sub">Tu mejor día: <b>${FULL[wv.indexOf(mx)]}</b> (${mx}%)${mx!==mn?` · el más difícil: ${FULL[wv.indexOf(mn)]} (${mn}%)`:""}</p>${chart(wv.map((p,i)=>({p,l:DN[i],tt:p==null?`${FULL[i]}: sin datos`:`${FULL[i]}: ${p}% en promedio`,hi:p===mx})))}</div>`}}
  s+=insights(hs,a,b);
  // por hábito
  s+=`<div class="sec">Por hábito</div>`;
  s+=hs.map(h=>{const p=pctR(h,a,b);let tot="",avgT="";
    if(isC(h)){let sum=0,n=0;for(let d=a;d<=b;d=addD(d,1)){const v=V(h,d);if(v){sum+=v;n++}}tot=`${n} ${n===1?"registro":"registros"}`;if(n)avgT=`en promedio ${fmtClock(sum/n)}`}
    else if(!isQ(h)){let sum=0,n=0;for(let d=a>start(h)?a:start(h);d<=b;d=addD(d,1)){sum+=V(h,d);n++}
      if(h.kind==="check"){tot=`${sum} ${sum===1?"vez":"veces"}`}else{tot=fmtV(h,sum)+(h.kind==="count"&&h.unit?" "+esc(h.unit):"");if(n)avgT=`${h.kind==="time"?fmtMin(sum/n):nf.format(sum/n>=100?Math.round(sum/n):Math.round(sum/n*10)/10)+(h.unit?" "+esc(h.unit):"")} al día`}}
    else{const q=since(h);tot=q.txt+" sin hacerlo";const rl=R.logs.filter(l=>l.h===h.id&&l.d>=a&&l.d<=b&&l.v>0).length;avgT=rl?`${rl} ${rl===1?"recaída":"recaídas"} en el periodo`:"sin recaídas en el periodo"}
    return`<div class="card hs" ${cv(h)} data-act="open" data-id="${h.id}"><div class="yh"><h3>${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}</h3><span class="pv"><b>${p==null?"–":p+"%"}</b></span></div><div class="bar"><i style="width:${p||0}%"></i></div><div class="mini"><span>Racha <b>${streak(h)}</b></span><span>Mejor <b>${best(h)}</b></span><span>Total <b>${tot}</b></span>${avgT?`<span>${avgT}</span>`:""}</div></div>`}).join("");
  s+=`<p class="sub" style="text-align:center">El % es qué tanto cumpliste la meta en el periodo. El día de hoy solo cuenta si ya la cumpliste.</p>`;
  return s}
function avgP(hs,a,b){const v=hs.map(h=>pctR(h,a,b)).filter(x=>x!=null);return v.length?Math.round(v.reduce((q,x)=>q+x,0)/v.length):null}
function prevRange(a,b){if(PER==="y"){const y=+a.slice(0,4)-1;return[`${y}-01-01`,`${y}`+b.slice(4)]}const n=Math.round((pd(b)-pd(a))/864e5)+1;return[addD(a,-n),addD(a,-1)]}
function delta(now,prev,lbl){if(now==null||prev==null)return lbl.replace(/^vs\..*/,"sin periodo anterior para comparar");const d=now-prev;return`<span class="${d>0?"up":d<0?"dn":""}">${d>0?"▲ +":d<0?"▼ ":"= "}${d}%</span> ${lbl}`}
// ánimo vs hábitos, y hábitos que se cumplen juntos
function insights(hs,a,b){const t=today(),dl=hs.filter(h=>!isQ(h)&&h.per!=="week");let s="";
  const md=[];for(let d=a;d<=b&&d<=t;d=addD(d,1)){const r=dayRec(d);if(r&&r.mood)md.push([d,r.mood])}
  if(md.length<5)s+=`<div class="card"><h2>Tu ánimo y tus hábitos</h2><p class="sub">Registra cómo te sentiste al final del día (en Hoy, abajo). Con unos ${5-md.length} días más te digo qué hábitos van con tus mejores días.</p></div>`;
  else{const avgM=md.reduce((q,x)=>q+x[1],0)/md.length,res=[];
    for(const h of hs.filter(h=>!isQ(h))){const y=[],n=[];for(const[d,m]of md){if(!sched(h,d)&&h.per!=="week")continue;(V(h,d)>0&&!(isQ(h))?y:n).push(m)}
      if(y.length>=3&&n.length>=3){const ay=y.reduce((q,x)=>q+x,0)/y.length,an=n.reduce((q,x)=>q+x,0)/n.length;res.push({h,d:ay-an,ay,an})}}
    res.sort((x,y)=>Math.abs(y.d)-Math.abs(x.d));const good=res.filter(x=>Math.abs(x.d)>=.3).slice(0,3);
    const mE=v=>MOODS.find(m=>m[0]===Math.round(v))||MOODS[2];
    s+=`<div class="card"><h2>Tu ánimo y tus hábitos</h2><p class="sub">Tu ánimo promedio: ${mE(avgM)[1]} ${mE(avgM)[2].toLowerCase()} (${md.length} días registrados)</p>${good.length?good.map(x=>`<p class="ins">${x.d>0?"😊":"🤔"} Los días que haces <b>${esc((x.h.emoji?x.h.emoji+" ":"")+x.h.name)}</b> te sientes ${x.d>0?"mejor":"peor"} (${mE(x.ay)[1]} contra ${mE(x.an)[1]} cuando no).</p>`).join(""):`<p class="ins">Todavía no veo una diferencia clara entre tus hábitos y tu ánimo. Sigue registrando.</p>`}<p class="sub" style="font-size:12px">Es una relación, no una prueba de que uno cause al otro.</p></div>`}
  const pr=[];for(let i=0;i<dl.length;i++)for(let j=0;j<dl.length;j++){if(i===j)continue;const A=dl[i],B=dl[j];let na=0,nab=0;
    for(let d=a;d<=b&&d<t;d=addD(d,1)){if(!sched(A,d)||!sched(B,d))continue;if(V(A,d)>0){na++;if(V(B,d)>0)nab++}}
    if(na>=5)pr.push({A,B,na,nab,r:nab/na})}
  const seen=new Set(),top=pr.filter(x=>x.r>=.6).sort((x,y)=>y.r-x.r||y.na-x.na).filter(x=>{const k=[x.A.id,x.B.id].sort().join();if(seen.has(k))return false;seen.add(k);return true}).slice(0,3);
  if(top.length)s+=`<div class="card"><h2>Hábitos que van juntos</h2>${top.map(x=>`<p class="ins">🔗 Cuando haces <b>${esc(x.A.name)}</b>, también haces <b>${esc(x.B.name)}</b> ${x.nab} de ${x.na} veces.</p>`).join("")}</div>`;
  return s}

// ================= evolución =================
function monthR(y,m){const a=`${y}-${pad(m)}-01`,b=ymd(new Date(y,m,0));return[a,b]}
function vEvo(){const hs=H();if(!hs.length)return empty();const t=today(),n=new Date(),y=n.getFullYear(),m=n.getMonth()+1;let s="";
  const[ma]=monthR(y,m),pm=new Date(y,m-2,1),[pa]=monthR(pm.getFullYear(),pm.getMonth()+1),pb=addD(pa,n.getDate()-1)>addD(ma,-1)?addD(ma,-1):addD(pa,n.getDate()-1);
  const cur=avgP(hs,ma,t),prv=avgP(hs,pa,pb);
  const bh=hs.map(h=>({h,b:best(h)})).sort((a,b)=>b.b-a.b)[0];
  // días seguidos cumpliendo todas las metas diarias
  const dl=hs.filter(h=>!isQ(h)&&h.per!=="week");let full=0;{let d=t,k=0;const ok=d=>{const a=dl.filter(h=>start(h)<=d&&sched(h,d));return a.length?a.every(h=>dayMet(h,d)):null};if(!ok(d))d=addD(d,-1);while(k++<1000){const o=ok(d);if(o===false)break;if(o)full++;else if(o===null&&dl.every(h=>start(h)>d))break;d=addD(d,-1)}}
  s+=`<div class="tiles"><div class="card"><small>Constancia del mes</small><b>${cur==null?"–":cur+"%"}</b><span>${delta(cur,prv,"vs. mismo periodo del mes pasado")}</span></div><div class="card"><small>Mejor racha histórica</small><b>${bh?bh.b:0}</b><span>${bh&&bh.b?esc((bh.h.emoji?bh.h.emoji+" ":"")+bh.h.name):"–"}</span></div><div class="card"><small>Días sin omitir nada</small><b>${full}</b><span>seguidos, todas las metas diarias</span></div></div>`;
  // constancia por mes, 12 meses
  const bars=[];for(let i=11;i>=0;i--){const dd=new Date(y,m-1-i,1),[a,b]=monthR(dd.getFullYear(),dd.getMonth()+1),p=avgP(hs,a,b),l=dd.toLocaleDateString("es-MX",{month:"short"}).replace(".","");bars.push({p,l,tt:p==null?`${l}: sin datos`:`${l} ${dd.getFullYear()}: ${p}% de constancia`,hi:i===0})}
  s+=`<div class="card"><h2>Constancia por mes</h2><p class="sub">Promedio de qué tanto cumpliste tus hábitos cada mes</p>${chart(bars)}</div>`;
  // evolución de cada hábito: últimos 6 meses
  s+=`<div class="card"><h2>Cada hábito, mes a mes</h2><p class="sub">Últimos 6 meses</p><div class="evo">${hs.map(h=>{const v=[];for(let i=5;i>=0;i--){const dd=new Date(y,m-1-i,1),[a,b]=monthR(dd.getFullYear(),dd.getMonth()+1);v.push({p:pctR(h,a,b),l:dd.toLocaleDateString("es-MX",{month:"short"}).replace(".","")})}
    const f=v.filter(x=>x.p!=null),tr=f.length>=2?f[f.length-1].p-f[f.length-2].p:null;
    return`<div class="er" ${cv(h)}><span class="en">${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}</span><span class="eb">${v.map(x=>`<i ${tip(`${h.name}, ${x.l}: ${x.p==null?"sin datos":x.p+"%"}`)} style="height:${x.p==null?0:Math.max(6,x.p)}%"></i>`).join("")}</span><span class="et ${tr>0?"up":tr<0?"dn":""}">${tr==null?"":tr>0?"▲":tr<0?"▼":"="}</span></div>`}).join("")}</div></div>`;
  // logros
  const L=achievements(hs);s+=`<div class="sec">Mis logros</div><div class="ach">${L.map(x=>`<div class="card${x.ok?"":" lock"}"><span>${x.e}</span><b>${x.t}</b><small>${x.d}</small></div>`).join("")}</div>`;
  const low=hs.filter(h=>!isPaused(h)).map(h=>({h,p:pctR(h,ma,t)})).filter(x=>x.p!=null).sort((a,b)=>a.p-b.p)[0];
  if(low&&low.p<80)s+=`<div class="card note" data-act="open" data-id="${low.h.id}" style="cursor:pointer"><b>🎯 Nuevo reto:</b> mejorar <b>${esc(low.h.name)}</b>, que este mes va en ${low.p}%. Intenta subirlo 10% la próxima semana.</div>`;
  // historial de pausas
  const pz=hs.concat(R.habits.filter(h=>h.arch)).filter(h=>h.pz&&h.pz.length);
  if(pz.length)s+=`<div class="sec">Pausas y regresos</div><div class="card">${pz.map(h=>h.pz.map(([a,b])=>`<p class="ins">⏸️ <b>${esc(h.name)}</b>: en pausa ${pd(a).toLocaleDateString("es-MX",{day:"numeric",month:"short"})}${b?` → retomado ${pd(addD(b,1)).toLocaleDateString("es-MX",{day:"numeric",month:"short"})}`:" (sigue en pausa)"}</p>`).join("")).join("")}</div>`;
  return s}
function achievements(hs){const bb=Math.max(0,...hs.map(best)),tl=R.logs.filter(l=>l.v>0).length,md=(R.days||[]).filter(d=>d.mood).length,ds=(R.days||[]).filter(d=>d.a||d.b||d.c).length;
  // semanas seguidas con constancia de 70% o más
  let ws=0,bw=0;{const t=today();for(let w=addD(wk(t),-7*52);w<wk(t);w=addD(w,7)){const p=avgP(hs,w,addD(w,6));if(p==null)continue;if(p>=70){ws++;bw=Math.max(bw,ws)}else ws=0}}
  return[{e:"🌱",t:"Primer paso",d:"Registraste tu primer hábito",ok:tl>0},{e:"🔥",t:"Una semana",d:"Racha de 7 días",ok:bb>=7},{e:"⭐",t:"Imparable",d:"Racha de 20 días",ok:bb>=20},{e:"🏆",t:"Hábito formado",d:"Racha de 66 días",ok:bb>=66},
    {e:"📅",t:"Constancia",d:"4 semanas seguidas con 70% o más",ok:bw>=4},{e:"💯",t:"Cien registros",d:"100 veces registraste algo",ok:tl>=100},{e:"😊",t:"Me conozco",d:"14 días registrando tu ánimo",ok:md>=14},{e:"📝",t:"Diario",d:"7 días escribiendo en tu diario",ok:ds>=7}]}

// ================= objetivos =================
function gProg(g){const t=today(),b=g.to<t?g.to:t;if(!g.h)return g.n||0;const h=hab(g.h);if(!h)return g.n||0;let s=0;
  for(let d=g.from;d<=b;d=addD(d,1))s+=g.mode==="days"?(dayMet(h,d)?1:0):V(h,d);return Math.round(s*10)/10}
function vObj(){const gs=(R.goals||[]).slice().sort((a,b)=>a.to<b.to?-1:1),t=today();let s=`<div class="row" style="margin-bottom:12px"><p class="sub sp" style="margin:0">Metas grandes, como leer 12 libros en el año.</p><button class="pri sm" data-act="gnew">+ Objetivo</button></div>`;
  if(!gs.length)return s+`<div class="card empty"><h2>Sin objetivos todavía</h2><p>Un objetivo es una meta grande con fecha. Puedes ligarlo a un hábito (por ejemplo, los minutos de Leer) o ir sumando tú.</p><button class="pri" data-act="gnew">Crear mi primer objetivo</button></div>`;
  return s+gs.map(g=>{const p=gProg(g),f=Math.min(1,p/(g.target||1)),tot=Math.max(1,Math.round((pd(g.to)-pd(g.from))/864e5)+1),el=Math.min(tot,Math.max(1,Math.round((pd(t<g.to?t:g.to)-pd(g.from))/864e5)+1)),left=Math.max(0,tot-el);
    const proj=p/el*tot,h=g.h&&hab(g.h),u=g.unit?" "+esc(g.unit):"",nf1=x=>nf.format(Math.abs(x)>=100?Math.round(x):Math.round(x*10)/10);
    let pr;if(p>=g.target)pr=`🎉 ¡Lo lograste!`;else if(t>g.to)pr=`Terminó el plazo con ${nf1(p)} de ${nf1(g.target)}${u}.`;else if(t<g.from)pr="Todavía no empieza.";else if(el<7)pr=`⏳ En unos días más te digo si vas a buen ritmo. Para lograrlo necesitas unos <b>${nf1((g.target-p)/Math.max(1,left))}${u}</b> al día.`;
      else pr=proj>=g.target?`✅ A tu ritmo llegarás a <b>${nf1(proj)}${u}</b>. ¡Vas bien!`:`📈 A tu ritmo llegarías a <b>${nf1(proj)}${u}</b>. Para lograrlo necesitas <b>${nf1((g.target-p)/Math.max(1,left))}${u}</b> al día${left>=14?` (unos ${nf1((g.target-p)/Math.max(1,left)*7)} a la semana)`:""}.`;
    const c=h?h.color:"#8c3446";
    return`<div class="card" style="--c:${esc(c)}"><div class="yh"><h3>${g.emoji?esc(g.emoji)+" ":""}${esc(g.name)}</h3><span class="pc">${Math.round(f*100)}%</span></div><div class="bar" style="height:8px"><i style="width:${f*100}%"></i></div>
    <p class="sub"><b style="color:var(--ink)">${nf1(p)} de ${nf1(g.target)}${u}</b> · hasta el ${pd(g.to).toLocaleDateString("es-MX",{day:"numeric",month:"short",year:"numeric"})}${h?` · ligado a ${esc(h.name)}`:""}</p><p class="ins">${pr}</p>
    <div class="row">${!g.h?`<button class="sm" data-act="gadd" data-id="${g.id}" data-n="-1">−1</button><button class="sm pri" data-act="gadd" data-id="${g.id}" data-n="1">+1</button>`:""}<span class="sp"></span><button class="sm" data-act="gedit" data-id="${g.id}">Editar</button></div></div>`}).join("")}
function sGoal(){const g=sheet.id?(R.goals||[]).find(x=>x.id===sheet.id):{name:"",emoji:"🎯",target:12,unit:"libros",from:today(),to:`${today().slice(0,4)}-12-31`,h:"",mode:"sum"};if(!g){sheet=null;return""}
  return`<div class="head"><h2 class="sp" style="font-size:22px">${sheet.id?"Editar objetivo":"Nuevo objetivo"}</h2><button class="x" data-act="close" aria-label="Cerrar">✕</button></div>
  <form id="fg" class="form"><div style="display:grid;grid-template-columns:72px 1fr;gap:10px"><label>Emoji<input name="emoji" value="${esc(g.emoji||"")}" maxlength="4" style="text-align:center;font-size:22px"></label><label>Objetivo<input name="name" required value="${esc(g.name)}" placeholder="Ej. Leer 12 libros"></label></div>
  <div class="r2"><label>Meta (número)<input name="target" type="number" min="0.1" step="any" required value="${g.target}" inputmode="decimal"></label><label>Unidad<input name="unit" value="${esc(g.unit||"")}" placeholder="libros, km, horas…"></label></div>
  <div class="r2"><label>Desde<input name="from" type="date" required value="${g.from}"></label><label>Hasta<input name="to" type="date" required value="${g.to}"></label></div>
  <label>¿Cómo se cuenta?<select name="h"><option value="">Lo sumo yo con +1</option>${H().filter(h=>!isQ(h)&&!isC(h)).map(h=>`<option value="${h.id}" ${g.h===h.id?"selected":""}>Con mi hábito ${esc(h.name)}</option>`).join("")}</select></label>
  <label>Si está ligado a un hábito<select name="mode"><option value="sum" ${g.mode!=="days"?"selected":""}>Sumar lo que registro (minutos, vasos…)</option><option value="days" ${g.mode==="days"?"selected":""}>Contar los días que cumplo la meta</option></select></label>
  <p class="err"></p><button class="pri" type="submit" style="min-height:52px">${sheet.id?"Guardar":"Crear objetivo"}</button>${sheet.id?`<button type="button" style="color:var(--bad)" data-act="gdel" data-id="${g.id}">Borrar objetivo</button>`:""}</form>`}
function submitGoal(f){const old=sheet.id?(R.goals||[]).find(x=>x.id===sheet.id):null,target=parseFloat(val(f,"target")),from=val(f,"from"),to=val(f,"to");
  if(!val(f,"name"))return ferr(f,"Ponle un nombre.");if(!(target>0))return ferr(f,"La meta debe ser mayor a 0.");if(!from||!to||to<from)return ferr(f,"Revisa las fechas.");
  put("goals",{...(old||{id:gid(),n:0}),name:val(f,"name"),emoji:val(f,"emoji"),target,unit:val(f,"unit"),from,to,h:val(f,"h"),mode:val(f,"mode")||"sum"});closeSheet();toast(old?"Objetivo guardado.":"¡Objetivo creado! 🎯")}

function chart(bars){return`<div class="ch" style="--n:${bars.length}"><div class="ya"><span>100%</span><span>50%</span></div>${bars.map(x=>`<div class="cb${x.hi?" hi":""}" ${tip(x.tt)} title="${esc(x.tt)}"><i style="height:${x.p==null?0:Math.max(2,x.p)}%"></i></div>`).join("")}</div><div class="cl2" style="--n:${bars.length}">${bars.map(x=>`<span>${x.l}</span>`).join("")}</div>`}
function vAnio(){let s=`<p class="sub" style="text-align:center;margin:0">Cada cuadrito es un día. Más color, más cerca de tu meta.</p>`;
  s+=`<div class="yr"><button data-act="yr" data-n="-1" aria-label="Año anterior">‹</button><b>${Y}</b><button data-act="yr" data-n="1" aria-label="Año siguiente" ${Y>=new Date().getFullYear()?"disabled":""}>›</button></div>`;
  const hs=H();if(!hs.length)return s+empty();
  return s+hs.map(h=>{const p=pct(h,Y);return`<div class="card" ${cv(h)} data-act="open" data-id="${h.id}" style="--c:${esc(h.color)};cursor:pointer"><div class="yh"><h3>${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)} <span>· ${esc(goalTxt(h))}</span></h3><span class="pc">${p==null?"–":p+"%"}</span></div>${yGrid(h,Y)}</div>`}).join("")}
function lvl(h,d){if(isQ(h))return dayMet(h,d)?4:0;if(isC(h))return dayMet(h,d)?4:V(h,d)?2:0;const v=V(h,d);if(!v)return 0;
  if(h.per==="week")return weekMet(h,wk(d))?4:2;const f=v/(h.goal||1);return f>=1?4:f>=.67?3:f>=.34?2:1}
function yGrid(h,y){const a=`${y}-01-01`,b=`${y}-12-31`,t=today(),s0=start(h);let s=`<div class="grid">`;const lead=(pd(a).getDay()+6)%7;
  for(let i=0;i<lead;i++)s+=`<i class="e0"></i>`;
  for(let d=a;d<=b;d=addD(d,1)){const fut=d>t||d<s0;s+=`<i class="${fut?"f":"l"+lvl(h,d)}${d===t?" t":""}"></i>`}
  s+=`</div><div class="mons">${Array.from({length:12},(_,i)=>`<span>${new Date(y,i,1).toLocaleDateString("es-MX",{month:"short"}).replace(".","")}</span>`).join("")}</div>`;return s}

// ================= calendario =================
let CM=today().slice(0,7),CF="";
function vCal(){const hs=H();let s=head("Calendario","Toca un día para ver o cambiar lo que hiciste.",false);
  if(!hs.length)return s+empty();
  if(CF&&!hs.some(h=>h.id===CF))CF="";
  const[y,m]=CM.split("-").map(Number),first=`${CM}-01`,t=today(),nd=new Date(y,m,0).getDate(),lead=(pd(first).getDay()+6)%7;
  const mn=new Date(y,m-1,1).toLocaleDateString("es-MX",{month:"long"}),title=mn[0].toUpperCase()+mn.slice(1)+" "+y;
  s+=`<div class="yr"><button data-act="cm" data-n="-1" aria-label="Mes anterior">‹</button><b style="min-width:190px">${title}</b><button data-act="cm" data-n="1" aria-label="Mes siguiente" ${CM>=t.slice(0,7)?"disabled":""}>›</button></div>`;
  s+=`<div class="flt"><button data-act="cf" data-id="" aria-pressed="${!CF}">Todos</button>${hs.map(h=>`<button ${cv(h)} data-act="cf" data-id="${h.id}" aria-pressed="${CF===h.id}">${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}</button>`).join("")}</div>`;
  const fh=CF&&hab(CF),dl=hs.filter(h=>!isQ(h)&&h.per!=="week");
  let cells=DN.map(n=>`<span class="cw">${n}</span>`).join("")+`<span></span>`.repeat(lead),perf=0,some=0;
  for(let i=1;i<=nd;i++){const d=`${CM}-${pad(i)}`,fut=d>t;let cls="",st="",extra="",tt="";
    if(!fut){if(fh){const l=lvl(fh,d);cls="l"+l;st=cv(fh);const v=V(fh,d);if(!isQ(fh)&&v)extra=`<small>${isC(fh)?hhmm(v):fh.kind==="time"?fmtMin(v).replace(" min","m"):fh.kind==="check"?"✓":nf.format(v)}</small>`;if(l)some++;if(l===4)perf++}
      else{const act=dl.filter(h=>start(h)<=d&&sched(h,d)),met=act.filter(h=>dayMet(h,d)).length,p=act.length?met/act.length:0;
        const done=hs.filter(h=>!isQ(h)&&V(h,d)>0);if(done.length)some++;if(act.length&&met===act.length)perf++;
        cls="l"+(!act.length?(done.length?2:0):p>=1?4:p>=.67?3:p>=.34?2:p>0?1:0);st='style="--c:var(--wine)"';
        extra=done.length?`<span class="dots">${done.slice(0,5).map(h=>`<i style="background:${esc(h.color)}"></i>`).join("")}</span>`:"";}}
    const mo=dayRec(d);if(!fut&&!fh&&isRest(d))extra=`<small>🌿</small>`;if(!fut&&!fh&&mo&&mo.mood)extra+=`<small class="mo">${MOODS.find(m=>m[0]===mo.mood)[1]}</small>`;
    cells+=`<button class="cd ${fut?"fu":cls}${d===t?" td":""}" ${st} data-act="cday" data-d="${d}" ${fut?"disabled":""}><b>${i}</b>${extra}</button>`}
  s+=`<div class="card"><div class="cal">${cells}</div></div>`;
  s+=`<div class="tiles" style="grid-template-columns:1fr 1fr"><div class="card"><small>${fh?"Días con meta cumplida":"Días perfectos"}</small><b>${perf}</b><span>${fh?"en este mes":"todas tus metas diarias"}</span></div><div class="card"><small>Días con algo hecho</small><b>${some}</b><span>en este mes</span></div></div>`;
  s+=`<p class="sub" style="text-align:center">${fh?"Más color, más cerca de la meta de ese día.":"Más color, más metas diarias cumplidas ese día. Los puntitos son los hábitos que registraste."}</p>`;
  return s}
// ================= ajustes =================
function vAjustes(){let s=head("Ajustes","",false);
  s+=Sync.card();
  const ar=R.habits.filter(h=>h.arch);
  if(ar.length)s+=`<div class="card"><h2>Hábitos archivados</h2><p class="sub">Siguen guardados con todo su historial.</p>${ar.map(h=>`<div class="row" style="margin-top:10px"><span class="sp">${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}</span><button class="sm" data-act="unarch" data-id="${h.id}">Recuperar</button></div>`).join("")}</div>`;
  s+=`<div class="card"><h2>Respaldo</h2><p class="sub">Descarga una copia de todo (hábitos, registros, ánimo, diario y objetivos). El archivo JSON sirve para recuperar tus datos; el CSV se abre en Excel.</p><div class="row" style="margin-top:12px"><button data-act="export">Descargar respaldo (JSON)</button><button data-act="csv">Descargar para Excel (CSV)</button><button data-act="import">Recuperar de un respaldo</button></div><input type="file" id="imp" accept=".json,application/json" hidden></div>`;
  s+=`<p class="sub" style="text-align:center">Mis hábitos · tus datos viven en tu dispositivo y en tu GitHub privado.</p>`;return s}
function exportCSV(){const q=x=>`"${String(x==null?"":x).replace(/"/g,'""')}"`,rows=[["fecha","hábito","valor","nota"].join(",")];
  for(const l of R.logs.slice().sort((a,b)=>a.d<b.d?-1:1)){const h=hab(l.h);if(!h)continue;rows.push([l.d,q(h.name),isC(h)&&l.v?hhmm(l.v):l.v,q(l.note||"")].join(","))}
  rows.push("",["fecha","ánimo","día libre","qué logré","qué me costó","qué mejorar"].join(","));
  for(const d of (R.days||[]).slice().sort((a,b)=>a.id<b.id?-1:1))rows.push([d.id,d.mood?(MOODS.find(m=>m[0]===d.mood)||[])[2]||"":"",d.rest?"sí":"",q(d.a),q(d.b),q(d.c)].join(","));
  const b=new Blob(["\ufeff"+rows.join("\n")],{type:"text/csv"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="mis-habitos-"+today()+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
async function importar(file){try{const o=JSON.parse(await file.text()),src=o.data||o;let n=0;
    for(const c of["habits","logs","days","goals"]){for(const x of Array.isArray(src[c])?src[c]:[]){if(!x||!x.id)continue;const i=R[c].findIndex(y=>y.id===x.id);if(i<0){R[c].push(x);n++}else if((x._u||0)>(R[c][i]._u||0)){R[c][i]=x;n++}}}
    save();toast(n?`Listo: recuperé ${n} registros.`:"Ese respaldo ya estaba completo aquí.")}catch(e){toast("Ese archivo no es un respaldo válido de Mis hábitos.")}}
function exportar(){const b=new Blob([JSON.stringify({app:"mis-habitos",fecha:new Date().toISOString(),habits:R.habits,logs:R.logs,days:R.days,goals:R.goals},null,1)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="mis-habitos-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}

// ================= hojas (detalle y formulario) =================
function openSheet(o){sheet=o;renderSheet()}
function closeSheet(){sheet=null;renderSheet()}
function renderSheet(){let e=$("sheet");if(!sheet){if(e)e.remove();return}
  const keep=e&&e.dataset.k===JSON.stringify(sheet);if(!e){e=document.createElement("div");e.id="sheet";document.body.appendChild(e)}
  const sc=keep?e.querySelector(".sh").scrollTop:0;e.dataset.k=JSON.stringify(sheet);
  if((sheet.t==="form"||sheet.t==="goal")&&keep)return; // no borrar lo que estás escribiendo
  e.innerHTML=`<div class="sh" role="dialog" aria-modal="true">${sheet.t==="form"?sForm():sheet.t==="goal"?sGoal():sHab()}</div>`;e.querySelector(".sh").scrollTop=sc}
function sHab(){const h=hab(sheet.id);if(!h){sheet=null;return""}const d=D,y=new Date().getFullYear();
  let s=`<div class="head"><div class="sp"><h2 style="font-size:22px">${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}</h2><p class="sub">${esc(goalTxt(h))}</p></div><button class="x" data-act="close" aria-label="Cerrar">✕</button></div>`;
  const p=pct(h,y);s+=`<div class="stats" ${cv(h)}><div><b style="color:var(--c)">${streak(h)}</b><small>Racha actual</small></div><div><b>${best(h)}</b><small>Mejor racha</small></div><div><b>${p==null?"–":p+"%"}</b><small>En ${y}</small></div></div>`;
  if(isQ(h)){const q=since(h);s+=`<div class="card" style="text-align:center"><p class="sub" style="margin:0">Llevas</p><b style="font-size:30px">${q.txt}</b><p class="sub">sin hacerlo. ¡Sigue así!</p><button class="wine" style="margin-top:12px" data-act="relapse" data-id="${h.id}">Recaí, reiniciar contador</button></div>`}
  else{const v=V(h,d);s+=`<div class="card" ${cv(h)}><h3 style="margin-bottom:10px">${dayLbl(d)}</h3>`;
    if(isC(h))s+=`<div class="r2"><input id="ct" type="time" value="${v?hhmm(v):""}" aria-label="Hora" style="font-size:22px;font-weight:700;text-align:center;min-height:52px"><button style="min-height:52px" data-act="cnow" data-id="${h.id}">Ahora</button></div><p class="sub" style="text-align:center">Meta: antes de las ${fmtClock(h.goal)}${v?` · <button class="lnk" data-act="cdel" data-id="${h.id}">Quitar</button>`:""}</p>`;
    else if(h.kind==="check")s+=`<button class="${v?"pri":""}" style="width:100%;min-height:52px" data-act="hitS" data-id="${h.id}">${v?"✓ Hecho (tocar para quitar)":"Marcar como hecho"}</button>`;
    else s+=`<div class="stp"><button data-act="stp" data-id="${h.id}" data-n="-1" aria-label="Menos">−</button><input id="sv" inputmode="decimal" value="${v}" aria-label="Valor"><button data-act="stp" data-id="${h.id}" data-n="1" aria-label="Más">+</button></div><p class="sub" style="text-align:center">${h.kind==="time"?"minutos":esc(h.unit||"")} · meta ${h.kind==="time"?fmtMin(h.goal):nf.format(h.goal)+unitOf(h,h.goal)}${h.per==="week"?" a la semana":" al día"}</p>`;
    const lg=LG.get(h.id+"|"+d);s+=`<label style="margin-top:12px">Nota de este día<input id="hn" value="${esc(lg&&lg.note||"")}" placeholder="Opcional: cómo te fue, qué leíste…"></label>`;
    s+=`</div>`}
  const notes=R.logs.filter(l=>l.h===h.id&&l.note).sort((a,b)=>a.d<b.d?1:-1).slice(0,5);
  if(notes.length)s+=`<div class="card"><h3 style="margin-bottom:6px">Notas recientes</h3>${notes.map(l=>`<p class="sub" style="margin:6px 0 0"><b>${esc(dayLbl(l.d))}:</b> ${esc(l.note)}</p>`).join("")}</div>`;
  s+=`<div class="card" ${cv(h)}><h3 style="margin-bottom:10px">${y}</h3>${yGrid(h,y)}</div>`;
  s+=`<div class="row"><button class="sp" data-act="edit" data-id="${h.id}">Editar</button>${isPaused(h)?`<button class="sp" data-act="resume" data-id="${h.id}">Retomar</button>`:`<button class="sp" data-act="pause" data-id="${h.id}">Pausar</button>`}<button class="sp" data-act="arch" data-id="${h.id}">Archivar</button><button class="sp" style="color:var(--bad)" data-act="delh" data-id="${h.id}">Borrar</button></div>`;
  return s}
function sForm(){const h=sheet.id?hab(sheet.id):{...(sheet.tpl||{}),kind:(sheet.tpl&&sheet.tpl.kind)||"check",color:(sheet.tpl&&sheet.tpl.color)||COLORS[0][1],per:(sheet.tpl&&sheet.tpl.per)||"day",goal:(sheet.tpl&&sheet.tpl.goal)||1};
  F={kind:h.kind,color:h.color,per:h.per==="week"?"week":h.days&&h.days.length&&h.days.length<7?"sel":"day",days:(h.days&&h.days.length?h.days:[0,2,4]).slice()};
  return`<div class="head"><h2 class="sp" style="font-size:22px">${sheet.id?"Editar hábito":"Nuevo hábito"}</h2><button class="x" data-act="close" aria-label="Cerrar">✕</button></div>
  ${sheet.id?"":`<div class="tpl" style="justify-content:flex-start;margin-bottom:16px">${TPL.map((t,i)=>`<button class="sm" data-act="tplf" data-i="${i}">${t.emoji} ${esc(t.name)}</button>`).join("")}</div>`}
  <form id="fh" class="form"><div style="display:grid;grid-template-columns:72px 1fr;gap:10px"><label>Emoji<input name="emoji" value="${esc(h.emoji||"")}" maxlength="4" style="text-align:center;font-size:22px"></label><label>Nombre<input name="name" required value="${esc(h.name||"")}" placeholder="Ej. Tomar agua"></label></div>
  <label>Color<div class="sw" id="fsw">${COLORS.map(([n,c])=>`<button type="button" style="--c:${c}" data-act="fcol" data-c="${c}" aria-label="${n}" aria-pressed="${c===h.color}"></button>`).join("")}</div></label>
  <label>Tipo<div class="kinds" id="fk">${Object.entries(KINDS).map(([k,[a,b]])=>`<button type="button" data-act="fkind" data-k="${k}" aria-pressed="${k===h.kind}">${a}<small>${b}</small></button>`).join("")}</div></label>
  <div id="fgoal">${goalFields(h)}</div>
  <p class="err"></p><button class="pri" type="submit" style="min-height:52px">${sheet.id?"Guardar cambios":"Crear hábito"}</button></form>`}
let F={};
function goalFields(h){const k=F.kind;if(k==="clock")return`<label>Meta: antes de las<input name="goal" type="time" required value="${typeof h.goal==="number"&&h.kind==="clock"?hhmm(h.goal):"23:00"}"></label><p class="sub" style="margin:0">Toca el botón del reloj cuando te acuestes y se guarda la hora. Si es después de medianoche, cuenta para la noche anterior.</p>`;if(k==="quit")return`<label>¿Desde cuándo no lo haces?<input name="since" type="date" max="${today()}" value="${h.since?ymd(new Date(h.since)):today()}"></label>`;
  const per=`<label>¿Cada cuándo?<div class="seg"><button type="button" data-act="fper" data-p="day" aria-pressed="${F.per==="day"}">Diario</button><button type="button" data-act="fper" data-p="sel" aria-pressed="${F.per==="sel"}">Ciertos días</button><button type="button" data-act="fper" data-p="week" aria-pressed="${F.per==="week"}">X por semana</button></div></label>`+(F.per==="sel"?`<div class="wds">${DN.map((n,i)=>`<button type="button" data-act="fwd" data-i="${i}" aria-pressed="${F.days.includes(i)}">${n}</button>`).join("")}</div>`:"");
  if(k==="check")return per+(F.per==="week"?`<label>¿Cuántas veces por semana?<input name="goal" type="number" min="1" max="7" required value="${Math.min(7,h.goal||3)}" inputmode="numeric"></label>`:"");
  if(k==="time")return per+`<div class="r2"><label>Meta (minutos)<input name="goal" type="number" min="1" required value="${h.goal||30}" inputmode="numeric"></label><label>Botón + suma (min)<input name="step" type="number" min="1" value="${h.step||5}" inputmode="numeric"></label></div>`;
  return per+`<div class="r2"><label>Meta<input name="goal" type="number" min="1" step="any" required value="${h.goal||8}" inputmode="decimal"></label><label>Unidad<input name="unit" value="${esc(h.unit||"")}" placeholder="vasos, pasos…"></label></div><label>Cada toque al botón + suma<input name="step" type="number" min="0.01" step="any" value="${h.step||1}" inputmode="decimal"></label>`}
function refreshGoal(){const f=$("fh");if(!f)return;const keepV={};for(const n of["goal","unit","step"])if(f.elements[n])keepV[n]=f.elements[n].value;
  const base=sheet.id?hab(sheet.id):sheet.tpl||{};$("fgoal").innerHTML=goalFields({...base,...Object.fromEntries(Object.entries(keepV).filter(([,v])=>v!==""))});
  for(const b of document.querySelectorAll("#fk button"))b.setAttribute("aria-pressed",b.dataset.k===F.kind);
  for(const b of document.querySelectorAll("#fsw button"))b.setAttribute("aria-pressed",b.dataset.c===F.color)}
function submitHabit(f){const name=val(f,"name");if(!name)return ferr(f,"Ponle un nombre.");const old=sheet.id?hab(sheet.id):null;
  const h={...(old||{id:gid(),c:today(),o:R.habits.length}),name,emoji:val(f,"emoji"),color:F.color,kind:F.kind};
  if(F.kind==="quit"){const s=val(f,"since")||today();h.per="day";h.goal=1;if(!old||!old.since||ymd(new Date(old.since))!==s){h.since=s===today()?Date.now():pd(s).getTime();if(s<h.c)h.c=s}}
  else if(F.kind==="clock"){h.per="day";h.goal=encIn(val(f,"goal"))||toEnc(23,0);h.step=1;h.unit=""}
  else{if(F.per==="sel"&&!F.days.length)return ferr(f,"Elige al menos un día.");h.per=F.per==="week"?"week":"day";h.days=F.per==="sel"?F.days.slice().sort():[];const g=parseFloat(val(f,"goal"));h.goal=F.kind==="check"&&F.per!=="week"?1:(g>0?g:1);if(F.kind==="check"&&F.per==="week")h.goal=Math.min(7,Math.round(h.goal));
    h.unit=F.kind==="count"?val(f,"unit"):"";const st=parseFloat(val(f,"step"));h.step=F.kind==="check"?1:(st>0?st:F.kind==="time"?5:1)}
  put("habits",h);sheet=old?{t:"hab",id:h.id}:null;renderSheet();toast(old?"Cambios guardados.":"Hábito creado. ¡A darle!")}
let armed={};const sure=(k,m)=>{if(armed[k]&&Date.now()-armed[k]<4000)return true;armed[k]=Date.now();toast(m);return false};

// ================= eventos =================
function go(t){tab=t;if(location.hash!=="#"+t)history.replaceState(null,"","#"+t);sheet=null;scrollTo(0,0);render()}
addEventListener("hashchange",()=>{const t=location.hash.slice(1);if(["hoy","vistazo","anio","cal","ajustes"].includes(t)&&t!==tab){tab=t;sheet=null;render()}});
document.addEventListener("click",e=>{
  if(e.target.id==="sheet")return closeSheet();
  const a=e.target.closest("[data-act]");if(!a)return;const k=a.dataset.act,id=a.dataset.id,h=id&&hab(id);
  switch(k){
    case"new":openSheet({t:"form"});break;
    case"tpl":openSheet({t:"form",tpl:TPL[+a.dataset.i]});break;
    case"tplf":sheet={t:"form",tpl:TPL[+a.dataset.i]};$("sheet").dataset.k="";renderSheet();break;
    case"close":closeSheet();break;
    case"day":D=a.dataset.d;render();break;
    case"wk":{const n=addD(D,+a.dataset.n);D=n>today()?today():n;render();break}
    case"open":if(h)openSheet({t:"hab",id});break;
    case"hit":e.stopPropagation();if(h)hit(h);break;
    case"hitT":if(h)hit(h,today());break;
    case"hitS":if(h)hit(h);break;
    case"stp":if(h){const n=+a.dataset.n,cur=V(h,D);setV(h,D,cur+n*(h.step||1));if(n>0)cheer(h,D)}break;
    case"cm":{const[y,m]=CM.split("-").map(Number),d=new Date(y,m-1+(+a.dataset.n),1);CM=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;render();break}
    case"cf":CF=id||"";render();break;
    case"cnow":if(h){const n=new Date();setV(h,D,toEnc(n.getHours(),n.getMinutes()));if(dayMet(h,D))cheer(h,D)}break;
    case"cdel":if(h)setV(h,D,0);break;
    case"pause":if(h){put("habits",{...h,pz:[...(h.pz||[]),[today(),null]]});closeSheet();toast("En pausa. Tus rachas no se rompen mientras tanto.")}break;
    case"resume":if(h){const y=addD(today(),-1),pz=(h.pz||[]).map(([a,b])=>b?[a,b]:[a,y]).filter(([a,b])=>a<=b);put("habits",{...h,pz});toast("¡Retomado! 💪")}break;
    case"mood":{const v=+a.dataset.v,r=dayRec(D)||{};setDay(D,{mood:r.mood===v?0:v});break}
    case"rest":setDay(D,{rest:a.checked});break;
    case"gnew":openSheet({t:"goal"});break;
    case"gedit":openSheet({t:"goal",id});break;
    case"gadd":{const g=(R.goals||[]).find(x=>x.id===id);if(g){put("goals",{...g,n:Math.max(0,(g.n||0)+(+a.dataset.n))});if(+a.dataset.n>0&&gProg(g)+1>=g.target)toast("🎉 ¡Objetivo cumplido!")}break}
    case"gdel":if(sure("gd"+id,"Toca otra vez para borrar el objetivo.")){closeSheet();del("goals",id)}break;
    case"import":$("imp").click();break;
    case"csv":exportCSV();break;
    case"cday":D=a.dataset.d;go("hoy");break;
    case"relapse":if(h&&sure("rl"+id,"Toca otra vez para reiniciar el contador.")){setV(h,today(),V(h,today())+1);put("habits",{...h,since:Date.now()});toast("Contador reiniciado. Mañana es otro día 💪")}break;
    case"edit":openSheet({t:"form",id});break;
    case"arch":if(h){put("habits",{...h,arch:true});closeSheet();toast("Archivado. Lo recuperas en Ajustes.")}break;
    case"unarch":if(h)put("habits",{...h,arch:false});break;
    case"delh":if(h&&sure("d"+id,"Toca otra vez para borrar el hábito y todo su historial.")){for(const l of R.logs.filter(l=>l.h===id))R.gone["logs:"+l.id]=Date.now();R.logs=R.logs.filter(l=>l.h!==id);closeSheet();del("habits",id);toast("Hábito borrado.")}break;
    case"fcol":F.color=a.dataset.c;refreshGoal();break;
    case"fkind":F.kind=a.dataset.k;refreshGoal();break;
    case"fper":F.per=a.dataset.p;refreshGoal();break;
    case"fwd":{const i=+a.dataset.i;F.days=F.days.includes(i)?F.days.filter(x=>x!==i):[...F.days,i];a.setAttribute("aria-pressed",F.days.includes(i));break}
    case"sv":SV=a.dataset.v;render();break;
    case"per":PER=a.dataset.p==="y"?"y":+a.dataset.p;render();break;
    case"tip":toast(a.dataset.t);break;
    case"yr":Y+=+a.dataset.n;render();break;
    case"export":exportar();break;
    case"lock":location.reload();break;
    case"ghNow":Sync.now(true);break;
    case"ghEdit":Sync.edit=true;render();break;
    case"ghCancel":Sync.edit=false;render();break;
    case"ghOff":Sync.off();break;
  }});
document.addEventListener("change",e=>{const t=e.target;setTimeout(()=>onChange(t),0)});
function onChange(t){
  if(t.id==="imp"&&t.files&&t.files[0])importar(t.files[0]);
  if(t.dataset&&t.dataset.df){setDay(D,{[t.dataset.df]:t.value.trim()},true);toast("Guardado.")}
  if(t.id==="hn"&&sheet&&sheet.t==="hab"){const h=hab(sheet.id);if(h)setNote(h,D,t.value.trim())}
  if(t.id==="ct"&&sheet&&sheet.t==="hab"){const h=hab(sheet.id),v=encIn(t.value);if(h&&v){setV(h,D,v);if(dayMet(h,D))cheer(h,D)}}
  if(t.id==="sv"&&sheet&&sheet.t==="hab"){const h=hab(sheet.id),v=parseFloat(t.value.replace(",","."));if(h&&v>=0){setV(h,D,v);cheer(h,D)}}}
document.addEventListener("submit",e=>{e.preventDefault();const f=e.target;
  if(f.id==="fh")submitHabit(f);else if(f.id==="fg")submitGoal(f);else if(f.id==="fgh")Sync.connect(f);else if(f.id==="fghpw")Sync.adopt(f)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&sheet)closeSheet()});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&loaded){render()}});

// ================= guardado en el dispositivo (sin contraseña) =================
const Vault=(()=>{
  const LK="mishabitos.v1";
  const load=()=>{try{return JSON.parse(localStorage.getItem(LK)||"null")||{}}catch(e){return{}}};
  const store=obj=>{try{localStorage.setItem(LK,JSON.stringify(obj))}catch(e){}return Promise.resolve()};
  const ready=()=>true;
  const sealCloud=obj=>obj;
  async function openCloud(){throw{code:"pw"}}
  return{load,store,ready,sealCloud,openCloud};
})();
// ================= nube: repositorio privado de GitHub =================
const Sync=(()=>{
  const K="mh.gh",FILE="datos.json",CK=["habits","logs","days","goals"];
  let cfg=null;try{cfg=JSON.parse(localStorage.getItem(K)||"null")}catch(e){}
  let sha=null,timer=null,busy=false,again=false,st="",msg="",lastOk=0,pwBad=false;
  const on=()=>!!(cfg&&cfg.token&&cfg.owner&&cfg.repo);
  const Hd=()=>({Authorization:"Bearer "+cfg.token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"});
  const api=(path,opt={})=>fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}${path}`,{...opt,cache:"no-store",headers:{...Hd(),...(opt.headers||{})}});
  const b64e=str=>{const u=new TextEncoder().encode(str);let b="";for(let i=0;i<u.length;i+=32768)b+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(b)};
  const b64d=x=>new TextDecoder().decode(Uint8Array.from(atob(x.replace(/\s/g,"")),c=>c.charCodeAt(0)));
  const key=x=>String(x.id);
  async function raw(){const r=await api("/contents/"+FILE);if(r.status===404){sha=null;return null}if(!r.ok)throw r;const j=await r.json();sha=j.sha;
    if(j.content&&j.encoding==="base64")return b64d(j.content);const r2=await api("/contents/"+FILE,{headers:{Accept:"application/vnd.github.raw+json"}});if(!r2.ok)throw r2;return r2.text()}
  async function pull(){const t=await raw();if(t==null)return null;const o=JSON.parse(t);return o&&o.data?o.data:o}
  function merge(L,M){const gone={...(M.gone||{})};for(const[k,v]of Object.entries(L.gone||{}))if(!gone[k]||v>gone[k])gone[k]=v;
    const cut=Date.now()-200*864e5;for(const k in gone)if(gone[k]<cut)delete gone[k];
    const out={gone};for(const c of CK){const m=new Map();for(const x of[...(Array.isArray(M[c])?M[c]:[]),...(Array.isArray(L[c])?L[c]:[])]){if(!x||!x.id)continue;const k=key(x),p=m.get(k);if(!p||(x._u||0)>=(p._u||0))m.set(k,x)}
      out[c]=[...m.values()].filter(x=>{const g=gone[c+":"+key(x)];return!g||(x._u||0)>g})}
    const a=L.set,b=M.set;out.set=!a?(b||null):!b?a:((a._u||0)>=(b._u||0)?a:b);return out}
  const canon=d=>{d=d||{};const o={};for(const c of CK)o[c]=(Array.isArray(d[c])?d[c]:[]).slice().sort((x,y)=>key(x)<key(y)?-1:1);o.set=d.set||null;o.gone=Object.keys(d.gone||{}).sort().map(k=>[k,d.gone[k]]);return JSON.stringify(o)};
  const text=()=>st==="sync"?"Sincronizando…":st==="pend"?"Cambios por subir…":st==="off"?"Sin internet. Tus cambios se guardan aquí y se suben al reconectar.":st==="err"?msg:lastOk?"Todo sincronizado ("+new Date(lastOk).toLocaleTimeString("es-MX",{hour:"numeric",minute:"2-digit"})+").":"";
  function show(s,m){st=s;if(m!=null)msg=m;const e=$("ghst");if(e){e.textContent=text();e.className="sub"+(s==="err"?" err":"")}const d=$("ghdot");if(d)d.dataset.s=s}
  async function now(manual){if(!on()||!Vault.ready())return;clearTimeout(timer);timer=null;if(busy){again=true;return}if(!navigator.onLine){show("off");if(manual)toast("Sin internet. Se sube al reconectar.");return}
    busy=true;show("sync");
    try{for(let t=0;t<4;t++){const rem=await pull()||{};const out=merge(R,rem),co=canon(out);
        if(co!==canon(R)){for(const c of CK)R[c]=out[c];R.set=out.set;R.gone=out.gone;Vault.store(R);bump();if(!(sheet&&sheet.t==="form"))render()}
        if(co===canon(rem))break;
        const body={message:"Sincronización "+new Date().toISOString().slice(0,16).replace("T"," "),content:b64e(JSON.stringify({app:"mis-habitos",version:1,actualizado:new Date().toISOString(),data:out}))};if(sha)body.sha=sha;
        const r=await api("/contents/"+FILE,{method:"PUT",body:JSON.stringify(body)});if(r.status===409||r.status===422){if(t===3)throw r;continue}if(!r.ok)throw r;sha=(await r.json()).content.sha;break}
      lastOk=Date.now();if(pwBad){pwBad=false;render()}show("ok");if(manual)toast("Sincronizado con tu GitHub.")}
    catch(e){const s=e&&e.status;const m=e&&e.code==="pw"?"Tus datos en la nube tienen otra contraseña. Escríbela abajo para usarla también en este dispositivo.":s===401?"Tu token ya no sirve (venció o lo borraste). Toca «Cambiar token» y pega uno nuevo.":s===403||s===404?"No tengo permiso para escribir en ese repositorio. Revisa que el token tenga «Contents: Read and write» en él.":"No se pudo sincronizar ahora. Lo intento otra vez solo.";show("err",m);if(e&&e.code==="pw"&&!pwBad){pwBad=true;render()}if(manual)toast(m)}
    finally{busy=false;if(again){again=false;soon()}}}
  function soon(){if(!on()||!Vault.ready())return;clearTimeout(timer);show("pend");timer=setTimeout(()=>now(),2500)}
  function start(){if(on())now()}
  addEventListener("online",()=>now());
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")now();else if(timer)now()});
  setInterval(()=>{if(document.visibilityState==="visible")now()},90000);
  async function connect(f){const owner=val(f,"o").replace(/^@/,""),repo=val(f,"r"),token=val(f,"t")||(cfg&&cfg.token)||"";
    if(!owner||!repo||!token)return ferr(f,"Llena los tres campos.");const b=f.querySelector("button[type=submit]");b.disabled=true;b.textContent="Revisando…";
    try{const r=await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,{cache:"no-store",headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json"}});
      if(r.status===401)throw"El token no es válido. Cópialo otra vez completo.";if(r.status===404)throw"No encuentro ese repositorio con ese token. Revisa el nombre y que el token tenga acceso a él.";if(!r.ok)throw"GitHub no respondió bien. Inténtalo de nuevo.";
      const j=await r.json();if(!j.private)throw"Ese repositorio es público y cualquiera vería tus datos. Usa un repositorio privado.";if(j.permissions&&j.permissions.push===false)throw"El token solo puede leer. Dale «Contents: Read and write».";
      cfg={owner:j.owner.login,repo:j.name,token};localStorage.setItem(K,JSON.stringify(cfg));sha=null;Sync.edit=false;render();await now(true)}
    catch(e){b.disabled=false;b.textContent="Conectar";ferr(f,typeof e==="string"?e:"No me pude conectar. Revisa tu internet.")}}
  function off(){if(!sure("ghoff","Toca otra vez para desconectar este dispositivo."))return;localStorage.removeItem(K);cfg=null;st="";render();toast("Desconectado. Tus datos siguen en este dispositivo y en GitHub.")}
  const own=()=>{const h=location.hostname;return h.endsWith(".github.io")?h.split(".")[0]:""};
  function card(){if(on()&&!Sync.edit)return`<div class="card"><h2>Nube (GitHub)</h2><p class="sub">Conectado a <b>${esc(cfg.owner)}/${esc(cfg.repo)}</b>, que es privado. Cada cambio se sube solo en unos segundos y tus otros dispositivos lo reciben al abrir la app.</p><p id="ghst" class="sub${st==="err"?" err":""}">${esc(text())}</p>${pwBad?`<form id="fghpw" class="form" style="margin:10px 0"><label>Contraseña de tu nube<input name="p" type="password" required autocomplete="current-password"></label><p class="err"></p><button class="pri" type="submit">Usar esta contraseña</button></form>`:""}<div class="row" style="margin-top:12px"><button class="pri" data-act="ghNow">Sincronizar ahora</button><button data-act="ghEdit">Cambiar token</button><button data-act="ghOff">Desconectar</button></div></div>`;
    return`<div class="card"><h2>Guardar en la nube (GitHub)</h2><p class="sub">Tus datos se guardan en un repositorio <b>privado</b> de tu GitHub y se sincronizan solos entre teléfono y computadora. Haz esto una vez en cada dispositivo.</p>
    <form id="fgh" class="form" style="margin-top:12px"><div class="r2"><label>Usuario de GitHub<input name="o" required autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(cfg?cfg.owner:own())}"></label><label>Repositorio privado<input name="r" required autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(cfg?cfg.repo:"mis-habitos-datos")}"></label></div>
    <label>Token de acceso<input name="t" type="password" ${cfg?"":"required"} autocomplete="off" placeholder="${cfg?"Pega el token nuevo":"github_pat_…"}"></label><p class="sub" style="margin:0">¿Aún no tienes token? <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Créalo en GitHub</a>: dale acceso solo a este repositorio, con permiso «Contents: Read and write».</p><p class="err"></p><div class="row"><button class="pri" type="submit">Conectar</button>${Sync.edit?`<button type="button" data-act="ghCancel">Cancelar</button>`:""}</div></form></div>`}
  async function adopt(f){const p=val(f,"p"),b=f.querySelector("button");b.disabled=true;b.textContent="Revisando…";
    try{const t=await raw();const o=JSON.parse(t);if(o.box)await Vault.openCloud(o.box,p);await Vault.setPw(p,R);pwBad=false;toast("Listo. Desde ahora entras con esa contraseña en este dispositivo.");render();await now(true)}
    catch(e){b.disabled=false;b.textContent="Usar esta contraseña";ferr(f,e&&e.code==="pw"?"Esa no es la contraseña de tu nube.":"No pude revisar tu nube. Revisa tu internet.")}}
  const state=()=>on()?(st||"ok"):"none";
  return{on,start,soon,now,connect,off,card,adopt,state,edit:false};
})();

// ================= arranque =================
(async()=>{const o=Vault.load();R={habits:[],logs:[],days:[],goals:[],set:null,gone:{},...(o||{})};if(!Array.isArray(R.days))R.days=[];if(!Array.isArray(R.goals))R.goals=[];
  const t=location.hash.slice(1);if(["hoy","vistazo","anio","cal","ajustes"].includes(t))tab=t;
  loaded=true;bump();$("tabs").hidden=false;
  render();Sync.start()})();
