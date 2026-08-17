/* ============================================================
   ASHBOUND — combat.js
   Motor de combate por turnos, usado tanto pelo modo história
   quanto pelo modo "Desafiar um Amigo".
   ============================================================ */

let battleState = null;

function computeDamage(atkVal, defVal, attackerCrit, opts = {}) {
  const variance = 0.85 + Math.random() * 0.3;
  const effectiveDef = defVal * (1 - (opts.ignoreDefRatio || 0));
  const raw = Math.max(1, atkVal - effectiveDef * 0.5);
  const mult = opts.multiplier || 1;
  const isCrit = opts.guaranteedCrit || (Math.random() * 100 < attackerCrit);
  let dmg = raw * variance * mult;
  if (isCrit) dmg *= 1.6;
  return { dmg: Math.max(1, Math.round(dmg)), isCrit };
}

/**
 * opts:
 *  - heroObj: objeto do herói (referência viva; hp é mutado diretamente nele)
 *  - enemyId: chave em ENEMIES
 *  - mode: 'story' | 'challenge'
 *  - allowFlee: bool
 *  - onEnd(result): callback quando a batalha termina
 */
function startBattle(opts) {
  const enemyData = ENEMIES[opts.enemyId];
  const heroStats = getEffectiveStats(opts.heroObj);
  battleState = {
    mode: opts.mode,
    allowFlee: opts.allowFlee !== false && !enemyData.isBoss,
    heroRef: opts.heroObj,
    heroStats,
    heroSkillCooldown: opts.heroObj.skillCooldown || 0,
    enemy: Object.assign({}, enemyData, { hp: enemyData.maxHp }),
    log: [`Um(a) ${enemyData.name} ${enemyData.emoji} aparece!`],
    locked: false,
    damageDealt: 0,
    startTime: Date.now(),
    onEnd: opts.onEnd
  };
  renderBattle();
}

function battleLog(text) {
  battleState.log.push(text);
  if (battleState.log.length > 40) battleState.log.shift();
}

function battleOver() {
  return battleState.heroRef.hp <= 0 || battleState.enemy.hp <= 0;
}

function afterPlayerAction() {
  if (battleState.enemy.hp <= 0) {
    finishBattle('victory');
    return;
  }
  battleState.locked = true;
  renderBattle();
  setTimeout(enemyTurn, 700);
}

function enemyTurn() {
  const h = battleState.heroRef;
  const stats = battleState.heroStats;
  const enemy = battleState.enemy;
  let opts = {};
  let label = `${enemy.name} ataca`;
  if (enemy.special && Math.random() < enemy.special.chance) {
    opts = { multiplier: enemy.special.multiplier };
    label = `${enemy.name} usa ${enemy.special.name} ${enemy.special.emoji}`;
  }
  const { dmg, isCrit } = computeDamage(enemy.atk, stats.def, enemy.crit, opts);
  h.hp = Math.max(0, h.hp - dmg);
  battleLog(`${label}, causando ${dmg} de dano${isCrit ? ' (CRÍTICO!)' : ''}.`);

  if (battleState.heroSkillCooldown > 0) battleState.heroSkillCooldown -= 1;
  battleState.locked = false;

  if (h.hp <= 0) {
    finishBattle('defeat');
    return;
  }
  renderBattle();
}

function doPlayerAttack() {
  if (!battleState || battleState.locked) return;
  const stats = battleState.heroStats;
  const enemy = battleState.enemy;
  const { dmg, isCrit } = computeDamage(stats.atk, enemy.def, stats.crit);
  enemy.hp = Math.max(0, enemy.hp - dmg);
  battleState.damageDealt += dmg;
  battleLog(`Você ataca e causa ${dmg} de dano${isCrit ? ' (CRÍTICO!)' : ''}.`);
  afterPlayerAction();
}

function doPlayerSkill() {
  if (!battleState || battleState.locked) return;
  if (battleState.heroSkillCooldown > 0) return;
  const cls = CLASSES[battleState.heroRef.className];
  const skill = cls.skill;
  const stats = battleState.heroStats;
  const enemy = battleState.enemy;
  const { dmg, isCrit } = computeDamage(stats.atk, enemy.def, stats.crit, {
    multiplier: skill.multiplier,
    ignoreDefRatio: skill.ignoreDefRatio || 0,
    guaranteedCrit: skill.guaranteedCrit || false
  });
  enemy.hp = Math.max(0, enemy.hp - dmg);
  battleState.damageDealt += dmg;
  battleState.heroSkillCooldown = skill.cooldown;
  battleLog(`Você usa ${skill.name} ${skill.emoji} e causa ${dmg} de dano${isCrit ? ' (CRÍTICO!)' : ''}!`);
  afterPlayerAction();
}

function doPlayerItem(itemId) {
  if (!battleState || battleState.locked) return;
  const h = battleState.heroRef;
  const entry = h.inventory.find(i => i.id === itemId);
  if (!entry || entry.count <= 0) return;
  const item = ITEMS[itemId];
  const stats = battleState.heroStats;
  const before = h.hp;
  h.hp = Math.min(stats.maxHp, h.hp + item.heal);
  removeItem(h, itemId, 1);
  battleLog(`Você usa ${item.name} ${item.emoji} e recupera ${h.hp - before} de HP.`);
  afterPlayerAction();
}

function doPlayerFlee() {
  if (!battleState || battleState.locked || !battleState.allowFlee) return;
  const chance = Math.min(90, Math.max(10, 50 + (battleState.heroStats.spd - battleState.enemy.spd) * 3));
  const success = Math.random() * 100 < chance;
  if (success) {
    battleLog('Você foge da batalha!');
    finishBattle('fled');
    return;
  }
  battleLog('Você tenta fugir, mas não consegue!');
  afterPlayerAction();
}

function finishBattle(result) {
  const state = battleState;
  const h = state.heroRef;
  h.skillCooldown = state.heroSkillCooldown;
  const elapsedMs = Date.now() - state.startTime;

  let payload = {
    result,
    enemy: state.enemy,
    damageDealt: state.damageDealt,
    elapsedMs,
    log: state.log
  };

  if (state.mode === 'story') {
    if (result === 'victory') {
      const levelsGained = grantXp(h, state.enemy.xp);
      h.gold += state.enemy.gold;
      payload.xpGained = state.enemy.xp;
      payload.goldGained = state.enemy.gold;
      payload.levelsGained = levelsGained;
      saveGame();
    } else {
      const stats = getEffectiveStats(h);
      h.hp = Math.max(1, Math.round(stats.maxHp * 0.3));
      saveGame();
    }
  }

  battleState = null;

  if (state.mode === 'story') {
    storyBattleFinished(payload);
  } else if (state.mode === 'challenge') {
    challengeBattleFinished(payload);
  }
}

function playerGiveUp() {
  if (!battleState || battleState.locked) return;
  battleLog('Você desiste da batalha.');
  finishBattle('defeat');
}
