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
const IC={
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/></svg>',
  fire:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3-1-3 0-6.5 1-9.5z"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h11M4 12h8M4 17h6M14 19l1-4 5-5 3 3-5 5z"/></svg>'
};
const COLORS=[["Marino","#2e4472"],["Vino","#8c3446"],["Melón","#ee9a6f"],["Salvia","#6f9e80"],["Lavanda","#9486c4"],["Mostaza","#d4a23a"],["Petróleo","#2f7c80"],["Rosa palo","#d68a9c"],["Cielo","#6a9fd2"],["Grafito","#5a5f6b"]];
const KINDS={check:["Marcar hecho","Lo hiciste o no (levantarte temprano)"],count:["Contar","Vasos, pasos, páginas…"],time:["Tiempo","Minutos (leer, estudiar, meditar)"],quit:["Dejar un hábito","Cuenta los días sin hacerlo"]};
const TPL=[
  {name:"Tomar agua",emoji:"💧",color:"#6a9fd2",kind:"count",goal:8,unit:"vasos",step:1,per:"day"},
  {name:"Pasos",emoji:"👟",color:"#6f9e80",kind:"count",goal:10000,unit:"pasos",step:1000,per:"day"},
  {name:"Leer",emoji:"📚",color:"#8c3446",kind:"time",goal:30,per:"day",step:5},
  {name:"Ejercicio",emoji:"🏋️",color:"#ee9a6f",kind:"check",goal:3,per:"week"},
  {name:"Meditar",emoji:"🧘",color:"#9486c4",kind:"time",goal:15,per:"day",step:5},
  {name:"Levantarme temprano",emoji:"☀️",color:"#d4a23a",kind:"check",goal:1,per:"day"},
  {name:"Estudiar",emoji:"🎓",color:"#2e4472",kind:"time",goal:180,per:"day",step:15},
  {name:"Diario",emoji:"📝",color:"#d68a9c",kind:"check",goal:3,per:"week"},
  {name:"Sin refresco",emoji:"🥤",color:"#5a5f6b",kind:"quit"}
];

// ================= datos =================
let R={habits:[],logs:[],set:null,gone:{}};
let LM=new Map(),FIRST={},loaded=false;
const H=()=>R.habits.filter(h=>!h.arch).sort((a,b)=>(a.o||0)-(b.o||0)||(a.c<b.c?-1:1));
const hab=id=>R.habits.find(h=>h.id===id);
function bump(){LM=new Map();FIRST={};for(const l of R.logs){LM.set(l.id,l.v);if(l.v>0&&(!FIRST[l.h]||l.d<FIRST[l.h]))FIRST[l.h]=l.d}}
const V=(h,d)=>LM.get(h.id+"|"+d)||0;
function save(){bump();Vault.store(R);Sync.soon();render()}
function put(c,o){o._u=Date.now();const a=R[c],i=a.findIndex(x=>x.id===o.id);if(i<0)a.push(o);else a[i]=o;save()}
function del(c,id){R[c]=R[c].filter(x=>x.id!==id);R.gone[c+":"+id]=Date.now();save()}
function setV(h,d,v){v=Math.max(0,Math.round(v*100)/100);put("logs",{id:h.id+"|"+d,h:h.id,d,v})}
const start=h=>{const f=FIRST[h.id];return f&&f<h.c?f:h.c};

// ================= metas y rachas =================
const isQ=h=>h.kind==="quit";
function wSum(h,ws){let s=0;for(let i=0;i<7;i++){const v=V(h,addD(ws,i));s+=h.kind==="check"?(v>0?1:0):v}return s}
function dayMet(h,d){if(isQ(h))return d>=h.c&&d<=today()&&!V(h,d);return V(h,d)>=(h.goal||1)}
const weekMet=(h,ws)=>wSum(h,ws)>=(h.goal||1);
function streak(h){const t=today();let n=0;
  if(h.per==="week"){let w=wk(t);if(!weekMet(h,w))w=addD(w,-7);while(n<1000&&weekMet(h,w)){n++;w=addD(w,-7)}return n}
  let d=t;if(!dayMet(h,d))d=addD(d,-1);while(n<5000&&dayMet(h,d)){n++;d=addD(d,-1)}return n}
function best(h){let b=0,n=0;const t=today();
  if(h.per==="week"){for(let w=wk(start(h));w<=t;w=addD(w,7)){n=weekMet(h,w)?n+1:0;b=Math.max(b,n)}return b}
  for(let d=start(h);d<=t;d=addD(d,1)){n=dayMet(h,d)?n+1:0;b=Math.max(b,n)}return b}
function pct(h,y){const t=today(),a0=`${y}-01-01`,b0=`${y}-12-31`;let a=start(h)>a0?start(h):a0,b=t<b0?t:b0;if(a>b)return null;let met=0,tot=0;
  if(h.per==="week"&&!isQ(h)){for(let w=wk(a);w<=b;w=addD(w,7)){const m=weekMet(h,w);if(w===wk(t)&&!m)continue;tot++;if(m)met++}}
  else for(let d=a;d<=b;d=addD(d,1)){const m=dayMet(h,d);if(d===t&&!m)continue;tot++;if(m)met++}
  return tot?Math.round(met*100/tot):0}
