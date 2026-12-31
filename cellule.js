'use strict';

// Le cellule: movimento, disegno (WebGL 2) ed etichette.
// app.js usa solo Cellule.disponi(), Cellule.aggiornaTimer(), Cellule.mostra(), Cellule.nascondi() e Cellule.aOgniFotogramma().
const Cellule = (() => {
  const MAX = 160;              // cellule disegnabili insieme sullo schermo
  const RAGGIO =52;            // raggio minimo, in pixel, di un'attività poco importante
  const RIEMPIMENTO = 0.6;      // quota dell'area occupata con un solo gruppo
  const RIEMPIMENTO_GRUPPI = 0.5;  // con più gruppi serve spazio per separarli
  const RIEMPIMENTO_MASSIMO = 0.66; // oltre, la pagina scorre
  const DISTANZA = 32;          // spazio tra bolle di categorie diverse, in pixel
  const CONTATTO = 0.86;        // sotto 1 le cellule si schiacciano e formano pareti piatte
  const PASSI_PIENI = 0.4;      // bollicine dei passi: 0 trasparenti, 1 piene
  const OMBRA = 1;              // intensità dell'ombra colorata: 0 la spegne
  const RIFLESSO = 0.75;        // intensità del riflesso: 0 lo spegne, 1.5 lo raddoppia
  // Posto delle bollicine nella bolla, in frazioni del raggio: [x, y, raggio]. In alto resta il titolo.
  // Il primo passo è il più grande, poi via via più piccoli
  const POSTI = [[],
    [[0, .40, .38]],
    [[-0.24, 0.45, 0.43], [0.54, 0.32, 0.31]],
    [[-0.42, 0.38, 0.36], [0.26, 0.59, 0.3], [0.68, 0.2, 0.23]],
    [[-0.52, 0.33, 0.32], [0.04, 0.66, 0.28], [0.39, 0.24, 0.23], [0.76, -0.04, 0.18]],
    [[-0.54, 0.31, 0.3], [-0.04, 0.67, 0.27], [0.6, 0.37, 0.23], [0.16, 0.21, 0.2], [0.74, -0.04, 0.16]],
    [[-0.57, 0.3, 0.29], [-0.09, 0.67, 0.27], [0.64, 0.26, 0.24], [0.16, 0.22, 0.21], [0.4, 0.65, 0.18], [0.78, -0.14, 0.15]]];
  const POSTI_MAX = 6;
  // Bolle decorative: piccole, senza testo, riempiono lo spazio finché le attività sono poche
  const DECORATIVE = 90;        // quante al massimo, su uno schermo grande
  const DECORATIVE_FINO_A = 25; // con questo numero di attività sono sparite tutte
  const DECORATIVE_RAGGI = [20, 100];  // dalla più piccola alla più grande, in pixel
  const DECORATIVE_PICCOLE = 5;      // 1 misure tutte ugualmente probabili; più è alto, più ce ne sono di piccole
  const DECORATIVE_LIBERE = 0.7;     // quante fluttuano da sole, da 0 a 1; le altre formano gruppetti
  const DECORATIVE_TENUI = 0.65;     // quanto il colore va verso lo sfondo: 0 pieno, 1 invisibile
  const DECORATIVE_MEMBRANA = 7;     // spessore della membrana che unisce quelle di colore simile
  const DECORATIVE_CONTATTO = 10;    // spessore della membrana: a questa distanza toccano le bolle vere
  // Bolle sfuocate: grandi e lontane, dietro a tutto il resto
  const SFOCATE = 0.75;              // quanto si vedono: 0 le spegne, 1 colore pieno
  const SFOCATE_QUANTE = 12;
  const SFOCATE_RAGGI = [0.05, 0.17]; // dalla più piccola alla più grande, rispetto allo schermo
  const SFOCATE_MOVIMENTO = 1;       // 0 ferme, 2 il doppio più veloci
  const SATURAZIONE_TOCCO = 1.15;    // colori più accesi su telefoni e tablet, dove sembrano sbiaditi: 1 come sul computer
  const CORPO_MINIMO = 12;      // carattere più piccolo, in pixel

  const area = document.getElementById('area');
  const tela = document.getElementById('tela');
  const tocco = matchMedia('(hover: none) and (pointer: coarse)');   // telefoni e tablet
  const fermo = matchMedia('(prefers-reduced-motion: reduce)');
  const casuale = (a, b) => a + Math.random() * (b - a);
  const smorza = (dt, velocita) => 1 - Math.exp(-dt * velocita);

  const cellule = [];
  const decorative = [];        // { x, y, r, raggio, tinta, fase, viva }
  let palette = [];             // le sfumature tra cui scelgono il colore
  let larghezza = 0, altezza = 0, scala = 1;
  let fasce = new Map();        // quando la pagina scorre: gruppo -> { da, a }
  let scorre = false;           // le attività non stanno in una sola schermata
  let attiva = false, visibile = false, primaDelDisegno = null, ultimo = 0, tempo = 0;

  /* ---------- Contenuto ---------- */

  // voci: [{ passi: [{ id, testo, fatto }], id, testo, peso, colori: ['#rrggbb', '#rrggbb'], gruppo,
  //          urgenza: da 0 a 1, luce: vero se la bolla deve brillare, timer: testi del conto alla rovescia, dal più lungo }]
  // aperte: quante attività ci sono in tutto, anche se filtrate; colori: [{ tinte, famiglia }] per le bolle decorative
  function disponi(voci, { apri, completa, spunta, aperte, colori }) {
    const scorreva = scorre;
    misura(voci);
    let nuove = [];
    const presenti = new Set(voci.map(v => v.id));
    for (const v of voci) {
      let c = cellule.find(x => x.id === v.id);
      if (!c) {
        c = { id: v.id, passi: [], r: 0, x: 0, y: 0, urgenza: v.urgenza, luce: 0, fase: casuale(0, 6.28), el: creaEtichetta(v.id, apri, completa) };
        cellule.push(c);
        area.append(c.el);
        nuove.push(c);
      }
      // Cambiata categoria: rinasce dentro il nuovo gruppo
      else if (c.gruppo !== v.gruppo) { c.r = 0; nuove.push(c); }
      c.viva = true;
      c.el.inert = false;
      c.gruppo = v.gruppo;
      c.colori = v.colori;
      c.urgenzaMeta = v.urgenza;
      c.luceMeta = v.luce ? 1 : 0;
      c.meta = RAGGIO * Math.sqrt(v.peso) * scala;
      disponiPassi(c, v.passi, apri, spunta);
      scriviTimer(c, v.timer);
      scriviEtichetta(c, v.testo, v.descrizione);
    }
    for (const c of cellule) if (!presenti.has(c.id)) { c.viva = false; c.el.inert = true; }

    if (scorre !== scorreva) nuove = cellule.filter(c => c.viva);
    if (nuove.length > 3 || scorre !== scorreva) spargi(nuove);
    else for (const c of nuove) nasci(c, nuove);
    palette = colori;
    decora(aperte);
    avvia();
  }

  // Una bolla nasce al centro del suo gruppo; se è la prima, nel posto libero più vicino al centro
  function nasci(c, nuove) {
    const altre = cellule.filter(x => x.viva && !nuove.includes(x));
    const compagne = altre.filter(x => x.gruppo === c.gruppo);
    const media = k => compagne.reduce((t, x) => t + x[k], 0) / compagne.length;
    const fascia = scorre && fasce.get(c.gruppo);
    let x = larghezza / 2, y = altezza / 2;
    if (compagne.length) { x = media('x'); y = media('y'); }
    else if (fascia) y = (fascia.da + fascia.a) / 2;
    else {
      const libero = (px, py) => px > c.meta && px < larghezza - c.meta && py > c.meta && py < altezza - c.meta
        && altre.every(o => Math.hypot(o.x - px, o.y - py) > o.r + c.meta * 0.7);
      cerca: for (let d = 0; d < Math.max(larghezza, altezza); d += 30) for (let i = 0; i < 24; i++) {
        const px = larghezza / 2 + Math.cos(i * 0.2618) * d, py = altezza / 2 + Math.sin(i * 0.2618) * d;
        if (libero(px, py)) { x = px; y = py; break cerca; }
      }
    }
    c.x = x + casuale(-2, 2);
    c.y = y + casuale(-2, 2);
  }

  /* ---------- Bolle decorative ---------- */

  function decora(aperte) {
    const posto = Math.min(DECORATIVE, larghezza * altezza / 11000);
    const quante = scorre ? 0 : Math.round(posto * Math.max(0, 1 - aperte / DECORATIVE_FINO_A));
    const vive = decorative.filter(d => d.viva);
    // Ne sparisce una qualunque, non sempre l'ultima arrivata
    for (let n = vive.length; n > quante; n--) vive.splice(Math.floor(Math.random() * n), 1)[0].viva = false;
    for (let n = vive.length; n < quante; n++) {
      const [da, a] = DECORATIVE_RAGGI, d = {
        r: 0, raggio: da + (a - da) * Math.random() ** DECORATIVE_PICCOLE, tinta: Math.floor(Math.random() * palette.length),
        libera: Math.random() < DECORATIVE_LIBERE, fase: casuale(0, 6.28), viva: true, attesa: casuale(0, 1.2)
      };
      d.famiglia = palette[d.tinta].famiglia;
      decorative.push(d);
      sposta(d);
    }
  }

  // Distanza tra due bolle decorative: a contatto se simili, altrimenti c'è posto per le due membrane
  const distacco = (a, b) => a.famiglia === b.famiglia ? 1 : DECORATIVE_MEMBRANA * 2 + 3;

  // Spazio libero intorno a un punto, tolte le altre bolle, i bordi e il messaggio di lista vuota
  function spazio(d, x, y) {
    let libero = Math.min(x, larghezza - x, y, altezza - y);
    for (const c of cellule) libero = Math.min(libero, Math.hypot(c.x - x, c.y - y) - c.r - DECORATIVE_CONTATTO);
    for (const o of decorative) if (o !== d) libero = Math.min(libero, Math.hypot(o.x - x, o.y - y) - o.r - distacco(d, o));
    if (messaggio) {
      const fx = Math.max(messaggio.da - x, x - messaggio.a), fy = Math.max(messaggio.su - y, y - messaggio.giu);
      libero = Math.min(libero, Math.max(fx, fy) - 6);
    }
    return libero;
  }
  let messaggio = null;
  function leggiMessaggio() {
    const m = document.getElementById('vuoto');
    if (m.hidden) { messaggio = null; return; }
    const a = area.getBoundingClientRect(), b = m.getBoundingClientRect();
    messaggio = { da: b.left - a.left, a: b.right - a.left, su: b.top - a.top, giu: b.bottom - a.top };
  }

  // Rinasce in un punto con abbastanza posto: se può accanto a una simile, altrimenti a caso
  function sposta(d) {
    let migliore = -1e9;
    const simili = decorative.filter(o => o !== d && o.viva && !o.libera && o.famiglia === d.famiglia);
    for (let i = 0; i < 60 && migliore < d.raggio + (d.libera ? 24 : 0); i++) {
      let x = casuale(0, larghezza), y = casuale(0, altezza);
      if (!d.libera && simili.length && i < 40) {
        const o = simili[Math.floor(Math.random() * simili.length)], angolo = casuale(0, 6.28), l = o.raggio + d.raggio + 2;
        x = o.x + Math.cos(angolo) * l;
        y = o.y + Math.sin(angolo) * l;
      }
      const libero = spazio(d, x, y);
      if (libero > migliore) { migliore = libero; d.x = x; d.y = y; }
    }
    d.r = 0;
  }

  function muoviDecorative(dt) {
    let moto = 0;
    if (decorative.length) leggiMessaggio();
    for (let i = decorative.length - 1; i >= 0; i--) {
      const d = decorative[i];
      d.attesa = fermo.matches ? 0 : Math.max(0, d.attesa - dt);
      // Quelle libere fluttuano più ampiamente e si tengono a distanza dalle altre
      const deriva = fermo.matches ? 0 : (d.libera ? 20 : 7) * dt, agio = d.libera ? 22 : 0;
      d.x += Math.sin(tempo * 0.4 + d.fase * 3) * deriva;
      d.y += Math.cos(tempo * 0.35 + d.fase * 5) * deriva;
      // Le bolle vere le spingono via; loro non spingono nessuno
      let vicina = 1e9, vx = 0, vy = 0;
      for (const c of cellule) {
        const dx = d.x - c.x, dy = d.y - c.y, l = Math.hypot(dx, dy) || 0.001, manca = c.r + d.raggio + DECORATIVE_CONTATTO - l;
        if (manca > 0) { const k = manca * smorza(dt, 8) / l; d.x += dx * k; d.y += dy * k; }
        else if (manca > -agio) { const k = (manca + agio) * smorza(dt, 1) / l; d.x += dx * k; d.y += dy * k; }
        if (-manca < vicina) { vicina = -manca; vx = dx / l; vy = dy / l; }
      }
      // Quelle nei dintorni si accostano fino a toccarle
      if (!d.libera && vicina > 0 && vicina < 60) { const k = Math.min(vicina, 40 * dt); d.x -= vx * k; d.y -= vy * k; }
      let simile = 1e9, sx = 0, sy = 0;
      for (const o of decorative) {
        if (o === d) continue;
        const dx = d.x - o.x, dy = d.y - o.y, l = Math.hypot(dx, dy) || 0.001, manca = o.raggio + d.raggio + distacco(d, o) - l;
        if (manca > 0) { const k = manca * 0.5 * smorza(dt, 8) / l; d.x += dx * k; d.y += dy * k; }
        else if (manca > -agio) { const k = (manca + agio) * 0.5 * smorza(dt, 1) / l; d.x += dx * k; d.y += dy * k; }
        if (!o.libera && o.famiglia === d.famiglia && -manca < simile) { simile = -manca; sx = dx / l; sy = dy / l; }
      }
      // Quelle di colore simile si cercano, così la membrana le tiene insieme
      if (!d.libera && simile > 0 && simile < 260) { const k = Math.min(simile, 30 * dt); d.x -= sx * k; d.y -= sy * k; }
      d.x = Math.min(larghezza - d.raggio, Math.max(d.raggio, d.x));
      d.y = Math.min(altezza - d.raggio, Math.max(d.raggio, d.y));

      // Non si sovrappone mai: se lo spazio manca si restringe, e poi rinasce altrove
      const libero = spazio(d, d.x, d.y), meta = d.viva && !d.attesa ? Math.min(d.raggio, libero) : 0;
      const cambio = (Math.max(0, meta) - d.r) * (fermo.matches ? 1 : smorza(dt, meta < d.r ? 9 : 2.5));
      d.r += cambio;
      moto = Math.max(moto, Math.abs(cambio));
      if (d.r < 0.5 && !d.viva) decorative.splice(i, 1);
      else if (d.r < 1 && !d.attesa && libero < d.raggio * 0.5) { sposta(d); d.attesa = casuale(0.5, 2); }
    }
    return moto;
  }

  // Dimensioni dell'area: riempie lo schermo oppure si allunga per restare leggibile
  function misura(voci) {
    const scorrimento = scrollY;  // azzerare l'altezza riporterebbe la pagina in cima
    area.style.height = '0';
    const disponibile = area.parentElement.clientHeight;
    const unita = Math.PI * RAGGIO ** 2;
    const gruppi = new Map();
    for (const v of voci) {
      const g = gruppi.get(v.gruppo) ?? { peso: 0, massimo: 0 };
      g.peso += v.peso;
      g.massimo = Math.max(g.massimo, v.peso);
      gruppi.set(v.gruppo, g);
    }
    const peso = voci.reduce((t, v) => t + v.peso, 0) || 1;
    const massimo = Math.max(1, ...voci.map(v => v.peso));
    larghezza = area.clientWidth;
    // Sugli schermi molto grandi le bolle partono più grandi, per non superare MAX
    const minima = Math.max(1, Math.sqrt(innerWidth * innerHeight * 0.84 / (unita * MAX * 0.8)));
    scorre = peso * unita * minima ** 2 / RIEMPIMENTO_MASSIMO > larghezza * disponibile;
    fasce = new Map();
    altezza = disponibile;
    if (scorre) {
      // I gruppi si impilano, ognuno in una fascia alta quanto serve
      let y = 0;
      for (const [id, g] of gruppi) {
        const alta = Math.max(g.peso * unita * minima ** 2 / 0.74 / (larghezza - 24), minima * RAGGIO * Math.sqrt(g.massimo) * 2 + 16);
        fasce.set(id, { da: y, a: y + alta });
        y += alta + DISTANZA;
      }
      altezza = Math.max(disponibile, y);
    }
    area.style.height = altezza + 'px';
    larghezza = area.clientWidth;
    if (scrollY !== scorrimento) scrollTo(0, scorrimento);
    const quota = gruppi.size > 1 ? RIEMPIMENTO_GRUPPI : RIEMPIMENTO;
    scala = scorre ? minima : Math.min(
      Math.max(minima, Math.sqrt(larghezza * altezza * quota / (unita * peso))),
      Math.min(larghezza, altezza) * 0.36 / (RAGGIO * Math.sqrt(massimo)),
      2.2);
  }

  // Primo caricamento: ogni gruppo parte da un punto diverso, e ci si assesta prima di mostrarsi
  function spargi(nuove) {
    const gruppi = [...new Set(nuove.map(c => c.gruppo))];
    nuove.forEach((c, i) => {
      const angolo = gruppi.indexOf(c.gruppo) / gruppi.length * 2 * Math.PI - 2.2;
      const lontano = gruppi.length > 1 ? 0.27 : 0;
      const fascia = scorre && fasce.get(c.gruppo);
      if (fascia) {
        c.x = larghezza * (0.12 + 0.76 * ((i * 0.618) % 1));
        c.y = fascia.da + (fascia.a - fascia.da) * (0.15 + 0.7 * ((i * 0.382) % 1));
      } else {
        c.x = larghezza * (0.5 + Math.cos(angolo) * lontano) + Math.cos(i * 2.4) * 25;
        c.y = altezza * (0.5 + Math.sin(angolo) * lontano) + Math.sin(i * 2.4) * 25;
      }
      c.r = c.meta;
    });
    for (let i = 0; i < 250; i++) muovi(0.03);
    if (!fermo.matches) for (const c of nuove) c.r = 0;
  }

  /* ---------- Etichette ---------- */

  function creaEtichetta(id, apri, completa) {
    const el = document.createElement('div');
    el.className = 'cellula';
    el.innerHTML = `<div class="testata"><button type="button" class="fatto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg></button>
      <button type="button" class="apri"><span></span><span class="descrizione"></span></button><span class="timer"></span></div>`;
    el.querySelector('.apri').onclick = () => apri(id);
    el.querySelector('.fatto').onclick = () => completa(id);
    return el;
  }

  function scriviTimer(c, testi) {
    const chiave = testi.join('|') + c.meta + document.fonts.status;
    if (c.timer === chiave) return;
    c.timer = chiave;
    const el = c.el.querySelector('.timer');
    el.style.fontSize = Math.min(18, Math.max(12, c.meta * 0.14)) + 'px';
    el.textContent = '';
    for (const t of testi) {
      el.textContent = t;
      if (el.offsetWidth <= c.meta * 1.3) break;
    }
  }

  function scriviEtichetta(c, testo, descrizione) {
    const span = c.el.querySelector('.apri span');
    span.textContent = testo;
    c.el.querySelector('.apri').title = descrizione ? testo + '\n' + descrizione : testo;
    c.el.querySelector('.fatto').setAttribute('aria-label', tr('Segna come fatta: {testo}', { testo }));
    c.el.style.width = c.el.style.height = c.meta * 2 + 'px';
    c.el.style.setProperty('--sfumatura', `linear-gradient(${c.colori})`);
    const n = c.passi.length, sotto = c.el.querySelector('.timer').textContent ? 20 : 0;  // posto per il timer
    c.el.classList.toggle('con-passi', n > 0);
    // La descrizione occupa al massimo due quinti dello spazio; se non c'è posto si legge aprendo la bolla
    const sua = c.el.querySelector('.descrizione'), corpo = Math.min(16, Math.max(11, c.meta * 0.085));
    const posto = n ? c.meta * 0.64 - 26 - sotto / 2 : c.meta * 1.38 - 30 - sotto;
    const righe = descrizione ? Math.min(n ? 2 : 4, Math.floor((posto * 0.42 - 3) / (corpo * 1.25))) : 0;
    sua.hidden = righe < 1;
    sua.textContent = descrizione;
    sua.style.padding = SEGNI.test(descrizione) ? '.15em 0' : '';
    Object.assign(sua.style, { fontSize: corpo + 'px', width: c.meta * (n ? 1.1 : 1.36) + 'px', webkitLineClamp: Math.max(1, righe) });
    const suo = righe < 1 ? 0 : sua.offsetHeight + 3;
    if (n) adatta(span, { w: c.meta * 1.1, largo: c.meta * 1.2, h: posto - suo, da: Math.min(30, c.meta * 0.18), a: CORPO_MINIMO });
    else adatta(span, { w: c.meta * 1.36, largo: c.meta * 1.62, h: posto - suo, da: Math.min(34, c.meta * 0.25), a: CORPO_MINIMO });
  }

  const SEGNI = /[\u0900-\u097f\u0600-\u06ff]/, IDEOGRAMMI = /[\u3400-\u9fff]/;
  // Sceglie il carattere più grande con cui il testo entra; altrimenti tronca con i puntini
  function adatta(span, { w, largo, h, da, a }) {
    const s = span.style;
    s.hyphens = 'manual';
    s.overflowWrap = 'normal';
    s.webkitLineClamp = 'none';
    // In hindi e in arabo i segni sopra e sotto le lettere escono dalla riga: serve un margine per non tagliarli
    const margine = SEGNI.test(span.textContent) ? 0.26 : 0;
    s.padding = `${margine / 2}em 0 ${margine}em`;
    // Gli ideogrammi non ci sono in Cherry Bomb One: si usa il carattere del dispositivo, nel peso più spesso
    s.fontWeight = IDEOGRAMMI.test(span.textContent) ? 900 : '';
    s.margin = `${-margine / 2}em 0 ${-margine}em`;
    const entra = (corpo, larghezza) => {
      s.fontSize = corpo + 'px';
      s.width = larghezza + 'px';
      return span.scrollHeight - corpo * margine * 1.5 <= h && span.scrollWidth <= Math.ceil(larghezza);
    };
    for (let corpo = Math.round(Math.max(a, da)); corpo >= a; corpo--) if (entra(corpo, w)) return;
    if (entra(a - 1, largo)) return;
    if (span.scrollWidth > largo + 1) { s.hyphens = 'auto'; s.overflowWrap = 'anywhere'; }
    s.webkitLineClamp = Math.max(1, Math.floor(h / ((a - 1) * 1.15)));
  }

  // Le bollicine: una per passo; se sono troppe, l'ultima riassume quelle che restano
  function disponiPassi(c, passi, apri, spunta) {
    const visibili = passi.length > POSTI_MAX
      ? [...passi.slice(0, POSTI_MAX - 1), { id: 'altri', testo: `+${passi.length - POSTI_MAX + 1}`, fatto: false }]
      : passi;
    const posti = POSTI[visibili.length], prima = c.passi;
    c.passi = visibili.map((v, i) => {
      const [x, y, r] = posti[i];
      let b = prima.find(o => o.id === v.id);
      if (!b) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'passo';
        el.append(document.createElement('span'));
        el.onclick = () => v.id === 'altri' ? apri(c.id) : spunta(c.id, v.id);
        c.el.append(el);
        b = { id: v.id, el, x, y, r: 0, f: v.fatto ? 1 : 0, fase: casuale(0, 6.28) };
      }
      Object.assign(b, { mx: x, my: y, mr: r, fatto: v.fatto });
      b.el.style.width = b.el.style.height = r * c.meta * 2 + 'px';
      b.el.title = v.id === 'altri' ? tr('Mostra tutti gli step') : v.testo;
      b.el.setAttribute('aria-label', v.id === 'altri' ? tr('Mostra tutti gli step') : tr('Step: {testo}', v));
      if (v.id !== 'altri') b.el.setAttribute('aria-pressed', v.fatto);
      const span = b.el.firstChild, raggio = r * c.meta;
      span.textContent = v.testo;
      adatta(span, { w: raggio * 1.55, largo: raggio * 1.72, h: raggio * 1.35, da: Math.min(28, raggio * 0.42), a: 11 });
      return b;
    });
    for (const b of prima) if (!c.passi.includes(b)) b.el.remove();
  }

  function muoviPassi(c, dt) {
    let moto = 0;
    const k = v => fermo.matches ? 1 : smorza(dt, v), deriva = fermo.matches ? 0 : 0.012;
    for (const b of c.passi) {
      const r = (b.mr - b.r) * k(5), f = ((b.fatto ? 1 : 0) - b.f) * k(7);
      b.x += (b.mx - b.x) * k(4);
      b.y += (b.my - b.y) * k(4);
      b.r += r;
      b.f += f;
      moto = Math.max(moto, Math.abs(r) * c.meta, Math.abs(f));
      b.dx = b.x + Math.sin(tempo * 0.8 + b.fase) * deriva;
      b.dy = b.y + Math.cos(tempo * 0.7 + b.fase * 2) * deriva;
      b.el.style.transform = `translate(${(1 + b.dx) * c.meta}px, ${(1 + b.dy) * c.meta}px) translate(-50%, -50%) scale(${b.r / b.mr})`;
    }
    return moto;
  }

  /* ---------- Movimento ---------- */

  function muovi(dt) {
    // L'insieme prende le proporzioni dell'area: largo sul computer, allungato sul telefono
    const p = Math.min(3, Math.max(0.3, larghezza / altezza));
    const gruppi = new Map();
    for (const c of cellule) {
      const g = gruppi.get(c.gruppo) ?? { x: 0, y: 0, n: 0, area: 0, dx: 0, dy: 0 };
      g.x += c.x; g.y += c.y; g.n++; g.area += c.r ** 2;
      gruppi.set(c.gruppo, g);
    }
    const insiemi = [...gruppi.values()];
    for (const g of insiemi) {
      g.x /= g.n;
      g.y /= g.n;
      g.raggio = Math.sqrt(g.area / 0.85) + DISTANZA / 2;
      if (!scorre) {
        g.dx = (larghezza / 2 - g.x) * smorza(dt, 0.5 / p);
        g.dy = (altezza / 2 - g.y) * smorza(dt, 0.5 * p);
      }
    }
    // I gruppi si respingono come fossero bolle più grandi, così non si mescolano
    if (!scorre) for (let i = 0; i < insiemi.length; i++) for (let j = i + 1; j < insiemi.length; j++) {
      const a = insiemi[i], b = insiemi[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001;
      const eccesso = a.raggio + b.raggio - d;
      if (eccesso <= 0) continue;
      const m = eccesso * smorza(dt, 2.5) / d, quota = b.area / (a.area + b.area + 0.001);
      a.dx -= dx * m * quota; a.dy -= dy * m * quota;
      b.dx += dx * m * (1 - quota); b.dy += dy * m * (1 - quota);
    }

    let moto = 0;
    for (const c of cellule) {
      const respiro = fermo.matches ? 1 : 1 + 0.03 * Math.sin(tempo * 0.9 + c.fase);
      const meta = c.viva ? c.meta * respiro : 0;
      const passo = (meta - c.r) * (fermo.matches ? 1 : smorza(dt, c.viva ? 3.5 : 7));
      c.r += passo;
      const cambia = fermo.matches ? 1 : smorza(dt, 3);
      c.urgenza += (c.urgenzaMeta - c.urgenza) * cambia;
      c.luce += (c.luceMeta - c.luce) * cambia;
      moto = Math.max(moto, Math.abs(passo));
      c.px = c.x;
      c.py = c.y;
      const g = gruppi.get(c.gruppo), deriva = fermo.matches ? 0 : 12 * dt;
      c.x += Math.sin(tempo * 0.43 + c.fase * 3) * deriva;
      c.y += Math.cos(tempo * 0.37 + c.fase * 5) * deriva;
      const fascia = scorre && fasce.get(c.gruppo);
      if (fascia) {
        const meta = Math.max(fascia.da + c.r, Math.min(fascia.a - c.r, c.y));
        c.x += (g.x - c.x) * smorza(dt, 0.15) + (larghezza / 2 - g.x) * smorza(dt, 0.5);
        c.y += (meta - c.y) * smorza(dt, 5) + (g.y - c.y) * smorza(dt, 0.15);
      } else {
        c.x += g.dx + (g.x - c.x) * smorza(dt, 1.2);
        c.y += g.dy + (g.y - c.y) * smorza(dt, 1.2);
      }
    }
    for (let giro = 0; giro < 6; giro++) {
      for (let i = 0; i < cellule.length; i++) for (let j = i + 1; j < cellule.length; j++) {
        const a = cellule[i], b = cellule[j];
        const dx = b.x - a.x, dy = b.y - a.y, contatto = a.gruppo === b.gruppo
          // Chi contiene bollicine non si schiaccia, così non vengono tagliate
          // Conta la più piccola delle due: vicino a una grande non deve sparire
          ? a.r + b.r - 2 * Math.min(a.r, b.r) * (1 - (a.passi.length || b.passi.length ? 1.01 : CONTATTO))
          : a.r + b.r + DISTANZA * Math.min(1, a.r / 30, b.r / 30);
        if (Math.abs(dx) >= contatto || Math.abs(dy) >= contatto) continue;
        const d = Math.hypot(dx, dy) || 0.001;
        if (d >= contatto) continue;
        const m = (contatto - d) * 0.6 / d, quota = b.r ** 2 / (a.r ** 2 + b.r ** 2 + 0.001);
        a.x -= dx * m * quota;
        a.y -= dy * m * quota;
        b.x += dx * m * (1 - quota);
        b.y += dy * m * (1 - quota);
      }
      for (const c of cellule) {
        c.x = Math.min(larghezza - c.r - 12, Math.max(c.r + 12, c.x));
        c.y = Math.min(altezza - c.r - 12, Math.max(c.r + 12, c.y));
      }
    }
    for (const c of cellule) moto = Math.max(moto, Math.hypot(c.x - c.px, c.y - c.py));
    for (let i = cellule.length - 1; i >= 0; i--) {
      if (!cellule[i].viva && cellule[i].r < 2) { cellule[i].el.remove(); cellule.splice(i, 1); }
    }
    return moto;
  }

  function fotogramma(ora) {
    const passato = (ora - ultimo) / 1000, dt = Math.min(0.05, Math.max(0, passato));
    ultimo = ora;
    if (!fermo.matches) tempo += dt;
    primaDelDisegno?.(ora);
    let moto = visibile ? Math.max(muovi(dt), muoviDecorative(dt)) : 0;
    if (visibile) for (const c of cellule) moto = Math.max(moto, muoviPassi(c, dt));
    if (visibile) for (const c of cellule) {
      const k = c.r / c.meta;
      c.el.style.transform = `translate(${c.x - c.meta}px, ${c.y - c.meta}px) scale(${k})`;
      c.el.style.opacity = Math.min(1, Math.max(0, (k - 0.5) * 3));
    }
    if (gl && !gl.isContextLost()) { regolaDensita(passato); dipingi(); }
    // Con "riduci animazioni" ci si ferma appena tutto è a posto
    if (fermo.matches && moto < 0.03) attiva = false;
    else requestAnimationFrame(fotogramma);
  }

  function avvia() {
    if (attiva) return;
    attiva = true;
    ultimo = performance.now();
    requestAnimationFrame(fotogramma);
  }

  /* ---------- Disegno ---------- */

  const VERTICI = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`;

  const PIXEL = `#version 300 es
precision highp float;
precision highp sampler2D;   // senza, i telefoni leggono i dati con poca precisione
#define MEMBRANA_D ${DECORATIVE_MEMBRANA.toFixed(1)}
#define RIFLESSO ${RIFLESSO.toFixed(2)}
#define PASSI_PIENI ${PASSI_PIENI.toFixed(2)}
#define OMBRA ${OMBRA.toFixed(2)}
#define LUCE vec2(0.70, 0.71)   // direzione in cui cadono le ombre
uniform vec2 schermo;       // dimensioni in pixel CSS
uniform float densita;      // pixel reali per pixel CSS
uniform float tempo;
uniform int quante;
uniform int quanteDecorative;
uniform int quanteSfocate;
uniform float saturazione;
// Tutti gli altri dati stanno in una texture: molti telefoni accettano solo 224 uniform. Una riga per tipo:
//   0  per ogni bolla fino a 6 bollicine: x, y, raggio, quanto è fatta
//   1  per ogni bolla: urgenza e luce
//   2  per ogni bolla: x, y, raggio, colore + 16 * gruppo
//   3  per ogni bolla decorativa: x, y, raggio, sfumatura + 16 * famiglia
//   4  tinte, 16 per tipo: bolle in alto, in basso, decorative in alto, in basso
//   5  per ogni bolla sfuocata: x, y, raggio, sfumatura + sfocatura (da 0 a 1)
uniform sampler2D dati;
vec4 cella(int i) { return texelFetch(dati, ivec2(i, 2), 0); }
vec4 decorativa(int i) { return texelFetch(dati, ivec2(i, 3), 0); }
vec3 tinte(int k) { return texelFetch(dati, ivec2(k, 4), 0).rgb; }
vec3 tinte2(int k) { return texelFetch(dati, ivec2(k + 16, 4), 0).rgb; }
vec3 tinteD(int k) { return texelFetch(dati, ivec2(k + 32, 4), 0).rgb; }
vec3 tinteD2(int k) { return texelFetch(dati, ivec2(k + 48, 4), 0).rgb; }
out vec4 colore;

float grana(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; }

// Più è urgente più il colore è saturo, meno è urgente più si avvicina allo sfondo
vec3 secondoUrgenza(vec3 t, float urgenza) {
  float grigio = dot(t, vec3(0.30, 0.59, 0.11));
  vec3 acceso = clamp(grigio + (t - grigio) * 1.5, 0.0, 1.0);
  vec3 spento = mix(t, vec3(0.900, 0.888, 0.893), 0.62);
  return urgenza > 0.6 ? mix(t, acceso, (urgenza - 0.6) / 0.4) : mix(spento, t, urgenza / 0.6);
}

// Le bollicine dentro una bolla: velate di colore se da fare, trasparenti se fatte
vec3 bollicine(vec3 c, vec2 p, int mia, vec3 a, vec3 b) {
  float pixel = 1.0 / densita;
  for (int j = 0; j < 6; j++) {
    vec4 s = texelFetch(dati, ivec2(mia * 6 + j, 0), 0);
    if (s.z < 1.0) continue;
    vec2 d = p - s.xy;
    float bordo = length(d) - s.z;
    if (bordo > pixel) continue;
    float lente = clamp(-bordo / (s.z * 0.8), 0.0, 1.0);
    float z = sqrt(1.0 - (1.0 - lente) * (1.0 - lente));
    vec3 n = vec3(d / max(length(d), 0.001) * (1.0 - lente), z);
    float orlo = pow(1.0 - z, 1.5), basso = smoothstep(-0.9, 0.9, d.y / s.z);
    float lucido = max(dot(n, normalize(vec3(-0.50, -0.52, 0.70))), 0.0);
    vec3 g = mix(a, b, basso);
    vec3 piena = mix(pow(g, vec3(1.7)) * 0.93, g, orlo * 0.45);   // più scure della bolla: il testo è chiaro
    piena = mix(c, piena, PASSI_PIENI);
    piena = mix(piena, vec3(1.0), pow(lucido, 14.0) * 0.30 + 0.30 * exp(-abs(bordo + 1.5) / 1.0));
    vec3 vuota = mix(c, vec3(1.0), 0.10 + 0.55 * exp(-abs(bordo + 1.5) / 1.0));
    c = mix(c, mix(piena, vuota, s.w), smoothstep(pixel, -pixel, bordo));
  }
  return c;
}

// Caramella satinata: superficie opaca e morbida, luce che filtra e colora il piano
vec3 caramella(vec2 p, vec2 daCentro, float r, float bordo, vec2 verso, vec3 a, vec3 b, float netto) {
  float lente = clamp(-bordo / (r * 0.72), 0.0, 1.0);
  float z = sqrt(1.0 - (1.0 - lente) * (1.0 - lente));
  vec3 n = vec3(verso * (1.0 - lente), z);
  float orlo = pow(1.0 - z, 1.5);

  // Sfumatura tra le due tinte, con il confine che si sposta piano
  float onda = 0.16 * sin(tempo * 0.6 + p.x * 0.006 + p.y * 0.004);
  float s = smoothstep(-0.55, 0.95, dot(daCentro, vec2(-0.32, 0.95)) / r + onda);
  vec3 c = mix(a, b, s);

  // Ai bordi il colore è più saturo, in basso la luce attraversa il materiale
  c = pow(c, vec3(1.0 + 0.38 * orlo));
  c *= 1.0 - 0.07 * max(n.x * 0.6 + n.y * 0.3, 0.0);
  c += b * 0.10 * orlo * max(n.y, 0.0);

  // Riflesso largo e sfocato, da superficie satinata
  float lucido = max(dot(n, normalize(vec3(-0.48, -0.52, 0.72))), 0.0);
  float morbido = pow(lucido, 5.0) * 0.30 + pow(lucido, 40.0) * 0.26;
  // Chi è super urgente è lucido come vetro: riflesso dal bordo netto, e uno sottile dal lato opposto
  float contro = max(dot(n, normalize(vec3(0.60, 0.62, 0.50))), 0.0);
  float vivo = max(dot(n, normalize(vec3(-0.60, -0.56, 0.52))), 0.0);
  float vetro = pow(lucido, 5.0) * 0.12 + smoothstep(0.970, 0.980, vivo) * 0.95 + smoothstep(0.980, 0.988, contro) * 0.45;
  c = mix(c, vec3(1.0), min(RIFLESSO * mix(morbido, vetro, netto), 1.0));
  return min(c, vec3(1.0));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, schermo.y * densita - gl_FragCoord.y) / densita;
  float y = p.y / schermo.y;

  // 1. A quale cellula appartiene il punto, e quanto dista la membrana comune
  int mia = -1;
  float minimo = 1e9, alonePeso = 0.0, contatto = 0.0;
  float somma[16];            // una membrana per ogni gruppo
  float quotaGruppo[16];      // altezza del punto rispetto alle bolle vicine, per sfumare il gel
  int tintaGruppo[16];
  float urgenzaGruppo[16];    // media delle bolle vicine
  vec3 luceColore = vec3(0.0);
  float luceTotale = 0.0;
  for (int g = 0; g < 16; g++) { somma[g] = 0.0; quotaGruppo[g] = 0.0; tintaGruppo[g] = 0; urgenzaGruppo[g] = 0.0; }
  vec3 aloneColore = vec3(0.0);
  const float K = 20.0;
  for (int i = 0; i < quante; i++) {
    vec4 bolla = cella(i);
    vec2 d = p - bolla.xy;
    float r = bolla.z;
    float potenza = dot(d, d) - r * r;
    if (potenza < minimo) { minimo = potenza; mia = i; }
    int codice = int(bolla.w + 0.5), k = codice % 16, g = codice / 16;
    tintaGruppo[g] = k;
    float vicinanza = exp(-(length(d) - r) / K) * smoothstep(0.0, 20.0, r);
    somma[g] += vicinanza;
    vec2 stato = texelFetch(dati, ivec2(i, 1), 0).xy;
    urgenzaGruppo[g] += vicinanza * stato.x;
    quotaGruppo[g] += vicinanza * d.y / max(r, 1.0);
    if (r > 1.0) {
      // La luce viene da in alto a sinistra: l'ombra cade in basso a destra, del colore della bolla
      vec2 o = d - LUCE * (r * 0.24 + 7.0);
      float lontano = max(length(o) - r * 0.95, 0.0) / (r * 0.17 + 5.0);
      float q = exp(-lontano * lontano * 0.5);
      q *= 1.0 - stato.y;   // chi emette luce non fa ombra
      aloneColore += secondoUrgenza(mix(tinte(k), tinte2(k), smoothstep(-0.2, 0.9, o.y / r)), stato.x) * q;
      alonePeso += q;
      if (stato.y > 0.01) {
        // Luce intorno alle bolle super urgenti: un bagliore vicino e uno largo, che pulsano
        float fuori = max(length(d) - r, 0.0) / r, battito = 0.80 + 0.20 * sin(tempo * 2.4 + float(i));
        float l = stato.y * battito * (0.65 * exp(-fuori * 7.0) + 0.55 * exp(-fuori * 2.2));
        luceColore += mix(secondoUrgenza(mix(tinte(k), tinte2(k), smoothstep(-1.0, 1.0, d.y / r)), 1.0), vec3(1.0), 0.30 * exp(-fuori * 9.0)) * l;
        luceTotale += l;
      }
      // Ombra più corta, che la bolla lascia sulla propria membrana
      contatto = max(contatto, (1.0 - stato.y) * exp(-max(length(d - LUCE * r * 0.07) - r * 0.97, 0.0) / (r * 0.05 + 2.0)));
    }
  }
  float ombraQ = 1.0 - exp(-alonePeso * 1.1);
  vec3 ombraColore = aloneColore / max(alonePeso, 0.0001);
  vec3 c = mix(vec3(0.925, 0.915, 0.918), vec3(0.872, 0.858, 0.866), y);
  for (int i = 0; i < quanteSfocate; i++) {
    vec4 q = texelFetch(dati, ivec2(i, 5), 0);
    vec2 d = p - q.xy;
    int k = int(q.w);
    float bordo = length(d) / q.z, sfoca = 0.10 + 0.16 * fract(q.w);
    if (bordo > 1.0 + sfoca) continue;
    vec3 tinta = mix(tinteD(k), tinteD2(k), smoothstep(-0.9, 0.9, d.y / q.z));
    tinta = mix(tinta, vec3(1.0), 0.35 * exp(-dot(d / q.z + 0.38, d / q.z + 0.38) * 3.5));   // riflesso, anche lui sfuocato
    c = mix(c, tinta, (1.0 - smoothstep(1.0 - sfoca, 1.0 + sfoca, bordo)) * ${SFOCATE.toFixed(2)});
  }
  c = mix(c, ombraColore * 0.90, ombraQ * 0.58 * OMBRA);
  vec3 luce = luceColore / max(luceTotale, 0.0001);
  float quantaLuce = 1.0 - exp(-luceTotale * 1.6);
  c = mix(c, luce, quantaLuce * 0.92);

  // Bolle decorative: prima le ombre, poi una membrana per ogni famiglia di colori, infine le bolle
  float pixelD = 1.0 / densita;
  float sommaD[8];
  vec3 gelD[8];
  for (int f = 0; f < 8; f++) { sommaD[f] = 0.0; gelD[f] = vec3(0.0); }
  const float KD = 10.0;
  for (int i = 0; i < quanteDecorative; i++) {
    vec4 q = decorativa(i);
    vec2 d = p - q.xy;
    float l = length(d);
    if (l > q.z * 1.8 + 60.0) continue;
    int codice = int(q.w + 0.5), k = codice % 16, f = codice / 16;
    vec2 o = d - LUCE * (q.z * 0.24 + 3.0);
    float lontano = max(length(o) - q.z * 0.9, 0.0) / (q.z * 0.17 + 3.0);
    c = mix(c, mix(tinteD(k), tinteD2(k), 0.6) * 0.95, exp(-lontano * lontano * 0.5) * 0.30 * OMBRA * smoothstep(0.0, 6.0, q.z));
    float vicinanza = exp(-(l - q.z) / KD) * smoothstep(0.0, 10.0, q.z);
    sommaD[f] += vicinanza;
    gelD[f] += vicinanza * mix(tinteD(k), tinteD2(k), smoothstep(-0.8, 0.8, d.y / max(q.z, 1.0)));
  }
  float membranaD = 1e9, secondaD = 1e9;
  int miaD = 0;
  for (int f = 0; f < 8; f++) {
    if (sommaD[f] <= 0.0) continue;
    float m = -KD * log(max(sommaD[f], 1e-20)) - MEMBRANA_D;
    if (m < membranaD) { secondaD = membranaD; membranaD = m; miaD = f; }
    else if (m < secondaD) secondaD = m;
  }
  membranaD = max(membranaD, (membranaD - secondaD) * 0.5 + 1.5);
  if (membranaD < pixelD) {
    vec3 gel = gelD[miaD] / max(sommaD[miaD], 1e-20);
    vec3 velo = mix(c, mix(gel, vec3(1.0), 0.35), 0.55);
    velo = mix(velo, gel, exp(min(membranaD, 0.0) / 5.0) * 0.40);
    velo = mix(velo, vec3(1.0), exp(-abs(membranaD + 1.8) / 1.0) * 0.45);
    c = mix(c, velo, smoothstep(pixelD, -pixelD, membranaD));
  }
  for (int i = 0; i < quanteDecorative; i++) {
    vec4 q = decorativa(i);
    vec2 d = p - q.xy;
    float l = length(d), bordo = l - q.z;
    if (bordo > pixelD) continue;
    int k = int(q.w + 0.5) % 16;
    c = mix(c, caramella(p, d, q.z, bordo, d / max(l, 0.001), tinteD(k), tinteD2(k), 0.0), smoothstep(pixelD, -pixelD, bordo) * smoothstep(0.0, 3.0, q.z));
  }
  if (mia >= 0) {
    // La membrana più vicina vince; dove due gruppi si sfiorano resta una fessura
    float membrana = 1e9, seconda = 1e9;
    int mio = 0;
    for (int g = 0; g < 16; g++) {
      if (somma[g] <= 0.0) continue;
      float m = -K * log(max(somma[g], 1e-20)) - 9.0;
      if (m < membrana) { seconda = membrana; membrana = m; mio = g; }
      else if (m < seconda) seconda = m;
    }
    membrana = max(membrana, (membrana - seconda) * 0.5 + 3.0);
    vec4 mia4 = cella(mia);
    int kg = tintaGruppo[mio], km = int(mia4.w + 0.5) % 16;
    float pixel = 1.0 / densita;
    float dentro = smoothstep(pixel, -pixel, membrana);

    // 2. Forma della cellula: cerchio tagliato dalle vicine, con gli angoli morbidi
    vec3 io = mia4.xyz;
    float morbido = clamp(io.z * 0.10, 1.0, 14.0);
    vec2 daCentro = p - io.xy;
    float dist = length(daCentro);
    float peso = exp(min((dist - io.z) / morbido, 60.0));
    float totale = peso;
    vec2 verso = daCentro / max(dist, 0.001) * peso;
    if (dist < io.z + 4.0) for (int j = 0; j < quante; j++) {
      if (j == mia) continue;
      vec4 altra = cella(j);
      vec2 asse = altra.xy - io.xy;
      float l = max(length(asse), 0.001);
      vec2 q = p - altra.xy;
      float parete = (minimo - (dot(q, q) - altra.z * altra.z)) / (2.0 * l);
      peso = exp(max(parete, -300.0) / morbido);
      totale += peso;
      verso += asse / l * peso;
    }
    float bordo = morbido * log(totale) + 1.4;   // negativo dentro la cellula
    verso /= totale;

    // 3. Membrana: gel traslucido del colore del gruppo, più chiaro sul contorno
    vec3 gel = secondoUrgenza(mix(tinte(kg), tinte2(kg), smoothstep(-0.8, 0.8, quotaGruppo[mio] / max(somma[mio], 1e-20))),
      urgenzaGruppo[mio] / max(somma[mio], 1e-20));
    float spessore = exp(min(membrana, 0.0) / 6.0);
    vec3 velo = mix(c, mix(gel, vec3(1.0), 0.45), 0.62);
    velo = mix(velo, gel, spessore * 0.45);
    velo = mix(velo, gel * 0.86, contatto * 0.55 * OMBRA);
    velo = mix(velo, vec3(1.0), exp(-abs(membrana + 2.5) / 1.2) * 0.65);
    velo = mix(velo, mix(luce, vec3(1.0), 0.35), quantaLuce * 0.55);
    c = mix(c, velo, dentro);

    // 4. La bolla e le sue bollicine
    vec2 mioStato = texelFetch(dati, ivec2(mia, 1), 0).xy;
    vec3 sopra = secondoUrgenza(tinte(km), mioStato.x), sotto = secondoUrgenza(tinte2(km), mioStato.x);
    vec3 pasta = caramella(p, daCentro, io.z, bordo, verso, sopra, sotto, mioStato.y);
    // Chi emette luce ha il bordo incandescente; le altre bolle ne ricevono un po'
    pasta = mix(pasta, vec3(1.0, 0.98, 0.94), mioStato.y * 0.75 * exp(min(bordo, 0.0) / (io.z * 0.07)));
    pasta = mix(pasta, luce, (1.0 - mioStato.y) * quantaLuce * 0.40);
    pasta = bollicine(pasta, p, mia, sopra, sotto);
    c = mix(c, pasta, smoothstep(pixel, -pixel, bordo) * smoothstep(1.0, 8.0, io.z));
  }
  c = clamp(mix(vec3(dot(c, vec3(0.30, 0.59, 0.11))), c, saturazione), 0.0, 1.0);
  c += grana(gl_FragCoord.xy) / 200.0;   // evita le fasce nelle sfumature
  colore = vec4(c, 1.0);
}`;

  let gl = tela.getContext('webgl2', { antialias: false, alpha: false });
  let u, qualita = 1.5, lenti = 0;
  const LARGA = MAX * POSTI_MAX, RIGHE = 6;   // la texture dei dati: le righe sono descritte nello shader
  const dati = new Float32Array(LARGA * RIGHE * 4);
  const metti = (riga, i, valori) => dati.set(valori, (riga * LARGA + i) * 4);
  const rgbDi = t => [1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16) / 255);

  const SFONDO = [0.900, 0.888, 0.893];
  const tenue = t => rgbDi(t).map((v, i) => v + (SFONDO[i] - v) * DECORATIVE_TENUI);

  function prepara() {
    const programma = gl.createProgram();
    for (const [tipo, codice] of [[gl.VERTEX_SHADER, VERTICI], [gl.FRAGMENT_SHADER, PIXEL]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, codice);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(programma, s);
    }
    gl.linkProgram(programma);
    if (!gl.getProgramParameter(programma, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programma));
    gl.useProgram(programma);
    u = Object.fromEntries(['schermo', 'densita', 'tempo', 'quante', 'quanteDecorative', 'quanteSfocate', 'saturazione', 'dati'].map(n => [n, gl.getUniformLocation(programma, n)]));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, LARGA, RIGHE, 0, gl.RGBA, gl.FLOAT, null);
    for (const lato of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, lato, gl.NEAREST);
  }

  // Se il dispositivo non regge 25 fotogrammi al secondo, si disegna con meno dettaglio
  function regolaDensita(passato) {
    if (passato > 0.5) return;
    lenti = passato > 0.04 ? lenti + 1 : Math.max(0, lenti - 1);
    if (lenti > 30 && qualita > 0.6) { qualita *= 0.8; lenti = 0; }
  }

  // Ferme rispetto allo schermo: le altre bolle ci scorrono davanti
  const sfocate = Array.from({ length: SFOCATE ? SFOCATE_QUANTE : 0 }, (_, i) => ({
    // Distribuite in modo regolare, con un punto di partenza a caso
    x: (i * 0.618 + 0.13) % 1, y: (i + 0.5) / SFOCATE_QUANTE, raggio: casuale(...SFOCATE_RAGGI),
    tinta: Math.random(), sfoca: casuale(0, 0.95), fase: casuale(0, 6.28)
  }));
  function preparaSfocate() {
    const w = tela.clientWidth, h = tela.clientHeight, lato = Math.sqrt(w * h);
    if (!palette.length) return 0;
    // Ognuna gira largo per conto suo: due onde di ritmo diverso, così il percorso non si ripete
    const t = tempo * SFOCATE_MOVIMENTO;
    sfocate.forEach((b, i) => {
      const v = 0.75 + 0.5 * b.tinta;
      const x = b.x + 0.13 * Math.sin(t * 0.17 * v + b.fase) + 0.05 * Math.sin(t * 0.31 * v + b.fase * 3);
      const y = b.y + 0.13 * Math.cos(t * 0.14 * v + b.fase * 2) + 0.05 * Math.cos(t * 0.29 * v + b.fase * 5);
      metti(5, i, [x * w, y * h, b.raggio * lato, Math.floor(b.tinta * Math.min(16, palette.length)) + b.sfoca]);
    });
    return sfocate.length;
  }

  function dipingi() {
    const densita = Math.min(devicePixelRatio || 1, qualita);
    const w = Math.round(tela.clientWidth * densita), h = Math.round(tela.clientHeight * densita);
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; gl.viewport(0, 0, w, h); }

    const origine = area.getBoundingClientRect(), tinte = [], gruppi = [];
    let n = 0;
    if (visibile) for (const c of cellule) {
      const x = c.x + origine.left, y = c.y + origine.top;
      // Fuori schermo, ma abbastanza lontano da non influire su ciò che si vede
      if (y + c.r < -200 || y - c.r > tela.clientHeight + 200 || n === MAX) continue;
      let k = tinte.findIndex(t => t.colori[0] === c.colori[0] && t.colori[1] === c.colori[1]);
      if (k < 0) k = Math.min(tinte.push(c) - 1, 15);
      let g = gruppi.indexOf(c.gruppo);
      if (g < 0) g = gruppi.push(c.gruppo) - 1;
      for (let j = 0; j < POSTI_MAX; j++) {
        const b = c.passi[j];
        metti(0, n * POSTI_MAX + j, b ? [x + b.dx * c.r, y + b.dy * c.r, b.r * c.r, b.f] : [0, 0, 0, 0]);
      }
      metti(1, n, [c.urgenza, c.luce]);
      metti(2, n++, [x, y, c.r, k + 16 * Math.min(g, 15)]);
    }
    tinte.slice(0, 16).forEach((t, k) => {
      metti(4, k, rgbDi(t.colori[0]));
      metti(4, k + 16, rgbDi(t.colori[1]));
    });

    let m = 0;
    if (visibile) for (const d of decorative) if (d.r > 0.5 && m < DECORATIVE) metti(3, m++, [d.x + origine.left, d.y + origine.top, d.r, d.tinta + 16 * d.famiglia]);
    palette.slice(0, 16).forEach((t, k) => { metti(4, k + 32, tenue(t.tinte[0])); metti(4, k + 48, tenue(t.tinte[1])); });
    gl.uniform1i(u.quanteDecorative, m);
    gl.uniform1f(u.saturazione, tocco.matches ? SATURAZIONE_TOCCO : 1);
    gl.uniform1i(u.quanteSfocate, preparaSfocate());

    gl.uniform2f(u.schermo, tela.clientWidth, h / densita);
    gl.uniform1f(u.densita, densita);
    gl.uniform1f(u.tempo, tempo);
    gl.uniform1i(u.quante, n);
    gl.uniform1i(u.dati, 0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LARGA, RIGHE, gl.RGBA, gl.FLOAT, dati);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  try {
    if (gl) prepara();
  } catch (errore) {
    console.error(errore);
    gl = null;
  }
  // Senza WebGL 2 le cellule restano utilizzabili come cerchi semplici
  if (!gl) document.body.classList.add('senza-gl');
  tela.addEventListener('webglcontextlost', e => e.preventDefault());
  tela.addEventListener('webglcontextrestored', () => { prepara(); tela.width = 0; avvia(); });

  /* ---------- Puntatore ---------- */

  function sotto(e) {
    const o = area.getBoundingClientRect();
    let migliore = null, minimo = 0;
    for (const c of cellule) {
      const potenza = (e.clientX - o.left - c.x) ** 2 + (e.clientY - o.top - c.y) ** 2 - c.r ** 2;
      if (c.viva && potenza < minimo) { minimo = potenza; migliore = c; }
    }
    return migliore;
  }
  area.addEventListener('click', e => {
    if (!e.target.closest('button')) sotto(e)?.el.querySelector('.apri').click();
  });
  area.addEventListener('pointermove', e => { area.style.cursor = sotto(e) ? 'pointer' : ''; });
  addEventListener('scroll', avvia, { passive: true });
  addEventListener('resize', avvia);

  return {
    disponi,
    aggiornaTimer(leggi) { for (const c of cellule) if (c.viva) scriviTimer(c, leggi(c.id)); },
    quanteDecorative: () => decorative.filter(d => d.viva).length,
    // Nelle altre sezioni restano solo le bolle sfuocate dello sfondo
    mostra() { visibile = true; avvia(); },
    nascondi() { visibile = false; avvia(); },
    // Chiamata a ogni fotogramma prima di disegnare: così tela ed etichette si spostano insieme
    aOgniFotogramma(f) { primaDelDisegno = f; avvia(); }
  };
})();
