let wrongQuizCount = 0;

// Session Persistence & 30-Minute Inactivity Auto-Lock
const AUTH_STORAGE_KEY = 'finlog_auth_session_v1';
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
let lastActivityWriteTs = 0;

function readAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.unlocked) return null;
    const elapsed = Date.now() - Number(parsed.lastActiveAt || 0);
    if (elapsed >= INACTIVITY_TIMEOUT_MS) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveAuthSession(step = 'app', userKey = state.currentUser) {
  try {
    const cleanUser = typeof userKey === 'string' && userKey.trim() ? userKey.trim() : 'heehwan';
    const nowTs = Date.now();
    lastActivityWriteTs = nowTs;
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        unlocked: true,
        step,
        user: cleanUser,
        lastActiveAt: nowTs
      })
    );
  } catch {
    // ignore storage errors
  }
}

function clearAuthSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function touchUserActivity() {
  const nowTs = Date.now();
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.unlocked) return;

    if (nowTs - Number(parsed.lastActiveAt || 0) >= INACTIVITY_TIMEOUT_MS) {
      lockToQuizGate();
      showToast('30분 동안 행동이 없어 자동으로 잠금 화면으로 전환되었습니다.');
      return;
    }

    if (nowTs - lastActivityWriteTs >= 4000) {
      lastActivityWriteTs = nowTs;
      parsed.lastActiveAt = nowTs;
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {
    // ignore
  }
}

function initInactivityAutoLock() {
  const activityEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'mousemove'];
  activityEvents.forEach((evt) => {
    window.addEventListener(evt, touchUserActivity, { passive: true });
  });

  const checkInactivityExpired = () => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.unlocked) return;
      if (Date.now() - Number(parsed.lastActiveAt || 0) >= INACTIVITY_TIMEOUT_MS) {
        lockToQuizGate();
        showToast('30분 동안 행동이 없어 자동으로 잠금 화면으로 전환되었습니다.');
      }
    } catch {
      // ignore
    }
  };

  setInterval(checkInactivityExpired, 10000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkInactivityExpired();
    }
  });
}

