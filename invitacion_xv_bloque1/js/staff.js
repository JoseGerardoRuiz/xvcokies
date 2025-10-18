// /js/staff.js
// Mantiene la misma lógica que ya tenías + mejoras:
// 1) Evita doble clic (deshabilita el botón mientras procesa)
// 2) Relee el doc después del update para mostrar el restante real

import { auth, db, doc, getDoc, updateDoc, increment, serverTimestamp } from './firebase.js';

const COLLECTION = 'invitados'; // seguimos usando tu colección en español

const codeInput = document.getElementById('scanCodeInput');
const qtyInput  = document.getElementById('ticketsToUse');
const btn       = document.getElementById('checkInBtn');
const msg       = document.getElementById('staffMsg');

function setMsg(text) { if (msg) msg.textContent = text; }
function toNum(v) { const n = Number(v ?? 0); return Number.isFinite(n) ? n : 0; }

// Flex: usa ticketsTotal si existe; si no, prioriza Boletos y luego boletos
function pickTicketsTotal(d) {
  const canonical = toNum(d?.ticketsTotal);
  if (canonical > 0) return canonical;
  const upper = toNum(d?.Boletos);
  const lower = toNum(d?.boletos);
  return upper || lower;
}

async function markTickets() {
  const code = (codeInput?.value || '').trim().toUpperCase();
  const qty  = Math.max(1, Number(qtyInput?.value || 1));

  if (!/^XV-NARG-[A-Z]\d{3}$/.test(code)) { setMsg('Código inválido'); return; }

  // Verifica claim de staff (sigue igual)
  const idToken = await auth.currentUser?.getIdTokenResult(true);
  if (!idToken?.claims?.role || idToken.claims.role !== 'staff') {
    setMsg('Acceso denegado: no eres staff.');
    return;
  }

  // 🔒 Evita doble clic durante la operación
  btn.disabled = true;

  try {
    const ref  = doc(db, COLLECTION, code);
    const snap = await getDoc(ref);
    if (!snap.exists()) { setMsg('Invitado no encontrado.'); return; }

    const data = snap.data();
    const total = pickTicketsTotal(data);
    const used  = toNum(data?.ticketsUsed);
    const remaining = total - used;

    if (remaining <= 0) { setMsg('Sin boletos disponibles.'); return; }
    if (qty > remaining) { setMsg(`No puedes usar ${qty}. Disponibles: ${remaining}.`); return; }

    // Update atómico con increment (igual que antes)
    await updateDoc(ref, {
      ticketsUsed: increment(qty),
      checkedIn: true,
      checkedInAt: serverTimestamp()
    });

    // ✅ NUEVO: Relee el documento y calcula el restante real post-update
    const after = await getDoc(ref);
    const d2 = after.data();
    const total2 = pickTicketsTotal(d2);
    const used2  = toNum(d2?.ticketsUsed);
    const left   = Math.max(0, total2 - used2);

    setMsg(`Listo: se marcaron ${qty} boleto(s). Quedan ${left}.`);
  } catch (err) {
    console.error('markTickets error:', err?.code, err?.message, err);
    setMsg('Error al marcar boletos: ' + (err?.code || err?.message || ''));
  } finally {
    // 🔓 Rehabilita el botón pase lo que pase
    btn.disabled = false;
  }
}

btn?.addEventListener('click', markTickets);
codeInput?.addEventListener('keyup', (e) => { if (e.key === 'Enter') markTickets(); });
qtyInput?.addEventListener('keyup',    (e) => { if (e.key === 'Enter') markTickets(); });
