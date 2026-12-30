'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = s => String(s ?? '').trim().slice(0,1500);
const csv = s => [...new Set(s.split(',').map(clean).filter(Boolean))];
const date = (offset=0) => {
  const d = new Date();
  d.setDate(d.getDate()+offset);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
};
function safeLink(value) {
  try {
    const u = new URL(value);
    if (u.protocol!=='https:' || u.username || u.password || u.href.length>1500) return '';
    const sensitive=/(^|[-_])(token|key|api[-_]?key|signature|sig|auth|authorization|password|secret|credential|session|code)($|[-_])/i;
    if ([...u.searchParams.keys()].some(k=>sensitive.test(k))) return '';
    // Fragments can contain sign-in tokens and never belong in exported links.
    u.hash='';
    return u.href;
  } catch {}
  return '';
}
const key='open-pr.workspace.v2:'+location.pathname.replace(/index[.]html$/,'');
const pages={home:'Overview',planning:'Stakeholders & calendar',tasks:'Tasks',media:'Media coverage',risk:'Risk watch',peers:'Competitors',review:'Campaign review',settings:'Workspace'};
const states=['Planned','In progress','Done'], tones=['Unrated','Positive','Neutral','Negative'];
const empty=()=>({name:'My workspace',terms:'',peers:'',tasks:[],media:[],places:[],demo:false});
function demo(){
  const db={...empty(),name:'Sample workspace',terms:'repair, durability, materials',peers:'Peer A, Peer B',demo:true};
  db.tasks=[
    ['Send review units','Media team',2,'In progress','Confirm test conditions and return dates.'],
    ['Host a repair workshop','Product lead',6,'Planned','Invite independent reviewers to replace a component.'],
    ['Publish a parts guide','Editorial',11,'Planned','Track visits from review articles.'],
    ['Prepare a press kit','Editorial',-1,'Done','Include pricing and product photos.']
  ].map(([title,owner,n,status,notes])=>({title,owner,due:date(n),status,notes,campaign:'Launch'}));
  db.media=[
    ['Trade press','Repairable design puts replacement parts within reach','Positive','repair, design, parts, access, service'],
    ['Consumer column','Reviewers question the cost of repairs abroad','Negative','repair, pricing, access, support, travel'],
    ['Local radio','New workshop opens its doors to residents','Neutral','repair, workshop, community, training'],
    ['Design journal','A closer look at recycled materials','Neutral','materials, design, sourcing, recycling'],
    ['Industry weekly','Durability tests earn praise from reviewers','Positive','durability, testing, repair, quality, performance'],
    ['News desk','Release dates announced for three markets','Neutral','launch, availability, markets, pricing, retail'],
    ['Trade press','Peer A adds a service plan','Neutral','service, warranty, repair'],
    ['News desk','Peer B reports delivery delays','Negative','delivery, stock, shipping']
  ].map(([source,title,tone,tags],i)=>({source,title,tone,tags,date:date(-i),subject:i<6?'':db.peers.split(', ')[i-6],campaign:i<6?'Launch':'',risk:i===1?'Watch':'None',notes:i===1?'Check regional price lists.':'',url:''}));
  db.places=[
    ['London','Europe',-0.13,51.5,'Trade press','Offer a repair demonstration.'],
    ['Paris','Europe',2.35,48.86,'Reviewers','Prepare a local parts guide.'],
    ['Tokyo','Asia',139.7,35.7,'Retailers','Confirm in-store availability.'],
    ['Toronto','North America',-79.4,43.65,'Consumer groups','Discuss warranty terms.'],
    ['Nairobi','Africa',36.82,-1.29,'Community groups','Arrange a hands-on workshop.'],
    ['São Paulo','South America',-46.63,-23.55,'Editors','Share local pricing.']
  ].map(([city,region,lon,lat,group,notes])=>({city,region,lon,lat,group,notes}));
  return db;
}
let db=demo(),cleanup=()=>{},persist=false,route,selected='';
let snapshot=null, stale=false;
function restore(){
  try {
    snapshot=localStorage.getItem(key);
    if(snapshot===null)return;
    const data=JSON.parse(snapshot);
    for(const field of ['name','terms','peers']){
      if(typeof data[field]!=='string')throw Error();
    }
    for(const kind of ['tasks','places','media']){
      if(!Array.isArray(data[kind]))throw Error();
      for(const row of data[kind]){
        for(const [field,label,type] of schema[kind]){
          if(typeof row[field]!=='string' && !(type==='number' && Number.isFinite(row[field])))throw Error();
          if(Array.isArray(type)&&!type.includes(row[field]))throw Error();
        }
        if(kind==='places' && !(Math.abs(+row.lat)<=90 && Math.abs(+row.lon)<=180))throw Error();
      }
    }
    db=data;
    persist=true;
  }catch{
    if(snapshot!==null)alert('Cannot read the saved copy. It has been kept. Clear it explicitly before saving again.');
  }
}
function conflict(){
  stale=true;
  alert('Saved data changed in another tab. This tab will not write changes. Reload to use the latest copy.');
}
function save(erase=false){
  if(!stale && (persist || erase)){
    try {
      if(localStorage.getItem(key)!==snapshot)conflict();
      else if(erase){
        localStorage.removeItem(key);
        snapshot=null;
      }else if(persist){
        if(snapshot!==null && !persistedOnce)throw Error();
        const next=JSON.stringify(db);
        localStorage.setItem(key,next);
        snapshot=next;
        persistedOnce=true;
      }
    }catch {
      alert('Storage operation failed. Your last saved copy may still exist. Clear site data manually if needed.');
      persist=false;
    }
  }
  render();
}
let persistedOnce=false;
window.addEventListener('storage',event=>{
  if((event.key===key||event.key===null) && (persist||snapshot!==null)){
    stale=true;
    $('storage').textContent='Another tab changed this workspace. Reload before editing.';
  }
});
const card=(t,c)=>`<section><h2>${t}</h2>${c}</section>`;
const grid=(...c)=>`<div class="grid">${c.join('')}</div>`;
const hint=t=>`<div class="hint">${esc(t)}</div>`;
const block=(t,c)=>`<div class="item"><b>${esc(t)}</b><p class="muted">${esc(c)}</p></div>`;
const btn=(act,label,css='mini')=>`<button type="button" class="${css}" data-act="${esc(act)}">${esc(label)}</button>`;
const pill=t=>`<span class="pill ${esc(t.toLowerCase())}">${esc(t)}</span>`;
const own=()=>db.media.filter(m=>!m.subject);
const ordered=a=>[...a].sort((x,y)=>y.date.localeCompare(x.date));
const pending=()=>db.tasks.filter(t=>t.status!=='Done').sort((a,b)=>a.due.localeCompare(b.due));
const flagged=()=>own().filter(m=>m.risk!=='None');
const actions=(kind,m)=>btn(kind+':'+db[kind].indexOf(m),'Edit');
function article(m){
  const url=safeLink(m.url);
  const title=url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(m.title)} ↗</a>`:esc(m.title);
  return `<div class="item"><div class="top"><small>${esc(m.source)} · ${esc(m.date)}</small>${pill(m.tone)}</div>
  <p><b>${title}</b></p><div class="top"><small>${esc(m.subject||m.campaign)} ${m.risk==='None'?'':pill(m.risk)}</small>${actions('media',m)}</div>
  ${m.notes?`<small>${esc(m.notes)}</small>`:''}</div>`;
}
const list=a=>ordered(a).map(article).join('')||hint('No matching coverage.');
function task(t){
  return `<div class="item"><div class="top">${pill(t.status)}<small>${esc(t.due)}</small></div>
  <p><b>${esc(t.title)}</b></p><small>${esc([t.owner,t.campaign].filter(Boolean).join(' · '))}</small>
  <p>${esc(t.notes)}</p><div class="row">${actions('tasks',t)}${btn('toggle:'+db.tasks.indexOf(t),t.status==='Done'?'Reopen':'Complete')}</div></div>`;
}
function bars(rows,labels,get){
  return labels.map(label=>{
    const n=rows.filter(m=>get(m)===label).length;
    return `<div class="top">${esc(label)}<b>${n}</b></div><div class="bar"><i style="width:${100*n/Math.max(1,rows.length)}%"></i></div>`;
  }).join('');
}
function home(){
  const rows=own(), counts=new Map();
  for(const m of rows)for(const t of csv(m.tags.toLowerCase()))counts.set(t,(counts.get(t)||0)+1);
  const tags=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a)).slice(0,35);
  const lines=[[],[],[],[],[],[],[]];
  tags.forEach((t,i)=>lines[[3,2,4,1,5,0,6][i%7]].push(t));
  const cloud=lines.map((line,i)=>{
    if(!line.length)return '';
    const top=line.shift();line.splice(Math.floor(line.length/2),0,top);
    return '<div>'+line.map(t=>`<button data-tag="${esc(t)}" class="${t===tags[0]?'hot':''}" style="--size:${20-2*Math.abs(3-i)}px;--blur:${.14*Math.abs(3-i)}px">${esc(t)}</button>`).join('')+'</div>';
  }).join('');
  const stats=[['media',rows.length,'Mentions'],['risk',flagged().length,'Flagged'],['tasks',pending().length,'Open tasks'],['planning',db.places.length,'Stakeholders']];
  $('view').innerHTML='<section class="stat">'+stats.map(([id,n,t])=>`<a href="#${id}"><b>${n}</b>${t}</a>`).join('')+'</section>'+
  grid(card('Media coverage',`<div class="feed"><div class="caption">Latest first ${btn('pause','Pause')}</div><div id="stream" class="feedbox" tabindex="0">${list(rows)}</div></div><h3>Sentiment</h3>${bars(rows,tones,m=>m.tone)}`),
  card('Key themes <small>Select a tag to see its sources</small>',`<div class="cloud">${cloud||hint('Add tags to coverage to build this view.')}</div><div id="evidence"></div>`))+
  grid(card('Upcoming tasks',pending().slice(0,3).map(task).join('')||hint('No open tasks.')),card('Risk watch',flagged().length?list(ordered(flagged()).slice(0,3)):hint('No manual flags.')));
  const feed=$('stream'),pause=document.querySelector('[data-act=pause]');
  feed.style.maxHeight='315px';
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sync(){pause.textContent=paused?'Play':'Pause'}
  pause.onclick=()=>{paused=!paused;sync()};sync();
  const timer=setInterval(()=>{
    if(!paused&&!feed.matches(':hover,:focus-within'))feed.scrollTo({top:feed.scrollTop+feed.clientHeight>=feed.scrollHeight-2?0:feed.scrollTop+feed.firstElementChild.offsetHeight,behavior:'smooth'});
  },5000);
  cleanup=()=>clearInterval(timer);
}
function planning(){
  $('view').innerHTML=`<div class="row" id="regions"></div><div class="glayout">
  <section class="globe"><div class="top"><b>Market map</b><button id="spin"></button></div><canvas id="earth" aria-label="Drag to rotate or select a city in the list"></canvas><div class="top"><small>Drag to rotate · Natural Earth</small></div></section>
  ${card('Stakeholders','<div class="placebox" id="places"></div><div id="detail"></div>')}</div>`+
  card('Communications calendar',`<div class="agenda">${pending().map(task).join('')||hint('Create a task with a due date.')}</div>`);
  const places=db.places.map(p=>[p.city,p.region,+p.lon,+p.lat,p.group,p.region,p.notes]);
  if(!places.length)$('detail').innerHTML=hint('Add a stakeholder to place a pin.');
  globe(places);
}
function media(){
  $('view').innerHTML=`<div class="row"><input id="search" aria-label="Search" placeholder="Filter titles, topics or sources"><select id="filter" aria-label="Sentiment"><option value="">All tones</option>${tones.map(t=>`<option>${t}</option>`).join('')}</select>${btn('import','Import JSON')}<input hidden type="file" id="upload" accept=".json"></div><div id="matches"></div>`;
  $('upload').onchange=importRows;
  $('search').oninput=$('filter').onchange=()=>{
    const q=$('search').value.toLowerCase(),tone=$('filter').value;
    const rows=db.media.filter(m=>(!tone||m.tone===tone)&&Object.values(m).join(' ').toLowerCase().includes(q));
    $('matches').innerHTML=grid(card('Results · '+rows.length,list(rows)),card('Breakdown',bars(rows,tones,m=>m.tone)+hint('Sentiment describes editorial tone. Risk flags are separate manual decisions.')));
  };
  $('search').oninput();
}
function review(){
  const campaigns=[...new Set([...own(),...db.tasks].map(m=>m.campaign).filter(Boolean))];
  if(!campaigns.length){$('view').innerHTML=hint('Give tasks and coverage the same campaign name to review them together.');return}
  $('view').innerHTML='<select aria-label="Campaign" id="campaign">'+campaigns.map(c=>`<option>${esc(c)}</option>`).join('')+'</select><div id="report"></div>';
  const select=$('campaign');
  if(campaigns.includes(selected))select.value=selected;
  select.onchange=()=>{
    selected=select.value;
    const rows=own().filter(m=>m.campaign===selected),tasks=db.tasks.filter(t=>t.campaign===selected);
    $('report').innerHTML=grid(card('Coverage · '+rows.length,bars(rows,tones,m=>m.tone)+list(rows)),card('Delivery',hint(tasks.filter(t=>t.status==='Done').length+' of '+tasks.length+' tasks completed')+tasks.map(task).join('')));
  };
  select.onchange();
}
function settings(){
  $('view').innerHTML=grid(card('Monitoring brief',block('Organisation',db.name)+block('Topics',db.terms||'None')+block('Competitors',db.peers||'None')+btn('setup','Edit brief')+hint('Use these topics in your search tool. Add articles manually or import results on Media coverage.')),
  card('Data controls',block('Storage',persist?'This profile keeps an unencrypted local copy.':'Session only. Reloading discards changes.')+btn('storage',persist?'Stop saving and erase saved copy':'Remember on this device')+block('Start over','Clears tasks, coverage and settings. A reload shows the sample workspace unless you enable local storage.')+btn('reset','Clear workspace')));
}
const views={home,planning,media,review,settings,
  tasks:()=>{$('view').innerHTML=grid(card('Open',pending().map(task).join('')||hint('No open tasks.')),card('Completed',db.tasks.filter(t=>t.status==='Done').map(task).join('')||hint('No completed tasks.')))},
  risk:()=>{$('view').innerHTML=hint('Edit a mention to flag it for review. Add the next action in Tasks.')+grid(...['High','Watch'].map(r=>card(r,list(flagged().filter(m=>m.risk===r)))))},
  peers:()=>{
    const names=[...new Set([...csv(db.peers),...db.media.map(m=>m.subject).filter(Boolean)])];
    $('view').innerHTML=card('Competitor mentions',names.length?bars(db.media.filter(m=>m.subject),names,m=>m.subject):hint('Add competitors in workspace settings.'))+grid(...names.map(t=>card(esc(t),list(db.media.filter(m=>m.subject===t)))));
  }
};
function render(){
  cleanup();cleanup=()=>{};
  const id=location.hash.slice(1);
  route=Object.hasOwn(pages,id)?id:'home';
  $('brand').textContent=db.name;
  $('context').textContent=db.demo?'Sample workspace · Fictional data':db.name;
  $('storage').textContent=stale?'Storage changed · Reload before editing':persist?'Saved in this browser':'Session only · Reload clears edits';
  $('nav').innerHTML=Object.entries(pages).map(([k,v],i)=>`<a class="${k===route?'on':''}" href="#${k}">0${i+1}　${v}</a>`).join('');
  $('page').innerHTML=`<h1>${pages[route]}</h1><div class="row">${db.demo?btn('start','Start blank'):''}${route==='planning'?btn('places','Add stakeholder'):''}${['media','home','peers','risk'].includes(route)?btn('media','Add coverage'):''}${btn('tasks','New task','primary')}</div>`;
  views[route]();
}
const schema={
  setup:[['name','Organisation *'],['terms','Topics, comma separated'],['peers','Competitors, comma separated']],
  tasks:[['title','Task *'],['owner','Owner or team'],['due','Due date *','date'],['status','Status',states],['campaign','Campaign'],['notes','Deliverable and success measure','textarea']],
  places:[['city','City *'],['region','Region *'],['lat','Latitude *','number'],['lon','Longitude *','number'],['group','Stakeholder group *'],['notes','Outreach plan','textarea']],
  media:[['title','Headline *'],['source','Source *'],['date','Publication date *','date'],['url','Public HTTPS link','url'],['subject','Competitor (leave blank for own coverage)'],['campaign','Campaign'],['tags','Tags, comma separated'],['tone','Sentiment',tones],['risk','Risk',['None','Watch','High']],['notes','Assessment and evidence','textarea']]
};
function editor(kind,index){
  const editing=index!==undefined;
  const obj=kind==='setup'?db:editing?db[kind][index]:{date:date(),due:date(1),campaign:route==='review'?selected:''};
  const form=$('edit');
  $('fields').innerHTML='<h2>'+({setup:'Workspace settings',tasks:'Task',places:'Stakeholder',media:'Coverage'})[kind]+'</h2>'+
    (db.demo?hint('Editing fictional examples. Use Start blank before adding real work.'):'')+
    schema[kind].map(([k,label,type='text'])=>{
      const props=`name="${k}" ${label.endsWith('*')?'required':''}`;
      const value=esc(obj[k]);
      let control=`<input ${props} type="${type}" maxlength="1500" value="${value}" ${type==='number'?`min="-${k==='lat'?90:180}" max="${k==='lat'?90:180}" step="any"`:''}>`;
      if(k==='subject')control=control.replace('<input ','<input list="peers-list" ')+'<datalist id="peers-list">'+csv(db.peers).map(t=>'<option value="'+esc(t)+'"></option>').join('')+'</datalist>';
      if(Array.isArray(type))control=`<select ${props}>${type.map(t=>`<option ${value===t?'selected':''}>${t}</option>`).join('')}</select>`;
      if(type==='textarea')control=`<textarea ${props} maxlength="1500">${value}</textarea>`;
      return `<label>${label}${control}</label>`;
    }).join('')+(editing?btn('delete','Delete entry'):'');
  if(editing)form.querySelector('[data-act=delete]').onclick=()=>{
    if(confirm('Delete this entry?')){db[kind].splice(index,1);form.parentElement.close();save()}
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,clean(v)]));
    if(schema[kind].some(([k,l])=>l.endsWith('*')&&!data[k]))return alert('Complete required fields.');
    if(data.tags&&csv(data.tags).length>50)return alert('Use at most 50 tags.');
    if(data.url){
      data.url=safeLink(data.url);
      if(!data.url)return alert('Use a public HTTPS link without credentials or token parameters.');
    }
    if(kind==='setup')Object.assign(db,data);
    else if(editing)db[kind][index]=data;
    else db[kind].push(data);
    form.parentElement.close();save();
  };
  form.parentElement.showModal();
}
async function importRows(e){
  const target=db;
  const file=e.target.files[0];
  if(!file)return;
  e.target.value='';
  try{
    if(file.size>1000000)throw Error();
    const rows=JSON.parse(await file.text());
    if(target!==db || stale)return alert('Workspace changed. Please start the import again.');
    if(!Array.isArray(rows)||rows.length>500)throw Error();
    const seen=new Set(db.media.map(m=>safeLink(m.url)).filter(Boolean));
    const add=[];
    for(const r of rows){
      if(!r || Array.isArray(r) || typeof r!=='object')throw Error();
      if(Object.keys(r).some(k=>!schema.media.some(([name])=>k===name)))throw Error();
      if(Object.values(r).some(v=>typeof v!=='string'||v.length>1500))throw Error();
      const m={};
      for(const [k] of schema.media)m[k]=typeof r[k]==='string'?clean(r[k]):'';
      if(csv(m.tags).length>50)throw Error();
      if(!m.title||!m.source||!/^\d{4}-\d\d-\d\d$/.test(m.date)||new Date(m.date).toISOString().slice(0,10)!==m.date)throw Error();
      if(m.url){
        m.url=safeLink(m.url);
        if(!m.url)throw Error();
        if(seen.has(m.url))continue;
        seen.add(m.url);
      }
      if(m.tone&&!tones.includes(m.tone))throw Error();
      if(!m.tone)m.tone='Unrated';
      if(m.risk&&!['None','High','Watch'].includes(m.risk))throw Error();
      if(!m.risk)m.risk='None';
      add.push(m);
    }
    if(!add.length)return alert('No new entries.');
    if(confirm('Add '+add.length+' entries to '+db.name+'?')){db.media.push(...add);save()}
  }catch{alert('Invalid import. Check the format and limits in the README.')}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.tag){
    $('evidence').innerHTML=list(own().filter(m=>csv(m.tags.toLowerCase()).includes(b.dataset.tag)));
    return;
  }
  const [act,i]=(b.dataset.act||'').split(':');
  if(Object.hasOwn(schema,act))editor(act,i);
  if(act==='toggle'){const t=db.tasks[i];t.status=t.status==='Done'?'Planned':'Done';save()}
  if(act==='close')$('edit').parentElement.close();
  if(act==='import')$('upload').click();
  if(act==='storage'){
    if(stale)return conflict();
    if(persist && !confirm('Erase the saved copy and keep this session open?'))return;
    persist=!persist;
    save(!persist);
  }
  if(['start','reset'].includes(act)&&confirm('Clear this workspace and any saved copy?')){
    if(stale)return conflict();
    db=empty();persist=false;selected='';save(true);editor('setup');
  }
});
restore();
persistedOnce=persist;
window.onhashchange=()=>{render();scrollTo(0,0)};
render();
