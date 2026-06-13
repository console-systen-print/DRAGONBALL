// ==============================================
// timer.js — Cronômetro de batalha e recordes
// ==============================================

const BattleTimer = (() => {
  const RECORD_KEY = 'dragonball_best_time';

  let startTime   = 0;
  let elapsed     = 0;
  let running     = false;
  let rafId       = null;
  let displayEl   = null;

  function init() {
    displayEl = document.getElementById('timer-display');
  }

  function start() {
    startTime = Date.now();
    elapsed   = 0;
    running   = true;
    _tick();
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    elapsed = (Date.now() - startTime) / 1000;
    _render(elapsed);
    return elapsed;
  }

  function reset() {
    running = false;
    elapsed = 0;
    if (rafId) cancelAnimationFrame(rafId);
    if (displayEl) displayEl.textContent = '0.000';
  }

  function _tick() {
    if (!running) return;
    elapsed = (Date.now() - startTime) / 1000;
    _render(elapsed);
    rafId = requestAnimationFrame(_tick);
  }

  function _render(t) {
    if (displayEl) displayEl.textContent = t.toFixed(3);
  }

  // ============================
  // RECORDES (localStorage)
  // ============================
  function getBestTime() {
    const stored = localStorage.getItem(RECORD_KEY);
    return stored ? parseFloat(stored) : null;
  }

  function saveBestTime(t) {
    localStorage.setItem(RECORD_KEY, t.toFixed(3));
  }

  /**
   * Verifica se t é novo recorde.
   * Salva automaticamente se for.
   * @returns {boolean}
   */
  function checkAndSave(t) {
    const best = getBestTime();
    if (best === null || t < best) {
      saveBestTime(t);
      return true; // novo recorde
    }
    return false;
  }

  // ============================
  // RANK
  // ============================
  function calcRank(t) {
    if (t < 20)  return { rank: 'S', color: '#ffd700' };
    if (t < 40)  return { rank: 'A', color: '#00cc66' };
    if (t < 70)  return { rank: 'B', color: '#3399ff' };
    return            { rank: 'C', color: '#aaaaaa' };
  }

  return { init, start, stop, reset, getBestTime, checkAndSave, calcRank };
})();
