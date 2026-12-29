'use strict';

const CHIAVE = 'todoblock';  // nome precedente dell'app: cambiarlo farebbe perdere i dati salvati
// Ogni colore è una sfumatura di due tinte, dall'alto al basso
const COLORI = {
  corallo: ['#ff8794', '#ffc067'], giallo: ['#ffd95a', '#ffb45e'], menta: ['#4fbf8e', '#a9d13a'], azzurro: ['#6da8fb', '#66d8fb'],
  lilla: ['#b08ff3', '#f391f2'], lime: ['#93c93c', '#dcd048'], rosa: ['#ff9cc8', '#ffb596'], sabbia: ['#e8bf92', '#ffe0a3']
};

const $ = id => document.getElementById(id);
const crea = (tag, proprieta = {}, ...figli) => {
  const el = Object.assign(document.createElement(tag), proprieta);
  el.append(...figli);
  return el;
};
const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- Dati ---------- */

// attività: { id, testo, peso: 1|2|4, categoria, urgenza: null|{ tipo, numero, scadenza }, creata, completata: null|data, passi: [{ id, testo, fatto }] }
const statoIniziale = () => ({
  categorie: [
    { id: 'lavoro', nome: 'Lavoro', colore: 'azzurro' },
    { id: 'casa', nome: 'Casa', colore: 'giallo' },
    { id: 'personale', nome: 'Personale', colore: 'corallo' }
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
const tinte = categoria => COLORI[categoria.colore] ?? COLORI.sabbia;
function colora(el, categoria) {
  el.classList.add('colorato');
  el.style.setProperty('--sfumatura', `linear-gradient(${tinte(categoria)})`);
}

/* ---------- Urgenza ---------- */

const ORA = 3600e3, GIORNO = 24 * ORA;
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const fineMese = (anno, mese) => new Date(anno, mese + 1, 1).getTime() - 1;

// scadenza(adesso, numero): fino a quando c'è tempo. Senza scadenza l'urgenza non cambia mai
const URGENZE = {
  super: { nome: 'Super urgente' },
  h8: { nome: 'Entro 8h', scadenza: d => d.getTime() + 8 * ORA },
  h12: { nome: 'Entro 12h', scadenza: d => d.getTime() + 12 * ORA },
  h24: { nome: 'Entro 24h', scadenza: d => d.getTime() + 24 * ORA },
  giorni: { nome: 'Entro x giorni', scadenza: (d, x) => d.getTime() + x * GIORNO },
  settimana: { nome: 'Entro la settimana', scadenza: d => new Date(d.getFullYear(), d.getMonth(), d.getDate() + (7 - d.getDay()) % 7 + 1).getTime() - 1 },
  mese: { nome: 'Entro il mese', scadenza: d => fineMese(d.getFullYear(), d.getMonth()) },
  // Un mese già passato è quello dell'anno prossimo
  meseScelto: { nome: 'Entro il mese di…', scadenza: (d, m) => fineMese(d.getFullYear() + (m < d.getMonth() ? 1 : 0), m) },
  anno: { nome: "Entro l'anno", scadenza: d => fineMese(d.getFullYear(), 11) },
  poi: { nome: 'Prima o poi' }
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

// Il tempo che resta, scritto nella bolla
function timer(a) {
  if (!a?.urgenza?.scadenza) return '';
  if (scaduta(a)) return 'Scaduta';
  const secondi = Math.floor((a.urgenza.scadenza - Date.now()) / 1000);
  const due = n => String(n).padStart(2, '0');
  const giorni = Math.floor(secondi / 86400), ore = Math.floor(secondi / 3600) % 24;
  if (giorni >= 30) return `${giorni}g`;
  if (giorni) return `${giorni}g ${ore}h`;
  return `${ore}:${due(Math.floor(secondi / 60) % 60)}:${due(secondi % 60)}`;
}

// Quanto l'urgenza ingrandisce la bolla: da 0.7 a 1.8 volte l'area data dall'importanza
const ingrandisce = a => a.urgenza ? 0.7 * 2.57 ** livello(a) : 1;

// Ogni modifica passa da qui: salva, ridisegna e, se c'è un messaggio, offre Annulla
function modifica(azione, messaggio) {
  const prima = JSON.stringify(stato);
  azione();
  const salvato = salva();
  disegna();
  if (!salvato) avvisa('Il browser non permette di salvare: le modifiche andranno perse.');
  else if (messaggio) avvisa(messaggio, () => {
    stato = JSON.parse(prima);
    salva();
    disegna();
  });
  else nascondiAvviso();
}

function salva() {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(stato));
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
function avvisa(messaggio, azione, etichetta = 'Annulla') {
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

function disegnaCellule() {
  filtroCategorie.disegna();
  filtroUrgenze.disegna();
  // In ordine di categoria, lo stesso del menu
  const aperte = stato.categorie.filter(c => filtroCategorie.passa(c.id)).flatMap(c =>
    stato.attivita.filter(a => !a.completata && categoriaDi(a) === c && filtroUrgenze.passa(tipoUrgenza(a))));
  const nascoste = !aperte.length && stato.attivita.some(a => !a.completata);
  $('vuoto').hidden = aperte.length > 0;
  $('vuoto-testo').textContent = nascoste
    ? 'Con i filtri scelti non ci sono attività.'
    : 'Ogni attività diventa una bolla: più è importante e urgente, più è grande.';
  $('prima').hidden = nascoste;
  $('vedi-tutte').hidden = !nascoste;

  Cellule.disponi(aperte.map(a => {
    const c = categoriaDi(a);
    // Con dei passi la bolla cresce, per contenerli
    const peso = a.peso * ingrandisce(a) + Math.min(7, passiDi(a).length * 1.3);
    return { urgenza: livello(a), luce: a.urgenza?.tipo === 'super', timer: timer(a), id: a.id, testo: a.testo, peso, passi: passiDi(a), colori: tinte(c), gruppo: c.id };
  }), { apri: apriScheda, completa, spunta });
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
    azzera: () => scegli([]),
    // Un'attività appena salvata o ripristinata deve vedersi, anche se era filtrata
    rendiVisibile(valore) { if (!passa(valore)) scegli([...scelte, valore]); },
    disegna() {
      const ora = attive();
      scritta.textContent = ora.length ? ora.map(v => v.nome).join(', ') : nome;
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

const filtroCategorie = creaFiltro({
  id: 'filtro-categorie', chiave: CHIAVE + '-filtro', nome: 'Categorie', tutte: 'Tutte le categorie',
  voci: () => stato.categorie.map(c => ({
    id: c.id, nome: c.nome, pallino: () => { const p = crea('i'); colora(p, c); return p; }
  }))
});

// I pallini mostrano come l'urgenza spegne o accende un colore
const vociUrgenze = Object.entries(URGENZE).map(([id, { nome, scadenza }]) => {
  const forza = id === 'super' ? 1 : id === 'giorni' || id === 'meseScelto' ? null : scadenza ? livelloTra(
    { h8: 8, h12: 12, h24: 24, settimana: 168, mese: 720, anno: 8760 }[id] * ORA) : 0;
  return { id, nome, pallino: () => {
    const p = crea('i', { className: id === 'super' ? 'luce' : '' });
    p.style.background = `color-mix(in srgb, #ff5a52 ${Math.round((forza ?? NORMALE) * 100)}%, #ebe8e9)`;
    return p;
  } };
});
vociUrgenze.unshift({ id: 'scaduta', nome: 'Scaduta', pallino: () => {
  const p = crea('i');
  p.style.background = '#b3261e';
  return p;
} });
const senzaUrgenza = { id: 'nessuna', nome: 'Senza urgenza', pallino: () => crea('i') };
const filtroUrgenze = creaFiltro({
  id: 'filtro-urgenze', chiave: CHIAVE + '-filtro-urgenze', nome: 'Urgenze', tutte: 'Tutte le urgenze',
  // Le attività create prima che esistesse l'urgenza non ne hanno una
  voci: () => stato.attivita.some(a => !a.completata && !a.urgenza) ? [...vociUrgenze, senzaUrgenza] : vociUrgenze
});

$('vedi-tutte').onclick = () => { filtroCategorie.azzera(); filtroUrgenze.azzera(); disegnaCellule(); };

/* ---------- Archivio ---------- */

function disegnaArchivio() {
  const fatte = stato.attivita.filter(a => a.completata).sort((a, b) => b.completata - a.completata);
  $('archivio-vuoto').hidden = fatte.length > 0;
  $('svuota').hidden = !fatte.length;
  const data = new Intl.DateTimeFormat('it', { day: 'numeric', month: 'long', year: 'numeric' });
  $('lista-archivio').replaceChildren(...fatte.map(a => {
    const riga = crea('li', {},
      crea('div', {},
        crea('strong', { textContent: a.testo }),
        crea('small', { textContent: `${categoriaDi(a).nome}, ${data.format(a.completata)}${passiDi(a).length ? `, passi fatti: ${passiDi(a).filter(p => p.fatto).length} di ${passiDi(a).length}` : ''}` })),
      crea('button', {
        type: 'button', className: 'testo', textContent: 'Ripristina',
        onclick: () => {
          filtroCategorie.rendiVisibile(categoriaDi(a).id);
          filtroUrgenze.rendiVisibile(tipoUrgenza(a));
          modifica(() => { trova(a.id).completata = null; }, 'Attività ripristinata');
        }
      }),
      crea('button', {
        type: 'button', className: 'testo', textContent: 'Elimina',
        onclick: () => eliminaAttivita(a.id)
      }));
    colora(riga, categoriaDi(a));
    return riga;
  }));
}

$('svuota').onclick = () => modifica(() => {
  stato.attivita = stato.attivita.filter(a => !a.completata);
}, 'Archivio svuotato');

/* ---------- Categorie ---------- */

function disegnaCategorie() {
  $('lista-categorie').replaceChildren(...stato.categorie.map(c => {
    const nome = crea('input', { type: 'text', value: c.nome, maxLength: 30 });
    nome.setAttribute('aria-label', 'Nome della categoria');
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
      radio.setAttribute('aria-label', chiave);
      const campione = crea('span');
      colora(campione, { colore: chiave });
      return crea('label', {}, radio, campione);
    }));
    colori.setAttribute('role', 'radiogroup');
    colori.setAttribute('aria-label', `Colore di ${c.nome}`);

    const riga = crea('li', {}, nome);
    if (stato.categorie.length > 1) riga.append(crea('button', {
      type: 'button', className: 'testo', textContent: 'Elimina', onclick: () => eliminaCategoria(c)
    }));
    riga.append(colori);
    return riga;
  }));
}

function eliminaCategoria(c) {
  const destinazione = stato.categorie.find(x => x.id !== c.id);
  const spostate = stato.attivita.some(a => a.categoria === c.id);
  modifica(() => {
    stato.categorie = stato.categorie.filter(x => x.id !== c.id);
    for (const a of stato.attivita) if (a.categoria === c.id) a.categoria = destinazione.id;
  }, spostate ? `Categoria eliminata, attività spostate in ${destinazione.nome}` : 'Categoria eliminata');
}

$('nuova-categoria').onclick = () => {
  const usati = stato.categorie.map(c => c.colore);
  const colore = Object.keys(COLORI).find(k => !usati.includes(k)) ?? 'sabbia';
  modifica(() => stato.categorie.push({ id: nuovoId(), nome: 'Nuova categoria', colore }));
  const nome = $('lista-categorie').lastChild.querySelector('input');
  nome.focus();
  nome.select();
};

/* ---------- Attività ---------- */

const trova = id => stato.attivita.find(a => a.id === id);

function spunta(id, idPasso) {
  modifica(() => {
    const passo = trova(id).passi.find(p => p.id === idPasso);
    passo.fatto = !passo.fatto;
  });
  if (trova(id).passi.every(p => p.fatto)) avvisa('Tutti i passi sono fatti.', () => completa(id), 'Completa attività');
}

function completa(id) {
  modifica(() => { trova(id).completata = Date.now(); }, 'Fatto!');
}
function eliminaAttivita(id) {
  modifica(() => { stato.attivita = stato.attivita.filter(a => a.id !== id); }, 'Attività eliminata');
}

let bozza = [];           // passi nella scheda aperta, salvati solo alla conferma
let inModifica = null;    // id dell'attività aperta, null se è nuova
let ultimaCategoria = null;

$('urgenza-mese').append(...MESI.map((m, i) => crea('option', { value: i, textContent: m })));
let urgenzaCambiata = false;  // se non la si tocca, la scadenza resta quella di prima

function leggiUrgenza() {
  const tipo = $('urgenza').value;
  if (!tipo) return null;
  if (tipo === 'scaduta') return trova(inModifica).urgenza;
  const numero = tipo === 'giorni' ? Number($('urgenza-giorni').value) : tipo === 'meseScelto' ? Number($('urgenza-mese').value) : null;
  return { tipo, numero, scadenza: URGENZE[tipo].scadenza?.(new Date(), numero) ?? null };
}

function mostraUrgenza(urgenza) {
  const tipo = $('urgenza').value;
  $('urgenza-giorni').hidden = $('urgenza-giorni').disabled = tipo !== 'giorni';
  $('urgenza-mese').hidden = tipo !== 'meseScelto';
  const fine = urgenza?.scadenza;
  const data = new Intl.DateTimeFormat('it', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const valida = fine && $('urgenza-giorni').checkValidity();
  $('scadenza').textContent = valida ? `${fine < Date.now() ? 'Scaduta' : 'Scade'} ${data.format(fine)}` : '';
}

$('urgenza').onchange = $('urgenza-mese').onchange = $('urgenza-giorni').oninput = () => {
  urgenzaCambiata = true;
  mostraUrgenza(null);  // prima mostra il campo giusto, poi calcola la scadenza
  mostraUrgenza(leggiUrgenza());
};

function disegnaPassi() {
  $('lista-passi').replaceChildren(...bozza.map(p => {
    const fatto = crea('input', { type: 'checkbox', checked: p.fatto, onchange: () => { p.fatto = fatto.checked; } });
    fatto.setAttribute('aria-label', `Fatto: ${p.testo}`);
    const testo = crea('input', { type: 'text', value: p.testo, maxLength: 60, oninput: () => { p.testo = testo.value; } });
    testo.setAttribute('aria-label', 'Testo del passo');
    const togli = crea('button', { type: 'button', className: 'testo', textContent: '×', onclick: () => {
      bozza = bozza.filter(x => x !== p);
      disegnaPassi();
      $('nuovo-passo').focus();
    } });
    togli.setAttribute('aria-label', `Elimina il passo: ${p.testo}`);
    const sposta = crea('button', { type: 'button', className: 'sposta', title: 'Trascina per cambiare ordine' });
    sposta.setAttribute('aria-label', `Sposta il passo: ${p.testo}. Usa le frecce su e giù`);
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

function apriScheda(id = null) {
  inModifica = id;
  const a = id && trova(id);
  const scelta = a ? categoriaDi(a) : stato.categorie.find(c => c.id === ultimaCategoria) ?? stato.categorie[0];

  $('scheda-titolo').textContent = a ? 'Modifica attività' : 'Nuova attività';
  $('salva').textContent = a ? 'Salva' : 'Aggiungi';
  $('elimina').hidden = !a;
  $('testo').value = a ? a.testo : '';
  $('testo').setCustomValidity('');
  document.querySelector(`[name="peso"][value="${a ? a.peso : 2}"]`).checked = true;
  $('scelta-categoria').replaceChildren(...stato.categorie.map(c => {
    const pallino = crea('i');
    colora(pallino, c);
    return crea('label', {},
      crea('input', { type: 'radio', name: 'categoria', value: c.id, checked: c === scelta }),
      crea('span', {}, pallino, c.nome));
  }));
  // "Senza urgenza" c'è solo per le attività che non l'hanno mai avuta
  $('urgenza').replaceChildren(
    ...(a && !a.urgenza ? [crea('option', { value: '', textContent: 'Senza urgenza' })] : []),
    // Da scaduta si può scegliere di nuovo qualunque voce, e il tempo riparte da adesso
    ...(a && scaduta(a) ? [crea('option', { value: 'scaduta', textContent: 'Scaduta' })] : []),
    ...Object.entries(URGENZE).map(([valore, x]) => crea('option', { value: valore, textContent: x.nome })));
  $('urgenza').value = !a ? 'settimana' : scaduta(a) ? 'scaduta' : a.urgenza?.tipo ?? '';
  $('urgenza-giorni').value = a?.urgenza?.tipo === 'giorni' ? a.urgenza.numero : 3;
  $('urgenza-mese').value = a?.urgenza?.tipo === 'meseScelto' ? a.urgenza.numero : (new Date().getMonth() + 1) % 12;
  urgenzaCambiata = !a;
  mostraUrgenza(a ? a.urgenza : leggiUrgenza());
  bozza = a ? passiDi(a).map(p => ({ ...p })) : [];
  $('nuovo-passo').value = '';
  disegnaPassi();
  $('scheda').showModal();
  $('testo').focus();
}

$('scheda').querySelector('form').onsubmit = e => {
  const testo = $('testo').value.trim().replace(/\s+/g, ' ');
  if (!testo) {
    e.preventDefault();
    $('testo').setCustomValidity('Scrivi cosa devi fare.');
    $('testo').reportValidity();
    return;
  }
  const dati = new FormData(e.target);
  aggiungiPasso();  // anche quello scritto ma non ancora aggiunto
  const passi = bozza.map(p => ({ ...p, testo: p.testo.trim() })).filter(p => p.testo);
  const campi = { passi, testo, peso: Number(dati.get('peso')), categoria: dati.get('categoria') };
  const esistente = inModifica && trova(inModifica);
  campi.urgenza = urgenzaCambiata ? leggiUrgenza() : esistente?.urgenza ?? null;
  ultimaCategoria = campi.categoria;
  filtroCategorie.rendiVisibile(campi.categoria);
  filtroUrgenze.rendiVisibile(tipoUrgenza(campi));
  if (!esistente) mostra('cellule');
  modifica(() => {
    if (esistente) Object.assign(esistente, campi);
    else stato.attivita.push({ id: nuovoId(), ...campi, creata: Date.now(), completata: null });
  });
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

// Il file può arrivare da chiunque: si tiene solo ciò che l'app conosce
function controllaCopia(dati) {
  const testo = (x, massimo) => typeof x === 'string' ? x.trim().slice(0, massimo) : '';
  const data = x => Number.isFinite(x) ? x : null;
  if (!Array.isArray(dati?.attivita) || !Array.isArray(dati.categorie)) throw new Error('Non è una copia di Todubbles');
  const categorie = dati.categorie.filter(c => testo(c?.id, 60) && testo(c.nome, 60)).map(c => ({
    id: testo(c.id, 60), nome: testo(c.nome, 60), colore: Object.hasOwn(COLORI, c.colore) ? c.colore : 'sabbia'
  }));
  if (!categorie.length) throw new Error('Mancano le categorie');
  const attivita = dati.attivita.filter(a => testo(a?.id, 60) && testo(a.testo, 140)).map(a => {
    const u = a.urgenza, conosciuta = u && Object.hasOwn(URGENZE, u.tipo) && (!URGENZE[u.tipo].scadenza || data(u.scadenza) !== null);
    return {
      id: testo(a.id, 60),
      passi: (Array.isArray(a.passi) ? a.passi : []).filter(p => testo(p?.testo, 60))
        .map(p => ({ id: testo(p.id, 60) || nuovoId(), testo: testo(p.testo, 60), fatto: p.fatto === true })),
      testo: testo(a.testo, 140),
      peso: [1, 2, 4].includes(a.peso) ? a.peso : 2,
      categoria: categorie.some(c => c.id === a.categoria) ? a.categoria : categorie[0].id,
      urgenza: conosciuta ? { tipo: u.tipo, numero: data(u.numero), scadenza: data(u.scadenza) } : null,
      creata: data(a.creata) ?? Date.now(),
      completata: data(a.completata)
    };
  });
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
  catch { avvisa('Questo file non è una copia di Todubbles.'); return; }
  const n = copia.attivita.length;
  modifica(() => {
    if (!stato.attivita.length) stato = copia;
    else {
      stato.categorie = unisci(stato.categorie, copia.categorie);
      stato.attivita = unisci(stato.attivita, copia.attivita);
    }
  }, n === 1 ? '1 attività importata.' : `${n} attività importate.`);
};

// Se l'app è aperta in due finestre, restano uguali
addEventListener('storage', e => {
  if (e.key !== CHIAVE || !e.newValue) return;
  stato = leggi();
  disegna();
});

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
  $('come-installare').textContent = 'In Safari tocca Condividi, poi "Aggiungi alla schermata Home". Si apre a tutto schermo e funziona anche senza connessione.';
  $('installazione').hidden = false;
}
if (location.protocol !== 'file:') navigator.serviceWorker?.register('sw.js').catch(console.error);
// Chiede al browser di non cancellare le attività quando manca spazio
if (installata()) navigator.storage?.persist?.().catch(() => {});

/* ---------- Viste ---------- */

function disegna() {
  if (vista === 'cellule') disegnaCellule();
  if (vista === 'archivio') disegnaArchivio();
  if (vista === 'categorie') disegnaCategorie();
}

function mostra(nome) {
  vista = nome;
  if (nome === 'cellule') Cellule.mostra(); else Cellule.nascondi();
  $('filtri').hidden = nome !== 'cellule';
  for (const b of document.querySelectorAll('[data-vista]')) {
    $('vista-' + b.dataset.vista).hidden = b.dataset.vista !== nome;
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
addEventListener('resize', () => { if (vista === 'cellule') disegnaCellule(); });

mostra('cellule');

// I testi si misurano di nuovo quando il carattere è arrivato
document.fonts.load('16px "Cherry Bomb One"').then(disegna, () => {});
