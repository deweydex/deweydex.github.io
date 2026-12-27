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
      if (pattern==='space') assert(svg.includes('class="o-key o-k1" data-key="0-4"'));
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
assert.equal(number,440);
assert(run('designCSS().includes(\'[data-piece="eyes-eye-1"]\')'));
console.log(number,"individual colours passed");