function spawnQuizFloatingEmojis(emojiList) {
  for (let i = 0; i < 10; i++) {
    const el = document.createElement('div');
    el.className = 'floating-quiz-emoji';
    el.textContent = emojiList[i % emojiList.length];
    const randX = Math.floor(window.innerWidth * 0.25 + Math.random() * window.innerWidth * 0.5);
    const randY = Math.floor(window.innerHeight * 0.35 + Math.random() * window.innerHeight * 0.3);
    el.style.left = `${randX}px`;
    el.style.top = `${randY}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
}

function applyActiveLedgerTheme() {
  const isHome = Boolean(document.body?.classList.contains('is-home-view'));
  const isInbox = !isHome && Boolean(document.body?.classList.contains('is-inbox-view'));
  const hex = isHome
    ? '#4f46e5'
    : isInbox
    ? '#059669'
    : typeof getCurrentUserAccentHex === 'function'
    ? getCurrentUserAccentHex()
    : '#4f46e5';
  const isDark = typeof isDarkModeActive === 'function' ? isDarkModeActive() : false;
  const pal = computeLedgerPalette(hex, isDark);
  const s = document.body?.style;
  if (!s) return;
  s.setProperty('--user-accent', pal.accent);
  s.setProperty('--user-accent-hover', pal.hover);
  s.setProperty('--user-accent-text', pal.text);
  s.setProperty('--user-accent-soft', pal.soft);
  s.setProperty('--user-accent-border', pal.border);
  s.setProperty('--user-accent-glow', pal.glow);
  s.setProperty('--user-ambient-1', pal.ambient1);
  s.setProperty('--user-ambient-2', pal.ambient2);
}

function closeAllOverlaysForAuthTransition() {
  if (typeof closeConfirmModal === 'function') {
    closeConfirmModal(false);
  }
  document.querySelectorAll('.modal-backdrop').forEach((el) => {
    el.classList.add('hidden');
  });
  if (typeof closeHeaderUserPopover === 'function') {
    closeHeaderUserPopover();
  }
  if (typeof closeMonthPopover === 'function') {
    closeMonthPopover();
  }
  if (typeof closeDtPopover === 'function') {
    closeDtPopover();
  }
  if (typeof closeAllCustomSelects === 'function') {
    closeAllCustomSelects();
  }
  if (typeof closeCustomDatePicker === 'function') {
    closeCustomDatePicker();
  }
  if (typeof hideExpTitleSuggestions === 'function') {
    hideExpTitleSuggestions();
  }
  if (typeof state !== 'undefined') {
    state.editingInboxItemId = '';
    state.editingSubCat = null;
  }
  document.body.classList.remove('is-inbox-view');
}

function setActiveShell(target) {
  const gate = document.getElementById('landingGate');
  const home = document.getElementById('homeShell');
  const shell = document.getElementById('appShell');

  if (gate) {
    gate.classList.toggle('hidden', target !== 'gate');
    if (target === 'gate') gate.classList.remove('unlocking');
  }
  if (home) {
    home.classList.toggle('hidden', target !== 'home');
    if (target === 'home') home.classList.remove('unlocking');
  }
  if (shell) {
    shell.classList.toggle('hidden', target !== 'app');
  }
  document.body.classList.toggle('is-home-view', target === 'home');
  if (target === 'home') {
    document.body.dataset.userTheme = 'home';
  }
  applyActiveLedgerTheme();
}

function renderUserSelectionCounts() {
  if (typeof renderHomeDashboard === 'function') {
    renderHomeDashboard();
  }
}

window.openBanksaladFromLanding = function () {
  const ledgers = getLedgersList();
  const hasValidUser = ledgers.some((l) => l.id === state.currentUser);
  if (!hasValidUser) {
    state.currentUser = ledgers[0]?.id || 'heehwan';
  }
  if (typeof recomputeActiveProfileData === 'function') {
    recomputeActiveProfileData();
  }

  const gate = document.getElementById('landingGate');
  const home = document.getElementById('homeShell');
  const outgoing =
    home && !home.classList.contains('hidden')
      ? home
      : gate && !gate.classList.contains('hidden')
      ? gate
      : null;

  const finishEnterBanksalad = () => {
    setActiveShell('app');
    if (typeof openInboxView === 'function') {
      openInboxView();
    }
    syncHeaderUserBadge();
    window.scrollTo({ top: 0, behavior: 'auto' });
    showToast('뱅크샐러드 가계부로 입장했습니다.');
  };

  if (outgoing) {
    outgoing.classList.add('unlocking');
    setTimeout(() => {
      outgoing.classList.remove('unlocking');
      finishEnterBanksalad();
    }, 180);
  } else {
    finishEnterBanksalad();
  }
};

function syncHeaderUserBadge() {
  const u = state.currentUser || 'heehwan';
  const isAll = typeof isAllLedgersMode === 'function' && isAllLedgersMode(u);
  const ledger = isAll ? null : getLedgerById(u);
  const label = isAll ? '전체 합산' : ledger?.name || getLedgerLabel(u);
  const ledgers = getLedgersList();
  const isInbox = document.body.classList.contains('is-inbox-view');

  document.body.dataset.userTheme = isAll ? 'all' : u;
  applyActiveLedgerTheme();

  const pill = document.getElementById('headerUserSwitchBtn');
  const iconEl = document.getElementById('headerUserIcon');
  const nameEl = document.getElementById('headerUserNameLabel');
  if (pill) {
    pill.classList.toggle('is-banksalad', isInbox);
    pill.classList.toggle('is-all-ledgers', !isInbox && isAll);
    pill.title = isInbox
      ? '뱅크샐러드 가계부 · 클릭하여 가계부 빠른 전환'
      : `${label} · 클릭하여 가계부 빠른 전환`;
  }
  if (iconEl) {
    iconEl.innerHTML = isInbox
      ? ACTION_SVGS.banksalad
      : isAll
      ? ACTION_SVGS.layers
      : getLedgerIconSvg(ledger?.iconKey);
  }
  if (nameEl) {
    nameEl.textContent = isInbox ? '뱅크샐러드' : label;
    nameEl.title = isInbox ? '뱅크샐러드 가계부' : label;
  }

  const allTipEl = document.getElementById('headerAllLedgersHelpTip');
  const ledgerNames = ledgers.map((l) => l.name).filter(Boolean).join('·');
  const allTipText = ledgerNames
    ? `${ledgerNames} 가계부를 모두 합산해 표시 중입니다. 개별 거래·계좌·목표는 가계부를 지정해 관리합니다.`
    : '등록된 모든 가계부를 합산해 표시 중입니다.';
  if (allTipEl) {
    allTipEl.classList.toggle('hidden', isInbox || !isAll);
    allTipEl.setAttribute('data-help', allTipText);
  }

  const donutTipEl = document.getElementById('donutHeroHelpTip');
  if (donutTipEl) {
    donutTipEl.setAttribute(
      'data-help',
      isAll && ledgerNames
        ? `${ledgerNames} 가계부를 합산한 거래 요약입니다.`
        : '선택 월의 수입·지출·저축 요약입니다.'
    );
  }

  const settingsMeta = document.getElementById('settingsLedgerCountMeta');
  if (settingsMeta) {
    settingsMeta.textContent = `${ledgers.length}개`;
  }

  renderHeaderUserPopover();
  if (typeof syncExpenseModalLedgerBadge === 'function') {
    syncExpenseModalLedgerBadge();
  }
}

function renderHeaderUserPopover() {
  const listEl = document.getElementById('headerUserPopoverList');
  if (!listEl) return;
  const counts = state.profileCounts || {};
  const ledgers = getLedgersList();
  const isDark = typeof isDarkModeActive === 'function' ? isDarkModeActive() : false;
  const isInbox = document.body.classList.contains('is-inbox-view');
  const defaultLedgers = ledgers.filter((l) => l.isDefault);
  const customLedgers = ledgers.filter((l) => !l.isDefault);

  const buildItemHtml = (ledger) => {
    const isCurrent = !isInbox && state.currentUser === ledger.id;
    const pal = computeLedgerPalette(ledger.color, isDark);
    const typeMeta = LEDGER_TYPE_META[ledger.type] || LEDGER_TYPE_META.purpose;
    const info = counts[ledger.id];
    const desc = (ledger.description || '').trim();
    const assets = Number(info?.assets || 0);
    const statStr = assets > 0 ? `계좌 ${assets}` : '';
    const metaTxt = [desc, statStr].filter(Boolean).join(' · ') || '가계부';

    return `
      <button
        type="button"
        class="user-popover-item ${isCurrent ? 'active' : ''}"
        style="--ledger-accent:${pal.accent}; --ledger-text:${pal.text}; --ledger-soft:${pal.soft}; --ledger-border:${pal.border};"
        onclick="quickSwitchFinlogUser('${escapeJsArg(ledger.id)}')"
      >
        <span class="user-popover-left">
          <span class="user-popover-dot" style="background:${pal.soft}; color:${pal.text}; border-color:${pal.border};">
            ${getLedgerIconSvg(ledger.iconKey)}
          </span>
          <span class="user-popover-texts">
            <span class="user-popover-title-row">
              <strong>${escapeHtml(ledger.name)}</strong>
              <span class="user-popover-type-badge">${escapeHtml(typeMeta.label)}</span>
            </span>
            <small>${escapeHtml(metaTxt)}</small>
          </span>
        </span>
        ${isCurrent ? CHECK_OPT_SVG : ''}
      </button>
    `;
  };

  const isAllCurrent = !isInbox && typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const allPal = computeLedgerPalette('#4f46e5', isDark);
  const allCountMeta = `${ledgers.length}개 가계부 통합`;

  let html = `
    <div class="user-popover-group-label">통합</div>
    <button
      type="button"
      class="user-popover-item user-popover-item-all ${isAllCurrent ? 'active' : ''}"
      style="--ledger-accent:${allPal.accent}; --ledger-text:${allPal.text}; --ledger-soft:${allPal.soft}; --ledger-border:${allPal.border};"
      onclick="quickSwitchFinlogUser('${ALL_LEDGERS_KEY}')"
    >
      <span class="user-popover-left">
        <span class="user-popover-dot is-all-dot" style="background:${allPal.soft}; color:${allPal.text}; border-color:${allPal.border};">
          ${ACTION_SVGS.layers}
        </span>
        <span class="user-popover-texts">
          <span class="user-popover-title-row">
            <strong>전체 합산</strong>
            <span class="user-popover-type-badge">통합</span>
          </span>
          <small>${escapeHtml(allCountMeta)}</small>
        </span>
      </span>
      ${isAllCurrent ? CHECK_OPT_SVG : ''}
    </button>
    <div class="user-popover-divider"></div>
  `;
  if (defaultLedgers.length > 0) {
    html += `<div class="user-popover-group-label">기본</div>`;
    html += defaultLedgers.map(buildItemHtml).join('');
  }
  if (customLedgers.length > 0) {
    html += `<div class="user-popover-group-label">목적별</div>`;
    html += customLedgers.map(buildItemHtml).join('');
  }

  const isCountLoaded =
    Boolean(state.inboxData) || (Array.isArray(state.ledgers) && state.ledgers.length > 0);
  const pendingCount = Number(state.inboxData?.counts?.pending ?? state.inboxPendingCount ?? 0);
  const hasInboxCounts = Boolean(state.inboxData?.counts);
  const totalCount = hasInboxCounts
    ? Number(state.inboxData.counts.total ?? (pendingCount + Number(state.inboxData.counts.confirmed || 0) + Number(state.inboxData.counts.excluded || 0)))
    : null;
  const banksaladMeta = !isCountLoaded
    ? '연동됨'
    : pendingCount > 0
    ? '검수 대기'
    : totalCount === 0
    ? '내역 없음'
    : totalCount === null
    ? '연동됨'
    : '모두 확정됨';

  html += `
    <div class="user-popover-divider"></div>
    <div class="user-popover-group-label">연동</div>
    <button
      type="button"
      class="user-popover-item user-popover-item-banksalad ${isInbox ? 'active' : ''}"
      onclick="quickSwitchToBanksalad()"
    >
      <span class="user-popover-left">
        <span class="user-popover-dot banksalad-dot">
          ${ACTION_SVGS.banksalad}
        </span>
        <span class="user-popover-texts">
          <span class="user-popover-title-row">
            <strong>뱅크샐러드 가계부</strong>
            <span class="user-popover-type-badge banksalad-badge">연동</span>
          </span>
          <small>${escapeHtml(banksaladMeta)}</small>
        </span>
      </span>
      ${isInbox ? CHECK_OPT_SVG : ''}
    </button>
  `;
  listEl.innerHTML = html;
  const totalPopoverItems = ledgers.length + 2;
  const isWideGrid = totalPopoverItems >= 7;
  listEl.classList.toggle('is-wide-grid', isWideGrid);
  const popEl = document.getElementById('headerUserPopover');
  if (popEl) {
    popEl.classList.toggle('is-wide-grid', isWideGrid);
  }
}

function toggleHeaderUserPopover(forceOpen) {
  const pop = document.getElementById('headerUserPopover');
  const btn = document.getElementById('headerUserSwitchBtn');
  if (!pop || !btn) return;
  const isOpening = forceOpen !== undefined ? forceOpen : pop.classList.contains('hidden');
  if (isOpening) {
    if (typeof closeMonthPopover === 'function') closeMonthPopover();
    if (typeof closeAllCustomSelects === 'function') closeAllCustomSelects();
    if (typeof closeCustomDatePicker === 'function') closeCustomDatePicker();
    renderHeaderUserPopover();
    pop.classList.remove('hidden');
    btn.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
  } else {
    closeHeaderUserPopover();
  }
}

function closeHeaderUserPopover() {
  const pop = document.getElementById('headerUserPopover');
  const btn = document.getElementById('headerUserSwitchBtn');
  if (pop) pop.classList.add('hidden');
  if (btn) {
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
}

window.quickSwitchToBanksalad = function () {
  closeHeaderUserPopover();
  if (!document.body.classList.contains('is-inbox-view') && typeof openInboxView === 'function') {
    openInboxView();
  }
};

window.quickSwitchFinlogUser = async function (userKey) {
  closeHeaderUserPopover();
  const isInbox = document.body.classList.contains('is-inbox-view');
  if (userKey === state.currentUser) {
    if (isInbox) {
      if (typeof switchTab === 'function') {
        switchTab('tab-expenses');
      } else {
        document.body.classList.remove('is-inbox-view');
      }
      saveAuthSession('app', userKey);
      syncHeaderUserBadge();
      renderHeaderUserPopover();
    }
    return;
  }
  if (isInbox) {
    document.body.classList.remove('is-inbox-view');
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === 'tab-expenses');
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === 'tab-expenses');
    });
  }
  await window.selectFinlogUser(userKey);
};


function lockToQuizGate() {
  clearAuthSession();
  closeAllOverlaysForAuthTransition();

  const card = document.getElementById('landingCard');
  const reactBox = document.getElementById('quizReactionBox');
  const input = document.getElementById('quizAnswerInput');
  const quizStep = document.getElementById('quizStepView');

  if (card) card.classList.remove('wrong-alert', 'correct-success');
  if (reactBox) reactBox.classList.add('hidden');
  if (quizStep) quizStep.classList.remove('hidden');

  const potLeft = document.getElementById('potLeftEmoji');
  const potRight = document.getElementById('potRightEmoji');
  const bubble = document.getElementById('quizStatusBubble');
  if (potLeft) potLeft.textContent = '🪴';
  if (potRight) potRight.textContent = '🌵';
  if (bubble) bubble.textContent = '암호를 대라닝겐 👀';
  if (input) input.value = '';

  setActiveShell('gate');
  setTimeout(() => {
    if (input) input.focus();
  }, 50);
}

function openHomeScreen() {
  closeAllOverlaysForAuthTransition();
  state.homeMonth = getCurrentYearMonth();
  saveAuthSession('home', state.currentUser);
  setActiveShell('home');
  if (typeof renderHomeDashboard === 'function') {
    renderHomeDashboard();
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function openUserSelectionScreen() {
  openHomeScreen();
}

window.selectFinlogUser = async function (userKey, options = {}) {
  const validKey = typeof userKey === 'string' && userKey.trim() ? userKey.trim() : 'heehwan';
  const targetTab =
    options && typeof options.tab === 'string' && options.tab.trim() ? options.tab.trim() : '';
  const targetMonth =
    options && typeof options.month === 'string' && /^\d{4}-\d{2}$/.test(options.month)
      ? options.month
      : '';

  const wasInbox = document.body.classList.contains('is-inbox-view');
  if (wasInbox || targetTab) {
    const nextTab = targetTab || 'tab-expenses';
    document.body.classList.remove('is-inbox-view');
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === nextTab);
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === nextTab);
    });
  }

  state.currentUser = validKey;
  state.selectedAccountFilter = 'ALL';
  state.filterTxType = 'ALL';
  state.filterPaymentMethod = 'ALL';
  state.previewCurrentMonthReport = false;
  const filterCat1El = document.getElementById('filterCategory1');
  if (filterCat1El) filterCat1El.value = 'ALL';
  const filterCat2El = document.getElementById('filterCategory2');
  if (filterCat2El) filterCat2El.value = 'ALL';
  const filterPmEl = document.getElementById('filterPaymentMethod');
  if (filterPmEl) filterPmEl.value = 'ALL';
  const searchExpEl = document.getElementById('searchExpenseInput');
  if (searchExpEl) searchExpEl.value = '';
  document.querySelectorAll('#txTypeFilterBar [data-tx-filter]').forEach((b) => {
    b.classList.toggle('active', b.dataset.txFilter === 'ALL');
  });
  if (targetMonth) {
    state.selectedMonth = targetMonth;
  }
  if (typeof saveAuthSession === 'function') {
    saveAuthSession('app', validKey);
  }

  try {
    const db = await apiCall(`/api/state?user=${encodeURIComponent(validKey)}`);
    const gate = document.getElementById('landingGate');
    const home = document.getElementById('homeShell');
    const outgoing =
      home && !home.classList.contains('hidden')
        ? home
        : gate && !gate.classList.contains('hidden')
        ? gate
        : null;
    const resolvedKey = db.user || validKey;
    const ledgerName = getLedgerLabel(resolvedKey);

    if (outgoing) {
      outgoing.classList.add('unlocking');
      setTimeout(() => {
        outgoing.classList.remove('unlocking');
        setActiveShell('app');
        applyServerState(db);
        window.scrollTo({ top: 0, behavior: 'auto' });
        showToast(`'${ledgerName}' 가계부로 입장했습니다.`);
      }, 180);
    } else {
      setActiveShell('app');
      applyServerState(db);
      showToast(`'${ledgerName}' 가계부로 전환했습니다.`);
    }
  } catch (err) {
    showToast(err.message);
  }
};

function handleQuizGateSubmit(e) {
  e.preventDefault();
  const input = document.getElementById('quizAnswerInput');
  const rawAnswer = (input.value || '').trim();
  const normalized = rawAnswer.replace(/\s+/g, '');

  const card = document.getElementById('landingCard');
  const reactBox = document.getElementById('quizReactionBox');
  const reactTitle = document.getElementById('quizReactionTitle');
  const reactSub = document.getElementById('quizReactionSub');
  const potLeft = document.getElementById('potLeftEmoji');
  const potRight = document.getElementById('potRightEmoji');
  const bubble = document.getElementById('quizStatusBubble');

  if (rawAnswer === '희망이와 절망이' || normalized === '희망이와절망이') {
    saveAuthSession('home', state.currentUser);
    card.classList.remove('wrong-alert');
    card.classList.add('correct-success');
    potLeft.textContent = '🌱';
    potRight.textContent = '🪴';
    bubble.textContent = '🎉 주인님 인증 완료!';

    reactBox.classList.remove('hidden', 'wrong');
    reactBox.classList.add('correct');
    reactTitle.textContent = '정답!! 어서오세요 주인님 🌱✨';
    reactSub.textContent = '우리 가계 홈으로 이동합니다!';

    spawnQuizFloatingEmojis(['🎉', '✨', '🌱', '🪴', '💖', '💰']);

    setTimeout(() => {
      const gate = document.getElementById('landingGate');
      if (gate) gate.classList.add('unlocking');
      setTimeout(() => {
        openHomeScreen();
      }, 280);
    }, 360);
  } else {
    wrongQuizCount += 1;
    card.classList.remove('wrong-alert', 'correct-success');
    void card.offsetWidth;
    card.classList.add('wrong-alert');

    const wittySubs = [
      '삐빅— 침입자 감지!! 스투키 이름도 모르다니 수상해! 🕵️‍♂️🚨',
      '스투키 두 그루가 가시를 세우고 노려보고 있습니다... 😒🌵🪴',
      '주인님 사칭 금지!! 진짜 주인님만 들어올 수 있다구요! 😤💦',
      `벌써 ${wrongQuizCount}번째 오답!! 진짜 주인님을 모셔오세요! 🚓🚨`
    ];
    const emojiPairs = [
      ['🤨', '🌵'],
      ['😤', '🪴'],
      ['🚨', '🕵️‍♂️'],
      ['⚡', '👀']
    ];
    const pair = emojiPairs[(wrongQuizCount - 1) % emojiPairs.length];
    potLeft.textContent = pair[0];
    potRight.textContent = pair[1];
    bubble.textContent = '🚨 삐빅! 침입자 경보!!';

    reactBox.classList.remove('hidden', 'correct');
    reactBox.classList.add('wrong');
    reactTitle.textContent = '너는 누구냐!!! 🤨🚨';
    reactSub.textContent = wittySubs[(wrongQuizCount - 1) % wittySubs.length];

    spawnQuizFloatingEmojis(['🚨', '⚡', '💢', '🤨', '🌵', '🚫']);
    input.select();
  }
}
