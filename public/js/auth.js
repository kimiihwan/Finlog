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
    const nowTs = Date.now();
    lastActivityWriteTs = nowTs;
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        unlocked: true,
        step,
        user: ['woodam', 'heehwan', 'shared'].includes(userKey) ? userKey : 'heehwan',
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

function renderUserSelectionCounts() {
  const counts = state.profileCounts || {};
  const defaults = {
    woodam: '우담의 개인 가계부',
    heehwan: '희환의 개인 가계부',
    shared: '데이트 · 함께 쓴 지출 가계부'
  };
  ['woodam', 'heehwan', 'shared'].forEach((u) => {
    const el = document.getElementById(`userMeta-${u}`);
    if (!el) return;
    const info = counts[u];
    if (info && (info.expenses > 0 || info.assets > 0)) {
      el.textContent = `${defaults[u]} · 내역 ${info.expenses}건 / 계좌 ${info.assets}개`;
    } else {
      el.textContent = `${defaults[u]} · 새 가계부`;
    }
  });
}

function syncHeaderUserBadge() {
  const u = state.currentUser || 'heehwan';
  const label = USER_LABELS[u] || '희환';
  document.body.dataset.userTheme = u;
  const pill = document.getElementById('headerUserSwitchBtn');
  const nameEl = document.getElementById('headerUserNameLabel');
  if (pill) {
    pill.classList.remove('woodam', 'heehwan', 'shared');
    pill.classList.add(u);
  }
  if (nameEl) {
    nameEl.textContent = label;
  }

  renderHeaderUserPopover();

  // Also default devReqAuthor to current user for writing new items
  state.devReqAuthor = label;
  const writeAuthorSel = document.getElementById('devReqWriteAuthor');
  if (writeAuthorSel) {
    writeAuthorSel.value = label;
    renderCustomSelectVisual('devReqWriteAuthor');
  }
  syncDevReqTabChips();
}

function renderHeaderUserPopover() {
  const listEl = document.getElementById('headerUserPopoverList');
  if (!listEl) return;
  const counts = state.profileCounts || {};
  const descMap = {
    woodam: '우담의 개인 가계부',
    heehwan: '희환의 개인 가계부',
    shared: '데이트 · 함께 쓴 가계부'
  };

  listEl.innerHTML = ['woodam', 'heehwan', 'shared']
    .map((uKey) => {
      const isCurrent = state.currentUser === uKey;
      const uLabel = USER_LABELS[uKey];
      const info = counts[uKey];
      const metaTxt =
        info && (info.expenses > 0 || info.assets > 0)
          ? `내역 ${info.expenses}건 · 계좌 ${info.assets}개`
          : descMap[uKey];
      return `
        <button
          type="button"
          class="user-popover-item ${isCurrent ? 'active' : ''}"
          onclick="quickSwitchFinlogUser('${uKey}')"
        >
          <span class="user-popover-left">
            <span class="user-popover-dot ${uKey}">${escapeHtml(uLabel.slice(0, 1))}</span>
            <span class="user-popover-texts">
              <strong>${escapeHtml(uLabel)} 가계부</strong>
              <small>${escapeHtml(metaTxt)}</small>
            </span>
          </span>
          ${isCurrent ? CHECK_OPT_SVG : ''}
        </button>
      `;
    })
    .join('');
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

window.quickSwitchFinlogUser = async function (userKey) {
  closeHeaderUserPopover();
  if (userKey === state.currentUser) return;
  await window.selectFinlogUser(userKey);
};


function lockToQuizGate() {
  clearAuthSession();
  const dataModal = document.getElementById('dataModal');
  if (dataModal) dataModal.classList.add('hidden');
  toggleDevReqDrawer(false);
  const sideTrigger = document.getElementById('devReqSideTrigger');
  if (sideTrigger) sideTrigger.classList.add('hidden');

  const gate = document.getElementById('landingGate');
  const shell = document.getElementById('appShell');
  const card = document.getElementById('landingCard');
  const reactBox = document.getElementById('quizReactionBox');
  const input = document.getElementById('quizAnswerInput');
  const quizStep = document.getElementById('quizStepView');
  const userStep = document.getElementById('userSelectStepView');

  card.classList.remove('wrong-alert', 'correct-success');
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
  toggleDevReqDrawer(false);
  const sideTrigger = document.getElementById('devReqSideTrigger');
  if (sideTrigger) sideTrigger.classList.add('hidden');

  const gate = document.getElementById('landingGate');
  const shell = document.getElementById('appShell');
  const card = document.getElementById('landingCard');
  const quizStep = document.getElementById('quizStepView');
  const userStep = document.getElementById('userSelectStepView');

  card.classList.remove('wrong-alert');
  card.classList.add('correct-success');
  document.getElementById('potLeftEmoji').textContent = '🌱';
  document.getElementById('potRightEmoji').textContent = '🪴';
  document.getElementById('quizStatusBubble').textContent = '누구의 가계부를 열까요? 👇';

  if (quizStep) quizStep.classList.add('hidden');
  if (userStep) userStep.classList.remove('hidden');
  renderUserSelectionCounts();

  shell.classList.add('hidden');
  gate.classList.remove('hidden', 'unlocking');
}

window.selectFinlogUser = async function (userKey) {
  const validKey = ['woodam', 'heehwan', 'shared'].includes(userKey) ? userKey : 'heehwan';
  state.currentUser = validKey;
  state.selectedAccountFilter = 'ALL';
  saveAuthSession('app', validKey);
  syncHeaderUserBadge();

  try {
    const db = await apiCall(`/api/state?user=${validKey}`);
    const gate = document.getElementById('landingGate');
    const shell = document.getElementById('appShell');
    const sideTrigger = document.getElementById('devReqSideTrigger');
    const isFromGate = Boolean(gate && !gate.classList.contains('hidden'));

    if (isFromGate) {
      if (shell) shell.classList.remove('hidden');
      if (sideTrigger) sideTrigger.classList.remove('hidden');
      gate.classList.add('unlocking');
      applyServerState(db);
      setTimeout(() => {
        gate.classList.add('hidden');
        showToast(`'${USER_LABELS[validKey]}' 가계부로 입장했습니다.`);
      }, 320);
    } else {
      applyServerState(db);
      showToast(`'${USER_LABELS[validKey]}' 가계부로 전환했습니다.`);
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
      bubble.textContent = '누구의 가계부를 열까요? 👇';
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
