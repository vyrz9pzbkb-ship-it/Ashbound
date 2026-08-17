/* ============================================================
   ASHBOUND — story.js
   Navegação pela história: nós de texto, escolhas, batalhas e
   transição entre capítulos / vila.
   ============================================================ */

let pendingChapterAdvance = null; // guarda o nó 'end' enquanto o jogador está na vila

function currentChapter() {
  return STORY.chapters[hero.story.chapterIndex];
}

function currentNode() {
  return currentChapter().nodes[hero.story.node];
}

function startNewGame(name, className) {
  hero = createHero(name, className);
  saveGame();
  renderCurrentNode();
}

function continueGame() {
  if (!loadGame()) return false;
  renderCurrentNode();
  return true;
}

function goToNode(nodeId) {
  hero.story.node = nodeId;
  saveGame();
  renderCurrentNode();
}

function renderCurrentNode() {
  const node = currentNode();
  if (!node) return;

  if (node.type === 'text') {
    showScreen('screen-story');
    renderStoryNode(node);
  } else if (node.type === 'battle') {
    showScreen('screen-battle');
    startBattle({
      heroObj: hero,
      enemyId: node.enemyId,
      mode: 'story',
      allowFlee: !node.isBoss
    });
  } else if (node.type === 'end') {
    showScreen('screen-story');
    renderChapterEnd(node, currentChapter());
  }
}

/* Chamado pela UI quando o jogador termina uma batalha da campanha */
function storyBattleFinished(payload) {
  if (payload.result === 'victory') {
    renderBattleResult(payload, () => {
      const node = currentNode();
      goToNode(node.next);
    });
  } else {
    // derrota ou fuga: manda para a vila para se recuperar/comprar itens
    renderBattleResult(payload, () => {
      goVillage(null);
    });
  }
}

function goVillage(afterNode) {
  pendingChapterAdvance = afterNode;
  showScreen('screen-village');
  renderVillage(afterNode);
}

function villageContinue() {
  const afterNode = pendingChapterAdvance;
  pendingChapterAdvance = null;
  if (afterNode) {
    if (afterNode.isFinal) {
      showEnding();
      return;
    }
    hero.story.chapterIndex = afterNode.nextChapter;
    hero.story.node = STORY.chapters[afterNode.nextChapter].startNode;
    saveGame();
  }
  renderCurrentNode();
}

function showEnding() {
  showScreen('screen-ending');
  renderEnding();
}
