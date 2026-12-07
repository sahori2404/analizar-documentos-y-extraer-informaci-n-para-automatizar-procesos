"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
let toastT;
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("show"),3200)}

/* ---------- ESCENA 3D ---------- */
let pulse = () => {};
(function scene3d(){
  if(!window.THREE) return;
  const cv=$("#scene"); let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(50,1,.1,100);
  cam.position.z=14;
  const world=new THREE.Group(); scene.add(world);

  function sheet(title,color){
    const c=document.createElement("canvas");c.width=256;c.height=340;
    const x=c.getContext("2d");
    x.fillStyle="#f5f7ff";x.fillRect(0,0,256,340);
    x.fillStyle=color;x.fillRect(0,0,256,54);
    x.fillStyle="#08102c";x.font="bold 22px sans-serif";x.textAlign="center";x.fillText(title,128,35);
    for(let i=0;i<11;i++){x.fillStyle=i%4===1?color:"#b9c0dd";x.fillRect(22,80+i*22,90+((i*53)%120),8)}
    return new THREE.CanvasTexture(c);
  }
  const names=[["SOLICITUD","#38f2d0"],["CONSTANCIA","#a58cff"],["ACEPTACIÓN","#ff7fb5"],["INFORME","#fbbf24"],["TÉRMINO","#4ade80"],["CURP","#60a5fa"]];
  const docs=names.map((n,i)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2.65),new THREE.MeshBasicMaterial({map:sheet(...n),side:THREE.DoubleSide,transparent:true,opacity:.95}));
    m.userData.a=i/names.length*Math.PI*2; world.add(m); return m;
  });
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.4,1),new THREE.MeshBasicMaterial({color:0x8b6cff,wireframe:true}));
  const heart=new THREE.Mesh(new THREE.OctahedronGeometry(.7),new THREE.MeshBasicMaterial({color:0x38f2d0,transparent:true,opacity:.85}));
  world.add(core,heart);
  const rings=[0x38f2d0,0xff5fa2].map((col,i)=>{const r=new THREE.Mesh(new THREE.TorusGeometry(2.1+i*.35,.025,8,90),new THREE.MeshBasicMaterial({color:col}));world.add(r);return r});

  const N=700,pos=new Float32Array(N*3);
  for(let i=0;i<N*3;i++)pos[i]=(Math.random()-.5)*30;
  const pg=new THREE.BufferGeometry();pg.setAttribute("position",new THREE.BufferAttribute(pos,3));
  const stars=new THREE.Points(pg,new THREE.PointsMaterial({color:0x9fb4ff,size:.05}));scene.add(stars);

  let baseX=0,baseY=0,rx=0,ry=0,drag=false,px=0,py=0,moved=0,boost=0;
  pulse=()=>{boost=1};
  cv.addEventListener("pointerdown",e=>{drag=true;moved=0;px=e.clientX;py=e.clientY});
  addEventListener("pointerup",()=>drag=false);
  addEventListener("pointercancel",()=>drag=false);
  addEventListener("pointermove",e=>{
    if(drag){const dx=e.clientX-px,dy=e.clientY-py;baseY+=dx*.008;baseX=Math.max(-.8,Math.min(.8,baseX+dy*.005));moved+=Math.abs(dx)+Math.abs(dy);px=e.clientX;py=e.clientY}
    rx=(e.clientY/innerHeight-.5)*.25;ry=(e.clientX/innerWidth-.5)*.4;
  });
  cv.addEventListener("click",()=>{if(moved<6)pulse()});

  function size(){
    const w=cv.clientWidth,h=cv.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
    const wide=w>860;world.position.set(wide?Math.min(4,cam.aspect*2.1):0,0,0);world.scale.setScalar(wide?Math.min(1,cam.aspect/1.75):Math.min(.8,cam.aspect*.7));
  }
  addEventListener("resize",size);size();
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let t=0;
  (function loop(){
    requestAnimationFrame(loop);
    if(scrollY>innerHeight*1.2)return;
    if(!still)t+=.004+boost*.05;
    boost*=.96;
    docs.forEach((d,i)=>{
      const a=d.userData.a+t,R=4.2+boost*1.2;
      d.position.set(Math.cos(a)*R,Math.sin(a*2+i)*.8,Math.sin(a)*R);
      d.rotation.y=Math.cos(a)*.55-world.rotation.y; // siempre legibles
    });
    core.rotation.x=t*2;core.rotation.y=t*3;core.scale.setScalar(1+boost*.5);
    heart.rotation.y=-t*5;
    rings[0].rotation.set(t*3,t,0);rings[1].rotation.set(1.2,t*2.5,t);
    stars.rotation.y=t*.15;
    world.rotation.y+=(baseY+ry-world.rotation.y)*.07;
    world.rotation.x+=(baseX+rx+.15-world.rotation.x)*.07;
    renderer.render(scene,cam);
  })();
})();

