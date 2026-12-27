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
  const isInbox = Boolean(document.body?.classList.contains('is-inbox-view'));
  const hex = isInbox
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

function buildLedgerMetaSummary(ledger, info) {
  const desc = (ledger.description || '').trim();
  const assets = Number(info?.assets || 0);
  const expenses = Number(info?.expenses || 0);
  const statParts = [];
  if (assets > 0) statParts.push(`계좌 ${assets}`);
  if (expenses > 0) statParts.push(`지출 ${expenses}`);
  const statStr = statParts.length > 0 ? statParts.join(' · ') : '내역 없음';
  return desc ? `${desc} · ${statStr}` : statStr;
}

function renderUserSelectionCounts() {
  const grid = document.getElementById('ledgerSelectGrid');
  if (!grid) return;

  const counts = state.profileCounts || {};
  const ledgers = getLedgersList();
  const isDark = typeof isDarkModeActive === 'function' ? isDarkModeActive() : false;
  const defaultLedgers = ledgers.filter((l) => l.isDefault);
  const customLedgers = ledgers.filter((l) => !l.isDefault);

  const buildCardHtml = (ledger) => {
    const pal = computeLedgerPalette(ledger.color, isDark);
    const typeMeta = LEDGER_TYPE_META[ledger.type] || LEDGER_TYPE_META.purpose;
    const info = counts[ledger.id];
    const metaText = buildLedgerMetaSummary(ledger, info);
    const isCurrent = state.currentUser === ledger.id;

    return `
      <button
        type="button"
        class="user-profile-card ${isCurrent ? 'is-active' : ''}"
        style="--ledger-accent:${pal.accent}; --ledger-text:${pal.text}; --ledger-soft:${pal.soft}; --ledger-border:${pal.border}; --ledger-glow:${pal.glow};"
        onclick="selectFinlogUser('${escapeJsArg(ledger.id)}')"
      >
        <div class="user-profile-avatar">
          ${getLedgerIconSvg(ledger.iconKey)}
        </div>
        <div class="user-profile-info">
          <div class="user-profile-name-row">
            <strong class="user-profile-name">${escapeHtml(ledger.name)}</strong>
            <span class="user-profile-tag">${escapeHtml(typeMeta.label)}</span>
          </div>
          <span class="user-profile-meta">${escapeHtml(metaText)}</span>
        </div>
        <span class="user-profile-arrow">${ACTION_SVGS.chevronRight}</span>
      </button>
    `;
  };

  let html = '';
  if (defaultLedgers.length > 0) {
    html += `<div class="ledger-group-label">기본 가계부</div>`;
    html += defaultLedgers.map(buildCardHtml).join('');
  }
  if (customLedgers.length > 0) {
    html += `<div class="ledger-group-label">목적별 가계부</div>`;
    html += customLedgers.map(buildCardHtml).join('');
  }
  grid.innerHTML = html;

  let extSection = document.getElementById('externalLedgerSelectSection');
  if (!extSection && grid.parentElement) {
    extSection = document.createElement('div');
    extSection.id = 'externalLedgerSelectSection';
    extSection.className = 'user-select-external-section';
    grid.insertAdjacentElement('afterend', extSection);
  }
  if (extSection) {
    const isCountLoaded =
      Boolean(state.inboxData) || (Array.isArray(state.ledgers) && state.ledgers.length > 0);
    const pendingCount = Number(state.inboxData?.counts?.pending ?? state.inboxPendingCount ?? 0);
    const countBadgeText = !isCountLoaded
      ? '연동됨'
      : pendingCount > 0
      ? `미확정 ${pendingCount}건`
      : '모두 확정됨';
    const countBadgeClass = !isCountLoaded
      ? 'is-neutral'
      : pendingCount > 0
      ? 'has-pending'
      : 'is-done';

    extSection.innerHTML = `
      <div class="user-select-section-label">연동 가계부</div>
      <div class="user-select-external-grid">
        <button
          type="button"
          class="user-select-card user-select-card-banksalad"
          onclick="openBanksaladFromLanding()"
        >
          <div class="user-profile-avatar banksalad-avatar">
            ${ACTION_SVGS.banksalad}
          </div>
          <div class="user-profile-info">
            <div class="user-profile-name-row">
              <strong class="user-profile-name">뱅크샐러드 가계부</strong>
              <span class="user-profile-tag banksalad-badge">연동</span>
              <span class="banksalad-pending-pill ${countBadgeClass}">${escapeHtml(countBadgeText)}</span>
            </div>
            <span class="user-profile-meta">엑셀 · Gmail 연동</span>
          </div>
          <span class="user-profile-arrow">${ACTION_SVGS.chevronRight}</span>
        </button>
      </div>
    `;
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
  const card = document.getElementById('landingCard');
  const shell = document.getElementById('appShell');
  const isFromGate = Boolean(gate && !gate.classList.contains('hidden'));

  if (shell) shell.classList.remove('hidden');
  if (typeof openInboxView === 'function') {
    openInboxView();
  }
  syncHeaderUserBadge();

  if (isFromGate) {
    gate.classList.add('unlocking');
    setTimeout(() => {
      gate.classList.add('hidden');
      if (card) card.classList.remove('is-ledger-select');
      showToast('뱅크샐러드 가계부로 입장했습니다.');
    }, 320);
  }
};

function syncHeaderUserBadge() {
  const u = state.currentUser || 'heehwan';
  const ledger = getLedgerById(u);
  const label = ledger?.name || getLedgerLabel(u);
  const ledgers = getLedgersList();
  const isInbox = document.body.classList.contains('is-inbox-view');

  document.body.dataset.userTheme = u;
  applyActiveLedgerTheme();

  const pill = document.getElementById('headerUserSwitchBtn');
  const iconEl = document.getElementById('headerUserIcon');
  const nameEl = document.getElementById('headerUserNameLabel');
  if (pill) {
    pill.classList.toggle('is-banksalad', isInbox);
    pill.title = isInbox
      ? '뱅크샐러드 가계부 · 클릭하여 가계부 빠른 전환'
      : `${label} · 클릭하여 가계부 빠른 전환`;
  }
  if (iconEl) {
    iconEl.innerHTML = isInbox ? ACTION_SVGS.banksalad : getLedgerIconSvg(ledger?.iconKey);
  }
  if (nameEl) {
    nameEl.textContent = isInbox ? '뱅크샐러드' : label;
    nameEl.title = isInbox ? '뱅크샐러드 가계부' : label;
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
    const expenses = Number(info?.expenses || 0);
    const parts = [];
    if (assets > 0) parts.push(`계좌 ${assets}`);
    if (expenses > 0) parts.push(`지출 ${expenses}`);
    const statStr = parts.length > 0 ? parts.join(' · ') : '내역 없음';
    const metaTxt = desc ? `${desc} · ${statStr}` : statStr;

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

  let html = '';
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
  const banksaladMeta = !isCountLoaded
    ? '연동됨'
    : pendingCount > 0
    ? `미확정 ${pendingCount}건 대기`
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
  const totalPopoverItems = ledgers.length + 1;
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
  const dataModal = document.getElementById('dataModal');
  if (dataModal) dataModal.classList.add('hidden');

  const gate = document.getElementById('landingGate');
  const shell = document.getElementById('appShell');
  const card = document.getElementById('landingCard');
  const reactBox = document.getElementById('quizReactionBox');
  const input = document.getElementById('quizAnswerInput');
  const quizStep = document.getElementById('quizStepView');
  const userStep = document.getElementById('userSelectStepView');

  card.classList.remove('wrong-alert', 'correct-success', 'is-ledger-select');
  reactBox.classList.add('hidden');
  if (quizStep) quizStep.classList.remove('hidden');
  if (userStep) userStep.classList.add('hidden');

  document.getElementById('potLeftEmoji').textContent = '🪴';
  document.getElementById('potRightEmoji').textContent = '🌵';
  document.getElementById('quizStatusBubble').textContent = '암호를 대라닝겐 👀';
  input.value = '';

  shell.classList.add('hidden');
  gate.classList.remove('hidden', 'unlocking');
  setTimeout(() => input.focus(), 50);
}

function openUserSelectionScreen() {
  saveAuthSession('user-select', state.currentUser);
  const dataModal = document.getElementById('dataModal');
  if (dataModal) dataModal.classList.add('hidden');

  const gate = document.getElementById('landingGate');
  const shell = document.getElementById('appShell');
  const card = document.getElementById('landingCard');
  const quizStep = document.getElementById('quizStepView');
  const userStep = document.getElementById('userSelectStepView');

  card.classList.remove('wrong-alert');
  card.classList.add('correct-success', 'is-ledger-select');
  document.getElementById('potLeftEmoji').textContent = '🌱';
  document.getElementById('potRightEmoji').textContent = '🪴';
  document.getElementById('quizStatusBubble').textContent = '어떤 가계부를 열까요? 👇';

  if (quizStep) quizStep.classList.add('hidden');
  if (userStep) userStep.classList.remove('hidden');
  renderUserSelectionCounts();

  shell.classList.add('hidden');
  gate.classList.remove('hidden', 'unlocking');
}

window.selectFinlogUser = async function (userKey) {
  const validKey = typeof userKey === 'string' && userKey.trim() ? userKey.trim() : 'heehwan';
  if (document.body.classList.contains('is-inbox-view')) {
    document.body.classList.remove('is-inbox-view');
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === 'tab-expenses');
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === 'tab-expenses');
    });
  }
  state.currentUser = validKey;
  state.selectedAccountFilter = 'ALL';
  saveAuthSession('app', validKey);
  syncHeaderUserBadge();

  try {
    const db = await apiCall(`/api/state?user=${encodeURIComponent(validKey)}`);
    const gate = document.getElementById('landingGate');
    const card = document.getElementById('landingCard');
    const shell = document.getElementById('appShell');
    const isFromGate = Boolean(gate && !gate.classList.contains('hidden'));
    const resolvedKey = db.user || validKey;

    if (isFromGate) {
      if (shell) shell.classList.remove('hidden');
      gate.classList.add('unlocking');
      applyServerState(db);
      const ledgerName = getLedgerLabel(resolvedKey);
      setTimeout(() => {
        gate.classList.add('hidden');
        if (card) card.classList.remove('is-ledger-select');
        showToast(`'${ledgerName}' 가계부로 입장했습니다.`);
      }, 320);
    } else {
      applyServerState(db);
      const ledgerName = getLedgerLabel(resolvedKey);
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
    saveAuthSession('user-select', state.currentUser);
    card.classList.remove('wrong-alert');
    card.classList.add('correct-success');
    potLeft.textContent = '🌱';
    potRight.textContent = '🪴';
    bubble.textContent = '🎉 주인님 인증 완료!';

    reactBox.classList.remove('hidden', 'wrong');
    reactBox.classList.add('correct');
    reactTitle.textContent = '정답!! 어서오세요 주인님 🌱✨';
    reactSub.textContent = '사용하실 가계부 프로필을 선택해주세요!';

    spawnQuizFloatingEmojis(['🎉', '✨', '🌱', '🪴', '💖', '💰']);

    setTimeout(() => {
      const quizStep = document.getElementById('quizStepView');
      const userStep = document.getElementById('userSelectStepView');
      bubble.textContent = '어떤 가계부를 열까요? 👇';
      card.classList.add('is-ledger-select');
      if (quizStep) quizStep.classList.add('hidden');
      if (userStep) userStep.classList.remove('hidden');
      renderUserSelectionCounts();
    }, 520);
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
