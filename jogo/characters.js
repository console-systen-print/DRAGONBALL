// ==============================================
// characters.js — Definições de personagens
// ==============================================

// ============================
// MÁQUINA DE ESTADOS
// ============================
const STATES = {
  IDLE:      'idle',
  RUN:       'run',
  ATTACK:    'attack',
  SPECIAL:   'special',
  TRANSFORM: 'transform',
  HURT:      'hurt',
  DEAD:      'dead',
  VICTORY:   'victory'
};

// Estados que bloqueiam outras ações
const BLOCKING_STATES = [STATES.TRANSFORM, STATES.DEAD, STATES.VICTORY, STATES.SPECIAL];

// ============================
// HITBOX CONFIG
// ============================
function createHitbox(x, y, w, h) {
  return { x, y, w, h };
}

// Verifica colisão entre dois hitboxes absolutos (world space)
function checkHitboxCollision(hbA, hbB) {
  return (
    hbA.x < hbB.x + hbB.w &&
    hbA.x + hbA.w > hbB.x &&
    hbA.y < hbB.y + hbB.h &&
    hbA.y + hbA.h > hbB.y
  );
}

// ============================
// FÁBRICA BASE DE PERSONAGEM
// ============================
function criarPersonagemBase(cfg) {
  return {
    name:       cfg.name,
    spriteKey:  cfg.spriteKey,       // chave em SPRITE_MAP
    maxHp:      cfg.maxHp    || 100,
    maxKi:      cfg.maxKi    || 100,
    speed:      cfg.speed    || 5,
    skills:     cfg.skills   || {},  // mapa de { tecla: SkillDef }
    auraColor:  cfg.auraColor || 'gold',
    projectileColor: cfg.projectileColor || '#3399ff',
    projectileGlow:  cfg.projectileGlow  || '#0066ff',
    transformedSprite: cfg.transformedSprite || null,

    // Runtime state (instância de batalha)
    hp:       cfg.maxHp || 100,
    ki:       cfg.maxKi || 100,
    pos:      { x: 0, y: 50 },
    state:    STATES.IDLE,
    facingRight: true,
    isTransformed: false,
    cooldowns: {},
    hitbox:   createHitbox(10, 10, 60, 110),

    // Verifica se pode executar uma ação
    canAct(newState) {
      if (BLOCKING_STATES.includes(this.state)) return false;
      if (newState === STATES.ATTACK && this.state === STATES.SPECIAL) return false;
      return true;
    },

    setState(newState) {
      this.state = newState;
    },

    getWorldHitbox() {
      return {
        x: this.pos.x + this.hitbox.x,
        y: this.pos.y + this.hitbox.y,
        w: this.hitbox.w,
        h: this.hitbox.h
      };
    }
  };
}

// ============================
// GOKU
// ============================
function criarPersonagemGoku() {
  return criarPersonagemBase({
    name:       'GOKU',
    spriteKey:  'goku',
    maxHp:      100,
    maxKi:      100,
    speed:      5,
    auraColor:  'gold',
    projectileColor: '#52b7ff',
    projectileGlow:  '#0077ff',
    transformedSprite: 'sprites/goku/transform.gif',
    skills: {
      // Rajada de Ki — tecla F
      'f': {
        id:       'ki_blast',
        name:     'Rajada de Ki',
        key:      'F',
        kiCost:   5,
        cooldown: 800,
        type:     'projectile',
        damage:   12,
      },
      // Soco — botão esquerdo do mouse
      'mouse0': {
        id:       'punch',
        name:     'Soco',
        key:      'M1',
        kiCost:   0,
        cooldown: 400,
        type:     'melee',
        damage:   10,
        range:    80,
      },
      // Kamehameha — tecla U
      'u': {
        id:       'kamehameha',
        name:     'Kamehameha',
        key:      'U',
        kiCost:   30,
        cooldown: 8000,
        type:     'special',
        damage:   50,
        overlayId: 'overlay-special',
        overlaySrc: 'poi.gif',
        state:    STATES.SPECIAL,
      },
      // Kaioken — tecla I  (exclusivo Goku)
      'i': {
        id:       'kaioken',
        name:     'Kaioken',
        key:      'I',
        kiCost:   20,
        cooldown: 15000,
        type:     'transform_boost',
        boostSpeed: 2,
        boostDamage: 1.5,
        auraColor: 'crimson',
        duration: 10000,
      },
      // Transformação SSJ — tecla O
      'o': {
        id:       'transform_ssj',
        name:     'Super Saiyajin',
        key:      'O',
        kiCost:   40,
        cooldown: 30000,
        type:     'transform',
        overlayId: 'overlay-transform',
        overlaySrc: 'oiu.gif',
        state:    STATES.TRANSFORM,
      },
    }
  });
}

