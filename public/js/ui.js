const COLOR_MODE_STORAGE_KEY = 'finlog_color_mode_v1';

function initColorTheme() {
  let savedMode = 'light';
  try {
    const raw = localStorage.getItem(COLOR_MODE_STORAGE_KEY);
    if (raw === 'dark' || raw === 'light') {
      savedMode = raw;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      savedMode = 'dark';
    }
  } catch {
    savedMode = 'light';
  }
  applyColorTheme(savedMode, false);
}

function refreshChartsForColorTheme() {
  const isDark = isDarkModeActive();
  const emptyRingColor = isDark ? '#334155' : '#e2e8f0';

  if (typeof cat1PieChartInstance !== 'undefined' && cat1PieChartInstance) {
    const ds = cat1PieChartInstance.data?.datasets?.[0];
    if (ds) {
      ds.borderColor = isDark ? '#131c31' : '#ffffff';
      if (cat1PieChartInstance.data?.labels?.[0] === '없음') {
        ds.backgroundColor = [emptyRingColor];
      }
      cat1PieChartInstance.update('none');
    }
  }

  if (typeof focusedCat2PieChartInstance !== 'undefined' && focusedCat2PieChartInstance) {
    const ds = focusedCat2PieChartInstance.data?.datasets?.[0];
    if (ds) {
      ds.borderColor = isDark ? '#131c31' : '#ffffff';
      if (focusedCat2PieChartInstance.data?.labels?.[0] === '내역 없음') {
        ds.backgroundColor = [emptyRingColor];
      }
      focusedCat2PieChartInstance.update('none');
    }
  }

  if (typeof accountSharePieChartInstance !== 'undefined' && accountSharePieChartInstance) {
    const ds = accountSharePieChartInstance.data?.datasets?.[0];
    if (ds) {
      ds.borderColor = isDark ? '#131c31' : '#ffffff';
      if (accountSharePieChartInstance.data?.labels?.[0] === '없음') {
        ds.backgroundColor = [emptyRingColor];
      }
      accountSharePieChartInstance.update('none');
    }
  }

  if (typeof assetGrowthChartInstance !== 'undefined' && assetGrowthChartInstance) {
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(226, 232, 240, 0.8)';
    const tickColor = isDark ? '#94a3b8' : '#64748b';
    if (assetGrowthChartInstance.options?.scales?.y) {
      assetGrowthChartInstance.options.scales.y.grid = { color: gridColor };
      if (assetGrowthChartInstance.options.scales.y.ticks) {
        assetGrowthChartInstance.options.scales.y.ticks.color = tickColor;
      }
    }
    if (assetGrowthChartInstance.options?.scales?.x?.ticks) {
      assetGrowthChartInstance.options.scales.x.ticks.color = tickColor;
    }
    if (!assetGrowthChartInstance.options.plugins) assetGrowthChartInstance.options.plugins = {};
    if (!assetGrowthChartInstance.options.plugins.legend) assetGrowthChartInstance.options.plugins.legend = {};
    if (!assetGrowthChartInstance.options.plugins.legend.labels) assetGrowthChartInstance.options.plugins.legend.labels = {};
    assetGrowthChartInstance.options.plugins.legend.labels.color = tickColor;
    assetGrowthChartInstance.update('none');
  }
}

function applyColorTheme(mode, shouldRender = true) {
  const nextMode = mode === 'dark' ? 'dark' : 'light';
  document.body.dataset.colorMode = nextMode;
  if (typeof applyActiveLedgerTheme === 'function') {
    applyActiveLedgerTheme();
  }
  try {
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, nextMode);
  } catch {
    // ignore storage error
  }

  const statusTextEl = document.getElementById('settingsThemeStatusText');
  if (statusTextEl) {
    statusTextEl.innerHTML =
      nextMode === 'dark'
        ? `<span class="inline-svg-link">${ACTION_SVGS.moon}<span>다크</span></span>`
        : `<span class="inline-svg-link">${ACTION_SVGS.sun}<span>라이트</span></span>`;
  }

  const headerBtn = document.getElementById('headerThemeToggleBtn');
  if (headerBtn) {
    headerBtn.title = nextMode === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
    headerBtn.setAttribute('aria-label', headerBtn.title);
  }

  const homeThemeBtn = document.getElementById('homeThemeToggleBtn');
  if (homeThemeBtn) {
    homeThemeBtn.title = nextMode === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
    homeThemeBtn.setAttribute('aria-label', homeThemeBtn.title);
  }

  if (shouldRender) {
    refreshChartsForColorTheme();
    if (typeof syncAllCustomSelects === 'function') {
      syncAllCustomSelects();
    }
    if (typeof syncAllCustomDatePickers === 'function') {
      syncAllCustomDatePickers();
    }
    if (typeof renderHeaderUserPopover === 'function') {
      renderHeaderUserPopover();
    }
    if (typeof renderLedgerManageModalIfOpen === 'function') {
      renderLedgerManageModalIfOpen();
    }
    if (typeof renderCardManageModalIfOpen === 'function') {
      renderCardManageModalIfOpen();
    }
    if (document.body.classList.contains('is-home-view') && typeof renderHomeDashboard === 'function') {
      renderHomeDashboard();
    }
    if (document.body.classList.contains('is-inbox-view') && typeof renderInboxView === 'function') {
      renderInboxView();
    }
    const expTab = document.getElementById('tab-expenses');
    if (
      expTab &&
      expTab.classList.contains('active') &&
      !document.body.classList.contains('is-home-view') &&
      !document.body.classList.contains('is-inbox-view') &&
      typeof state !== 'undefined' &&
      state.selectedMonth
    ) {
      if (typeof renderCategoryIconFilterBar === 'function') renderCategoryIconFilterBar(state.selectedMonth);
      if (typeof renderExpenseList === 'function') renderExpenseList(state.selectedMonth);
    }
  }
}

function toggleColorTheme() {
  const isDark = document.body.dataset.colorMode === 'dark';
  const nextMode = isDark ? 'light' : 'dark';
  applyColorTheme(nextMode, true);
  showToast(nextMode === 'dark' ? '다크 모드로 전환되었습니다.' : '라이트 모드로 전환되었습니다.');
}

function clearPassiveToasts() {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  container.querySelectorAll('.toast:not([data-has-action="true"])').forEach((el) => el.remove());
}

function showToast(msg, options = {}) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const hasAction = Boolean(options.actionText && typeof options.onAction === 'function');
  if (!hasAction) {
    clearPassiveToasts();
  }

  const el = document.createElement('div');
  el.className = 'toast';
  el.dataset.hasAction = hasAction ? 'true' : 'false';

  const textSpan = document.createElement('span');
  textSpan.textContent = msg;
  el.appendChild(textSpan);

  const duration = options.duration || (hasAction ? 4800 : 2100);
  let timer = null;

  if (hasAction) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action-btn';
    btn.textContent = options.actionText;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (timer) clearTimeout(timer);
      el.remove();
      options.onAction();
    });
    el.appendChild(btn);
  }

  container.appendChild(el);
  timer = setTimeout(() => {
    el.remove();
  }, duration);
}

function bindModalBackdropClose(modalEl, onClose) {
  if (!modalEl || typeof onClose !== 'function') return;
  let pointerDownOnBackdrop = false;
  modalEl.addEventListener('pointerdown', (e) => {
    pointerDownOnBackdrop = e.target === modalEl;
  });
  modalEl.addEventListener('click', (e) => {
    if (pointerDownOnBackdrop && e.target === modalEl) {
      onClose();
    }
    pointerDownOnBackdrop = false;
  });
}

let activeConfirmResolver = null;

function closeConfirmModal(result = false) {
  const modal = document.getElementById('finlogConfirmModal');
  if (modal) modal.classList.add('hidden');
  if (activeConfirmResolver) {
    const resolve = activeConfirmResolver;
    activeConfirmResolver = null;
    resolve(Boolean(result));
  }
}

