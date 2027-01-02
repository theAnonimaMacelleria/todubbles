'use strict';

const CHIAVE = 'todoblock';  // nome precedente dell'app: cambiarlo farebbe perdere i dati salvati
// Ogni colore è una sfumatura di due tinte, dall'alto al basso
const COLORI = {
  corallo: ['#ff8794', '#ffc067'], giallo: ['#ffd95a', '#ffb45e'], menta: ['#4fbf8e', '#a9d13a'], azzurro: ['#6da8fb', '#66d8fb'],
  lilla: ['#b08ff3', '#f391f2'], lime: ['#93c93c', '#dcd048'], rosa: ['#ff9cc8', '#ffb596'], sabbia: ['#e8bf92', '#ffe0a3']
};
// Colori simili: le bolle decorative dello stesso insieme stanno nella stessa membrana
const SIMILI = [['corallo', 'rosa'], ['giallo', 'sabbia'], ['menta', 'lime'], ['azzurro'], ['lilla']];

// Preset di colori per le categorie: un elenco, oppure una funzione che ne prepara quanti ne servono
const PALETTE = {
  // Bianco ghiaccio, ambra calda, corallo terracotta, azzurro polvere, verde acqua spento, sabbia chiara, blu grafite
  'Ambra e ghiaccio': ['#f4f7fa', '#e8a849', '#e06d53', '#84bfe0', '#66bfa8', '#d9cfc1', '#16202a'],
  // Dal bianco caldo al nero freddo, in parti uguali tra le categorie
  'Bianco e nero': quanti => Array.from({ length: quanti }, (_, i) => tra('#f7f1e6', '#10161d', quanti > 1 ? i / (quanti - 1) : 0))
};
const tra = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
// Preset di nomi per le categorie
const NOMI = {
  'Base': ['Lavoro', 'Casa', 'Personale'],
  'Famiglia': ['Casa', 'Spesa', 'Bambini', 'Salute', 'Bollette', 'Tempo libero'],
  'Studio': ['Lezioni', 'Compiti', 'Esami', 'Ricerche', 'Tempo libero'],
  'Freelance': ['Clienti', 'Progetti', 'Preventivi', 'Fatture', 'Promozione'],
  'Creatività': ['Idee', 'Bozze', 'In corso', 'Revisioni', 'Consegne'],
  'Viaggio': ['Prenotazioni', 'Documenti', 'Bagagli', 'Da vedere', 'Spese']
};
// L'icona di partenza delle categorie con questi nomi; le altre hanno un'etichetta finché non se ne sceglie una
const ICONE_NOMI = {
  'Lavoro': 'briefcase', 'Casa': 'home-alt', 'Personale': 'user', 'Spesa': 'shopping-cart', 'Bambini': 'kid', 'Salute': 'heart-rate', 'Bollette': 'invoice',
  'Tempo libero': 'smile', 'Lezioni': 'graduation-cap', 'Compiti': 'edit-alt', 'Esami': 'clipboard-notes', 'Ricerche': 'microscope', 'Clienti': 'users-alt',
  'Progetti': 'rocket', 'Preventivi': 'calculator', 'Fatture': 'receipt', 'Promozione': 'megaphone', 'Idee': 'lightbulb-alt', 'Bozze': 'pen', 'In corso': 'hourglass',
  'Revisioni': 'sync', 'Consegne': 'package', 'Prenotazioni': 'ticket', 'Documenti': 'file-alt', 'Bagagli': 'suitcase', 'Da vedere': 'camera', 'Spese': 'wallet'
};
const CATEGORIE_MAX = 16;  // le membrane distinte che si possono disegnare

const $ = id => document.getElementById(id);
const crea = (tag, proprieta = {}, ...figli) => {
  const el = Object.assign(document.createElement(tag), proprieta);
  el.append(...figli);
  return el;
};
const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- Dati ---------- */

// attività: { id, testo, peso: 1|2|4, categoria, urgenza: null|{ tipo, numero, scadenza }, creata, completata: null|data, passi: [{ id, testo, fatto }],
//   e, solo se servono: nascondi: giorni prima della scadenza in cui riappare;
//   descrizione: testo libero; maiuscolo: vero se il titolo va scritto in maiuscolo; ripeti: { ogni, unita: chiave di UNITA, giorno: del mese in cui cade, prima: giorni prima della scadenza in cui riappare };
//   nascostaFino: per chi non ha scadenza, data in cui riappare o 0 se la si mostra a mano; inviata: [{ id, nome, quando }] }
const statoIniziale = () => ({
  categorie: [
    { id: 'lavoro', nome: tr('Lavoro'), colore: 'azzurro' },
    { id: 'casa', nome: tr('Casa'), colore: 'giallo' },
    { id: 'personale', nome: tr('Personale'), colore: 'corallo' }
  ],
  attivita: []
});

function leggi() {
  let grezzo = null;
  try {
    grezzo = localStorage.getItem(CHIAVE);
    if (!grezzo) return statoIniziale();
    const dati = JSON.parse(grezzo);
    if (!Array.isArray(dati.attivita) || !dati.categorie?.length) throw new Error('Dati non validi');
    return dati;
  } catch {
    // Dati illeggibili: se ne tiene una copia invece di sovrascriverli
    try { if (grezzo) localStorage.setItem(CHIAVE + '-copia', grezzo); } catch {}
    return statoIniziale();
  }
}

let stato = leggi();
let vista = 'cellule';

const passiDi = a => a.passi ?? [];  // le attività più vecchie non li hanno
const categoriaDi = a => stato.categorie.find(c => c.id === a.categoria) ?? stato.categorie[0];
const COLORE_LIBERO = /^#[0-9a-f]{6}$/;
const piatto = () => document.documentElement.dataset.aspetto === 'essenziale';
// Nell'aspetto essenziale un colore scelto a mano resta esattamente quello
const tinte = (categoria, unita = piatto()) => COLORI[categoria.colore] ?? (!COLORE_LIBERO.test(categoria.colore) ? COLORI.sabbia : unita ? [categoria.colore, categoria.colore] : sfuma(categoria.colore));
// Sui colori scelti a mano molto chiari, e sui grigi chiari, il testo è scuro. La stessa regola è in chiara(), in cellule.js
function chiaro({ colore }) {
  if (!COLORE_LIBERO.test(colore)) return false;
  const [r, g, b] = rgb(colore).map(v => v / 255);
  return r * 0.30 + g * 0.59 + b * 0.11 > (Math.max(r, g, b) - Math.min(r, g, b) < 0.2 ? 0.6 : 0.77);
}
const iconaDi = c => Object.hasOwn(ICONE, c.icona ?? '') ? c.icona
  : Object.entries(ICONE_NOMI).find(([nome]) => nome === c.nome || tr(nome) === c.nome)?.[1] ?? 'tag-alt';
const disegnoIcona = nome => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONE[nome]}"/></svg>`;
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

