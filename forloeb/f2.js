// F3 — Deskriptiv statistik
// Frekvens med altid 2 decimaler og komma (0,20 – ikke 0,2)
function fmt2(x) { return (Math.round(x * 100) / 100).toFixed(2).replace('.', ','); }

GENERATORS.F2 = [

  // 1. Lav pindediagram — træk søjler op
  () => {
    const vals = [1, 2, 3, 4, 5, 6];
    const hyps = Array.from({ length: 6 }, () => rnd(3, 13)); // n højst 78 (aldrig 80–120)
    const tot = hyps.reduce((a, b) => a + b, 0);
    const freqs = hyps.map(h => fmt2(h / tot));
    return {
      type: "pinde",
      text: `Nedenstående tabel viser fordelingen af "antal øjne" ved ${tot} kast med en terning.\nLav et pindediagram over fordelingen ved at trække søjlerne op.`,
      tableHeaders: ["Antal øjne", "Hyppighed", "Frekvens"],
      tableRows: vals.map((v, i) => [String(v), String(hyps[i]), freqs[i]]),
      tableFooter: ["I alt", String(tot), "1,00"],
      labels: vals,
      answers: hyps,
      yMax: Math.max(...hyps) + 3,
      link: "https://laerebogimatematik1hhx.systime.dk/?id=269#c2096",
      explanation: `Søjlernes højde svarer til hyppigheden for hvert antal øjne.`
    };
  },

  // 2. Typetal og gennemsnit — tabel + fields
  () => {
    const vals = [1, 2, 3, 4, 5, 6];
    const n = rnd(15, 30);
    // Sikr præcis ét typetal
    let hyps;
    do {
      hyps = Array.from({ length: 6 }, () => rnd(1, Math.floor(n / 3)));
      const typIdx2 = rnd(0, 5);
      hyps[typIdx2] = Math.max(...hyps) + rnd(1, 3);
    } while (hyps.filter(h => h === Math.max(...hyps)).length !== 1);
    const tot = hyps.reduce((a, b) => a + b, 0);
    const typIdx = hyps.indexOf(Math.max(...hyps));
    const typtal = vals[typIdx];
    const mean = Math.round(vals.reduce((s, v, i) => s + v * hyps[i], 0) / tot * 100) / 100;
    const freqs = hyps.map(h => fmt2(h / tot));
    return {
      type: "fields",
      text: `Nedenstående tabel viser hyppighed og frekvens for ${tot} kast med en terning.\nBestem typetal og gennemsnit.`,
      tableHeaders: ["Antal øjne", "Hyppighed", "Frekvens"],
      tableRows: vals.map((v, i) => [String(v), String(hyps[i]), freqs[i]]),
      tableFooter: ["I alt", String(tot), "1,00"],
      fields: [
        { prefix: "Typetal =", suffix: "" },
        { prefix: "Gennemsnit =", suffix: "" }
      ],
      answers: [String(typtal), fmt(mean)],
      link: "https://laerebogimatematik1hhx.systime.dk/?id=270",
      explanation: `Typetal = ${typtal} (hyppighed ${hyps[typIdx]} er højest). Gennemsnit = ${fmt(mean)}.`
    };
  },

  // 3. Frekvenser og summerede frekvenser — tabel med inputs
  () => {
    const charLabels = ['-3', '00', '02', '4', '7', '10', '12'];
    const hyps = [0, rnd(1, 3), rnd(3, 7), rnd(3, 7), rnd(5, 10), rnd(3, 6), rnd(1, 3)];
    const tot = hyps.reduce((a, b) => a + b, 0);
    const freqs = hyps.map(h => Math.round(h / tot * 100) / 100);
    let cumFreqs = [];
    let cum = 0;
    freqs.forEach((f, i) => {
      cum = Math.round((cum + f) * 100) / 100;
      cumFreqs.push(i === freqs.length - 1 ? 1 : cum);
    });
    return {
      type: "table",
      text: `Nedenstående tabel viser fordelingen af karakterer til en eksamen for ${tot} elever.\nBeregn frekvenserne og de summerede frekvenser.`,
      tableHeaders: ["Karakter", "Hyppighed", "Frekvens", "Summeret frekvens"],
      tableRows: charLabels.map((c, i) => [c, String(hyps[i])]),
      tableFooter: ["I alt", String(tot), "1,00", ""],
      inputCols: [2, 3], // kolonner der skal udfyldes
      answers: charLabels.map((_, i) => [fmt(freqs[i]), fmt(cumFreqs[i])]),
      link: "https://laerebogimatematik1hhx.systime.dk/?id=268",
      explanation: `Frekvens = hyppighed / total. Summeret frekvens = sum af frekvenser t.o.m. rækken.`
    };
  },

  // 4. Aflæs kvartilsæt — graf uden røde linjer, fields Q1, m, Q3
  () => {
    // 24 forskellige sammenhænge med realistiske værdier — heltal på x-aksen
    const contexts = [
      { s: "aldersfordelingen af dagpengemodtagere i Danmark", xl: "Alder (år)", xs: [10, 20, 25, 30, 35, 40, 50, 60] },
      { s: "kropshøjden for 18-årige drenge", xl: "Højde (cm)", xs: [155, 163, 168, 172, 176, 180, 186, 198] },
      { s: "alderen på kvinder, når de får deres første barn", xl: "Alder (år)", xs: [16, 20, 23, 25, 27, 29, 32, 40] },
      { s: "den månedlige husleje for studerende, der bor på kollegium", xl: "Husleje (kr.)", xs: [1500, 2000, 2500, 3000, 3500, 4000, 4800, 6500] },
      { s: "elevers daglige skærmtid", xl: "Skærmtid (minutter)", xs: [30, 60, 90, 120, 180, 240, 360, 600] },
      { s: "ventetiden på en skadestue", xl: "Ventetid (minutter)", xs: [0, 15, 30, 45, 60, 90, 120, 240] },
      { s: "pendleres daglige kørselsafstand til arbejde", xl: "Afstand (km)", xs: [0, 5, 10, 15, 20, 30, 45, 90] },
      { s: "årslønnen for ansatte i en virksomhed", xl: "Årsløn (1000 kr.)", xs: [250, 300, 350, 400, 450, 500, 600, 900] },
      { s: "levetiden for en bestemt type LED-pære", xl: "Levetid (timer)", xs: [5000, 10000, 15000, 20000, 25000, 30000, 35000, 45000] },
      { s: "sluttiderne i et marathonløb", xl: "Sluttid (minutter)", xs: [150, 180, 200, 220, 240, 260, 290, 340] },
      { s: "fødselsvægten for nyfødte børn", xl: "Vægt (gram)", xs: [2000, 2600, 3000, 3300, 3600, 3900, 4300, 5000] },
      { s: "antal point i en matematikprøve", xl: "Antal point", xs: [10, 30, 40, 50, 60, 70, 80, 100] },
      { s: "priserne på brugte biler på et bilmarked", xl: "Pris (1000 kr.)", xs: [20, 40, 60, 80, 100, 150, 200, 350] },
      { s: "alderen på medlemmerne i en idrætsforening", xl: "Alder (år)", xs: [6, 12, 18, 25, 35, 45, 60, 80] },
      { s: "hvor mange år personer har boet i deres nuværende bolig", xl: "Antal år", xs: [0, 2, 4, 6, 10, 15, 25, 50] },
      { s: "antal sms'er, elever sender på en dag", xl: "Antal sms'er", xs: [0, 5, 10, 20, 30, 50, 80, 150] },
      { s: "starlønnen for nyuddannede", xl: "Løn (1000 kr. pr. måned)", xs: [24, 27, 29, 31, 33, 35, 39, 48] },
      { s: "elevers rejsetid til skole", xl: "Rejsetid (minutter)", xs: [0, 5, 10, 15, 20, 30, 45, 90] },
      { s: "alderen på biografgæster", xl: "Alder (år)", xs: [6, 12, 16, 20, 25, 32, 45, 65] },
      { s: "den tid, elever bruger på lektier på en hverdag", xl: "Tid (minutter)", xs: [0, 15, 30, 45, 60, 90, 120, 240] },
      { s: "højden af 10-årige børn", xl: "Højde (cm)", xs: [120, 127, 131, 135, 139, 143, 148, 158] },
      { s: "antal solgte billetter pr. koncert i en sæson", xl: "Antal billetter", xs: [200, 400, 600, 800, 1000, 1500, 2500, 5000] },
      { s: "hvor længe kunderne træner pr. besøg i et fitnesscenter", xl: "Træningstid (minutter)", xs: [15, 30, 40, 50, 60, 75, 90, 150] },
      { s: "kundernes ventetid ved kassen i et supermarked", xl: "Ventetid (sekunder)", xs: [0, 30, 60, 90, 120, 180, 300, 600] }
    ];
    const ctx = contexts[rnd(0, contexts.length - 1)];
    const ages = ctx.xs;
    const cf = [rnd(0, 5), rnd(10, 20), rnd(25, 35), rnd(45, 58), rnd(65, 75), rnd(80, 88), rnd(95, 98), 100];
    const span = ages[ages.length - 1] - ages[0];
    const pad = span * 0.04;
    const xLo = Math.floor(ages[0] - pad), xHi = Math.ceil(ages[ages.length - 1] + pad);

    // Interpolér mange punkter
    const denseX = [], denseY = [];
    for (let i = 0; i < ages.length - 1; i++) {
      const steps = 50;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        denseX.push(Math.round((ages[i] + t * (ages[i+1] - ages[i])) * 10) / 10);
        denseY.push(Math.round((cf[i] + t * (cf[i+1] - cf[i])) * 10) / 10);
      }
    }
    denseX.push(ages[ages.length-1]);
    denseY.push(cf[cf.length-1]);

    // Læs kvartiler fra de interpolerede punkter
    function readQ(p) {
      let i = 0;
      while (i < denseY.length - 1 && denseY[i] < p) i++;
      return Math.round(denseX[i]);
    }
    const Q1 = readQ(25), Q2 = readQ(50), Q3 = readQ(75);

    const t1 = {
      x: denseX, y: denseY,
      mode: 'lines',
      line: { color: '#185FA5', width: 2.5 },
      hovertemplate: ctx.xl + ': %{x}<br>Summeret frekvens: %{y}%<extra></extra>'
    };
    const t2 = {
      x: ages, y: cf,
      mode: 'markers',
      marker: { color: '#185FA5', size: 7 },
      hoverinfo: 'skip', showlegend: false
    };
    const layout = Object.assign({}, PLOTLY_LAYOUT_BASE, {
      xaxis: Object.assign({}, PLOTLY_LAYOUT_BASE.xaxis, niceGrid(xLo, xHi), { range: [xLo, xHi], gridcolor: '#d5d5cb', title: { text: ctx.xl } }),
      yaxis: Object.assign({}, PLOTLY_LAYOUT_BASE.yaxis, { range: [-2, 105], dtick: 10, gridcolor: '#d5d5cb', minor: { dtick: 5, showgrid: true, gridcolor: '#efefe9' }, title: { text: 'Summeret frekvens i %' } }),
      hovermode: 'x',
      hoverlabel: { bgcolor: '#fff', bordercolor: '#185FA5', font: { size: 13, color: '#111' } }
    });
    const graph = makePlotSpec([t1, t2], layout);
    return {
      type: "fields",
      text: `Nedenstående graf viser ${ctx.s}.\nAflæs kvartilsættet ud fra figuren og fortolk dette.`,
      graph,
      fields: [
        { prefix: "Q₁ =", suffix: "" },
        { prefix: "m =", suffix: "" },
        { prefix: "Q₃ =", suffix: "" }
      ],
      answers: [String(Q1), String(Q2), String(Q3)],
      accept_tolerance: Math.max(1, Math.round(span / 25)),
      showQuartileLines: true,
      link: "https://laerebogimatematik1hhx.systime.dk/?id=275#c2245",
      explanation: `Aflæs ved 25%, 50% og 75% på y-aksen. Q₁ = ${Q1}, m = ${Q2} (median), Q₃ = ${Q3}.`
    };
  },

];