function showConfirmModal({
  title = '확인',
  message = '계속 진행하시겠습니까?',
  confirmText = '확인',
  cancelText = '취소',
  danger,
  confirmClass
} = {}) {
  const modal = document.getElementById('finlogConfirmModal');
  if (!modal) {
    return Promise.resolve(window.confirm(message));
  }
  const isDanger =
    danger !== undefined
      ? Boolean(danger)
      : typeof confirmClass === 'string' && confirmClass.includes('btn-primary')
      ? false
      : true;
  const titleEl = document.getElementById('confirmModalTitle');
  const msgEl = document.getElementById('confirmModalMessage');
  const okBtn = document.getElementById('confirmModalOkBtn');
  const cancelBtn = document.getElementById('confirmModalCancelBtn');
  const iconWrap = document.getElementById('confirmModalIconWrap');

  if (titleEl) titleEl.textContent = title;
  if (msgEl) msgEl.textContent = message;
  if (okBtn) {
    okBtn.textContent = confirmText;
    okBtn.className = isDanger ? 'btn btn-danger' : 'btn btn-primary';
  }
  if (cancelBtn) cancelBtn.textContent = cancelText;
  if (iconWrap) {
    iconWrap.classList.toggle('info', !isDanger);
  }

  modal.classList.remove('hidden');
  setTimeout(() => {
    if (okBtn) okBtn.focus();
  }, 30);

  return new Promise((resolve) => {
    activeConfirmResolver = resolve;
  });
}

async function withButtonLoading(btnEl, asyncFn, loadingLabel = '저장 중...') {
  if (!btnEl) {
    return asyncFn();
  }
  if (btnEl.dataset.loading === 'true') return;
  const origHtml = btnEl.innerHTML;
  btnEl.dataset.loading = 'true';
  btnEl.disabled = true;
  btnEl.classList.add('is-loading');
  btnEl.innerHTML = `<span class="btn-spinner"></span><span>${escapeHtml(loadingLabel)}</span>`;
  try {
    return await asyncFn();
  } finally {
    btnEl.dataset.loading = 'false';
    btnEl.disabled = false;
    btnEl.classList.remove('is-loading');
    btnEl.innerHTML = origHtml;
  }
}


const CUSTOM_SELECT_IDS = [
  'filterCategory2',
  'filterPaymentMethod',
  'assetType',
  'assetOwnerLedger',
  'expTargetLedger',
  'expTransferFromLedger',
  'expTransferToLedger',
  'budgetTargetLedgerSelect',
  'expCategory1',
  'expCategory2',
  'expIncomeCategory',
  'expTransferCategory',
  'expLinkedAsset',
  'expCardId',
  'expInstallmentMonths',
  'cardType',
  'quickCardTypeVal',
  'cardOwnerLedger',
  'inboxFilterMonth',
  'inboxFilterSender',
  'inboxFilterType',
  'inboxFilterLedger',
  'inboxBulkSenderSelect',
  'inboxBulkLedgerSelect',
  'expInboxSenderKey'
];

const SINGLE_COL_SELECT_IDS = new Set([
  'expLinkedAsset',
  'expCardId',
  'expIncomeCategory',
  'expTransferCategory',
  'expTransferFromLedger',
  'expTransferToLedger',
  'assetOwnerLedger',
  'budgetTargetLedgerSelect',
  'cardType',
  'quickCardTypeVal',
  'cardOwnerLedger',
  'filterPaymentMethod',
  'inboxFilterSender',
  'inboxBulkSenderSelect',
  'expInboxSenderKey'
]);