function fmtMin(m){m=Math.round(m);if(m<60)return m+" min";const h=Math.floor(m/60),r=m%60;return h+" h"+(r?" "+r+" min":"")}
function fmtV(h,v){return h.kind==="time"?fmtMin(v):nf.format(v)}
function unitOf(h,n){if(h.kind==="time")return"";if(h.kind==="check")return n===1?" vez":" veces";return h.unit?" "+h.unit:""}
function goalTxt(h){if(isQ(h))return"Dejar de hacerlo";const g=h.goal||1,p=h.per==="week"?" a la semana":" al día";
  if(h.kind==="check")return h.per==="week"?`${g} ${g===1?"vez":"veces"} a la semana`:"Todos los días";
  return(h.kind==="time"?fmtMin(g):nf.format(g)+unitOf(h,g))+p}
function prog(h,d){if(h.per==="week"){const s=wSum(h,wk(d));return{v:s,g:h.goal||1}}return{v:V(h,d),g:h.goal||1}}
function since(h){const ms=Date.now()-(h.since||pd(h.c).getTime());const dd=Math.floor(ms/864e5),hh=Math.floor(ms%864e5/36e5);return{dd,hh,txt:`${dd} ${dd===1?"día":"días"}, ${hh} ${hh===1?"hora":"horas"}`}}

// ================= vista =================
let tab="hoy",D=today(),Y=new Date().getFullYear(),sheet=null;
const DN=["lun","mar","mié","jue","vie","sáb","dom"];
function dayLbl(d){const t=today();if(d===t)return"Hoy";if(d===addD(t,-1))return"Ayer";return pd(d).toLocaleDateString("es-MX",{weekday:"short",day:"numeric",month:"short"})}
function render(){if(!loaded)return;const m=$("app");
  m.innerHTML=tab==="vistazo"?vVistazo():tab==="anio"?vAnio():tab==="timer"?vTimer():tab==="ajustes"?vAjustes():vHoy();
  for(const a of document.querySelectorAll("nav.tabs a"))a.toggleAttribute("aria-current",a.dataset.t===tab),a.dataset.t===tab?a.setAttribute("aria-current","page"):0;
  renderSheet();tick()}
const cv=h=>`style="--c:${esc(h.color||"#2e4472")}"`;
function fire(h){const s=streak(h);return`<span class="fire${s>0?" hot":""}" title="Racha">${s} <em>🔥</em></span>`}
function head(title,sub,btn=true){return`<div class="head"><div class="sp"><h1>${title}</h1>${sub?`<p class="sub">${sub}</p>`:""}</div>${btn?`<button class="pri ic" data-act="new" aria-label="Nuevo hábito">+</button>`:""}${Sync.on()?`<span class="cl" title="Nube"><span class="dot" id="ghdot" data-s="${Sync.state()}"></span></span>`:""}</div>`}

function vHoy(){const t=today(),ws=wk(D);let s=head("Mis hábitos",pd(D).toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"long"}));
  s+=`<div class="week"><button class="nav" data-act="wk" data-n="-7" aria-label="Semana anterior">‹</button><div class="days">`;
  for(let i=0;i<7;i++){const d=addD(ws,i),hs=H(),all=hs.length&&hs.filter(h=>!isQ(h)&&h.per!=="week").every(h=>dayMet(h,d))&&hs.some(h=>!isQ(h)&&h.per!=="week");
    s+=`<button class="day${d===t?" tdy":""}" data-act="day" data-d="${d}" aria-pressed="${d===D}" ${d>t?"disabled":""}><small>${DN[i]}</small><b>${pd(d).getDate()}</b><i class="${all?"on":""}"></i></button>`}
  s+=`</div><button class="nav" data-act="wk" data-n="7" aria-label="Semana siguiente" ${addD(ws,7)>t?"disabled":""}>›</button></div>`;
  const hs=H();if(!hs.length)return s+empty();
  const g={day:hs.filter(h=>!isQ(h)&&h.per!=="week"),week:hs.filter(h=>!isQ(h)&&h.per==="week"),quit:hs.filter(isQ)};
  if(g.day.length)s+=`<div class="sec">Metas diarias</div>`+g.day.map(card).join("");
  if(g.week.length)s+=`<div class="sec">Metas semanales</div>`+g.week.map(card).join("");
  if(g.quit.length)s+=`<div class="sec">Dejando atrás</div>`+g.quit.map(card).join("");
  return s}
