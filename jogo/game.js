

// ==============================================
// game.js — Loop principal, input, GameState
// ==============================================

// ============================
// GAMESTATE GLOBAL
// ============================
const GameState = {
  running:  false,
  player:   null,
  enemy:    null,
  lastTime: 0,
  keys:     {},

  // Hitboxes em world-space
  getPlayerHitbox() {
    const c = this.player;
    if (!c) return { x:0, y:0, w:0, h:0 };
    return { x: c.pos.x + 10, y: window.innerHeight - 50 - c.pos.y - 120, w: 60, h: 110 };
  },
  getEnemyHitbox() {
    const c = this.enemy;
    if (!c) return { x:0, y:0, w:0, h:0 };
    return { x: c.pos.x + 10, y: window.innerHeight - 50 - c.pos.y - 120, w: 60, h: 110 };
  },

  // Aplica posição CSS ao elemento do personagem
  applyPosition(who, char) {
    const el = document.getElementById(who === 'player' ? 'player' : 'enemy');
    if (!el) return;
    el.style.left   = char.pos.x + 'px';
    el.style.bottom = (char.pos.y + 50) + 'px';

    // Aura segue o personagem
    const aura = document.getElementById(`${who}-aura`);
    if (aura && aura.style.display !== 'none') {
      // aura é filho do .character, posição relativa — não precisa mover
    }
  },

  // Causa dano ao alvo
  dealDamage(target, amount) {
    if (target === 'enemy') {
      this.enemy.hp = Math.max(0, this.enemy.hp - amount);
      this.updateHpBar('enemy', this.enemy.hp, this.enemy.maxHp);
      _hitEffect('enemy');
      if (this.enemy.hp <= 0) handleVictory();
    } else {
      this.player.hp = Math.max(0, this.player.hp - amount);
      this.updateHpBar('player', this.player.hp, this.player.maxHp);
      _hitEffect('player');
      if (this.player.hp <= 0) handleDefeat();
    }
  },

  updateHpBar(who, hp, maxHp) {
    const bar = document.getElementById(who === 'player' ? 'player-hp-bar' : 'enemy-hp-bar');
    if (bar) bar.style.width = Math.max(0, (hp / maxHp) * 100) + '%';
    if (hp / maxHp < 0.3) bar.style.background = 'linear-gradient(90deg,#e74c3c,#c0392b)';
  },

  updateKiBar(who, ki, maxKi) {
    const bar = document.getElementById(who === 'player' ? 'player-ki-bar' : 'enemy-ki-bar');
    if (bar) bar.style.width = Math.max(0, (ki / maxKi) * 100) + '%';
  },

  spawnProjectile(cfg) {
    ProjectileSystem.criarProjetil(cfg);
  },
};

// ============================
// HIT EFFECT
// ============================
function _hitEffect(who) {
  const el = document.getElementById(who === 'player' ? 'player' : 'enemy');
  if (!el) return;
  el.classList.add('hurt');
  trocarSprite(document.getElementById(`${who}-sprite`), who === 'player' ? GameState.player.spriteKey : 'broly', 'hurt');
  setTimeout(() => {
    el.classList.remove('hurt');
    if (who === 'player' && GameState.player) {
      trocarSprite(document.getElementById('player-sprite'), GameState.player.spriteKey, GameState.player.state || 'idle');
    } else if (who === 'enemy') {
      trocarSprite(document.getElementById('enemy-sprite'), 'broly', STATES.IDLE);
    }
  }, 350);
}

