import { db, doc, getDoc, updateDoc, serverTimestamp } from './firebase.js';

/* ===== Utils ===== */
const params = new URLSearchParams(location.search);
const code = (params.get('c') || '').toUpperCase();
const CODE_REGEX = /^XV-NARG-[A-Z]\d{3}$/;

const NAME_FIELDS = ['name','Nombre','nombre'];
const toNum = v => { const n = Number(v ?? 0); return Number.isFinite(n) ? n : 0; };
const pickName = d => { for (const k of NAME_FIELDS) if (d?.[k]) return String(d[k]); return 'Invitado(a)'; };
function pickTicketsTotal(d){ const c=toNum(d?.ticketsTotal); if(c>0) return c; return toNum(d?.Boletos)||toNum(d?.boletos); }
const fmtDeadline = d => d.toLocaleString('es-MX',{dateStyle:'long',timeStyle:'short',timeZone:'America/Mexico_City'});

// helper seguro para escribir texto
const setText = (el, v) => { if (el) el.textContent = String(v); };

/* ===== DOM ===== */
const headline = document.getElementById('guestHeadline');

// RSVP DOM
const rsvpAssigned = document.getElementById('rsvpAssigned');
const rsvpAvailable = document.getElementById('rsvpAvailable');
const rsvpConfirmed = document.getElementById('rsvpConfirmed');
const rsvpCount = document.getElementById('rsvpCount');
const rsvpMinus = document.getElementById('rsvpMinus');
const rsvpPlus  = document.getElementById('rsvpPlus');
const rsvpBtn   = document.getElementById('rsvpBtn');
const rsvpMsg   = document.getElementById('rsvpMsg');
const rsvpInfo  = document.getElementById('rsvpInfo');
const rsvpDeadlineEl = document.getElementById('rsvpDeadline');

// Tickets DOM
const tTotal = document.getElementById('tTotal');
const tUsed  = document.getElementById('tUsed');
const tLeft  = document.getElementById('tLeft');
const qrCodeText = document.getElementById('qrCodeText');

// Countdown DOM
const cdD=document.getElementById('cd-d'), cdH=document.getElementById('cd-h'),
      cdM=document.getElementById('cd-m'), cdS=document.getElementById('cd-s');

/* ===== Estado ===== */
let assignedTotal = 0;
let ticketsUsed = 0;
let rsvpValue = 0;

/* ===== RSVP ===== */
const RSVP_DEADLINE = new Date('2025-11-30T23:59:59-06:00');
const isDeadlinePassed = () => Date.now() > RSVP_DEADLINE.getTime();
function availableCalc(assigned, confirmed, used, respectDeadline=true){
  let avail = Math.max(0, assigned - confirmed - used);
  if (respectDeadline && isDeadlinePassed()) avail = 0;
  return avail;
}
function clampDesired(val){
  const max = Math.max(0, assignedTotal - ticketsUsed);
  return Math.max(0, Math.min(max, toNum(val)));
}
function renderAll(){
  const confirmed = rsvpValue;
  const available = availableCalc(assignedTotal, confirmed, ticketsUsed);

  // Tickets panel
  setText(tTotal, assignedTotal);
  setText(tUsed,  ticketsUsed);
  setText(tLeft,  available);
  setText(qrCodeText, code);

  // RSVP panel
  setText(rsvpAssigned,  assignedTotal);
  setText(rsvpAvailable, available);
  setText(rsvpConfirmed, confirmed);
  if (rsvpInfo) rsvpInfo.textContent = `Has confirmado ${confirmed}. Te quedan ${available} disponibles.`;

  const dlPassed = isDeadlinePassed();
  if (rsvpDeadlineEl) {
    rsvpDeadlineEl.textContent = dlPassed
      ? `La fecha límite (${fmtDeadline(RSVP_DEADLINE)}) ya pasó.`
      : `Confirma antes de: ${fmtDeadline(RSVP_DEADLINE)}.`;
  }
  document.body.classList.toggle('rsvp-locked', dlPassed);
}

/* Stepper preview */
function stepperPreview(){
  const want = clampDesired(rsvpCount.value);
  rsvpCount.value = String(want);
  const previewAvailable = availableCalc(assignedTotal, want, ticketsUsed);
  setText(rsvpAvailable, previewAvailable);
  if (rsvpInfo) rsvpInfo.textContent = `Vas a confirmar ${want}. Te quedarían ${previewAvailable} disponibles.`;
}
rsvpMinus?.addEventListener('click', ()=>{ rsvpCount.value = String(Math.max(0, toNum(rsvpCount.value)-1)); stepperPreview(); });
rsvpPlus ?.addEventListener('click', ()=>{ rsvpCount.value = String(toNum(rsvpCount.value)+1); stepperPreview(); });
rsvpCount?.addEventListener('input', stepperPreview);

rsvpBtn?.addEventListener('click', async ()=>{
  if (isDeadlinePassed()){ if (rsvpMsg){ rsvpMsg.textContent='La fecha límite ya pasó.'; rsvpMsg.className='msg err'; } return; }
  const want = clampDesired(rsvpCount.value);
  rsvpBtn.disabled = true; if (rsvpMsg){ rsvpMsg.textContent='Guardando…'; rsvpMsg.className='msg'; }
  try{
    await updateDoc(doc(db,'invitados',code), { rsvpCount: want, rsvpAt: serverTimestamp() });
    rsvpValue = want; renderAll();
    if (rsvpMsg){ rsvpMsg.textContent='¡Listo! Hemos registrado tu confirmación.'; rsvpMsg.className='msg ok'; }
  }catch(e){
    console.warn(e);
    if (rsvpMsg){ rsvpMsg.textContent='No se pudo guardar (revisa permisos en Firestore).'; rsvpMsg.className='msg err'; }
  }finally{ rsvpBtn.disabled = false; }
});

