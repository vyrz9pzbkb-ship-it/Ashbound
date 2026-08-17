/* ============================================================
   ASHBOUND — ui.js
   Renderização de todas as telas e manipulação do DOM.
   ============================================================ */

const NO_TOPBAR_SCREENS = ['screen-title', 'screen-create', 'screen-ending'];
const STAT_LABELS = { atk: 'Atq', def: 'Def', spd: 'Vel', crit: '% Crit', hp: 'Vida' };

let selectedClass = null;
let challengeSetup = { bossId: null, className: null, locked: false, incomingChallengeId: null, pendingCreate: null };
let currentChallengeId = null;

/* ---------- Utilitários ---------- */

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.getElementById('topbar').style.display = NO_TOPBAR_SCREENS.includes(id) ? 'none' : 'flex';
  window.scrollTo(0, 0);
}

let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

function formatTime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function hpBarHtml(current, max) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  const cls = pct <= 25 ? 'hp-fill low' : pct <= 50 ? 'hp-fill mid' : 'hp-fill';
  return `<div class="hp-bar"><div class="${cls}" style="width:${pct}%"></div></div><div class="hp-text">${Math.max(0, Math.round(current))} / ${Math.round(max)}</div>`;
}

function formatBonus(bonus) {
  return Object.keys(bonus).map(k => `${bonus[k] > 0 ? '+' : ''}${bonus[k]}${k === 'crit' ? '' : ''} ${STAT_LABELS[k]}`).join(', ');
}

/* ---------- Cartões de classe (reutilizados em criação e desafio) ---------- */

function buildClassCards(containerId, onSelect) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  Object.values(CLASSES).forEach(cls => {
    const card = document.createElement('button');
    card.className = 'class-card';
    card.dataset.class = cls.id;
    card.innerHTML = `
      <span class="class-emoji">${cls.emoji}</span>
      <span class="class-name">${cls.name}</span>
      <span class="class-desc">${cls.desc}</span>
      <span class="class-stats">HP ${cls.base.maxHp} · ATQ ${cls.base.atk} · DEF ${cls.base.def} · VEL ${cls.base.spd}</span>
      <span class="class-skill">${cls.skill.emoji} ${cls.skill.name}: ${cls.skill.desc}</span>
    `;
    card.onclick = () => onSelect(cls.id, card);
    el.appendChild(card);
  });
}

/* ---------- Título ---------- */

function renderTitle() {
  document.getElementById('btn-continue').style.display = hasSave() ? 'block' : 'none';
  showScreen('screen-title');
}

/* ---------- Criação de personagem ---------- */

function renderCreate() {
  selectedClass = null;
  document.getElementById('hero-name-input').value = '';
  document.getElementById('btn-start-journey').disabled = true;
  buildClassCards('class-cards', (id, card) => {
    selectedClass = id;
    document.querySelectorAll('#class-cards .class-card').forEach(c => c.classList.toggle('selected', c === card));
    updateStartJourneyState();
  });
  showScreen('screen-create');
}

function updateStartJourneyState() {
  const name = document.getElementById('hero-name-input').value.trim();
  document.getElementById('btn-start-journey').disabled = !(selectedClass && name.length > 0);
}

function confirmStartJourney() {
  const name = document.getElementById('hero-name-input').value.trim() || 'Herói';
  if (!selectedClass) return;
  startNewGame(name, selectedClass);
}

/* ---------- História ---------- */

function renderStoryNode(node) {
  document.getElementById('story-image').textContent = node.image || '📜';
  document.getElementById('story-text').textContent = node.text.replace('{name}', hero.name);
  document.getElementById('story-chapter-label').textContent = currentChapter().title;

  const choicesEl = document.getElementById('story-choices');
  choicesEl.innerHTML = '';
  if (node.choices) {
    node.choices.forEach(choice => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = choice.label;
      btn.onclick = () => {
        if (choice.flag) hero.flags[choice.flag] = (hero.flags[choice.flag] || 0) + 1;
        goToNode(choice.next);
      };
      choicesEl.appendChild(btn);
    });
  } else {
    const btn = document.createElement('button');
    btn.className = 'continue-btn';
    btn.textContent = 'Continuar →';
    btn.onclick = () => goToNode(node.next);
    choicesEl.appendChild(btn);
  }
  showScreen('screen-story');
}