function empty(){return`<div class="card empty"><h2>Empieza con un hábito</h2><p>Elige uno de estos o crea el tuyo con el botón +.</p><div class="tpl">${TPL.map((t,i)=>`<button data-act="tpl" data-i="${i}">${t.emoji} ${esc(t.name)}</button>`).join("")}</div></div>`}
function card(h){const name=`${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}`;
  if(isQ(h)){const q=since(h);return`<div class="hb" ${cv(h)} data-act="open" data-id="${h.id}"><div class="tx"><span class="tag"><span class="chip">${name}</span>${fire(h)}</span><span class="pv">Llevas <b>${q.txt}</b> sin hacerlo</span></div><button class="act full" data-act="open" data-id="${h.id}" aria-label="Ver">${IC.shield}</button></div>`}
  const p=prog(h,D),done=p.v>=p.g,lbl=h.per==="week"?(wk(D)===wk(today())?"Esta semana":"Esa semana"):dayLbl(D);
  const txt=h.kind==="check"&&h.per!=="week"?(done?"hecho":"pendiente"):`<b>${fmtV(h,p.v)}</b> / ${h.kind==="time"?fmtMin(p.g):nf.format(p.g)+unitOf(h,p.g)}`;
  const btn=h.kind==="check"?(h.per==="week"?(V(h,D)?IC.check:IC.plus):IC.check):h.kind==="time"?IC.play:IC.plus;
  const full=h.kind==="check"?V(h,D)>0:done;
  return`<div class="hb${done?" done":""}" ${cv(h)} data-act="open" data-id="${h.id}"><div class="tx"><span class="tag"><span class="chip">${name}</span>${fire(h)}</span><span class="pv">${lbl}, ${txt}</span><div class="bar"><i style="width:${Math.min(100,p.v*100/p.g)}%"></i></div></div><button class="act${full?" full":""}" data-act="hit" data-id="${h.id}" aria-label="Registrar">${btn}</button></div>`}
function hit(h,d=D){
  if(h.kind==="check"){setV(h,d,V(h,d)?0:1);if(V(h,d))cheer(h,d);return}
  if(h.kind==="time"){T.h=h.id;go("timer");return}
  if(isQ(h)){openSheet({t:"hab",id:h.id});return}
  const was=prog(h,d);setV(h,d,V(h,d)+(h.step||1));const now=prog(h,d);if(was.v<was.g&&now.v>=now.g)cheer(h,d)}
function cheer(h,d){const p=prog(h,d);if(p.v>=p.g){const s=streak(h);toast(s>1?`¡Meta cumplida! Racha de ${s} ${h.per==="week"?"semanas":"días"} 🔥`:"¡Meta cumplida! 🎉");navigator.vibrate&&navigator.vibrate(20)}}

function vVistazo(){let s=head("Vistazo","Todo de un golpe, para hoy.");const hs=H();if(!hs.length)return s+empty();const d=today();
  s+=`<div class="wg">`+hs.map(h=>{let v,segs,btn;
    if(isQ(h)){v=since(h).txt;segs=`<div class="segs"><i class="on"></i></div>`;btn=IC.edit}
    else{const p=prog(h,d),n=p.g<=12?p.g:10,on=Math.min(n,Math.floor(p.v/p.g*n+1e-9));v=`${fmtV(h,p.v)} / ${h.kind==="time"?fmtMin(p.g):nf.format(p.g)}`;
      segs=`<div class="segs">${Array.from({length:n},(_,i)=>`<i class="${i<on?"on":""}"></i>`).join("")}</div>`;btn=h.kind==="check"?IC.check:h.kind==="time"?IC.play:IC.plus}
    return`<div class="wr" ${cv(h)}><div class="wn" data-act="open" data-id="${h.id}">${h.emoji?esc(h.emoji):""}<span>${esc(h.name)}</span></div><div class="wv" data-act="open" data-id="${h.id}">${v}${segs}</div><button class="wb" data-act="${isQ(h)?"open":"hitT"}" data-id="${h.id}" aria-label="Registrar">${btn}</button></div>`}).join("")+`</div>`;
  s+=`<p class="sub" style="text-align:center;margin-top:14px">Consejo: instala la app en tu pantalla de inicio y abre esta vista para registrar todo en segundos.</p>`;
  return s}

function vAnio(){let s=head("Mi año","Cada cuadrito es un día. Más color, más cerca de tu meta.",false);
  s+=`<div class="yr"><button data-act="yr" data-n="-1" aria-label="Año anterior">‹</button><b>${Y}</b><button data-act="yr" data-n="1" aria-label="Año siguiente" ${Y>=new Date().getFullYear()?"disabled":""}>›</button></div>`;
  const hs=H();if(!hs.length)return s+empty();
  return s+hs.map(h=>{const p=pct(h,Y);return`<div class="card" ${cv(h)} data-act="open" data-id="${h.id}" style="--c:${esc(h.color)};cursor:pointer"><div class="yh"><h3>${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)} <span>· ${esc(goalTxt(h))}</span></h3><span class="pc">${p==null?"–":p+"%"}</span></div>${yGrid(h,Y)}</div>`}).join("")}
function lvl(h,d){if(isQ(h))return dayMet(h,d)?4:0;const v=V(h,d);if(!v)return 0;
  if(h.per==="week")return weekMet(h,wk(d))?4:2;const f=v/(h.goal||1);return f>=1?4:f>=.67?3:f>=.34?2:1}
function yGrid(h,y){const a=`${y}-01-01`,b=`${y}-12-31`,t=today(),s0=start(h);let s=`<div class="grid">`;const lead=(pd(a).getDay()+6)%7;
  for(let i=0;i<lead;i++)s+=`<i class="e0"></i>`;
  for(let d=a;d<=b;d=addD(d,1)){const fut=d>t||d<s0;s+=`<i class="${fut?"f":"l"+lvl(h,d)}${d===t?" t":""}"></i>`}
  s+=`</div><div class="mons">${Array.from({length:12},(_,i)=>`<span>${new Date(y,i,1).toLocaleDateString("es-MX",{month:"short"}).replace(".","")}</span>`).join("")}</div>`;return s}

