// /js/video.js
import { db, doc, getDoc } from './firebase.js';
import { tunePerformance } from './perf.js';
tunePerformance();


const video   = document.getElementById('intro');
const playBtn = document.getElementById('playBtn');
const skipBtn = document.getElementById('skipBtn');
const muteBtn = document.getElementById('muteBtn');
const fade    = document.getElementById('fade');
const fx      = document.getElementById('fx'); // fallback mágico

const params = new URLSearchParams(location.search);
const code   = (params.get('c') || '').toUpperCase();

const NAME_FIELDS = ['name','Nombre','nombre'];

function normalizeName(data){
  for (const k of NAME_FIELDS) if (data?.[k]) return String(data[k]);
  return 'Invitado(a)';
}

function setFxText(txt){
  const el = document.querySelector('.fx-msg');
  if (el) el.textContent = txt;
}

function goNext(){
  fade?.classList.add('on');
  setTimeout(() => {
    const url = new URL('./invitacion.html', window.location.href);
    if (code) url.searchParams.set('c', code);
    window.location.assign(url.toString());
  }, 650);
}

// Personaliza el texto con Firestore si hay código
async function personalize(){
  if (!code) return;
  try{
    const snap = await getDoc(doc(db, 'invitados', code));
    if (snap.exists()){
      const name = normalizeName(snap.data());
      setFxText(`Encendiendo la magia, ${name}…`);
    }
  }catch(e){
    console.warn('No se pudo personalizar el intro:', e);
  }
}

// ===== Fallback sin video =====
function showFallback(durationMs = 2500){
  personalize(); // mostramos "Familia ..." si se puede
  if (fx) fx.classList.remove('hidden');
  playBtn?.classList.remove('show');
  muteBtn?.classList.add('hidden');

  // avance automático y timer de seguridad extra
  const t1 = setTimeout(goNext, durationMs);
  const t2 = setTimeout(goNext, durationMs + 4000); // garantía pase lo que pase
  // (si goNext corre dos veces no pasa nada)
}

// Preparación de video
video.addEventListener('loadeddata', () => video.classList.add('ready'));
video.addEventListener('error', () => showFallback()); // si falla, usa el efecto y sigue
video.addEventListener('ended', goNext);

// Controles
function showPlay(){ playBtn?.classList.add('show'); }
function hidePlay(){ playBtn?.classList.remove('show'); }

async function tryPlay(){
  try{
    await video.play();
    hidePlay();
  }catch{
    showPlay(); // navegador bloqueó autoplay → pedimos clic
  }
}

playBtn.addEventListener('click', async () => {
  hidePlay();
  await video.play().catch(()=>showPlay());
});

muteBtn.addEventListener('click', () => {
  video.muted = !video.muted;
  muteBtn.textContent = video.muted ? '🔇' : '🔊';
});

skipBtn.addEventListener('click', goNext);

// Intento de autoplay al entrar
tryPlay();

// Si NO tienes aún ./assets/intro.mp4, el evento "error" salta a showFallback().
// Por si algún navegador tarda en emitir "error", arrancamos el fallback tras 300 ms:
setTimeout(() => {
  if (video.readyState < 2) showFallback();
}, 300);
