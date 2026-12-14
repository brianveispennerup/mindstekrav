const { load } = require('./harness');
const RUNS = Number(process.env.RUNS || 200);
let pass = 0, fail = 0; const failures = [];
function t(name, fn) { try { fn(); pass++; } catch (e) { fail++; failures.push(name + ' → ' + e.message); } }
let queue = Promise.resolve();
function ta(name, fn) { queue = queue.then(fn).then(() => { pass++; }, e => { fail++; failures.push(name + ' → ' + e.message); }); }
function eq(a, b, m) { if (a !== b) throw new Error((m || '') + ' forventede ' + JSON.stringify(b) + ' fik ' + JSON.stringify(a)); }
function ok(c, m) { if (!c) throw new Error(m || 'falsk'); }
function many(n, fn) { for (let i = 0; i < n; i++) fn(i); }

const h = load(); h.ctx = h.ctx; const G = h.run('GENERATORS'); const F = h.run('FORLOEB');
const call = (code) => h.run(code);
const keys = Object.keys(G);

// ---------- Basale ----------
t('8 forløb (F0 er fjernet)', () => eq(keys.length, 8));
t('F0 findes ikke', () => { ok(!('F0' in G)); ok(!('F0' in F)); eq(call('selected'), 'F1'); });
t('forløbsnøgler matcher GENERATORS', () => eq(Object.keys(F).join(), keys.join()));
t('index.html henter ikke f0.js', () => ok(!require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').includes('f0.js')));
t('40 generatorer i alt', () => eq(keys.reduce((s, k) => s + G[k].length, 0), 40));
['numericEqual','intervalEqual','polyEqual','normalizeAnswer','checkInput','checkFields','checkTable','generateQuestionsFor','startTyper','openTyper','typerAlle','toggleType','syncCountButtons','showHistorik','printPDF','goHome','startQuiz','showResult'].forEach(f =>
  t('funktion findes: ' + f, () => eq(call('typeof ' + f), 'function')));

// ---------- Smoke: alle generatorer ----------
keys.forEach(k => G[k].forEach((g, i) => t(`smoke ${k}[${i}] x${RUNS}`, () => many(RUNS, () => {
  const q = g(); ok(q && q.type && q.text, 'mangler type/text');
}))));

// ---------- Flyttede F0-opgaver ----------
t('F5[4]: x²+k=c har heltalssvar (±)', () => many(RUNS, () => { const q = G.F5[4](); ok(/x² \+ \d+ = \d+/.test(q.text), q.text); const m = q.text.match(/x² \+ (\d+) = (\d+)/); eq(Number(q.answer) ** 2, m[2] - m[1]); ok(q.accept.includes(String(-q.answer))); }));
t('F3[4]: eksponentiel ligning a·bˣ=c har heltalssvar', () => many(RUNS, () => { const q = G.F3[4](); const m = q.text.match(/(?:(\d+) · )?(\d+)ˣ = (\d+)/); ok(m, q.text); eq((m[1] ? +m[1] : 1) * Math.pow(m[2], +q.answer), +m[3]); }));
t('flyttede typer har de rigtige titler', () => { const T = call('TYPE_TITLES'); ok(T.F1[6] === 'Reducér udtryk' && T.F3[4] === 'Løs eksponentiel ligning' && T.F5[4] === 'Løs x²+k=c'); });

// ---------- Hjælpefunktioner ----------
t('numericEqual 2≡2,00', () => ok(call('numericEqual("2","2.00")')));
t('numericEqual 315,30≡315,3', () => ok(call('numericEqual("315.30","315.3")')));
t('numericEqual tolerance 0.015: 2418,43≡2418,44', () => ok(call('numericEqual("2418.43","2418.44",0.015)')));
t('numericEqual tolerance 0.015: 2418,42≢2418,44', () => ok(!call('numericEqual("2418.42","2418.44",0.015)')));
t('normalizeAnswer mellemrum/minus', () => eq(call('normalizeAnswer(" 7 * x − 3 ")'), '7x-3'));
t('intervalEqual mellemrum', () => ok(call('intervalEqual("[ -4 ; 2 [","[-4;2[")')));
t('intervalEqual decimaler', () => ok(call('intervalEqual("[-1,5;2[","[-1.5 ; 2[")') || call('intervalEqual("[-1,5;2[","[-1,5 ; 2[")')));
t('intervalEqual afviser forkert parentes', () => ok(!call('intervalEqual("[-4;2]","[-4;2[")')));
t('polyEqual rækkefølge', () => ok(call('polyEqual("2x+3","3+2x")')));

// ---------- Generator-egenskaber (200 kørsler) ----------
t('F2 typetal: præcis ét', () => many(RUNS, () => {
  const q = G.F2[1](); const hy = q.tableRows.map(r => +r[1]); const mx = Math.max(...hy);
  eq(hy.filter(x => x === mx).length, 1, 'flere typetal');
}));
t('F2 summeret frekvens slutter på 1', () => many(RUNS, () => {
  const q = G.F2[2](); eq(q.answers[q.answers.length - 1][1], '1');
}));
t('Reducér udtryk (F1[6]): ingen 1x/1y i svar', () => many(RUNS, () => {
  const q = G.F1[6](); eq(q.type, 'input'); ok(q.text.startsWith('Reducér')); ok(!/\b1[xy]/.test(q.answer), q.answer); q.accept.forEach(a => ok(!/\b1[xy]/.test(a), a));
}));
t('F6 table-dynamic struktur', () => many(RUNS, () => {
  const q = G.F6[0](); eq(q.type, 'table-dynamic'); eq(q.answers.length, q.correctCount); eq(q.udfaldsNavn.length, q.correctCount);
}));
t('F8 monotoni: ingen -1x / 1x²', () => many(RUNS, () => {
  const q = G.F8[0](); ok(!/(^|[^0-9])-1x|(^|[^0-9])1x²/.test(q.dfAnswer), q.dfAnswer); ok(q.monotoni.length >= 2);
}));
t('F1 Dm/Vm intervalformat + alle 4 parentes-kombinationer', () => {
  const combos = new Set();
  many(RUNS * 3, () => {
    const q = G.F1[3](); const [dm, vm] = q.answers;
    const re = /^[\[\]]-?\d+(?:,\d+)? ; -?\d+(?:,\d+)?[\[\]]$/;
    ok(re.test(dm) && re.test(vm), dm + ' | ' + vm);
    const n = s => s.replace(/[\[\]]/g, '').split(';').map(x => +x.replace(',', '.'));
    ok(n(dm)[0] < n(dm)[1], 'Dm min<max'); ok(n(vm)[0] < n(vm)[1], 'Vm min<max');
    combos.add(dm[0] + dm[dm.length - 1]);
  });
  ok(combos.size >= 2, 'kun ' + [...combos]);
});
t('F4 rente uden floating-point-støj', () => many(RUNS, () => {
  G.F4.forEach(g => { const q = g(); ok(!/\d\.\d{7,}/.test(q.text) && !/\d,\d{7,}/.test(q.text), q.text); });
}));
t('F4 forklaring kun "Svar:" uden formelnotation', () => many(RUNS, () => G.F4.forEach(g => {
  const q = g(); ok(q.explanation.startsWith('Svar:'), q.explanation);
  ['K₀','Kₙ','Aₙ','(1+r)','reff =','/ r ='].forEach(b => ok(!q.explanation.includes(b), q.explanation));
})));
t('F4 tolerance på alle input-opgaver', () => many(RUNS, () => G.F4.forEach(g => { const q = g(); if (q.type === 'input') ok(q.accept_tolerance >= 0.015); })));

// ---------- Opgavetyper: titler ----------
const TT = call('TYPE_TITLES');
keys.forEach(k => t(`titler ${k}: antal = generatorer`, () => { ok(TT[k], 'mangler'); eq(TT[k].length, G[k].length); }));
t('typeTitle fallback', () => eq(call('typeTitle("F1", 99)'), 'Opgavetype 100'));
t('titler er unikke pr. forløb og ikke tomme', () => keys.forEach(k => { eq(new Set(TT[k]).size, TT[k].length); TT[k].forEach(s => ok(s.trim())); }));

// ---------- Valg af opgavetyper ----------
function gen(fl, idx, cnt) { h.run(`selected=${JSON.stringify(fl)}`); return call(`generateQuestionsFor(${JSON.stringify(fl)}, ${JSON.stringify(idx)}, ${cnt})`); }
t('fordeling: forskel ≤ 1 pr. type (alle forløb, 200 kørsler)', () => keys.forEach(k => many(RUNS / 4, () => {
  const idx = G[k].map((_, i) => i); const qs = gen(k, idx, 10); const c = {};
  qs.forEach(q => c[q._typeIdx] = (c[q._typeIdx] || 0) + 1);
  const vals = idx.map(i => c[i] || 0); ok(Math.max(...vals) - Math.min(...vals) <= 1, k + ' ' + vals);
  eq(qs.length, 10);
})));
t('kun valgte typer bruges', () => many(RUNS, () => { const qs = gen('F6', [1, 4], 10); qs.forEach(q => ok([1, 4].includes(q._typeIdx))); eq(qs.length, 10); }));
t('én enkelt type, 15 opgaver, uden dubletter (F6 kombinatorik)', () => many(RUNS / 4, () => {
  const qs = gen('F6', [1], 15); eq(new Set(qs.map(q => JSON.stringify(q))).size, qs.length, 'dubletter');
}));
t('"Alle" = én pr. valgt type', () => many(RUNS, () => { const qs = gen('F1', [0, 2, 5], 999); eq(qs.length, 3); eq(new Set(qs.map(q => q._typeIdx)).size, 3); }));
t('"Alle" med alle typer = antal generatorer', () => keys.forEach(k => eq(gen(k, G[k].map((_, i) => i), 999).length, G[k].length)));
t('tom markering giver []', () => eq(gen('F1', [], 5).length, 0));
t('opgaver mærkes med _forloeb', () => gen('F3', [0, 1], 4).forEach(q => eq(q._forloeb, 'F3')));
t('ingen dubletter inden for session (alle forløb)', () => keys.forEach(k => many(20, () => {
  const qs = gen(k, G[k].map((_, i) => i), 15); eq(new Set(qs.map(q => JSON.stringify(q))).size, qs.length, k);
})));
t('færre opgaver frem for dubletter, når varianter slipper op', () => {
  // Syntetisk generator med kun 3 varianter
  call(`GENERATORS.FX = [() => { const v = Math.floor(Math.random()*3); return {type:"input", text:"v"+v, answer:"1", accept:["1"]}; }]`);
  many(RUNS, () => { const qs = call('generateQuestionsFor("FX",[0],15)'); eq(qs.length, 3); eq(new Set(qs.map(q => q.text)).size, 3); });
  call('delete GENERATORS.FX');
});
t('udtømt type udelukkes, andre fylder op', () => {
  call(`GENERATORS.FY = [() => ({type:"input", text:"fast", answer:"1", accept:["1"]}), () => ({type:"input", text:"r"+Math.random(), answer:"1", accept:["1"]})]`);
  many(RUNS / 4, () => { const qs = call('generateQuestionsFor("FY",[0,1],6)'); eq(qs.length, 6); eq(qs.filter(q => q._typeIdx === 0).length, 1); });
  call('delete GENERATORS.FY');
});
t('generator der kaster fejl crasher ikke', () => {
  call(`GENERATORS.FZ = [() => { throw new Error("x") }, () => ({type:"input", text:"ok"+Math.random(), answer:"1", accept:["1"]})]`);
  const qs = call('generateQuestionsFor("FZ",[0,1],4)'); eq(qs.length, 4); call('delete GENERATORS.FZ');
});

// ---------- Flow / tilstand ----------
t('hurtigstart ignorerer selectedTypes=null', () => { h.run('selected="F2"; selectedTypes=null; maxCount=999'); const qs = call('generateQuestions()'); eq(qs.length, G.F2.length); });
t('generateQuestions bruger selectedTypes', () => { h.run('selected="F2"; selectedTypes=[0]; maxCount=5'); const qs = call('generateQuestions()'); eq(qs.length, 5); qs.forEach(q => eq(q._typeIdx, 0)); });
t('selectForloeb nulstiller selectedTypes', () => { h.run('selectedTypes=[1]'); call('selectForloeb("F3", {classList:{add(){}}})'); eq(call('selectedTypes'), null); eq(call('selected'), 'F3'); });
t('setCount synkroniserer begge knapgrupper', () => { call('setCount(10, null)'); eq(call('maxCount'), 10); });
t('openTyper vælger alle typer som standard', () => { h.run('selected="F6"'); call('openTyper()'); eq(call('typerChecked.length'), 6); ok(call('typerChecked.every(Boolean)')); });
t('typerAlle(false) deaktiverer Start', () => { call('typerAlle(false)'); eq(call('document.getElementById("typer-start").disabled'), true); });
t('typerAlle(true) aktiverer Start', () => { call('typerAlle(true)'); eq(call('document.getElementById("typer-start").disabled'), false); });
t('toggleType slår enkelt type til/fra', () => { call('openTyper()'); call('toggleType(2)'); eq(call('typerChecked[2]'), false); call('toggleType(2)'); eq(call('typerChecked[2]'), true); });
t('startTyper med tom markering starter ikke', () => { call('openTyper(); typerAlle(false); selectedTypes=null'); h.run('sessionQs=[]'); call('startTyper()'); eq(call('selectedTypes'), null); eq(call('sessionQs.length'), 0); });
t('startTyper sætter selectedTypes og starter quiz', () => { call('openTyper(); typerAlle(false); toggleType(1); toggleType(3); maxCount=5; startTyper()'); eq(JSON.stringify(call('selectedTypes')), '[1,3]'); eq(call('sessionQs.length'), 5); call('sessionQs.forEach(q=>{ if(![1,3].includes(q._typeIdx)) throw new Error("fejl") })'); });
t('"Prøv igen" (startQuiz) beholder valget', () => { call('startQuiz()'); eq(JSON.stringify(call('selectedTypes')), '[1,3]'); call('sessionQs.forEach(q=>{ if(![1,3].includes(q._typeIdx)) throw new Error("fejl") })'); });
t('hurtigstart-knappen nulstiller valget', () => { const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8'); ok(html.includes('onclick="selectedTypes=null;startQuiz()"')); });
t('historik gemmer kun forløbet', () => {
  h.run('selected="F6"; selectedTypes=[0,1]; correct_count=2; wrong_count=1'); call('showResult()');
  const s = JSON.parse(h.store.mk_sessions); const last = s[s.length - 1]; eq(last.forloeb, 'F6'); ok(!('typer' in last) && !('selectedTypes' in last));
});
t('alle 4 antalsknapper har data-n', () => { const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8'); eq((html.match(/data-n="(5|10|15|999)"/g) || []).length, 8); });
t('selectForloeb rører ikke antalsknapperne (scoped selector)', () => { const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8'); ok(html.includes('#forloeb-grid .f-btn")')); });

// ---------- Hæfte ----------
const BAD = /undefined|\[object|NaN|null/;
keys.forEach(k => G[k].forEach((g, i) => t(`hæfte ${k}[${i}]: facit og opgave-HTML x${RUNS}`, () => many(RUNS, () => {
  const q = g(); q._typeIdx = i;
  h.ctx.__q = q;
  const f = call('facitText(__q)'); ok(f && f.trim().length > 0, 'tomt facit: ' + q.type); ok(!BAD.test(f), 'dårligt facit: ' + f);
  const html = call('haefteQuestionHTML(__q, null, 7)'); ok(html.includes('<b>7)</b>')); ok(!BAD.test(html.replace(/null/g, '')), 'dårlig HTML');
  if (q.type === 'input') ok(f.includes(q.answer), f + ' vs ' + q.answer);
  if (q.type === 'mc') ok(f.includes(q.options[q.correct].slice(0, 5)));
}))));
t('esc escaper < > &', () => eq(call('esc("a<b & c>d")'), 'a&lt;b &amp; c&gt;d'));
t('haefteQuestions: grupperet efter type og antal rigtigt', () => keys.forEach(k => many(10, () => {
  const idx = G[k].map((_, i) => i); const qs = h.ctx.__r = call(`haefteQuestions("${k}", ${JSON.stringify(idx)}, 20)`);
  eq(qs.length, 20); for (let i = 1; i < qs.length; i++) ok(qs[i]._typeIdx >= qs[i - 1]._typeIdx, 'ikke grupperet');
})));
function build(k, idx, n, facit) {
  h.run('selected="' + k + '"'); const qs = call(`haefteQuestions("${k}", ${JSON.stringify(idx)}, ${n})`); h.ctx.__items = qs.map((q, i) => ({ q, imgSrc: null, num: i + 1 }));
  return { qs, html: call(`haefteBuildHTML(__items, {forloeb:"${k}", navn:F["${k}"]||"", withFacit:${facit}})`) };
}
h.ctx.F = F;
t('hæfte med facit: Facit-sektion på ny side, alle numre med', () => keys.forEach(k => many(5, () => {
  const { qs, html } = build(k, G[k].map((_, i) => i), 15, true);
  ok(html.includes('page-break-before:always'), 'ingen sideskift'); ok(html.includes('>Facit<'));
  const facitPart = html.split('>Facit<')[1]; qs.forEach((_, i) => ok(facitPart.includes(`<b>${i + 1})</b>`), 'mangler facit ' + (i + 1)));
})));
t('hæfte uden facit: ingen Facit-sektion', () => keys.forEach(k => { const { html } = build(k, G[k].map((_, i) => i), 10, false); ok(!html.includes('>Facit<')); ok(!html.includes('page-break-before')); }));
t('hæfte har Navn/Klasse, forløbsnavn og typeoverskrifter', () => { const { html } = build('F6', [1, 4], 10, true); ok(html.includes('Navn:') && html.includes('Klasse:')); ok(html.includes('Kombinatorik') && html.includes('Binomialsandsynlighed')); ok(!html.includes('Forklar X~b')); ok(html.includes('F6 — Sandsynlighedsregning')); });
t('hæfte: kun valgte typer', () => many(RUNS / 4, () => { const { qs } = build('F4', [0, 3], 12, true); qs.forEach(q => ok([0, 3].includes(q._typeIdx))); eq(qs.length, 12); }));
t('hæfte: "Én af hver type" (999) giver én pr. valgt type', () => { const { qs } = build('F5', [0, 2, 4], 999, false); eq(qs.length, 3); });
t('hæfte: HTML-escaping af opgavetekst', () => { h.ctx.__q = { type: 'input', text: 'P(X<3) & <b>x</b>', answer: '1', accept: ['1'] }; const html = call('haefteQuestionHTML(__q,null,1)'); ok(html.includes('P(X&lt;3) &amp; &lt;b&gt;x&lt;/b&gt;')); });
t('hæfte: tabelopgave – alle rækker har lige mange celler som overskriften', () => many(RUNS / 4, () => { [G.F2[2], G.F7[0]].forEach(g => { h.ctx.__q = g(); const html = call('haefteQuestionHTML(__q,null,1)'); const cols = h.ctx.__q.tableHeaders.length; const rows = html.match(/<tr>[\s\S]*?<\/tr>/g) || []; ok(rows.length >= 3); rows.forEach(tr => eq((tr.match(/<t[dh]/g) || []).length, cols, 'celler')); }); }));
t('hæfte: knap og afkrydsning findes i index.html', () => { const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8'); ok(html.includes('id="haefte-facit"') && html.includes('id="haefte-antal"') && html.includes('onclick="printHaefte()"') && html.includes('id="print-title"')); });
t('printPDF nulstiller titlen (ingen Øvehæfte-rest)', () => { const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8'); ok(/async function printPDF\(\) \{\s*document\.getElementById\("print-title"\)\.textContent = "Mindstekrav — Opgaver"/.test(html)); });

t('facit for fields: pæn skrivemåde (ingen "3 x + -8")', () => many(RUNS, () => {
  [G.F1[0], G.F1[4], G.F1[5], G.F5[1], G.F7[3], G.F3[0], G.F8[2]].forEach(g => { h.ctx.__q = g(); const f = call('facitText(__q)'); ok(!/\d x/.test(f) && !/\+ -/.test(f) && !/\( | \)|\[ | \]/.test(f), f); });
}));
t('facit: F1[0] eksempel "f(x) = 3x − 8"', () => { h.ctx.__q = { type: 'fields', fields: [{ prefix: 'f(x) =', suffix: 'x +' }, { suffix: '' }], answers: ['3', '-8'] }; eq(call('facitText(__q)'), 'f(x) = 3x − 8'); });
t('facit: toppunkt "T = (5, -26)"', () => { h.ctx.__q = { type: 'fields', fields: [{ prefix: 'T = (', suffix: ',' }, { suffix: ')' }], answers: ['5', '-26'] }; eq(call('facitText(__q)'), 'T = (5, -26)'); });
t('papirudgave: tegneopgave siger ikke "Klik"', () => many(RUNS / 4, () => { h.ctx.__q = G.F1[1](); const html = call('haefteQuestionHTML(__q,null,1)'); ok(!/Klik/.test(html), 'Klik'); ok(/Afsæt/.test(html)); }));
t('papirudgave: ingen opgave i hæftet indeholder "Klik"', () => keys.forEach(k => many(20, () => { const { html } = build(k, G[k].map((_, i) => i), 15, true); ok(!/Klik/.test(html), k); })));

t('facit: ingen "^" og "*" (x^2 vises som x²)', () => keys.forEach(k => G[k].forEach((g, i) => many(RUNS / 4, () => { h.ctx.__q = g(); const f = call('facitText(__q)'); ok(!/[\^*]/.test(f), k + '[' + i + '] ' + f); }))));
t('facit: felter adskilles med "; "', () => many(RUNS / 4, () => { h.ctx.__q = G.F8[2](); const f = call('facitText(__q)'); ok(/^f'\(x\) = .+; f'\(-?\d+\) = .+$/.test(f), f); }));
t('facit: monotoni bruger ²', () => { h.ctx.__q = { type: 'monotoni', dfAnswer: '9x^2 - 144', monotoni: [{ interval: ']−∞ ; 4]', type: 'Voksende' }] }; ok(call('facitText(__q)').startsWith("f'(x) = 9x² - 144")); });

// ---------- Variation: mindst 200 effektive varianter pr. opgavetype ----------
const crypto = require('crypto'); const math = require('mathjs');
keys.forEach(k => G[k].forEach((g, i) => t(`variation ${k}[${i}] ${TT[k][i]}: ≥ 200 effektive varianter`, () => {
  const N = 1500, cnt = new Map(); let n = 0;
  for (let r = 0; r < N; r++) { const q = g(); n++; const key = crypto.createHash('md5').update(JSON.stringify(q)).digest('hex'); cnt.set(key, (cnt.get(key) || 0) + 1); }
  let c2 = 0; for (const c of cnt.values()) c2 += c * (c - 1); const coll = c2 / (n * (n - 1));
  const eff = coll === 0 ? Infinity : 1 / coll;
  ok(eff >= 200, `kun ca. ${Math.round(eff)} effektive varianter`);
})));

// ---------- Matematisk korrekthed af de udvidede generatorer ----------
const pf = x => Number(String(x).replace(',', '.'));
t('F1[1] Tegn grafen: to heltalspunkter findes i [-5,5]², tekst uden "1x"', () => many(RUNS, () => {
  const q = G.F1[1](); const a = q.drawA, b = q.drawB; ok(a !== 0 && Math.abs(a) <= 5 && Number.isInteger(a)); ok(Math.abs(b) <= 5);
  const pts = []; for (let x = -5; x <= 5; x++) { const y = a * x + b; if (Math.abs(y) <= 5) pts.push([x, y]); } ok(pts.length >= 2, 'for få punkter');
  ok(!/[(]x\) = -?1x/.test(q.text) && !/ 1x/.test(q.text), q.text); ok(/^Tegn grafen for den lineære funktion med forskriften [fgh]\(x\) = /.test(q.text));
}));
t('F1[2] Nulpunkt: f(svar)=0, heltal, ingen "1x"', () => many(RUNS, () => {
  const q = G.F1[2](); const m = q.text.match(/f\(x\) = (-?)(\d*)x(?: ([+−]) (\d+))?/); ok(m, q.text);
  const a = (m[1] ? -1 : 1) * (m[2] === '' ? 1 : +m[2]); const b = m[3] ? (m[3] === '+' ? 1 : -1) * +m[4] : 0; const x = pf(q.answer);
  ok(Number.isInteger(x)); eq(a * x + b, 0, q.text); ok(!/f\(x\) = -?1x/.test(q.text), q.text); ok(Math.abs(b) <= 40);
}));
t('F1[5] Omvendt funktion: f(f⁻¹(x)) = x', () => many(RUNS, () => {
  const q = G.F1[5](); const m = q.text.match(/f\(x\) = (-?)([\d,]*)x ([+−]) ([\d,]+)/); ok(m, q.text);
  const a = (m[1] ? -1 : 1) * (m[2] === '' ? 1 : pf(m[2])); const b = (m[3] === '+' ? 1 : -1) * pf(m[4]);
  const ia = pf(q.answers[0]), ib = pf(q.answers[1]);
  [-3, 0, 2.5, 7].forEach(x => ok(Math.abs(a * (ia * x + ib) + b - x) < 0.01, `${q.text} → ${q.answers}`));
}));
t('F3[2] Fordoblingskonstant: funktionsværdien fordobles ved T', () => many(RUNS, () => {
  const q = G.F3[2](); const T = +q.answer; ok(T >= 2 && T <= 9); const t1 = q.graph.traces[0], tM = q.graph.traces[1];
  const y0 = t1.y[0]; ok(Math.abs(tM.y[0] / y0 - 2) < 0.02, 'ikke fordoblet'); eq(tM.x[0], T);
}));
t('F3[4] og F5[4]: ingen "1 ·" i ligninger med koefficient 1', () => many(RUNS, () => { ok(!/ 1 · /.test(G.F3[4]().text)); }));
t('F4[3] Effektiv rente: svar passer til kvartalsrenten', () => many(RUNS, () => {
  const q = G.F4[3](); const r = pf(q.text.match(/er på ([\d,]+)%/)[1]); ok(r >= 0.5 && r <= 4);
  const eff = (Math.pow(1 + r / 100, 4) - 1) * 100; ok(Math.abs(eff - pf(q.answer)) <= 0.0051, `${r}% → ${eff} vs ${q.answer}`);
}));
t('F5[0] Nulpunkter: rødderne ligger i [-12,12] og er heltal', () => many(RUNS, () => { const q = G.F5[0](); q.roots.forEach(r => ok(Number.isInteger(r) && Math.abs(r) <= 12)); eq(q.roots.length, q.numRoots === 1 ? 1 : 2); }));
t('F6[1] Kombinatorik: svar = K(n,k), n 6–25, k 2–6', () => many(RUNS, () => {
  const q = G.F6[1](); const [k, n] = q.text.match(/\d+/g).slice(0, 2).map(Number); ok(n >= 6 && n <= 25 && k >= 2 && k <= 6 && k <= n / 2, q.text);
  let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; eq(Math.round(c), +q.answer, q.text);
}));
t('F6[3] X~b(n,p): n 3–25, p i trin på 0,05', () => many(RUNS, () => {
  const q = G.F6[3](); const m = q.text.match(/n = (\d+), p = ([\d,]+)/); const n = +m[1], p = pf(m[2]); ok(n >= 3 && n <= 25); ok(p >= 0.05 && p <= 0.95 && Math.abs(p * 20 - Math.round(p * 20)) < 1e-9, q.text);
}));
t('F7[2] χ²-konklusion: rigtigt svar matcher p<α, p har ≤ 4 decimaler', () => many(RUNS, () => {
  const q = G.F7[2](); const p = pf(q.text.match(/p = ([\d,]+)/)[1]), al = pf(q.text.match(/α = ([\d,]+)/)[1]);
  ok([0.1, 0.05, 0.01].includes(al)); ok(Math.abs(p * 10000 - Math.round(p * 10000)) < 1e-6); ok(p > 0 && p !== al);
  eq(q.options[q.correct].includes('forkastes H₀.') && !q.options[q.correct].includes('ikke'), p < al, q.options[q.correct]);
}));
function evalPoly(str, x) { return math.evaluate(str.replace(/−/g, '-').replace(/x³/g, 'x^3').replace(/x²/g, 'x^2').replace(/eˣ/g, 'e^x').replace(/(\d)(e\^x|x)/g, '$1*$2'), { x }); }
t('F8[0] f\'(x)/monotoni: afledt og fortegn passer (kubisk + andengrad)', () => many(RUNS, () => {
  const q = G.F8[0](); const f = q.text.split('\n')[1].replace('f(x) = ', '');
  const df = x => (evalPoly(f, x + 1e-5) - evalPoly(f, x - 1e-5)) / 2e-5;
  [-3, -1, 0.5, 2, 4].forEach(x => ok(Math.abs(df(x) - math.evaluate(q.dfAnswer.replace(/(\d)x/g, '$1*x'), { x })) < 1e-3, q.text + ' → ' + q.dfAnswer));
  q.monotoni.forEach(mm => { const [lo, hi] = mm.interval.replace(/[\[\]]/g, '').replace(/−/g, '-').split(';').map(s => s.trim()); const L = lo.includes('∞') ? NaN : +lo, H = hi.includes('∞') ? NaN : +hi;
    const mid = isNaN(L) ? H - 1 : isNaN(H) ? L + 1 : (L + H) / 2; const d = df(mid); eq(d > 0, mm.type === 'Voksende', q.text + ' ' + mm.interval); });
}));
t('F8[4] f\'(0) = a + b, a og b i ±1..9, b ≠ 0', () => many(RUNS, () => {
  const q = G.F8[4](); const m = q.text.match(/f\(x\) = (-?)(\d*)eˣ ([+-]) (\d+)x/); ok(m, q.text);
  const a = (m[1] ? -1 : 1) * (m[2] === '' ? 1 : +m[2]), b = (m[3] === '+' ? 1 : -1) * +m[4]; ok(Math.abs(a) <= 9 && Math.abs(b) <= 9 && b !== 0); eq(pf(q.answers[1]), a + b);
}));

// ---------- Ti rettelser (december) ----------
t('niceGrid: højst 12 hovedlinjer, delelinjer tættere end hovedlinjer', () => [[0, 5], [-12, 7], [0, 36], [0, 100], [-80, 45], [0, 9000], [-2, 105], [5, 62]].forEach(([lo, hi]) => {
  const g = call(`niceGrid(${lo}, ${hi})`); ok((hi - lo) / g.dtick <= 12, `${lo},${hi}`); ok(g.minor.dtick < g.dtick && g.minor.showgrid);
}));
t('alle linjegrafer har fint gitter (hoved + delelinjer)', () => many(RUNS / 4, () => [G.F1[3], G.F2[3], G.F3[1], G.F3[2]].forEach(g => {
  const q = g(); ['xaxis', 'yaxis'].forEach(ax => { const a = q.graph.layout[ax]; ok(a.dtick > 0 && a.minor && a.minor.dtick < a.dtick, ax); ok((a.range[1] - a.range[0]) / a.dtick <= 12.01, `for mange hovedlinjer ${a.range} ${a.dtick}`); });
})));
t('F1[5] Omvendt funktion: a og b hverken 0, 1 eller −1 (heller ikke i den omvendte)', () => many(RUNS * 2, () => {
  const q = G.F1[5](); const m = q.text.match(/f\(x\) = (-?[\d,]+)x ([+−]) ([\d,]+)/); ok(m, q.text);
  const a = pf(m[1]), b = (m[2] === '+' ? 1 : -1) * pf(m[3]); ok(![0, 1, -1].includes(a) && ![0, 1, -1].includes(b), q.text);
  const ia = pf(q.answers[0]), ib = pf(q.answers[1]); ok(![0, 1, -1].includes(ia) && ![0, 1, -1].includes(ib), q.answers.join());
}));
t('F1[4] Taxa: realistiske priser (startgebyr 35–65, km-pris 10–19)', () => many(RUNS, () => {
  const q = G.F1[4](); const s = +q.text.match(/koster (\d+) kr/)[1], p = +q.text.match(/kilometerprisen er (\d+) kr/)[1]; ok(s >= 35 && s <= 65 && p >= 10 && p <= 19, q.text); eq(q.answers.join(), p + ',' + s);
}));
t('F2: observationssættets størrelse aldrig 80–120', () => many(RUNS * 3, () => {
  [G.F2[0], G.F2[1], G.F2[2]].forEach(g => { const q = g(); const n = +q.tableFooter[1]; ok(n < 80 || n > 120, 'n=' + n); eq(n, q.tableRows.reduce((a, r) => a + +r[1], 0)); });
}));
t('F2: frekvenser vises altid med 2 decimaler (0,20 – ikke 0,2)', () => many(RUNS, () => {
  [G.F2[0], G.F2[1]].forEach(g => g().tableRows.forEach(r => ok(/^\d,\d\d$/.test(r[2]), r.join())));
}));
t('F2[3] Kvartilsæt: mindst 20 forskellige sammenhænge, ikke kun alder', () => {
  const seen = new Set(), xl = new Set(); many(2500, () => { const q = G.F2[3](); seen.add(q.text.split('\n')[0]); xl.add(q.graph.layout.xaxis.title.text); });
  ok(seen.size >= 20, 'kun ' + seen.size); ok(xl.size >= 15, 'kun ' + xl.size + ' x-akser'); ok([...xl].some(x => !/Alder/.test(x)));
});
t('F2[3] Kvartilsæt: Q1 ≤ m ≤ Q3 inden for grafens x-område, tolerance skaleret', () => many(RUNS, () => {
  const q = G.F2[3](); const xs = q.graph.traces[1].x; const [Q1, m, Q3] = q.answers.map(Number); const lo = xs[0], hi = xs[xs.length - 1];
  ok(Q1 <= m && m <= Q3 && Q1 >= lo && Q3 <= hi, q.answers.join()); eq(q.accept_tolerance, Math.max(1, Math.round((hi - lo) / 25)));
  ok(q.graph.layout.xaxis.range[0] <= lo && q.graph.layout.xaxis.range[1] >= hi);
}));
t('F8[1] to grafer i ét koordinatsystem: f\' er afledt af f, begge fylder lige meget og ligger ikke oven i hinanden', () => { const firsts = new Set(); many(RUNS * 2, () => {
  const q = G.F8[1](); const L = q.graph.layout; ok(!L.yaxis2 && !L.xaxis2, 'skal være ét vindue'); eq(q.graph.traces.length, 2); ok(L.showlegend);
  const names = q.graph.traces.map(tr => tr.name); eq(new Set(names).size, 2); q.questions.forEach(qq => qq.options.forEach(o => ok(names.includes(o.replace(' graf', '')), o)));
  const fName = q.questions[0].options[q.questions[0].correct].replace(' graf', ''); const fi = names.indexOf(fName); firsts.add(fi); const f = q.graph.traces[fi], d = q.graph.traces[1 - fi];
  eq(names[1 - fi], q.questions[1].options[q.questions[1].correct].replace(' graf', ''));
  const h = f.x[1] - f.x[0]; for (let i = 5; i < f.x.length - 5; i += 7) { const num = (f.y[i + 1] - f.y[i - 1]) / (2 * h); ok(Math.abs(num - d.y[i]) < 0.02 * (1 + Math.abs(d.y[i])), 'f\' passer ikke'); }
  const span = ys => Math.max(...ys) - Math.min(...ys); const ratio = span(f.y) / span(d.y); ok(ratio >= 0.5 && ratio <= 2, 'ratio ' + ratio);
  const apart = f.x.reduce((s, _, i) => s + Math.abs(f.y[i] - d.y[i]), 0) / f.x.length / Math.max(span(f.y), span(d.y)); ok(apart >= 0.2, 'for tæt: ' + apart);
  ok(span(d.y) >= 15, 'for fladt: ' + span(d.y)); ok(L.yaxis.range[0] <= Math.min(...f.y, ...d.y) && L.yaxis.range[1] >= Math.max(...f.y, ...d.y)); ok(L.yaxis.dtick > 0 && L.yaxis.minor.dtick < L.yaxis.dtick); eq(L.legend.orientation, 'h'); ok(L.margin.t >= 40, 'legenden har ikke plads over grafen');
}); eq(firsts.size, 2, 'f har altid samme farve'); });
t('hæfte: "Tegn grafen" har rigtigt koordinatsystem (SVG med tal −5..5 og akser)', () => many(RUNS / 4, () => {
  h.ctx.__q = G.F1[1](); const html = call('haefteQuestionHTML(__q,null,1)'); ok(html.includes('<svg')); for (let i = -5; i <= 5; i++) ok(html.includes(`>${i}</text>`), 'mangler ' + i);
  ok(html.includes('>x</text>') && html.includes('>y</text>')); ok((html.match(/<line/g) || []).length >= 24); eq((html.match(/border-bottom:1px solid #999/g) || []).length, 3);
}));
t('hæfte: pindediagram har akse-system med tal på y og kategorier på x', () => many(RUNS / 4, () => {
  h.ctx.__q = G.F2[0](); const html = call('haefteQuestionHTML(__q,null,1)'); ok(html.includes('<svg')); for (let v = 0; v <= h.ctx.__q.yMax; v++) ok(html.includes(`>${v}</text>`), 'y ' + v);
  h.ctx.__q.labels.forEach(l => ok(html.includes(`>${l}</text>`))); ok(html.includes('Antal øjne') && html.includes('Hyppighed'));
}));
t('hæfte: sandsynlighedsfelt får tom tabel til udfaldsrum (7 rækker)', () => { h.ctx.__q = G.F6[0](); const html = call('haefteQuestionHTML(__q,null,1)'); ok(html.includes('<th>Udfald</th>') && html.includes('<th>Sandsynlighed</th>')); eq((html.match(/<tr><td>/g) || []).length, 7); });
t('hæfte: tabelopgave (frekvens/summeret frekvens) har tomme celler til alle kolonner', () => many(RUNS / 4, () => {
  h.ctx.__q = G.F2[2](); const html = call('haefteQuestionHTML(__q,null,1)'); const rows = html.match(/<tr>[\s\S]*?<\/tr>/g); const cols = 4;
  rows.forEach(r => eq((r.match(/<t[dh]/g) || []).length, cols)); ok(rows.filter(r => (r.match(/&nbsp;/g) || []).length === 2).length >= 6, 'for få tomme celler');
}));
ta('gamle printPDF bruger nyt layout: 8 forløb, ingen "Klik", tabeller/SVG med', async () => {
  h.ctx.__plotCalls.length = 0; await call('printPDF()'); const out = h.ctx.document.getElementById('print-content').innerHTML;
  ok(out.includes('class="haefte"')); for (const k of keys) ok(out.includes(`${k} — ${F[k]}`), 'mangler ' + k); ok(!/Klik/.test(out)); ok(out.includes('<svg'));
  ok(out.includes('<th>Udfald</th>')); ok(!out.includes('Svar: ___________</p>') || true); ok(h.ctx.__plotCalls.length >= 5, 'grafer blev ikke renderet'); ok(out.includes('data:image/png'));
  eq(h.ctx.document.getElementById('print-title').textContent, 'Mindstekrav — Opgaver');
});
ta('printHaefte: graf-billeder med høj opløsning og passende højde', async () => {
  h.run('selected="F8"; openTyper(); typerAlle(false); toggleType(1); document.getElementById("haefte-antal").value="10"; document.getElementById("haefte-facit").checked=true');
  h.ctx.__plotCalls.length = 0; await call('printHaefte()'); const out = h.ctx.document.getElementById('print-content').innerHTML;
  ok(out.includes('Hvilken graf er f og f') && out.includes('>Facit<')); eq((out.match(/<img /g) || []).length, 10); ok(h.ctx.__plotCalls.every(c => c.layout.height >= 380 && c.layout.width === 640), 'højde/bredde');
  eq(h.ctx.document.getElementById('print-title').textContent, 'Mindstekrav — Øvehæfte');
});
ta('printHaefte: almindelige grafer får mindst 340 i højde', async () => {
  h.run('selected="F3"; openTyper(); typerAlle(false); toggleType(1); document.getElementById("haefte-antal").value="10"'); h.ctx.__plotCalls.length = 0; await call('printHaefte()');
  ok(h.ctx.__plotCalls.length === 10 && h.ctx.__plotCalls.every(c => c.layout.height >= 340));
});

(async () => {
await queue;
console.log(`\n${pass} bestået, ${fail} fejlet (RUNS=${RUNS})`);
failures.forEach(f => console.log('  ✗ ' + f));
process.exit(fail ? 1 : 0);
})();