function renderChapterEnd(node, chapter) {
  document.getElementById('story-image').textContent = '🏁';
  document.getElementById('story-text').textContent = node.text.replace('{name}', hero.name);
  document.getElementById('story-chapter-label').textContent = chapter.title + ' — Concluído';
  const choicesEl = document.getElementById('story-choices');
  choicesEl.innerHTML = '';
  const btn = document.createElement('button');
  btn.className = 'continue-btn';
  btn.textContent = node.isFinal ? 'Ver Final →' : 'Ir para a Vila →';
  btn.onclick = () => goVillage(node);
  choicesEl.appendChild(btn);
  showScreen('screen-story');
}

/* ---------- Vila / Loja ---------- */

function renderVillage(afterNode) {
  if (hero) {
    hero.hp = getEffectiveStats(hero).maxHp;
    saveGame();
  }
  showScreen('screen-village');
  document.getElementById('village-gold').textContent = hero.gold;
  document.getElementById('village-title').textContent = afterNode ? 'A caravana para descansar' : 'De volta à vila';

  const shopEl = document.getElementById('shop-list');
  shopEl.innerHTML = '';
  SHOP_STOCK.forEach(itemId => {
    const item = ITEMS[itemId];
    const owned = hero.inventory.find(i => i.id === itemId);
    const row = document.createElement('div');
    row.className = 'shop-item';
    row.innerHTML = `
      <div class="shop-item-info">
        <span class="shop-item-emoji">${item.emoji}</span>
        <div>
          <div class="shop-item-name">${item.name}${owned ? ` <span class="owned-count">(${owned.count})</span>` : ''}</div>
          <div class="shop-item-desc">${item.desc}</div>
        </div>
      </div>
      <button class="buy-btn" ${hero.gold < item.cost ? 'disabled' : ''}>${item.cost} 🪙</button>
    `;
    row.querySelector('.buy-btn').onclick = () => buyItem(itemId);
    shopEl.appendChild(row);
  });

  renderInventoryPanel('village-inventory');
  document.getElementById('btn-village-continue').textContent = afterNode ? 'Continuar Jornada →' : 'Voltar para a Batalha →';
  document.getElementById('btn-village-continue').onclick = villageContinue;
}

function buyItem(itemId) {
  const item = ITEMS[itemId];
  if (hero.gold < item.cost) return;
  hero.gold -= item.cost;
  addItem(hero, itemId, 1);
  saveGame();
  renderVillage(pendingChapterAdvance);
  showToast(`Comprou ${item.name}!`);
}

function renderInventoryPanel(containerId) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';

  const eqDiv = document.createElement('div');
  eqDiv.className = 'equipped-section';
  eqDiv.innerHTML = '<h4>Equipado</h4>';
  [['weapon', 'Arma'], ['armor', 'Armadura']].forEach(([slot, label]) => {
    const id = hero.equipment[slot];
    const row = document.createElement('div');
    row.className = 'equip-row';
    if (id) {
      const item = ITEMS[id];
      row.innerHTML = `<span>${item.emoji} ${item.name} <span class="item-bonus">(${formatBonus(item.bonus)})</span></span>`;
      const btn = document.createElement('button');
      btn.className = 'small-btn';
      btn.textContent = 'Remover';
      btn.onclick = () => { unequipItem(hero, slot); saveGame(); renderVillage(pendingChapterAdvance); };
      row.appendChild(btn);
    } else {
      row.classList.add('empty');
      row.innerHTML = `<span>${label}: nenhum(a)</span>`;
    }
    eqDiv.appendChild(row);
  });
  el.appendChild(eqDiv);

  const invDiv = document.createElement('div');
  invDiv.className = 'inventory-list';
  invDiv.innerHTML = '<h4>Mochila</h4>';
  if (hero.inventory.length === 0) {
    invDiv.innerHTML += '<p class="dim">Vazia.</p>';
  }
  hero.inventory.forEach(entry => {
    const item = ITEMS[entry.id];
    const row = document.createElement('div');
    row.className = 'inv-row';
    row.innerHTML = `<span>${item.emoji} ${item.name} x${entry.count}</span>`;
    if (item.type === 'weapon' || item.type === 'armor') {
      const btn = document.createElement('button');
      btn.className = 'small-btn';
      btn.textContent = 'Equipar';
      btn.onclick = () => { equipItem(hero, entry.id); saveGame(); renderVillage(pendingChapterAdvance); };
      row.appendChild(btn);
    }
    invDiv.appendChild(row);
  });
  el.appendChild(invDiv);
}

/* ---------- Status (modal) ---------- */

