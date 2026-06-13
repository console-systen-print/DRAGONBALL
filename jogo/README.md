# 📁 /sprites — Estrutura de Sprites

Coloque os GIFs de cada personagem nas pastas correspondentes.
O sistema carrega automaticamente ao chamar `loadCharacter("goku")`.

## Estrutura esperada

```
sprites/
├── goku/
│   ├── idle.gif
│   ├── run.gif
│   ├── attack.gif
│   ├── energy.gif
│   ├── kamehameha.gif
│   ├── transform.gif
│   └── hurt.gif
├── vegeta/
│   ├── idle.gif
│   ├── run.gif
│   ├── attack.gif
│   ├── energy.gif
│   ├── finalflash.gif
│   ├── transform.gif
│   └── hurt.gif
├── bardock/
│   ├── idle.gif
│   ├── run.gif
│   ├── attack.gif
│   ├── energy.gif
│   ├── special.gif
│   ├── transform.gif
│   └── hurt.gif
└── broly/
    ├── idle.gif
    ├── run.gif
    ├── attack.gif
    ├── energy.gif
    ├── rage.gif
    ├── special.gif
    └── hurt.gif
```

## Fallbacks automáticos

Se um sprite não for encontrado, o sistema usa automaticamente os GIFs
originais do projeto (Player.gif, download.gif, etc.).

Para cada personagem, os fallbacks estão definidos em `sprites.js`
nos campos `_fallback_*`.

## Adicionando um novo personagem

1. Crie a pasta `sprites/<nome>/`
2. Adicione os GIFs
3. Registre em `SPRITE_MAP` em `sprites.js`
4. Crie a função `criarPersonagem<Nome>()` em `characters.js`
5. Adicione ao `CHARACTER_ROSTER`
