/* ============================================================
   ASHBOUND — data.js
   Todo o conteúdo do jogo (classes, inimigos, itens, história)
   vive neste arquivo. Para adicionar capítulos, inimigos ou itens
   novos, edite apenas este arquivo — o motor do jogo (game.js,
   combat.js, story.js) não precisa mudar.
   ============================================================ */

/* ---------- CLASSES ---------- */
const CLASSES = {
  guerreiro: {
    id: 'guerreiro',
    name: 'Guerreiro',
    emoji: '⚔️',
    desc: 'Resistente e forte. Vida alta, bom ataque físico.',
    base: { maxHp: 54, atk: 12, def: 8, spd: 5, crit: 5 },
    growth: { hp: 9, atk: 2.2, def: 2, spd: 0.4 },
    skill: {
      id: 'golpe_poderoso',
      name: 'Golpe Poderoso',
      desc: 'Um golpe brutal que causa 180% de dano.',
      emoji: '💥',
      cooldown: 3,
      multiplier: 1.8
    }
  },
  mago: {
    id: 'mago',
    name: 'Mago',
    emoji: '🔮',
    desc: 'Frágil, mas devastador à distância. Ataques mágicos ignoram parte da defesa inimiga.',
    base: { maxHp: 34, atk: 15, def: 4, spd: 6, crit: 5 },
    growth: { hp: 5.5, atk: 3, def: 1, spd: 0.4 },
    skill: {
      id: 'bola_de_fogo',
      name: 'Bola de Fogo',
      desc: 'Uma explosão arcana que causa 160% de dano e ignora metade da defesa inimiga.',
      emoji: '🔥',
      cooldown: 3,
      multiplier: 1.6,
      ignoreDefRatio: 0.5
    }
  },
  ladino: {
    id: 'ladino',
    name: 'Ladino',
    emoji: '🗡️',
    desc: 'Rápido e letal. Alta chance de crítico e esquiva.',
    base: { maxHp: 40, atk: 10, def: 5, spd: 11, crit: 20 },
    growth: { hp: 6.5, atk: 2, def: 1.4, spd: 0.9 },
    skill: {
      id: 'ataque_furtivo',
      name: 'Ataque Furtivo',
      desc: 'Um golpe certeiro que sempre acerta crítico e causa 140% de dano.',
      emoji: '🌀',
      cooldown: 3,
      multiplier: 1.4,
      guaranteedCrit: true
    }
  }
};

/* ---------- ITENS ---------- */
const ITEMS = {
  potion_small: { id: 'potion_small', type: 'potion', name: 'Poção Pequena', emoji: '🧪', heal: 30, cost: 15, desc: 'Recupera 30 de HP.' },
  potion_medium: { id: 'potion_medium', type: 'potion', name: 'Poção Média', emoji: '⚗️', heal: 60, cost: 35, desc: 'Recupera 60 de HP.' },
  potion_large: { id: 'potion_large', type: 'potion', name: 'Poção Grande', emoji: '💊', heal: 120, cost: 70, desc: 'Recupera 120 de HP.' },

  w_sword_iron: { id: 'w_sword_iron', type: 'weapon', name: 'Espada de Ferro', emoji: '🗡️', bonus: { atk: 5 }, cost: 50, desc: '+5 Ataque.' },
  w_sword_great: { id: 'w_sword_great', type: 'weapon', name: 'Espada Longa Élfica', emoji: '⚔️', bonus: { atk: 9, crit: 5 }, cost: 130, desc: '+9 Ataque, +5% Crítico.' },
  w_staff_arcane: { id: 'w_staff_arcane', type: 'weapon', name: 'Cajado Arcano', emoji: '🪄', bonus: { atk: 6 }, cost: 55, desc: '+6 Ataque.' },
  w_staff_ember: { id: 'w_staff_ember', type: 'weapon', name: 'Cajado das Chamas', emoji: '🔥', bonus: { atk: 11, crit: 5 }, cost: 140, desc: '+11 Ataque, +5% Crítico.' },
  w_dagger_shadow: { id: 'w_dagger_shadow', type: 'weapon', name: 'Adaga Sombria', emoji: '🔪', bonus: { atk: 4, crit: 10 }, cost: 55, desc: '+4 Ataque, +10% Crítico.' },
  w_dagger_venom: { id: 'w_dagger_venom', type: 'weapon', name: 'Adaga Venenosa', emoji: '🐍', bonus: { atk: 7, crit: 15 }, cost: 140, desc: '+7 Ataque, +15% Crítico.' },

  a_leather: { id: 'a_leather', type: 'armor', name: 'Armadura de Couro', emoji: '🥋', bonus: { def: 4 }, cost: 40, desc: '+4 Defesa.' },
  a_plate: { id: 'a_plate', type: 'armor', name: 'Armadura de Placas', emoji: '🛡️', bonus: { def: 10, spd: -1 }, cost: 110, desc: '+10 Defesa, -1 Velocidade.' },
  a_mage_robe: { id: 'a_mage_robe', type: 'armor', name: 'Manto Arcano', emoji: '🧙', bonus: { def: 3, spd: 2 }, cost: 65, desc: '+3 Defesa, +2 Velocidade.' },
  a_shadow_cloak: { id: 'a_shadow_cloak', type: 'armor', name: 'Manto das Sombras', emoji: '🌑', bonus: { def: 5, spd: 3 }, cost: 115, desc: '+5 Defesa, +3 Velocidade.' }
};

