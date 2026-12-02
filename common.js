(function(){
const C = window.BOT_MAP_CONFIG;
const STATUS = {
  active:{label:"Live now",color:"#22c55e"}, recent:{label:"Last 2 h",color:"#38bdf8"},
  today:{label:"Active today",color:"#a3e635"}, idle:{label:"Quiet this week",color:"#64748b"},
  dormant:{label:"Dormant",color:"#475569"}
};
const SAFE = /^[A-Za-z0-9][A-Za-z0-9 .,'&()·\/\-]{0,79}$/;
const BAD = /@|:\/\/|www\.|\/[A-Za-z]|\\|[0-9a-f]{8}-[0-9a-f]{4}-/i;
function okStr(s){ return typeof s === "string" && SAFE.test(s) && !BAD.test(s); }
function okTime(s){ return s === null || (typeof s === "string" && !isNaN(Date.parse(s))); }
// Fail closed: any unexpected shape or string rejects the whole feed.
function validate(f){
  if(!f || f.schema !== 1 || !Array.isArray(f.bots) || !Array.isArray(f.clusters)) return false;
  const cl = new Set();
  for(const c of f.clusters){ if(!okStr(c.id)||!okStr(c.name)||!/^#[0-9a-f]{6}$/i.test(c.color)) return false; cl.add(c.id); }
  const ids = new Set();
  for(const b of f.bots){
    if(!okStr(b.id)||!okStr(b.name)||!okStr(b.role)||!cl.has(b.cluster)||!STATUS[b.status]||!okTime(b.last_active)) return false;
    ids.add(b.id);
  }
  for(const t of (f.ticker||[])){ if(!ids.has(t.bot)||!okStr(t.label)||!okTime(t.at)) return false; }
  return okTime(f.generated_at);
}
function fmtTime(iso, withDay){
  if(!iso) return "never";
  const d = new Date(iso);
  const o = {timeZone:C.DISPLAY_TZ,hour:"numeric",minute:"2-digit"};
  if(withDay){ o.weekday="short"; o.month="short"; o.day="numeric"; }
  return d.toLocaleString("en-US",o) + " " + C.DISPLAY_TZ_ABBR;
}
function ago(iso){
  if(!iso) return "no activity yet";
  const m = Math.max(0,(Date.now()-Date.parse(iso))/60000);
  if(m<1) return "just now"; if(m<60) return Math.round(m)+" min ago";
  const h=m/60; if(h<24) return Math.round(h)+" h ago";
  return Math.round(h/24)+" d ago";
}
function tickClock(){
  const el=document.getElementById("clock"); if(!el) return;
  el.textContent = new Date().toLocaleTimeString("en-US",{timeZone:C.DISPLAY_TZ,hour:"numeric",minute:"2-digit",second:"2-digit"});
  document.querySelectorAll(".tz").forEach(e=>e.textContent=C.DISPLAY_TZ_ABBR);
}
function banner(msg){ const b=document.getElementById("banner"); if(!b) return; b.style.display=msg?"block":"none"; b.textContent=msg||""; }
function renderChrome(f){
  const set=(id,v)=>{const e=document.getElementById(id); if(e) e.textContent=v;};
  set("c-bots",f?f.bots.length:"–");
  set("c-today",f?f.bots.filter(b=>["active","recent","today"].includes(b.status)).length:"–");
  set("c-active",f?f.bots.filter(b=>b.status==="active").length:"–");
  set("updated", f ? "Updated "+fmtTime(f.generated_at,true) : "");
  const tk=document.getElementById("ticker"); if(!tk) return;
  tk.textContent="";
  if(!f){ return; }
  const byId=Object.fromEntries(f.bots.map(b=>[b.id,b]));
  const items=(f.ticker||[]).slice(0,30);
  if(!items.length){ const s=document.createElement("span"); s.textContent="All quiet."; tk.appendChild(s); }
  for(const t of items){
    const s=document.createElement("span"), b=document.createElement("b");
    b.textContent=byId[t.bot].name; s.appendChild(b);
    s.appendChild(document.createTextNode(" "+t.label+" · "+fmtTime(t.at)));
    tk.appendChild(s);
  }
  for(const n of Array.from(tk.childNodes)) tk.appendChild(n.cloneNode(true)); // seamless loop
  tk.style.animationDuration = Math.max(40, items.length*6)+"s";
}
async function load(onData){
  let f=null;
  try{
    const r = await fetch(C.FEED_URL+"?t="+Date.now(),{cache:"no-store"});
    if(!r.ok) throw new Error("http");
    f = await r.json();
    if(!validate(f)) { f=null; banner("The status feed failed its privacy check, so nothing is shown."); }
    else {
      const ageMin=(Date.now()-Date.parse(f.generated_at))/60000;
      banner(ageMin > C.STALE_AFTER_MINUTES ? "Heads up: this data is from "+fmtTime(f.generated_at,true)+" and may be out of date." : "");
    }
  }catch(e){ f=null; banner("The status feed is unavailable right now. Trying again shortly."); }
  renderChrome(f); onData(f);
}
window.BotMap = {STATUS, fmtTime, ago, start(onData){ tickClock(); setInterval(tickClock,1000); load(onData); setInterval(()=>load(onData), C.POLL_SECONDS*1000); }};
})();
