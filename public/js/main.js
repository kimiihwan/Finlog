// Initialize App
async function initApp() {
  initColorTheme();
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  state.selectedMonth = currentYM;
  state.pickerYear = now.getFullYear();

  setCustomDatetimeValue(getCurrentLocalDatetime());
  initCustomSelects();
  initKoreanDefaultInput();
  initInactivityAutoLock();
  bindEvents();

  // Restore active session if unlocked within the last 30 minutes
  const activeSession = readAuthSession();
  if (activeSession) {
    state.currentUser =
      activeSession.user && typeof activeSession.user === 'string' && activeSession.user.trim()
        ? activeSession.user.trim()
        : 'heehwan';
    syncHeaderUserBadge();

    if (activeSession.step === 'user-select') {
      saveAuthSession('user-select', state.currentUser);
      openUserSelectionScreen();
    } else if (activeSession.step === 'inbox') {
      saveAuthSession('inbox', state.currentUser);
      const gate = document.getElementById('landingGate');
      const shell = document.getElementById('appShell');
      if (gate) gate.classList.add('hidden');
      if (shell) shell.classList.remove('hidden');
      if (typeof openInboxView === 'function') {
        openInboxView();
      }
      syncHeaderUserBadge();
    } else {
      saveAuthSession('app', state.currentUser);
      const gate = document.getElementById('landingGate');
      const shell = document.getElementById('appShell');
      if (gate) gate.classList.add('hidden');
      if (shell) shell.classList.remove('hidden');
    }
  } else {
    setTimeout(() => {
      const qInput = document.getElementById('quizAnswerInput');
      if (qInput) qInput.focus();
    }, 50);
  }

  try {
    const db = await apiCall(`/api/state?user=${encodeURIComponent(state.currentUser)}`);
    applyServerState(db);
  } catch (err) {
    showToast(err.message);
  }
}



document.addEventListener('DOMContentLoaded', initApp);
