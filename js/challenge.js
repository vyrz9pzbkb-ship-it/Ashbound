/* ============================================================
   ASHBOUND — challenge.js
   Modo "Desafiar um Amigo": batalha de chefe fixa e balanceada,
   assíncrona via link compartilhável. Sem backend — cada
   navegador guarda seus próprios resultados no localStorage sob
   a chave do ID do desafio; para comparar com o amigo, os
   resultados podem ser exportados/importados como um pequeno
   código de texto (mesmo padrão usado no jogo de Sudoku).
   ============================================================ */

const CHALLENGE_PREFIX = 'ashbound_challenge_';
const RESULT_CODE_PREFIX = 'ASH1:';

let activeChallenge = null; // { bossId, challengeId, heroObj, startedAt }

function generateChallengeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function getChallengeBossInfo(bossId) {
  return CHALLENGE_BOSSES.find(b => b.bossId === bossId);
}

function createChallengeHero(playerName, className, level) {
  const base = statsAtLevel(className, level);
  return {
    name: playerName || 'Desafiante',
    className,
    level,
    xp: 0,
    xpNext: 0,
    base,
    hp: base.maxHp,
    gold: 0,
    inventory: [{ id: 'potion_medium', count: 2 }],
    equipment: { weapon: null, armor: null },
    skillCooldown: 0,
    flags: {},
    story: null
  };
}

function buildChallengeLink(bossId, challengeId) {
  const url = new URL(location.href);
  url.search = '?challenge=' + bossId + '.' + challengeId;
  url.hash = '';
  return url.toString();
}

function parseChallengeFromUrl() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('challenge');
  if (!raw || raw.indexOf('.') === -1) return null;
  const [bossId, challengeId] = raw.split('.');
  if (!getChallengeBossInfo(bossId) || !challengeId) return null;
  return { bossId, challengeId };
}

function getChallengeResults(challengeId) {
  try {
    const raw = localStorage.getItem(CHALLENGE_PREFIX + challengeId);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveChallengeResult(result) {
  const list = getChallengeResults(result.challengeId);
  list.push(result);
  localStorage.setItem(CHALLENGE_PREFIX + result.challengeId, JSON.stringify(list));
}

function encodeResultCode(result) {
  const json = JSON.stringify(result);
  return RESULT_CODE_PREFIX + btoa(unescape(encodeURIComponent(json)));
}

function decodeResultCode(code) {
  if (!code) return null;
  const trimmed = code.trim();
  if (!trimmed.startsWith(RESULT_CODE_PREFIX)) return null;
  try {
    const json = decodeURIComponent(escape(atob(trimmed.slice(RESULT_CODE_PREFIX.length))));
    const obj = JSON.parse(json);
    if (!obj.challengeId || !obj.bossId) return null;
    return obj;
  } catch (e) {
    return null;
  }
}

/* Decide o vencedor entre uma lista de resultados de um mesmo desafio.
   Regra: quem venceu em menor tempo; se ninguém venceu, quem causou mais dano. */
function rankChallengeResults(results) {
  const winners = results.filter(r => r.won);
  const sorted = winners.length > 0
    ? [...winners].sort((a, b) => a.timeMs - b.timeMs)
    : [...results].sort((a, b) => b.damage - a.damage);
  return sorted;
}

function startChallengeBattle(bossId, challengeId, playerName, className) {
  const info = getChallengeBossInfo(bossId);
  const heroObj = createChallengeHero(playerName, className, info.level);
  activeChallenge = { bossId, challengeId, heroObj, startedAt: Date.now() };
  showScreen('screen-battle');
  startBattle({
    heroObj,
    enemyId: bossId,
    mode: 'challenge',
    allowFlee: false
  });
}

function challengeBattleFinished(payload) {
  const ac = activeChallenge;
  const result = {
    challengeId: ac.challengeId,
    bossId: ac.bossId,
    playerName: ac.heroObj.name,
    className: ac.heroObj.className,
    won: payload.result === 'victory',
    timeMs: payload.elapsedMs,
    damage: payload.damageDealt,
    timestamp: Date.now()
  };
  saveChallengeResult(result);
  showScreen('screen-challenge-result');
  renderChallengeResult(ac.challengeId, result);
}