const CARET_SVG = `<svg class="finlog-select-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`;
const CHECK_OPT_SVG = `<svg class="finlog-opt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

function initCustomSelects() {
  CUSTOM_SELECT_IDS.forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    sel.classList.add('finlog-native-select-hidden');

    let wrap = document.querySelector(`.finlog-select[data-select-id="${id}"]`);
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'finlog-select';
      wrap.dataset.selectId = id;
      wrap.innerHTML = `
        <button type="button" class="finlog-select-trigger" id="finlogTrigger-${id}">
          <span class="finlog-trigger-left"></span>
          ${CARET_SVG}
        </button>
        <div class="finlog-select-menu hidden" id="finlogMenu-${id}"></div>
      `;
      sel.insertAdjacentElement('afterend', wrap);

      const triggerBtn = wrap.querySelector('.finlog-select-trigger');
      triggerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleCustomSelectMenu(id);
      });
    }
  });

  syncAllCustomSelects();
}

function getCustomSelectOptionVisual(selectId, optValue, optText) {
  if (selectId === 'expCategory1') {
    const theme = getCategoryTheme(optValue);
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${theme.softBg}; color:${theme.color};">${theme.svg}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'expCategory2') {
    const c1 = document.getElementById('expCategory1')?.value || '';
    const theme = getCategoryTheme(c1);
    return {
      iconHtml: `<span class="color-dot" style="background:${theme.color}; width:9px; height:9px;"></span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'expLinkedAsset') {
    const isUnlinked = !optValue;
    const bg = isUnlinked ? 'var(--bg-subtle)' : 'var(--emerald-soft)';
    const col = isUnlinked ? 'var(--text-secondary)' : 'var(--emerald)';
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${bg}; color:${col};">${ACTION_SVGS.bank}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'expCardId') {
    if (!optValue || optValue === '__DELETED_SNAPSHOT__') {
      const bg = optValue === '__DELETED_SNAPSHOT__' ? 'var(--bg-subtle)' : 'var(--bg-subtle)';
      const col = 'var(--text-secondary)';
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:${bg}; color:${col};">${ACTION_SVGS.cardSm}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    const card = typeof getCardById === 'function' ? getCardById(optValue) : null;
    const color = card?.color || '#2563eb';
    const soft = typeof hexToSoftBg === 'function' ? hexToSoftBg(color) : 'var(--primary-soft)';
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${soft}; color:${escapeHtml(color)};">${ACTION_SVGS.cardSm}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'cardType' || selectId === 'quickCardTypeVal') {
    const isCheck = optValue === 'check';
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${isCheck ? 'var(--emerald-soft)' : 'var(--user-accent-soft)'}; color:${isCheck ? 'var(--emerald)' : 'var(--user-accent-text)'};">${ACTION_SVGS.cardSm}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'expIncomeCategory') {
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:var(--income-soft, rgba(13,148,136,0.12)); color:var(--income-text, #0f766e);">${ACTION_SVGS.income}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'expTransferCategory') {
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:var(--transfer-soft, rgba(2,132,199,0.12)); color:var(--transfer-text, #0369a1);">${ACTION_SVGS.transfer}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'filterPaymentMethod') {
    if (!optValue || optValue === 'ALL') {
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:var(--bg-subtle); color:var(--text-secondary); width:20px; height:20px;">${ACTION_SVGS.allGrid}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    if (optValue.startsWith('CARD:')) {
      const cid = optValue.slice(5);
      const card = typeof getCardById === 'function' ? getCardById(cid) : null;
      const color = card?.color || '#2563eb';
      const soft = typeof hexToSoftBg === 'function' ? hexToSoftBg(color) : 'var(--primary-soft)';
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:${soft}; color:${escapeHtml(color)}; width:20px; height:20px;">${ACTION_SVGS.cardSm}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    if (optValue === 'CARDTYPE:credit') {
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:var(--user-accent-soft); color:var(--user-accent-text); width:20px; height:20px;">${ACTION_SVGS.cardSm}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    if (optValue === 'CARDTYPE:check') {
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:var(--emerald-soft); color:var(--emerald); width:20px; height:20px;">${ACTION_SVGS.cardSm}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    if (optValue === 'PM:cash') {
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:var(--amber-soft); color:var(--amber); width:20px; height:20px;">${ACTION_SVGS.cash}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:var(--user-accent-soft); color:var(--user-accent-text); width:20px; height:20px;">${ACTION_SVGS.cardSm}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'assetType') {
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:var(--user-accent-soft); color:var(--user-accent-text);">${FINLOG_ICON_MAP.piggy}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'expInstallmentMonths') {
    const isInst = Number(optValue) > 1;
    const bg = isInst ? 'var(--user-accent-soft)' : 'var(--bg-subtle)';
    const col = isInst ? 'var(--user-accent-text)' : 'var(--text-secondary)';
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${bg}; color:${col}; width:18px; height:18px;">${FINLOG_ICON_MAP.card}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (
    selectId === 'expTargetLedger' ||
    selectId === 'expTransferFromLedger' ||
    selectId === 'expTransferToLedger' ||
    selectId === 'assetOwnerLedger' ||
    selectId === 'budgetTargetLedgerSelect' ||
    selectId === 'cardOwnerLedger' ||
    selectId === 'inboxFilterLedger' ||
    selectId === 'inboxBulkLedgerSelect'
  ) {
    if (!optValue || optValue === 'ALL') {
      const iconSvg = selectId === 'inboxBulkLedgerSelect' ? ACTION_SVGS.banksalad : ACTION_SVGS.allGrid;
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:var(--bg-subtle); color:var(--text-secondary); width:20px; height:20px;">${iconSvg}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    const ledger = typeof getLedgerById === 'function' ? getLedgerById(optValue) : null;
    const isDark = typeof isDarkModeActive === 'function' ? isDarkModeActive() : false;
    const pal = typeof computeLedgerPalette === 'function'
      ? computeLedgerPalette(ledger?.color || '#4f46e5', isDark)
      : { soft: 'var(--user-accent-soft)', text: 'var(--user-accent-text)', border: 'var(--user-accent-border)' };
    const iconSvg = typeof getLedgerIconSvg === 'function' ? getLedgerIconSvg(ledger?.iconKey) : ACTION_SVGS.bank;
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${pal.soft}; color:${pal.text}; border:1px solid ${pal.border}; width:20px; height:20px;">${iconSvg}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (
    selectId === 'inboxFilterSender' ||
    selectId === 'inboxBulkSenderSelect' ||
    selectId === 'expInboxSenderKey'
  ) {
    if (optValue === 'ALL') {
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:var(--bg-subtle); color:var(--text-secondary); width:20px; height:20px;">${ACTION_SVGS.allGrid}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    if (optValue === 'heehwan') {
      const bg = 'rgba(79, 70, 229, 0.14)';
      const col = '#4f46e5';
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:${bg}; color:${col}; width:20px; height:20px;"><span class="color-dot" style="background:${col}; width:8px; height:8px;"></span></span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    if (optValue === 'woodam') {
      const bg = 'rgba(225, 29, 72, 0.14)';
      const col = '#e11d48';
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:${bg}; color:${col}; width:20px; height:20px;"><span class="color-dot" style="background:${col}; width:8px; height:8px;"></span></span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:rgba(100, 116, 139, 0.14); color:#64748b; width:20px; height:20px;"><span class="color-dot" style="background:#94a3b8; width:8px; height:8px;"></span></span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'inboxFilterMonth') {
    const isAll = !optValue || optValue === 'ALL';
    const bg = isAll ? 'var(--bg-subtle)' : 'var(--user-accent-soft)';
    const col = isAll ? 'var(--text-secondary)' : 'var(--user-accent-text)';
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:${bg}; color:${col}; width:20px; height:20px;">${FINLOG_ICON_MAP.calendarStar}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  if (selectId === 'inboxFilterType') {
    if (optValue === '지출') {
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:var(--primary-soft); color:var(--primary); width:20px; height:20px;">${FINLOG_ICON_MAP.card}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    if (optValue === '이체') {
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:var(--emerald-soft); color:var(--emerald); width:20px; height:20px;">${ACTION_SVGS.bank}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    if (optValue === '수입') {
      return {
        iconHtml: `<span class="finlog-trigger-icon" style="background:var(--amber-soft); color:var(--amber); width:20px; height:20px;">${FINLOG_ICON_MAP.coin}</span>`,
        labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
      };
    }
    return {
      iconHtml: `<span class="finlog-trigger-icon" style="background:var(--bg-subtle); color:var(--text-secondary); width:20px; height:20px;">${ACTION_SVGS.allGrid}</span>`,
      labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
    };
  }

  // filterCategory2
  const c1Filter = document.getElementById('filterCategory1')?.value || 'ALL';
  const theme = c1Filter !== 'ALL' ? getCategoryTheme(c1Filter) : { softBg: 'var(--user-accent-soft)', color: 'var(--user-accent-text)', svg: FINLOG_ICON_MAP.tag };
  return {
    iconHtml: `<span class="finlog-trigger-icon" style="background:${theme.softBg}; color:${theme.color}; width:20px; height:20px;">${theme.svg}</span>`,
    labelHtml: `<span class="finlog-opt-label">${escapeHtml(optText)}</span>`
  };
}

function renderCustomSelectVisual(selectId) {
  const sel = document.getElementById(selectId);
  const triggerBtn = document.getElementById(`finlogTrigger-${selectId}`);
  const menuEl = document.getElementById(`finlogMenu-${selectId}`);
  if (!sel || !triggerBtn || !menuEl) return;

  const isDisabled = Boolean(sel.disabled);
  triggerBtn.disabled = isDisabled;
  triggerBtn.classList.toggle('disabled', isDisabled);
  if (isDisabled) {
    triggerBtn.classList.remove('open');
    menuEl.classList.add('hidden');
  }

  const options = Array.from(sel.options);
  const selectedOpt = options.find((o) => o.value === sel.value) || options[0];

  if (selectId === 'expInstallmentMonths' && isDisabled) {
    triggerBtn.querySelector('.finlog-trigger-left').innerHTML = `
      <span class="finlog-trigger-icon" style="background:var(--bg-subtle); color:var(--text-muted); width:18px; height:18px;">${FINLOG_ICON_MAP.card}</span>
      <span class="finlog-trigger-text">할부 개월 선택 (체크 시 활성화)</span>
    `;
  } else if (selectedOpt) {
    const vis = getCustomSelectOptionVisual(selectId, selectedOpt.value, selectedOpt.textContent);
    triggerBtn.querySelector('.finlog-trigger-left').innerHTML = `
      ${vis.iconHtml}
      <span class="finlog-trigger-text">${escapeHtml(selectedOpt.textContent)}</span>
    `;
  } else {
    triggerBtn.querySelector('.finlog-trigger-left').innerHTML = `<span class="finlog-trigger-text">선택</span>`;
  }

  menuEl.classList.toggle('is-wide-grid', !SINGLE_COL_SELECT_IDS.has(selectId) && options.length >= 7);

  menuEl.innerHTML = options
    .map((opt) => {
      const isSelected = opt.value === sel.value;
      const isOptDisabled = Boolean(opt.disabled);
      const vis = getCustomSelectOptionVisual(selectId, opt.value, opt.textContent);
      return `
        <button
          type="button"
          class="finlog-select-option ${isSelected ? 'selected' : ''} ${isOptDisabled ? 'disabled' : ''}"
          ${isOptDisabled ? 'disabled' : `onclick="pickFinlogSelectOption('${escapeJsArg(selectId)}', '${escapeJsArg(opt.value)}')"`}
        >
          <span class="finlog-opt-left">
            ${vis.iconHtml}
            ${vis.labelHtml}
          </span>
          ${isSelected ? CHECK_OPT_SVG : ''}
        </button>
      `;
    })
    .join('');
}

function syncAllCustomSelects() {
  CUSTOM_SELECT_IDS.forEach((id) => renderCustomSelectVisual(id));
}

function toggleCustomSelectMenu(selectId) {
  const sel = document.getElementById(selectId);
  const triggerBtn = document.getElementById(`finlogTrigger-${selectId}`);
  const menuEl = document.getElementById(`finlogMenu-${selectId}`);
  if (!sel || sel.disabled || !triggerBtn || !menuEl) return;

  const isOpening = menuEl.classList.contains('hidden');
  closeAllCustomSelects();

  if (isOpening) {
    if (typeof closeDtPopover === 'function') closeDtPopover();
    if (typeof closeCustomDatePicker === 'function') closeCustomDatePicker();
    if (typeof hideExpTitleSuggestions === 'function') hideExpTitleSuggestions();
    if (typeof closeHeaderUserPopover === 'function') closeHeaderUserPopover();
    if (typeof closeMonthPopover === 'function') closeMonthPopover();
    renderCustomSelectVisual(selectId);
    menuEl.classList.remove('hidden');
    triggerBtn.classList.add('open');
  }
}

function closeAllCustomSelects() {
  CUSTOM_SELECT_IDS.forEach((id) => {
    const triggerBtn = document.getElementById(`finlogTrigger-${id}`);
    const menuEl = document.getElementById(`finlogMenu-${id}`);
    if (triggerBtn) triggerBtn.classList.remove('open');
    if (menuEl) menuEl.classList.add('hidden');
  });
}

window.pickFinlogSelectOption = function (selectId, val) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.value = val;
  closeAllCustomSelects();
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  syncAllCustomSelects();
};


// === Custom Finlog Month Picker ===
function renderMonthPopover() {
  const currYm = getCurrentYearMonth();
  const maxNavYm = getMaxNavigableYearMonth();
  const [maxY] = maxNavYm.split('-').map(Number);
  if (state.pickerYear > maxY) {
    state.pickerYear = maxY;
  }

  document.getElementById('pickerYearLabel').textContent = `${state.pickerYear}년`;
  const nextYearBtn = document.getElementById('pickerNextYearBtn');
  if (nextYearBtn) {
    const isMaxYear = state.pickerYear >= maxY;
    nextYearBtn.disabled = isMaxYear;
    nextYearBtn.classList.toggle('disabled', isMaxYear);
  }

  const grid = document.getElementById('pickerMonthGrid');
  const [selY, selM] = state.selectedMonth.split('-').map(Number);

  const monthInstCountMap = {};
  (state.expenses || []).forEach((e) => {
    const ym = (e.datetime || '').slice(0, 7);
    if (ym && Number(e.installmentMonths || 1) > 1) {
      monthInstCountMap[ym] = (monthInstCountMap[ym] || 0) + 1;
    }
  });

  let html = '';
  for (let m = 1; m <= 12; m++) {
    const isSelected = state.pickerYear === selY && m === selM;
    const ymVal = `${state.pickerYear}-${String(m).padStart(2, '0')}`;
    const hasScheduledInst = ymVal > currYm && (monthInstCountMap[ymVal] || 0) > 0;
    const isBlockedFuture = ymVal > currYm && !hasScheduledInst;
    html += `
      <button
        type="button"
        class="month-cell-btn ${isSelected ? 'active' : ''} ${isBlockedFuture ? 'disabled-future' : ''} ${hasScheduledInst ? 'has-scheduled-inst' : ''}"
        ${
          isBlockedFuture
            ? 'disabled title="미래 월은 선택할 수 없습니다"'
            : `onclick="selectMonthFromPopover('${ymVal}')" title="${hasScheduledInst ? '예정 할부 조회' : `${m}월 조회`}"`
        }
      >
        <span>${m}월</span>
        ${hasScheduledInst ? `<span class="month-cell-inst-dot">할부 ${monthInstCountMap[ymVal]}</span>` : ''}
      </button>
    `;
  }
  grid.innerHTML = html;
}

window.selectMonthFromPopover = function (ymVal) {
  const maxNavYm = getMaxNavigableYearMonth();
  if (ymVal > maxNavYm) return;
  state.selectedMonth = ymVal;
  state.previewCurrentMonthReport = false;
  closeMonthPopover();
  renderAll();
};

function toggleMonthPopover() {
  const pop = document.getElementById('monthPickerPopover');
  const btn = document.getElementById('monthPickerTrigger');
  if (pop.classList.contains('hidden')) {
    if (typeof closeHeaderUserPopover === 'function') closeHeaderUserPopover();
    if (typeof closeAllCustomSelects === 'function') closeAllCustomSelects();
    if (typeof closeCustomDatePicker === 'function') closeCustomDatePicker();
    const [y] = state.selectedMonth.split('-').map(Number);
    state.pickerYear = y;
    renderMonthPopover();
    pop.classList.remove('hidden');
    btn.classList.add('open');
  } else {
    closeMonthPopover();
  }
}

function closeMonthPopover() {
  document.getElementById('monthPickerPopover').classList.add('hidden');
  document.getElementById('monthPickerTrigger').classList.remove('open');
}

// === Custom Finlog Date & Time Picker ===
function setCustomDatetimeValue(isoStr) {
  const fallback = getCurrentLocalDatetime();
  const val = isoStr && isoStr.includes('T') ? isoStr : fallback;
  const [datePart, timePart] = val.split('T');
  const [y, m] = datePart.split('-').map(Number);
  const [hh, mm] = (timePart || '12:00').slice(0, 5).split(':');

  state.dtCalYear = y;
  state.dtCalMonth = m;
  state.dtSelectedDate = datePart;
  state.dtSelectedHour = String(hh || '12').padStart(2, '0');
  state.dtSelectedMinute = String(mm || '00').padStart(2, '0');

  syncDatetimeDom();
}

function syncDatetimeDom() {
  const combined = `${state.dtSelectedDate}T${state.dtSelectedHour}:${state.dtSelectedMinute}`;
  document.getElementById('expDatetime').value = combined;
  document.getElementById('dtDisplayDateText').textContent = formatKoreanFullDate(state.dtSelectedDate);
  document.getElementById('dtDisplayTimeText').textContent = `${state.dtSelectedHour}:${state.dtSelectedMinute}`;
  const preview = document.getElementById('dtPreviewFooterText');
  if (preview) {
    preview.textContent = `${formatKoreanFullDate(state.dtSelectedDate)} ${state.dtSelectedHour}:${state.dtSelectedMinute}`;
  }
  if (typeof updateInstallmentPreview === 'function') {
    updateInstallmentPreview();
  }
}

function renderCustomDtPopover() {
  const currYm = getCurrentYearMonth();
  const todayStr = getTodayDateStr();
  const [currY, currM] = currYm.split('-').map(Number);

  const calYm = `${state.dtCalYear}-${String(state.dtCalMonth).padStart(2, '0')}`;
  if (calYm > currYm) {
    state.dtCalYear = currY;
    state.dtCalMonth = currM;
  }

  const y = state.dtCalYear;
  const m = state.dtCalMonth;
  document.getElementById('calMonthYearTitle').textContent = `${y}년 ${m}월`;

  const calNextBtn = document.getElementById('calNextMonthBtn');
  if (calNextBtn) {
    const isAtOrAfterCurrentMonth = `${y}-${String(m).padStart(2, '0')}` >= currYm;
    calNextBtn.disabled = isAtOrAfterCurrentMonth;
    calNextBtn.classList.toggle('disabled', isAtOrAfterCurrentMonth);
  }

  const firstDay = new Date(y, m - 1, 1).getDay();
  const lastDate = new Date(y, m, 0).getDate();
  const prevLastDate = new Date(y, m - 1, 0).getDate();

  let daysHtml = '';
  for (let i = firstDay - 1; i >= 0; i--) {
    daysHtml += `<button type="button" class="cal-day-btn muted" disabled>${prevLastDate - i}</button>`;
  }

  for (let d = 1; d <= lastDate; d++) {
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isSelected = dateStr === state.dtSelectedDate;
    const isToday = dateStr === todayStr;
    const isFuture = dateStr > todayStr;
    daysHtml += `
      <button
        type="button"
        class="cal-day-btn ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${isFuture ? 'disabled-future' : ''}"
        ${isFuture ? 'disabled title="미래 날짜는 선택할 수 없습니다"' : `onclick="pickCalendarDate('${dateStr}')"`}
      >
        ${d}
      </button>
    `;
  }

  document.getElementById('calDaysGrid').innerHTML = daysHtml;

  const hourList = document.getElementById('dtHourList');
  let hourHtml = '';
  for (let h = 0; h < 24; h++) {
    const hh = String(h).padStart(2, '0');
    const active = hh === state.dtSelectedHour;
    const isPm = h >= 12;
    hourHtml += `<button type="button" class="dt-time-item ${isPm ? 'is-pm' : ''} ${active ? 'active' : ''}" onclick="pickCalendarHour('${hh}')">${hh}시</button>`;
  }
  hourList.innerHTML = hourHtml;

  const minList = document.getElementById('dtMinuteList');
  let minHtml = '';
  for (let min = 0; min < 60; min += 5) {
    const mm = String(min).padStart(2, '0');
    const active = mm === state.dtSelectedMinute;
    minHtml += `<button type="button" class="dt-time-item ${active ? 'active' : ''}" onclick="pickCalendarMinute('${mm}')">${mm}분</button>`;
  }
  minList.innerHTML = minHtml;

  const minCurrentLabel = document.getElementById('dtMinCurrentLabel');
  if (minCurrentLabel) {
    minCurrentLabel.textContent = `${state.dtSelectedMinute}분`;
  }

  syncDatetimeDom();
}

window.pickCalendarDate = function (dateStr) {
  if (dateStr > getTodayDateStr()) return;
  state.dtSelectedDate = dateStr;
  renderCustomDtPopover();
};

window.pickCalendarHour = function (hh) {
  state.dtSelectedHour = hh;
  renderCustomDtPopover();
};

window.pickCalendarMinute = function (mm) {
  state.dtSelectedMinute = mm;
  renderCustomDtPopover();
};

window.stepCalendarMinute = function (delta) {
  const cur = Number.parseInt(state.dtSelectedMinute, 10);
  const base = Number.isFinite(cur) ? cur : 0;
  const next = (base + Number(delta || 0) + 60) % 60;
  state.dtSelectedMinute = String(next).padStart(2, '0');
  renderCustomDtPopover();
};

function toggleDtPopover() {
  const pop = document.getElementById('dtPickerPopover');
  const btn = document.getElementById('dtPickerTriggerBtn');
  if (pop.classList.contains('hidden')) {
    if (typeof closeAllCustomSelects === 'function') closeAllCustomSelects();
    if (typeof closeCustomDatePicker === 'function') closeCustomDatePicker();
    if (typeof hideExpTitleSuggestions === 'function') hideExpTitleSuggestions();
    renderCustomDtPopover();
    pop.classList.remove('hidden');
    btn.classList.add('open');
  } else {
    closeDtPopover();
  }
}

function closeDtPopover() {
  document.getElementById('dtPickerPopover').classList.add('hidden');
  document.getElementById('dtPickerTriggerBtn').classList.remove('open');
}

// === Shared Finlog Custom Date & Month Picker Portal ===
const CUSTOM_DATE_PICKER_CONFIGS = {
  assetFirstDepositDate: { mode: 'date', placeholder: '날짜 선택', clearable: true, preset: 'past-or-today' },
  assetMaturityDate: { mode: 'date', placeholder: '만기일 선택', clearable: true, preset: 'maturity' },
  backfillStartDate: { mode: 'date', placeholder: '시작일 선택', clearable: false, preset: 'backfill-start' },
  backfillSingleDate: { mode: 'date', placeholder: '납입일 선택', clearable: false, preset: 'past-or-today' },
  backfillEndMonth: { mode: 'month', placeholder: '종료 월 선택', clearable: false, preset: 'month' }
};

const DATE_PICKER_CAL_SVG = `<svg class="finlog-date-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`;
const DATE_PICKER_DOUBLE_LEFT_SVG = `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/></svg>`;
const DATE_PICKER_LEFT_SVG = `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
const DATE_PICKER_RIGHT_SVG = `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`;
const DATE_PICKER_DOUBLE_RIGHT_SVG = `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/></svg>`;
const DATE_PICKER_CLEAR_SVG = `<svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`;

const customDatePickerState = {
  activeId: '',
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth() + 1,
  subView: 'days',
  listenersBound: false
};

function isValidIsoDateStr(str) {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1) return false;
  const maxDay = new Date(y, m, 0).getDate();
  return d <= maxDay;
}

function isValidIsoMonthStr(str) {
  if (!str || !/^\d{4}-\d{2}$/.test(str)) return false;
  const [, m] = str.split('-').map(Number);
  return m >= 1 && m <= 12;
}

function formatCustomDatePickerDisplay(val, mode) {
  if (mode === 'month') {
    if (!isValidIsoMonthStr(val)) return '';
    const [y, m] = val.split('-').map(Number);
    return `${y}년 ${m}월`;
  }
  if (!isValidIsoDateStr(val)) return '';
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const wk = typeof WEEKDAYS_KO !== 'undefined' ? WEEKDAYS_KO[dt.getDay()] : ['일', '월', '화', '수', '목', '금', '토'][dt.getDay()];
  return `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')} (${wk})`;
}

function shiftIsoDateYearsClamped(dateStr, yearDelta) {
  const base = isValidIsoDateStr(dateStr) ? dateStr : getTodayDateStr();
  const [y, m, d] = base.split('-').map(Number);
  const targetY = Math.max(1900, Math.min(2100, y + Number(yearDelta || 0)));
  const maxDay = new Date(targetY, m, 0).getDate();
  return `${targetY}-${String(m).padStart(2, '0')}-${String(Math.min(d, maxDay)).padStart(2, '0')}`;
}

function getFirstDayOfMonthStr(ym) {
  if (isValidIsoMonthStr(ym)) return `${ym}-01`;
  return `${getCurrentYearMonth()}-01`;
}

function syncCustomDatePickerVisual(id) {
  const cfg = CUSTOM_DATE_PICKER_CONFIGS[id];
  const input = document.getElementById(id);
  const trigger = document.getElementById(`finlogDateTrigger-${id}`);
  if (!cfg || !input || !trigger) return;

  const val = String(input.value || '').trim();
  const isValid = cfg.mode === 'month' ? isValidIsoMonthStr(val) : isValidIsoDateStr(val);
  const textEl = trigger.querySelector('.finlog-date-trigger-text');
  if (textEl) {
    textEl.textContent = isValid ? formatCustomDatePickerDisplay(val, cfg.mode) : cfg.placeholder;
    textEl.classList.toggle('has-value', isValid);
    textEl.classList.toggle('is-placeholder', !isValid);
  }
  trigger.classList.toggle('has-value', isValid);
  trigger.classList.toggle('has-clear', Boolean(cfg.clearable && isValid));

  const clearBtn = document.getElementById(`finlogDateClear-${id}`);
  if (clearBtn) {
    clearBtn.classList.toggle('hidden', !(cfg.clearable && isValid));
  }
}

function syncAllCustomDatePickers() {
  Object.keys(CUSTOM_DATE_PICKER_CONFIGS).forEach((id) => syncCustomDatePickerVisual(id));
}

function setCustomDatePickerValue(id, val, { emit = false } = {}) {
  const input = document.getElementById(id);
  if (!input) return;
  input.value = val || '';
  syncCustomDatePickerVisual(id);
  if (emit) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function bindCustomDatePickerPortalEvents() {
  if (customDatePickerState.listenersBound) return;
  customDatePickerState.listenersBound = true;

  const portal = document.getElementById('finlogDatePickerPortal');
  if (portal) {
    portal.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    portal.addEventListener('click', (e) => {
      e.stopPropagation();
      const activeId = customDatePickerState.activeId;
      const cfg = CUSTOM_DATE_PICKER_CONFIGS[activeId];
      if (!activeId || !cfg) return;

      const btn = e.target.closest('button[data-dp-action]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.dpAction;

      if (action === 'prev-year') {
        customDatePickerState.viewYear = Math.max(1900, customDatePickerState.viewYear - 1);
        renderCustomDatePickerPortal();
        positionCustomDatePickerPortal();
        return;
      }
      if (action === 'next-year') {
        customDatePickerState.viewYear = Math.min(2100, customDatePickerState.viewYear + 1);
        renderCustomDatePickerPortal();
        positionCustomDatePickerPortal();
        return;
      }
      if (action === 'prev-month') {
        customDatePickerState.viewMonth -= 1;
        if (customDatePickerState.viewMonth < 1) {
          customDatePickerState.viewMonth = 12;
          customDatePickerState.viewYear = Math.max(1900, customDatePickerState.viewYear - 1);
        }
        renderCustomDatePickerPortal();
        positionCustomDatePickerPortal();
        return;
      }
      if (action === 'next-month') {
        customDatePickerState.viewMonth += 1;
        if (customDatePickerState.viewMonth > 12) {
          customDatePickerState.viewMonth = 1;
          customDatePickerState.viewYear = Math.min(2100, customDatePickerState.viewYear + 1);
        }
        renderCustomDatePickerPortal();
        positionCustomDatePickerPortal();
        return;
      }
      if (action === 'toggle-ym') {
        customDatePickerState.subView = customDatePickerState.subView === 'ym' ? 'days' : 'ym';
        renderCustomDatePickerPortal();
        positionCustomDatePickerPortal();
        return;
      }
      if (action === 'pick-day') {
        const dateVal = btn.dataset.dpValue || '';
        if (isValidIsoDateStr(dateVal)) {
          setCustomDatePickerValue(activeId, dateVal, { emit: true });
          closeCustomDatePicker();
        }
        return;
      }
      if (action === 'pick-month') {
        const ymVal = btn.dataset.dpValue || '';
        if (cfg.mode === 'month') {
          if (isValidIsoMonthStr(ymVal)) {
            setCustomDatePickerValue(activeId, ymVal, { emit: true });
            closeCustomDatePicker();
          }
        } else {
          const mNum = Number(btn.dataset.dpMonth || 0);
          if (mNum >= 1 && mNum <= 12) {
            customDatePickerState.viewMonth = mNum;
            customDatePickerState.subView = 'days';
            renderCustomDatePickerPortal();
            positionCustomDatePickerPortal();
          }
        }
        return;
      }
      if (action === 'quick') {
        const qVal = btn.dataset.dpValue || '';
        if (qVal === '__CLEAR__') {
          setCustomDatePickerValue(activeId, '', { emit: true });
          closeCustomDatePicker();
          return;
        }
        if (cfg.mode === 'month' && isValidIsoMonthStr(qVal)) {
          setCustomDatePickerValue(activeId, qVal, { emit: true });
          closeCustomDatePicker();
          return;
        }
        if (cfg.mode === 'date' && isValidIsoDateStr(qVal)) {
          setCustomDatePickerValue(activeId, qVal, { emit: true });
          closeCustomDatePicker();
        }
      }
    });
  }

  window.addEventListener(
    'resize',
    () => {
      if (customDatePickerState.activeId) {
        positionCustomDatePickerPortal();
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    (e) => {
      if (!customDatePickerState.activeId) return;
      const p = document.getElementById('finlogDatePickerPortal');
      if (p && e.target && p.contains(e.target)) return;
      const trigger = document.getElementById(`finlogDateTrigger-${customDatePickerState.activeId}`);
      if (!trigger || trigger.offsetParent === null) {
        closeCustomDatePicker();
        return;
      }
      const rect = trigger.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 640;
      if (rect.bottom < 0 || rect.top > vh) {
        closeCustomDatePicker();
        return;
      }
      positionCustomDatePickerPortal();
    },
    { capture: true, passive: true }
  );
}

function initCustomDatePickers() {
  Object.entries(CUSTOM_DATE_PICKER_CONFIGS).forEach(([id, cfg]) => {
    const input = document.getElementById(id);
    if (!input) return;

    let field = document.querySelector(`.finlog-date-field[data-picker-id="${id}"]`);
    if (!field) {
      field = document.createElement('div');
      field.className = 'finlog-date-field';
      field.dataset.pickerId = id;
      field.innerHTML = `
        <button type="button" class="finlog-date-trigger" id="finlogDateTrigger-${escapeHtml(id)}" aria-haspopup="dialog" aria-expanded="false">
          <span class="finlog-date-trigger-left">
            ${DATE_PICKER_CAL_SVG}
            <span class="finlog-date-trigger-text is-placeholder">${escapeHtml(cfg.placeholder)}</span>
          </span>
          ${CARET_SVG}
        </button>
        ${
          cfg.clearable
            ? `<button type="button" class="finlog-date-clear-btn hidden" id="finlogDateClear-${escapeHtml(id)}" title="날짜 지우기" aria-label="날짜 지우기">${DATE_PICKER_CLEAR_SVG}</button>`
            : ''
        }
      `;
      input.insertAdjacentElement('afterend', field);

      const triggerBtn = field.querySelector('.finlog-date-trigger');
      if (triggerBtn) {
        triggerBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleCustomDatePicker(id);
        });
      }

      const clearBtn = field.querySelector('.finlog-date-clear-btn');
      if (clearBtn) {
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          setCustomDatePickerValue(id, '', { emit: true });
          if (customDatePickerState.activeId === id) {
            closeCustomDatePicker();
          }
        });
      }
    }

    const label = document.querySelector(`label[for="${id}"]`);
    if (label && label.dataset.dpBound !== '1') {
      label.dataset.dpBound = '1';
      label.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleCustomDatePicker(id);
      });
    }
  });

  bindCustomDatePickerPortalEvents();
  syncAllCustomDatePickers();
}

function getCustomDatePickerQuickChips(cfg) {
  const todayStr = getTodayDateStr();
  const currYm = getCurrentYearMonth();
  const prevYm = getPrevMonth(currYm);

  if (cfg.mode === 'month') {
    return [
      { label: '지난달', value: prevYm },
      { label: '이번 달', value: currYm }
    ];
  }

  if (cfg.preset === 'maturity') {
    const firstDateVal = document.getElementById('assetFirstDepositDate')?.value || '';
    const baseDate = isValidIsoDateStr(firstDateVal) ? firstDateVal : todayStr;
    return [
      { label: '+1년', value: shiftIsoDateYearsClamped(baseDate, 1) },
      { label: '+2년', value: shiftIsoDateYearsClamped(baseDate, 2) },
      { label: '+3년', value: shiftIsoDateYearsClamped(baseDate, 3) },
      ...(cfg.clearable ? [{ label: '지우기', value: '__CLEAR__', isClear: true }] : [])
    ];
  }

  if (cfg.preset === 'backfill-start') {
    return [
      { label: '오늘', value: todayStr },
      { label: '이번 달 1일', value: getFirstDayOfMonthStr(currYm) },
      { label: '1년 전', value: shiftIsoDateYearsClamped(todayStr, -1) }
    ];
  }

  return [
    { label: '오늘', value: todayStr },
    { label: '이번 달 1일', value: getFirstDayOfMonthStr(currYm) },
    { label: '지난달 1일', value: getFirstDayOfMonthStr(prevYm) },
    ...(cfg.clearable ? [{ label: '지우기', value: '__CLEAR__', isClear: true }] : [])
  ];
}

function renderCustomDatePickerPortal() {
  const portal = document.getElementById('finlogDatePickerPortal');
  const id = customDatePickerState.activeId;
  const cfg = CUSTOM_DATE_PICKER_CONFIGS[id];
  const input = document.getElementById(id);
  if (!portal || !cfg || !input) return;

  const selectedVal = String(input.value || '').trim();
  const todayStr = getTodayDateStr();
  const y = customDatePickerState.viewYear;
  const m = customDatePickerState.viewMonth;
  const quickChips = getCustomDatePickerQuickChips(cfg);

  const quickRowHtml = `
    <div class="finlog-dp-quick-row">
      ${quickChips
        .map(
          (chip) => `
          <button
            type="button"
            class="finlog-dp-quick-chip ${chip.isClear ? 'is-clear' : ''}"
            data-dp-action="quick"
            data-dp-value="${escapeHtml(chip.value)}"
          >${escapeHtml(chip.label)}</button>
        `
        )
        .join('')}
    </div>
  `;

  let bodyHtml = '';

  if (cfg.mode === 'month') {
    const currYm = getCurrentYearMonth();
    const selYm = isValidIsoMonthStr(selectedVal) ? selectedVal : '';
    let monthsHtml = '';
    for (let monthNum = 1; monthNum <= 12; monthNum++) {
      const ymVal = `${y}-${String(monthNum).padStart(2, '0')}`;
      const isSelected = ymVal === selYm;
      const isCurrent = ymVal === currYm;
      monthsHtml += `
        <button
          type="button"
          class="month-cell-btn finlog-dp-month-cell ${isSelected ? 'active' : ''} ${isCurrent ? 'is-current' : ''}"
          data-dp-action="pick-month"
          data-dp-value="${ymVal}"
          data-dp-month="${monthNum}"
        >${monthNum}월</button>
      `;
    }
    bodyHtml = `
      <div class="finlog-dp-header">
        <button type="button" class="icon-btn finlog-dp-nav-btn" data-dp-action="prev-year" aria-label="이전 연도">${DATE_PICKER_LEFT_SVG}</button>
        <span class="finlog-dp-header-label">${y}년</span>
        <button type="button" class="icon-btn finlog-dp-nav-btn" data-dp-action="next-year" aria-label="다음 연도">${DATE_PICKER_RIGHT_SVG}</button>
      </div>
      <div class="month-grid-12 finlog-dp-month-grid">${monthsHtml}</div>
    `;
  } else if (customDatePickerState.subView === 'ym') {
    const selY = isValidIsoDateStr(selectedVal) ? Number(selectedVal.slice(0, 4)) : -1;
    const selM = isValidIsoDateStr(selectedVal) ? Number(selectedVal.slice(5, 7)) : -1;
    let monthsHtml = '';
    for (let monthNum = 1; monthNum <= 12; monthNum++) {
      const isViewing = monthNum === m;
      const isSelected = y === selY && monthNum === selM;
      monthsHtml += `
        <button
          type="button"
          class="month-cell-btn finlog-dp-month-cell ${isSelected ? 'active' : ''} ${isViewing && !isSelected ? 'is-current' : ''}"
          data-dp-action="pick-month"
          data-dp-month="${monthNum}"
        >${monthNum}월</button>
      `;
    }
    bodyHtml = `
      <div class="finlog-dp-header">
        <button type="button" class="icon-btn finlog-dp-nav-btn" data-dp-action="prev-year" aria-label="이전 연도">${DATE_PICKER_LEFT_SVG}</button>
        <button type="button" class="finlog-dp-title-btn is-open" data-dp-action="toggle-ym" aria-expanded="true">
          <span>${y}년</span>
          <span class="finlog-dp-title-caret">▾</span>
        </button>
        <button type="button" class="icon-btn finlog-dp-nav-btn" data-dp-action="next-year" aria-label="다음 연도">${DATE_PICKER_RIGHT_SVG}</button>
      </div>
      <div class="month-grid-12 finlog-dp-month-grid">${monthsHtml}</div>
    `;
  } else {
    const firstDay = new Date(y, m - 1, 1).getDay();
    const lastDate = new Date(y, m, 0).getDate();
    const prevLastDate = new Date(y, m - 1, 0).getDate();

    let daysHtml = '';
    for (let i = firstDay - 1; i >= 0; i--) {
      daysHtml += `<button type="button" class="cal-day-btn finlog-dp-cal-day muted" disabled>${prevLastDate - i}</button>`;
    }
    for (let d = 1; d <= lastDate; d++) {
      const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isSelected = dateStr === selectedVal;
      const isToday = dateStr === todayStr;
      daysHtml += `
        <button
          type="button"
          class="cal-day-btn finlog-dp-cal-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}"
          data-dp-action="pick-day"
          data-dp-value="${dateStr}"
          aria-pressed="${isSelected ? 'true' : 'false'}"
        >${d}</button>
      `;
    }
    const totalCells = firstDay + lastDate;
    const trailingCount = (7 - (totalCells % 7)) % 7;
    for (let n = 1; n <= trailingCount; n++) {
      daysHtml += `<button type="button" class="cal-day-btn finlog-dp-cal-day muted" disabled>${n}</button>`;
    }

    bodyHtml = `
      <div class="finlog-dp-header">
        <div class="finlog-dp-nav-group">
          <button type="button" class="icon-btn finlog-dp-nav-btn" data-dp-action="prev-year" aria-label="이전 연도">${DATE_PICKER_DOUBLE_LEFT_SVG}</button>
          <button type="button" class="icon-btn finlog-dp-nav-btn" data-dp-action="prev-month" aria-label="이전 달">${DATE_PICKER_LEFT_SVG}</button>
        </div>
        <button type="button" class="finlog-dp-title-btn" data-dp-action="toggle-ym" aria-expanded="false" title="연·월 빠른 선택">
          <span>${y}년 ${m}월</span>
          <span class="finlog-dp-title-caret">▾</span>
        </button>
        <div class="finlog-dp-nav-group">
          <button type="button" class="icon-btn finlog-dp-nav-btn" data-dp-action="next-month" aria-label="다음 달">${DATE_PICKER_RIGHT_SVG}</button>
          <button type="button" class="icon-btn finlog-dp-nav-btn" data-dp-action="next-year" aria-label="다음 연도">${DATE_PICKER_DOUBLE_RIGHT_SVG}</button>
        </div>
      </div>
      <div class="dt-cal-weekdays">
        <span class="sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="sat">토</span>
      </div>
      <div class="dt-cal-days">${daysHtml}</div>
    `;
  }

  portal.setAttribute('aria-label', cfg.mode === 'month' ? '월 선택' : '날짜 선택');
  portal.innerHTML = `${quickRowHtml}${bodyHtml}`;
}

function positionCustomDatePickerPortal() {
  const portal = document.getElementById('finlogDatePickerPortal');
  const id = customDatePickerState.activeId;
  const trigger = id ? document.getElementById(`finlogDateTrigger-${id}`) : null;
  if (!portal || !trigger || portal.classList.contains('hidden')) return;

  const vw = window.innerWidth || document.documentElement.clientWidth || 360;
  const vh = window.innerHeight || document.documentElement.clientHeight || 640;
  const rect = trigger.getBoundingClientRect();

  const popW = portal.offsetWidth || (vw <= 640 ? Math.min(328, vw - 24) : 308);
  const popH = portal.offsetHeight || 320;

  let left;
  if (vw <= 640) {
    left = Math.round((vw - popW) / 2);
  } else {
    left = Math.round(rect.left);
    const maxLeft = Math.max(12, vw - popW - 12);
    left = Math.min(maxLeft, Math.max(12, left));
  }

  const spaceBelow = vh - rect.bottom - 12;
  const spaceAbove = rect.top - 12;
  let isFlippedUp = false;
  let top = Math.round(rect.bottom + 6);

  if (spaceBelow < popH && spaceAbove > spaceBelow) {
    isFlippedUp = true;
    top = Math.round(rect.top - popH - 6);
  }
  const maxTop = Math.max(12, vh - popH - 12);
  top = Math.min(maxTop, Math.max(12, top));

  portal.classList.toggle('is-flipped-up', isFlippedUp);
  portal.style.left = `${left}px`;
  portal.style.top = `${top}px`;
}

function openCustomDatePicker(id) {
  const cfg = CUSTOM_DATE_PICKER_CONFIGS[id];
  const input = document.getElementById(id);
  const trigger = document.getElementById(`finlogDateTrigger-${id}`);
  const portal = document.getElementById('finlogDatePickerPortal');
  if (!cfg || !input || !trigger || !portal) return;

  if (typeof closeAllCustomSelects === 'function') closeAllCustomSelects();
  if (typeof closeDtPopover === 'function') closeDtPopover();
  if (typeof closeMonthPopover === 'function') closeMonthPopover();
  if (typeof closeHeaderUserPopover === 'function') closeHeaderUserPopover();
  if (typeof hideExpTitleSuggestions === 'function') hideExpTitleSuggestions();

  document.querySelectorAll('.finlog-date-trigger.open').forEach((btn) => {
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  });

  const val = String(input.value || '').trim();
  const now = new Date();
  let y = now.getFullYear();
  let m = now.getMonth() + 1;
  if (cfg.mode === 'month' && isValidIsoMonthStr(val)) {
    [y, m] = val.split('-').map(Number);
  } else if (cfg.mode === 'date' && isValidIsoDateStr(val)) {
    [y, m] = val.split('-').map(Number);
  }

  customDatePickerState.activeId = id;
  customDatePickerState.viewYear = y;
  customDatePickerState.viewMonth = m;
  customDatePickerState.subView = 'days';

  trigger.classList.add('open');
  trigger.setAttribute('aria-expanded', 'true');

  renderCustomDatePickerPortal();
  portal.classList.remove('hidden');
  portal.style.left = '-9999px';
  portal.style.top = '-9999px';
  positionCustomDatePickerPortal();
}

function toggleCustomDatePicker(id) {
  const portal = document.getElementById('finlogDatePickerPortal');
  if (customDatePickerState.activeId === id && portal && !portal.classList.contains('hidden')) {
    closeCustomDatePicker();
  } else {
    openCustomDatePicker(id);
  }
}

function closeCustomDatePicker() {
  const portal = document.getElementById('finlogDatePickerPortal');
  if (portal) {
    portal.classList.add('hidden');
    portal.classList.remove('is-flipped-up');
    portal.style.left = '';
    portal.style.top = '';
    portal.innerHTML = '';
  }
  document.querySelectorAll('.finlog-date-trigger.open').forEach((btn) => {
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  });
  customDatePickerState.activeId = '';
  customDatePickerState.subView = 'days';
}

// === Global Help Tooltip Portal System (`?`) ===
function helpTipHtml(text, extraClass = '') {
  const safe = escapeHtml(text || '');
  return `<span class="help-tip-btn${extraClass ? ` ${extraClass}` : ''}" role="button" tabindex="0" data-help="${safe}" aria-label="도움말">?</span>`;
}
window.helpTipHtml = helpTipHtml;

let helpTooltipsInitialized = false;

function initHelpTooltips() {
  if (helpTooltipsInitialized) return;
  helpTooltipsInitialized = true;

  const getPopover = () => document.getElementById('finlogTooltipPopover');
  let hoverTimer = null;
  let activeTrigger = null;
  let isPinned = false;

  const clearHoverTimer = () => {
    if (hoverTimer) {
      clearTimeout(hoverTimer);
      hoverTimer = null;
    }
  };

  const hideTooltip = () => {
    clearHoverTimer();
    const pop = getPopover();
    if (pop) {
      pop.classList.add('hidden');
      pop.classList.remove('is-bottom', 'is-visible');
      pop.textContent = '';
    }
    if (activeTrigger) {
      activeTrigger.classList.remove('is-open');
      activeTrigger.setAttribute('aria-expanded', 'false');
    }
    activeTrigger = null;
    isPinned = false;
  };

  const positionTooltip = (trigger, pop) => {
    const rect = trigger.getBoundingClientRect();
    const popW = pop.offsetWidth || 220;
    const popH = pop.offsetHeight || 40;
    const vw = window.innerWidth || document.documentElement.clientWidth || 360;
    const vh = window.innerHeight || document.documentElement.clientHeight || 640;

    let isBottom = rect.top < popH + 12;
    let top = isBottom ? rect.bottom + 8 : rect.top - popH - 8;
    if (isBottom && top + popH > vh - 12 && rect.top > vh - rect.bottom) {
      isBottom = false;
      top = Math.max(12, rect.top - popH - 8);
    }

    const centerX = rect.left + rect.width / 2;
    const minLeft = 12;
    const maxLeft = Math.max(minLeft, vw - popW - 12);
    const left = Math.min(maxLeft, Math.max(minLeft, centerX - popW / 2));
    const arrowX = Math.min(popW - 14, Math.max(14, centerX - left));

    pop.classList.toggle('is-bottom', isBottom);
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
    pop.style.setProperty('--tip-arrow-x', `${Math.round(arrowX)}px`);
  };

  const showTooltip = (trigger, pinned = false) => {
    const pop = getPopover();
    if (!pop || !trigger) return;
    const helpText = trigger.getAttribute('data-help') || '';
    if (!helpText.trim()) return;
    if (trigger.offsetParent === null) return;

    if (activeTrigger && activeTrigger !== trigger) {
      activeTrigger.classList.remove('is-open');
      activeTrigger.setAttribute('aria-expanded', 'false');
    }

    activeTrigger = trigger;
    isPinned = pinned;
    trigger.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');

    pop.textContent = helpText;
    pop.classList.remove('hidden', 'is-bottom', 'is-visible');
    pop.style.left = '-9999px';
    pop.style.top = '-9999px';
    positionTooltip(trigger, pop);
    requestAnimationFrame(() => {
      if (activeTrigger === trigger) {
        pop.classList.add('is-visible');
      }
    });
  };

  document.addEventListener('mouseover', (e) => {
    const btn = e.target.closest?.('.help-tip-btn[data-help]');
    if (!btn) return;
    if (isPinned && activeTrigger === btn) return;
    if (isPinned && activeTrigger !== btn) return;
    clearHoverTimer();
    hoverTimer = setTimeout(() => {
      showTooltip(btn, false);
    }, 110);
  });

  document.addEventListener('mouseout', (e) => {
    const btn = e.target.closest?.('.help-tip-btn[data-help]');
    if (!btn) return;
    if (e.relatedTarget && btn.contains(e.relatedTarget)) return;
    clearHoverTimer();
    if (!isPinned && activeTrigger === btn) {
      hideTooltip();
    }
  });

  document.addEventListener('focusin', (e) => {
    const btn = e.target.closest?.('.help-tip-btn[data-help]');
    if (!btn) return;
    if (isPinned) return;
    clearHoverTimer();
    hoverTimer = setTimeout(() => {
      showTooltip(btn, false);
    }, 110);
  });

  document.addEventListener('focusout', (e) => {
    const btn = e.target.closest?.('.help-tip-btn[data-help]');
    if (!btn) return;
    clearHoverTimer();
    if (!isPinned && activeTrigger === btn) {
      hideTooltip();
    }
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.help-tip-btn[data-help]');
    if (btn) {
      e.stopPropagation();
      e.preventDefault();
      clearHoverTimer();
      if (activeTrigger === btn && isPinned) {
        hideTooltip();
      } else {
        showTooltip(btn, true);
      }
      return;
    }
    const pop = getPopover();
    if (pop && pop.contains(e.target)) return;
    if (activeTrigger) {
      hideTooltip();
    }
  }, true);

  document.addEventListener('keydown', (e) => {
    const btn = e.target.closest?.('.help-tip-btn[data-help]');
    if (btn && (e.key === 'Enter' || e.key === ' ')) {
      e.stopPropagation();
      e.preventDefault();
      clearHoverTimer();
      if (activeTrigger === btn && isPinned) {
        hideTooltip();
      } else {
        showTooltip(btn, true);
      }
      return;
    }
    if (e.key === 'Escape' && activeTrigger) {
      e.preventDefault();
      e.stopPropagation();
      hideTooltip();
    }
  }, true);

  window.addEventListener('scroll', () => {
    if (activeTrigger) hideTooltip();
  }, { capture: true, passive: true });

  window.addEventListener('resize', () => {
    if (activeTrigger) hideTooltip();
  }, { passive: true });

  window.hideFinlogHelpTooltip = hideTooltip;
}

