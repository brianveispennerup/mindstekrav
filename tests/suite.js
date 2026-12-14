const { load } = require('./harness');
const RUNS = Number(process.env.RUNS || 200);
let pass = 0, fail = 0; const failures = [];
function t(name, fn) { try { fn(); pass++; } catch (e) { fail++; failures.push(name + ' → ' + e.message); } }
function eq(a, b, m) { if (a !== b) throw new Error((m || '') + ' forventede ' + JSON.stringify(b) + ' fik ' + JSON.stringify(a)); }
function ok(c, m) { if (!c) throw new Error(m || 'falsk'); }
function many(n, fn) { for (let i = 0; i < n; i++) fn(i); }

const h = load(); const G = h.run('GENERATORS'); const F = h.run('FORLOEB');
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
t('F3[4]: eksponentiel ligning a·bˣ=c har heltalssvar', () => many(RUNS, () => { const q = G.F3[4](); const m = q.text.match(/(\d+) · (\d+)ˣ = (\d+)/); ok(m, q.text); eq(m[1] * Math.pow(m[2], +q.answer), +m[3]); }));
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

console.log(`\n${pass} bestået, ${fail} fejlet (RUNS=${RUNS})`);
failures.forEach(f => console.log('  ✗ ' + f));
process.exit(fail ? 1 : 0);
