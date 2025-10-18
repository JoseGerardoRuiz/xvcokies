import { db, doc, getDoc } from './firebase.js';

const CODE_REGEX = /^XV-NARG-[A-Z]\d{3}$/;

// 👇 Ajusta si algún día quieres sumar 'Boletos' + 'boletos'
const COLLECTION = 'invitados';
const SUM_DUPLICATE_TICKET_FIELDS = false;

const input = document.getElementById('guestCodeInput');
const btn = document.getElementById('validateBtn');
const result = document.getElementById('guestResult');
const nameEl = document.getElementById('guestName');
const ticketsEl = document.getElementById('guestTickets');

function pickName(d) {
  return d?.name ?? d?.Nombre ?? d?.nombre ?? 'Invitado';
}

function toNum(v) {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function pickTicketsTotal(d) {
  // 1) Si existe el canónico, úsalo
  const canonical = toNum(d?.ticketsTotal);
  if (canonical > 0) return canonical;

  // 2) Si quieres sumar ambos campos (por si representan grupos distintos)
  if (SUM_DUPLICATE_TICKET_FIELDS) {
    return toNum(d?.Boletos) + toNum(d?.boletos);
  }

  // 3) Preferencia simple: primero 'Boletos', si no, 'boletos'
  const upper = toNum(d?.Boletos);
  const lower = toNum(d?.boletos);
  return upper || lower;
}

async function validateCode() {
  const raw = (input?.value || '').trim().toUpperCase();
  if (!CODE_REGEX.test(raw)) {
    showGuest(false, 'Código inválido. Formato: XV-NARG-A001');
    return;
  }
  try {
    const ref = doc(db, COLLECTION, raw);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      showGuest(false, 'Código no encontrado. Verifica con el anfitrión.');
      return;
    }
    const data = snap.data();
    const name = pickName(data);
    const total = pickTicketsTotal(data);
    const used  = toNum(data?.ticketsUsed);     // si no existe, 0
    const remaining = Math.max(0, total - used);

    showGuest(true, null, { name, remaining });
  } catch (err) {
    console.error('validateCode error:', err?.code, err?.message, err);
    showGuest(false, 'Error al validar. Intenta de nuevo.');
  }
}

function showGuest(ok, msg = null, payload = null) {
  if (!result) return;
  result.style.display = 'block';
  if (!ok) {
    nameEl.textContent = msg || 'Error';
    ticketsEl.textContent = '';
    return;
  }
  nameEl.textContent = `Bienvenido(a): ${payload.name}`;
  ticketsEl.textContent = `Boletos disponibles: ${payload.remaining}`;
}

btn?.addEventListener('click', validateCode);
input?.addEventListener('keyup', (e) => { if (e.key === 'Enter') validateCode(); });
