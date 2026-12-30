function globe(places){
const canvas=$('earth'),ctx=canvas.getContext('2d'),proj=d3.geoOrthographic().clipAngle(90),path=d3.geoPath(proj,ctx),gr=d3.geoGraticule10(),land=topojson.feature(world,world.objects.land),sphere={type:'Sphere'};
let lon=52,lat=33,active=0,region='All',auto=!matchMedia('(prefers-reduced-motion:reduce)').matches,drag=null,moved=false,raf,last=0,points=[];
function toggle(v){auto=v;$('spin').textContent=v?'Pause rotation':'Rotate'}
function show(i,focus=true){
 active=i;
 const [name,r,x,y,cat,org,tip]=places[i];
 if(focus){lon=x;lat=y;toggle(false)}
 $('detail').innerHTML=block(name+' · '+cat,org)+hint(tip)+btn('places:'+i,'Edit stakeholder');
 document.querySelectorAll('.place').forEach(b=>b.classList.toggle('on',+b.value===i));draw()
}
function choose(r){
 region=r;
 $('places').replaceChildren();
 document.querySelectorAll('#regions button').forEach(b=>b.classList.toggle('on',b.textContent===r));
 places.forEach(([n,z,,,t],i)=>{
 if(r!=='All'&&z!==r)return;
 const b=document.createElement('button');b.className='place';b.value=i;b.textContent=n+' · '+t;b.onclick=()=>show(i);$('places').append(b)
 });
 if(places.length)show(+$('places').firstChild.value,r!=='All')
}
for(const r of new Set(['All',...places.map(p=>p[1])])){
 const b=document.createElement('button');b.textContent=r;b.onclick=()=>choose(r);$('regions').append(b)
}
function draw(){let w=canvas.clientWidth,h=canvas.clientHeight;if(!w)return;let k=Math.min(2,devicePixelRatio),R=h*.47;if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)}ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,w,h);proj.translate([w/2,h/2]).scale(R).rotate([-lon,-lat]);let ocean=ctx.createRadialGradient(w*.38,h*.27,0,w*.5,h*.5,R);ocean.addColorStop(0,'#30627a');ocean.addColorStop(1,'#112d43');function paint(o,c,s){ctx.beginPath();path(o);if(c){ctx.fillStyle=c;ctx.fill()}ctx.strokeStyle=s;ctx.lineWidth=.7;ctx.stroke()}paint(sphere,ocean,'#8abcd2');paint(land,'#82ad9e','#bad8c9');paint(gr,null,'#d3ece735');points=[];let boxes=[];ctx.font='bold 14px sans-serif';[active,...places.map((_,i)=>i).filter(i=>i!==active)].forEach(i=>{let [n,z,x,y]=places[i];if(region!=='All'&&z!==region||d3.geoDistance([lon,lat],[x,y])>1.56)return;let [X,Y]=proj([x,y]);points.push([X,Y,i]);ctx.fillStyle=i===active?'#ffb568':'white';ctx.beginPath();ctx.arc(X,Y,i===active?6:4,0,7);ctx.fill();ctx.strokeStyle='#193b4d';ctx.stroke();let l=ctx.measureText(n).width+12;for(let dy of [-32,10,-57,35]){let u=Math.min(w-l-3,Math.max(3,X-l/2)),v=Y+dy;if(v<0||v+23>h||boxes.some(([a,b,c])=>u<a+c&&u+l>a&&Math.abs(v-b)<24))continue;boxes.push([u,v,l]);ctx.fillStyle='#10283cdd';ctx.fillRect(u,v,l,22);ctx.fillStyle=i===active?'#ffc280':'white';ctx.fillText(n,u+6,v+16);points.push([u+l/2,v+11,i]);break}})}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);toggle(false);drag=[e.clientX,e.clientY,lon,lat];moved=false};canvas.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.hypot(dx,dy)>3)moved=true;lon=drag[2]-dx*.35;lat=Math.max(-80,Math.min(80,drag[3]+dy*.35));draw()};canvas.onpointerup=e=>{drag=null;if(moved)return;let p=points.map(([x,y,i])=>[Math.hypot(x-e.offsetX,y-e.offsetY),i]).sort((a,b)=>a[0]-b[0])[0];if(p&&p[0]<23)show(p[1])};canvas.onpointercancel=()=>drag=null;
$('spin').onclick=()=>toggle(!auto);toggle(auto);choose('All');let ro=new ResizeObserver(draw);ro.observe(canvas);function tick(t){if(auto&&t-last>40){lon+=Math.min(100,t-last)*.0025;last=t;draw()}raf=requestAnimationFrame(tick)}tick(0);cleanup=()=>{ro.disconnect();cancelAnimationFrame(raf)}}
