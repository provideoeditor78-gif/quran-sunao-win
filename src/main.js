import {createTilawa} from "@tilawa/core/web";
import {CapacitorHttp} from "@capacitor/core";
import {KeepAwake} from "@capacitor-community/keep-awake";
import "@fontsource/amiri-quran";
import {P} from "./paras.js";
import {step,goodAudio} from "./logic.js";
const awake=on=>(on?KeepAwake.keepAwake():KeepAwake.allowSleep()).catch(()=>{});
const audioKey=x=>"/qari/"+String(x.s).padStart(3,"0")+String(x.a).padStart(3,"0")+".mp3";
let cancel=false,loading=false;
async function download(){
  if(loading){cancel=true;return;}
  loading=true;cancel=false;const label=$("dl").textContent;
  const c=await caches.open("qari"),all=segments(+$("para").value).flat();
  $("dl").textContent="Download rokein";$("del").disabled=true;
  try{
    for(const [n,x] of all.entries()){
      if(cancel)throw new Error("Aap ne rok diya.");
      if(!await c.match(audioKey(x))){
        let r;
        for(let t=0;t<3&&r?.status!==200;t++)r=await CapacitorHttp.get({url:(/Android/.test(navigator.userAgent)?"https://everyayah.com/data/Husary_64kbps/":location.origin+"/husary/")+audioKey(x).slice(6),responseType:"blob",connectTimeout:15000,readTimeout:30000}).catch(()=>null);
        if(!goodAudio(r))throw new Error(`File sahi nahi mili: ${audioKey(x).slice(6)}, ${r?"code "+r.status:"internet jawab nahi"}.`);
        await c.put(audioKey(x),new Response("data:audio/mpeg;base64,"+r.data));
      }
      $("msg").textContent=`Awaaz download: ${n+1}/${all.length}`;
    }
  }catch(e){$("msg").textContent="Download ruk gaya, dobara dabayein. "+e.message;}
  loading=false;$("dl").textContent=label;$("del").disabled=false;
}
async function play(x,word,count){
  const r=await (await caches.open("qari")).match(audioKey(x));
  if(!r&&/Android/.test(navigator.userAgent)){$("msg").textContent+=" (Is para ki awaaz download nahi hui.)";return;}
  try{
    const blob=await (await fetch(r?await r.text():"/husary/"+audioKey(x).slice(6))).blob();
    const a=new Audio(URL.createObjectURL(blob));
    await new Promise((ok,no)=>{a.onloadedmetadata=ok;a.onerror=no;});
    // ayat ki audio mein har lafz ka waqt nahi hota, is liye andaaza
    const t=a.duration/x.w.length,begin=Math.max(0,(word-1)*t-.3),stopAt=Math.min(a.duration,(word-1+count)*t+.5);
    a.currentTime=begin;await a.play();
    await new Promise(done=>{a.onended=done;setTimeout(()=>{a.pause();done();},(stopAt-begin)*1000);});
    URL.revokeObjectURL(a.src);
  }catch{$("msg").textContent+=" (Awaaz nahi chali.)";}
}
async function remove(){
  if(!confirm("Is para ki awaaz delete karein?"))return;
  const c=await caches.open("qari");
  let n=0;
  for(const x of segments(+$("para").value).flat())if(await c.delete(audioKey(x)))n++;
  $("msg").textContent=n?`Awaaz delete ho gayi (${n} aayaat).`:"Is para ki awaaz mojood nahi.";
}
async function halt(e){
  running=false;busy=false;awake(false);await stop().catch(()=>{});
  $("go").textContent="Sunana shuru karein";$("level").value=0;
  $("msg").textContent=e?"Mic ruk gaya: "+(e.reason==="denied"?"Settings mein mic ki ijazat dein.":e.message):"Ruk gaya.";
}
// laptop mic: chuna hua device istemal karo, aur dheemi awaaz ko tez karo
const md=navigator.mediaDevices,gum=md.getUserMedia.bind(md),phone=/Android/.test(navigator.userAgent);
md.getUserMedia=c=>{const id=$("dev").value;return gum({...c,audio:{...c.audio,...(!phone&&{autoGainControl:true}),...(id&&{deviceId:{exact:id}})}});};
async function devices(){
  const list=(await md.enumerateDevices()).filter(d=>d.kind==="audioinput"&&d.deviceId&&d.deviceId!=="default");
  let saved="";try{saved=localStorage.getItem("mic")||""}catch{}
  $("dev").replaceChildren(new Option("Default mic",""),...list.map((d,i)=>new Option(d.label||"Mic "+(i+1),d.deviceId)));
  if(list.some(d=>d.deviceId===saved))$("dev").value=saved;
}
async function test(){
  if(running){$("msg").textContent="Pehle Rokein dabayein.";return;}
  let st,c;$("test").disabled=$("go").disabled=true;
  try{
    st=await md.getUserMedia({audio:{}});await devices();
    c=new AudioContext();await c.resume();
    const an=c.createAnalyser(),buf=new Float32Array(an.fftSize);c.createMediaStreamSource(st).connect(an);
    const name=st.getAudioTracks()[0].label;$("msg").textContent=`Bolein… (${name})`;
    let peak=0;
    for(let i=0;i<50;i++){
      await new Promise(r=>setTimeout(r,100));an.getFloatTimeDomainData(buf);
      const v=Math.max(...buf.map(Math.abs));peak=Math.max(peak,v);$("level").value=Math.min(1,v*3);
    }
    $("msg").textContent=peak<.001?`Bilkul awaaz nahi aayi (${name}). Mic mute check karein ya doosra mic chunein.`:peak<.05?`Awaaz bohot dheemi hai (${name}). Windows mein mic volume barhayein.`:`Mic theek chal raha hai (${name}).`;
  }catch(e){$("msg").textContent=`Mic nahi khula (${e.name}). Windows Settings > Privacy > Microphone on karein, aur dekhein mic laga hua hai.`;}
  st?.getTracks().forEach(t=>t.stop());c?.close();
  $("level").value=0;$("test").disabled=false;$("go").disabled=!engine;
}
const read=()=>{try{return JSON.parse(localStorage.getItem("ghaltiyan"))||{}}catch{return {}}};
function log(x,w){
  const d=read(),k=`${x.s}:${x.a}:${w}`;
  d[k]={word:x.w[w-1],n:(d[k]?.n||0)+1};
  try{localStorage.setItem("ghaltiyan",JSON.stringify(d))}catch{}
}
function record(){
  const rows=Object.entries(read()).sort((a,b)=>b[1].n-a[1].n);
  $("log").replaceChildren(...(rows.length?rows.map(([k,v])=>`${v.word}: ${v.n} dafa (surah:ayat:lafz ${k})`):["Abhi koi ghalti record nahi."]).map((t,i)=>{
    const el=document.createElement(rows.length?"button":"p");el.textContent=t;
    if(rows.length)el.onclick=()=>jump(...rows[i][0].split(":").slice(0,2).map(Number));
    return el;
  }));
  $("log").hidden=!$("log").hidden;
}
const $=id=>document.getElementById(id);
for(let i=1;i<=30;i++)$("para").add(new Option("Para "+i,i-1));
const base=location.origin+"/tilawa/";
let ayahs,engine,list,seg=0,from=0,mic,unsub,busy=false,running=false,tries={},resume=1;
const key=l=>`${l.surah}:${l.ayah}:${l.word}`;
const span=(s,a,i)=>document.getElementById(`${s}:${a}:${i+1}`);

