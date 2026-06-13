// ==============================================
// sprites.js — Sistema centralizado de sprites
// ==============================================

const SPRITE_BASE = 'sprites';

// Mapeamento de sprites por personagem
// Cada personagem define seus próprios caminhos
const SPRITE_MAP = {
  goku: {
    idle:        'sprites/goku/idle.gif',
    run:         'sprites/goku/run.gif',
    attack:      'sprites/goku/attack.gif',
    energy:      'sprites/goku/energy.gif',
    kamehameha:  'sprites/goku/kamehameha.gif',
    transform:   'sprites/goku/transform.gif',
    hurt:        'sprites/goku/hurt.gif',
    dead:        'sprites/goku/hurt.gif',
    victory:     'sprites/goku/idle.gif',
    // Fallbacks para arquivos do projeto original
    _fallback_idle:      'Player.gif',
    _fallback_transform: 'Transformation character.gif',
    _fallback_attack:    'Rush Player Animation.gif',
  },
  vegeta: {
    idle:        'sprites/vegeta/idle.gif',
    run:         'sprites/vegeta/run.gif',
    attack:      'sprites/vegeta/attack.gif',
    energy:      'sprites/vegeta/energy.gif',
    finalflash:  'sprites/vegeta/finalflash.gif',
    transform:   'sprites/vegeta/transform.gif',
    hurt:        'sprites/vegeta/hurt.gif',
    dead:        'sprites/vegeta/hurt.gif',
    victory:     'sprites/vegeta/idle.gif',
    _fallback_idle:      'download.gif',
    _fallback_transform: 'Transformation character.gif',
  },
  bardock: {
    idle:        'sprites/bardock/idle.gif',
    run:         'sprites/bardock/run.gif',
    attack:      'sprites/bardock/attack.gif',
    energy:      'sprites/bardock/energy.gif',
    special:     'sprites/bardock/special.gif',
    transform:   'sprites/bardock/transform.gif',
    hurt:        'sprites/bardock/hurt.gif',
    dead:        'sprites/bardock/hurt.gif',
    victory:     'sprites/bardock/idle.gif',
    _fallback_idle:      'Player.gif',
    _fallback_transform: 'Transformation character.gif',
  },
  broly: {
    idle:        '/jogo/idle.gif',
    run:         '/sprites/broly/run.gif',
    attack:      '/sprites/broly/attack.gif',
    energy:      '/sprites/broly/energy.gif',
    rage:        '/sprites/broly/rage.gif',
    special:     '/sprites/broly/special.gif',
    hurt:        '/sprites/broly/hurt.gif',
    dead:        '/sprites/broly/hurt.gif',
    _fallback_idle:      'download.gif',
  }
};

// Cache de sprites pré-carregados
const SpriteCache = {};

/**
 * Carrega todos os sprites de um personagem.
 * Tenta o caminho em /sprites/<char>/. Se falhar, usa _fallback_*.
 * @param {string} characterName
 */
function loadCharacter(characterName) {
  const name = characterName.toLowerCase();
  const map = SPRITE_MAP[name];
  if (!map) {
    console.warn(`[sprites] Personagem desconhecido: ${characterName}`);
    return {};
  }

  const loaded = {};
  for (const [state, path] of Object.entries(map)) {
    if (state.startsWith('_')) continue; // pular fallbacks internos
    loaded[state] = resolveSpritePath(name, state, path);
  }

  SpriteCache[name] = loaded;
  return loaded;
}

/**
 * Retorna o caminho resolvido de um sprite.
 * Usa o caminho padrão; se houver fallback mapeado, registra ambos.
 */
function resolveSpritePath(charName, state, primaryPath) {
  const map = SPRITE_MAP[charName];
  const fallbackKey = `_fallback_${state}`;
  // Retorna objeto com primary e fallback para o sistema de troca de sprite
  return {
    primary: primaryPath,
    fallback: map[fallbackKey] || primaryPath
  };
}

/**
 * Retorna o src correto para um estado, tentando primary ou fallback.
 * @param {string} characterName
 * @param {string} state
 * @returns {string} URL do sprite
 */
function getSprite(characterName, state) {
  const name = characterName.toLowerCase();
  const sprites = SpriteCache[name];
  if (!sprites) {
    console.warn(`[sprites] ${name} não carregado. Chame loadCharacter() primeiro.`);
    return '';
  }
  const entry = sprites[state] || sprites['idle'];
  if (!entry) return '';
  // Retorna o primary — o sistema trocarSprite verifica onError
  return entry.primary;
}

/**
 * Retorna o fallback de um estado.
 */
function getFallbackSprite(characterName, state) {
  const name = characterName.toLowerCase();
  const sprites = SpriteCache[name];
  if (!sprites) return '';
  const entry = sprites[state] || sprites['idle'];
  if (!entry) return '';
  return entry.fallback;
}

/**
 * Troca o sprite do elemento img para o estado indicado.
 * Automaticamente usa fallback se a imagem primária falhar.
 * @param {HTMLImageElement} imgEl - elemento <img>
 * @param {string} characterName
 * @param {string} state
 */
function trocarSprite(imgEl, characterName, state) {
  const src = getSprite(characterName, state);
  const fallback = getFallbackSprite(characterName, state);

  imgEl.onerror = function() {
    if (this.src !== fallback) {
      this.src = fallback;
    }
  };
  imgEl.src = src;
}

// Pré-carrega todos os personagens na inicialização
function preloadAllCharacters() {
  ['goku', 'vegeta', 'bardock', 'broly'].forEach(loadCharacter);
}

preloadAllCharacters();