// ================= temporizador =================
const TK="mh.timer";
let T=(()=>{try{return JSON.parse(localStorage.getItem(TK))||null}catch(e){return null}})()||{mode:"cd",h:"",dur:25,st:null,acc:0,ev:[],hist:[]};
const tSave=()=>localStorage.setItem(TK,JSON.stringify(T));
const el=()=>T.acc+(T.st?Date.now()-T.st:0);
const timeH=()=>H().filter(h=>h.kind==="time"||h.kind==="check");
function tStart(){if(!T.day)T.day=today();T.ev.push([T.acc?"Reanudar":"Inicio",Date.now()]);T.st=Date.now();tSave();render()}
function tPause(){if(!T.st)return;T.acc+=Date.now()-T.st;T.st=null;T.ev.push(["Pausa",Date.now()]);tSave();render()}
function tFinish(keep,auto){let ms=el();if(T.mode==="cd")ms=Math.min(ms,T.dur*6e4);const h=hab(T.h);let msg="";
  if(keep&&ms>=3e4){const m=Math.max(1,Math.round(ms/6e4));T.hist.unshift({h:T.h,m,end:Date.now()});T.hist=T.hist.slice(0,6);
    if(h&&!h.arch){const d=T.day||today();if(h.kind==="time")setV(h,d,V(h,d)+m);else setV(h,d,1);msg=`Guardé ${fmtMin(m)} en ${h.name}.`;cheer(h,d)}else msg=`Sesión de ${fmtMin(m)} terminada.`}
  T.st=null;T.acc=0;T.ev=[];T.day=null;tSave();render();if(auto){beep();navigator.vibrate&&navigator.vibrate([200,100,200]);msg="¡Tiempo! "+msg}if(msg)toast(msg)}