/* ===== Navbar + lógica de pantalla completa por sección ===== */
(function setupNavAndHero(){
  const hero = document.querySelector('.hero');

  // Muestra solo la sección activa y oculta el hero
  window.activateTab = function(tab){
    hero?.classList.add('hidden');
    document.querySelectorAll('.panel').forEach(p => p.classList.add('hidden'));
    document.getElementById(`tab-${tab}`)?.classList.remove('hidden');
    document.querySelectorAll('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Botones que navegan a secciones
  const allTriggers = [
    ...document.querySelectorAll('.nav-link'),
    ...document.querySelectorAll('.hero-actions [data-tab]')
  ];
  allTriggers.forEach(b => b.addEventListener('click', () => window.activateTab(b.dataset.tab)));

  // Logo → volver al hero (inicio)
  document.getElementById('goHome')?.addEventListener('click', (e)=>{
    e.preventDefault();
    hero?.classList.remove('hidden');
    document.querySelectorAll('.panel').forEach(p => p.classList.add('hidden'));
    document.querySelectorAll('.nav-link').forEach(b => b.classList.remove('active'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Drawer ligero en móvil (opcional, se crea dinámico)
// Drawer SOLO para móvil
const ham = document.getElementById('navMore');
let drawer = null;

function createMobileDrawer() {
  if (!ham) return;
  const isMobile = window.matchMedia('(max-width: 980px)').matches;
  if (!isMobile || drawer) return;                 // solo si móvil y no existe

  drawer = document.createElement('div');
  drawer.className = 'drawer';                     // si tienes estilos de drawer, se aplican
  drawer.innerHTML = `
    <div id="drawerBackdrop" class="drawer-backdrop"></div>
    <div class="drawer-panel">
      <h4 class="drawer-title">Secciones</h4>
      ${Array.from(document.querySelectorAll('.nav-link')).map(b =>
        `<button class="drawer-link" data-tab="${b.dataset.tab}">${b.textContent}</button>`).join('')}
    </div>`;
  document.body.appendChild(drawer);

  const backdrop = drawer.querySelector('#drawerBackdrop');
  const links = drawer.querySelectorAll('.drawer-link');

  function open(){ drawer.classList.add('open'); ham.setAttribute('aria-expanded','true'); }
  function close(){ drawer.classList.remove('open'); ham.setAttribute('aria-expanded','false'); }

  ham.addEventListener('click', ()=> drawer.classList.contains('open') ? close() : open());
  backdrop?.addEventListener('click', close);
  links.forEach(b => b.addEventListener('click', ()=>{ window.activateTab(b.dataset.tab); close(); }));
}

function destroyMobileDrawer() {
  if (drawer){
    drawer.remove();
    drawer = null;
    ham?.setAttribute('aria-expanded','false');
  }
}

// Inicializa según el tamaño actual
createMobileDrawer();

// Reacciona a cambios de tamaño (por si abren DevTools o rotan el tel)
const mql = window.matchMedia('(max-width: 980px)');
mql.addEventListener?.('change', (e)=>{
  if (e.matches) createMobileDrawer(); else destroyMobileDrawer();
});
});

/* ===== Countdown (12 dic 2025, 00:00 CDMX) ===== */
const TARGET_MS = new Date('2025-12-12T00:00:00-06:00').getTime();
function updateCountdown(){
  if(!cdD||!cdH||!cdM||!cdS) return;
  let diff = Math.max(0, TARGET_MS - Date.now());
  const d=Math.floor(diff/86400000); diff-=d*86400000;
  const h=Math.floor(diff/3600000);  diff-=h*3600000;
  const m=Math.floor(diff/60000);    diff-=m*60000;
  const s=Math.floor(diff/1000);
  setText(cdD,d); setText(cdH,h); setText(cdM,m); setText(cdS,s);
}
updateCountdown(); setInterval(updateCountdown,1000);

/* ===== Carga de datos (robusta) ===== */
async function loadInvite(){
  const errorBannerId = 'inviteError';
  document.getElementById(errorBannerId)?.remove();

  if (!CODE_REGEX.test(code)) {
    showInviteError('Código inválido. Abre el enlace desde tu invitación.');
    console.warn('Código inválido:', code);
    return;
  }

  try {
    const ref  = doc(db, 'invitados', code);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      showInviteError('No encontramos tu invitación.');
      console.warn('Documento no existe:', code);
      return;
    }

    const d = snap.data();
    const name = pickName(d);

    assignedTotal = pickTicketsTotal(d);
    ticketsUsed   = toNum(d?.ticketsUsed);
    rsvpValue     = toNum(d?.rsvpCount);

    setText(headline, name);
    renderAll();

    // Dejamos el hero visible (no navegamos a ninguna pestaña)
    window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch (e) {
    console.error('Error en loadInvite():', e);
    let msg = 'Error al cargar la invitación.';
    if (e?.code === 'permission-denied') {
      msg = 'No hay permisos para leer los datos. Revisa las reglas de Firestore.';
    }
    showInviteError(msg);
  }

  function showInviteError(text){
    const host = document.querySelector('.hero') || document.body;
    const bar = document.createElement('div');
    bar.id = errorBannerId;
    bar.style.cssText = `
      margin: 12px 16px 0; padding: 10px 12px;
      border: 1px solid rgba(255,255,255,.25);
      background: rgba(255,255,255,.06); color:#fff; border-radius:10px;
      max-width: 1200px;
    `;
    bar.textContent = text;
    host.parentNode.insertBefore(bar, host.nextSibling);
  }
}
loadInvite();