const SHOP_STOCK = [
  'potion_small', 'potion_medium', 'potion_large',
  'w_sword_iron', 'w_sword_great', 'w_staff_arcane', 'w_staff_ember',
  'w_dagger_shadow', 'w_dagger_venom',
  'a_leather', 'a_plate', 'a_mage_robe', 'a_shadow_cloak'
];

/* ---------- INIMIGOS ---------- */
const ENEMIES = {
  bandido: { id: 'bandido', name: 'Bandido Errante', emoji: '🗡️', maxHp: 40, atk: 9, def: 4, spd: 5, crit: 8, xp: 20, gold: 15 },
  lobo: { id: 'lobo', name: 'Lobo Sombrio', emoji: '🐺', maxHp: 36, atk: 11, def: 3, spd: 9, crit: 10, xp: 22, gold: 12 },
  kroth: { id: 'kroth', name: 'Kroth, Capitão dos Bandidos', emoji: '💀', maxHp: 95, atk: 14, def: 7, spd: 6, crit: 10, xp: 60, gold: 50, isBoss: true, special: { name: 'Investida Brutal', emoji: '⚡', multiplier: 1.6, chance: 0.3 } },

  aranha: { id: 'aranha', name: 'Aranha Gigante', emoji: '🕷️', maxHp: 56, atk: 13, def: 5, spd: 9, crit: 12, xp: 35, gold: 25 },
  espectro: { id: 'espectro', name: 'Espectro da Floresta', emoji: '👻', maxHp: 50, atk: 15, def: 4, spd: 10, crit: 15, xp: 38, gold: 28 },
  sylvane: { id: 'sylvane', name: 'Sylvane, Guardiã Ancestral', emoji: '🌳', maxHp: 145, atk: 18, def: 10, spd: 7, crit: 12, xp: 100, gold: 90, isBoss: true, special: { name: 'Raízes Esmagadoras', emoji: '🌿', multiplier: 1.5, chance: 0.3 } },

  gargula: { id: 'gargula', name: 'Gárgula de Pedra', emoji: '🗿', maxHp: 78, atk: 17, def: 12, spd: 4, crit: 8, xp: 55, gold: 40 },
  cavaleiro: { id: 'cavaleiro', name: 'Cavaleiro Amaldiçoado', emoji: '🛡️', maxHp: 82, atk: 19, def: 10, spd: 7, crit: 14, xp: 60, gold: 45 },
  malachar: { id: 'malachar', name: 'Malachar, o Feiticeiro Negro', emoji: '🧙‍♂️', maxHp: 230, atk: 26, def: 14, spd: 10, crit: 18, xp: 200, gold: 200, isBoss: true, special: { name: 'Chamas do Abismo', emoji: '🔥', multiplier: 1.6, chance: 0.35 } }
};