function renderStatus() {
  if (!hero) { showToast('Nenhum herói ativo.'); return; }
  const stats = getEffectiveStats(hero);
  document.getElementById('status-name').textContent = hero.name;
  document.getElementById('status-class').textContent = `${CLASSES[hero.className].emoji} ${CLASSES[hero.className].name}`;
  document.getElementById('status-level').textContent = hero.level;
  document.getElementById('status-hp').innerHTML = hpBarHtml(hero.hp, stats.maxHp);
  document.getElementById('status-xp-bar').style.width = Math.min(100, (hero.xp / hero.xpNext) * 100) + '%';
  document.getElementById('status-xp-text').textContent = `${hero.xp} / ${hero.xpNext} XP`;
  document.getElementById('status-atk').textContent = stats.atk;
  document.getElementById('status-def').textContent = stats.def;
  document.getElementById('status-spd').textContent = stats.spd;
  document.getElementById('status-crit').textContent = stats.crit + '%';
  document.getElementById('status-gold').textContent = hero.gold;
  renderInventoryPanel('status-inventory');
  document.getElementById('modal-status').classList.add('open');
}

function closeStatus() {
  document.getElementById('modal-status').classList.remove('open');
}

/* ---------- Combate ---------- */

function currentChapterSafe() {
  try { return currentChapter().title; } catch (e) { return ''; }
}

function renderBattle() {
  const state = battleState;
  if (!state) return;
  const heroStats = state.heroStats;
  const h = state.heroRef;

  document.getElementById('battle-hero-name').textContent = h.name;
  document.getElementById('battle-hero-emoji').textContent = CLASSES[h.className].emoji;
  document.getElementById('battle-hero-hp').innerHTML = hpBarHtml(h.hp, heroStats.maxHp);

  document.getElementById('battle-enemy-name').textContent = state.enemy.name + (state.enemy.isBoss ? ' 👑' : '');
  document.getElementById('battle-enemy-emoji').textContent = state.enemy.emoji;
  document.getElementById('battle-enemy-hp').innerHTML = hpBarHtml(state.enemy.hp, state.enemy.maxHp);

  const logEl = document.getElementById('battle-log');
  logEl.innerHTML = state.log.slice(-6).map(l => `<p>${l}</p>`).join('');
  logEl.scrollTop = logEl.scrollHeight;

  const cls = CLASSES[h.className];
  const skillBtn = document.getElementById('btn-skill');
  skillBtn.textContent = state.heroSkillCooldown > 0
    ? `${cls.skill.emoji} ${cls.skill.name} (${state.heroSkillCooldown})`
    : `${cls.skill.emoji} ${cls.skill.name}`;
  skillBtn.disabled = state.locked || state.heroSkillCooldown > 0;
  document.getElementById('btn-attack').disabled = state.locked;
  document.getElementById('btn-item').disabled = state.locked;

  const fleeBtn = document.getElementById('btn-flee');
  fleeBtn.style.display = state.mode === 'story' && state.allowFlee ? 'inline-block' : 'none';
  fleeBtn.disabled = state.locked;

  const giveupBtn = document.getElementById('btn-giveup');
  giveupBtn.style.display = state.mode === 'challenge' ? 'inline-block' : 'none';
  giveupBtn.disabled = state.locked;

  const itemMenu = document.getElementById('battle-item-list');
  itemMenu.innerHTML = '';
  const potions = h.inventory.filter(i => ITEMS[i.id].type === 'potion');
  if (potions.length === 0) {
    itemMenu.innerHTML = '<p class="dim">Nenhum item disponível.</p>';
  }
  potions.forEach(entry => {
    const item = ITEMS[entry.id];
    const btn = document.createElement('button');
    btn.className = 'item-option';
    btn.disabled = state.locked;
    btn.textContent = `${item.emoji} ${item.name} (${entry.count}) — cura ${item.heal}`;
    btn.onclick = () => { closeItemMenu(); doPlayerItem(entry.id); };
    itemMenu.appendChild(btn);
  });

  document.getElementById('battle-mode-label').textContent = state.mode === 'challenge' ? '⚔️ Desafio de Chefe' : currentChapterSafe();
}

function toggleItemMenu() {
  document.getElementById('battle-item-menu').classList.toggle('open');
}
function closeItemMenu() {
  document.getElementById('battle-item-menu').classList.remove('open');
}

