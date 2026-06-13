// ==============================================
// broly.js — Broly: definição e IA
// ==============================================

// ============================
// DEFINIÇÃO DO PERSONAGEM
// ============================
function criarPersonagemBroly() {
  const broly = criarPersonagemBase({
    name:       'BROLY',
    spriteKey:  'broly',
    maxHp:      160,
    maxKi:      100,
    speed:      3.5,
    auraColor:  '#00ff88',
    projectileColor: '#00cc44',
    projectileGlow:  '#009922',
    skills: {
      gigantic_blast: {
        id: 'gigantic_blast', name: 'Gigantic Blast',
        kiCost: 35, cooldown: 9000,
        type: 'special', damage: 55,
      },
      eraser_cannon: {
        id: 'eraser_cannon', name: 'Eraser Cannon',
        kiCost: 20, cooldown: 5000,
        type: 'projectile_special', damage: 30, size: 40,
      },
      heavy_punch: {
        id: 'heavy_punch', name: 'Soco Pesado',
        kiCost: 0, cooldown: 600,
        type: 'melee', damage: 18, range: 100,
      },
      charge: {
        id: 'charge', name: 'Investida',
        kiCost: 10, cooldown: 4000,
        type: 'rush', damage: 22, range: 180,
      },
      rage_transform: {
        id: 'rage_transform', name: 'Transformação Rage',
        kiCost: 50, cooldown: 60000,
        type: 'transform_boost',
        boostDamage: 1.8, boostSpeed: 1.5,
        duration: 20000,
      },
    }
  });

  // Estado da IA
  broly._ai = {
    phase: 'approach',   // approach | attack | retreat | special | rage
    timer: 0,
    hasRaged: false,
    rageCooldown: 0,
    actionCooldown: 0,
    decisionTimer: 0,
  };

  return broly;
}