function beep(){try{const c=new(window.AudioContext||window.webkitAudioContext)();[0,.35,.7].forEach(t=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=880;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.001,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.3,c.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t+.3);o.start(c.currentTime+t);o.stop(c.currentTime+t+.32)})}catch(e){}}
const clock=ms=>{const s=Math.max(0,Math.round(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+":"+pad(m):m)+":"+pad(x)};
function tick(){const run=!!T.st;if(T.mode==="cd"&&run&&el()>=T.dur*6e4){tFinish(true,true);return}
  const e=$("tm");if(!e)return;const ms=el(),cd=T.mode==="cd";e.textContent=clock(cd?T.dur*6e4-ms:ms);
  const r=$("rg");if(r){const f=cd?Math.min(1,ms/(T.dur*6e4)):(ms%36e5)/36e5;r.style.strokeDashoffset=String(722.6*(1-f))}}
setInterval(()=>{if(T.st)tick()},250);
function vTimer(){const hs=timeH(),h=hab(T.h),c=h?h.color:"#8c3446",run=!!T.st,act=run||T.acc>0,cd=T.mode==="cd";
  if(T.h&&!hs.some(x=>x.id===T.h)&&!act)T.h="";
  let s=head("Temporizador","Enfócate. Al terminar se suma a tu hábito.",false);
  s+=`<div class="card" style="--c:${esc(c)}"><div class="seg"><button data-act="tmode" data-m="sw" aria-pressed="${!cd}" ${act?"disabled":""}>Cronómetro</button><button data-act="tmode" data-m="cd" aria-pressed="${cd}" ${act?"disabled":""}>Cuenta regresiva</button></div>
  <label style="margin-top:12px">Hábito<select id="th" ${act?"disabled":""}><option value="">Sin hábito</option>${hs.map(x=>`<option value="${x.id}" ${x.id===T.h?"selected":""}>${x.emoji?esc(x.emoji)+" ":""}${esc(x.name)}</option>`).join("")}</select></label>
  ${cd&&!act?`<div class="mins">${[5,10,15,25,30,45,60,90].map(m=>`<button data-act="tdur" data-m="${m}" aria-pressed="${T.dur===m}">${m} min</button>`).join("")}<button data-act="tdurx">Otro…</button></div>`:""}
  <div class="ring"><svg viewBox="0 0 250 250"><circle cx="125" cy="125" r="115" fill="none" stroke="var(--empty)" stroke-width="9"/><circle id="rg" cx="125" cy="125" r="115" fill="none" stroke="${esc(c)}" stroke-width="9" stroke-linecap="round" stroke-dasharray="722.6" stroke-dashoffset="722.6"/></svg>
  <div class="in"><div class="tm" id="tm">0:00</div><div class="lb">${cd?"⏱ "+fmtMin(T.dur):run?"en marcha":act?"en pausa":"listo"}</div></div></div>
  <div class="ctl">${!act?`<button class="pri" style="grid-column:1/-1" data-act="tgo">Iniciar</button>`:`<button class="wine" data-act="tstop">Terminar</button>${run?`<button class="pri" data-act="tpause">Pausar</button>`:`<button class="pri" data-act="tgo">Reanudar</button>`}<button class="lnk" style="grid-column:1/-1" data-act="tdiscard">Descartar sin guardar</button>`}</div>
  ${T.ev.length?`<div class="log">${T.ev.map(([k,ts])=>`<div><span>${new Date(ts).toLocaleString("es-MX",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}</span><b>${k}</b></div>`).join("")}</div>`:""}</div>`;
  if(T.hist.length)s+=`<div class="sec">Últimas sesiones</div><div class="card log" style="margin:0">${T.hist.map(x=>{const hh=hab(x.h);return`<div><span>${hh?esc((hh.emoji?hh.emoji+" ":"")+hh.name):"Sin hábito"} · ${new Date(x.end).toLocaleString("es-MX",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}</span><b>${fmtMin(x.m)}</b></div>`}).join("")}</div>`;
  if(!hs.length)s+=`<p class="sub" style="text-align:center">Crea un hábito de tipo «Tiempo» (leer, estudiar…) para que el tiempo se sume solo.</p>`;
  return s}

// ================= ajustes =================
function vAjustes(){let s=head("Ajustes","",false);
  s+=Sync.card();
  s+=`<div class="card"><h2>Contraseña</h2><p class="sub">Protege la entrada y cifra tus datos antes de subirlos.</p><form id="fpw" class="form" style="margin-top:12px"><label>Contraseña actual<input name="a" type="password" required autocomplete="current-password"></label><div class="r2"><label>Nueva<input name="p" type="password" required autocomplete="new-password"></label><label>Repítela<input name="p2" type="password" required autocomplete="new-password"></label></div><p class="err"></p><button type="submit">Cambiar contraseña</button></form></div>`;
  const ar=R.habits.filter(h=>h.arch);
  if(ar.length)s+=`<div class="card"><h2>Hábitos archivados</h2><p class="sub">Siguen guardados con todo su historial.</p>${ar.map(h=>`<div class="row" style="margin-top:10px"><span class="sp">${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}</span><button class="sm" data-act="unarch" data-id="${h.id}">Recuperar</button></div>`).join("")}</div>`;
  s+=`<div class="card"><h2>Respaldo</h2><p class="sub">Descarga una copia de tus hábitos (sin cifrar) por si acaso.</p><div class="row" style="margin-top:12px"><button data-act="export">Descargar respaldo</button><button data-act="lock">Bloquear ahora</button></div></div>`;
  s+=`<p class="sub" style="text-align:center">Mis hábitos · tus datos viven en tu dispositivo y en tu GitHub privado.</p>`;return s}
async function changePw(f){const a=val(f,"a"),p=val(f,"p"),p2=val(f,"p2");if(!Vault.check(a))return ferr(f,"Tu contraseña actual no es esa.");if(p.length<6)return ferr(f,"Usa al menos 6 caracteres.");if(p!==p2)return ferr(f,"Las nuevas no coinciden.");
  await Vault.setPw(p,R);f.reset();ferr(f,"");toast(Sync.on()?"Contraseña cambiada. En tus otros dispositivos te la pedirá en Ajustes.":"Contraseña cambiada.");Sync.now()}
function exportar(){const b=new Blob([JSON.stringify({app:"mis-habitos",fecha:new Date().toISOString(),habits:R.habits,logs:R.logs},null,1)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="mis-habitos-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}

// ================= hojas (detalle y formulario) =================
function openSheet(o){sheet=o;renderSheet()}
function closeSheet(){sheet=null;renderSheet()}
function renderSheet(){let e=$("sheet");if(!sheet){if(e)e.remove();return}
  const keep=e&&e.dataset.k===JSON.stringify(sheet);if(!e){e=document.createElement("div");e.id="sheet";document.body.appendChild(e)}
  const sc=keep?e.querySelector(".sh").scrollTop:0;e.dataset.k=JSON.stringify(sheet);
  if(sheet.t==="form"&&keep)return; // no borrar lo que estás escribiendo
  e.innerHTML=`<div class="sh" role="dialog" aria-modal="true">${sheet.t==="form"?sForm():sHab()}</div>`;e.querySelector(".sh").scrollTop=sc}
function sHab(){const h=hab(sheet.id);if(!h){sheet=null;return""}const d=D,y=new Date().getFullYear();
  let s=`<div class="head"><div class="sp"><h2 style="font-size:22px">${h.emoji?esc(h.emoji)+" ":""}${esc(h.name)}</h2><p class="sub">${esc(goalTxt(h))}</p></div><button class="x" data-act="close" aria-label="Cerrar">✕</button></div>`;
  const p=pct(h,y);s+=`<div class="stats" ${cv(h)}><div><b style="color:var(--c)">${streak(h)}</b><small>Racha actual</small></div><div><b>${best(h)}</b><small>Mejor racha</small></div><div><b>${p==null?"–":p+"%"}</b><small>En ${y}</small></div></div>`;
  if(isQ(h)){const q=since(h);s+=`<div class="card" style="text-align:center"><p class="sub" style="margin:0">Llevas</p><b style="font-size:30px">${q.txt}</b><p class="sub">sin hacerlo. ¡Sigue así!</p><button class="wine" style="margin-top:12px" data-act="relapse" data-id="${h.id}">Recaí, reiniciar contador</button></div>`}
  else{const v=V(h,d);s+=`<div class="card" ${cv(h)}><h3 style="margin-bottom:10px">${dayLbl(d)}</h3>`;
    if(h.kind==="check")s+=`<button class="${v?"pri":""}" style="width:100%;min-height:52px" data-act="hitS" data-id="${h.id}">${v?"✓ Hecho (tocar para quitar)":"Marcar como hecho"}</button>`;
    else s+=`<div class="stp"><button data-act="stp" data-id="${h.id}" data-n="-1" aria-label="Menos">−</button><input id="sv" inputmode="decimal" value="${v}" aria-label="Valor"><button data-act="stp" data-id="${h.id}" data-n="1" aria-label="Más">+</button></div><p class="sub" style="text-align:center">${h.kind==="time"?"minutos":esc(h.unit||"")} · meta ${h.kind==="time"?fmtMin(h.goal):nf.format(h.goal)+unitOf(h,h.goal)}${h.per==="week"?" a la semana":" al día"}</p>${h.kind==="time"?`<button style="width:100%;margin-top:8px" data-act="totimer" data-id="${h.id}">Abrir temporizador</button>`:""}`;
    s+=`</div>`}
  s+=`<div class="card" ${cv(h)}><h3 style="margin-bottom:10px">${y}</h3>${yGrid(h,y)}</div>`;
  s+=`<div class="row"><button class="sp" data-act="edit" data-id="${h.id}">Editar</button><button class="sp" data-act="arch" data-id="${h.id}">Archivar</button><button class="sp" style="color:var(--bad)" data-act="delh" data-id="${h.id}">Borrar</button></div>`;
  return s}
function sForm(){const h=sheet.id?hab(sheet.id):{...(sheet.tpl||{}),kind:(sheet.tpl&&sheet.tpl.kind)||"check",color:(sheet.tpl&&sheet.tpl.color)||COLORS[0][1],per:(sheet.tpl&&sheet.tpl.per)||"day",goal:(sheet.tpl&&sheet.tpl.goal)||1};
  F={kind:h.kind,color:h.color,per:h.per||"day"};
  return`<div class="head"><h2 class="sp" style="font-size:22px">${sheet.id?"Editar hábito":"Nuevo hábito"}</h2><button class="x" data-act="close" aria-label="Cerrar">✕</button></div>
  ${sheet.id?"":`<div class="tpl" style="justify-content:flex-start;margin-bottom:16px">${TPL.map((t,i)=>`<button class="sm" data-act="tplf" data-i="${i}">${t.emoji} ${esc(t.name)}</button>`).join("")}</div>`}
  <form id="fh" class="form"><div style="display:grid;grid-template-columns:72px 1fr;gap:10px"><label>Emoji<input name="emoji" value="${esc(h.emoji||"")}" maxlength="4" style="text-align:center;font-size:22px"></label><label>Nombre<input name="name" required value="${esc(h.name||"")}" placeholder="Ej. Tomar agua"></label></div>
  <label>Color<div class="sw" id="fsw">${COLORS.map(([n,c])=>`<button type="button" style="--c:${c}" data-act="fcol" data-c="${c}" aria-label="${n}" aria-pressed="${c===h.color}"></button>`).join("")}</div></label>
  <label>Tipo<div class="kinds" id="fk">${Object.entries(KINDS).map(([k,[a,b]])=>`<button type="button" data-act="fkind" data-k="${k}" aria-pressed="${k===h.kind}">${a}<small>${b}</small></button>`).join("")}</div></label>
  <div id="fgoal">${goalFields(h)}</div>
  <p class="err"></p><button class="pri" type="submit" style="min-height:52px">${sheet.id?"Guardar cambios":"Crear hábito"}</button></form>`}
let F={};
function goalFields(h){const k=F.kind;if(k==="quit")return`<label>¿Desde cuándo no lo haces?<input name="since" type="date" max="${today()}" value="${h.since?ymd(new Date(h.since)):today()}"></label>`;
  const per=`<label>¿Cada cuándo?<div class="seg"><button type="button" data-act="fper" data-p="day" aria-pressed="${F.per!=="week"}">Al día</button><button type="button" data-act="fper" data-p="week" aria-pressed="${F.per==="week"}">A la semana</button></div></label>`;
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
  else{h.per=F.per;const g=parseFloat(val(f,"goal"));h.goal=F.kind==="check"&&F.per!=="week"?1:(g>0?g:1);if(F.kind==="check"&&F.per==="week")h.goal=Math.min(7,Math.round(h.goal));
    h.unit=F.kind==="count"?val(f,"unit"):"";const st=parseFloat(val(f,"step"));h.step=F.kind==="check"?1:(st>0?st:F.kind==="time"?5:1)}
  put("habits",h);sheet=old?{t:"hab",id:h.id}:null;renderSheet();toast(old?"Cambios guardados.":"Hábito creado. ¡A darle!")}
let armed={};const sure=(k,m)=>{if(armed[k]&&Date.now()-armed[k]<4000)return true;armed[k]=Date.now();toast(m);return false};

// ================= eventos =================
function go(t){tab=t;if(location.hash!=="#"+t)history.replaceState(null,"","#"+t);sheet=null;scrollTo(0,0);render()}
addEventListener("hashchange",()=>{const t=location.hash.slice(1);if(["hoy","vistazo","anio","timer","ajustes"].includes(t)&&t!==tab){tab=t;sheet=null;render()}});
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
    case"totimer":T.h=id;go("timer");break;
    case"relapse":if(h&&sure("rl"+id,"Toca otra vez para reiniciar el contador.")){setV(h,today(),V(h,today())+1);put("habits",{...h,since:Date.now()});toast("Contador reiniciado. Mañana es otro día 💪")}break;
    case"edit":openSheet({t:"form",id});break;
    case"arch":if(h){put("habits",{...h,arch:true});closeSheet();toast("Archivado. Lo recuperas en Ajustes.")}break;
    case"unarch":if(h)put("habits",{...h,arch:false});break;
    case"delh":if(h&&sure("d"+id,"Toca otra vez para borrar el hábito y todo su historial.")){for(const l of R.logs.filter(l=>l.h===id))R.gone["logs:"+l.id]=Date.now();R.logs=R.logs.filter(l=>l.h!==id);closeSheet();del("habits",id);toast("Hábito borrado.")}break;
    case"fcol":F.color=a.dataset.c;refreshGoal();break;
    case"fkind":F.kind=a.dataset.k;refreshGoal();break;
    case"fper":F.per=a.dataset.p;refreshGoal();break;
    case"yr":Y+=+a.dataset.n;render();break;
    case"tmode":T.mode=a.dataset.m;tSave();render();break;
    case"tdur":T.dur=+a.dataset.m;tSave();render();break;
    case"tdurx":{const m=parseInt(prompt("¿Cuántos minutos?",T.dur),10);if(m>0&&m<=600){T.dur=m;tSave();render()}break}
    case"tgo":tStart();break;
    case"tpause":tPause();break;
    case"tstop":tFinish(true);break;
    case"tdiscard":if(sure("td","Toca otra vez para descartar esta sesión.")){T.st=null;T.acc=0;T.ev=[];T.day=null;tSave();render()}break;
    case"export":exportar();break;
    case"lock":location.reload();break;
    case"ghNow":Sync.now(true);break;
    case"ghEdit":Sync.edit=true;render();break;
    case"ghCancel":Sync.edit=false;render();break;
    case"ghOff":Sync.off();break;
  }});
document.addEventListener("change",e=>{const t=e.target;
  if(t.id==="th"){T.h=t.value;tSave();render()}
  if(t.id==="sv"&&sheet&&sheet.t==="hab"){const h=hab(sheet.id),v=parseFloat(t.value.replace(",","."));if(h&&v>=0){setV(h,D,v);cheer(h,D)}}});
document.addEventListener("submit",e=>{e.preventDefault();const f=e.target;
  if(f.id==="fh")submitHabit(f);else if(f.id==="fpw")changePw(f);else if(f.id==="fgh")Sync.connect(f);else if(f.id==="fghpw")Sync.adopt(f)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&sheet)closeSheet()});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&loaded){if(D!==today()&&tab==="hoy"&&!sheet){/* nuevo día */}tick();render()}});