function renderBattleResult(payload, onContinue) {
  const modal = document.getElementById('modal-battle-result');
  let title, extra;
  if (payload.result === 'victory') {
    title = '🏆 Vitória!';
    extra = `<p>+${payload.xpGained} XP · +${payload.goldGained} 🪙</p>`;
    if (payload.levelsGained && payload.levelsGained.length) {
      extra += `<p class="level-up">⭐ Você subiu para o nível ${payload.levelsGained[payload.levelsGained.length - 1]}!</p>`;
    }
  } else if (payload.result === 'defeat') {
    title = '💀 Derrota';
    extra = '<p>Você foi derrotado, mas conseguiu escapar com vida e retorna para se recuperar.</p>';
  } else {
    title = '🏃 Fuga';
    extra = '<p>Você escapou da batalha.</p>';
  }
  modal.querySelector('.result-title').textContent = title;
  modal.querySelector('.result-extra').innerHTML = extra;
  const btn = modal.querySelector('.result-continue-btn');
  btn.onclick = () => { modal.classList.remove('open'); if (onContinue) onContinue(); };
  modal.classList.add('open');
}

/* ---------- Desafiar um amigo ---------- */

function renderChallengeMenu(prefill) {
  challengeSetup = {
    bossId: prefill ? prefill.bossId : null,
    className: null,
    locked: !!prefill,
    incomingChallengeId: prefill ? prefill.challengeId : null,
    pendingCreate: null
  };

  document.getElementById('challenge-intro-text').textContent = prefill
    ? 'Você foi desafiado! Escolha sua classe, digite seu nome e enfrente exatamente o mesmo chefe para competir.'
    : 'Escolha um chefe, sua classe e gere um link para desafiar um amigo. Ambos enfrentam o mesmo chefe, com um herói de nível padronizado — não vale progresso da campanha principal!';

  const bossListEl = document.getElementById('challenge-boss-list');
  bossListEl.innerHTML = '';
  CHALLENGE_BOSSES.forEach(b => {
    const enemy = ENEMIES[b.bossId];
    const card = document.createElement('button');
    card.className = 'boss-card' + (challengeSetup.bossId === b.bossId ? ' selected' : '');
    card.disabled = challengeSetup.locked && challengeSetup.bossId !== b.bossId;
    card.innerHTML = `<span class="boss-emoji">${enemy.emoji}</span><span class="boss-name">${b.label}</span><span class="boss-level">Nível padrão: ${b.level}</span>`;
    card.onclick = () => selectChallengeBoss(b.bossId);
    bossListEl.appendChild(card);
  });

  buildClassCards('challenge-class-list', (id) => selectChallengeClass(id));

  document.getElementById('challenge-name-input').value = '';
  document.getElementById('btn-challenge-action').disabled = true;
  document.getElementById('btn-challenge-action').textContent = prefill ? 'Aceitar Desafio ⚔️' : 'Criar Desafio 🔗';
  document.getElementById('challenge-link-box').classList.add('hidden');

  showScreen('screen-challenge-menu');
}

function selectChallengeBoss(bossId) {
  if (challengeSetup.locked) return;
  challengeSetup.bossId = bossId;
  document.querySelectorAll('#challenge-boss-list .boss-card').forEach((el, i) => {
    el.classList.toggle('selected', CHALLENGE_BOSSES[i].bossId === bossId);
  });
  updateChallengeActionState();
}

function selectChallengeClass(classId) {
  challengeSetup.className = classId;
  document.querySelectorAll('#challenge-class-list .class-card').forEach(c => c.classList.toggle('selected', c.dataset.class === classId));
  updateChallengeActionState();
}

function updateChallengeActionState() {
  const name = document.getElementById('challenge-name-input').value.trim();
  document.getElementById('btn-challenge-action').disabled = !(challengeSetup.bossId && challengeSetup.className && name.length > 0);
}

function challengeAction() {
  const name = document.getElementById('challenge-name-input').value.trim();
  if (!challengeSetup.bossId || !challengeSetup.className || !name) return;

  if (challengeSetup.locked) {
    startChallengeBattle(challengeSetup.bossId, challengeSetup.incomingChallengeId, name, challengeSetup.className);
    return;
  }

  const challengeId = generateChallengeId();
  challengeSetup.pendingCreate = { challengeId, name };
  const link = buildChallengeLink(challengeSetup.bossId, challengeId);
  document.getElementById('challenge-link-text').textContent = link;
  document.getElementById('challenge-link-box').classList.remove('hidden');
}