// ============================
// VEGETA
// ============================
function criarPersonagemVegeta() {
  return criarPersonagemBase({
    name:       'VEGETA',
    spriteKey:  'vegeta',
    maxHp:      100,
    maxKi:      100,
    speed:      5,
    auraColor:  '#ffee00',
    projectileColor: '#ffee00',
    projectileGlow:  '#ffaa00',
    transformedSprite: 'sprites/vegeta/transform.gif',
    skills: {
      // Rajada de Ki — tecla F
      'f': {
        id:       'ki_blast',
        name:     'Rajada de Ki',
        key:      'F',
        kiCost:   5,
        cooldown: 800,
        type:     'projectile',
        damage:   10,
      },
      // Soco — mouse0
      'mouse0': {
        id:       'punch',
        name:     'Soco',
        key:      'M1',
        kiCost:   0,
        cooldown: 400,
        type:     'melee',
        damage:   10,
        range:    80,
      },
      // Big Bang Attack — tecla U
      'u': {
        id:       'big_bang',
        name:     'Big Bang',
        key:      'U',
        kiCost:   25,
        cooldown: 6000,
        type:     'projectile_special',
        damage:   40,
        size:     50,
      },
      // Final Flash — tecla P (exclusivo Vegeta — SEM Kamehameha)
      'p': {
        id:       'final_flash',
        name:     'Final Flash',
        key:      'P',
        kiCost:   40,
        cooldown: 10000,
        type:     'special',
        damage:   60,
        overlayId: 'overlay-special',
        overlaySrc: 'poi.gif',   // substitua por final_flash.gif quando disponível
        state:    STATES.SPECIAL,
      },
      // Super Saiyajin — tecla O (SEM Kaioken)
      'o': {
        id:       'transform_ssj',
        name:     'Super Saiyajin',
        key:      'O',
        kiCost:   40,
        cooldown: 30000,
        type:     'transform',
        overlayId: 'overlay-transform',
        overlaySrc: 'oiu.gif',
        state:    STATES.TRANSFORM,
      },
    }
  });
}

// ============================
// BARDOCK
// ============================
function criarPersonagemBardock() {
  return criarPersonagemBase({
    name:       'BARDOCK',
    spriteKey:  'bardock',
    maxHp:      90,
    maxKi:      100,
    speed:      6,
    auraColor:  '#ff6600',
    projectileColor: '#ff7700',
    projectileGlow:  '#ff3300',
    transformedSprite: 'sprites/bardock/transform.gif',
    skills: {
      // Rajada de Ki
      'f': {
        id:       'ki_blast',
        name:     'Rajada de Ki',
        key:      'F',
        kiCost:   5,
        cooldown: 700,
        type:     'projectile',
        damage:   11,
      },
      // Soco
      'mouse0': {
        id:       'punch',
        name:     'Soco',
        key:      'M1',
        kiCost:   0,
        cooldown: 350,
        type:     'melee',
        damage:   12,
        range:    80,
      },
      // Rebellion Spear — tecla U (exclusivo Bardock)
      'u': {
        id:       'rebellion_spear',
        name:     'Rebellion Spear',
        key:      'U',
        kiCost:   25,
        cooldown: 7000,
        type:     'special',
        damage:   45,
        overlayId: 'overlay-special',
        overlaySrc: 'Rush.gif',   // substitua por rebellion_spear.gif quando disponível
        state:    STATES.SPECIAL,
      },
      // Transformação
      'o': {
        id:       'transform_ssj',
        name:     'Transformação',
        key:      'O',
        kiCost:   35,
        cooldown: 30000,
        type:     'transform',
        overlayId: 'overlay-transform',
        overlaySrc: 'oiu.gif',
        state:    STATES.TRANSFORM,
      },
    }
  });
}

// Fábrica por nome
function criarPersonagem(nome) {
  switch (nome.toLowerCase()) {
    case 'goku':    return criarPersonagemGoku();
    case 'vegeta':  return criarPersonagemVegeta();
    case 'bardock': return criarPersonagemBardock();
    default: console.error('Personagem desconhecido:', nome); return null;
  }
}

// Roster disponível para seleção
const CHARACTER_ROSTER = [
  { id: 'goku',    label: 'GOKU',    desc: 'Kamehameha · Kaioken · SSJ',   portrait: 'Player.gif'   },
  { id: 'vegeta',  label: 'VEGETA',  desc: 'Final Flash · Big Bang · SSJ', portrait: 'download.gif' },
  { id: 'bardock', label: 'BARDOCK', desc: 'Rebellion Spear · Rajada',     portrait: 'Player.gif'   },
];
