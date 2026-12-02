(function(){
const NS="http://www.w3.org/2000/svg";
const svg=document.getElementById("svg"), tip=document.getElementById("tip"), q=document.getElementById("search");
let feed=null, nodes=[], packets=[], W=1200, H=700, t0=performance.now();
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag); for(const k in attrs) e.setAttribute(k,attrs[k]); if(parent) parent.appendChild(e); return e;}
function layout(){
  const r=svg.getBoundingClientRect(); W=r.width||1200; H=r.height||700;
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`); svg.textContent="";
  nodes=[]; packets=[];
  if(!feed) return;
  const cx=W/2, cy=H/2-10;
  const clusters=feed.clusters.filter(c=>feed.bots.some(b=>b.cluster===c.id));
  const n=clusters.length, RX=Math.min(W*0.36, W/2-150), RY=Math.min(H*0.33, H/2-120);
  const gLinks=el("g",{},svg), gClusters=el("g",{},svg), gPackets=el("g",{},svg), gNodes=el("g",{},svg);
  // hub
  el("circle",{cx,cy,r:34,fill:"#f472b6","fill-opacity":.12,stroke:"#f472b6","stroke-opacity":.6},gClusters);
  el("circle",{cx,cy,r:34,class:"pulse",stroke:"#f472b6"},gClusters);
  const ht=el("text",{x:cx,y:cy+4,"text-anchor":"middle","font-size":12,"font-weight":700,fill:"#fbcfe8"},gClusters); ht.textContent="Alex";
  clusters.forEach((c,i)=>{
    const a=-Math.PI/2+i*2*Math.PI/n;
    const ccx=cx+RX*Math.cos(a), ccy=cy+RY*Math.sin(a);
    const bots=feed.bots.filter(b=>b.cluster===c.id);
    const cr=Math.max(62, 30+bots.length*16);
    el("line",{x1:cx,y1:cy,x2:ccx,y2:ccy,class:"link"},gLinks);
    el("circle",{cx:ccx,cy:ccy,r:cr,class:"cluster-ring",fill:c.color,stroke:c.color},gClusters);
    const lt=el("text",{x:ccx,y:ccy-cr-10,"text-anchor":"middle",class:"cluster-label",fill:c.color},gClusters); lt.textContent=c.name;
    bots.forEach((b,j)=>{
      const ba=-Math.PI/2+j*2*Math.PI/bots.length+(i*0.7);
      const rr=bots.length===1?0:cr*0.55;
      const x=ccx+rr*Math.cos(ba), y=ccy+rr*Math.sin(ba);
      const st=BotMap.STATUS[b.status];
      const g=el("g",{class:"node"},gNodes);
      const size=b.status==="active"?11:b.status==="recent"?10:b.status==="today"?9:7;
      if(b.status==="active"||b.status==="recent") el("circle",{cx:0,cy:0,r:size,class:"pulse",stroke:st.color},g);
      el("circle",{cx:0,cy:0,r:size,class:"dot",fill:st.color},g);
      const tx=el("text",{x:0,y:size+14},g); tx.textContent=b.name.length>22?b.name.slice(0,21)+"…":b.name;
      g.addEventListener("mousemove",ev=>showTip(ev,b,c));
      g.addEventListener("mouseleave",()=>tip.style.display="none");
      nodes.push({g,b,c,x,y,ph:Math.random()*6.28,ccx,ccy});
      if(["active","recent","today"].includes(b.status)){
        for(let k=0;k<(b.status==="today"?1:2);k++){
          const p=el("circle",{r:2.6,fill:c.color,class:"packet"},gPackets);
          packets.push({p,x1:x,y1:y,x2:cx,y2:cy,off:Math.random(),speed:b.status==="active"?0.45:b.status==="recent"?0.25:0.12});
        }
      }
    });
  });
  applySearch();
}
function showTip(ev,b,c){
  const st=BotMap.STATUS[b.status];
  tip.textContent="";
  const h=document.createElement("b"); h.textContent=b.name; tip.appendChild(h);
  const lines=[b.role, c.name, st.label+" · last active "+BotMap.ago(b.last_active), b.activity_today+" events today"];
  for(const l of lines){ const d=document.createElement("div"); d.textContent=l; tip.appendChild(d); }
  const r=document.getElementById("map").getBoundingClientRect();
  tip.style.display="block"; tip.style.left=Math.min(ev.clientX-r.left+14, r.width-270)+"px"; tip.style.top=(ev.clientY-r.top+14)+"px";
}
function applySearch(){
  const term=(q.value||"").trim().toLowerCase();
  for(const n of nodes){
    const hit=term && (n.b.name+" "+n.b.role+" "+n.c.name).toLowerCase().includes(term);
    n.g.classList.toggle("dim", !!term && !hit); n.g.classList.toggle("hit", !!hit);
  }
}
function frame(now){
  const t=(now-t0)/1000;
  for(const n of nodes){ const dx=Math.sin(t*0.8+n.ph)*3, dy=Math.cos(t*0.6+n.ph)*3; n.g.setAttribute("transform",`translate(${n.x+dx},${n.y+dy})`); }
  for(const k of packets){ const u=(k.off+t*k.speed)%1; k.p.setAttribute("cx",k.x1+(k.x2-k.x1)*u); k.p.setAttribute("cy",k.y1+(k.y2-k.y1)*u); k.p.setAttribute("opacity",Math.sin(u*Math.PI)); }
  requestAnimationFrame(frame);
}
q.addEventListener("input",applySearch);
window.addEventListener("resize",layout);
BotMap.start(f=>{feed=f;layout();});
requestAnimationFrame(frame);
})();
