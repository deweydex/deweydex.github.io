// Run with Node after run.sh. Exercise the editor's actual SVG export without
// a DOM, including the edge settings that previously exposed traced fragments.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const dir = new URL('../../content/assets/octopus/',import.meta.url);
const html = readFileSync(new URL('index.html',dir),'utf8');
const program = html.split('<script>')[1].split('</script>')[0];
const context = {window:{},location:{hash:''}, document:{querySelector:()=>({textContent:html.split('<style>')[1].split('</style>')[0]})}};
const run = code => runInNewContext(code,context);
new Function(program); // syntax check the UI handlers too
run(program.split('document.addEventListener(')[0]);
for (const name of run("POSES")) {
  context.name = name;
  const source = readFileSync(new URL(name+'.svg',dir),'utf8').replace(/<style>.*?<\/style>/s,'');
  assert.equal(run("pose = name; SVG[pose]"),source);
  if (name==='thinking' || name==='surprise') {
    // Both cups and both rims must share a reflection axis. Equal cups
    // alone still leave a sliver if the glasses are off-centre.
    const cups = [...source.matchAll(/<path class="o-cup"([^>]*?) d="([^"]+)"/g)];
    assert.equal(cups.length,2);
    assert.equal(cups[0][2],cups[1][2]);
    const twiceCentre = Number(cups[0][1].match(/translate\((\d+) 0\) scale\(-1 1\)/)[1]);
    const rims = [...source.matchAll(/<path class="o-frame" d="M(\d+) (\d+)a(\d+) /g)];
    assert.equal(rims.length,2);
    const [left,right] = rims.map(m=>m.slice(1).map(Number));
    assert.deepEqual(left.slice(1),right.slice(1));
    assert.equal(left[0]+right[0]+2*left[2],twiceCentre);
  }
  const keys = [...source.matchAll(/data-key="([\d-]+)"/g)].map(m=>m[1]);
  const expected = name==='head' ? [] : [9,11,11].flatMap((n,r)=>Array.from({length:n},(_,c)=>r+'-'+c));
  assert.deepEqual(keys,expected);
  assert.equal((source.match(/class="o-face"/g)||[]).length,keys.length);
  assert.equal((source.match(/data-long="1"/g)||[]).length,name==='head'?0:1);
  for (const [pattern] of run('PATTERNS')) {
    context.pattern = pattern;
    run('S = merge(DEFAULTS); S.keys = {pattern,paint:{"1-0":3}}');
    for (const theme of ['light','dark']) {
      context.theme = theme;
      const svg = run('bakedSVG(theme)');
      assert(!/var\(|undefined|NaN|<style|<image/.test(svg));
      assert(svg.includes(source.match(/viewBox="[^"]+"/)[0]));
      assert.equal((svg.match(/<path /g)||[]).length,(svg.match(/ fill="/g)||[]).length);
      if (name==='head') continue;
      const side = svg.match(/<path class="o-face"[^>]+/)[0];
      assert(side.includes('fill="'+run('S[theme].face')+'"'));
      if (pattern==='paint') assert(svg.includes('class="o-key o-k3" data-key="1-0"'));
      if (pattern==='space') assert(svg.includes('class="o-key o-k5" data-key="0-4"'));
      const custom = run('S[theme].keyEdgeMode="none"; S[theme].sucker="#FF00FE"; bakedSVG(theme)');
      for (const [p] of custom.matchAll(/<path [^>]+/g)) {
        assert.equal(p.includes('#FF00FE'),p.includes('class="o-sucker"'));
        if (/class="o-(key|face)/.test(p)) assert(p.includes('stroke="none"'));
      }
    }
  }
  console.log(name, 'passed');
}

// Give every available channel a distinct colour, then reload the saved design.
// Check the actual exported paths, including pieces shared between poses.
const parts = run("PIECES");
const paint = {light:{},dark:{}};
let number = 0;
for (const theme of ["light","dark"]) {
  for (const [id,part] of Object.entries(parts)) {
    const props = paint[theme][id] = {};
    for (const channel of part.channels) props[channel] = "#"+(0x430000+number++).toString(16);
  }
}
context.saved = JSON.stringify({pieces:paint});
run("S = merge(JSON.parse(saved))");
for (const name of run("POSES")) {
  context.name = name;
  for (const theme of ["light","dark"]) {
    context.theme = theme;
    const svg = run("pose = name; bakedSVG(theme)");
    const seen = new Set();
    for (const [path,id] of svg.matchAll(/<path [^>]+data-piece="([^"]+)"[^>]*>/g)) {
      assert(!seen.has(id));
      seen.add(id);
      for (const [key,value] of Object.entries(paint[theme][id])) {
        assert(path.includes(key+'="'+value+'"'),name+" "+theme+" "+id+" "+key);
      }
    }
    assert.deepEqual([...seen],Array.from(run("IDS[name]")));
  }
}
assert.equal(number,444);
assert(run('designCSS().includes(\'[data-piece="eyes-eye-1"]\')'));
console.log(number,"individual colours passed");

// A pattern changes assignments, never the Ink only palette. Include an
// already shuffled map and a previously painted space bar in the fixtures.
for(const name of run("POSES").filter(n=>n!=="head")) {
  context.name=name;
  for(const [pattern] of run("PATTERNS")) {
    context.pattern=pattern;
    run('pose=name; S=merge(PRESETS["Ink only"]); S.keys={pattern,paint:{"0-4":5,"0-1":1,"1-2":2,"1-5":3,"2-3":4}}; shuffleKeys()');
    for(const theme of ["light","dark"]) {
      context.theme=theme;
      const ink=run('S[theme].line');
      const caps=run("bakedSVG(theme)").match(/<path class="o-key[^>]+/g);
      assert.equal(caps.length,31);
      assert(caps.every(cap=>cap.includes('fill="'+ink+'"')),name+" "+pattern+" "+theme);
    }
  }
}
run('pose="basis"; S=merge(DEFAULTS); S.light.spaceBar="#2580FF"; S.light.k1="#00FF00"');
const blue=run('bakedSVG("light")');
assert.equal((blue.match(/fill="#2580FF"/g)||[]).length,1);
assert(blue.match(/data-long="1"[^>]+/)[0].includes('fill="#2580FF"'));
assert(!blue.includes('#00FF00'));
assert(!run('bakedSVG("dark")').includes('#2580FF'));
assert.equal(run('merge({light:{k1:"#123456"}}).light.spaceBar'),'#123456');
run('S.keys.pattern="shuffle"; shuffleKeys()');
const shuffled=run('bakedSVG("light")');
for(let i=0;i<5;i++) assert.equal(Object.values(run("S.keys.shuffle")).filter(x=>x===i).length,6);
assert.equal(run('S=merge(JSON.parse(JSON.stringify(S))); bakedSVG("light")'),shuffled);
run('S.keys.pattern="gradient"; S.light.key="#000000"; S.light.k1="#FFFFFF"');
for(const [key,expected] of [["2-0","#000000"],["1-5","#808080"],["0-8","#FFFFFF"],["0-4","#2580FF"]]) {
  context.key=key;
  assert.equal(run('fillColour("light",keyboard[key].key)'),expected);
}
console.log("Ink only, space bar, shuffle and gradient passed");

// Each map button must reach exactly its own top and side in every pattern,
// independent of overlapping arms. Compare the entire SVG after each edit.
run('editing="light"');
for(const [pattern] of run("PATTERNS")) {
  context.pattern=pattern;
  run('S.keys.pattern=pattern');
  const before=run('bakedSVG("light")');
  for(const [key,pair] of Object.entries(run("keyboard"))) {
    for(const [part,id] of Object.entries(pair)) {
      assert.equal(id,'key-'+key+'-'+part+'-1');
      context.id=id;
      const after=run('writePiece(id,"fill","#123ABC"); bakedSVG("light")');
      const original=before.match(new RegExp('<path [^>]+data-piece="'+id+'"[^>]+>'))[0];
      assert.equal(after,before.replace(original,original.replace(/fill="#\w+"/,'fill="#123ABC"')),pattern+" "+id);
      run('writePiece(id,"fill",null)');
    }
  }
}
run('S=merge(DEFAULTS); S.light.outlineMode="none"');
assert.equal(run('piecePaint("light",SPACE_ID).stroke'),"none");
assert.equal(run('piecePaint("dark",SPACE_ID).stroke'),undefined);
for(const [fill,edge] of [["mantle-skin-1","mantle-line-1"],["glasses-lens-1","glasses-frame-2"],
    ["brows-brow-1","brows-brow-1"],["key-2-0-key-1","key-2-0-key-1"]]) {
  context.fill=fill;context.edge=edge;
  run('writePiece(edge,"stroke","match"); writePiece(fill,"fill","#AA1122"); S=merge(JSON.parse(JSON.stringify(S)))');
  assert.equal(run('piecePaint("light",edge).stroke'),"#AA1122");
  assert.equal(run('writePiece(fill,"fill","#334455"); piecePaint("light",edge).stroke'),"#334455");
  assert.equal(run('writePiece(edge,"stroke","none"); piecePaint("light",edge).stroke'),"none");
}
console.log("Isolated key surfaces and linked outlines passed");