function shareChallengeLink() {
  const link = document.getElementById('challenge-link-text').textContent;
  const bossLabel = getChallengeBossInfo(challengeSetup.bossId).label;
  const text = `Eu te desafio a derrotar ${bossLabel} em Ashbound! Veja se consegue vencer mais rápido (ou causar mais dano) do que eu: ${link}`;
  if (navigator.share) {
    navigator.share({ title: 'Desafio Ashbound', text }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => showToast('Link copiado para a área de transferência!'));
  } else {
    showToast('Copie o link manualmente.');
  }
}

function startCreatedChallengeBattle() {
  const pc = challengeSetup.pendingCreate;
  if (!pc) return;
  startChallengeBattle(challengeSetup.bossId, pc.challengeId, pc.name, challengeSetup.className);
}

function renderChallengeResult(challengeId, myResult) {
  currentChallengeId = challengeId;
  showScreen('screen-challenge-result');
  document.getElementById('challenge-result-summary').innerHTML = `
    <p><strong>${myResult.playerName}</strong> (${CLASSES[myResult.className].emoji} ${CLASSES[myResult.className].name}) ${myResult.won ? 'derrotou' : 'não conseguiu derrotar'} ${getChallengeBossInfo(myResult.bossId).label}</p>
    <p>⏱️ Tempo: ${formatTime(myResult.timeMs)} · 💥 Dano total: ${myResult.damage}</p>
  `;
  document.getElementById('challenge-share-code').value = encodeResultCode(myResult);
  document.getElementById('import-result-input').value = '';
  renderChallengeLeaderboard(challengeId);
}

function renderChallengeLeaderboard(challengeId) {
  const results = getChallengeResults(challengeId);
  const ranked = rankChallengeResults(results);
  const el = document.getElementById('challenge-leaderboard');
  el.innerHTML = '';
  const verdictEl = document.getElementById('challenge-result-verdict');
  if (ranked.length === 0) {
    el.innerHTML = '<p class="dim">Nenhum resultado registrado ainda.</p>';
    verdictEl.textContent = '';
    return;
  }
  ranked.forEach((r, i) => {
    const row = document.createElement('div');
    row.className = 'leaderboard-row' + (i === 0 ? ' winner' : '');
    row.innerHTML = `<span>${i === 0 ? '👑 ' : ''}${r.playerName} (${CLASSES[r.className].emoji})</span><span>${r.won ? 'Venceu · ' + formatTime(r.timeMs) : 'Não venceu'} · ${r.damage} dano</span>`;
    el.appendChild(row);
  });
  verdictEl.textContent = ranked.length >= 2 ? `🏆 Vencedor atual: ${ranked[0].playerName}!` : 'Aguardando o resultado do seu amigo...';
}

function copyResultCode() {
  const code = document.getElementById('challenge-share-code').value;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(code).then(() => showToast('Código copiado!'));
  }
}

function shareResultCode() {
  const code = document.getElementById('challenge-share-code').value;
  const text = `Meu resultado no desafio Ashbound! Cole este código no jogo para comparar comigo:\n${code}`;
  if (navigator.share) {
    navigator.share({ title: 'Resultado Ashbound', text }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => showToast('Resultado copiado!'));
  }
}

function importOpponentResult() {
  const code = document.getElementById('import-result-input').value;
  const obj = decodeResultCode(code);
  if (!obj) { showToast('Código inválido.'); return; }
  if (obj.challengeId !== currentChallengeId) { showToast('Esse código é de outro desafio.'); return; }
  saveChallengeResult(obj);
  renderChallengeLeaderboard(currentChallengeId);
  document.getElementById('import-result-input').value = '';
  showToast('Resultado do amigo adicionado!');
}

/* ---------- Final ---------- */

function renderEnding() {
  document.getElementById('ending-text').textContent = `Parabéns, ${hero.name}! Você completou sua jornada como ${CLASSES[hero.className].name} e salvou o reino de Ashbound das trevas.`;
  document.getElementById('ending-stats').innerHTML = `<p>Nível final: ${hero.level}</p><p>Ouro acumulado: ${hero.gold} 🪙</p>`;
}

function endingBackToTitle() {
  showScreen('screen-title');
  renderTitle();
}

/* ---------- Modal de menu ---------- */

function openMenu() {
  document.getElementById('modal-menu').classList.add('open');
}
function closeMenu() {
  document.getElementById('modal-menu').classList.remove('open');
}
function menuSaveGame() {
  if (hero) { saveGame(); showToast('Jogo salvo!'); }
  closeMenu();
}
function menuBackToTitle() {
  closeMenu();
  showScreen('screen-title');
  renderTitle();
}
