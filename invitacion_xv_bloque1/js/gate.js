// Intro video antes de LUMOS: fade a negro + espera 2s
(function introOverlay(){
  const overlay = document.getElementById('introOverlay');
  const video   = document.getElementById('introStart');
  const playBtn = document.getElementById('introPlay');
  const skipBtn = document.getElementById('introSkip');
  const fade    = document.getElementById('introFade');
  const black   = document.getElementById('introBlack');
  if (!overlay || !video) return;

  const PLAY_ONCE = false;           // pon true si quieres mostrarlo solo una vez por sesión
  const FADE_MS = 600, BLACK_MS = 2000;
  const FLAG = 'introPlayed';
  if (PLAY_ONCE && sessionStorage.getItem(FLAG) === '1') return;

  overlay.classList.add('on');

  function reveal(){
    fade?.classList.add('on');
    setTimeout(()=>{
      overlay.classList.remove('on');
      try{ video.pause(); video.removeAttribute('src'); video.load(); }catch{}
      if (PLAY_ONCE) sessionStorage.setItem(FLAG, '1');
    }, 420);
  }
  function endWithBlack(){
    black?.classList.add('on');
    setTimeout(reveal, FADE_MS + BLACK_MS);
  }

  async function tryPlay(){
    try{ video.muted = true; await video.play(); playBtn.style.display='none'; }
    catch{ playBtn.style.display='block'; }
  }
  playBtn?.addEventListener('click', async ()=>{ try{ video.muted=true; await video.play(); playBtn.style.display='none'; }catch{} });
  skipBtn?.addEventListener('click', reveal);
  video.addEventListener('ended', endWithBlack);
  video.addEventListener('error', reveal);

  setTimeout(()=>{ if (video.paused) playBtn.style.display='block'; }, 700);
  tryPlay();
  setTimeout(()=>{ if (overlay.classList.contains('on')) reveal(); }, 15000);
})();

// LUMOS → revela formulario
const spellBtn = document.getElementById('spellBtn');
const accessBox = document.getElementById('accessBox');
spellBtn?.addEventListener('click', ()=>{
  accessBox?.classList.remove('hidden');
});

// Validación de código → abre invitación si existe
import { db, doc, getDoc } from './firebase.js';
const codeInput = document.getElementById('codeInput');
const goBtn = document.getElementById('goBtn');
const msg = document.getElementById('msg');

const CODE_RE = /^XV-NARG-[A-Z]\d{3}$/;
async function validate(){
  const raw = (codeInput.value || '').trim().toUpperCase();
  if (!CODE_RE.test(raw)){ msg.textContent='Formato inválido.'; return; }
  msg.textContent='Validando…';
  try{
    const snap = await getDoc(doc(db,'invitados',raw));
    if (!snap.exists()){ msg.textContent='Código no encontrado.'; return; }
    // OK → abre la invitación con el código
    location.href = `./invitacion.html?c=${encodeURIComponent(raw)}`;
  }catch(e){ console.warn(e); msg.textContent='Error al validar.'; }
}
goBtn?.addEventListener('click', validate);
codeInput?.addEventListener('keydown', e => { if (e.key==='Enter') validate(); });
