// Kører index.html's scripts i en vm-kontekst (samme rækkefølge som i browseren).
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = process.env.ROOT || path.join(__dirname, '..');
function makeEl(id) {
  const el = { id, style: {}, dataset: {}, children: [], _html: '', textContent: '', value: '', disabled: false, className: '',
    classList: { _s: new Set(), add(c){this._s.add(c)}, remove(c){this._s.delete(c)}, toggle(c,f){ if(f===undefined) f=!this._s.has(c); f?this._s.add(c):this._s.delete(c); return f }, contains(c){return this._s.has(c)} },
    appendChild(c){ this.children.push(c); return c }, removeChild(c){ this.children = this.children.filter(x => x !== c); return c }, querySelectorAll(){ return [] }, querySelector(){ return null },
    addEventListener(){}, setAttribute(){}, getContext(){ return {} }, remove(){}, focus(){}, click(){},
    set innerHTML(v){ this._html = v; this.children = [] }, get innerHTML(){ return this._html },
    get lastChild(){ return this.children[this.children.length-1] || makeEl('x') } };
  return el;
}
function load() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const blocks = [...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const els = {};
  const store = {};
  const ctx0 = { __plotCalls: [] };
  const ctx = Object.assign(ctx0, {
    console, Math, JSON, Date, Set, Map, Array, Object, Number, String, parseFloat, parseInt, isNaN, isFinite, RegExp, Error, setTimeout: f => { Promise.resolve().then(f); return 0 }, clearTimeout(){},
    document: { getElementById: id => els[id] || (els[id] = makeEl(id)), createElement: t => makeEl(t), querySelectorAll: () => [], querySelector: () => null, addEventListener(){}, body: makeEl('body') },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) } },
    math: require('mathjs'), Plotly: { newPlot: async (id, t, l) => { ctx0.__plotCalls.push({ id, layout: l }); }, toImage: async () => 'data:image/png;base64,AAAA', react(){}, purge(){} },
    window: {}, alert(){}, confirm: () => true, navigator: {},
  });
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(blocks[0], ctx, { filename: 'script0' });
  for (let i = 1; i <= 8; i++) vm.runInContext(fs.readFileSync((fs.existsSync(path.join(ROOT,'forloeb'))?path.join(ROOT,'forloeb',`f${i}.js`):path.join(ROOT,`f${i}.js`)), 'utf8'), ctx, { filename: `f${i}.js` });
  vm.runInContext(blocks[1], ctx, { filename: 'engine' });
  return { ctx, els, store, run: code => vm.runInContext(code, ctx) };
}
module.exports = { load, makeEl };
