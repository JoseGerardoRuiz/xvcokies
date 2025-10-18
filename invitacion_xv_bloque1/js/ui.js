// /js/ui.js - Bloque 2 (UI mágica). No toca access.js.
// Muestra la carta, controla música y pinta el nombre del invitado.

const resultBox   = document.getElementById('guestResult');
const nameEl      = document.getElementById('guestName');
const invite      = document.getElementById('magicInvite');
const envelope    = document.getElementById('envelope');
const openBtn     = document.getElementById('openBtn');
const rsvpBtn     = document.getElementById('rsvpBtn');
const guestDisplay= document.getElementById('guestDisplay');
const musicBtn    = document.getElementById('musicToggle');
const bgm         = document.getElementById('bgm');

function onValidGuest(name) {
  if (!invite) return;
  invite.classList.remove('hidden');
  guestDisplay.textContent = name || 'Invitado(a)';
}

// Observa cambios en #guestResult y #guestName (cuando access.js carga el invitado)
const obs = new MutationObserver(() => {
  const txt = (nameEl?.textContent || '').trim();
  if (txt.startsWith('Bienvenido(a):')) {
    const name = txt.replace('Bienvenido(a):', '').trim();
    onValidGuest(name);
  }
});
if (resultBox) obs.observe(resultBox, { childList:true, subtree:true, characterData:true, attributes:true });

openBtn?.addEventListener('click', async () => {
  envelope?.classList.add('open');
  try { await bgm?.play(); } catch(_) {}
});

musicBtn?.addEventListener('click', async () => {
  if (!bgm) return;
  if (bgm.paused) { try { await bgm.play(); } catch(_) {} }
  else { bgm.pause(); }
  musicBtn.textContent = bgm.paused ? '♫ Música' : '⏸ Música';
});

rsvpBtn?.addEventListener('click', () => {
  alert('Gracias por confirmar. (Conectamos a Firebase en Bloque 3)');
});
