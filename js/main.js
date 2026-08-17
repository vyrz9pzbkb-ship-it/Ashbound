/* ============================================================
   ASHBOUND — main.js
   Inicialização, roteamento de link de desafio e conexão dos
   elementos estáticos da interface aos handlers em ui.js.
   ============================================================ */

function wireStaticEvents() {
  document.getElementById('btn-new-journey').addEventListener('click', () => {
    if (hasSave()) {
      if (!confirm('Já existe uma jornada salva. Começar uma nova jornada vai substituí-la. Deseja continuar?')) return;
    }
    renderCreate();
  });
  document.getElementById('btn-continue').addEventListener('click', continueGame);
  document.getElementById('btn-challenge-friend').addEventListener('click', () => renderChallengeMenu(null));

  document.getElementById('hero-name-input').addEventListener('input', updateStartJourneyState);
  document.getElementById('btn-start-journey').addEventListener('click', confirmStartJourney);
  document.getElementById('btn-back-from-create').addEventListener('click', renderTitle);

  document.getElementById('topbar-menu-btn').addEventListener('click', openMenu);
  document.getElementById('topbar-status-btn').addEventListener('click', renderStatus);
  document.getElementById('modal-status-close').addEventListener('click', closeStatus);
  document.getElementById('modal-menu-close').addEventListener('click', closeMenu);
  document.getElementById('menu-save-btn').addEventListener('click', menuSaveGame);
  document.getElementById('menu-title-btn').addEventListener('click', menuBackToTitle);

  document.getElementById('btn-attack').addEventListener('click', doPlayerAttack);
  document.getElementById('btn-skill').addEventListener('click', doPlayerSkill);
  document.getElementById('btn-item').addEventListener('click', toggleItemMenu);
  document.getElementById('btn-flee').addEventListener('click', doPlayerFlee);
  document.getElementById('btn-giveup').addEventListener('click', playerGiveUp);
  document.getElementById('battle-item-menu-close').addEventListener('click', closeItemMenu);

  document.getElementById('btn-challenge-back').addEventListener('click', renderTitle);
  document.getElementById('challenge-name-input').addEventListener('input', updateChallengeActionState);
  document.getElementById('btn-challenge-action').addEventListener('click', challengeAction);
  document.getElementById('btn-share-challenge-link').addEventListener('click', shareChallengeLink);
  document.getElementById('btn-fight-created-challenge').addEventListener('click', startCreatedChallengeBattle);

  document.getElementById('btn-copy-result-code').addEventListener('click', copyResultCode);
  document.getElementById('btn-share-result-code').addEventListener('click', shareResultCode);
  document.getElementById('btn-import-result').addEventListener('click', importOpponentResult);
  document.getElementById('btn-challenge-result-menu').addEventListener('click', endingBackToTitle);

  document.getElementById('btn-ending-title').addEventListener('click', endingBackToTitle);
}

function init() {
  wireStaticEvents();
  const challenge = parseChallengeFromUrl();
  if (challenge) {
    renderChallengeMenu(challenge);
  } else {
    renderTitle();
  }
}

document.addEventListener('DOMContentLoaded', init);
