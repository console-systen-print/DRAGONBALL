// ==============================================
// skills.js — Sistema de execução de habilidades
// ==============================================

const SkillSystem = (() => {
  let gs = null;

  function init(gameState) {
    gs = gameState;
  }

  // ============================
  // COOLDOWN TRACKER
  // ============================
  const cooldownTimers = {};  // { skillId: timestampEnd }

  function isOnCooldown(skillId) {
    return cooldownTimers[skillId] && Date.now() < cooldownTimers[skillId];
  }

  function startCooldown(skillId, ms) {
    cooldownTimers[skillId] = Date.now() + ms;
    _updateCooldownUI(skillId, ms);
  }

  function getRemainingCooldown(skillId) {
    if (!cooldownTimers[skillId]) return 0;
    return Math.max(0, cooldownTimers[skillId] - Date.now());
  }

  function _updateCooldownUI(skillId, totalMs) {
    const icon = document.querySelector(`.skill-icon[data-skill="${skillId}"]`);
    if (!icon) return;
    const overlay = icon.querySelector('.cooldown-overlay');
    if (!overlay) return;

    overlay.style.height = '100%';
    const start = Date.now();
    const end = start + totalMs;

    const tick = () => {
      const rem = end - Date.now();
      if (rem <= 0) { overlay.style.height = '0'; return; }
      overlay.style.height = ((rem / totalMs) * 100) + '%';
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ============================
  // EXECUÇÃO DE HABILIDADE
  // ============================
  function execute(skillDef, character, charId) {
    if (!skillDef || !character) return false;
    if (!character.canAct()) return false;
    if (isOnCooldown(skillDef.id)) return false;

    // Verificar KI
    if (character.ki < skillDef.kiCost) {
      showKiWarning();
      return false;
    }

    // Gastar KI
    character.ki = Math.max(0, character.ki - skillDef.kiCost);
    gs.updateKiBar('player', character.ki, character.maxKi);

    // Iniciar cooldown
    startCooldown(skillDef.id, skillDef.cooldown);

    // Executar por tipo
    switch (skillDef.type) {
      case 'projectile':         _executeProjectile(skillDef, character); break;
      case 'projectile_special': _executeLargeProjectile(skillDef, character); break;
      case 'melee':              _executeMelee(skillDef, character); break;
      case 'special':            _executeSpecial(skillDef, character); break;
      case 'transform':          _executeTransform(skillDef, character); break;
      case 'transform_boost':    _executeBoost(skillDef, character); break;
    }

    return true;
  }

  // --- Rajada de Ki ---
  function _executeProjectile(skill, char) {
    trocarSprite(document.getElementById('player-sprite'), char.spriteKey, 'energy');
    setTimeout(() => trocarSprite(document.getElementById('player-sprite'), char.spriteKey, 'idle'), 500);

    ProjectileSystem.criarProjetil({
      owner:  'player',
      x:      char.pos.x + 80,
      y:      window.innerHeight - 50 - 90,
      dx:     14,
      color:  char.projectileColor,
      glow:   char.projectileGlow,
      size:   28,
      damage: skill.damage * (char.isTransformed ? 1.5 : 1),
    });
  }

  // --- Projétil especial (Big Bang etc.) ---
  function _executeLargeProjectile(skill, char) {
    trocarSprite(document.getElementById('player-sprite'), char.spriteKey, 'energy');
    setTimeout(() => trocarSprite(document.getElementById('player-sprite'), char.spriteKey, 'idle'), 600);

    ProjectileSystem.criarProjetil({
      owner:  'player',
      x:      char.pos.x + 80,
      y:      window.innerHeight - 50 - 100,
      dx:     11,
      color:  char.projectileColor,
      glow:   char.projectileGlow,
      size:   skill.size || 50,
      damage: skill.damage * (char.isTransformed ? 1.5 : 1),
    });
  }

  // --- Soco ---
  function _executeMelee(skill, char) {
    char.setState(STATES.ATTACK);
    trocarSprite(document.getElementById('player-sprite'), char.spriteKey, 'attack');

    const playerEl = document.getElementById('player');
    playerEl.style.transition = 'transform 0.15s';
    playerEl.style.transform = 'translateX(30px)';

    const enemyHB = gs.getEnemyHitbox();
    const atkHB = {
      x: char.pos.x + 80,
      y: char.pos.y + 20,
      w: skill.range || 80,
      h: 90,
    };

    if (checkHitboxCollision(atkHB, enemyHB)) {
      const dmg = Math.floor(skill.damage * (char.isTransformed ? 1.6 : 1));
      gs.dealDamage('enemy', dmg);
    }

    setTimeout(() => {
      playerEl.style.transform = '';
      char.setState(STATES.IDLE);
      trocarSprite(document.getElementById('player-sprite'), char.spriteKey, 'idle');
    }, 350);
  }

  // --- Especial (Kamehameha / Final Flash / Rebellion Spear) ---
  function _executeSpecial(skill, char) {
    char.setState(STATES.SPECIAL);
    trocarSprite(document.getElementById('player-sprite'), char.spriteKey, 'attack');

    const overlayEl = document.getElementById(skill.overlayId);
    const overlayImg = overlayEl?.querySelector('img') || document.getElementById('overlay-special-img');

    if (overlayEl) {
      overlayImg.src = skill.overlaySrc || '';
      overlayEl.style.display = 'flex';
    }

    const duration = skill.id === 'final_flash' ? 2200 : 2000;

    setTimeout(() => {
      if (overlayEl) overlayEl.style.display = 'none';

      // Dano ao acertar (hitbox ampla)
      const enemyHB = gs.getEnemyHitbox();
      const wideHB = { x: char.pos.x + 80, y: 0, w: window.innerWidth, h: window.innerHeight };
      if (checkHitboxCollision(wideHB, enemyHB)) {
        const dmg = Math.floor(skill.damage * (char.isTransformed ? 1.7 : 1));
        gs.dealDamage('enemy', dmg);
      }

      char.setState(STATES.IDLE);
      trocarSprite(document.getElementById('player-sprite'), char.spriteKey, 'idle');
    }, duration);
  }

  // --- Transformação ---
  function _executeTransform(skill, char) {
    char.setState(STATES.TRANSFORM);

    const overlayEl = document.getElementById(skill.overlayId || 'overlay-transform');
    const overlayImg = overlayEl?.querySelector('img') || document.getElementById('overlay-transform-img');

    if (overlayEl) {
      overlayImg.src = skill.overlaySrc || 'oiu.gif';
      overlayEl.style.display = 'flex';
    }

    setTimeout(() => {
      if (overlayEl) overlayEl.style.display = 'none';
      char.isTransformed = true;
      char.speed += 2;

      const playerEl = document.getElementById('player');
      playerEl.classList.add('transformed');

      const auraEl = document.getElementById('player-aura');
      if (auraEl) auraEl.style.display = 'block';

      trocarSprite(document.getElementById('player-sprite'), char.spriteKey, 'transform');
      char.setState(STATES.IDLE);
    }, 2000);
  }

  // --- Boost temporário (Kaioken) ---
  function _executeBoost(skill, char) {
    char.isTransformed = true;
    char.speed += skill.boostSpeed || 2;

    const playerEl = document.getElementById('player');
    playerEl.classList.add('kaioken');
    playerEl.style.filter = `drop-shadow(0 0 14px ${skill.auraColor || 'crimson'}) brightness(1.3)`;

    const auraEl = document.getElementById('player-aura');
    if (auraEl) auraEl.style.display = 'block';

    setTimeout(() => {
      char.isTransformed = false;
      char.speed -= skill.boostSpeed || 2;
      playerEl.classList.remove('kaioken');
      playerEl.style.filter = '';
    }, skill.duration || 10000);
  }

  // ============================
  // KI WARNING
  // ============================
  function showKiWarning() {
    const warn = document.getElementById('ki-warning');
    if (!warn) return;
    warn.style.display = 'block';
    setTimeout(() => warn.style.display = 'none', 800);
  }

  // ============================
  // HUD de habilidades
  // ============================
  function buildSkillsHUD(character) {
    const hud = document.getElementById('skills-hud');
    if (!hud) return;
    hud.innerHTML = '';

    for (const [, skill] of Object.entries(character.skills)) {
      const icon = document.createElement('div');
      icon.className = 'skill-icon';
      icon.dataset.skill = skill.id;
      icon.innerHTML = `
        <span class="key-label">${skill.key || '?'}</span>
        <span class="skill-name">${skill.name}</span>
        <div class="cooldown-overlay" style="height:0"></div>
      `;
      hud.appendChild(icon);
    }
  }

  function clearCooldowns() {
    Object.keys(cooldownTimers).forEach(k => delete cooldownTimers[k]);
  }

  return { init, execute, buildSkillsHUD, clearCooldowns, isOnCooldown, showKiWarning };
})();