document.querySelectorAll(".tilt").forEach(c=>{
  c.addEventListener("pointermove",e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform=`rotateY(${x*18}deg) rotateX(${-y*18}deg)`});
  c.addEventListener("pointerleave",()=>c.style.transform="");
});

/* ---------- EXTRACCIÓN ---------- */
const TYPES={
  solicitud:"Solicitud de inscripción",
  creditos:"Constancia de créditos",
  aceptacion:"Carta de aceptación",
  trimestral:"Informe trimestral",
  global:"Informe global",
  termino:"Carta de término",
  otro:"Otro / sin identificar"
};
const FIELDS=[
  ["tipo","Tipo de documento"],["nombre","Nombre completo"],["matricula","Matrícula"],["curp","CURP"],["carrera","Carrera"],["creditos","% de créditos"],
  ["dependencia","Dependencia receptora"],["inicio","Fecha de inicio"],["fin","Fecha de término"],["horas","Horas totales"],["correo","Correo"],["telefono","Teléfono"]
];

function classify(t){
  const head=norm(t).slice(0,400);
  const rules=[["termino",/carta de (termino|terminacion|liberacion)/],["aceptacion",/carta de aceptacion/],["trimestral",/(informe|reporte) (trimestral|bimestral|parcial)/],["global",/(informe|reporte) (global|final)/],["creditos",/constancia de (creditos|estudios|avance)|historial academico/],["solicitud",/solicitud de (inscripcion|servicio)/]];
  // Gana el encabezado que aparece primero
  let best="otro",at=Infinity;
  for(const [k,re] of rules){const i=head.search(re);if(i>=0&&i<at){best=k;at=i}}
  return best;
}
const MONTHS=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
function toISO(s){
  if(!s)return "";
  const n=norm(s);let d,m,y,x;
  if(x=n.match(/(\d{1,2})\s*(?:de\s+)?([a-z]+)\s*(?:de[l]?\s+)?(\d{4})/)){d=+x[1];m=MONTHS.indexOf(x[2]==="setiembre"?"septiembre":x[2])+1;y=+x[3]}
  else if(x=n.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/)){d=+x[1];m=+x[2];y=+x[3]}
  else if(x=n.match(/(\d{4})-(\d{2})-(\d{2})/)){y=+x[1];m=+x[2];d=+x[3]}
  else return "";
  const dt=new Date(Date.UTC(y,m-1,d));
  return m>0&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?dt.toISOString().slice(0,10):"";
}
function extract(text){
  const hits=[];
  const grab=(res,keep=true)=>{for(const re of res){const m=text.match(re);if(m){const v=m[1].trim().replace(/[.;,]+$/,"");if(keep)hits.push(v);return v}}return ""};
  const line=labels=>new RegExp("(?:^|\\n)[ \\t]*(?:"+labels+")[ \\t]*[:\\-][ \\t]*([^\\n]+)","i");
  const DATE="(\\d{1,2}\\s*(?:de\\s+)?[a-záéíóú]+\\s*(?:del?\\s+)?\\d{4}|\\d{1,2}[\\/\\-.]\\d{1,2}[\\/\\-.]\\d{4}|\\d{4}-\\d{2}-\\d{2})";
  return {data:{
    tipo:classify(text),
    nombre:grab([line("nombre(?: completo)?(?: del? (?:alumno|alumna|estudiante|prestador))?|alumno|alumna|prestador"),/(?:que (?:el|la) (?:C\.|alumn[oa])\s+)([A-ZÁÉÍÓÚÑ][^,\n]{5,60}),/]),
    matricula:grab([/matr[ií]cula\s*[:\-#]?\s*([A-Z0-9\-]{5,18}\d)/i]).toUpperCase(),
    curp:grab([/\b([A-Z]{4}\d{6}[HMX][A-Z]{5}[A-Z0-9]\d)\b/i]).toUpperCase(),
    carrera:grab([line("carrera|licenciatura|programa educativo"),/\b((?:Licenciatura|Ingeniería) en [^,.\n]+)/i]),
    creditos:grab([/cr[eé]ditos[^\n%]{0,40}?(\d{1,3}(?:\.\d+)?)\s*%/i,/(\d{1,3}(?:\.\d+)?)\s*%\s*(?:de\s+)?(?:los\s+)?cr[eé]ditos/i]),
    dependencia:grab([line("dependencia(?: receptora)?|instituci[oó]n receptora|entidad receptora|unidad receptora")]),
    inicio:toISO(grab([new RegExp("(?:fecha de inicio|inicio|a partir del?)\\s*[:\\-]?\\s*(?:el\\s+)?"+DATE,"i"),new RegExp("del\\s+"+DATE+"\\s+al","i")])),
    fin:toISO(grab([new RegExp("(?:fecha de t[eé]rmino|fecha de terminaci[oó]n|t[eé]rmino|conclusi[oó]n)\\s*[:\\-]\\s*"+DATE,"i"),new RegExp("\\sal\\s+"+DATE,"i")])),
    horas:grab([/(?:total de horas|horas totales|horas)\s*[:\-]\s*(\d{2,4})/i,/(\d{2,4})\s*horas/i]),
    correo:grab([/([\w.+\-]+@[\w\-]+(?:\.[\w\-]+)+)/]),
    telefono:grab([/(?:tel[eé]fono|celular|tel\.)\s*[:\-]?\s*([\d \-()]{10,18}\d)/i])
  },hits};
}
function highlight(text,hits){
  const ranges=[];
  hits.forEach(h=>{const i=text.indexOf(h);if(h&&i>=0&&!ranges.some(r=>i<r[1]&&i+h.length>r[0]))ranges.push([i,i+h.length])});
  ranges.sort((a,b)=>a[0]-b[0]);
  let out="",p=0;
  ranges.forEach(([a,b])=>{out+=esc(text.slice(p,a))+"<mark>"+esc(text.slice(a,b))+"</mark>";p=b});
  return out+esc(text.slice(p));
}

function buildForm(d={}){
  $("#fields").innerHTML=FIELDS.map(([k,l])=>{
    const full=["tipo","nombre","dependencia"].includes(k)?"full":"";
    const ctl=k==="tipo"
      ?`<select id="f_${k}" name="${k}">${Object.entries(TYPES).map(([v,n])=>`<option value="${v}" ${d.tipo===v?"selected":""}>${n}</option>`).join("")}</select>`
      :`<input id="f_${k}" name="${k}" type="${k==="inicio"||k==="fin"?"date":"text"}" value="${esc(d[k])}">`;
    return `<div class="${full}"><label for="f_${k}">${l}</label>${ctl}</div>`;
  }).join("");
}
buildForm();

let currentText="";
function analyze(){
  const text=$("#raw").value.replace(/\r/g,"").trim();
  if(!text){toast("Carga un archivo o pega un texto primero");return}
  currentText=text;
  const {data,hits}=extract(text);
  $("#viewer").innerHTML=highlight(text,hits);
  buildForm(data);
  const w=$("#scanwrap");w.classList.remove("go");void w.offsetWidth;w.classList.add("go");
  const n=Object.entries(data).filter(([k,v])=>k!=="tipo"&&v).length;
  $("#status").textContent=`✓ ${TYPES[data.tipo]}: ${n} datos detectados. Revísalos y guarda.`;
  pulse();
}
$("#run").onclick=analyze;

/* ---------- LECTURA DE ARCHIVOS ---------- */
const libs={};
function load(src){return libs[src]||(libs[src]=new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>{delete libs[src];s.remove();no(new Error("No se pudo descargar el lector. Revisa tu conexión a internet."))};document.head.appendChild(s)}))}
async function readFile(f){
  const ext=f.name.split(".").pop().toLowerCase();
  if(ext==="txt")return f.text();
  if(ext==="docx"){
    await load("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js");
    return (await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value.replace(/\n\n/g,"\n");
  }
  if(ext==="pdf"){
    const base="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
    await load(base+"pdf.min.js");
    pdfjsLib.GlobalWorkerOptions.workerSrc=base+"pdf.worker.min.js";
    const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;
    let out="";
    for(let p=1;p<=pdf.numPages;p++){
      const c=await(await pdf.getPage(p)).getTextContent();
      out+=c.items.map(i=>i.str+(i.hasEOL?"\n":"")).join("")+"\n";
    }
    if(!out.trim())throw new Error("El PDF es una imagen escaneada. Súbelo como JPG o PNG para usar OCR.");
    return out;
  }
  if(["jpg","jpeg","png"].includes(ext)){
    await load("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
    const r=await Tesseract.recognize(f,"spa",{logger:m=>{if(m.status==="recognizing text")$("#status").textContent=`Reconociendo texto… ${Math.round(m.progress*100)} %`}});
    return r.data.text;
  }
  throw new Error("Formato no admitido");
}
async function handle(f){
  if(!f)return;
  $("#status").textContent=`Leyendo ${f.name}…`;
  try{$("#raw").value=await readFile(f);analyze()}
  catch(e){$("#status").textContent="⚠ "+(e.message||"No se pudo leer el archivo")}
}
const drop=$("#drop"),file=$("#file");
drop.onclick=()=>file.click();
drop.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();file.click()}};
file.onchange=()=>{handle(file.files[0]);file.value=""};
["dragover","dragenter"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("over")}));
["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("over")}));
drop.addEventListener("drop",e=>handle(e.dataTransfer.files[0]));

const DEMOS=[
`SOLICITUD DE INSCRIPCIÓN AL SERVICIO SOCIAL (EJEMPLO FICTICIO)
Nombre: Ana Ejemplo Prueba
Matrícula: DEMO2026001
CURP: XEXA040101MMCXXXA1
Carrera: Ingeniería en Sistemas Computacionales
Correo: ana@ejemplo.com
Teléfono: 55 0000 0000`,
`CONSTANCIA DE CRÉDITOS (EJEMPLO FICTICIO)
Nombre: Ana Ejemplo Prueba
Matrícula: DEMO2026001
Carrera: Ingeniería en Sistemas Computacionales
Avance de créditos: 72 %`,
`CARTA DE ACEPTACIÓN (EJEMPLO FICTICIO)
Nombre del prestador: Ana Ejemplo Prueba
Matrícula: DEMO2026001
Dependencia receptora: Biblioteca Comunitaria de Ejemplo
Fecha de inicio: 11 de enero de 2027
Fecha de término: 16 de julio de 2027
Total de horas: 480`,
`CARTA DE ACEPTACIÓN (EJEMPLO FICTICIO)
Nombre del prestador: Luis Muestra Demo
Matrícula: DEMO2026002
Carrera: Licenciatura en Administración
Avance de créditos: 41 %
Dependencia receptora: Centro de Ejemplo
Fecha de inicio: 01/02/2027
Fecha de término: 30/05/2027
Total de horas: 300`];
$("#demo").onchange=e=>{if(e.target.value==="")return;$("#raw").value=DEMOS[e.target.value];e.target.value="";analyze()};

/* ---------- EXPEDIENTES Y REGLAS ---------- */
const db=new Map();
const addMonths=(iso,n)=>{const [y,m,d]=iso.split("-").map(Number);const last=new Date(Date.UTC(y,m-1+n+1,0)).getUTCDate();return new Date(Date.UTC(y,m-1+n,Math.min(d,last))).toISOString().slice(0,10)};
const RANK={otro:0,trimestral:0,global:0,creditos:1,solicitud:2,aceptacion:3,termino:4};

function merged(x){
  const out={},conflicts=new Set();
  [...x.docs].sort((a,b)=>RANK[a.tipo]-RANK[b.tipo]).forEach(d=>{
    FIELDS.forEach(([k,l])=>{
      if(k==="tipo"||!d[k])return;
      // Los informes reportan avances parciales: no cambian fechas ni horas
      if(["inicio","fin","horas"].includes(k)&&(d.tipo==="trimestral"||d.tipo==="global"))return;
      if(["nombre","curp","carrera"].includes(k)&&out[k]&&norm(out[k])!==norm(d[k]))conflicts.add(l);
      out[k]=d[k];
    });
  });
  out.conflicts=[...conflicts];
  return out;
}
function evaluate(x){
  const m=merged(x),has=t=>x.docs.some(d=>d.tipo===t);
  const checks=[],add=(state,text)=>checks.push({state,text});
  const cr=parseFloat(m.creditos);
  if(isNaN(cr))add("warn","Falta el porcentaje de créditos");
  else add(cr>=50&&cr<=100?"ok":"bad",`Créditos: ${cr} % (mínimo 50 %)`);
  const h=Number(m.horas);
  if(!m.horas)add("warn","Faltan las horas totales");
  else add(h>=480?"ok":"bad",`Horas: ${m.horas} (mínimo 480)`);
  if(!m.inicio||!m.fin)add("warn","Faltan fechas de inicio y término");
  else{
    // El periodo incluye el día de inicio: 6 meses terminan el día anterior al mismo número
    const end=new Date(m.fin+"T00:00:00Z");end.setUTCDate(end.getUTCDate()+1);
    const next=end.toISOString().slice(0,10);
    const good=next>=addMonths(m.inicio,6)&&m.fin<addMonths(m.inicio,24);
    add(good?"ok":"bad",`Duración ${m.inicio} a ${m.fin} (6 meses a 2 años)`);
  }
  [["solicitud","Solicitud de inscripción"],["creditos","Constancia de créditos"],["aceptacion","Carta de aceptación"]].forEach(([k,n])=>add(has(k)?"ok":"warn",n));
  const tri=x.docs.filter(d=>d.tipo==="trimestral").length;
  add(tri>=2?"ok":"warn",`Informes trimestrales: ${tri} de 2`);
  add(has("global")?"ok":"warn","Informe global");
  add(has("termino")?"ok":"warn","Carta de término");
  add(x.curso?"ok":"warn","Curso de inducción");
  add(x.salud?"ok":"warn","Documento de derechohabiencia");
  if(m.conflicts.length)add("bad","Datos distintos entre documentos: "+m.conflicts.join(", "));
  if(/enfermer|nutrici/i.test(m.carrera||""))add("bad","Carrera con reglamento propio: revisar manualmente");
  const pct=Math.round(checks.filter(c=>c.state==="ok").length/checks.length*100);
  const status=checks.some(c=>c.state==="bad")?["bad","Con observaciones"]:pct===100?["ok","Completo, listo para revisión"]:["warn","En integración"];
  return {m,checks,pct,status};
}
function render(){
  const q=norm($("#search").value);
  const all=[...db.entries()].map(([id,x])=>({id,x,...evaluate(x)}));
  $("#sT").textContent=all.length;
  $("#sD").textContent=all.reduce((s,e)=>s+e.x.docs.length,0);
  $("#sB").textContent=all.filter(e=>e.status[0]==="bad").length;
  $("#sL").textContent=all.filter(e=>e.status[0]==="ok").length;
  const shown=all.filter(e=>norm(e.id+" "+(e.m.nombre||"")).includes(q));
  const icon={ok:"✔",warn:"○",bad:"✖"};
  $("#list").innerHTML=shown.map(e=>`
    <article class="card exp" data-id="${esc(e.id)}">
      <h3><span>${esc(e.m.nombre||"Sin nombre")} · ${esc(e.id)}</span><span class="pill ${e.status[0]}">${e.status[1]}</span></h3>
      <div class="bar"><i style="width:${e.pct}%"></i></div>
      <ul class="checks">${e.checks.map(c=>`<li class="${c.state}">${icon[c.state]} ${esc(c.text)}</li>`).join("")}</ul>
      <div class="manual">
        <label><input type="checkbox" data-flag="curso" ${e.x.curso?"checked":""}> Asistió al curso de inducción</label>
        <label><input type="checkbox" data-flag="salud" ${e.x.salud?"checked":""}> Entregó derechohabiencia</label>
      </div>
      <div class="row"><button class="btn" data-act="msg">✉ Copiar aviso de pendientes</button><button class="btn" data-act="del">Eliminar</button></div>
    </article>`).join("")||`<div class="card" style="text-align:center;color:var(--mut)">${all.length?"Sin resultados.":"Aún no hay expedientes. Analiza un documento o pulsa «Ver demostración»."}</div>`;
}
function save(d,text){
  const id=d.matricula.trim().toUpperCase();
  if(!id){toast("Escribe la matrícula para crear el expediente");return false}
  const x=db.get(id)||{docs:[],curso:false,salud:false};
  if(x.docs.some(o=>o.text===text&&o.tipo===d.tipo)){toast("Ese documento ya está en el expediente");return false}
  x.docs.push({...d,matricula:id,text});db.set(id,x);render();return true;
}
$("#form").onsubmit=e=>{
  e.preventDefault();
  if(!currentText){toast("Primero extrae la información de un documento");return}
  if(save(Object.fromEntries(new FormData(e.target)),currentText)){toast("Guardado en el expediente");pulse()}
};
$("#search").oninput=render;
$("#list").addEventListener("change",e=>{
  const f=e.target.dataset.flag;if(!f)return;
  db.get(e.target.closest(".exp").dataset.id)[f]=e.target.checked;render();
});
$("#list").addEventListener("click",async e=>{
  const act=e.target.dataset.act;if(!act)return;
  const id=e.target.closest(".exp").dataset.id,x=db.get(id);
  if(act==="del"){if(confirm("¿Eliminar este expediente?")){db.delete(id);render()}return}
  const {m,checks}=evaluate(x),pend=checks.filter(c=>c.state!=="ok");
  const msg=`Hola ${m.nombre||""}:\n\nRevisamos tu expediente de servicio social (matrícula ${id}).\n`+(pend.length?`Pendientes:\n${pend.map(c=>"- "+c.text).join("\n")}\n\nPor favor envíalos para continuar.`:"Tu expediente está completo y pasa a revisión.")+"\n\nSaludos.";
  try{await navigator.clipboard.writeText(msg);toast("Aviso copiado al portapapeles")}
  catch(err){prompt("Copia el aviso:",msg)}
});

function download(name,content,type){
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function rows(){return [...db.entries()].map(([id,x])=>{const {m,checks,pct,status}=evaluate(x);const o={matricula:id};FIELDS.slice(1).forEach(([k])=>{if(k!=="matricula")o[k]=m[k]||""});return {...o,avance:pct+"%",estado:status[1],pendientes:checks.filter(c=>c.state!=="ok").map(c=>c.text).join(" | ")}})}
// El apóstrofo evita que Excel ejecute como fórmula un texto leído de un documento
const cell=v=>{v=String(v);if(/^[=+\-@\t]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
$("#csv").onclick=()=>{const r=rows();if(!r.length)return toast("No hay datos para exportar");download("expedientes_ss.csv","\ufeff"+[Object.keys(r[0]),...r.map(Object.values)].map(l=>l.map(cell).join(",")).join("\r\n"),"text/csv;charset=utf-8")};
$("#json").onclick=()=>{const r=rows();if(!r.length)return toast("No hay datos para exportar");download("expedientes_ss.json",JSON.stringify(r,null,2),"application/json")};

$("#heroDemo").onclick=()=>{
  DEMOS.forEach(t=>{const d=extract(t).data;const x=db.get(d.matricula);if(!x||!x.docs.some(o=>o.text===t))save(d,t)});
  pulse();toast("Cargamos 4 documentos ficticios");
  $("#expedientes").scrollIntoView();
};

/* ---------- CALCULADORA ---------- */
function calc(){
  const start=$("#cI").value,h=+$("#cH").value,total=+$("#cT").value,out=$("#cR");
  if(!start||!(h>=1&&h<=8)||!(total>=480&&total<=5000)){out.textContent="Ingresa una fecha, de 1 a 8 horas por día y al menos 480 horas.";return}
  const days=Math.ceil(total/h);
  const d=new Date(start+"T00:00:00Z");let n=0;
  for(;;){const w=d.getUTCDay();if(w&&w<6)n++;if(n>=days)break;d.setUTCDate(d.getUTCDate()+1)}
  const min=new Date(addMonths(start,6)+"T00:00:00Z");min.setUTCDate(min.getUTCDate()-1);
  const end=d>min?d:min;
  const over=end.toISOString().slice(0,10)>=addMonths(start,24);
  out.innerHTML=`Necesitas <b>${days} días hábiles</b>. Fecha de término más temprana: <b class="grad">${end.toLocaleDateString("es-MX",{timeZone:"UTC",dateStyle:"long"})}</b>`+(over?` <span class="bad">· Excede el máximo de 2 años</span>`:"");
}
["#cI","#cH","#cT"].forEach(s=>$(s).oninput=calc);
calc();render();