// Da un colore scelto liberamente ricava la seconda tinta: più luminosa, spostata verso il giallo, il ciano o il rosa
function sfuma(colore) {
  const [r, g, b] = rgb(colore).map(v => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  const verso = h < 45 || h >= 330 ? 26 : h < 75 ? -10 : h < 170 ? -26 : h < 240 ? -20 : 28;
  const h2 = (h + verso + 360) % 360, l2 = Math.min(0.92, l + 0.07), k = n => (n + h2 / 30) % 12, a = s * Math.min(l2, 1 - l2);
  const canale = n => Math.round(255 * (l2 - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0');
  return [colore, '#' + canale(0) + canale(8) + canale(4)];
}
function colora(el, categoria) {
  el.classList.add('colorato');
  el.classList.toggle('chiara', chiaro(categoria));
  el.style.setProperty('--sfumatura', `linear-gradient(${tinte(categoria, false)})`);
  el.style.setProperty('--tinta', `color-mix(in srgb, ${tinte(categoria, true)[0]} 70%, ${tinte(categoria, true)[1]})`);  // aspetto essenziale
}

/* ---------- Urgenza ---------- */

const ORA = 3600e3, GIORNO = 24 * ORA;
const nomeMese = new Intl.DateTimeFormat(LOCALE, { month: 'long' });
const MESI = Array.from({ length: 12 }, (_, m) => nomeMese.format(new Date(2026, m, 1)));
const fineMese = (anno, mese) => new Date(anno, mese + 1, 1).getTime() - 1;

// La settimana finisce la domenica sera
const fineSettimana = (d, dopo) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + (7 - d.getDay()) % 7 + 1 + dopo * 7).getTime() - 1;

// scadenza(adesso, numero): fino a quando c'è tempo. Senza scadenza l'urgenza non cambia mai
const URGENZE = {
  super: { nome: tr('Super urgente') },
  h8: { nome: tr('Entro 8h'), scadenza: d => d.getTime() + 8 * ORA },
  h12: { nome: tr('Entro 12h'), scadenza: d => d.getTime() + 12 * ORA },
  h24: { nome: tr('Entro 24h'), scadenza: d => d.getTime() + 24 * ORA },
  giorni: { nome: tr('Entro x giorni'), scadenza: (d, x) => d.getTime() + x * GIORNO },
  giorno: { nome: tr('Entro il giorno…'), scadenza: (d, fine) => fine },
  settimana: { nome: tr('Entro la settimana'), scadenza: d => fineSettimana(d, 0) },
  prossimaSettimana: { nome: tr('Entro la settimana prossima'), scadenza: d => fineSettimana(d, 1) },
  mese: { nome: tr('Entro il mese'), scadenza: d => fineMese(d.getFullYear(), d.getMonth()) },
  // Un mese già passato è quello dell'anno prossimo
  meseScelto: { nome: tr('Entro il mese di…'), scadenza: (d, m) => fineMese(d.getFullYear() + (m < d.getMonth() ? 1 : 0), m) },
  anno: { nome: tr("Entro l'anno"), scadenza: d => fineMese(d.getFullYear(), 11) },
  poi: { nome: tr('Prima o poi') }
};

// Da 0 (prima o poi) a 1 (super urgente). Cresce da sola man mano che la scadenza si avvicina
const NORMALE = 0.6;
function livelloTra(ms) {
  const ore = Math.max(ms / ORA, 1);
  return Math.min(0.95, Math.max(0.12, 0.9 - 0.111 * Math.log(ore / 8)));
}
function livello({ urgenza }) {
  if (!urgenza) return NORMALE;
  if (urgenza.tipo === 'super') return 1;
  if (urgenza.tipo === 'poi') return 0;
  return livelloTra(urgenza.scadenza - Date.now());
}
const scaduta = a => !!a.urgenza?.scadenza && a.urgenza.scadenza < Date.now();

// Una bolla può restare nascosta fino a qualche giorno prima della scadenza
// Chi non ha scadenza si nasconde a mano, fino a una data o finché non la si mostra
const riappare = a => a.urgenza?.scadenza ? (a.nascondi ? a.urgenza.scadenza - a.nascondi * GIORNO : 0)
  : a.urgenza?.tipo === 'super' || a.nascostaFino === undefined ? 0 : a.nascostaFino || Infinity;
const nascosta = a => !a.completata && riappare(a) > Date.now();

// Attività che si ripetono: completarle le sposta alla scadenza successiva
const UNITA = {
  giorni: { uno: 'giorno', tanti: 'giorni', durata: 1, prima: 1 },
  settimane: { uno: 'settimana', tanti: 'settimane', durata: 7, prima: 2 },
  mesi: { uno: 'mese', tanti: 'mesi', durata: 28, prima: 5 },
  anni: { uno: 'anno', tanti: 'anni', durata: 365, prima: 14 }
};
// La prima scadenza futura dopo quella data; quelle saltate non si recuperano
function prossima(scadenza, { ogni, unita, giorno }) {
  const adesso = Date.now(), d = new Date(scadenza);
  const passo = n => {
    const x = new Date(scadenza);
    if (unita === 'giorni' || unita === 'settimane') x.setDate(d.getDate() + n * ogni * UNITA[unita].durata);
    else {
      // Il 31 diventa l'ultimo giorno dei mesi più corti, poi torna 31
      x.setDate(1);
      x.setMonth(d.getMonth() + n * ogni * (unita === 'anni' ? 12 : 1));
      x.setDate(Math.min(giorno, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
    }
    return x.getTime();
  };
  // Per una scadenza molto vecchia si parte già vicino a oggi
  let n = Math.max(1, Math.floor((adesso - scadenza) / GIORNO / (ogni * UNITA[unita].durata * 1.11)) - 1);
  while (passo(n) <= adesso) n++;
  return passo(n);
}
const siRipete = a => !!a.ripeti && !!a.urgenza?.scadenza;
function riprogramma(a) {
  const scadenza = prossima(a.urgenza.scadenza, a.ripeti);
  a.urgenza = { tipo: 'giorno', numero: scadenza, scadenza };
  a.nascondi = a.ripeti.prima;
  a.passi = passiDi(a).map(p => ({ ...p, fatto: false }));
}

// Il tempo che resta, scritto nella bolla
// Dal testo più lungo al più corto: la bolla mostra il primo che ci sta
function timer(a) {
  if (!a?.urgenza?.scadenza) return [];
  if (scaduta(a)) return [tr('Scaduta')];
  const minuti = Math.max(1, Math.ceil((a.urgenza.scadenza - Date.now()) / 60e3));
  const g = tr('{n}g', { n: Math.floor(minuti / 1440) }), h = tr('{n}h', { n: Math.floor(minuti / 60) % 24 }), m = tr('{n}m', { n: minuti % 60 });
  if (minuti >= 1440) return [`${g} ${h} ${m}`, `${g} ${h}`, g];
  return [`${g} ${h} ${m}`, `${h} ${m}`, minuti >= 60 ? h : m];
}

// Quanto l'urgenza ingrandisce la bolla: da 0.7 a 1.8 volte l'area data dall'importanza
const ingrandisce = a => a.urgenza ? 0.7 * 2.57 ** livello(a) : 1;

// Ogni modifica passa da qui: salva, ridisegna e, se c'è un messaggio, offre Annulla
// Ctrl+Z torna indietro di un'azione alla volta, finché la pagina resta aperta
const PASSATO_MAX = 50;
let passato = [];         // le azioni fatte, dalla più vecchia: { attivita: differenze, categorie: differenze }
let annullaUltima = null;

// Cosa cambia tra due elenchi: per ogni voce toccata, com'era e com'è diventata (null se non c'è)
function differenze(prima, dopo) {
  const cerca = (elenco, id) => elenco.find(x => x.id === id) ?? null;
  const voci = [...new Set([...prima, ...dopo].map(x => x.id))]
    .map(id => ({ id, prima: cerca(prima, id), dopo: cerca(dopo, id) }))
    .filter(v => JSON.stringify(v.prima) !== JSON.stringify(v.dopo));
  return { voci, ordine: prima.map(x => x.id) };
}
// Rimette com'era solo ciò che l'azione ha toccato: quello arrivato intanto da altri dispositivi resta
function ripristina(elenco, { voci, ordine }, siToglie = () => true) {
  for (const { id, prima, dopo } of voci) {
    const i = elenco.findIndex(x => x.id === id);
    if (!prima) { if (i >= 0 && siToglie(id)) elenco.splice(i, 1); }
    else if (!dopo) { if (i < 0) elenco.push(prima); }
    else if (i >= 0) for (const k of new Set([...Object.keys(prima), ...Object.keys(dopo)])) {
      if (JSON.stringify(prima[k]) === JSON.stringify(dopo[k])) continue;
      if (k in prima) elenco[i][k] = prima[k];
      else delete elenco[i][k];
    }
  }
  const posto = x => { const i = ordine.indexOf(x.id); return i < 0 ? Infinity : i; };
  if (voci.some(v => !v.prima || !v.dopo)) elenco.sort((a, b) => posto(a) === posto(b) ? 0 : posto(a) - posto(b));
}
function annulla(azione) {
  if (!passato.includes(azione)) return;
  passato = passato.filter(x => x !== azione);
  const { attivita, categorie } = structuredClone(azione);
  ripristina(stato.attivita, attivita);
  // Una categoria che ora contiene attività non si toglie
  ripristina(stato.categorie, categorie, id => stato.categorie.length > 1 && !stato.attivita.some(a => a.categoria === id));
  for (const a of stato.attivita) if (!stato.categorie.some(c => c.id === a.categoria)) a.categoria = stato.categorie[0].id;
  salva();
  disegna();
}
addEventListener('keydown', e => {
  // Conta la lettera Z; con gli alfabeti non latini, il tasto dove sta la Z
  const tasto = e.key.toLowerCase(), zeta = tasto === 'z' || e.code === 'KeyZ' && !/^[a-z]$/.test(tasto);
  if (!zeta || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.repeat) return;
  // Mentre si scrive annulla il testo, come sempre; con una finestra aperta non cambia ciò che sta dietro
  if (document.querySelector('dialog[open]') || e.target.closest?.('textarea, input[type=text]')) return;
  e.preventDefault();
  const ultima = passato.at(-1);
  if (ultima) annulla(ultima);
  avvisa(tr(ultima ? 'Azione annullata' : 'Niente da annullare'));
});

// senzaRitorno: per ciò che è già partito verso qualcun altro, e che tornare indietro farebbe perdere
function modifica(azione, messaggio, senzaRitorno = false) {
  const prima = JSON.parse(JSON.stringify(stato));
  azione();
  const fatta = structuredClone({ attivita: differenze(prima.attivita, stato.attivita), categorie: differenze(prima.categorie, stato.categorie) });
  annullaUltima = () => annulla(fatta);
  if (!senzaRitorno && (fatta.attivita.voci.length || fatta.categorie.voci.length)) passato = [...passato, fatta].slice(-PASSATO_MAX);
  const salvato = salva();
  disegna();
  if (!salvato) avvisa(tr('Il browser non permette di salvare: le modifiche andranno perse.'));
  else if (messaggio) avvisa(messaggio, annullaUltima);
  else nascondiAvviso();
  return salvato;
}

function salva() {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(stato));
    Sincro.annota();
    return true;
  } catch {
    return false;
  }
}

// Modifiche fatte in un'altra scheda del browser
addEventListener('storage', e => {
  if (e.key !== CHIAVE) return;
  stato = leggi();
  nascondiAvviso();
  disegna();
});

/* ---------- Avviso ---------- */

let timerAvviso;
function nascondiAvviso() {
  clearTimeout(timerAvviso);
  $('avviso').replaceChildren();
}
function avvisa(messaggio, azione, etichetta = tr('Annulla azione')) {
  nascondiAvviso();
  $('avviso').append(crea('span', { textContent: messaggio }));
  if (azione) $('avviso').append(crea('button', {
    type: 'button',
    textContent: etichetta,
    onclick: () => { nascondiAvviso(); azione(); }
  }));
  timerAvviso = setTimeout(nascondiAvviso, 7000);
}

/* ---------- Cellule ---------- */

let tutteNascoste = false;
function disegnaCellule() {
  filtroCategorie.disegna();
  filtroUrgenze.disegna();
  // In ordine di categoria, lo stesso del menu
  const daFare = stato.attivita.filter(a => !a.completata), scelte = filtroCategorie.scelte();
  const passa = a => nascosta(a)
    ? scelte.has(NASCOSTE)
    : !scelte.size || scelte.has(categoriaDi(a).id) || scelte.has(INVIATE) && !!a.inviata;
  const aperte = stato.categorie.flatMap(c =>
    daFare.filter(a => categoriaDi(a) === c && passa(a) && filtroUrgenze.passa(tipoUrgenza(a))));
  const nascoste = !aperte.length && daFare.length > 0;
  tutteNascoste = nascoste && daFare.every(nascosta);
  $('vuoto').hidden = aperte.length > 0;
  $('vuoto-testo').textContent = tutteNascoste
    ? tr('Le tue bolle sono tutte nascoste.')
    : nascoste
    ? tr('Con i filtri scelti non ci sono attività.')
    : tr('Ogni attività diventa una bolla: più è importante e urgente, più è grande.');
  $('prima').hidden = nascoste;
  $('vedi-tutte').hidden = !nascoste;
  $('vedi-tutte').textContent = tutteNascoste ? tr('Mostra le bolle nascoste') : tr('Mostra tutte le attività');

  Cellule.disponi(aperte.map(a => {
    const c = categoriaDi(a);
    // Con dei passi la bolla cresce, per contenerli
    const peso = a.peso * ingrandisce(a) + Math.min(7, passiDi(a).length * 1.3);
    return { urgenza: livello(a), luce: a.urgenza?.tipo === 'super', timer: timer(a), id: a.id, testo: a.testo, descrizione: a.descrizione ?? '', maiuscolo: !!a.maiuscolo, peso, passi: passiDi(a), colori: tinte(c), chiara: chiaro(c), gruppo: c.id };
  }), { apri: apriScheda, completa, spunta, scegliIcona, aggiungi: categoria => apriScheda(null, categoria),
    gruppi: stato.categorie.map(c => ({ id: c.id, colori: tinte(c), chiara: chiaro(c), icona: disegnoIcona(iconaDi(c)), nome: c.nome })), aperte: daFare.length,
    colori: Object.entries(COLORI).map(([nome, tinte]) => ({ tinte, famiglia: SIMILI.findIndex(s => s.includes(nome)) })) });
}

/* ---------- Filtri ---------- */

const tipoUrgenza = a => scaduta(a) ? 'scaduta' : a.urgenza?.tipo ?? 'nessuna';

// Un menu a tendina con più scelte; nessuna scelta vuol dire tutte
function creaFiltro({ id, chiave, nome, tutte, voci }) {
  const menu = $(id), scritta = menu.querySelector('summary span'), elenco = menu.querySelector('.voci');
  let scelte = [];
  try { scelte = JSON.parse(localStorage.getItem(chiave)) ?? []; } catch {}

  const attive = () => voci().filter(v => scelte.includes(v.id));
  const passa = valore => !attive().length || attive().some(v => v.id === valore);
  function scegli(valori) {
    scelte = valori;
    try { localStorage.setItem(chiave, JSON.stringify(scelte)); } catch {}
  }

  // Il menu si chiude cliccando fuori o con Esc
  addEventListener('pointerdown', e => { if (!menu.contains(e.target)) menu.open = false; });
  menu.onkeydown = e => {
    if (e.key !== 'Escape') return;
    menu.open = false;
    menu.querySelector('summary').focus();
  };

  return {
    passa,
    scegli,
    scelte: () => new Set(attive().map(v => v.id)),
    azzera: () => scegli([]),
    // Un'attività appena salvata o ripristinata deve vedersi, anche se era filtrata
    rendiVisibile(valore) { if (!passa(valore)) scegli([...scelte, valore]); },
    disegna() {
      const ora = attive();
      // Il titolo resta fisso; un puntino dice che il filtro è attivo
      scritta.textContent = nome;
      menu.classList.toggle('attivo', ora.length > 0);
      scritta.parentElement.title = ora.map(v => v.nome).join(', ');
      const riga = (valore, testo, segnata, valori, ...pallino) => crea('label', {},
        crea('input', { type: 'checkbox', value: valore, checked: segnata, onchange: () => { scegli(valori); disegnaCellule(); } }),
        ...pallino, testo);
      const conFuoco = elenco.contains(document.activeElement) ? document.activeElement.value : null;
      elenco.replaceChildren(
        riga('', tutte, !ora.length, []),
        ...voci().map(v => {
          const segnata = ora.some(x => x.id === v.id), altre = ora.map(x => x.id).filter(x => x !== v.id);
          return riga(v.id, v.nome, segnata, segnata ? altre : [...altre, v.id], v.pallino());
        }));
      if (conFuoco !== null) [...elenco.querySelectorAll('input')].find(x => x.value === conFuoco)?.focus();
    }
  };
}

// Nel menu delle categorie, dopo quelle vere: raccolgono attività di qualunque categoria
const INVIATE = '*inviate', NASCOSTE = '*nascoste';
function voceSpeciale(id, nome, quali) {
  const n = stato.attivita.filter(a => !a.completata && quali(a)).length;
  return { id, nome: n ? `${nome} (${n})` : nome, pallino: () => crea('i', { className: 'speciale' }) };
}

const filtroCategorie = creaFiltro({
  id: 'filtro-categorie', chiave: CHIAVE + '-filtro', nome: tr('Categorie'), tutte: tr('Tutte le categorie'),
  voci: () => [
    ...stato.categorie.map(c => ({ id: c.id, nome: c.nome, pallino: () => { const p = crea('i'); colora(p, c); return p; } })),
    voceSpeciale(INVIATE, tr('Attività inviate'), a => a.inviata),
    voceSpeciale(NASCOSTE, tr('Nascoste'), nascosta)
  ]
});

// I pallini mostrano come l'urgenza spegne o accende un colore
const vociUrgenze = Object.entries(URGENZE).map(([id, { nome, scadenza }]) => {
  const forza = id === 'super' ? 1 : id === 'giorni' || id === 'giorno' || id === 'meseScelto' ? null : scadenza ? livelloTra(
    { h8: 8, h12: 12, h24: 24, settimana: 168, prossimaSettimana: 336, mese: 720, anno: 8760 }[id] * ORA) : 0;
  return { id, nome, pallino: () => {
    const p = crea('i', { className: id === 'super' ? 'luce' : '' });
    p.style.background = `color-mix(in srgb, #ff5a52 ${Math.round((forza ?? NORMALE) * 100)}%, #ebe8e9)`;
    return p;
  } };
});
vociUrgenze.unshift({ id: 'scaduta', nome: tr('Scaduta'), pallino: () => {
  const p = crea('i');
  p.style.background = '#b3261e';
  return p;
} });
const senzaUrgenza = { id: 'nessuna', nome: tr('Senza priorità'), pallino: () => crea('i') };
const filtroUrgenze = creaFiltro({
  id: 'filtro-urgenze', chiave: CHIAVE + '-filtro-urgenze', nome: tr('Priorità'), tutte: tr('Tutte le priorità'),
  // Le attività create prima che esistesse l'urgenza non ne hanno una
  voci: () => stato.attivita.some(a => !a.completata && !a.urgenza) ? [...vociUrgenze, senzaUrgenza] : vociUrgenze
});

$('vedi-tutte').onclick = () => { filtroCategorie.scegli(tutteNascoste ? [NASCOSTE] : []); filtroUrgenze.azzera(); disegnaCellule(); };

/* ---------- Archivio ---------- */

function disegnaArchivio() {
  const fatte = stato.attivita.filter(a => a.completata).sort((a, b) => b.completata - a.completata);
  $('archivio-vuoto').hidden = fatte.length > 0;
  $('svuota').hidden = !fatte.length;
  const data = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
  $('lista-archivio').replaceChildren(...fatte.map(a => {
    const riga = crea('li', {},
      crea('div', {},
        crea('strong', { textContent: a.testo }),
        ...(a.descrizione ? [crea('small', { textContent: a.descrizione })] : []),
        crea('small', { textContent: `${categoriaDi(a).nome}, ${data.format(a.completata)}${passiDi(a).length ? `, ${tr('step fatti: {n} di {m}', { n: passiDi(a).filter(p => p.fatto).length, m: passiDi(a).length })}` : ''}` })),
      crea('button', {
        type: 'button', className: 'testo', textContent: tr('Ripristina'),
        onclick: () => {
          filtroCategorie.rendiVisibile(categoriaDi(a).id);
          filtroUrgenze.rendiVisibile(tipoUrgenza(a));
          modifica(() => { trova(a.id).completata = null; }, tr('Attività ripristinata'));
        }
      }),
      crea('button', {
        type: 'button', className: 'testo', textContent: tr('Elimina'),
        onclick: () => eliminaAttivita(a.id)
      }));
    colora(riga, categoriaDi(a));
    return riga;
  }));
}

$('svuota').onclick = () => modifica(() => {
  stato.attivita = stato.attivita.filter(a => !a.completata);
}, tr('Archivio svuotato'));

/* ---------- Categorie ---------- */

function disegnaCategorie() {
  $('lista-categorie').replaceChildren(...stato.categorie.map(c => {
    const nome = crea('input', { type: 'text', value: c.nome, maxLength: 30 });
    nome.setAttribute('aria-label', tr('Nome della categoria'));
    nome.onchange = () => {
      const valore = nome.value.trim();
      if (!valore) nome.value = c.nome;
      else modifica(() => { stato.categorie.find(x => x.id === c.id).nome = valore; });
    };
    nome.onkeydown = e => { if (e.key === 'Enter') nome.blur(); };

    const colori = crea('div', { className: 'colori' }, ...Object.keys(COLORI).map(chiave => {
      const radio = crea('input', {
        type: 'radio', name: 'colore-' + c.id, checked: c.colore === chiave,
        onchange: () => {
          modifica(() => { stato.categorie.find(x => x.id === c.id).colore = chiave; });
          document.querySelector(`[name="colore-${c.id}"]:checked`).focus();
        }
      });
      radio.setAttribute('aria-label', tr(chiave));
      const campione = crea('span');
      colora(campione, { colore: chiave });
      return crea('label', {}, radio, campione);
    }));
    // L'ultimo cerchio apre la tavola dei colori
    const libero = COLORE_LIBERO.test(c.colore), tavola = crea('input', { type: 'color', value: libero ? c.colore : tinte(c)[0] });
    tavola.setAttribute('aria-label', tr('Scegli un altro colore'));
    tavola.onchange = () => modifica(() => { stato.categorie.find(x => x.id === c.id).colore = tavola.value.toLowerCase(); });
    const cerchio = crea('span');
    if (libero) colora(cerchio, c);
    colori.append(crea('label', { className: 'tavola' + (libero ? ' scelta' : ''), title: tr('Scegli un altro colore') }, tavola, cerchio));
    colori.setAttribute('role', 'radiogroup');
    colori.setAttribute('aria-label', tr('Colore di {nome}', { nome: c.nome }));

    const icona = crea('button', { type: 'button', className: 'icona', innerHTML: disegnoIcona(iconaDi(c)), onclick: () => scegliIcona(c.id) });
    icona.setAttribute('aria-label', tr('Icona di {nome}', { nome: c.nome }));
    icona.title = tr("Scegli un'icona");
    icona.dataset.categoria = c.id;
    colora(icona, c);
    const riga = crea('li', {}, icona, nome);
    if (stato.categorie.length > 1) riga.append(crea('button', {
      type: 'button', className: 'testo', textContent: tr('Elimina'), onclick: () => eliminaCategoria(c)
    }));
    riga.append(colori);
    return riga;
  }));
}

// Un'icona per ogni categoria: sta nella bolla al centro del gruppo
function scegliIcona(id) {
  const c = stato.categorie.find(x => x.id === id);
  if (!c) return;
  $('icona-titolo').textContent = tr('Icona di {nome}', { nome: c.nome });
  const ora = iconaDi(c);
  $('icone').replaceChildren(...Object.keys(ICONE).map(nome => {
    const b = crea('button', { type: 'button', className: 'icona', innerHTML: disegnoIcona(nome), title: nome.replaceAll('-', ' '), onclick: () => {
      $('finestra-icona').close();
      if (nome !== ora) modifica(() => { stato.categorie.find(x => x.id === id).icona = nome; });
      document.querySelector(`#lista-categorie [data-categoria="${CSS.escape(id)}"]`)?.focus();
    } });
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', nome === ora);
    return b;
  }));
  $('finestra-icona').showModal();
  const scelta = $('icone').querySelector('[aria-pressed=true]');
  scelta.scrollIntoView({ block: 'center' });
  scelta.focus({ preventScroll: true });
}
$('icona-chiudi').onclick = () => $('finestra-icona').close();

$('palette').append(...Object.entries(PALETTE).map(([nome, colori]) => crea('button', {
  type: 'button', className: 'preset', onclick: () => usaColori(colori)
}, crea('span', { className: 'strisce' }, ...(typeof colori === 'function' ? colori(7) : colori).map(colore => {
  const i = crea('i');
  colora(i, { colore });
  return i;
})), tr(nome))));
$('nomi-pronti').append(...Object.entries(NOMI).map(([nome, voci]) => crea('button', {
  type: 'button', className: 'preset', onclick: () => usaNomi(voci.map(v => ({ nome: tr(v) })))
}, crea('strong', { textContent: tr(nome) }), crea('small', { textContent: voci.map(v => tr(v)).join(', ') }))));

function usaColori(elenco) {
  const colori = typeof elenco === 'function' ? elenco(stato.categorie.length) : elenco;
  modifica(() => stato.categorie.forEach((c, i) => { c.colore = colori[i % colori.length]; }), tr('Colori applicati'));
}

const coloreNuovo = usati => Object.keys(COLORI).find(k => !usati.includes(k)) ?? Object.keys(COLORI)[usati.length % 8];

// voci: [{ nome, colore? }]. Le categorie con delle attività, anche in archivio, non si toccano
function usaNomi(voci) {
  const uguale = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
  const restano = stato.categorie.filter(c => stato.attivita.some(a => categoriaDi(a) === c) || voci.some(v => uguale(v.nome, c.nome)));
  const mancano = voci.filter((v, i) => !restano.some(c => uguale(c.nome, v.nome)) && voci.findIndex(x => uguale(x.nome, v.nome)) === i)
    .slice(0, Math.max(0, CATEGORIE_MAX - restano.length));
  if (!mancano.length && restano.length === stato.categorie.length) { avvisa(tr('Queste categorie ci sono già.')); return; }
  modifica(() => {
    stato.categorie = restano;
    for (const v of mancano) stato.categorie.push({ id: nuovoId(), nome: v.nome, colore: v.colore ?? coloreNuovo(stato.categorie.map(c => c.colore)) });
  }, tr('Categorie aggiornate'));
}

// Un file di testo scelto dalla persona, o null se è troppo grande per essere un preset
function scegliFile(tasto, campo, usa) {
  $(tasto).onclick = () => $(campo).click();
  $(campo).onchange = async () => {
    const file = $(campo).files[0];
    $(campo).value = '';
    if (file) usa(file.size < 200000 ? await file.text() : '');
  };
}
scegliFile('carica-colori', 'file-colori', testo => {
  // Con o senza #: i siti di palette esportano in tutti e due i modi
  const trova = re => [...new Set([...testo.matchAll(re)].map(m => '#' + m[1].toLowerCase()))].slice(0, CATEGORIE_MAX);
  let colori = trova(/#([0-9a-f]{6})\b/gi);
  if (!colori.length) colori = trova(/\b([0-9a-f]{6})\b/gi);
  if (colori.length) usaColori(colori);
  else avvisa(tr('In questo file non ci sono codici di colori.'));
});
scegliFile('carica-nomi', 'file-nomi', testo => {
  const voci = /[\0\uFFFD]/.test(testo) ? [] : testo.split(/\r?\n/).slice(0, 200).map(riga => {
    const colore = riga.match(/#[0-9a-f]{6}\b/i)?.[0].toLowerCase();
    const nome = riga.replace(/#[0-9a-f]{6}\b/i, '').replace(/^[\s"'\-•*]+|[\s"',;:]+$/g, '').slice(0, 30).trim();
    return { nome, ...(colore && { colore }) };
  }).filter(v => v.nome).slice(0, CATEGORIE_MAX);
  if (voci.length) usaNomi(voci);
  else avvisa(tr('In questo file non ci sono nomi.'));
});

function eliminaCategoria(c) {
  const destinazione = stato.categorie.find(x => x.id !== c.id);
  const spostate = stato.attivita.some(a => a.categoria === c.id);
  modifica(() => {
    stato.categorie = stato.categorie.filter(x => x.id !== c.id);
    for (const a of stato.attivita) if (a.categoria === c.id) a.categoria = destinazione.id;
  }, spostate ? tr('Categoria eliminata, attività spostate in {nome}', { nome: destinazione.nome }) : tr('Categoria eliminata'));
}

$('nuova-categoria').onclick = () => {
  const colore = coloreNuovo(stato.categorie.map(c => c.colore));
  modifica(() => stato.categorie.push({ id: nuovoId(), nome: tr('Nuova categoria'), colore }));
  const nome = $('lista-categorie').lastChild.querySelector('input');
  nome.focus();
  nome.select();
};

/* ---------- Attività ---------- */

const trova = id => stato.attivita.find(a => a.id === id);

// Il suono di quando una bolla nasce o viene completata.
// Si scarica subito e si tiene pronto, così parte senza ritardo
const SUONO = 'audio/Audio_bolla.mp3';
const INIZIO_SUONO = 0.13;  // secondi: prima, nel file, c'è silenzio
const datiSuono = location.protocol === 'file:' ? Promise.reject() : fetch(SUONO).then(r => r.ok ? r.arrayBuffer() : Promise.reject());
datiSuono.catch(() => {});
let audio = null, suonoPronto = null;
async function suona() {
  try {
    // Il contesto si può creare solo durante un clic
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume();
    suonoPronto ??= await audio.decodeAudioData((await datiSuono).slice(0));
    const fonte = audio.createBufferSource();
    fonte.buffer = suonoPronto;
    fonte.connect(audio.destination);
    fonte.start(0, INIZIO_SUONO);
  } catch {
    new Audio(SUONO).play().catch(() => {});  // aperta con doppio clic sul file
  }
}

function spunta(id, idPasso) {
  modifica(() => {
    const passo = trova(id).passi.find(p => p.id === idPasso);
    passo.fatto = !passo.fatto;
  });
  if (trova(id).passi.every(p => p.fatto)) avvisa(tr('Tutti gli step sono fatti.'), () => completa(id), tr('Completa attività'));
}

function completa(id) {
  suona();
  if (siRipete(trova(id))) {
    if (!modifica(() => riprogramma(trova(id)))) return;
    const a = trova(id), si = nascosta(a);
    return avvisa(tr(si ? 'Fatto! Riapparirà {data}' : 'Fatto! Prossima scadenza {data}', { data: dataLunga.format(si ? riappare(a) : a.urgenza.scadenza) }), annullaUltima);
  }
  modifica(() => { trova(id).completata = Date.now(); }, tr('Fatto!'));
}
function eliminaAttivita(id) {
  modifica(() => { stato.attivita = stato.attivita.filter(a => a.id !== id); }, tr('Attività eliminata'));
}

let bozza = [];           // passi nella scheda aperta, salvati solo alla conferma
let inModifica = null;    // id dell'attività aperta, null se è nuova
let ultimaCategoria = null;

$('urgenza-mese').append(...MESI.map((m, i) => crea('option', { value: i, textContent: m })));
let urgenzaCambiata = false;  // se non la si tocca, la scadenza resta quella di prima

function leggiUrgenza() {
  const tipo = $('urgenza').value;
  if (!tipo) return null;
  if (tipo === 'scaduta') return trova(inModifica)?.urgenza ?? null;
  const [anno, mese, giorno] = $('urgenza-data').value.split('-').map(Number);
  const numero = tipo === 'giorni' ? Number($('urgenza-giorni').value)
    : tipo === 'meseScelto' ? Number($('urgenza-mese').value)
    : tipo === 'giorno' && giorno ? new Date(anno, mese - 1, giorno + 1).getTime() - 1 : null;
  return { tipo, numero, scadenza: URGENZE[tipo].scadenza?.(new Date(), numero) ?? null };
}

const dataLunga = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function mostraUrgenza(urgenza) {
  const tipo = $('urgenza').value;
  $('urgenza-giorni').hidden = $('urgenza-giorni').disabled = tipo !== 'giorni';
  $('urgenza-data').hidden = $('urgenza-data').disabled = tipo !== 'giorno';
  $('urgenza-mese').hidden = tipo !== 'meseScelto';
  const fine = urgenza?.scadenza;
  const valida = fine && $('urgenza-giorni').checkValidity() && $('urgenza-data').checkValidity();
  $('scadenza').textContent = valida ? tr(fine < Date.now() ? 'Scaduta {data}' : 'Scade {data}', { data: dataLunga.format(fine) }) : '';
  mostraNascondi(valida ? fine : null);
  mostraRipeti(valida ? fine : null);
}

// Con una scadenza si nasconde fino a qualche giorno prima, se manca più di un giorno; senza, a mano
function mostraNascondi(fine) {
  const aMano = ['poi', ''].includes($('urgenza').value);
  const possibile = aMano || fine > Date.now() + GIORNO, si = possibile && $('nascondi').checked;
  $('nascosta-fino').hidden = $('nascondi-data').disabled = !si || !aMano;
  $('riga-nascondi').hidden = !possibile;
  $('riga-nascondi').dataset.fine = fine ?? '';
  $('quando-riappare').hidden = $('nascondi-giorni').disabled = !si || aMano;
  const quando = fine - Number($('nascondi-giorni').value) * GIORNO;
  $('nascondi-nota').textContent = si && aMano
    ? ($('nascondi-data').value ? '' : tr('Senza data resta nascosta finché non la mostri tu: la ritrovi in Categorie, alla voce Nascoste.'))
    : !si || !$('nascondi-giorni').checkValidity() ? ''
    : quando > Date.now() ? tr('Riapparirà {data}', { data: dataLunga.format(quando) })
    : tr('Manca già meno tempo: la bolla resta visibile.');
}
$('nascondi').onchange = $('nascondi-data').oninput = $('nascondi-giorni').oninput = () => mostraNascondi(Number($('riga-nascondi').dataset.fine));

// Si ripete solo ciò che ha una scadenza
let giornoRipeti = null;  // giorno del mese in cui cade: si conserva se la scadenza non cambia
const nomiUnita = () => {
  const n = Number($('ripeti-ogni').value);
  for (const o of $('ripeti-unita').options) o.textContent = tr(UNITA[o.value][n === 1 ? 'uno' : 'tanti'], { n });
};
$('ripeti-unita').append(...Object.keys(UNITA).map(value => crea('option', { value })));
function leggiRipeti(fine) {
  return {
    ogni: Number($('ripeti-ogni').value), unita: $('ripeti-unita').value, prima: Number($('ripeti-prima').value),
    giorno: !urgenzaCambiata && giornoRipeti || new Date(fine).getDate()
  };
}
function mostraRipeti(fine) {
  const si = !!fine && $('ripeti').checked;
  $('riga-ripeti').hidden = !fine;
  $('riga-ripeti').dataset.fine = fine ?? '';
  $('come-ripete').hidden = $('ripeti-riappare').hidden = $('ripeti-ogni').disabled = $('ripeti-prima').disabled = !si;
  nomiUnita();
  $('ripeti-nota').textContent = si && $('ripeti-ogni').checkValidity()
    ? tr('Quando la completi, la prossima scadenza sarà {data}', { data: dataLunga.format(prossima(fine, leggiRipeti(fine))) }) : '';
}
const ridisegnaRipeti = () => mostraRipeti(Number($('riga-ripeti').dataset.fine) || null);
$('ripeti').onchange = $('ripeti-ogni').oninput = $('ripeti-prima').oninput = ridisegnaRipeti;
$('ripeti-unita').onchange = () => { $('ripeti-prima').value = UNITA[$('ripeti-unita').value].prima; ridisegnaRipeti(); };

$('urgenza').onchange = $('urgenza-data').oninput = $('urgenza-mese').onchange = $('urgenza-giorni').oninput = () => {
  urgenzaCambiata = true;
  mostraUrgenza(null);  // prima mostra il campo giusto, poi calcola la scadenza
  mostraUrgenza(leggiUrgenza());
};

function disegnaPassi() {
  $('lista-passi').replaceChildren(...bozza.map(p => {
    const fatto = crea('input', { type: 'checkbox', checked: p.fatto, onchange: () => { p.fatto = fatto.checked; } });
    fatto.setAttribute('aria-label', tr('Fatto: {testo}', p));
    const testo = crea('input', { type: 'text', value: p.testo, maxLength: 60, oninput: () => { p.testo = testo.value; } });
    testo.setAttribute('aria-label', tr('Testo dello step'));
    const togli = crea('button', { type: 'button', className: 'testo', textContent: '×', onclick: () => {
      bozza = bozza.filter(x => x !== p);
      disegnaPassi();
      $('nuovo-passo').focus();
    } });
    togli.setAttribute('aria-label', tr('Elimina lo step: {testo}', p));
    const sposta = crea('button', { type: 'button', className: 'sposta', title: tr('Trascina per cambiare ordine') });
    sposta.setAttribute('aria-label', tr('Sposta lo step: {testo}. Usa le frecce su e giù', p));
    const riga = crea('li', { className: 'riga-passo' }, sposta, fatto, testo, togli);
    // Si sposta la riga vicina, mai quella trascinata: così non perde la presa
    const scambia = verso => {
      const vicina = verso < 0 ? riga.previousElementSibling : riga.nextElementSibling;
      if (!vicina) return;
      if (verso < 0) riga.after(vicina); else riga.before(vicina);
      const i = bozza.indexOf(p);
      [bozza[i], bozza[i + verso]] = [bozza[i + verso], bozza[i]];
    };
    sposta.onpointerdown = e => {
      if (e.button) return;
      sposta.setPointerCapture(e.pointerId);
      riga.classList.add('presa');
    };
    sposta.onpointermove = e => {
      if (!riga.classList.contains('presa')) return;
      const centro = x => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; };
      while (riga.previousElementSibling && e.clientY < centro(riga.previousElementSibling)) scambia(-1);
      while (riga.nextElementSibling && e.clientY > centro(riga.nextElementSibling)) scambia(1);
    };
    sposta.onlostpointercapture = () => riga.classList.remove('presa');
    sposta.onkeydown = e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      scambia(e.key === 'ArrowUp' ? -1 : 1);
      riga.scrollIntoView({ block: 'nearest' });
    };
    return riga;
  }));
  $('ordine-passi').hidden = bozza.length < 2;
}

function aggiungiPasso() {
  const testo = $('nuovo-passo').value.trim();
  if (testo) bozza.push({ id: nuovoId(), testo, fatto: false });
  $('nuovo-passo').value = '';
}
$('aggiungi-passo').onclick = () => {
  aggiungiPasso();
  disegnaPassi();
  $('nuovo-passo').focus();
};
$('nuovo-passo').onkeydown = e => {
  // Invio aggiunge il passo; a campo vuoto conferma la scheda
  if (e.key !== 'Enter' || e.isComposing || !e.target.value.trim()) return;
  e.preventDefault();
  $('aggiungi-passo').click();
  $('nuovo-passo').scrollIntoView({ block: 'nearest' });
};

const categoriaProposta = () => stato.categorie.find(c => c.id === ultimaCategoria) ?? stato.categorie[0];
function disegnaSceltaCategoria(dove, scelta) {
  dove.replaceChildren(...stato.categorie.map(c => {
    const pallino = crea('i');
    colora(pallino, c);
    return crea('label', {},
      crea('input', { type: 'radio', name: 'categoria', value: c.id, checked: c === scelta }),
      crea('span', {}, pallino, c.nome));
  }));
}

// categoria: quella già scelta per una nuova attività
function apriScheda(id = null, categoria) {
  inModifica = id;
  const a = id && trova(id);
  const scelta = a ? categoriaDi(a) : stato.categorie.find(c => c.id === categoria) ?? categoriaProposta();

  $('scheda-titolo').textContent = a ? tr('Modifica attività') : tr('Nuova attività');
  $('salva').textContent = a ? tr('Salva') : tr('Aggiungi');
  $('elimina').hidden = !a;
  $('invia-a').hidden = !a || !Sincro.possibile;
  $('testo').value = a ? a.testo : '';
  $('descrizione').value = a?.descrizione ?? '';
  $('maiuscolo').checked = !!a?.maiuscolo;
  $('testo').setCustomValidity('');
  document.querySelector(`[name="peso"][value="${a ? a.peso : 2}"]`).checked = true;
  disegnaSceltaCategoria($('scelta-categoria'), scelta);
  // "Senza urgenza" c'è solo per le attività che non l'hanno mai avuta
  $('urgenza').replaceChildren(
    ...(a && !a.urgenza ? [crea('option', { value: '', textContent: tr('Senza priorità') })] : []),
    // Da scaduta si può scegliere di nuovo qualunque voce, e il tempo riparte da adesso
    ...(a && scaduta(a) ? [crea('option', { value: 'scaduta', textContent: tr('Scaduta') })] : []),
    ...Object.entries(URGENZE).map(([valore, x]) => crea('option', { value: valore, textContent: x.nome })));
  $('urgenza').value = !a ? 'settimana' : scaduta(a) ? 'scaduta' : a.urgenza?.tipo ?? '';
  $('urgenza-giorni').value = a?.urgenza?.tipo === 'giorni' ? a.urgenza.numero : 3;
  $('urgenza-mese').value = a?.urgenza?.tipo === 'meseScelto' ? a.urgenza.numero : (new Date().getMonth() + 1) % 12;
  const dueCifre = n => String(n).padStart(2, '0'), scritta = d => `${d.getFullYear()}-${dueCifre(d.getMonth() + 1)}-${dueCifre(d.getDate())}`;
  $('urgenza-data').min = scritta(new Date());
  $('urgenza-data').value = scritta(new Date(a?.urgenza?.tipo === 'giorno' && !scaduta(a) ? a.urgenza.scadenza : Date.now() + 7 * GIORNO));
  const fino = a?.nascostaFino, ancora = fino === 0 || fino > Date.now();
  $('nascondi').checked = !!a?.nascondi || ancora;
  $('nascondi-data').min = scritta(new Date(Date.now() + GIORNO));
  $('nascondi-data').value = ancora && fino ? scritta(new Date(fino)) : '';
  $('nascondi-giorni').value = a?.nascondi ?? 3;
  const r = a?.ripeti;
  $('ripeti').checked = !!r;
  $('ripeti-ogni').value = r?.ogni ?? 1;
  $('ripeti-unita').value = r?.unita ?? 'mesi';
  $('ripeti-prima').value = r?.prima ?? UNITA.mesi.prima;
  giornoRipeti = r?.giorno ?? null;
  $('inviata-a').hidden = !a?.inviata;
  if (a?.inviata) $('inviata-a').textContent = tr('Inviata a {nome}', { nome: a.inviata.map(x => x.nome).join(', ') });
  urgenzaCambiata = !a;
  mostraUrgenza(a ? a.urgenza : leggiUrgenza());
  bozza = a ? passiDi(a).map(p => ({ ...p })) : [];
  $('nuovo-passo').value = '';
  disegnaPassi();
  $('scheda').showModal();
  $('testo').focus();
}

function aggiornaAttivita(a, campi) {
  delete a.nascondi;  // ci sono solo quando servono
  delete a.nascostaFino;
  delete a.descrizione;
  delete a.maiuscolo;
  delete a.ripeti;
  Object.assign(a, campi);
}

// I dati scritti nella scheda, o null se manca il testo
function leggiScheda() {
  const testo = $('testo').value.trim().replace(/\s+/g, ' ');
  if (!testo) {
    $('testo').setCustomValidity(tr('Scrivi cosa devi fare.'));
    $('testo').reportValidity();
    return null;
  }
  const dati = new FormData($('testo').form);
  aggiungiPasso();  // anche quello scritto ma non ancora aggiunto
  const passi = bozza.map(p => ({ ...p, testo: p.testo.trim() })).filter(p => p.testo);
  const campi = { passi, testo, peso: Number(dati.get('peso')), categoria: dati.get('categoria') };
  const descrizione = $('descrizione').value.trim();
  if (descrizione) campi.descrizione = descrizione;
  if ($('maiuscolo').checked) campi.maiuscolo = true;
  campi.urgenza = urgenzaCambiata ? leggiUrgenza() : trova(inModifica)?.urgenza ?? null;
  if (!$('riga-nascondi').hidden && $('nascondi').checked) {
    if (campi.urgenza?.scadenza) campi.nascondi = Number($('nascondi-giorni').value);
    else {
      const [anno, mese, giorno] = $('nascondi-data').value.split('-').map(Number);
      campi.nascostaFino = giorno ? new Date(anno, mese - 1, giorno).getTime() : 0;
    }
  }
  if (!$('riga-ripeti').hidden && $('ripeti').checked && campi.urgenza?.scadenza) campi.ripeti = leggiRipeti(campi.urgenza.scadenza);
  return campi;
}

$('scheda').querySelector('form').onsubmit = e => {
  const campi = leggiScheda();
  if (!campi) { e.preventDefault(); return; }
  const esistente = inModifica && trova(inModifica);
  ultimaCategoria = campi.categoria;
  filtroCategorie.rendiVisibile(campi.categoria);
  filtroUrgenze.rendiVisibile(tipoUrgenza(campi));
  if (!esistente) mostra('cellule');
  if (!esistente) suona();
  modifica(() => {
    if (esistente) aggiornaAttivita(esistente, campi);
    else stato.attivita.push({ id: nuovoId(), ...campi, creata: Date.now(), completata: null });
  }, !nascosta(campi) ? undefined
    : riappare(campi) === Infinity ? tr('Bolla nascosta: la ritrovi in Categorie')
    : tr('Bolla nascosta. Riapparirà {data}', { data: dataLunga.format(riappare(campi)) }));
};
$('testo').oninput = () => $('testo').setCustomValidity('');
// Invio conferma, Maiusc+Invio non serve: i testi sono su una riga logica
$('testo').onkeydown = e => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    e.target.form.requestSubmit();
  }
};
$('annulla').onclick = () => $('scheda').close();
$('elimina').onclick = () => {
  $('scheda').close();
  eliminaAttivita(inModifica);
};
$('nuova').onclick = $('prima').onclick = () => apriScheda();

/* ---------- Copia delle attività ---------- */

$('esporta').onclick = () => {
  const oggi = new Date(), due = n => String(n).padStart(2, '0');
  const contenuto = JSON.stringify({ app: 'todubbles', versione: 1, ...stato }, null, 2);
  const indirizzo = URL.createObjectURL(new Blob([contenuto], { type: 'application/json' }));
  const a = crea('a', { href: indirizzo, download: `todubbles-${oggi.getFullYear()}-${due(oggi.getMonth() + 1)}-${due(oggi.getDate())}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(indirizzo), 60e3);
};

// File e copie online possono arrivare da chiunque: si tiene solo ciò che l'app conosce
const testoValido = (x, massimo) => typeof x === 'string' ? x.trim().slice(0, massimo) : '';
const dataValida = x => Number.isFinite(x) ? x : null;
function controllaCategoria(c) {
  if (!testoValido(c?.id, 60) || !testoValido(c.nome, 60)) return null;
  return { id: testoValido(c.id, 60), nome: testoValido(c.nome, 60), colore: Object.hasOwn(COLORI, c.colore) || COLORE_LIBERO.test(c.colore) ? c.colore : 'sabbia',
    ...(Object.hasOwn(ICONE, c.icona ?? '') && { icona: c.icona }) };
}
function controllaAttivita(a) {
  if (!testoValido(a?.id, 60) || !testoValido(a.testo, 140)) return null;
  const u = a.urgenza, conosciuta = u && Object.hasOwn(URGENZE, u.tipo) && (!URGENZE[u.tipo].scadenza || dataValida(u.scadenza) !== null);
  const inviata = (Array.isArray(a.inviata) ? a.inviata : []).filter(x => testoValido(x?.id, 9) && testoValido(x.nome, 30))
    .map(x => ({ id: testoValido(x.id, 9), nome: testoValido(x.nome, 30), quando: dataValida(x.quando) }));
  const r = a.ripeti, tra = (x, massimo) => Number.isInteger(x) && x > 0 && x <= massimo;
  const ripeti = conosciuta && dataValida(u.scadenza) !== null && tra(r?.ogni, 99) && Object.hasOwn(UNITA, r.unita) && tra(r.prima, 999) && tra(r.giorno, 31)
    ? { ogni: r.ogni, unita: r.unita, giorno: r.giorno, prima: r.prima } : null;
  return {
    id: testoValido(a.id, 60),
    passi: (Array.isArray(a.passi) ? a.passi : []).filter(p => testoValido(p?.testo, 60))
      .map(p => ({ id: testoValido(p.id, 60) || nuovoId(), testo: testoValido(p.testo, 60), fatto: p.fatto === true })),
    testo: testoValido(a.testo, 140),
    peso: [1, 2, 4].includes(a.peso) ? a.peso : 2,
    categoria: testoValido(a.categoria, 60),
    urgenza: conosciuta ? { tipo: u.tipo, numero: dataValida(u.numero), scadenza: dataValida(u.scadenza) } : null,
    creata: dataValida(a.creata) ?? Date.now(),
    completata: dataValida(a.completata),
    ...(Number.isInteger(a.nascondi) && a.nascondi > 0 && a.nascondi < 1000 && { nascondi: a.nascondi }),
    ...(dataValida(a.nascostaFino) !== null && { nascostaFino: a.nascostaFino }),
    ...(testoValido(a.descrizione, 300) && { descrizione: testoValido(a.descrizione, 300) }),
    ...(a.maiuscolo === true && { maiuscolo: true }),
    ...(ripeti && { ripeti }),
    ...(inviata.length && { inviata })
  };
}
function controllaCopia(dati) {
  if (!Array.isArray(dati?.attivita) || !Array.isArray(dati.categorie)) throw new Error('Non è una copia di Todubbles');
  const categorie = dati.categorie.map(controllaCategoria).filter(Boolean);
  if (!categorie.length) throw new Error('Mancano le categorie');
  const attivita = dati.attivita.map(controllaAttivita).filter(Boolean);
  for (const a of attivita) if (!categorie.some(c => c.id === a.categoria)) a.categoria = categorie[0].id;
  return { categorie, attivita };
}

// Le attività del file si aggiungono; se una c'è già, vale quella del file
function unisci(prima, nuove) {
  const mappa = new Map(prima.map(x => [x.id, x]));
  for (const x of nuove) mappa.set(x.id, x);
  return [...mappa.values()];
}

$('importa').onclick = () => $('file-copia').click();
$('file-copia').onchange = async () => {
  const file = $('file-copia').files[0];
  $('file-copia').value = '';  // così si può scegliere di nuovo lo stesso file
  if (!file) return;
  let copia;
  try { copia = controllaCopia(JSON.parse(await file.text())); }
  catch { avvisa(tr('Questo file non è una copia di Todubbles.')); return; }
  const n = copia.attivita.length;
  modifica(() => {
    if (!stato.attivita.length) stato = copia;
    else {
      stato.categorie = unisci(stato.categorie, copia.categorie);
      stato.attivita = unisci(stato.attivita, copia.attivita);
    }
  }, n === 1 ? tr('1 attività importata.') : tr('{n} attività importate.', { n }));
};

/* ---------- Installazione ---------- */

const installata = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let invito = null;  // il browser lo consegna quando l'app si può installare

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  invito = e;
  $('installazione').hidden = false;
});
$('installa').onclick = async () => {
  if (!invito) return;
  invito.prompt();
  await invito.userChoice;
  invito = null;  // vale una volta sola: se serve, il browser ne manda un altro
  $('installazione').hidden = true;
};
addEventListener('appinstalled', () => { $('installazione').hidden = true; });

// iPhone e iPad non hanno un tasto: si installa dal menu Condividi
const apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (apple && !installata()) {
  $('installa').hidden = true;
  $('come-installare').textContent = tr('In Safari tocca Condividi, poi "Aggiungi alla schermata Home". Si apre a tutto schermo e funziona anche senza connessione.');
  $('installazione').hidden = false;
}
if (location.protocol !== 'file:') navigator.serviceWorker?.register('sw.js').catch(console.error);
// Chiede al browser di non cancellare le attività quando manca spazio
if (installata()) navigator.storage?.persist?.().catch(() => {});

/* ---------- ID e dispositivi ---------- */

const SITO = 'https://theanonimamacelleria.github.io/todubbles/';

async function copia(testo, messaggio) {
  try {
    await navigator.clipboard.writeText(testo);
    avvisa(messaggio);
    return true;
  } catch {
    avvisa(testo);  // il browser non permette di copiare: almeno si legge
    return false;
  }
}
$('mio-id').onclick = $('copia-id').onclick = async () => {
  const copiato = await copia(Sincro.id(), tr('ID copiato'));
  // Senza ricezione attiva l'ID non serve a chi lo riceve
  if (copiato && Sincro.possibile && !Scambio.attivo()) avvisa(tr('ID copiato. Per ricevere bolle va attivata la ricezione.'), attivaScambio, tr('Attiva'));
};

function disegnaDispositivi() {
  $('mio-id').hidden = !Sincro.id();
  $('mio-id').textContent = `ID ${Sincro.id()}`;
  const situazione = Sincro.situazione(), collegato = situazione !== 'spento';
  $('dispositivi').hidden = !Sincro.possibile || !Sincro.id();
  $('dispositivi-testo').textContent = tr({
    spento: 'Collega telefono e computer per avere le stesse attività su tutti. Una copia cifrata passa da un servizio online: possono leggerla solo i tuoi dispositivi.',
    ok: 'Collegato: le modifiche arrivano da sole sugli altri dispositivi.',
    attesa: 'Collegato, in attesa della connessione. Le modifiche partiranno appena possibile.',
    errore: 'Collegato, ma il servizio online non risponde. Le modifiche restano qui e partiranno appena possibile.'
  }[Sincro.secondaria() && collegato ? 'ok' : situazione]);
  for (const id of ['collega', 'ho-codice']) $(id).hidden = collegato;
  for (const id of ['mostra-codice', 'scollega', 'elimina-online']) $(id).hidden = !collegato;
  $('dove-restano').textContent = tr(collegato
    ? 'Esporta una copia per conservarle anche in un file.'
    : 'Restano solo su questo dispositivo. Esporta una copia per non perderle o per portarle altrove.');
}

// Esegue un'operazione online tenendo spento il tasto; dice se è riuscita
async function online(tasto, azione, mostraErrore = avvisa) {
  tasto.disabled = true;
  try {
    await azione();
    return true;
  } catch (e) {
    const noti = {
      codice: 'Il codice non è giusto: controlla di averlo scritto tutto.',
      sconosciuto: 'Nessun dispositivo è collegato con questo codice.',
      id: "L'ID non è giusto: sono 8 lettere e numeri, come K7P4-M9XD.",
      mio: 'Questo è il tuo ID: serve quello di un\'altra persona.',
      nessuno: "Nessuno riceve bolle con questo ID. Controllalo, o chiedi all'altra persona di attivare la ricezione in Archivio.",
      occupato: 'Questo ID risulta già usato da qualcun altro. Scrivi a chi ti ha dato Todubbles.'
    };
    if (!noti[e.message]) console.error(e);
    mostraErrore(tr(noti[e.message] ?? 'Non riesco a collegarmi. Controlla la connessione e riprova.'));
    return false;
  } finally {
    tasto.disabled = false;
  }
}

async function mostraCodice() {
  const codice = await Sincro.codice();
  $('codice').textContent = codice;
  // Il telefono non può aprire una prova che gira su questo computer
  const locale = ['localhost', '127.0.0.1'].includes(location.hostname);
  const qr = qrcode(0, 'M');
  qr.addData(`${locale ? SITO : location.origin + location.pathname}#collega=${codice}`);
  qr.make();
  $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  $('finestra-codice').showModal();
}
$('collega').onclick = async () => { if (await online($('collega'), Sincro.collega)) mostraCodice(); };
$('mostra-codice').onclick = mostraCodice;
$('copia-codice').onclick = async () => {
  try { await navigator.clipboard.writeText($('codice').textContent); $('copia-codice').textContent = tr('Copiato'); } catch {}
  setTimeout(() => { $('copia-codice').textContent = tr('Copia codice'); }, 2000);
};

function chiediCodice(codice = '') {
  $('codice-scritto').value = codice;
  $('codice-errore').textContent = '';
  $('finestra-collega').showModal();
}
$('ho-codice').onclick = () => chiediCodice();
$('codice-scritto').oninput = () => { $('codice-errore').textContent = ''; };
$('finestra-collega').querySelector('form').onsubmit = async e => {
  e.preventDefault();
  $('codice-errore').textContent = '';
  if (!await online($('conferma-codice'), () => Sincro.unisciti($('codice-scritto').value), x => { $('codice-errore').textContent = x; })) return;
  $('finestra-collega').close();
  avvisa(tr('Dispositivo collegato'));
};
for (const b of document.querySelectorAll('[data-chiudi]')) b.onclick = () => b.closest('dialog').close();

function conferma(domanda, etichetta, azione) {
  $('conferma-testo').textContent = domanda;
  $('conferma-si').textContent = etichetta;
  $('conferma-si').onclick = () => { $('finestra-conferma').close(); azione(); };
  $('finestra-conferma').showModal();
}
$('scollega').onclick = () => conferma(
  tr('Le attività restano su questo dispositivo, che però riceverà un ID nuovo. Per ricollegarlo servirà il codice: se è il tuo unico dispositivo, salvalo prima.'),
  tr('Scollega'), () => online($('scollega'), Sincro.scollega));
$('elimina-online').onclick = () => conferma(
  tr('Tutti i dispositivi si scollegano e la copia online viene eliminata per sempre. Le attività restano su ogni dispositivo.'),
  tr('Elimina copia online'), async () => {
    if (await online($('elimina-online'), Sincro.eliminaCopia)) avvisa(tr('Copia online eliminata'));
  });

/* ---------- Bolle da altre persone ---------- */

async function attivaScambio() {
  if (await online($('attiva-scambio'), Scambio.attiva)) avvisa(tr('Ricezione attiva'));
}
$('attiva-scambio').onclick = attivaScambio;
$('disattiva-scambio').onclick = () => conferma(
  tr('Nessuno potrà più mandarti bolle, e quelle a cui non hai ancora risposto andranno perse.'),
  tr('Disattiva'), async () => {
    if (await online($('disattiva-scambio'), Scambio.disattiva)) avvisa(tr('Ricezione disattivata'));
  });

const nomeDi = m => Scambio.rubrica().find(x => x.id === m.da)?.nome || m.nome || tr('Qualcuno');

function disegnaScambio(novita) {
  const attivo = Scambio.attivo(), arrivate = Scambio.arrivati();
  $('scambio').hidden = !Sincro.possibile || !Sincro.id();
  $('scambio-testo').textContent = attivo
    ? tr('Chi conosce il tuo ID, {id}, può mandarti una bolla. Decidi tu se accettarla.', { id: Sincro.id() })
    : tr('Attiva la ricezione e dai il tuo ID a chi vuoi: potrà mandarti una bolla, e tu decidi se accettarla. Le bolle viaggiano cifrate.');
  $('attiva-scambio').hidden = attivo;
  $('copia-id').hidden = $('disattiva-scambio').hidden = !attivo;
  const erano = $('arrivate').hidden;
  $('arrivate').hidden = !arrivate.length;
  $('arrivate').textContent = arrivate.length === 1 ? tr('1 bolla ricevuta') : tr('{n} bolle ricevute', { n: arrivate.length });
  // Su telefono il tasto occupa una riga: le bolle si ridispongono
  if (erano !== $('arrivate').hidden && vista === 'cellule') disegnaCellule();
  if (novita && !$('finestra-ricevuta').open) avvisa(tr('{nome} ti ha mandato una bolla', { nome: nomeDi(arrivate.at(-1)) }), mostraRicevuta, tr('Vedi'));
  // Ha già risposto un altro dispositivo
  if ($('finestra-ricevuta').open && !arrivate.some(m => m.id === ricevuta?.id)) mostraRicevuta();
}

let ricevuta = null;
function mostraRicevuta() {
  ricevuta = Scambio.arrivati()[0] ?? null;
  if (!ricevuta) { $('finestra-ricevuta').close(); return; }
  const a = ricevuta.attivita;
  $('ricevuta-da').textContent = tr('{nome} ti ha mandato una bolla', { nome: nomeDi(ricevuta) });
  $('ricevuta-id').textContent = `ID ${ricevuta.da}`;
  $('ricevuta-testo').textContent = a.testo;
  $('ricevuta-descrizione').textContent = a.descrizione ?? '';
  const fine = a.urgenza?.scadenza;
  $('ricevuta-urgenza').textContent = fine
    ? tr(fine < Date.now() ? 'Scaduta {data}' : 'Scade {data}', { data: dataLunga.format(fine) })
    : a.urgenza ? URGENZE[a.urgenza.tipo].nome : '';
  $('ricevuta-passi').replaceChildren(...a.passi.map(p => crea('li', { textContent: p.testo })));
  disegnaSceltaCategoria($('ricevuta-categoria'), categoriaProposta());
  if (!$('finestra-ricevuta').open) $('finestra-ricevuta').showModal();
}
$('arrivate').onclick = mostraRicevuta;
$('rifiuta').onclick = () => Scambio.rispondi(ricevuta.id);
$('finestra-ricevuta').querySelector('form').onsubmit = e => {
  e.preventDefault();
  const m = ricevuta, categoria = new FormData(e.target).get('categoria');
  // Stesso id su tutti i dispositivi: accettata due volte, resta una sola
  const { nascondi, nascostaFino, inviata, ripeti, ...ricevuti } = m.attivita;
  const nuova = { ...ricevuti, id: 'r' + m.id, categoria, creata: Date.now(), completata: null };
  suona();
  ultimaCategoria = categoria;
  if (m.nome && !Scambio.rubrica().some(x => x.id === m.da)) Scambio.annotaPersona(m.da, m.nome);
  filtroCategorie.rendiVisibile(categoria);
  filtroUrgenze.rendiVisibile(tipoUrgenza(nuova));
  if (!trova(nuova.id)) modifica(() => stato.attivita.push(nuova), '', true);
  Scambio.rispondi(m.id);
  if (!$('finestra-ricevuta').open) { mostra('cellule'); avvisa(tr('Bolla aggiunta')); }
};

let daInviare = null;
function disegnaRubrica() {
  $('rubrica').replaceChildren(...Scambio.rubrica().map(x => {
    const togli = crea('button', { type: 'button', textContent: '×', onclick: () => { Scambio.dimenticaPersona(x.id); disegnaRubrica(); $('invia-id').focus(); } });
    togli.setAttribute('aria-label', tr('Dimentica {nome}', x));
    return crea('li', {}, crea('button', {
      type: 'button', textContent: x.nome,
      onclick: () => { $('invia-id').value = x.id; $('invia-nome-suo').value = x.nome; $('invia-errore').textContent = ''; }
    }), togli);
  }));
}
$('invia-a').onclick = () => {
  if (!$('testo').form.reportValidity()) return;
  daInviare = leggiScheda();
  if (!daInviare) return;
  $('invia-cosa').textContent = daInviare.testo;
  $('invia-id').value = $('invia-nome-suo').value = $('invia-errore').textContent = '';
  $('invia-nome-mio').value = Scambio.nome();
  $('invia-attiva').hidden = Scambio.attivo();
  disegnaRubrica();
  $('finestra-invia').showModal();
};
$('invia-id').oninput = () => { $('invia-errore').textContent = ''; };
$('finestra-invia').querySelector('form').onsubmit = async e => {
  e.preventDefault();
  $('invia-errore').textContent = '';
  const nomeSuo = $('invia-nome-suo').value.trim();
  const dati = { a: $('invia-id').value, nomeSuo, nomeMio: $('invia-nome-mio').value.trim(), attivita: daInviare };
  if (!await online($('invia-si'), () => Scambio.invia(dati), x => { $('invia-errore').textContent = x; })) return;
  $('finestra-invia').close();
  $('scheda').close();
  // Si salva la bolla com'è stata inviata, e a chi
  const id = Scambio.pulisciId(dati.a), a = trova(inModifica);
  const nome = nomeSuo || Scambio.rubrica().find(x => x.id === id)?.nome || id;
  if (a) modifica(() => {
    aggiornaAttivita(a, daInviare);
    a.inviata = [...(a.inviata ?? []).filter(x => x.id !== id), { id, nome, quando: Date.now() }].slice(-20);
  }, '', true);
  avvisa(nomeSuo ? tr('Bolla inviata a {nome}', { nome: nomeSuo }) : tr('Bolla inviata'));
};

// Le modifiche arrivate dagli altri dispositivi
function applicaCambi(cambi) {
  for (const { tipo, id, valore } of cambi) {
    const elenco = tipo === 'c' ? stato.categorie : stato.attivita;
    const i = elenco.findIndex(x => x.id === id);
    if (!valore) { if (i >= 0) elenco.splice(i, 1); }
    else if (i >= 0) elenco[i] = valore;
    else elenco.push(valore);
  }
  if (!stato.categorie.length) stato.categorie.push(statoIniziale().categorie[0]);
  salva();
  nascondiAvviso();  // Annulla cancellerebbe anche ciò che è appena arrivato
  // Non si interrompe chi sta scrivendo il nome di una categoria
  if ($('lista-categorie').contains(document.activeElement)) document.activeElement.addEventListener('blur', () => setTimeout(disegna), { once: true });
  else disegna();
}

async function avviaDispositivi() {
  await Sincro.avvia({
    stato: () => stato,
    applica: applicaCambi,
    controlla: (tipo, valore) => tipo === 'c' ? controllaCategoria(valore) : controllaAttivita(valore),
    cambiata: () => { disegnaDispositivi(); disegnaScambio(); },
    eliminata: () => avvisa(tr('La copia online è stata eliminata: questo dispositivo non è più collegato.')),
    lascia: Scambio.lascia,
    nuovaIdentita: Scambio.nuovaIdentita
  });
  Scambio.avvia({ cambiata: disegnaScambio, controlla: controllaAttivita });
  disegnaScambio();
  // Aperta dal QR: si collega solo se la persona conferma
  const codice = location.hash.match(/^#collega=([\w-]{1,60})$/)?.[1];
  if (!codice) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (Sincro.situazione() !== 'spento') avvisa(tr('Questo dispositivo è già collegato.'));
  else if (Sincro.possibile) { mostra('archivio'); chiediCodice(codice); }
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#collega=')) location.reload(); });

/* ---------- Guida e privacy ---------- */

// Nei testi, tra parentesi quadre, ci sono i nomi dei tasti: si scrivono come li vede la persona
const conTasti = testo => testo.split(/\[([^\]]+)\]/).map((parte, i) => i % 2 ? crea('strong', { textContent: tr(parte) }) : parte);

function mostraGuida(privacy) {
  const voci = (privacy ? PRIVACY : GUIDE)[LINGUA];
  $('guida-titolo').textContent = privacy ? 'Privacy' : tr('Guida');
  $('guida-inizio').textContent = privacy
    ? tr('Aggiornata il {data}', { data: new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' }).format(PRIVACY_DEL) })
    : tr('Tocca un argomento per aprirlo.');
  $('guida-voci').replaceChildren(...voci.map(([titolo, testo], i) => {
    const voce = crea('details', { open: i === 0 }, crea('summary', { textContent: titolo }),
      ...testo.split('\n').map(riga => crea('p', {}, ...conTasti(riga))));
    return voce;
  }));
  $('guida-contatto').hidden = !privacy;
  $('guida-contatto').replaceChildren(tr('Per domande e richieste:') + ' ',
    crea('a', { href: 'mailto:' + CONTATTO, textContent: CONTATTO }));
  $('guida-altra').textContent = privacy ? tr('Guida') : 'Privacy';
  $('guida-altra').onclick = () => mostraGuida(!privacy);
  if (!$('finestra-guida').open) $('finestra-guida').showModal();
  $('finestra-guida').scrollTop = 0;
}
$('aiuto').onclick = () => mostraGuida(false);

// Il messaggio parte dal programma di posta della persona: l'app non lo riceve e non lo conserva
$('contatti-email').textContent = CONTATTO;
$('contatti').onclick = () => {
  $('contatti-copia').textContent = tr('Copia');
  $('finestra-contatti').showModal();
};
$('contatti-chiudi').onclick = () => $('finestra-contatti').close();
$('contatti-copia').onclick = async () => {
  try { await navigator.clipboard.writeText(CONTATTO); $('contatti-copia').textContent = tr('Copiato'); }
  catch { getSelection().selectAllChildren($('contatti-email')); }  // almeno resta selezionato
};
const linkEmail = () => `mailto:${CONTATTO}?subject=${encodeURIComponent('Todubbles: ' + $('contatti-tema').value)}`
  + `&body=${encodeURIComponent($('contatti-testo').value.trim().replace(/\r?\n/g, '\r\n'))}`;
$('finestra-contatti').querySelector('form').onsubmit = e => {
  e.preventDefault();
  if ($('contatti-testo').value.trim()) location.href = linkEmail();  // la finestra resta aperta, se la posta non parte
};
// Indirizzo diretto dell'informativa: …/todubbles/#privacy
const apriPrivacy = () => { if (location.hash === '#privacy') mostraGuida(true); };
addEventListener('hashchange', apriPrivacy);
$('finestra-guida').addEventListener('close', () => { if (location.hash === '#privacy') history.replaceState(null, '', location.pathname + location.search); });

/* ---------- Impostazioni ---------- */

$('lingua').append(
  crea('option', { value: '', textContent: tr('Automatica ({lingua})', { lingua: NOMI_LINGUE[soloLingua(LOCALE_AUTOMATICO)] }) }),
  ...Object.entries(NOMI_LINGUE).map(([value, textContent]) => crea('option', { value, textContent })));
$('impostazioni').onclick = () => {
  $('lingua').value = linguaScelta;
  $('finestra-impostazioni').showModal();
};
$('impostazioni-chiudi').onclick = () => $('finestra-impostazioni').close();
$('finestra-impostazioni').querySelector('form').onsubmit = e => {
  e.preventDefault();
  $('finestra-impostazioni').close();
  const nuova = $('lingua').value;
  if (nuova === linguaScelta) return;
  try {
    if (nuova) localStorage.setItem(CHIAVE_LINGUA, nuova); else localStorage.removeItem(CHIAVE_LINGUA);
  } catch { avvisa(tr('La lingua non si può salvare in questo browser')); return; }
  location.reload();  // i testi si traducono all'apertura
};

/* ---------- Aspetto ---------- */

// "Essenziale" (chiaro o scuro) o "Caramella". Vale solo su questo dispositivo; la pagina lo legge anche all'apertura, in index.html
const radice = document.documentElement;
function applicaAspetto() {
  const { aspetto, tema } = radice.dataset, fondo = getComputedStyle(radice).getPropertyValue('--fondo').trim();
  Cellule.aspetto(aspetto === 'essenziale' ? fondo : null);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(radice).getPropertyValue('--cima').trim() || fondo;
  $('tema').hidden = aspetto !== 'essenziale';
  $('tema').title = tr(tema === 'scuro' ? 'Sfondo chiaro' : 'Sfondo scuro');
  $('tema').setAttribute('aria-label', $('tema').title);
  document.querySelector(`[name=aspetto][value=${aspetto}]`).checked = true;
}
function scegliAspetto(nome, valore) {
  radice.dataset[nome] = valore;
  try { localStorage.setItem('todoblock-' + nome, valore); } catch {}
  applicaAspetto();
  if (nome === 'aspetto') disegna();  // cambia anche il carattere: i testi si misurano di nuovo
}
$('tema').onclick = () => scegliAspetto('tema', radice.dataset.tema === 'scuro' ? 'chiaro' : 'scuro');
for (const r of document.querySelectorAll('[name=aspetto]')) r.onchange = () => scegliAspetto('aspetto', r.value);
applicaAspetto();

/* ---------- Viste ---------- */

function disegna() {
  if (vista === 'cellule') disegnaCellule();
  if (vista === 'archivio') disegnaArchivio();
  if (vista === 'categorie') disegnaCategorie();
}

// Le sezioni stanno una accanto all'altra, nell'ordine del menu: si scorre di lato e lo sfondo resta fermo
const DURATA_SCORRIMENTO = 520;  // millisecondi
const SEZIONI = [...document.querySelectorAll('[data-vista]')].map(b => b.dataset.vista);
const menoMovimento = matchMedia('(prefers-reduced-motion: reduce)');
let finisciScorrimento = null;

function scorri(esce, entra, verso, fine) {
  const main = esce.parentElement, { left, top, width } = esce.getBoundingClientRect(), largo = esce.offsetWidth;
  // Chi esce resta dov'era sullo schermo, anche se la pagina torna in cima
  Object.assign(esce.style, {
    position: 'absolute', zIndex: -1, margin: 0, maxWidth: 'none', pointerEvents: 'none',
    left: left - (largo - width) / 2 - main.getBoundingClientRect().left + 'px', width: largo + 'px', height: esce.offsetHeight + 'px'
  });
  esce.inert = true;
  main.classList.add('scivola');
  let inizio = null;
  const posa = quota => {
    esce.style.top = top - main.getBoundingClientRect().top + 'px';
    esce.style.translate = -verso * quota * innerWidth + 'px';
    entra.style.translate = verso * (1 - quota) * innerWidth + 'px';
  };
  posa(0);
  const attesa = setTimeout(() => finisciScorrimento?.(), DURATA_SCORRIMENTO + 1000);  // se la pagina non è visibile
  finisciScorrimento = () => {
    finisciScorrimento = null;
    clearTimeout(attesa);
    Cellule.aOgniFotogramma(null);
    esce.hidden = true;
    esce.inert = false;
    for (const k of ['position', 'zIndex', 'margin', 'maxWidth', 'pointerEvents', 'left', 'top', 'width', 'height', 'translate']) esce.style[k] = '';
    entra.style.translate = '';
    main.classList.remove('scivola');
    fine();
  };
  Cellule.aOgniFotogramma(ora => {
    inizio ??= ora;
    const t = Math.min(1, (ora - inizio) / DURATA_SCORRIMENTO);
    if (t === 1) finisciScorrimento();
    else posa(t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);  // parte e arriva piano
  });
}

function mostra(nome) {
  finisciScorrimento?.();
  const prima = vista;
  if (prima !== nome && !menoMovimento.matches) {
    // In arabo la pagina è specchiata, e anche il verso
    const verso = Math.sign(SEZIONI.indexOf(nome) - SEZIONI.indexOf(prima)) * (document.documentElement.dir === 'rtl' ? -1 : 1);
    scorri($('vista-' + prima), $('vista-' + nome), verso, () => { if (vista !== 'cellule') Cellule.nascondi(); });
  }
  vista = nome;
  if (nome === 'cellule') Cellule.mostra();
  else if (!finisciScorrimento) Cellule.nascondi();
  $('filtri').hidden = nome !== 'cellule';
  for (const b of document.querySelectorAll('[data-vista]')) {
    $('vista-' + b.dataset.vista).hidden = b.dataset.vista !== nome && !(finisciScorrimento && b.dataset.vista === prima);
    if (b.dataset.vista === nome) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  disegna();
}

for (const b of document.querySelectorAll('[data-vista]')) {
  b.onclick = () => { mostra(b.dataset.vista); scrollTo(0, 0); };
}
// Il tempo passa: le bolle si aggiornano ogni minuto e quando si torna sulla pagina
const aggiorna = () => { if (vista === 'cellule' && !document.hidden) disegnaCellule(); };
setInterval(aggiorna, 60e3);
let quanteScadute = 0;
setInterval(() => {
  if (vista !== 'cellule' || document.hidden) return;
  const ora = stato.attivita.filter(a => !a.completata && scaduta(a)).length;
  if (ora !== quanteScadute) { quanteScadute = ora; disegnaCellule(); }
  else Cellule.aggiornaTimer(id => timer(trova(id)));
}, 1000);
addEventListener('visibilitychange', aggiorna);
let attesaMisura;
addEventListener('resize', () => {
  clearTimeout(attesaMisura);
  // L'aspetto essenziale ricalcola la grandezza delle bolle: meglio una volta sola, a finestra ferma
  attesaMisura = setTimeout(() => { if (vista === 'cellule') disegnaCellule(); }, radice.dataset.aspetto === 'essenziale' ? 120 : 0);
});

mostra('cellule');
apriPrivacy();
avviaDispositivi().catch(console.error);

// I testi si misurano di nuovo quando il carattere è arrivato
document.fonts.load(radice.dataset.aspetto === 'essenziale' ? '700 16px "Google Sans"' : '16px "Cherry Bomb One"').then(disegna, () => {});
// I caratteri delle altre scritture si caricano solo quando servono, anche a pagina già aperta
document.fonts.addEventListener('loadingdone', () => { if (vista === 'cellule') disegnaCellule(); });
