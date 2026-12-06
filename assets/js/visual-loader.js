// Load the portrait worker only when a visitor chooses to run the experiment.
(() => {
  const button = document.getElementById('motion-toggle');
  if (!button || !window.Worker) return;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let started = false;
  let playing = false;

  function update() {
    button.hidden = preference.matches || document.body.classList.contains('portrait-complete') || document.body.classList.contains('portrait-failed');
    button.textContent = playing ? 'Pause drawing' : started ? 'Resume drawing' : 'Draw portrait';
    button.setAttribute('aria-pressed', String(playing));
    document.body.classList.toggle('motion-paused', !playing);
    window.dispatchEvent(new CustomEvent('site:motionchange', { detail: { paused: !playing || document.hidden } }));
  }

  window.__siteMotion = { get paused() { return !playing; } };
  button.addEventListener('click', () => {
    playing = !playing;
    if (!started) {
      started = true;
      const script = document.createElement('script');
      script.src = 'assets/js/portrait-geometrize.js';
      script.onerror = () => {
        document.body.classList.add('portrait-failed');
        button.hidden = true;
        document.getElementById('portrait-caption').textContent = 'Drawing unavailable';
      };
      document.head.appendChild(script);
    }
    update();
  });
  preference.addEventListener('change', () => {
    if (preference.matches) playing = false;
    update();
  });
  update();
})();
