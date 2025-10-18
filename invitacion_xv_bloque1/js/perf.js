// /js/perf.js  — mide rendimiento y marca <html> con perf-low o perf-high
export async function tunePerformance() {
  const html = document.documentElement;

  // heurística rápida por hardware
  const lowHW =
    (navigator.hardwareConcurrency || 4) <= 4 ||
    (navigator.deviceMemory || 4) <= 4 ||
    (window.devicePixelRatio || 1) > 2.5 ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  // medimos FPS ~600ms
  let frames = 0; const start = performance.now();
  await new Promise(res => {
    function tick(now){ (now - start < 600) ? (frames++, requestAnimationFrame(tick)) : res(); }
    requestAnimationFrame(tick);
  });
  const fps = Math.round(frames / 0.6); // aprox

  const isLow = lowHW || fps < 40;
  html.classList.toggle('perf-low',  isLow);
  html.classList.toggle('perf-high', !isLow);
  html.dataset.fps = String(fps);
  return { fps, isLow };
}
