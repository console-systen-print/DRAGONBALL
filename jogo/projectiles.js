// ==============================================
// projectiles.js — Sistema genérico de projéteis
// ==============================================

const ProjectileSystem = (() => {
  const projectiles = [];
  let gs = null;  // referência ao GameState

  function init(gameState) {
    gs = gameState;
  }

  /**
   * Cria um projétil.
   * @param {object} cfg
   *   owner:  'player' | 'enemy'
   *   x, y:   posição inicial (px, mundo)
   *   dx:     velocidade horizontal (+/- px por frame)
   *   color, glow: cores CSS
   *   size:   diâmetro (px)
   *   damage: dano ao acertar
   *   onHit:  callback opcional
   */
  function criarProjetil(cfg) {
    const el = document.createElement('div');
    el.className = 'projectile';
    el.style.cssText = `
      width: ${cfg.size || 28}px;
      height: ${cfg.size || 28}px;
      left: ${cfg.x}px;
      top:  ${cfg.y}px;
      background: radial-gradient(circle at 35% 35%, #fff 0%, ${cfg.color} 50%, transparent 100%);
      box-shadow: 0 0 10px ${cfg.glow}, 0 0 20px ${cfg.color};
      position: absolute;
      border-radius: 50%;
      z-index: 30;
      pointer-events: none;
    `;
    document.querySelector('.game-container').appendChild(el);

    const proj = {
      el,
      x: cfg.x,
      y: cfg.y,
      dx: cfg.dx || 10,
      owner: cfg.owner,
      damage: cfg.damage || 10,
      size: cfg.size || 28,
      active: true,
      onHit: cfg.onHit || null,
    };

    projectiles.push(proj);
    return proj;
  }

  /**
   * Atualiza todos os projéteis ativos.
   * Verifica colisão com hitbox do alvo e limites da tela.
   */
  function update() {
    if (!gs) return;

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      if (!p.active) { projectiles.splice(i, 1); continue; }

      // Mover
      p.x += p.dx;
      p.el.style.left = p.x + 'px';

      // Fora da tela
      if (p.x < -100 || p.x > window.innerWidth + 100) {
        _destroy(p, i);
        continue;
      }

      // Verificar colisão
      const projHB = { x: p.x, y: p.y, w: p.size, h: p.size };

      if (p.owner === 'player') {
        const enemyHB = gs.getEnemyHitbox();
        if (checkHitboxCollision(projHB, enemyHB)) {
          gs.dealDamage('enemy', p.damage);
          _destroyWithEffect(p, i);
          continue;
        }
      } else {
        const playerHB = gs.getPlayerHitbox();
        if (checkHitboxCollision(projHB, playerHB)) {
          gs.dealDamage('player', p.damage);
          _destroyWithEffect(p, i);
          continue;
        }
      }
    }
  }

  function _destroy(p, idx) {
    if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
    p.active = false;
  }

  function _destroyWithEffect(p, idx) {
    // Flash de impacto
    p.el.style.transform = 'scale(2.5)';
    p.el.style.opacity = '0';
    p.el.style.transition = 'transform 0.15s, opacity 0.15s';
    setTimeout(() => {
      if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
    }, 150);
    p.active = false;
  }

  function clearAll() {
    projectiles.forEach(p => {
      if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
    });
    projectiles.length = 0;
  }

  return { init, criarProjetil, update, clearAll };
})();
