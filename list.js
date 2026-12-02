(function(){
let feed=null;
const q=document.getElementById("search");
function render(){
  const g=document.getElementById("groups"); g.textContent="";
  if(!feed) return;
  const term=(q.value||"").trim().toLowerCase();
  for(const c of feed.clusters){
    const bots=feed.bots.filter(b=>b.cluster===c.id && (!term || (b.name+" "+b.role+" "+c.name).toLowerCase().includes(term)));
    if(!bots.length) continue;
    const sec=document.createElement("section"); sec.className="group";
    const h=document.createElement("h2"); h.textContent=c.name+" · "+bots.length; h.style.color=c.color; sec.appendChild(h);
    const grid=document.createElement("div"); grid.className="grid";
    for(const b of bots){
      const st=BotMap.STATUS[b.status];
      const card=document.createElement("div"); card.className="card"; card.style.borderLeftColor=c.color;
      const h3=document.createElement("h3"); h3.textContent=b.name;
      const p=document.createElement("p"); p.textContent=b.role;
      const pill=document.createElement("span"); pill.className="pill"; pill.textContent=st.label; pill.style.color=st.color;
      const m=document.createElement("div"); m.className="meta";
      m.textContent="Last active "+BotMap.ago(b.last_active)+(b.last_active?" ("+BotMap.fmtTime(b.last_active,true)+")":"")+" · "+b.activity_today+" events today";
      card.append(h3,p,pill,m); grid.appendChild(card);
    }
    sec.appendChild(grid); g.appendChild(sec);
  }
}
q.addEventListener("input",render);
BotMap.start(f=>{feed=f;render();});
})();
