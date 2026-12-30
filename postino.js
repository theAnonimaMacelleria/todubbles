// Il solo punto che parla con Firebase. Si carica quando serve: chi non collega dispositivi non lo usa mai.
// Riceve e consegna solo testo già cifrato da sincro.js.
import { initializeApp } from './librerie/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, signInAnonymously } from './librerie/firebase-auth.js';
import { getFirestore, doc, collection, query, where, onSnapshot, limit, Timestamp } from './librerie/firebase-firestore.js';

// Non è un segreto: identifica il progetto. A proteggere i dati sono le regole e la cifratura
const progetto = {
  apiKey: 'AIzaSyB75y8j7uH1Ncrxmz1m1cpWVXjYJKuHqr0',
  authDomain: 'todubbles.firebaseapp.com',
  projectId: 'todubbles',
  appId: '1:35487373513:web:8ba18e8ae4637a2885d518'
};
const app = initializeApp(progetto);
const accesso = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
const db = getFirestore(app);
const spazioDi = s => doc(db, 'spazi', s);
const vociDi = s => collection(db, 'spazi', s, 'voci');
const GRUPPO = 15;  // le regole fanno un controllo per voce, e Firestore ne ammette 20 per gruppo
const GRUPPO_CHIAVI = 8;  // qui i controlli sono due per voce

export async function entra() {
  await accesso.authStateReady();
  if (!accesso.currentUser) await signInAnonymously(accesso);
}

// Letture e scritture sono richieste singole, con un tempo massimo: quelle del kit di Firebase passano
// da un canale che ogni tanto resta appeso senza dare errore. Ripeterle non fa danni.
const RADICE = `projects/${progetto.projectId}/databases/(default)/documents`;
async function chiedi(percorso, corpo) {
  const risposta = await fetch(`https://firestore.googleapis.com/v1/${RADICE}${percorso}`, {
    method: corpo ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${await accesso.currentUser.getIdToken()}`, 'content-type': 'application/json' },
    body: corpo && JSON.stringify(corpo),
    cache: 'no-store',
    signal: AbortSignal.timeout(15e3)
  });
  if (risposta.status === 404 && !corpo) return null;
  if (!risposta.ok) throw new Error(`Firestore ${risposta.status}: ${(await risposta.text()).slice(0, 200)}`);
  return risposta.json();
}
const esegui = operazioni => chiedi(':commit', { writes: operazioni });
const conOra = (nome, campi, ora) => ({
  update: { name: `${RADICE}/${nome}`, fields: campi },
  updateTransforms: [{ fieldPath: ora, setToServerValue: 'REQUEST_TIME' }]
});

export const esiste = async s => await chiedi(`/spazi/${s}`) !== null;
export const creaSpazio = s => esegui([conOra(`spazi/${s}`, {}, 'creato')]);

// voci: [{ id, d }]
export async function scrivi(s, voci) {
  for (let i = 0; i < voci.length; i += GRUPPO) {
    await esegui(voci.slice(i, i + GRUPPO).map(({ id, d }) => conOra(`spazi/${s}/voci/${id}`, { d: { stringValue: d } }, 's')));
  }
}

export async function elimina(s) {
  const svuota = async () => {
    for (;;) {
      const { documents = [] } = await chiedi(`/spazi/${s}/voci?pageSize=300&mask.fieldPaths=s`) ?? {};
      if (!documents.length) return;
      await esegui(documents.map(x => ({ delete: x.name })));
    }
  };
  await svuota();
  await esegui([{ delete: `${RADICE}/spazi/${s}` }]);  // da qui in poi gli altri dispositivi non possono più scrivere
  await svuota();  // quello che è arrivato nel frattempo
}

/* ---------- Scambio tra persone ---------- */

const semplice = (nome, campi) => ({ update: { name: `${RADICE}/${nome}`, fields: campi } });
const togli = nome => ({ delete: `${RADICE}/${nome}` });
const mioDispositivo = id => `persone/${id}/dispositivi/${accesso.currentUser.uid}`;

export async function leggiPersona(id) {
  const persona = await chiedi(`/persone/${id}`);
  return persona && { p: persona.fields.p.stringValue, k: persona.fields.k.stringValue };
}
export const registraDispositivo = (id, prova) => esegui([semplice(mioDispositivo(id), { prova: { stringValue: prova } })]);
// In quest'ordine: le regole chiedono ogni volta il passo prima
export async function creaPersona(id, { p, k, prova }) {
  await esegui([semplice(`chiavi/${id}`, { prova: { stringValue: prova } })]);
  await registraDispositivo(id, prova);
  await esegui([conOra(`persone/${id}`, { p: { stringValue: p }, k: { stringValue: k } }, 'creato')]);
}
export const togliDispositivo = id => esegui([togli(mioDispositivo(id))]);
export async function eliminaPersona(id) {
  await esegui([togli(`persone/${id}`)]);  // da qui in poi non arriva più nulla
  for (;;) {
    const { documents = [] } = await chiedi(`/persone/${id}/posta?pageSize=100&mask.fieldPaths=s`) ?? {};
    if (!documents.length) break;
    for (let i = 0; i < documents.length; i += GRUPPO_CHIAVI) await esegui(documents.slice(i, i + GRUPPO_CHIAVI).map(x => ({ delete: x.name })));
  }
  await esegui([togli(`chiavi/${id}`)]);
  await togliDispositivo(id);
}
export const spedisci = (id, messaggio, d) => esegui([conOra(`persone/${id}/posta/${messaggio}`, { d: { stringValue: d } }, 's')]);
export const togliMessaggio = (id, messaggio) => esegui([togli(`persone/${id}/posta/${messaggio}`)]);
export const ascoltaPosta = (id, arrivi, errore) => onSnapshot(query(collection(db, 'persone', id, 'posta'), limit(50)),
  istante => arrivi(istante.docs.map(x => ({ id: x.id, d: x.get('d') }))), errore);

// da: [secondi, nanosecondi] dell'ultima voce vista, o null per averle tutte
export function ascolta(s, da, { novita, vivo, sparito, errore }) {
  const quali = da ? query(vociDi(s), where('s', '>', new Timestamp(da[0], da[1]))) : vociDi(s);
  const conDettagli = { includeMetadataChanges: true };
  const smetti = [
    onSnapshot(quali, conDettagli, istante => {
      const voci = istante.docChanges(conDettagli)
        .filter(c => c.type !== 'removed')
        .map(c => ({ id: c.doc.id, d: c.doc.get('d'), s: [c.doc.get('s').seconds, c.doc.get('s').nanoseconds] }));
      if (voci.length) novita(voci);
      vivo(!istante.metadata.fromCache);
    }, errore),
    onSnapshot(spazioDi(s), conDettagli, x => { if (!x.exists() && !x.metadata.fromCache) sparito(); }, errore)
  ];
  return () => smetti.forEach(f => f());
}
