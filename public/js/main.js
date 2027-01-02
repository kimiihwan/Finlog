// Initialize App
async function initApp() {
  initColorTheme();
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  state.selectedMonth = currentYM;
  state.pickerYear = now.getFullYear();

  setCustomDatetimeValue(getCurrentLocalDatetime());
  initCustomSelects();
  initCustomDatePickers();
  initKoreanDefaultInput();
  if (typeof initHelpTooltips === 'function') initHelpTooltips();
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

    if (activeSession.step === 'home' || activeSession.step === 'user-select') {
      saveAuthSession('home', state.currentUser);
      openHomeScreen();
    } else if (activeSession.step === 'inbox') {
      saveAuthSession('inbox', state.currentUser);
      setActiveShell('app');
      if (typeof openInboxView === 'function') {
        openInboxView();
      }
      syncHeaderUserBadge();
    } else {
      saveAuthSession('app', state.currentUser);
      setActiveShell('app');
    }
  } else {
    setActiveShell('gate');
    setTimeout(() => {
      const qInput = document.getElementById('quizAnswerInput');
      if (qInput) qInput.focus();
    }, 50);
  }

  try {
    const db = await apiCall(`/api/state?user=${encodeURIComponent(state.currentUser)}`);
    applyServerState(db);
  } catch (err) {
    state.homeDataError = err?.message || '데이터를 불러오지 못했습니다.';
    if (document.body.classList.contains('is-home-view') && typeof renderHomeDashboard === 'function') {
      renderHomeDashboard();
    }
    showToast(err.message);
  }
}



document.addEventListener('DOMContentLoaded', initApp);
