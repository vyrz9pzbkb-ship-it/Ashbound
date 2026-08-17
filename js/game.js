/* ============================================================
   ASHBOUND — game.js
   Estado do herói, save/load, atributos, inventário e nível.
   ============================================================ */

const SAVE_KEY = 'ashbound_save_v1';

let hero = null; // objeto do herói ativo (campanha principal)

/* ---------- Criação e atributos ---------- */

function xpToNext(level) {
  return Math.floor(35 * Math.pow(level, 1.35)) + 25;
}

function statsAtLevel(className, level) {
  const cls = CLASSES[className];
  const n = level - 1;
  return {
    maxHp: Math.round(cls.base.maxHp + cls.growth.hp * n),
    atk: Math.round(cls.base.atk + cls.growth.atk * n),
    def: Math.round(cls.base.def + cls.growth.def * n),
    spd: Math.round(cls.base.spd + cls.growth.spd * n),
    crit: cls.base.crit
  };
}

function createHero(name, className) {
  const base = statsAtLevel(className, 1);
  return {
    name: name || 'Herói',
    className,
    level: 1,
    xp: 0,
    xpNext: xpToNext(1),
    base,
    hp: base.maxHp,
    gold: 40,
    inventory: [{ id: 'potion_small', count: 2 }],
    equipment: { weapon: null, armor: null },
    skillCooldown: 0,
    flags: {},
    story: { chapterIndex: 0, node: STORY.chapters[0].startNode }
  };
}

/* Retorna os atributos efetivos (base + equipamento) do herói */
function getEffectiveStats(h) {
  const eq = h.equipment;
  const bonus = { atk: 0, def: 0, spd: 0, crit: 0, hp: 0 };
  [eq.weapon, eq.armor].forEach(id => {
    if (!id) return;
    const item = ITEMS[id];
    if (!item || !item.bonus) return;
    Object.keys(item.bonus).forEach(k => { bonus[k] = (bonus[k] || 0) + item.bonus[k]; });
  });
  return {
    maxHp: h.base.maxHp + bonus.hp,
    atk: h.base.atk + bonus.atk,
    def: h.base.def + bonus.def,
    spd: h.base.spd + bonus.spd,
    crit: h.base.crit + bonus.crit
  };
}

/* Adiciona XP, processa subida(s) de nível. Retorna array de níveis alcançados. */
function grantXp(h, amount) {
  h.xp += amount;
  const levelsGained = [];
  while (h.xp >= h.xpNext) {
    h.xp -= h.xpNext;
    h.level += 1;
    h.base = statsAtLevel(h.className, h.level);
    h.xpNext = xpToNext(h.level);
    h.hp = getEffectiveStats(h).maxHp; // cura total ao subir de nível
    levelsGained.push(h.level);
  }
  return levelsGained;
}

function addItem(h, itemId, count = 1) {
  const entry = h.inventory.find(i => i.id === itemId);
  if (entry) entry.count += count;
  else h.inventory.push({ id: itemId, count });
}

function removeItem(h, itemId, count = 1) {
  const entry = h.inventory.find(i => i.id === itemId);
  if (!entry) return false;
  entry.count -= count;
  if (entry.count <= 0) h.inventory = h.inventory.filter(i => i.id !== itemId);
  return true;
}

function equipItem(h, itemId) {
  const item = ITEMS[itemId];
  if (!item || item.type !== 'weapon' && item.type !== 'armor') return;
  const slot = item.type;
  const current = h.equipment[slot];
  if (current) addItem(h, current, 1);
  h.equipment[slot] = itemId;
  removeItem(h, itemId, 1);
  const stats = getEffectiveStats(h);
  if (h.hp > stats.maxHp) h.hp = stats.maxHp;
}

function unequipItem(h, slot) {
  const current = h.equipment[slot];
  if (!current) return;
  addItem(h, current, 1);
  h.equipment[slot] = null;
}

/* ---------- Save / Load ---------- */

function saveGame() {
  if (!hero) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(hero));
  } catch (e) {
    console.warn('Não foi possível salvar o jogo:', e);
  }
}

function hasSave() {
  return !!localStorage.getItem(SAVE_KEY);
}

function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    hero = JSON.parse(raw);
    return hero;
  } catch (e) {
    return null;
  }
}

function deleteSave() {
  localStorage.removeItem(SAVE_KEY);
}