/* Chefes disponíveis no modo "Desafiar um Amigo" (fixos e balanceados) */
const CHALLENGE_BOSSES = [
  { bossId: 'kroth', label: 'Kroth, Capitão dos Bandidos', level: 6 },
  { bossId: 'sylvane', label: 'Sylvane, Guardiã Ancestral', level: 10 },
  { bossId: 'malachar', label: 'Malachar, o Feiticeiro Negro', level: 14 }
];

/* ---------- HISTÓRIA ----------
   Cada nó tem um id único. Tipos:
   - 'text'   : narrativa; se tiver "choices" mostra botões de escolha,
                senão mostra botão "Continuar" indo para "next".
   - 'battle' : inicia um combate contra ENEMIES[enemyId]; ao vencer
                segue para "next".
   - 'end'    : fim de capítulo -> abre a vila/loja, depois o próximo
                capítulo ("nextChapter") ou o final do jogo ("ending").
*/
const STORY = {
  chapters: [
    {
      id: 1,
      title: 'Capítulo 1: Cinzas de Ashbound',
      startNode: 'c1_intro',
      nodes: {
        c1_intro: { type: 'text', image: '🏘️', text: 'A vila de Ashbound sempre foi um lugar tranquilo, cercada por trigais dourados e o som distante do rio. Até esta noite.', next: 'c1_attack' },
        c1_attack: { type: 'text', image: '🔥', text: 'Gritos cortam o ar. Chamas sobem contra o céu escuro — bandidos atacam Ashbound, e você, {name}, é a única esperança que resta.', next: 'c1_choice' },
        c1_choice: {
          type: 'text', image: '❓', text: 'O que você faz primeiro?',
          choices: [
            { label: 'Correr para ajudar os aldeões presos nas chamas', next: 'c1_help', flag: 'heroico' },
            { label: 'Perseguir o bandido que foge com o baú do templo', next: 'c1_direct', flag: 'pragmatico' }
          ]
        },
        c1_help: { type: 'text', image: '🧒', text: 'Você arrasta duas crianças para fora de uma casa em chamas bem quando o teto desaba atrás delas. Um bandido percebe sua bravura e avança para te calar.', next: 'c1_battle1' },
        c1_direct: { type: 'text', image: '🏃', text: 'Você corta caminho pelos becos, saltando sobre destroços em chamas. O bandido percebe que está sendo seguido e se vira, lâmina em punho.', next: 'c1_battle1' },
        c1_battle1: { type: 'battle', enemyId: 'bandido', next: 'c1_after1' },
        c1_after1: { type: 'text', image: '🌲', text: 'Com o bandido derrotado, você ouve uivos vindos da floresta próxima — algo mais selvagem se aproxima, atraído pelo cheiro de sangue e fumaça.', next: 'c1_battle2' },
        c1_battle2: { type: 'battle', enemyId: 'lobo', next: 'c1_before_boss' },
        c1_before_boss: { type: 'text', image: '💀', text: '"Ora, ora... um herói." Entre as ruínas da praça central, um homem de armadura negra ri enquanto seus homens saqueiam o que resta de Ashbound. É Kroth, capitão dos bandidos. "Vamos ver do que você é feito."', next: 'c1_boss' },
        c1_boss: { type: 'battle', enemyId: 'kroth', isBoss: true, next: 'c1_end' },
        c1_end: { type: 'end', text: 'Kroth cai de joelhos, derrotado. Os bandidos restantes fogem para a noite. Ashbound está salva... por enquanto. Mas você sabe que isso foi apenas o começo de algo maior.', nextChapter: 1 }
      }
    },
    {
      id: 2,
      title: 'Capítulo 2: A Floresta Amaldiçoada',
      startNode: 'c2_intro',
      nodes: {
        c2_intro: { type: 'text', image: '🌫️', text: 'Dias depois, os anciãos de Ashbound falam de uma escuridão antiga que desperta na Floresta Sussurrante, ao norte. Você parte em busca de respostas.', next: 'c2_path' },
        c2_path: { type: 'text', image: '🌳', text: 'A floresta é densa e silenciosa demais. Os galhos parecem se mover mesmo sem vento.', next: 'c2_choice' },
        c2_choice: {
          type: 'text', image: '❓', text: 'Um caminho se divide à sua frente.',
          choices: [
            { label: 'Seguir a trilha marcada por runas antigas', next: 'c2_runes', flag: 'sabio' },
            { label: 'Seguir o som distante de água corrente', next: 'c2_water', flag: 'corajoso' }
          ]
        },
        c2_runes: { type: 'text', image: '🔯', text: 'As runas pulsam com uma luz fraca, guiando seus passos — mas também despertam algo que dormia sob as raízes.', next: 'c2_battle1' },
        c2_water: { type: 'text', image: '💧', text: 'Você encontra um riacho de águas escuras. Ao se aproximar, teias grudentas se colam em suas botas.', next: 'c2_battle1' },
        c2_battle1: { type: 'battle', enemyId: 'aranha', next: 'c2_after1' },
        c2_after1: { type: 'text', image: '👻', text: 'Mais fundo na floresta, sussurros tomam forma. Sombras de antigos viajantes perdidos ainda vagam entre as árvores, presas entre a vida e a morte.', next: 'c2_battle2' },
        c2_battle2: { type: 'battle', enemyId: 'espectro', next: 'c2_before_boss' },
        c2_before_boss: { type: 'text', image: '🌳', text: '"Vocês, mortais, sempre destroem o que não entendem." No coração da floresta, uma árvore colossal se ergue, seus galhos formando um rosto de casca e musgo. É Sylvane, guardiã ancestral.', next: 'c2_boss' },
        c2_boss: { type: 'battle', enemyId: 'sylvane', isBoss: true, next: 'c2_end' },
        c2_end: { type: 'end', text: 'Sylvane se acalma ao perceber suas intenções verdadeiras. Antes de desaparecer entre as raízes, ela sussurra um aviso: "O mal que vocês temem já não dorme na floresta... ele desperta na Torre Negra, além das montanhas."', nextChapter: 2 }
      }
    },
    {
      id: 3,
      title: 'Capítulo 3: A Torre do Feiticeiro Negro',
      startNode: 'c3_intro',
      nodes: {
        c3_intro: { type: 'text', image: '⚡', text: 'A Torre Negra se ergue como uma cicatriz contra o céu tempestuoso. É de lá que emana a escuridão que ameaça tudo o que você conhece.', next: 'c3_gate' },
        c3_gate: { type: 'text', image: '🗿', text: 'Gárgulas de pedra guardam o portão, seus olhos acendendo em vermelho ao sentir sua presença.', next: 'c3_choice' },
        c3_choice: {
          type: 'text', image: '❓', text: 'Como você entra na torre?',
          choices: [
            { label: 'Enfrentar as gárgulas de frente, pela porta principal', next: 'c3_front', flag: 'ousado' },
            { label: 'Procurar uma entrada secreta pelos fundos da torre', next: 'c3_secret', flag: 'astuto' }
          ]
        },
        c3_front: { type: 'text', image: '🚪', text: 'Você avança sem hesitar. As gárgulas despertam com um rugido de pedra.', next: 'c3_battle1' },
        c3_secret: { type: 'text', image: '🕳️', text: 'Você encontra uma passagem estreita nos fundos, mas uma gárgula sentinela bloqueia o caminho.', next: 'c3_battle1' },
        c3_battle1: { type: 'battle', enemyId: 'gargula', next: 'c3_after1' },
        c3_after1: { type: 'text', image: '⚔️', text: 'Nos corredores da torre, armaduras vazias se erguem, animadas por magia negra, e avançam com passos ecoantes.', next: 'c3_battle2' },
        c3_battle2: { type: 'battle', enemyId: 'cavaleiro', next: 'c3_before_boss' },
        c3_before_boss: { type: 'text', image: '🔥', text: '"Vocês vieram assistir ao fim do mundo que conhecem." No topo da torre, entre círculos de runas flamejantes, Malachar aguarda, erguendo as mãos envoltas em chamas negras.', next: 'c3_boss' },
        c3_boss: { type: 'battle', enemyId: 'malachar', isBoss: true, next: 'c3_end' },
        c3_end: { type: 'end', text: 'Com um último grito, Malachar se desfaz em cinzas e fumaça negra. A torre desmorona ao seu redor, mas você escapa a tempo. Ashbound, a floresta e o reino além das montanhas estão a salvo — por sua causa. Sua lenda apenas começou, {name}.', nextChapter: 3, isFinal: true }
      }
    }
  ]
};
