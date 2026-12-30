'use strict';

// Identità della persona e copia delle attività tra i suoi dispositivi.
//
// Tutto nasce da un segreto casuale di 16 byte, che è anche il codice di collegamento. Da lui si ricavano:
// l'ID da mostrare agli altri, il nome dello spazio online e le chiavi per cifrare.
// Dall'ID non si può risalire al segreto. Online arriva solo testo cifrato.
const Sincro = (() => {
  const PERSONA = 'todoblock-persona', LEGAME = 'todoblock-sincro';
  const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';  // senza I, L, O, U, che si confondono
  const MARGINE = 300;   // secondi: si rileggono anche gli ultimi 5 minuti, per non perdere nulla
  const RIPROVA = 30e3;
  const testo = new TextEncoder(), daTesto = new TextDecoder();
  const possibile = location.protocol !== 'file:' && !!globalThis.crypto?.subtle;

  let segreto, chiavi, legame = null, app;
  let posta = null, smetti = null, capo = false, vivo = false, inviando = false, turno = 0, attesa, attesaInvio, falliti = 0;
  let situazione = 'spento';  // spento | attesa | ok | errore

  /* ---------- Codici ---------- */

  function inLettere(byte) {
    let bit = 0, quanti = 0, risultato = '';
    for (const b of byte) {
      bit = bit << 8 | b; quanti += 8;
      while (quanti >= 5) { quanti -= 5; risultato += ALFABETO[bit >> quanti & 31]; }
      bit &= (1 << quanti) - 1;
    }
    return quanti ? risultato + ALFABETO[bit << 5 - quanti & 31] : risultato;
  }
  function inByte(lettere) {
    let bit = 0, quanti = 0;
    const risultato = [];
    for (const l of lettere) {
      bit = bit << 5 | ALFABETO.indexOf(l); quanti += 5;
      if (quanti >= 8) { quanti -= 8; risultato.push(bit >> quanti & 255); }
      bit &= (1 << quanti) - 1;
    }
    return new Uint8Array(risultato);
  }
  const aGruppi = x => x.match(/.{4}/g).join('-');
  const esa = byte => [...new Uint8Array(byte)].map(b => b.toString(16).padStart(2, '0')).join('');
  const in64 = byte => { let s = ''; for (const b of byte) s += String.fromCharCode(b); return btoa(s); };
  const da64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  // 26 lettere di segreto e 2 di controllo, che scoprono gli errori di battitura
  async function codiceDi(byte) {
    const controllo = new Uint8Array(await crypto.subtle.digest('SHA-256', byte));
    return aGruppi(inLettere(byte) + ALFABETO[controllo[0] & 31] + ALFABETO[controllo[1] & 31]);
  }
  async function leggiCodice(scritto) {
    const lettere = scritto.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    if (lettere.length !== 28 || lettere.includes('U')) throw new Error('codice');
    const byte = inByte(lettere.slice(0, 26));
    if ((await codiceDi(byte)).replace(/-/g, '') !== lettere) throw new Error('codice');
    return byte;
  }

  async function ricava(byte) {
    const radice = await crypto.subtle.importKey('raw', byte, 'HKDF', false, ['deriveBits']);
    const pezzo = (uso, bit) => crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: testo.encode('todubbles ' + uso) }, radice, bit);
    return {
      id: aGruppi(inLettere(new Uint8Array(await pezzo('id', 40)))),
      spazio: esa(await pezzo('spazio', 128)),
      prova: esa(await pezzo('prova', 128)),  // dimostra al servizio che l'ID è suo
      cifra: await crypto.subtle.importKey('raw', await pezzo('cifra', 256), 'AES-GCM', false, ['encrypt', 'decrypt']),
      nomi: await crypto.subtle.importKey('raw', await pezzo('nomi', 256), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    };
  }

  async function chiudi(chiave, t, valore) {
    const id = esa(await crypto.subtle.sign('HMAC', chiavi.nomi, testo.encode(chiave))).slice(0, 32);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cifrato = new Uint8Array(await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: testo.encode(id) }, chiavi.cifra, testo.encode(JSON.stringify({ k: chiave, t, v: valore }))));
    const tutto = new Uint8Array(12 + cifrato.length);
    tutto.set(iv);
    tutto.set(cifrato, 12);
    return { id, d: in64(tutto) };
  }
  async function apri({ id, d }) {
    const tutto = da64(d);
    return JSON.parse(daTesto.decode(await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: tutto.slice(0, 12), additionalData: testo.encode(id) }, chiavi.cifra, tutto.slice(12))));
  }

  /* ---------- Memoria ---------- */

  // legame: { base: { chiave: { t: quando è cambiata, j: contenuto o null se eliminata, d: 1 se da inviare } }, visto }
  // Le chiavi sono "a:id" per le attività e "c:id" per le categorie
  function leggiLegame() {
    try { legame = JSON.parse(localStorage.getItem(LEGAME)); } catch { legame = null; }
  }
  function salvaLegame() {
    if (legame) localStorage.setItem(LEGAME, JSON.stringify(legame));
    else localStorage.removeItem(LEGAME);
  }
  async function usaSegreto(byte) {
    const nuove = await ricava(byte);
    localStorage.setItem(PERSONA, inLettere(byte));
    segreto = byte;
    chiavi = nuove;
  }
  const segretoNuovo = () => crypto.getRandomValues(new Uint8Array(16));

  function contenuto() {
    const { categorie, attivita } = app.stato();
    return new Map([
      ...categorie.map(c => ['c:' + c.id, JSON.stringify(c)]),
      ...attivita.map(a => ['a:' + a.id, JSON.stringify(a)])
    ]);
  }
  // t basso: se la stessa voce esiste già online, vince quella
  const baseIniziale = t => Object.fromEntries([...contenuto()].map(([k, j]) => [k, { t, j, d: 1 }]));

  // Dopo ogni salvataggio: scopre cosa è cambiato e lo mette in coda
  function annota() {
    if (!legame) return;
    const adesso = contenuto(), segna = (k, j) => {
      legame.base[k] = { t: Math.max(Date.now(), (legame.base[k]?.t ?? 0) + 1), j, d: 1 };
      cambiato = true;
    };
    let cambiato = false;
    for (const [k, j] of adesso) if (legame.base[k]?.j !== j) segna(k, j);
    for (const k in legame.base) if (legame.base[k].j !== null && !adesso.has(k)) segna(k, null);
    if (!cambiato) return;
    try { salvaLegame(); } catch (e) { console.error(e); }
    invia();
  }

  /* ---------- Scambio ---------- */

  function segnala(nuova) {
    if (situazione === nuova) return;
    situazione = nuova;
    app.cambiata();
  }

  async function invia() {
    if (!capo || !vivo || inviando || !legame) return;
    const mio = turno;
    clearTimeout(attesaInvio);
    inviando = true;
    try {
      while (legame && mio === turno) {
        const pronte = Object.entries(legame.base).filter(([, b]) => b.d).slice(0, 150);
        if (!pronte.length) break;
        const chiuse = await Promise.all(pronte.map(([k, b]) => chiudi(k, b.t, JSON.parse(b.j))));
        if (mio !== turno) return;
        await posta.scrivi(chiavi.spazio, chiuse);
        if (mio !== turno || !legame) return;
        // Se nel frattempo è cambiata ancora, resta in coda
        for (const [k, b] of pronte) if (legame.base[k]?.t === b.t) delete legame.base[k].d;
        salvaLegame();
        falliti = 0;
      }
      if (mio === turno) segnala('ok');
    } catch (e) {
      console.error(e);
      if (mio === turno) {
        // Si continua a ricevere e si riprova a inviare, sempre più di rado
        segnala(navigator.onLine ? 'errore' : 'attesa');
        attesaInvio = setTimeout(invia, Math.min(60e3, 2000 * 2 ** falliti++));
      }
    } finally {
      // Una partenza nuova può essere rimasta in attesa di questa
      inviando = false;
      if (mio !== turno) invia();
    }
  }

  async function ricevi(voci) {
    const mio = turno, aperte = [];
    for (const voce of voci) {
      try { aperte.push(await apri(voce)); } catch (e) { console.error('Voce illeggibile', e); }
    }
    if (mio !== turno || !legame) return;
    const cambi = [];
    for (const { k, t, v } of aperte) {
      if (typeof k !== 'string' || !/^[ac]:./.test(k) || !Number.isFinite(t)) continue;
      const valore = v === null ? null : app.controlla(k[0], v);
      if (v !== null && valore?.id !== k.slice(2)) continue;
      const mia = Object.hasOwn(legame.base, k) ? legame.base[k] : null;
      const j = valore && JSON.stringify(valore);
      if (mia) {
        if (t === mia.t && (j === mia.j || JSON.stringify(v) === mia.j)) continue;
        // Vale la modifica più recente. A parità si sceglie allo stesso modo su tutti i dispositivi
        if (t < mia.t || t === mia.t && String(j) < String(mia.j)) { mia.d = 1; continue; }
      }
      legame.base[k] = { t, j };
      if (j !== (mia?.j ?? null)) cambi.push({ tipo: k[0], id: k.slice(2), valore });
    }
    for (const { s } of voci) {
      const v = legame.visto;
      if (!v || s[0] > v[0] || s[0] === v[0] && s[1] > v[1]) legame.visto = s;
    }
    salvaLegame();
    if (cambi.length) app.applica(cambi);
  }

  function guasto(e) {
    console.error(e);
    ferma();
    segnala(navigator.onLine ? 'errore' : 'attesa');
    attesa = setTimeout(parti, RIPROVA);
  }

  function ferma() {
    turno++;
    clearTimeout(attesa);
    clearTimeout(attesaInvio);
    smetti?.();
    smetti = null;
    vivo = false;
  }

  async function parti() {
    if (!legame || !capo || smetti) return;
    ferma();
    const mio = turno;
    segnala('attesa');
    try {
      await apriPosta();
      if (mio !== turno) return;
      let coda = Promise.resolve();  // le novità si trattano una alla volta, nell'ordine di arrivo
      const inCoda = f => { coda = coda.then(() => mio === turno && f()).catch(e => mio === turno && guasto(e)); };
      const da = legame.visto && [legame.visto[0] - MARGINE, 0];
      smetti = posta.ascolta(chiavi.spazio, da, {
        novita: voci => inCoda(() => ricevi(voci)),
        // Si invia solo dopo aver ricevuto: così una modifica vecchia non copre una nuova
        vivo: si => inCoda(() => {
          vivo = si;
          if (si) return void invia();
          segnala('attesa');
        }),
        sparito: () => inCoda(() => { stacca(); app.eliminata(); }),
        errore: e => { if (mio === turno) guasto(e); }
      });
    } catch (e) {
      if (mio === turno) guasto(e);
    }
  }

  async function apriPosta() {
    posta ??= await import('./postino.js');
    await posta.entra();
  }

  function stacca() {
    ferma();
    legame = null;
    salvaLegame();
    segnala('spento');
  }

  function attacca(base) {
    ferma();
    legame = { base, visto: null };
    salvaLegame();
    situazione = 'attesa';
    app.cambiata();
    parti();
  }

  /* ---------- Per l'app ---------- */

  async function avvia(collegamenti) {
    app = collegamenti;
    if (!globalThis.crypto?.subtle) return;
    const salvato = localStorage.getItem(PERSONA);
    const valido = /^[0-9A-HJKMNP-TV-Z]{26}$/.test(salvato ?? '');
    if (!valido) localStorage.removeItem(LEGAME);  // senza segreto la copia online non si apre
    await usaSegreto(valido ? inByte(salvato) : segretoNuovo());
    leggiLegame();
    annota();  // modifiche fatte mentre il collegamento non era attivo
    if (legame) situazione = 'attesa';
    app.cambiata();

    addEventListener('storage', e => {
      // Collegato o scollegato da un'altra finestra: si riparte da capo
      if (e.key === PERSONA && e.newValue !== inLettere(segreto) || e.key === LEGAME && !e.newValue !== !legame) location.reload();
      else if (e.key === LEGAME) { leggiLegame(); invia(); }
    });
    addEventListener('online', () => { if (smetti) invia(); else parti(); });
    if (!possibile) return;
    // Con più finestre aperte ne lavora una sola; se si chiude, subentra un'altra
    const comincia = () => { capo = true; parti(); };
    if (navigator.locks) navigator.locks.request('todubbles-sincro', () => new Promise(() => comincia()));
    else comincia();
  }

  return {
    possibile, avvia, annota,
    formati: { in64, da64, esa },
    chiavi: () => chiavi,
    async servizio() { await apriPosta(); return posta; },
    id: () => chiavi?.id,
    codice: () => codiceDi(segreto),
    situazione: () => legame ? situazione : 'spento',
    secondaria: () => !capo,

    async collega() {
      await apriPosta();
      if (!await posta.esiste(chiavi.spazio)) await posta.creaSpazio(chiavi.spazio);
      attacca(baseIniziale(1));
    },
    async unisciti(scritto) {
      const byte = await leggiCodice(scritto);
      const { spazio } = await ricava(byte);
      await apriPosta();
      if (!await posta.esiste(spazio)) throw new Error('sconosciuto');
      app.lascia(false);
      await usaSegreto(byte);
      attacca(baseIniziale(0));
      app.nuovaIdentita();
    },
    // Il dispositivo dimentica il codice, quindi riceve un ID nuovo. Le attività restano
    async scollega() {
      app.lascia(true);
      stacca();
      await usaSegreto(segretoNuovo());
      app.cambiata();
    },
    async eliminaCopia() {
      await apriPosta();
      ferma();
      try { await posta.elimina(chiavi.spazio); }
      catch (e) { parti(); throw e; }
      stacca();
    }
  };
})();