async function init(){
  ayahs=(await (await fetch(base+"reference/ref-v3.json")).json()).ayahs;
  engine=await createTilawa({assetBase:base,tier:"lite"});
  restore();
  $("go").disabled=false;$("go").textContent="Sunana shuru karein";
}
function segments(p){
  const [s,a]=P[p],end=P[p+1]||[115,1],out=[];
  for(const x of ayahs){
    if(x.s<s||(x.s===s&&x.a<a))continue;
    if(x.s>end[0]||(x.s===end[0]&&x.a>=end[1]))break;
    if(out.at(-1)?.[0].s!==x.s)out.push([]);
    out.at(-1).push(x);
  }
  return out;
}
// jagah yaad rakhna aur kisi bhi ayat se shuru karna
function fill(value){
  $("start").replaceChildren(...segments(+$("para").value).flatMap((g,i)=>g.map((x,j)=>new Option(`Surah ${x.s}, ayat ${x.a} se`,`${i}:${j}`))));
  if(value)$("start").value=value;
}
function mark(value){
  $("start").value=value;
  try{localStorage.setItem("jagah",JSON.stringify({p:$("para").value,v:value}))}catch{}
}
function restore(){
  let j;try{j=JSON.parse(localStorage.getItem("jagah"))}catch{}
  if(j)$("para").value=j.p;
  fill(j?.v);draw();
}
function jump(s,a){
  if(running){$("msg").textContent="Pehle Rokein dabayein.";return;}
  const p=P.findLastIndex(([x,y])=>x<s||(x===s&&y<=a));
  $("para").value=p;
  const all=segments(p),i=all.findIndex(g=>g[0].s===s),n=all[i].findIndex(x=>x.a===a);
  fill();mark(`${i}:${n}`);list=all;seg=i;draw();
  span(s,a,0)?.scrollIntoView({block:"center"});
}
// poora para ek saath dikhao; kisi ayat par click = wahan se shuru
function draw(){
  $("text").innerHTML=segments(+$("para").value).map((g,i)=>`<h4>Surah ${g[0].s}</h4>`+g.map((x,j)=>`<b data-v="${i}:${j}">${x.w.map((w,n)=>`<span id="${x.s}:${x.a}:${n+1}">${w}</span>`).join(" ")} ﴿${x.a}﴾</b>`).join(" ")).join("");
  pick();
}
function pick(){
  $("text").querySelector(".sel")?.classList.remove("sel");
  const el=$("text").querySelector(`[data-v="${$("start").value}"]`);
  el?.classList.add("sel");el?.scrollIntoView({block:"center"});
}
let gen=0;
async function stop(){gen++;unsub?.();const m=mic;mic=null;await m?.stop();}
async function start(){
  const g=list[seg],last=g.at(-1);
  // own skip check: heard position jumping 3+ words past the last one
  const flat=g.flatMap(x=>x.w.map((_,i)=>({surah:x.s,ayah:x.a,word:i+1})));
  let at=flat.findIndex(w=>w.ayah===g[from].a)-1;
  let painted=Math.max(0,at+1);
  // luqma beech ayat se ho to us se pehle ke lafz ghalti na ginein
  const first=resume,firstAyah=g[from].a;resume=1;at+=first-1;
  const session=engine.startMemorization({surah:g[0].s,fromAyah:g[from].a,toAyah:last.a},{confirm:{after:"next-word"},pronunciation:$("zz").checked&&{classes:["short_vowel","missing_shadda"]}});
  unsub=session.subscribe(async e=>{
    if(busy)return;
    if(e.type==="position"&&e.observed[0]){
      const l=e.observed[0].word;
      if(l.surah!==g[0].s)return;
      const now=flat.findIndex(w=>w.ayah===l.ayah&&w.word===l.word);
      $("heard").textContent=`App ne suna: ayat ${l.ayah}, lafz ${l.word}`;
      if(l.word>3)delete tries[`${l.surah}:${l.ayah}`];
      const r=step(at,now);
      if(r.missed!==null){const missed=flat[r.missed];await wrong(missed,missed.ayah<l.ayah?"skipped_passage":"omitted_word");return;}
      at=r.at;
      for(;painted<=now;painted++){const w=flat[painted];const el=span(w.surah,w.ayah,w.word-1);if(el)el.style.color="#0a7a45";}
      if(now>=0)span(l.surah,l.ayah,l.word-1)?.scrollIntoView({block:"nearest"});
      mark(`${seg}:${g.findIndex(x=>x.a===l.ayah)}`);
      if(l.ayah===last.a&&l.word===last.w.length)await next();
    }else if(e.type==="checker"&&(e.state==="confirmed"||e.due)){if(e.location.ayah===firstAyah&&e.location.word<first)return;await wrong(e.location,e.errorClass);}
  });
  let heardAt=0;
  session.onAudio(pcm=>{if(Date.now()-heardAt<500)return;heardAt=Date.now();$("level").value=Math.min(1,Math.max(...pcm.map(Math.abs))*3);});
  const mine=gen,m=await engine.listen(session);
  if(mine!==gen){await m.stop();return;}
  mic=m;
}
async function wrong(l,kind){
  const g=list[seg],i=g.findIndex(x=>x.a===l.ayah); if(i<0)return;
  busy=true;const k=`${l.surah}:${l.ayah}`,n=tries[k]=(tries[k]||0)+1;
  log(g[i],l.word);await stop();
  // nayi ayat ke shuru mein pehli ghalti: pichli ayat se; warna isi ayat se
  const back=n===1&&l.word<=2&&i>0,at=back?i-1:i,x=g[at];
  const word=n===1||l.word<=2?1:l.word;
  from=at;resume=word;
  const words=x.w.slice(word-1,word+3);
  $("fix").textContent=words.join(" ")+" …";$("fix").hidden=false;
  if(n>1)span(l.surah,l.ayah,l.word-1)?.classList.add("bad");
  $("msg").textContent=back?"Pichli ayat se parhein.":word>1?"Yahan se parhein.":"Is ayat ko shuru se parhein.";
  await play(x,word,words.length);
  $("ok").hidden=false;
  busy=false; if(running)await start().catch(halt);
}
async function next(){
  busy=true;await stop();$("fix").hidden=$("ok").hidden=true;from=0;
  if(++seg<list.length){mark(`${seg}:0`);pick();busy=false;await start();}
  else{mark("0:0");running=false;busy=false;awake(false);$("msg").textContent="Masha Allah, para mukammal.";$("go").textContent="Sunana shuru karein";}
}
$("go").onclick=async()=>{
  try{
    if(running){running=false;awake(false);await stop();$("go").textContent="Sunana shuru karein";return;}
    list=segments(+$("para").value);[seg,from]=$("start").value.split(":").map(Number);tries={};running=true;draw();awake(true);
    $("go").textContent="Rokein";$("msg").textContent="Parhein…";await start();
  }catch(e){running=false;$("msg").textContent="Mic nahi chala: "+e.message;}
};
$("ok").onclick=async()=>{
  busy=true;await stop();$("fix").hidden=$("ok").hidden=true;
  if(from+1<list[seg].length){from++;busy=false;await start();}else await next();
};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&running)halt();});
$("para").onchange=()=>{if(running)$("go").onclick();fill();draw();};
$("start").onchange=()=>{if(running)$("go").onclick();pick();};
$("text").onclick=e=>{const el=e.target.closest("[data-v]");if(el&&!running){mark(el.dataset.v);pick();}};$("hifz").onchange=()=>$("text").classList.toggle("hide",$("hifz").checked);
$("dl").onclick=download;$("del").onclick=remove;$("rec").onclick=record;
$("test").onclick=test;$("dev").onchange=()=>{try{localStorage.setItem("mic",$("dev").value)}catch{}};
devices().catch(()=>{});md.ondevicechange=()=>devices().catch(()=>{});
init().catch(e=>$("msg").textContent="Load nahi hua: "+e.message);