// ============================
// INICIAR BATALHA
// ============================
// Lê o personagem salvo pela tela de seleção externa via localStorage.
// Chave esperada: 'selectedCharacter' com valor 'goku' | 'vegeta' | 'bardock'
function startBattle(charId) {

  // Criar personagens
  GameState.player = criarPersonagem(charId);
  GameState.enemy  = criarPersonagemBroly();

  // Posições iniciais
  GameState.player.pos = { x: 120, y: 0 };
  GameState.enemy.pos  = { x: window.innerWidth - 200, y: 0 };

  // Resetar HP/KI bars
  GameState.updateHpBar('player', GameState.player.hp, GameState.player.maxHp);
  GameState.updateHpBar('enemy',  GameState.enemy.hp,  GameState.enemy.maxHp);
  GameState.updateKiBar('player', GameState.player.ki, GameState.player.maxKi);
  GameState.updateKiBar('enemy',  GameState.enemy.ki,  GameState.enemy.maxKi);

  // Restaurar cores das barras
  document.getElementById('player-hp-bar').style.background = 'linear-gradient(90deg,#2ecc71,#27ae60)';
  document.getElementById('enemy-hp-bar').style.background  = 'linear-gradient(90deg,#2ecc71,#27ae60)';

  // Nome do player
  document.getElementById('player-name').textContent = GameState.player.name;

  // Sprites
  const playerSprite = document.getElementById('player-sprite');
  const enemySprite  = document.getElementById('enemy-sprite');
  trocarSprite(playerSprite, GameState.player.spriteKey, 'idle');
  trocarSprite(enemySprite,  'broly', 'idle');

  // Reset visual
  const playerEl = document.getElementById('player');
  playerEl.className = 'character';
  playerEl.style.filter = '';
  document.getElementById('enemy').style.filter = '';
  document.getElementById('player-aura').style.display = 'none';
  document.getElementById('enemy-aura').style.display = 'none';

  // Aplicar posições
  GameState.applyPosition('player', GameState.player);
  GameState.applyPosition('enemy',  GameState.enemy);

  // Sistemas
  ProjectileSystem.init(GameState);
  SkillSystem.init(GameState);
  SkillSystem.clearCooldowns();
  SkillSystem.buildSkillsHUD(GameState.player);
  BattleTimer.init();
  ProjectileSystem.clearAll();

  // Input
  GameState.keys = {};

  // Iniciar
  GameState.running = true;
  BattleTimer.start();
  GameState.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

// ============================
// GAME LOOP
// ============================
function gameLoop(timestamp) {
  if (!GameState.running) return;

  const dt = timestamp - GameState.lastTime;
  GameState.lastTime = timestamp;

  updatePlayer(dt);
  updateEnemy(dt);
  ProjectileSystem.update();

  requestAnimationFrame(gameLoop);
}

// ============================
// PLAYER UPDATE
// ============================
let lastSpriteState = 'idle';

function updatePlayer(dt) {
  const char = GameState.player;
  if (!char || char.state === STATES.DEAD || char.state === STATES.VICTORY) return;
  if (char.state === STATES.SPECIAL || char.state === STATES.TRANSFORM) return;

  const keys = GameState.keys;
  const spd = char.speed + (char.isTransformed ? 2 : 0);
  let moved = false;

  if (keys['ArrowLeft']) {
    char.pos.x = Math.max(0, char.pos.x - spd);
    moved = true;
  }
  if (keys['ArrowRight']) {
    char.pos.x = Math.min(window.innerWidth - 100, char.pos.x + spd);
    moved = true;
  }

  // Troca de sprite de movimento
  if (char.state !== STATES.ATTACK && char.state !== STATES.HURT) {
    const wantedState = moved ? STATES.RUN : STATES.IDLE;
    if (wantedState !== lastSpriteState) {
      lastSpriteState = wantedState;
      trocarSprite(document.getElementById('player-sprite'), char.spriteKey, wantedState);
    }
  }

  GameState.applyPosition('player', char);

  // Regenerar KI
  char.ki = Math.min(char.maxKi, char.ki + 0.007 * (dt / 16));
  GameState.updateKiBar('player', char.ki, char.maxKi);
}

// ============================
// ENEMY UPDATE
// ============================
function updateEnemy(dt) {
  const enemy = GameState.enemy;
  if (!enemy || enemy.state === STATES.DEAD) return;
  BrolyAI.update(enemy, GameState.player, GameState, dt);
}

// ============================
// INPUT
// ============================
document.addEventListener('keydown', (e) => {
  GameState.keys[e.key] = true;

  if (!GameState.running || !GameState.player) return;

  const char   = GameState.player;
  const skills = char.skills;

  // Habilidade mapeada à tecla
  const skillKey = e.key.toLowerCase();
  if (skills[skillKey]) {
    SkillSystem.execute(skills[skillKey], char, 'player');
  }
});

document.addEventListener('keyup', (e) => {
  GameState.keys[e.key] = false;
});

document.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || !GameState.running || !GameState.player) return;
  const skills = GameState.player.skills;
  if (skills['mouse0']) {
    SkillSystem.execute(skills['mouse0'], GameState.player, 'player');
  }
});

// ============================
// VITÓRIA / DERROTA
// ============================
function handleVictory() {
  GameState.running = false;
  const elapsed = BattleTimer.stop();

  GameState.enemy.state = STATES.DEAD;
  trocarSprite(document.getElementById('enemy-sprite'), 'broly', 'dead');

  const isRecord = BattleTimer.checkAndSave(elapsed);
  const best     = BattleTimer.getBestTime();
  const { rank, color } = BattleTimer.calcRank(elapsed);

  const vs = document.getElementById('victory-screen');
  document.getElementById('v-char').textContent   = GameState.player.name;
  document.getElementById('v-time').textContent   = elapsed.toFixed(3) + 's';
  document.getElementById('v-record').textContent = best ? best.toFixed(3) + 's' : elapsed.toFixed(3) + 's';
  document.getElementById('v-rank').textContent   = rank;
  document.getElementById('v-rank').style.color   = color;

  const newRecEl = document.getElementById('v-new-record');
  newRecEl.style.display = isRecord ? 'block' : 'none';

  vs.style.display = 'flex';
}

function handleDefeat() {
  GameState.running = false;
  BattleTimer.stop();
  GameState.player.state = STATES.DEAD;
  trocarSprite(document.getElementById('player-sprite'), GameState.player.spriteKey, 'dead');
  document.getElementById('gameover-screen').style.display = 'flex';
}

// ============================
// VOLTAR À SELEÇÃO EXTERNA
// ============================
function voltarSelecao() {
  GameState.running = false;
  ProjectileSystem.clearAll();
  BattleTimer.reset();
  // Redireciona para a tela de seleção já existente no projeto
  window.location.href = '../menu/tela-menu.html';
}

// ============================
// INICIALIZAÇÃO
// ============================
window.addEventListener('load', () => {
  // Lê o personagem escolhido na tela de seleção externa.
  // A tela de seleção deve salvar com: localStorage.setItem('selectedCharacter', 'goku')
  const charId = localStorage.getItem('selectedCharacter') || 'goku';
  startBattle(charId);
});