'use strict';

// Le cellule: movimento, disegno (WebGL 2) ed etichette.
// app.js usa solo Cellule.disponi(), Cellule.aggiornaTimer(), Cellule.mostra(), Cellule.nascondi() e Cellule.aOgniFotogramma().
const Cellule = (() => {
  const MAX = 160;              // cellule disegnabili insieme sullo schermo
  const RAGGIO =52;            // raggio minimo, in pixel, di un'attività poco importante
  const RIEMPIMENTO = 0.6;      // quota dell'area occupata con un solo gruppo
  const RIEMPIMENTO_GRUPPI = 0.5;  // con più gruppi serve spazio per separarli
  const RIEMPIMENTO_MASSIMO = 0.66; // oltre, la pagina scorre
  const DISTANZA_ESSENZIALE = 14; // aspetto essenziale: così le linee di due categorie si toccano
  const SCALA_MINIMA = 0.56;    // sotto questa grandezza i testi non si leggono più: la pagina comincia a scorrere
  const TEMPO_RICERCA = 220;    // millisecondi al massimo per trovare come impilare le bolle
  const DURATA_NASCITA = 0.9;   // secondi che una bolla nuova impiega a crescere dentro la membrana
  const RIMBALZO = 3;           // quanto sono elastiche le bolle: 0 per niente, 1.5 molto
  const GRANDEZZA = 1;          // aspetto essenziale: grandezza generale delle bolle, che segue la larghezza della finestra
  const PERNO = 0.8;            // e grandezza della bolla con l'icona, rispetto a un'attività poco importante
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
  const LINEA = 1.5;            // aspetto essenziale: spessore della linea intorno ai gruppi, in pixel
  const ESSENZIALE_TENUI = 0.72; // e quanto le bolle decorative vanno verso lo sfondo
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
  // gruppi: [{ id, colori, icona, nome }], per la bolla con l'icona al centro di ogni categoria
  function disponi(voci, { apri, completa, spunta, scegliIcona, aggiungi, gruppi, aperte, colori }) {
    const scorreva = scorre, perni = essenziale ? gruppi.filter(g => voci.some(v => v.gruppo === g.id)) : [];
    const scorrimento = scrollY;
    const pesi = [...voci, ...perni.map(g => ({ peso: PERNO, gruppo: g.id }))];
    misura(pesi);
    let nuove = [];
    const presenti = new Set([...voci.map(v => v.id), ...perni.map(g => 'perno:' + g.id)]);
    for (const g of perni) {
      let c = cellule.find(x => x.id === 'perno:' + g.id);
      if (!c) {
        const el = document.createElement('div'), b = document.createElement('button');
        el.className = 'perno';
        b.type = 'button';
        b.className = 'icona';
        b.onclick = () => scegliIcona(g.id);
        const piu = document.createElement('button');
        piu.type = 'button';
        piu.className = 'piu';
        piu.onclick = () => aggiungi(g.id);
        el.append(b, piu);
        c = { id: 'perno:' + g.id, perno: true, gruppo: g.id, passi: [], r: 0, x: 0, y: 0, urgenza: 0.6, urgenzaMeta: 0.6, luce: 0, luceMeta: 0, fase: casuale(0, 6.28), el };
        cellule.push(c);
        area.append(el);
        nuove.push(c);
      }
      c.viva = true;
      c.el.inert = false;
      c.colori = g.colori;
      c.el.classList.toggle('chiara', g.chiara);
      c.peso = PERNO;
      c.meta = grandezza(c);
      c.el.style.setProperty('--tinta', `color-mix(in srgb, ${g.colori[0]} 70%, ${g.colori[1]})`);
      const b = c.el.firstChild;
      if (c.icona !== g.icona) b.innerHTML = c.icona = g.icona;
      b.title = g.nome;
      b.setAttribute('aria-label', tr('Icona di {nome}', g));
      const piu = c.el.lastChild;
      piu.title = `${tr('Nuova attività')}: ${g.nome}`;
      piu.setAttribute('aria-label', piu.title);
    }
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
      c.el.classList.toggle('chiara', v.chiara);
      c.urgenzaMeta = v.urgenza;
      c.luceMeta = v.luce ? 1 : 0;
      c.peso = v.peso;
      c.conPassi = v.passi.length > 0;
      c.meta = grandezza(c);
    }
    for (const c of cellule) if (!presenti.has(c.id)) { c.viva = false; c.el.inert = true; }

    if (essenziale) { accumula(nuove); if (scrollY !== scorrimento) scrollTo(0, scorrimento); }
    else {
      disposizione = '';
      for (const c of cellule) c.tx = undefined;
      if (scorre !== scorreva) nuove = cellule.filter(c => c.viva);
      if (nuove.length > 3 || scorre !== scorreva) { spargi(nuove); assesta(nuove); }
      else for (const c of nuove) nasci(c, nuove);
    }

    // Ora che la grandezza è decisa, si scrivono i testi
    for (const c of cellule) if (c.viva && c.perno) c.el.style.width = c.el.style.height = c.meta * 2 + 'px';
    for (const v of voci) {
      const c = cellule.find(x => x.id === v.id);
      disponiPassi(c, v.passi, apri, spunta);
      c.el.classList.toggle('maiuscolo', !!v.maiuscolo);
      scriviTimer(c, v.timer);
      scriviEtichetta(c, v.testo, v.descrizione);
    }
    palette = colori;
    decora(aperte);
    avvia();
  }

  const grandezza = c => c.perno ? Math.min(64, Math.max(28, RAGGIO * Math.sqrt(c.peso) * scala)) : RAGGIO * Math.sqrt(c.peso) * scala;

  /* ---------- Aspetto essenziale: le bolle si appoggiano sul fondo ---------- */

  let disposizione = '';        // ciò da cui dipende il calcolo: se non cambia non si rifà
  let pila = { scala: 1, altezza: 0 };
  let apertura = true;          // solo la prima volta le bolle cadono dall'alto

  // Il mucchio si calcola tutto in una volta, di nascosto: poi le bolle cadono al loro posto e lì restano.
  // La grandezza la dà la larghezza della finestra, uguale per tutte; se il mucchio arriva in cima si riduce
  function accumula(nuove) {
    const vive = cellule.filter(c => c.viva);
    if (!vive.length) { disposizione = ''; apertura = false; return; }
    const chiave = JSON.stringify([Math.round(larghezza), Math.round(altezza), ...vive.map(c => [c.id, c.gruppo, Math.round(c.peso * 20), c.conPassi])]);
    if (chiave !== disposizione || nuove.length) {
      disposizione = chiave;
      const inVista = new Map(vive.filter(c => !nuove.includes(c)).map(c => [c, [c.x, c.y, c.r]]));
      const daZero = nuove.length > 3 || vive.some(c => !nuove.includes(c) && c.tx === undefined);
      const schermo = altezza, massimo = Math.sqrt(Math.max(...vive.map(c => c.peso))) * RAGGIO;
      const calcola = () => {
        const tetto = (Math.min(larghezza, schermo) / 2 - 13) / massimo;
        const partenza = Math.max(Math.min(SCALA_MINIMA, tetto), Math.min(tetto, GRANDEZZA * 0.41 * larghezza ** 0.75 / RAGGIO));
        const ritocchi = vive.length > 20 ? 2 : 4;   // con tante bolle ogni tentativo costa di più
        const prova = giro => {
          scala = partenza;
          const ritocco = !daZero && giro < ritocchi;      // si parte da come sono le bolle adesso
          if (!ritocco) affianca(vive, giro);
          else for (const c of vive) {
            if (!nuove.includes(c)) { c.x = c.tx; c.y = c.ty - pila.altezza + schermo; continue; }
            const compagne = vive.filter(o => o.gruppo === c.gruppo && !nuove.includes(o));
            c.x = (compagne.length ? compagne.reduce((t, o) => t + o.tx, 0) / compagne.length : larghezza / 2) + casuale(-9, 9) * (1 + giro * 2);
            // In mezzo al suo gruppo: saranno le altre a farle posto
            c.y = compagne.length ? compagne.reduce((t, o) => t + o.ty, 0) / compagne.length - pila.altezza + schermo + casuale(-9, 9) * giro * 2 : schermo / 2 - grandezza(c);
          }
          let cima;
          for (let n = 0; n < 16; n++) {
            for (const c of vive) c.r = grandezza(c);
            assestaPila(vive, n ? 120 : 260, ritocco && giro < ritocchi / 2);
            cima = Math.min(...vive.map(c => c.y - c.r));
            if (cima >= 8 || scala <= SCALA_MINIMA) break;
            const prima = scala;
            scala = Math.max(SCALA_MINIMA, scala * Math.min(0.97, Math.max(0.9, Math.sqrt((schermo - 20) / (schermo - 12 - cima)))));
            for (const c of vive) { c.x = larghezza / 2 + (c.x - larghezza / 2) * scala / prima; c.y = schermo - (schermo - c.y) * scala / prima; }
          }
          // Difetti: bolle lontane dal loro gruppo, o troppo schiacciate
          unisci(0, vive);
          const male = vive.reduce((t, c) => t + (c.vuoto > 2 ? 1 + Math.min(200, c.vuoto) / 20 : 0), 0) + Math.max(0, schiacciate(vive) - 0.27) * 5;
          // e un mucchio alto e stretto costringe tutte a rimpicciolire
          const attesa = Math.min(partenza, Math.sqrt(larghezza * schermo * 0.5 / (vive.reduce((t, c) => t + c.peso, 0) * Math.PI)) / RAGGIO);
          const piccole = Math.max(0, 0.93 - scala / attesa) * 12;
          return { scala, cima, staccate: vive.some(c => c.vuoto > 2), male: male + piccole + perGruppo(vive).reduce((t, g) => t + Math.max(0, decentrata(g) - 0.45) * 4, 0), posti: vive.map(c => [c.x, c.y]) };
        };
        // Di solito basta la prima; se viene male se ne provano altre: prima spostando solo la nuova,
        // poi lasciando che le bolle si attraversino, infine con le categorie in un altro ordine
        // Senza bolle nuove bastano pochi tentativi: per esempio tornando in Bacheca, così lo scorrimento parte subito
        const calma = nuove.length > 0 || daZero, fine = performance.now() + (calma ? TEMPO_RICERCA : 60);
        // e, se nessuna è staccata, ci si ferma quando non migliora più: a volte meglio di così non si può
        let scelta = prova(0), migliore = 0;
        for (let giro = 1; giro < 40 && (scelta.staccate || giro - migliore < (calma ? 7 : 2)) && scelta.male > (daZero ? 0 : 0.6) && performance.now() < fine + (calma && giro < 6 ? 230 : 0); giro++) {
          const altra = prova(giro);
          // I gruppi già in vista si scambiano di posto solo se ne vale la pena
          if (altra.male + (daZero || giro < ritocchi ? 0 : 3) < scelta.male) { scelta = altra; migliore = giro; }
        }
        scala = scelta.scala;
        vive.forEach((c, i) => { [c.x, c.y] = scelta.posti[i]; c.staccata = false; });
        // Troppe anche alla grandezza minima: l'area si allunga e la pagina scorre
        altezza = Math.max(schermo, Math.ceil(schermo + 12 - scelta.cima));
        area.style.height = altezza + 'px';
      };
      calcola();
      if (area.clientWidth !== larghezza) { larghezza = area.clientWidth; altezza = schermo; calcola(); }   // è comparsa la barra di scorrimento
      for (const c of vive) {
        c.meta = grandezza(c);
        c.tx = c.x;
        c.ty = c.y + altezza - schermo;
        c.vy = c.attesa = 0;
        c.eta = 1;
        if (fermo.matches) { c.bx = c.tx; c.by = c.ty; c.r = c.meta; }
        else if (inVista.has(c)) [c.bx, c.by, c.r] = inVista.get(c);
        else if (!apertura) nasciDaMadre(c, [...inVista.keys()].filter(o => o.gruppo === c.gruppo));
        else {
          // All'apertura cadono dall'alto; all'inizio prima quelle che stanno più in basso
          c.bx = c.tx;
          c.by = c.ty - altezza;
          c.r = c.meta;
          c.attesa = daZero ? (1 - c.ty / altezza) * 0.35 : 0;
        }
        c.x = c.bx; c.y = c.by;
      }
      apertura = false;
      pila = { scala, altezza, scorre: altezza > schermo };
    } else {
      ({ scala, altezza, scorre } = pila);
      for (const c of vive) c.meta = grandezza(c);
      area.style.height = altezza + 'px';
      larghezza = area.clientWidth;
    }
    scorre = pila.scorre;
  }

  // Come una cellula che si divide: spunta dal bordo della compagna più vicina e cresce andando al suo posto.
  // La prima di una categoria nasce dove resterà, insieme alla sua membrana
  function nasciDaMadre(c, compagne) {
    c.r = c.vr = c.vx = c.eta = 0;
    c.bx = c.tx; c.by = c.ty;
    const lontana = o => Math.hypot(c.tx - o.x, c.ty - o.y) - o.r;
    const madre = compagne.sort((a, b) => lontana(a) - lontana(b))[0];
    c.madre = madre;
    if (!madre) return;
    c.bx = madre.x;
    c.by = madre.y;
    madre.vr = (madre.vr || 0) + madre.r * 0.9 * RIMBALZO;   // si gonfia un attimo
  }

  // Punto di partenza: le categorie una accanto all'altra, su più file se la finestra è stretta
  function affianca(vive, giro) {
    const ordine = [...new Set(vive.map(c => c.gruppo))];
    if (giro) ordine.sort(() => Math.random() - 0.5);
    const gruppi = ordine.map(g => {
      const sue = vive.filter(c => c.gruppo === g).sort((a, b) => !!b.perno - !!a.perno || b.peso - a.peso);
      return { sue, lato: Math.max(grandezza(sue[1] ?? sue[0]) * 2, Math.sqrt(sue.reduce((t, c) => t + 4 * grandezza(c) ** 2, 0) * 1.1)) };
    });
    const file = [];
    for (const g of gruppi) {
      let f = file.at(-1);
      if (!f || f.largo + g.lato > larghezza) file.push(f = { gruppi: [], largo: 0, alto: 0 });
      f.gruppi.push(g);
      f.largo += g.lato;
      f.alto = Math.max(f.alto, g.lato);
    }
    let base = altezza;
    for (const f of file) {
      let x = (larghezza - f.largo) / 2;
      for (const g of f.gruppi) {
        g.sue.forEach((c, i) => {
          const a = i * 2.4 + giro, lontano = g.lato * 0.36 * Math.sqrt(i / g.sue.length);
          c.x = x + g.lato / 2 + Math.cos(a) * lontano;
          c.y = base - g.lato / 2 - Math.sin(a) * lontano;
        });
        x += g.lato;
      }
      base -= f.alto;
    }
  }

  // Le bolle scendono, ogni gruppo si tiene unito, e alla fine restano appoggiate
  // dolce: le bolle sono già quasi a posto, nessuna attraversa le altre e i gruppi non si scambiano
  function assestaPila(vive, passi, dolce) {
    const gruppi = perGruppo(vive);
    for (let i = 0; i < passi; i++) {
      const fine = i / passi, cade = 4 * Math.min(1, (1 - fine) * 2.5);
      for (const c of vive) {
        if (!c.perno) c.y += cade;   // quella con l'icona la portano le altre
        c.x += (larghezza / 2 - c.x) * 0.002 + (i < passi / 3 && !dolce ? casuale(-1.5, 1.5) : 0);   // senza scosse restano in equilibrio una sull'altra
      }
      // Verso il centro del proprio gruppo, sempre meno
      for (const g of gruppi) {
        const x = g.reduce((t, c) => t + c.x, 0) / g.length, y = g.reduce((t, c) => t + c.y, 0) / g.length, k = (dolce ? 0.006 : 0.03) * Math.max(0, 1 - fine * 1.2);
        for (const c of g) { c.x += (x - c.x) * k; c.y += (y - c.y) * k; }
      }
      // La bolla con l'icona va al centro, e le altre le si dispongono intorno
      if (fine < 0.95) for (const g of gruppi) {
        const perno = g.find(c => c.perno);
        if (!perno) continue;
        if (g.length < 3) { perno.y += cade; continue; }
        const m = centroDi(g);
        const dx = (m.x - perno.x) * 0.2, dy = (m.y - perno.y) * 0.2, parte = massa(perno) / (massa(perno) + m.raggio ** 2);
        // Le altre si spostano in senso opposto: così il gruppo, nell'insieme, non si muove
        for (const c of g) { const k = c.perno ? 1 - parte : -parte; c.x += dx * k; c.y += dy * k; }
      }
      if (fine < 0.95) { unisci(0.03, vive); unisciGruppi(0.03, vive); }
      if (dolce || fine > 0.7) for (const c of vive) c.staccata = false;   // da qui in poi nessuna passa più attraverso le altre
      for (let n = 0; n < 4; n++) separa(vive);
    }
    for (let n = 0; n < 200 && (n < 20 || schiacciate(vive) > 0.03); n++) separa(vive);
  }

  // Ogni bolla cade e rimbalza sul suo posto, legata a una molla tutta sua, e poi ondeggia appena.
  // Chi atterra dà un colpetto alle vicine, che non lo passano ad altre: così il mucchio si ferma sempre
  function muoviPila(dt) {
    let moto = 0;
    const attrito = 22 - 12 * Math.min(1.5, RIMBALZO), atterrate = [];
    for (const c of cellule) {
      if (!c.viva || c.tx === undefined || fermo.matches) {
        moto = Math.max(moto, cresci(c, dt));
        if (!c.viva || c.tx === undefined) continue;
      } else {
        const r = c.r;
        c.eta = Math.min(1, (c.eta ?? 1) + dt / DURATA_NASCITA);
        cresci(c, dt);              // colore e luce; il raggio invece segue la molla
        c.r = r;
        c.vr = (c.vr || 0) + ((c.meta * c.eta * c.eta * (3 - 2 * c.eta) * (1 + 0.012 * Math.sin(tempo * 0.9 + c.fase)) - r) * 240 - (c.vr || 0) * attrito) * dt;
        c.r = Math.max(0, r + c.vr * dt);
      }
      if (c.attesa > 0) { c.attesa -= dt; moto = 1; continue; }
      const px = c.bx, py = c.by;
      if (c.eta < 1) {
        // Resta attaccata alla compagna da cui nasce, quindi sempre dentro la membrana
        const m = c.madre?.viva ? c.madre : null, dx = m ? c.tx - m.x : 0, dy = m ? c.ty - m.y : 0, d = Math.hypot(dx, dy) || 1;
        const k = m ? Math.min(1, (m.r * 0.92 + c.r * 0.95) / d) : 1;
        c.bx = m ? m.x + dx * k : c.tx;
        c.by = m ? m.y + dy * k : c.ty;
        c.x = c.bx; c.y = c.by;
        moto = 1;
        continue;
      }
      c.vx = (c.vx || 0) + ((c.tx - c.bx) * 130 - (c.vx || 0) * attrito) * dt;
      c.bx += c.vx * dt;
      // Anche le pareti e il fondo la rimandano indietro
      const parete = Math.min(larghezza - c.r - 4, Math.max(c.r + 4, c.bx));
      if (parete !== c.bx) { c.bx = parete; c.vx *= -0.4; }
      c.by = Math.min(c.by, Math.max(c.ty, altezza - c.r - 4));
      if (c.by < c.ty - 0.5 || c.vy < 0) {
        c.vy += 2600 * dt;
        c.by += c.vy * dt;
        if (c.by >= c.ty) {
          c.by = c.ty;
          if (c.vy > 420) atterrate.push([c, Math.min(c.vy, 1500) * RIMBALZO]);
          c.vy = c.vy > 110 ? c.vy * -0.4 * Math.min(1.5, RIMBALZO) : 0;
        }
      } else {
        c.vy = (c.ty - c.by) * 9;
        c.by += c.vy * dt;
        if (c.ty - c.by > -0.5) { c.by = c.ty; c.vy = 0; }
      }
      moto = Math.max(moto, Math.hypot(c.bx - px, c.by - py), Math.abs(c.vr || 0) * dt);
      const ampio = fermo.matches ? 0 : 1.6;
      c.x = c.bx + Math.sin(tempo * 0.5 + c.fase * 3) * ampio;
      c.y = c.by + Math.cos(tempo * 0.43 + c.fase * 5) * ampio;
    }
    for (const [c, forza] of atterrate) {
      c.vr -= forza * 0.0016 * c.r;
      for (const o of cellule) {
        if (o === c || !o.viva || o.attesa > 0 || o.eta < 1 || o.by !== o.ty) continue;
        const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1;
        if (d > c.r + o.r + 24) continue;
        const colpo = forza * Math.min(1, c.r / o.r) * 0.13;
        o.vx += dx / d * colpo;
        o.vy = -colpo * 0.9;        // un saltello: sempre sotto la soglia che farebbe ripartire i colpi
        o.vr = (o.vr || 0) - forza * 0.0008 * o.r;
      }
    }
    togliFinite();
    return moto;
  }

  // Il centro delle attività di un gruppo (le grandi contano di più) e quanto ne è lontana la bolla con l'icona:
  // 0 al centro, 1 sul bordo. Con una sola attività può solo starle accanto
  function centroDi(gruppo) {
    let x = 0, y = 0, peso = 0;
    for (const c of gruppo) if (!c.perno) { const p = c.r * c.r; x += c.x * p; y += c.y * p; peso += p; }
    return { x: x / peso, y: y / peso, raggio: Math.sqrt(peso) };
  }
  function decentrata(gruppo) {
    const perno = gruppo.find(c => c.perno);
    if (!perno || gruppo.length < 3) return 0;
    const m = centroDi(gruppo);
    return Math.hypot(perno.x - m.x, perno.y - m.y) / m.raggio;
  }
  const perGruppo = vive => [...new Set(vive.map(c => c.gruppo))].map(g => vive.filter(c => c.gruppo === g));

  // Quanto è schiacciata la bolla che lo è di più, rispetto al suo raggio. Quelle con l'icona possono esserlo di più
  function schiacciate(vive) {
    let peggio = 0;
    for (let i = 0; i < vive.length; i++) for (let j = i + 1; j < vive.length; j++) {
      const a = vive[i], b = vive[j], contatto = contattoTra(a, b), dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) >= contatto || Math.abs(dy) >= contatto) continue;
      peggio = Math.max(peggio, (contatto - Math.hypot(dx, dy)) / Math.min(a.r, b.r) * (a.perno || b.perno ? 0.4 : 1));
    }
    return peggio;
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
    // Nell'aspetto essenziale non ci sono
    const quante = essenziale || scorre ? 0 : Math.round(posto * Math.max(0, 1 - aperte / DECORATIVE_FINO_A));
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
    const disponibile = Math.floor(area.parentElement.getBoundingClientRect().height);  // per difetto, o spunta la barra di scorrimento
    if (essenziale) {
      // Il resto lo decide accumula()
      altezza = disponibile;
      area.style.height = altezza + 'px';
      larghezza = area.clientWidth;
      scorre = false;
      return;
    }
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
  }
  function assesta(nuove) {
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
    const chiave = testi.join('|') + c.meta + document.fonts.status + essenziale;
    if (c.timer === chiave) return;
    c.timer = chiave;
    const el = c.el.querySelector('.timer');
    // Nelle bolle molto grandi dell'aspetto essenziale cresce un po'
    el.style.fontSize = Math.max(8, Math.min(10, c.meta * 0.07), essenziale ? Math.min(16, c.meta * 0.05) : 0) + 'px';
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
    c.el.style.setProperty('--tinta', `color-mix(in srgb, ${c.colori[0]} 70%, ${c.colori[1]})`);
    const n = c.passi.length, timer = c.el.querySelector('.timer');
    const sotto = timer.textContent ? Math.max(14, parseFloat(timer.style.fontSize) + 5) : 0;  // posto per il timer
    // Il cerchietto segue la grandezza della bolla; la zona che risponde al tocco resta più larga
    const spunta = essenziale ? Math.round(Math.min(36, Math.max(14, c.meta * 0.17))) : 24, bordo = spunta < 20 ? 6 : 10;
    const fatto = c.el.querySelector('.fatto'), massimo = essenziale ? 64 : n ? 30 : 34, minimo = essenziale ? 9 : CORPO_MINIMO;
    fatto.style.cssText = essenziale ? `width:${spunta + 2 * bordo}px;height:${spunta + 2 * bordo}px;margin:${-bordo - 4}px 0 ${5 - bordo}px` : '';
    fatto.firstChild.style.cssText = essenziale ? `width:${spunta}px;height:${spunta}px;padding:${spunta / 6}px` : '';
    c.el.classList.toggle('con-passi', n > 0);
    // La descrizione occupa al massimo due quinti dello spazio; se non c'è posto si legge aprendo la bolla
    const sua = c.el.querySelector('.descrizione'), corpo = Math.min(essenziale ? 24 : 16, Math.max(11, c.meta * 0.085));
    const posto = n ? c.meta * 0.64 - spunta - 2 - sotto / 2 : c.meta * 1.38 - spunta - 6 - sotto;
    const righe = descrizione ? Math.min(n ? 2 : 4, Math.floor((posto * 0.42 - 3) / (corpo * 1.25))) : 0;
    sua.hidden = righe < 1;
    sua.textContent = descrizione;
    sua.style.padding = SEGNI.test(descrizione) ? '.15em 0' : '';
    Object.assign(sua.style, { fontSize: corpo + 'px', width: c.meta * (n ? 1.1 : 1.36) + 'px', webkitLineClamp: Math.max(1, righe) });
    const suo = righe < 1 ? 0 : sua.offsetHeight + 3;
    if (n) adatta(span, { w: c.meta * 1.1, largo: c.meta * 1.2, h: posto - suo, da: Math.min(massimo, c.meta * 0.18), a: minimo });
    else adatta(span, { w: c.meta * 1.36, largo: c.meta * 1.62, h: posto - suo, da: Math.min(massimo, c.meta * (essenziale ? 0.22 : 0.25)), a: minimo });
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
    s.fontWeight = !essenziale && IDEOGRAMMI.test(span.textContent) ? 900 : '';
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
      adatta(span, { w: raggio * 1.55, largo: raggio * 1.72, h: raggio * (essenziale ? 0.95 : 1.35), da: Math.min(essenziale ? 44 : 28, raggio * 0.42), a: essenziale ? 9 : 11 });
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

  // Distanza tra i centri di due bolle dello stesso gruppo che si toccano.
  // Chi contiene bollicine si schiaccia appena o per niente, così non vengono tagliate.
  // Conta la più piccola delle due: vicino a una grande non deve sparire
  const vicinanza = (a, b) =>
    a.r + b.r - 2 * Math.min(a.r, b.r) * (1 - (a.passi.length || b.passi.length ? essenziale ? 0.96 : 1.01 : CONTATTO));

  // Aspetto essenziale: partendo da quella con l'icona, ogni bolla si accosta alla più vicina già unita, finché il gruppo si tocca tutto
  function unisci(dt, tutte = cellule) {
    for (const gruppo of new Set(tutte.map(c => c.gruppo))) {
      const sole = tutte.filter(c => c.gruppo === gruppo && c.viva && c.r > 4).sort((a, b) => !!b.perno - !!a.perno || b.r - a.r), unite = sole.splice(0, 1);
      if (unite[0]) unite[0].vuoto = 0;
      while (sole.length) {
        let meno = 1e9, a, b;
        for (const s of sole) for (const o of unite) {
          const vuoto = Math.hypot(o.x - s.x, o.y - s.y) - vicinanza(s, o);
          if (vuoto < meno) { meno = vuoto; a = s; b = o; }
        }
        sole.splice(sole.indexOf(a), 1);
        unite.push(a);
        // Se tra lei e il suo gruppo c'è un'altra categoria, ci passa attraverso
        a.staccata = meno > (a.staccata ? 2 : 24);
        a.vuoto = meno;
        if (meno <= 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y, k = Math.min(meno, (a.staccata ? 320 : 120) * dt) / (Math.hypot(dx, dy) || 1), quota = massa(b) / (massa(a) + massa(b));
        a.x += dx * k * quota; a.y += dy * k * quota;
        b.x -= dx * k * (1 - quota); b.y -= dy * k * (1 - quota);
      }
    }
  }

  // Anche i gruppi si accostano, finché le loro linee si toccano
  function unisciGruppi(dt, tutte = cellule) {
    const soli = [...new Set(tutte.map(c => c.gruppo))].map(g => tutte.filter(c => c.gruppo === g && c.viva && c.r > 4)).filter(g => g.length);
    const uniti = soli.splice(0, 1);
    while (soli.length) {
      let meno = 1e9, a, b, ca, cb;
      for (const s of soli) for (const o of uniti) for (const x of s) for (const y of o) {
        const vuoto = Math.hypot(y.x - x.x, y.y - x.y) - x.r - y.r - DISTANZA_ESSENZIALE;
        if (vuoto < meno) { meno = vuoto; a = s; b = o; ca = x; cb = y; }
      }
      soli.splice(soli.indexOf(a), 1);
      uniti.push(a);
      if (meno <= 0) continue;
      const dx = cb.x - ca.x, dy = cb.y - ca.y, k = Math.min(meno, 90 * dt) / (Math.hypot(dx, dy) || 1) / 2;
      for (const c of a) { c.x += dx * k; c.y += dy * k; }
      for (const c of b) { c.x -= dx * k; c.y -= dy * k; }
    }
  }

  // Raggio, colore e luce di una bolla vanno verso i loro valori
  function cresci(c, dt) {
    const respiro = fermo.matches ? 1 : 1 + (essenziale ? 0.012 : 0.03) * Math.sin(tempo * 0.9 + c.fase);
    const meta = c.viva ? c.meta * respiro : 0;
    const passo = (meta - c.r) * (fermo.matches ? 1 : smorza(dt, c.viva ? 3.5 : 7));
    c.r += passo;
    const cambia = fermo.matches ? 1 : smorza(dt, 3);
    c.urgenza += (c.urgenzaMeta - c.urgenza) * cambia;
    c.luce += (c.luceMeta - c.luce) * cambia;
    return Math.abs(passo);
  }
  function togliFinite() {
    for (let i = cellule.length - 1; i >= 0; i--) {
      if (!cellule[i].viva && cellule[i].r < 2) { cellule[i].el.remove(); cellule.splice(i, 1); }
    }
  }
  const contattoTra = (a, b) => a.gruppo === b.gruppo
    ? vicinanza(a, b)
    : a.r + b.r + (essenziale ? DISTANZA_ESSENZIALE : DISTANZA) * Math.min(1, a.r / 30, b.r / 30);

  // Quanto una bolla resiste alle spinte. Quella con l'icona più delle altre, così resta al centro
  const massa = c => c.r * c.r * (c.perno ? 4 : 1);

  // Le bolle che si sovrappongono si fanno posto, e nessuna esce dall'area
  function separa(tutte) {
    for (let i = 0; i < tutte.length; i++) for (let j = i + 1; j < tutte.length; j++) {
      const a = tutte[i], b = tutte[j];
      const dx = b.x - a.x, dy = b.y - a.y, contatto = contattoTra(a, b);
      if (Math.abs(dx) >= contatto || Math.abs(dy) >= contatto) continue;
      if (essenziale && a.gruppo !== b.gruppo && (a.staccata || b.staccata)) continue;
      const d = Math.hypot(dx, dy) || 0.001;
      if (d >= contatto) continue;
      const m = (contatto - d) * 0.6 / d;
      const quota = massa(b) / (massa(a) + massa(b) + 0.001);
      a.x -= dx * m * quota;
      a.y -= dy * m * quota;
      b.x += dx * m * (1 - quota);
      b.y += dy * m * (1 - quota);
    }
    for (const c of tutte) {
      c.x = Math.min(larghezza - c.r - 12, Math.max(c.r + 12, c.x));
      c.y = Math.min(altezza - c.r - 12, Math.max(essenziale ? -1e9 : c.r + 12, c.y));   // il mucchio può superare la cima
    }
  }

  function muovi(dt) {
    if (essenziale) return muoviPila(dt);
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
      moto = Math.max(moto, cresci(c, dt));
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
    for (let giro = 0; giro < 6; giro++) separa(cellule);
    for (const c of cellule) moto = Math.max(moto, Math.hypot(c.x - c.px, c.y - c.py));
    togliFinite();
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

  // Dati comuni ai due aspetti
  const COMUNE = `#version 300 es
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
uniform vec3 fondo;         // verso cui vanno le bolle poco urgenti, solo per l'aspetto essenziale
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
`;

  // Aspetto "Caramella"
  const CARAMELLA = COMUNE + `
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

  // Aspetto "Essenziale": tinte piatte, e la membrana è solo una linea
  const ESSENZIALE = COMUNE + `
#define LINEA ${LINEA.toFixed(2)}
#define PASSI ${PASSI_PIENI.toFixed(2)}
// Colori scelti a mano (due tinte uguali) molto chiari, o grigi chiari: lì il testo è scuro. La stessa regola è in chiaro(), in app.js
float luma(vec3 c) { return dot(c, vec3(0.30, 0.59, 0.11)); }
bool chiara(vec3 a, vec3 b) {
  float d = max(a.r, max(a.g, a.b)) - min(a.r, min(a.g, a.b));
  return distance(a, b) < 0.001 && luma(a) > (d < 0.2 ? 0.6 : 0.77);
}
// Un colore solo per bolla: più è urgente più è acceso, meno è urgente più va verso lo sfondo
vec3 piatta(vec3 a, vec3 b, float urgenza) {
  vec3 t = mix(a, b, 0.30);
  if (fondo.r > 0.5 && !(chiara(a, b) && luma(t) > 0.85)) t = pow(t, vec3(1.25)) * 0.86;   // sullo sfondo chiaro le bolle sono più scure
  float grigio = dot(t, vec3(0.30, 0.59, 0.11));
  vec3 acceso = clamp(grigio + (t - grigio) * 1.35, 0.0, 1.0);
  vec3 spento = mix(t, fondo, fondo.r < 0.5 && chiara(a, b) ? 0.25 : 0.50);   // con il testo scuro resta più chiara
  return urgenza > 0.6 ? mix(t, acceso, (urgenza - 0.6) / 0.4) : mix(spento, t, urgenza / 0.6);
}
// Il testo è bianco: le tinte troppo chiare si scuriscono un po', restando vive
vec3 leggibile(vec3 c) {
  float l = dot(c, vec3(0.30, 0.59, 0.11));
  float massimo = fondo.r > 0.5 ? 0.66 : 0.77;
  if (l <= massimo) return c;
  return clamp(mix(vec3(massimo), c * massimo / l, 1.0 + (l - massimo) * 2.5), 0.0, 1.0);
}
// Copertura di una linea lungo il bordo m = 0, con lo spessore uguale ovunque
// comune: vero sul confine tra due membrane, dove la pendenza cambia verso e non si può misurare
float linea(float m, float spessore, bool comune) {
  float pendenza = clamp(length(vec2(dFdx(m), dFdy(m))) * densita, 0.35, 3.0);
  if (comune) pendenza = 1.0;
  return smoothstep(0.5 / densita, -0.5 / densita, abs(m / pendenza) - spessore * 0.5);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, schermo.y * densita - gl_FragCoord.y) / densita;
  float pixel = 0.7 / densita;
  vec4 c = vec4(0.0);   // trasparente: dietro c'è l'immagine di sfondo, messa da style.css

  // A quale bolla appartiene il punto, e quanto dista la linea di ogni gruppo
  int mia = -1;
  float minimo = 1e9, anello = 0.0;
  vec3 coloreAnello = fondo;
  float somma[16];
  int tintaGruppo[16];
  for (int g = 0; g < 16; g++) { somma[g] = 0.0; tintaGruppo[g] = 0; }
  const float K = 20.0;
  for (int i = 0; i < quante; i++) {
    vec4 bolla = cella(i);
    float r = bolla.z, l = length(p - bolla.xy), potenza = l * l - r * r;
    if (potenza < minimo) { minimo = potenza; mia = i; }
    int codice = int(bolla.w + 0.5), k = codice % 16, g = codice / 16;
    tintaGruppo[g] = k;
    somma[g] += exp(-(l - r) / K) * smoothstep(0.0, 20.0, r);
    // Le super urgenti mandano un'onda: un alone piatto che si allarga e svanisce
    float luce = texelFetch(dati, ivec2(i, 1), 0).y;
    if (luce > 0.01 && l < r * 1.6) for (int o = 0; o < 2; o++) {
      float t = fract(tempo * 0.35 + float(o) * 0.5 + float(i) * 0.37);
      float a = smoothstep(pixel, -pixel, l - r * (1.0 + 0.26 * t)) * (1.0 - t) * 0.45 * luce;
      if (a > anello) { anello = a; coloreAnello = piatta(tinte(k), tinte2(k), 1.0); }
    }
  }
  float membrana = 1e9, seconda = 1e9;
  int mio = 0, altro = 0;
  for (int g = 0; g < 16; g++) {
    float m = -K * log(max(somma[g], 1e-20)) - 9.0;
    if (m < membrana) { seconda = membrana; altro = mio; membrana = m; mio = g; }
    else if (m < seconda) { seconda = m; altro = g; }
  }
  float stacco = seconda - membrana;
  membrana = max(membrana, (membrana - seconda) * 0.5);   // dove due gruppi si toccano la linea è in comune
  float tratto = linea(membrana, LINEA, stacco < 4.0);   // fuori dalla condizione: usa le derivate
  c = mix(c, vec4(coloreAnello, 1.0), anello);

  if (mia >= 0) {
    int kg = tintaGruppo[mio], ka = tintaGruppo[altro];
    vec3 tinta = piatta(tinte(kg), tinte2(kg), 0.6);
    tinta = mix(mix(tinta, piatta(tinte(ka), tinte2(ka), 0.6), 0.5), tinta, smoothstep(0.0, 6.0, stacco));   // in comune: un colore a metà
    // Una linea quasi nera sullo sfondo scuro non si vedrebbe
    if (fondo.r < 0.5) tinta = mix(tinta, vec3(0.62, 0.68, 0.75), smoothstep(0.34, 0.10, luma(tinta)) * 0.75);
    c = mix(c, vec4(tinta, 1.0), tratto);

    // La bolla: un cerchio tagliato dalle vicine, con gli angoli morbidi
    vec4 io = cella(mia);
    float morbido = clamp(io.z * 0.06, 1.0, 8.0), dist = length(p - io.xy);
    float totale = exp(min((dist - io.z) / morbido, 60.0)), netto = dist - io.z;
    if (dist < io.z + 4.0) for (int j = 0; j < quante; j++) {
      if (j == mia) continue;
      vec4 altra = cella(j);
      vec2 q = p - altra.xy;
      float parete = (minimo - (dot(q, q) - altra.z * altra.z)) / (2.0 * max(length(altra.xy - io.xy), 0.001));
      totale += exp(max(parete, -300.0) / morbido);
      netto = max(netto, parete);
    }
    // Si arrotondano solo gli angoli: dove due bolle si toccano resta appena un filo
    float bordo = max(netto, morbido * (log(totale) - 0.69)) + 0.5;
    int km = int(io.w + 0.5) % 16;
    vec2 mioStato = texelFetch(dati, ivec2(mia, 1), 0).xy;
    bool scritteScure = chiara(tinte(km), tinte2(km));
    vec3 pasta = piatta(tinte(km), tinte2(km), mioStato.x);
    if (!scritteScure) pasta = leggibile(pasta);

    // Gli step: un disco più chiaro se da fare, solo il contorno se fatti
    vec3 segno = scritteScure ? vec3(0.086, 0.125, 0.165) : vec3(1.0);   // su una bolla chiara, più scuro
    vec3 disco = mix(pasta, segno, scritteScure ? 0.10 : 0.24);
    vec3 giro = mix(pasta, segno, scritteScure ? 0.45 : 0.65);
    for (int j = 0; j < 6; j++) {
      vec4 s = texelFetch(dati, ivec2(mia * 6 + j, 0), 0);
      if (s.z < 1.0) continue;
      float d = length(p - s.xy) - s.z;
      pasta = mix(pasta, disco, smoothstep(pixel, -pixel, d) * (1.0 - s.w));
      pasta = mix(pasta, giro, smoothstep(pixel, -pixel, abs(d + 0.8) - 0.6) * s.w);
    }
    c = mix(c, vec4(pasta, 1.0), smoothstep(pixel, -pixel, bordo) * smoothstep(1.0, 8.0, io.z));
  }
  colore = vec4(clamp(mix(vec3(dot(c.rgb, vec3(0.30, 0.59, 0.11))), c.rgb, saturazione), 0.0, c.a), c.a);
}`;

  let gl = tela.getContext('webgl2', { antialias: false });
  let u, qualita = 1.5, lenti = 0;
  const LARGA = MAX * POSTI_MAX, RIGHE = 6;   // la texture dei dati: le righe sono descritte nello shader
  const dati = new Float32Array(LARGA * RIGHE * 4);
  const metti = (riga, i, valori) => dati.set(valori, (riga * LARGA + i) * 4);
  const rgbDi = t => [1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16) / 255);

  const SFONDO = [0.900, 0.888, 0.893];
  let essenziale = false, fondo = SFONDO;
  const tenue = t => rgbDi(t).map((v, i) => {
    if (essenziale && fondo[0] > 0.5) v *= 0.78;   // sullo sfondo chiaro si vedrebbero poco
    return v + (fondo[i] - v) * (essenziale ? ESSENZIALE_TENUI : DECORATIVE_TENUI);
  });

  let programmi = {};          // ogni aspetto si prepara la prima volta che serve
  function usa() {
    const nome = essenziale ? 'essenziale' : 'caramella';
    programmi[nome] ??= compila(essenziale ? ESSENZIALE : CARAMELLA);
    gl.useProgram(programmi[nome].programma);
    u = programmi[nome].u;
  }
  function compila(pixel) {
    const programma = gl.createProgram();
    for (const [tipo, codice] of [[gl.VERTEX_SHADER, VERTICI], [gl.FRAGMENT_SHADER, pixel]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, codice);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(programma, s);
    }
    gl.linkProgram(programma);
    if (!gl.getProgramParameter(programma, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programma));
    return { programma, u: Object.fromEntries(['schermo', 'densita', 'tempo', 'quante', 'quanteDecorative', 'quanteSfocate', 'saturazione', 'fondo', 'dati'].map(n => [n, gl.getUniformLocation(programma, n)])) };
  }
  function prepara() {
    programmi = {};
    usa();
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
    if (essenziale || !palette.length) return 0;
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
    gl.uniform3fv(u.fondo, fondo);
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
    if (!e.target.closest('button')) sotto(e)?.el.querySelector('.apri, .icona').click();
  });
  area.addEventListener('pointermove', e => { area.style.cursor = sotto(e) ? 'pointer' : ''; });
  addEventListener('scroll', avvia, { passive: true });
  addEventListener('resize', avvia);

  return {
    disponi,
    // colore: lo sfondo dell'aspetto essenziale, '#rrggbb'; senza, si usa l'aspetto caramella
    aspetto(colore) {
      essenziale = !!colore;
      fondo = colore ? rgbDi(colore) : SFONDO;
      try { if (gl && !gl.isContextLost()) usa(); }
      catch (errore) { console.error(errore); gl = null; document.body.classList.add('senza-gl'); }
      avvia();
    },
    aggiornaTimer(leggi) { for (const c of cellule) if (c.viva && !c.perno) scriviTimer(c, leggi(c.id)); },
    // Quanto sono lontane, in pixel, le bolle di ogni gruppo dalla compagna più vicina (per le prove)
    decentrate: () => perGruppo(cellule.filter(c => c.viva)).filter(g => g.length > 2).map(g => +decentrata(g).toFixed(2)),
    scala: () => ({ scala, scorre, altezza, decorative: decorative.length, schiacciate: schiacciate(cellule.filter(c => c.viva)), raggi: cellule.filter(c => c.viva && !c.perno).map(c => c.meta / Math.sqrt(c.peso)) }),
    vuoti: () => cellule.filter(c => cellule.some(o => o !== c && o.gruppo === c.gruppo)).map(c =>
      Math.round(Math.min(...cellule.filter(o => o !== c && o.gruppo === c.gruppo).map(o => Math.hypot(o.x - c.x, o.y - c.y) - o.r - c.r)))),
    quanteDecorative: () => decorative.filter(d => d.viva).length,
    // Nelle altre sezioni restano solo le bolle sfuocate dello sfondo
    mostra() { visibile = true; avvia(); },
    nascondi() { visibile = false; avvia(); },
    // Chiamata a ogni fotogramma prima di disegnare: così tela ed etichette si spostano insieme
    aOgniFotogramma(f) { primaDelDisegno = f; avvia(); }
  };
})();