// ============================
// IA DO BROLY
// ============================
const BrolyAI = {
  /**
   * Executa um frame de IA para o Broly.
   * @param {object} broly  — estado do inimigo
   * @param {object} player — estado do jogador
   * @param {object} gs     — GameState global
   * @param {number} dt     — delta time ms
   */
  update(broly, player, gs, dt) {
    if (broly.state === STATES.DEAD || broly.state === STATES.SPECIAL) return;

    const ai = broly._ai;
    ai.decisionTimer -= dt;
    ai.actionCooldown -= dt;

    const dist = broly.pos.x - player.pos.x;
    const absDist = Math.abs(dist);

    // ---- Fase de Rage se HP < 40% ----
    if (!ai.hasRaged && broly.hp < broly.maxHp * 0.4) {
      ai.hasRaged = true;
      ai.phase = 'rage';
      this._triggerRage(broly, gs);
    }

    // ---- Tomada de decisão ----
    if (ai.decisionTimer <= 0) {
      ai.decisionTimer = 600 + Math.random() * 400;
      this._decide(broly, player, absDist, ai);
    }

    // ---- Executar fase ----
    const speed = broly.speed * (broly.isTransformed ? 1.5 : 1);

    switch (ai.phase) {
      case 'approach':
        this._moveToward(broly, player, speed, gs);
        this._setSpriteState(broly, gs, STATES.RUN);
        break;

      case 'retreat':
        this._moveAway(broly, player, speed, gs);
        this._setSpriteState(broly, gs, STATES.RUN);
        break;

      case 'attack':
        if (absDist < 120 && ai.actionCooldown <= 0) {
          this._meleeAttack(broly, player, gs);
          ai.actionCooldown = 900;
        } else if (absDist >= 120) {
          ai.phase = 'approach';
        }
        break;

      case 'projectile':
        if (ai.actionCooldown <= 0 && broly.ki >= 20) {
          this._shootProjectile(broly, player, gs);
          ai.actionCooldown = 1800;
          ai.phase = 'approach';
        }
        break;

      case 'special':
        if (ai.actionCooldown <= 0 && broly.ki >= 35) {
          this._useSpecial(broly, player, gs);
          ai.actionCooldown = 9000;
          ai.phase = 'approach';
        }
        break;

      case 'dodge':
        this._dodge(broly, gs);
        ai.phase = 'approach';
        break;

      case 'rage':
        // Animação de rage, depois volta a atacar
        if (ai.actionCooldown <= 0) {
          ai.phase = 'attack';
        }
        break;
    }

    // ---- Regenerar KI ----
    broly.ki = Math.min(broly.maxKi, broly.ki + 0.04 * (dt / 16));
    gs.updateKiBar('enemy', broly.ki, broly.maxKi);
  },

  _decide(broly, player, absDist, ai) {
    const hpPct = broly.hp / broly.maxHp;
    const rand = Math.random();

    if (absDist < 80) {
      // Muito perto: atacar ou recuar
      ai.phase = rand < 0.65 ? 'attack' : 'retreat';
    } else if (absDist < 200) {
      // Alcance médio: variar
      if (rand < 0.35)      ai.phase = 'attack';
      else if (rand < 0.55) ai.phase = 'projectile';
      else if (rand < 0.70) ai.phase = 'special';
      else if (rand < 0.80) ai.phase = 'dodge';
      else                   ai.phase = 'approach';
    } else {
      // Longe: aproximar ou lançar projétil
      ai.phase = rand < 0.6 ? 'approach' : 'projectile';
    }

    // HP baixo: mais agressivo
    if (hpPct < 0.3 && rand < 0.5) {
      ai.phase = 'special';
    }
  },

  _moveToward(broly, player, speed, gs) {
    const dir = player.pos.x < broly.pos.x ? -1 : 1;
    broly.pos.x += dir * speed;
    broly.pos.x = Math.max(window.innerWidth / 2, Math.min(window.innerWidth - 100, broly.pos.x));
    gs.applyPosition('enemy', broly);
  },

  _moveAway(broly, player, speed, gs) {
    const dir = player.pos.x < broly.pos.x ? 1 : -1;
    broly.pos.x += dir * speed;
    broly.pos.x = Math.max(window.innerWidth / 2, Math.min(window.innerWidth - 100, broly.pos.x));
    gs.applyPosition('enemy', broly);
  },

  _meleeAttack(broly, player, gs) {
    this._setSpriteState(broly, gs, STATES.ATTACK);
    const dmg = Math.floor(broly.skills.heavy_punch.damage * (broly.isTransformed ? 1.8 : 1));
    gs.dealDamage('player', dmg);
    setTimeout(() => this._setSpriteState(broly, gs, STATES.IDLE), 500);
  },

  _shootProjectile(broly, player, gs) {
    broly.ki = Math.max(0, broly.ki - 10);
    this._setSpriteState(broly, gs, STATES.ATTACK);
    gs.spawnProjectile({
      owner:  'enemy',
      x:      broly.pos.x - 60,
      y:      window.innerHeight - 50 - 75,
      dx:     -12,
      color:  '#00cc44',
      glow:   '#009922',
      size:   28,
      damage: 14,
    });
    setTimeout(() => this._setSpriteState(broly, gs, STATES.IDLE), 400);
  },

  _useSpecial(broly, player, gs) {
    broly.ki = Math.max(0, broly.ki - 35);
    broly.state = STATES.SPECIAL;
    this._setSpriteState(broly, gs, STATES.ATTACK);
    // Gigantic Blast — projétil grande
    gs.spawnProjectile({
      owner:  'enemy',
      x:      broly.pos.x - 60,
      y:      window.innerHeight - 50 - 90,
      dx:     -10,
      color:  '#00ff44',
      glow:   '#00cc22',
      size:   60,
      damage: 50,
    });
    setTimeout(() => {
      broly.state = STATES.IDLE;
      this._setSpriteState(broly, gs, STATES.IDLE);
    }, 1200);
  },

  _dodge(broly, gs) {
    const dodgeDir = Math.random() > 0.5 ? 1 : -1;
    broly.pos.x += dodgeDir * 80;
    broly.pos.x = Math.max(window.innerWidth / 2, Math.min(window.innerWidth - 100, broly.pos.x));
    gs.applyPosition('enemy', broly);
  },

  _triggerRage(broly, gs) {
    broly.isTransformed = true;
    broly.speed *= 1.5;
    broly._ai.actionCooldown = 1500;

    // Efeito visual de rage
    const enemyEl = document.getElementById('enemy');
    enemyEl.style.filter = 'drop-shadow(0 0 20px #00ff44) brightness(1.4)';
    trocarSprite(document.getElementById('enemy-sprite'), 'broly', 'rage');

    gs.updateKiBar('enemy', broly.ki, broly.maxKi);
  },

  _setSpriteState(broly, gs, state) {
    if (broly.state !== STATES.DEAD && broly.state !== STATES.SPECIAL) {
      trocarSprite(document.getElementById('enemy-sprite'), 'broly', state);
    }
  }
};
