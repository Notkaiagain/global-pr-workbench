// Run with node --test tests/privacy.cjs. No packages or network required.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('docs/app.js', 'utf8');

function page(storage = new Map()) {
  const nodes = {}, alerts = [], handlers = {};
  const element = id => nodes[id] ||= {style:{}};
  const ctx = vm.createContext({
    document:{getElementById:element, querySelector:element, addEventListener(){}},
    location:{pathname:'/demo/',hash:'#home'},
    localStorage:{
      getItem:k=>storage.get(k)??null,
      setItem:(k,v)=>storage.set(k,v),
      removeItem:k=>storage.delete(k)
    },
    window:{addEventListener:(k,v)=>handlers[k]=v},
    matchMedia:()=>({matches:false}),setInterval(){},clearInterval(){},
    alert:s=>alerts.push(s),confirm:()=>true,URL
  });
  const run = code => vm.runInContext(code,ctx);
  run(source);
  const upload = async rows=>{
    const text = JSON.stringify(rows);
    ctx.input = {target:{files:[{size:text.length,text:async()=>text}]}};
    await run('importRows(input)');
  };
  return {run,storage,alerts,handlers,upload,nodes};
}
test('session edits never delete another tab’s saved work',()=>{
  const a=page(), b=page(a.storage);
  a.run('persist=true;save()');
  b.run('save()');
  assert.equal(a.storage.size,1);
  assert.equal(page(a.storage).run('persist'), true);
});
test('stale tabs cannot restore a cleared workspace on the next edit',()=>{
  const a=page();
  a.run('persist=true;save()');
  const b=page(a.storage);
  a.run('persist=false;save(true)');
  b.run('save()');
  assert.equal(a.storage.size,0);
  assert.equal(b.run('stale'),true);
});
test('failed writes leave the last good copy intact',()=>{
  const a=page();
  a.run('persist=true;save()');
  a.run("localStorage.setItem=()=>{throw Error()};db.name='Change';save();save()");
  assert.equal(page(a.storage).run('db.name'),'Sample workspace');
  assert.equal(a.alerts.length,1);
});
test('invalid stored data cannot replace the demo or be silently overwritten',()=>{
  const a=page();
  a.storage.set(a.run('key'),'{}');
  const b=page(a.storage);
  assert.equal(b.run('db.demo'),true);
  b.run('persist=true;save()');
  assert.equal(a.storage.get(a.run('key')),'{}');
});
test('only public HTTPS links, with fragments removed',()=>{
  const {run}=page();
  for(const url of ['http://example.org/','https://example.org/?access_token=sample','https://example.org/?sig=sample','https:' + '//' + 'user' + '@' + 'example.org/']){
    assert.equal(run('safeLink('+JSON.stringify(url)+')'),'');
  }
  assert.equal(run("safeLink('https://example.org/story#section')"), 'https://example.org/story');
});
test('imports are atomic, deduplicated and escaped',async()=>{
  const a=page();
  a.run('db=empty()');
  const row={title:'<example>',date:'2026-04-01',source:'Sample',url:'https://example.org/story'};
  for(const extra of [{date:'2026-02-30'},{tone:'Other'},{unknown:'field'},{title:'x'.repeat(1501)}]){
    await a.upload([row,{...row,...extra,url:'https://example.org/b'}]);
    assert.equal(a.run('db.media.length'),0);
  }
  await a.upload([row,row]);
  assert.equal(a.run('db.media.length'),1);
  assert.match(a.nodes.view.innerHTML,/&lt;example&gt;/);
  assert.equal(a.run('db.media[0].tone'),'Unrated');
});