// ================= contraseña y cifrado =================
const Vault=(()=>{
  const EK="mishabitos.enc",IT=250000,te=new TextEncoder(),td=new TextDecoder();
  let pw=null,prev=null,key=null,salt=null,q=Promise.resolve();const cache={};
  const b64=u=>{let b="";for(let i=0;i<u.length;i+=32768)b+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(b)};
  const ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  async function derive(p,s){const k=await crypto.subtle.importKey("raw",te.encode(p),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt:s,iterations:IT,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
  async function keyFor(p,sb){const c=p+"|"+sb;return cache[c]||(cache[c]=await derive(p,ub(sb)))}
  async function seal(k,s,str){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},k,te.encode(str)));return{alg:"AES-GCM-256/PBKDF2-SHA256",it:IT,salt:b64(s),iv:b64(iv),ct:b64(ct)}}
  async function unseal(k,box){return JSON.parse(td.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:ub(box.iv)},k,ub(box.ct))))}
  const has=()=>!!localStorage.getItem(EK);
  const ready=()=>!!key;
  async function unlock(p){const box=JSON.parse(localStorage.getItem(EK));const k=await keyFor(p,box.salt);const o=await unseal(k,box);pw=p;key=k;salt=ub(box.salt);return o}
  async function setPw(p,obj){if(pw&&pw!==p)prev=pw;salt=crypto.getRandomValues(new Uint8Array(16));key=await derive(p,salt);cache[p+"|"+b64(salt)]=key;pw=p;await store(obj)}
  function store(obj){if(!key)return q;const str=JSON.stringify(obj),k=key,s=salt;q=q.then(async()=>{localStorage.setItem(EK,JSON.stringify(await seal(k,s,str)))}).catch(()=>{});return q}
  const sealCloud=obj=>seal(key,salt,JSON.stringify(obj));
  async function openCloud(box,p){for(const x of p?[p]:[pw,prev]){if(!x)continue;try{return await unseal(await keyFor(x,box.salt),box)}catch(e){}}throw{code:"pw"}}
  const check=p=>p===pw;
  function wipe(){for(const k of[EK,"mh.gh",TK])localStorage.removeItem(k)}
  return{has,ready,unlock,setPw,store,sealCloud,openCloud,check,wipe};
})();
const Lock=(()=>{
  let hiddenAt=0;
  document.addEventListener("visibilitychange",()=>{if(!Vault.ready())return;if(document.visibilityState==="hidden")hiddenAt=Date.now();else if(hiddenAt&&Date.now()-hiddenAt>5*60e3)location.reload()});
  const shell=inner=>{let el=$("lock");if(!el){el=document.createElement("div");el.id="lock";document.body.appendChild(el)}el.innerHTML=`<div class="lk"><img src="icons/icon-512.png" alt=""><h1>Mis hábitos</h1>${inner}</div>`;const i=el.querySelector("input");if(i)setTimeout(()=>i.focus(),50);return el};
  const pwIn=(n,ph,ac)=>`<input name="${n}" type="password" required autocomplete="${ac}" placeholder="${ph}" style="min-height:50px">`;
  function open(){return new Promise(res=>{
    const enter=()=>{const el=shell(`<p class="sub" style="margin:0">Escribe tu contraseña para entrar.</p><form id="lkf">${pwIn("p","Contraseña","current-password")}<p class="err"></p><button class="pri" type="submit">Entrar</button></form><button class="lnk" type="button" id="lkfor">Olvidé mi contraseña</button>`);
      el.querySelector("#lkf").onsubmit=async e=>{e.preventDefault();e.stopPropagation();const f=e.target,b=f.querySelector("button");b.disabled=true;b.textContent="Abriendo…";try{const o=await Vault.unlock(f.elements.p.value);el.remove();res(o)}catch(x){b.disabled=false;b.textContent="Entrar";f.querySelector(".err").textContent="Contraseña incorrecta.";f.elements.p.select()}};
      el.querySelector("#lkfor").onclick=forgot};
    const forgot=()=>{const el=shell(`<p style="margin:0;text-align:left">Tus datos están cifrados con tu contraseña y <b>no hay forma de recuperarlos sin ella</b>, ni aquí ni en GitHub. Si de verdad la perdiste, puedes borrar este dispositivo y empezar de cero.</p><form id="lkw"><label>Escribe BORRAR para confirmar<input name="w" autocomplete="off" autocapitalize="characters"></label><p class="err"></p><button type="submit" style="color:var(--bad)">Borrar este dispositivo</button></form><button class="lnk" type="button" id="lkback">Mejor intento otra vez</button>`);
      el.querySelector("#lkback").onclick=enter;el.querySelector("#lkw").onsubmit=e=>{e.preventDefault();e.stopPropagation();if(e.target.elements.w.value.trim().toUpperCase()!=="BORRAR")return e.target.querySelector(".err").textContent="Escribe BORRAR.";Vault.wipe();location.reload()}};
    const create=()=>{const el=shell(`<p class="sub" style="margin:0">Crea una contraseña para entrar a tu app. También cifra tus datos antes de subirlos a GitHub.</p><form id="lkc">${pwIn("p","Contraseña nueva (mínimo 6)","new-password")}${pwIn("p2","Repítela","new-password")}<p class="sub" style="margin:0;color:var(--bad)">Si la olvidas, nadie puede recuperar tus datos. Anótala en un lugar seguro. Usa la misma en tu teléfono y tu computadora.</p><p class="err"></p><button class="pri" type="submit">Crear contraseña</button></form>`);
      el.querySelector("#lkc").onsubmit=async e=>{e.preventDefault();e.stopPropagation();const f=e.target,p=f.elements.p.value,er=f.querySelector(".err");if(p.length<6)return er.textContent="Usa al menos 6 caracteres.";if(p!==f.elements.p2.value)return er.textContent="No coinciden.";
        await Vault.setPw(p,{});el.remove();res({})}};
    Vault.has()?enter():create()})}
  return{open};
})();

// ================= nube: repositorio privado de GitHub =================
const Sync=(()=>{
  const K="mh.gh",FILE="datos.json",CK=["habits","logs"];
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
  async function pull(){const t=await raw();if(t==null)return null;const o=JSON.parse(t);return o&&o.box?await Vault.openCloud(o.box):o}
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
        const body={message:"Sincronización "+new Date().toISOString().slice(0,16).replace("T"," "),content:b64e(JSON.stringify({app:"mis-habitos",version:1,cifrado:true,actualizado:new Date().toISOString(),box:await Vault.sealCloud(out)}))};if(sha)body.sha=sha;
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
(async()=>{const o=await Lock.open();R={habits:[],logs:[],set:null,gone:{},...(o||{})};
  const t=location.hash.slice(1);if(["hoy","vistazo","anio","timer","ajustes"].includes(t))tab=t;
  loaded=true;bump();$("tabs").hidden=false;
  if(T.mode==="cd"&&T.st&&el()>=T.dur*6e4)tFinish(true,false);
  render();Sync.start()})();
