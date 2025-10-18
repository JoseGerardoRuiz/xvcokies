const cdEls = {
  d: document.getElementById('cd-days'),
  h: document.getElementById('cd-hours'),
  m: document.getElementById('cd-mins'),
  s: document.getElementById('cd-secs')
};

const target = new Date('2025-12-12T17:00:00-06:00');

function tick() {
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) {
    cdEls.d.textContent = '0';
    cdEls.h.textContent = '0';
    cdEls.m.textContent = '0';
    cdEls.s.textContent = '0';
    const container = document.getElementById('countdown');
    if (container) container.setAttribute('data-status', 'started');
    return;
  }
  const sec = Math.floor(diff / 1000);
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  cdEls.d.textContent = String(days);
  cdEls.h.textContent = String(hours);
  cdEls.m.textContent = String(mins);
  cdEls.s.textContent = String(secs);
}

setInterval(tick, 1000);
window.addEventListener('DOMContentLoaded', tick);
