'use strict';

// Bolle mandate da una persona a un'altra, conoscendo il suo ID.
//
// Chi attiva lo scambio pubblica una chiave accanto al proprio ID; quella privata resta cifrata con il suo segreto.
// Ogni messaggio ha due strati: quello esterno lo apre solo il destinatario, e contiene l'ID del mittente;
// quello interno si apre solo con la chiave pubblica di quell'ID, quindi il mittente non si può falsificare.
const Scambio = (() => {
  const MEMORIA = 'todoblock-scambio', RIPROVA = 30e3;
  const CURVA = { name: 'ECDH', namedCurve: 'P-256' };
  const testo = new TextEncoder(), daTesto = new TextDecoder();
  const { in64, da64, esa } = Sincro.formati;

  // memoria: { attivo, nome, rubrica: [{ id, nome }], trattati: [messaggi a cui si è già risposto] }
  let memoria = { attivo: false, nome: '', rubrica: [], trattati: [] };
  try { memoria = { ...memoria, ...JSON.parse(localStorage.getItem(MEMORIA)) }; } catch {}
  let app, privata = null, smetti = null, attesa, turno = 0;
  let aperti = new Map();   // messaggi arrivati: id → { id, da, nome, attivita }

  function ricorda(novita) {
    Object.assign(memoria, novita);
    try { localStorage.setItem(MEMORIA, JSON.stringify(memoria)); } catch (e) { console.error(e); }
  }

  /* ---------- Cifratura ---------- */

  async function sigilla(chiave, dati, legato) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cifrato = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: testo.encode(legato) }, chiave, dati));
    const tutto = new Uint8Array(12 + cifrato.length);
    tutto.set(iv);
    tutto.set(cifrato, 12);
    return in64(tutto);
  }
  const dissigilla = (chiave, d, legato) => {
    const tutto = da64(d);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: tutto.slice(0, 12), additionalData: testo.encode(legato) }, chiave, tutto.slice(12));
  };
  const pubblica = p => crypto.subtle.importKey('raw', da64(p), CURVA, false, []);
  async function chiaveTra(mia, sua, sale, uso) {
    const comune = await crypto.subtle.deriveBits({ name: 'ECDH', public: sua }, mia, 256);
    const radice = await crypto.subtle.importKey('raw', comune, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: da64(sale), info: testo.encode('todubbles ' + uso) },
      radice, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function chiudi(messaggio, destinatario, p, contenuto) {
    const legato = destinatario + messaggio, sua = await pubblica(p);
    const usaEGetta = await crypto.subtle.generateKey(CURVA, true, ['deriveBits']);
    const e = in64(new Uint8Array(await crypto.subtle.exportKey('raw', usaEGetta.publicKey)));
    const n = await sigilla(await chiaveTra(privata, sua, e, 'mittente'), testo.encode(JSON.stringify(contenuto)), legato);
    const d = await sigilla(await chiaveTra(usaEGetta.privateKey, sua, e, 'busta'), testo.encode(JSON.stringify({ da: Sincro.id(), n })), legato);
    return `${e}.${d}`;
  }
  // Restituisce null se il messaggio non è valido; un errore di rete invece si propaga
  async function apri(posta, { id, d }) {
    const legato = Sincro.id() + id, [e, busta] = d.split('.');
    let da, n;
    try {
      ({ da, n } = JSON.parse(daTesto.decode(await dissigilla(await chiaveTra(privata, await pubblica(e), e, 'busta'), busta, legato))));
      if (pulisciId(da) !== da) return null;
    } catch { return null; }
    const mittente = await posta.leggiPersona(da);
    if (!mittente) return null;
    try {
      const { nome, attivita } = JSON.parse(daTesto.decode(await dissigilla(await chiaveTra(privata, await pubblica(mittente.p), e, 'mittente'), n, legato)));
      const valida = app.controlla({ ...attivita, id, completata: null });
      return valida && { id, da, nome: typeof nome === 'string' ? nome.trim().slice(0, 30) : '', attivita: valida };
    } catch { return null; }
  }

  function pulisciId(scritto) {
    const lettere = String(scritto).toUpperCase().replace(/^\s*ID[\s:]+/, '').replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    return /^[0-9A-HJKMNP-TV-Z]{8}$/.test(lettere) ? `${lettere.slice(0, 4)}-${lettere.slice(4)}` : null;
  }

  /* ---------- Ricezione ---------- */

  function ferma() {
    turno++;
    clearTimeout(attesa);
    smetti?.();
    smetti = null;
    privata = null;
    aperti = new Map();
  }
  function spegni() {
    ferma();
    ricorda({ attivo: false });
    app.cambiata();
  }

  async function apriPrivata(persona) {
    const { cifra, id } = Sincro.chiavi();
    return crypto.subtle.importKey('pkcs8', await dissigilla(cifra, persona.k, 'privata' + id), CURVA, false, ['deriveBits']);
  }

  // Si mette in ascolto, se lo scambio è attivo qui o su un altro dispositivo della stessa persona
  async function parti() {
    if (!Sincro.possibile || !Sincro.id() || !memoria.attivo && Sincro.situazione() === 'spento') return;
    ferma();
    const mio = turno;
    try {
      const posta = await Sincro.servizio(), { id, prova } = Sincro.chiavi();
      const persona = await posta.leggiPersona(id);
      if (mio !== turno) return;
      if (!persona) { if (memoria.attivo) spegni(); return; }  // disattivato altrove
      let chiave;
      try { chiave = await apriPrivata(persona); } catch { if (mio === turno) spegni(); return; }  // l'ID è di un altro
      await posta.registraDispositivo(id, prova);
      if (mio !== turno) return;
      privata = chiave;
      ricorda({ attivo: true });
      app.cambiata();
      let coda = Promise.resolve();
      smetti = posta.ascoltaPosta(id, messaggi => {
        coda = coda.then(() => mio === turno && arrivati(posta, messaggi, mio)).catch(e => mio === turno && guasto(e));
      }, e => { if (mio === turno) guasto(e); });
    } catch (e) {
      if (mio === turno) guasto(e);
    }
  }
  function guasto(e) {
    console.error(e);
    ferma();
    app.cambiata();
    attesa = setTimeout(parti, RIPROVA);
  }

  async function arrivati(posta, messaggi, mio) {
    const nuovi = new Map(), via = m => posta.togliMessaggio(Sincro.id(), m).catch(console.error);
    for (const m of messaggi) {
      if (memoria.trattati.includes(m.id)) { via(m.id); continue; }
      const aperto = aperti.get(m.id) ?? await apri(posta, m);
      if (mio !== turno) return;
      if (aperto) nuovi.set(m.id, aperto); else via(m.id);
    }
    const novita = [...nuovi.keys()].some(id => !aperti.has(id));
    // Una risposta può essere partita mentre si aprivano gli altri
    aperti = new Map([...nuovi].filter(([id]) => !memoria.trattati.includes(id)));
    app.cambiata(novita);
  }

  /* ---------- Per l'app ---------- */

  async function attiva() {
    const posta = await Sincro.servizio(), { id, cifra, prova } = Sincro.chiavi();
    const persona = await posta.leggiPersona(id);
    if (persona) {
      try { await apriPrivata(persona); } catch { throw new Error('occupato'); }
    } else {
      const coppia = await crypto.subtle.generateKey(CURVA, true, ['deriveBits']);
      const p = in64(new Uint8Array(await crypto.subtle.exportKey('raw', coppia.publicKey)));
      const k = await sigilla(cifra, await crypto.subtle.exportKey('pkcs8', coppia.privateKey), 'privata' + id);
      await posta.creaPersona(id, { p, k, prova });
    }
    ricorda({ attivo: true });
    await parti();
    if (!privata) throw new Error('scambio non avviato');
  }

  return {
    pulisciId, attiva,
    avvia(collegamenti) {
      app = collegamenti;
      addEventListener('online', () => { if (!smetti) parti(); });
      // Un'altra finestra ha attivato, disattivato o risposto
      addEventListener('storage', e => {
        if (e.key !== MEMORIA) return;
        const prima = memoria.attivo;
        try { memoria = { ...memoria, ...JSON.parse(e.newValue) }; } catch {}
        if (memoria.attivo !== prima) { if (memoria.attivo) parti(); else { ferma(); app.cambiata(); } }
      });
      return parti();
    },
    attivo: () => memoria.attivo,
    nome: () => memoria.nome,
    rubrica: () => memoria.rubrica,
    arrivati: () => [...aperti.values()],

    async invia({ a, nomeSuo, nomeMio, attivita }) {
      const destinatario = pulisciId(a);
      if (!destinatario) throw new Error('id');
      if (destinatario === Sincro.id()) throw new Error('mio');
      const posta = await Sincro.servizio(), persona = await posta.leggiPersona(destinatario);
      if (!persona) throw new Error('nessuno');
      if (!privata) await attiva();
      ricorda({ nome: nomeMio });
      const messaggio = esa(crypto.getRandomValues(new Uint8Array(16)));
      const { testo, descrizione, peso, urgenza, passi } = attivita;
      const contenuto = { nome: nomeMio, attivita: { testo, descrizione, peso, urgenza, passi: passi.map(p => ({ testo: p.testo })) } };
      await posta.spedisci(destinatario, messaggio, await chiudi(messaggio, destinatario, persona.p, contenuto));
      if (nomeSuo) this.annotaPersona(destinatario, nomeSuo);
    },
    annotaPersona(id, nome) {
      ricorda({ rubrica: [...memoria.rubrica.filter(x => x.id !== id), { id, nome }].sort((x, y) => x.nome.localeCompare(y.nome)) });
    },
    dimenticaPersona(id) { ricorda({ rubrica: memoria.rubrica.filter(x => x.id !== id) }); },

    // Accettato o rifiutato: sparisce dal servizio. Se manca la rete ci si riprova al prossimo avvio
    async rispondi(id) {
      aperti.delete(id);
      ricorda({ trattati: [...memoria.trattati, id].slice(-200) });
      app.cambiata();
      try { await (await Sincro.servizio()).togliMessaggio(Sincro.id(), id); } catch (e) { console.error(e); }
    },
    async disattiva() {
      await (await Sincro.servizio()).eliminaPersona(Sincro.id());
      spegni();
    },
    // Il dispositivo sta per cambiare ID. Il vecchio si elimina, a meno che lo usino altri dispositivi collegati
    lascia(usatoDaAltri) {
      const era = memoria.attivo, id = Sincro.id();
      spegni();
      if (!era) return;
      Sincro.servizio().then(p => usatoDaAltri ? p.togliDispositivo(id) : p.eliminaPersona(id)).catch(console.error);
    },
    nuovaIdentita: parti
  };
})();
