// Banksalad Ledger (뱅크샐러드 가계부) Frontend Module

const INBOX_LABEL_NAME = 'finlog-synced';
const INBOX_PROD_WEBHOOK_URL = 'https://ourfinlog.web.app/api/inbox/webhook';
const inboxInFlightActionIds = new Set();

function getAssetsForLedger(ledgerId) {
  if (!ledgerId) return [];
  const profile = state.allProfiles && state.allProfiles[ledgerId];
  if (profile && Array.isArray(profile.assets)) {
    return profile.assets;
  }
  if (ledgerId === state.currentUser && Array.isArray(state.rawAssets)) {
    return state.rawAssets;
  }
  return [];
}

function getInboxItemById(id) {
  return (state.inboxData?.items || []).find((it) => it.id === id) || null;
}

function getInboxRecommendLabel(source) {
  switch (source) {
    case 'history':
      return '과거 내역 추천';
    case 'payment_method':
      return '결제수단 추천';
    case 'category_map':
      return '분류 자동 매핑';
    default:
      return '';
  }
}

function formatInboxTimestamp(isoStr) {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}.${m}.${day} ${hh}:${mm}`;
}

function formatInboxShortTimestamp(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr);
  const y = String(d.getFullYear()).slice(2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}.${m}.${day} ${hh}:${mm}`;
}

function formatInboxExcelDatetime(dtStr) {
  if (!dtStr) return '-';
  const [datePart, timePart] = String(dtStr).trim().split(/[T ]/);
  const cleanDate = (datePart || '').replace(/-/g, '.');
  const shortDate = /^\d{4}\.\d{2}\.\d{2}$/.test(cleanDate) ? cleanDate.slice(2) : cleanDate;
  const cleanTime = timePart ? timePart.slice(0, 5) : '';
  return cleanTime ? `${shortDate} ${cleanTime}` : shortDate || '-';
}

function maskInboxToken(token) {
  const str = String(token || '');
  if (!str) return '미발급';
  if (str.length <= 12) return '••••••••';
  return `${str.slice(0, 6)}••••••••••••${str.slice(-6)}`;
}

function syncInboxBadges() {
  const pendingCount = Number(
    state.inboxData?.counts?.pending ?? state.inboxPendingCount ?? 0
  );
  state.inboxPendingCount = pendingCount;

  const bannerEl = document.getElementById('inboxPendingAlertBanner');
  const bannerTextEl = document.getElementById('inboxPendingAlertText');
  if (bannerEl) {
    if (pendingCount > 0) {
      if (bannerTextEl) {
        bannerTextEl.textContent = '검수 대기 중인 뱅크샐러드 내역이 있어요';
      }
      bannerEl.classList.remove('hidden');
    } else {
      bannerEl.classList.add('hidden');
    }
  }

  const pillEl = document.getElementById('inboxPendingSummaryPill');
  if (pillEl) {
    pillEl.textContent = `대기 ${pendingCount}건`;
    pillEl.classList.toggle('has-pending', pendingCount > 0);
  }

  const syncLogs = state.inboxData?.syncLogs || [];
  const lastWebhookOk = syncLogs.find((l) => l.source === 'webhook' && l.status === 'success');
  const dotEl = document.getElementById('gmailSyncStatusDot');
  if (dotEl) {
    dotEl.classList.toggle('connected', Boolean(lastWebhookOk));
  }

  if (
    document.body.classList.contains('is-home-view') &&
    typeof renderHomeDashboard === 'function'
  ) {
    renderHomeDashboard();
  }
  if (typeof renderHeaderUserPopover === 'function') {
    renderHeaderUserPopover();
  }
}

function applyInboxState(inbox) {
  state.inboxData = inbox || null;
  if (inbox && inbox.counts && typeof inbox.counts.pending === 'number') {
    state.inboxPendingCount = inbox.counts.pending;
  }

  const validIds = new Set(
    (inbox?.items || [])
      .filter((it) => it.status === state.inboxStatusTab)
      .map((it) => it.id)
  );
  state.inboxSelectedIds = (state.inboxSelectedIds || []).filter((id) => validIds.has(id));

  syncInboxBadges();
  if (document.body.classList.contains('is-inbox-view')) {
    renderInboxView();
  }
  const gmailModal = document.getElementById('gmailSyncModal');
  if (gmailModal && !gmailModal.classList.contains('hidden')) {
    renderGmailSyncModal();
  }
}

async function loadInboxState() {
  const res = await apiCall('/api/inbox');
  applyInboxState(res.inbox);
  return res.inbox;
}

function openInboxView() {
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));

  const inboxPanel = document.getElementById('tab-inbox');
  if (inboxPanel) inboxPanel.classList.add('active');
  document.body.classList.add('is-inbox-view');

  if (typeof saveAuthSession === 'function') {
    saveAuthSession('inbox', state.currentUser);
  }
  if (typeof syncHeaderUserBadge === 'function') {
    syncHeaderUserBadge();
  }

  renderInboxView();
  loadInboxState().catch((err) => showToast(err.message));
}

function getFilteredInboxItems() {
  const items = (state.inboxData?.items || []).filter((it) => it.status === state.inboxStatusTab);
  const keyword = String(state.inboxSearchQuery || '').trim().toLowerCase();

  return items
    .filter((it) => {
      if (state.inboxFilterMonth !== 'ALL') {
        const ym = String(it.datetime || it.rawDate || '').slice(0, 7);
        if (ym !== state.inboxFilterMonth) return false;
      }
      if (state.inboxFilterType !== 'ALL') {
        const t = it.rawType || '지출';
        if (t !== state.inboxFilterType) return false;
      }
      if (state.inboxFilterLedger !== 'ALL') {
        if (it.targetLedgerId !== state.inboxFilterLedger) return false;
      }
      if (keyword) {
        const hay = [
          it.title,
          it.rawTitle,
          it.place,
          it.memo,
          it.rawMemo,
          it.paymentMethod,
          it.category1,
          it.category2,
          it.rawCategory1,
          it.rawCategory2
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(keyword)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const cmp = String(b.datetime || b.createdAt || '').localeCompare(String(a.datetime || a.createdAt || ''));
      if (cmp !== 0) return cmp;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
}

function syncInboxFilterOptions() {
  const items = state.inboxData?.items || [];
  const monthSel = document.getElementById('inboxFilterMonth');
  if (monthSel) {
    const months = Array.from(
      new Set(items.map((it) => String(it.datetime || it.rawDate || '').slice(0, 7)).filter((ym) => /^\d{4}-\d{2}$/.test(ym)))
    ).sort((a, b) => b.localeCompare(a));

    if (state.inboxFilterMonth !== 'ALL' && !months.includes(state.inboxFilterMonth)) {
      state.inboxFilterMonth = 'ALL';
    }
    monthSel.innerHTML =
      `<option value="ALL">전체 월</option>` +
      months.map((ym) => `<option value="${escapeHtml(ym)}">${escapeHtml(formatMonthLabel(ym))}</option>`).join('');
    monthSel.value = state.inboxFilterMonth;
  }

  const ledgers = getLedgersList();
  const ledgerSel = document.getElementById('inboxFilterLedger');
  if (ledgerSel) {
    if (state.inboxFilterLedger !== 'ALL' && !ledgers.some((l) => l.id === state.inboxFilterLedger)) {
      state.inboxFilterLedger = 'ALL';
    }
    ledgerSel.innerHTML =
      `<option value="ALL">전체 가계부</option>` +
      ledgers.map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`).join('');
    ledgerSel.value = state.inboxFilterLedger;
  }

  const typeSel = document.getElementById('inboxFilterType');
  if (typeSel) {
    typeSel.value = state.inboxFilterType || 'ALL';
  }

  const bulkLedgerSel = document.getElementById('inboxBulkLedgerSelect');
  if (bulkLedgerSel) {
    const prevVal = bulkLedgerSel.value;
    bulkLedgerSel.innerHTML =
      `<option value="">가계부 일괄 지정...</option>` +
      ledgers.map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`).join('');
    if (prevVal && ledgers.some((l) => l.id === prevVal)) {
      bulkLedgerSel.value = prevVal;
    }
  }

  if (typeof renderCustomSelectVisual === 'function') {
    ['inboxFilterMonth', 'inboxFilterType', 'inboxFilterLedger', 'inboxBulkLedgerSelect'].forEach((id) =>
      renderCustomSelectVisual(id)
    );
  }
}

function syncInboxBulkBar(filteredItems) {
  const bulkBar = document.getElementById('inboxBulkBar');
  if (!bulkBar) return;

  const totalCount = Number(state.inboxData?.counts?.total ?? 0);
  if (state.inboxStatusTab === 'confirmed' || totalCount === 0 || !filteredItems || filteredItems.length === 0) {
    bulkBar.classList.add('hidden');
    bulkBar.classList.remove('has-selection');
    return;
  }
  bulkBar.classList.remove('hidden');

  const selectableIds = filteredItems
    .filter((it) => it.status === state.inboxStatusTab)
    .map((it) => it.id);
  const selectedSet = new Set(state.inboxSelectedIds || []);
  const activeSelectedCount = selectableIds.filter((id) => selectedSet.has(id)).length;
  const isAllChecked = selectableIds.length > 0 && activeSelectedCount === selectableIds.length;
  const isIndeterminate = activeSelectedCount > 0 && activeSelectedCount < selectableIds.length;

  const selectAllCheck = document.getElementById('inboxSelectAllCheck');
  if (selectAllCheck) {
    selectAllCheck.disabled = selectableIds.length === 0;
    selectAllCheck.checked = isAllChecked;
    selectAllCheck.indeterminate = isIndeterminate;
  }

  const tableSelectAllCheck = document.querySelector('#inboxItemsList .inbox-table-select-all');
  if (tableSelectAllCheck) {
    tableSelectAllCheck.disabled = selectableIds.length === 0;
    tableSelectAllCheck.checked = isAllChecked;
    tableSelectAllCheck.indeterminate = isIndeterminate;
  }

  const summaryEl = document.getElementById('inboxSelectedSummary');
  if (summaryEl) {
    summaryEl.textContent = `${activeSelectedCount}건 선택됨`;
  }

  bulkBar.classList.toggle('has-selection', activeSelectedCount > 0);

  const isPendingTab = state.inboxStatusTab === 'pending';
  const bulkLedgerSel = document.getElementById('inboxBulkLedgerSelect');
  const bulkLedgerWrap = document.querySelector('.finlog-select[data-select-id="inboxBulkLedgerSelect"]');
  const bulkExcludeBtn = document.getElementById('inboxBulkExcludeBtn');
  const bulkConfirmBtn = document.getElementById('inboxBulkConfirmBtn');
  const bulkRestoreBtn = document.getElementById('inboxBulkRestoreBtn');

  if (bulkLedgerSel) {
    bulkLedgerSel.classList.toggle('hidden', !isPendingTab);
    bulkLedgerSel.disabled = activeSelectedCount === 0;
  }
  if (bulkLedgerWrap) {
    bulkLedgerWrap.classList.toggle('hidden', !isPendingTab);
  }
  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('inboxBulkLedgerSelect');
  }
  if (bulkExcludeBtn) {
    bulkExcludeBtn.classList.toggle('hidden', !isPendingTab);
    bulkExcludeBtn.disabled = activeSelectedCount === 0;
  }
  if (bulkConfirmBtn) {
    bulkConfirmBtn.classList.toggle('hidden', !isPendingTab);
    bulkConfirmBtn.disabled = activeSelectedCount === 0;
  }
  if (bulkRestoreBtn) {
    bulkRestoreBtn.classList.toggle('hidden', isPendingTab);
    bulkRestoreBtn.disabled = activeSelectedCount === 0;
  }
}

function renderInboxExcelRowHtml(item) {
  const status = item.status || 'pending';
  const isPending = status === 'pending';
  const isConfirmed = status === 'confirmed';
  const isSelected = (state.inboxSelectedIds || []).includes(item.id);
  const isDupSuspect = Boolean(item.possibleDuplicateInDb || item.isDuplicateSuspect);
  const dtStr = item.datetime || (item.rawDate ? `${item.rawDate}T${item.rawTime || '00:00'}` : '');
  const dtFormatted = formatInboxExcelDatetime(dtStr);
  const dtFullTitle = dtStr ? dtStr.replace('T', ' ').slice(0, 16) : '-';
  const itemAmount = Number(item.amount || Math.abs(item.rawAmount || 0));

  const cat1Keys = Object.keys(state.categories || {});
  const curCat1 = cat1Keys.includes(item.category1) ? item.category1 : item.category1 || cat1Keys[0] || '기타';
  const cat2List =
    state.categories?.[curCat1] && state.categories[curCat1].length > 0
      ? state.categories[curCat1]
      : ['기타'];
  const curCat2 = item.category2 || cat2List[0];

  const targetLedgerId =
    (isConfirmed ? item.confirmedLedgerId : item.targetLedgerId) || item.targetLedgerId || 'heehwan';
  const ledger = getLedgerById(targetLedgerId);
  const isDark = typeof isDarkModeActive === 'function' ? isDarkModeActive() : false;
  const pal = computeLedgerPalette(ledger?.color || '#4f46e5', isDark);

  const ledgerAssets = getAssetsForLedger(targetLedgerId);
  const linkedAssetName =
    curCat1 === '저축' && item.linkedAssetId
      ? ledgerAssets.find((a) => a.id === item.linkedAssetId)?.name || ''
      : '';

  const inlineBadges = [];
  if (isDupSuspect && isPending) {
    inlineBadges.push(`<span class="inbox-warn-badge dup">${ACTION_SVGS.warning}<span>중복 의심</span></span>`);
  }
  if (item.isRefund) {
    inlineBadges.push(`<span class="inbox-warn-badge refund">${ACTION_SVGS.refund}<span>환불·취소</span></span>`);
  }
  if (item.isForeignCurrency) {
    const curCode = item.currency && item.currency !== 'KRW' ? ` (${escapeHtml(item.currency)})` : '';
    inlineBadges.push(`<span class="inbox-warn-badge fx">${ACTION_SVGS.currency}<span>외화${curCode}</span></span>`);
  }
  const instMonths = Number(item.installmentMonths || 1);
  if (instMonths > 1) {
    inlineBadges.push(`<span class="inbox-inst-pill">할부 ${instMonths}개월</span>`);
  }
  if (status === 'excluded') {
    inlineBadges.push(`<span class="inbox-status-pill excluded">${escapeHtml(item.autoExcludeReason || '제외')}</span>`);
  }

  const safeId = escapeHtml(item.id);
  const displayTitle = item.title || item.rawTitle || '-';

  let actionsHtml = '';
  if (isPending) {
    actionsHtml = `
      <button type="button" class="btn btn-outline btn-xs inbox-action-btn" data-action="detail" data-id="${safeId}" title="편집">
        ${ACTION_SVGS.edit}<span>편집</span>
      </button>
      <button type="button" class="btn btn-primary btn-xs inbox-action-btn inbox-confirm-btn" data-action="confirm" data-id="${safeId}">
        ${ACTION_SVGS.check}<span>확정</span>
      </button>
      <button type="button" class="btn btn-outline btn-xs inbox-action-btn" data-action="exclude" data-id="${safeId}">제외</button>
    `;
  } else if (isConfirmed) {
    actionsHtml = `
      <button type="button" class="btn btn-outline btn-xs inbox-action-btn" data-action="detail" data-id="${safeId}" title="편집">
        ${ACTION_SVGS.edit}<span>편집</span>
      </button>
      <button type="button" class="btn btn-outline btn-xs inbox-action-btn" data-action="unconfirm" data-id="${safeId}">취소</button>
    `;
  } else {
    actionsHtml = `
      <button type="button" class="btn btn-outline btn-xs inbox-action-btn" data-action="detail" data-id="${safeId}" title="편집">
        ${ACTION_SVGS.edit}<span>편집</span>
      </button>
      <button type="button" class="btn btn-outline btn-xs inbox-action-btn" data-action="restore" data-id="${safeId}">복구</button>
    `;
  }

  return `
    <tr
      class="inbox-excel-row status-${escapeHtml(status)} ${isSelected ? 'is-selected' : ''} ${isDupSuspect && isPending ? 'has-warning' : ''}"
      data-item-id="${safeId}"
    >
      <td class="col-check">
        ${
          !isConfirmed
            ? `<input type="checkbox" class="inbox-item-check" data-id="${safeId}" ${isSelected ? 'checked' : ''} aria-label="항목 선택" />`
            : `<span class="inbox-cell-muted">-</span>`
        }
      </td>
      <td class="col-ledger">
        <span class="inbox-ledger-pill" style="background:${pal.soft}; color:${pal.text}; border-color:${pal.border};">
          <span class="inbox-ledger-pill-icon">${getLedgerIconSvg(ledger?.iconKey)}</span>
          <span>${escapeHtml(ledger?.name || getLedgerLabel(targetLedgerId))}</span>
        </span>
      </td>
      <td class="col-dt" title="${escapeHtml(dtFullTitle)}">${escapeHtml(dtFormatted)}</td>
      <td class="col-title">
        <div class="inbox-excel-title-cell">
          <button type="button" class="inbox-excel-title-btn" data-action="detail" data-id="${safeId}" title="${escapeHtml(displayTitle)}">
            ${escapeHtml(displayTitle)}
          </button>
          ${inlineBadges.length ? `<div class="inbox-excel-chips">${inlineBadges.join('')}</div>` : ''}
        </div>
      </td>
      <td class="col-rec">
        <div class="inbox-excel-rec-cell">
          <div class="inbox-excel-cat-line">
            ${renderCatAvatarHtml(curCat1, 'xs')}
            <span class="inbox-excel-cat-text">${escapeHtml(curCat1)} &gt; ${escapeHtml(curCat2)}</span>
          </div>
          ${
            curCat1 === '저축' && linkedAssetName
              ? `<span class="inbox-excel-asset">${ACTION_SVGS.bank}<span>${escapeHtml(linkedAssetName)}</span></span>`
              : ''
          }
        </div>
      </td>
      <td class="col-amount text-right">
        <strong class="inbox-item-amount ${item.isRefund ? 'is-refund' : ''}">${formatKRW(itemAmount)}</strong>
      </td>
      <td class="col-actions sticky-right">
        <div class="inbox-excel-actions">
          ${actionsHtml}
        </div>
      </td>
    </tr>
  `;
}

function renderInboxView() {
  const counts = state.inboxData?.counts || { pending: 0, confirmed: 0, excluded: 0, total: 0 };
  const totalCount = Number(counts.total ?? (Number(counts.pending || 0) + Number(counts.confirmed || 0) + Number(counts.excluded || 0)));
  const elPending = document.getElementById('inboxCountPending');
  const elConfirmed = document.getElementById('inboxCountConfirmed');
  const elExcluded = document.getElementById('inboxCountExcluded');
  if (elPending) elPending.textContent = String(counts.pending || 0);
  if (elConfirmed) elConfirmed.textContent = String(counts.confirmed || 0);
  if (elExcluded) elExcluded.textContent = String(counts.excluded || 0);

  const filterBar = document.querySelector('#tab-inbox .inbox-filter-bar');
  if (filterBar) {
    filterBar.classList.toggle('hidden', totalCount === 0);
  }

  document.querySelectorAll('#inboxStatusTabs .inbox-status-tab').forEach((btn) => {
    const active = btn.dataset.status === state.inboxStatusTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  const purgeBtn = document.getElementById('inboxPurgeBtn');
  if (purgeBtn) {
    purgeBtn.disabled = Number(counts.confirmed || 0) + Number(counts.excluded || 0) === 0;
  }

  syncInboxFilterOptions();
  const filtered = getFilteredInboxItems();

  const listEl = document.getElementById('inboxItemsList');
  if (!listEl) return;

  if (!state.inboxData) {
    syncInboxBulkBar(filtered);
    listEl.innerHTML = `
      <div class="inbox-empty-state">
        <div class="inbox-empty-icon">${ACTION_SVGS.banksalad}</div>
        <strong>불러오는 중...</strong>
      </div>
    `;
    return;
  }

  if (filtered.length === 0) {
    syncInboxBulkBar(filtered);
    const emptyMsgMap = {
      pending: '대기 내역 없음',
      confirmed: '확정 내역 없음',
      excluded: '제외 내역 없음'
    };
    const pendingActionsHtml =
      state.inboxStatusTab === 'pending'
        ? `<div class="inbox-empty-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="document.getElementById('toggleInboxUploadBtn')?.click()">엑셀 올리기</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('openGmailSyncModalBtn')?.click()">Gmail 연동</button>
          </div>`
        : '';
    listEl.innerHTML = `
      <div class="inbox-empty-state">
        <div class="inbox-empty-icon">${state.inboxStatusTab === 'pending' ? ACTION_SVGS.sparkle : ACTION_SVGS.folderEmpty}</div>
        <strong>${escapeHtml(emptyMsgMap[state.inboxStatusTab] || '내역 없음')}</strong>
        ${pendingActionsHtml}
      </div>
    `;
    return;
  }

  const isConfirmedTab = state.inboxStatusTab === 'confirmed';
  const totalSum = filtered.reduce(
    (acc, it) => acc + Number(it.amount || Math.abs(it.rawAmount || 0)),
    0
  );

  listEl.innerHTML = `
    <div class="inbox-excel-wrap">
      <table class="inbox-excel-table">
        <thead>
          <tr>
            <th class="col-check">
              ${!isConfirmedTab ? `<input type="checkbox" class="inbox-table-select-all" aria-label="전체 선택" />` : ''}
            </th>
            <th class="col-ledger">반영 가계부</th>
            <th class="col-dt">일시</th>
            <th class="col-title">내역명</th>
            <th class="col-rec">추천 분류</th>
            <th class="col-amount text-right">금액</th>
            <th class="col-actions sticky-right">작업</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.map((item) => renderInboxExcelRowHtml(item)).join('')}
        </tbody>
      </table>
    </div>
    <div class="inbox-excel-footer">
      <span class="inbox-excel-footer-count">총 <strong>${filtered.length}</strong>건</span>
      <span class="inbox-excel-footer-sum">합계 <strong>${formatKRW(totalSum)}</strong></span>
    </div>
  `;

  syncInboxBulkBar(filtered);
}

window.confirmInboxItem = async function (id, triggerBtn = null) {
  if (inboxInFlightActionIds.has(id)) return;
  const item = getInboxItemById(id);
  if (!item) return;
  inboxInFlightActionIds.add(id);

  const payload = {
    targetLedgerId: item.targetLedgerId,
    title: String(item.title || '').trim() || item.rawTitle || '미분류 지출',
    category1: item.category1,
    category2: item.category2,
    amount: Number(item.amount || 0),
    datetime: item.datetime,
    place: item.place || '',
    memo: item.memo || '',
    linkedAssetId: item.category1 === '저축' ? item.linkedAssetId || '' : '',
    installmentMonths: Number(item.installmentMonths || 1),
    expensePaymentMethod: item.expensePaymentMethod || '',
    cardId: item.cardId || ''
  };

  try {
    await withButtonLoading(
      triggerBtn,
      async () => {
        try {
          const res = await apiCall(`/api/inbox/items/${encodeURIComponent(id)}/confirm`, {
            method: 'POST',
            body: JSON.stringify(payload)
          });
          if (res.state) applyServerState(res.state);
          if (res.inbox) applyInboxState(res.inbox);
          const ledgerLabel = getLedgerLabel(res.item?.confirmedLedgerId || payload.targetLedgerId);
          showToast(`'${ledgerLabel}' 가계부에 반영되었습니다.`, {
            actionText: '실행 취소',
            duration: 4800,
            onAction: () => window.unconfirmInboxItem(id, true)
          });
        } catch (err) {
          showToast(err.message);
        }
      },
      '반영 중...'
    );
  } finally {
    inboxInFlightActionIds.delete(id);
  }
};

window.unconfirmInboxItem = async function (id, skipConfirm = false) {
  if (!skipConfirm) {
    const ok = await showConfirmModal({
      title: '확정 취소',
      message: '가계부에 반영된 지출 내역을 삭제하고 검수 대기 상태로 되돌리시겠습니까?',
      confirmText: '확정 취소',
      danger: true
    });
    if (!ok) return;
  }

  try {
    const res = await apiCall(`/api/inbox/items/${encodeURIComponent(id)}/unconfirm`, {
      method: 'POST',
      body: JSON.stringify({})
    });
    if (res.state) applyServerState(res.state);
    if (res.inbox) applyInboxState(res.inbox);
    showToast('가계부 반영을 취소하고 검수 대기로 되돌렸습니다.');
  } catch (err) {
    showToast(err.message);
  }
};

window.excludeInboxItem = async function (id) {
  if (inboxInFlightActionIds.has(id)) return;
  inboxInFlightActionIds.add(id);
  try {
    const res = await apiCall(`/api/inbox/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'excluded' })
    });
    if (res.inbox) applyInboxState(res.inbox);
    showToast('항목을 제외했습니다.', {
      actionText: '실행 취소',
      duration: 4800,
      onAction: () => window.restoreInboxItem(id, true)
    });
  } catch (err) {
    showToast(err.message);
  } finally {
    inboxInFlightActionIds.delete(id);
  }
};

window.restoreInboxItem = async function (id, fromUndo = false) {
  try {
    const res = await apiCall(`/api/inbox/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'pending' })
    });
    if (res.inbox) applyInboxState(res.inbox);
    showToast(fromUndo ? '제외를 취소하고 검수 대기로 복구했습니다.' : '검수 대기 상태로 복구했습니다.');
  } catch (err) {
    showToast(err.message);
  }
};

// === Bulk Actions ===
async function handleInboxBulkAssignLedger(targetLedgerId) {
  const ids = [...(state.inboxSelectedIds || [])];
  if (!targetLedgerId || ids.length === 0) return;

  try {
    const res = await apiCall('/api/inbox/bulk', {
      method: 'POST',
      body: JSON.stringify({
        action: 'assign_ledger',
        ids,
        targetLedgerId
      })
    });
    state.inboxSelectedIds = [];
    if (res.inbox) applyInboxState(res.inbox);
    const sel = document.getElementById('inboxBulkLedgerSelect');
    if (sel) sel.value = '';
    if (typeof renderCustomSelectVisual === 'function') {
      renderCustomSelectVisual('inboxBulkLedgerSelect');
    }
    showToast(`${res.processedCount}건의 대상 가계부를 '${getLedgerLabel(targetLedgerId)}'(으)로 지정했습니다.`);
  } catch (err) {
    showToast(err.message);
  }
}

async function handleInboxBulkExclude() {
  const ids = [...(state.inboxSelectedIds || [])];
  if (ids.length === 0) return;

  await withButtonLoading(
    document.getElementById('inboxBulkExcludeBtn'),
    async () => {
      try {
        const res = await apiCall('/api/inbox/bulk', {
          method: 'POST',
          body: JSON.stringify({ action: 'exclude', ids })
        });
        state.inboxSelectedIds = [];
        if (res.inbox) applyInboxState(res.inbox);
        showToast(`${res.processedCount}건을 제외했습니다.`);
      } catch (err) {
        showToast(err.message);
      }
    },
    '처리 중...'
  );
}

async function handleInboxBulkConfirm() {
  const ids = [...(state.inboxSelectedIds || [])];
  if (ids.length === 0) return;

  const selectedItems = ids.map((id) => getInboxItemById(id)).filter(Boolean);
  const byLedger = new Map();
  let dupCount = 0;

  selectedItems.forEach((it) => {
    const label = getLedgerLabel(it.targetLedgerId);
    byLedger.set(label, (byLedger.get(label) || 0) + 1);
    if (it.possibleDuplicateInDb || it.isDuplicateSuspect) dupCount += 1;
  });

  const breakdownText = Array.from(byLedger.entries())
    .map(([label, cnt]) => `${label} ${cnt}건`)
    .join(' · ');

  let message = `${breakdownText} 등 총 ${selectedItems.length}건을 각 가계부에 반영합니다.`;
  if (dupCount > 0) {
    message += `\n\n이 중 ${dupCount}건은 기존 가계부 내역과 중복 의심 항목입니다. 그대로 확정하시겠습니까?`;
  }

  const ok = await showConfirmModal({
    title: `선택한 ${selectedItems.length}건 일괄 확정`,
    message,
    confirmText: '일괄 확정',
    danger: dupCount > 0
  });
  if (!ok) return;

  await withButtonLoading(
    document.getElementById('inboxBulkConfirmBtn'),
    async () => {
      try {
        const res = await apiCall('/api/inbox/bulk', {
          method: 'POST',
          body: JSON.stringify({ action: 'confirm', ids })
        });
        state.inboxSelectedIds = [];
        if (res.state) applyServerState(res.state);
        if (res.inbox) applyInboxState(res.inbox);
        const skipSuffix = res.skippedCount > 0 ? ` (${res.skippedCount}건 건너뜀)` : '';
        showToast(`${res.processedCount}건을 가계부에 일괄 반영했습니다.${skipSuffix}`);
      } catch (err) {
        showToast(err.message);
      }
    },
    '확정 중...'
  );
}

async function handleInboxBulkRestore() {
  const ids = [...(state.inboxSelectedIds || [])];
  if (ids.length === 0) return;

  await withButtonLoading(
    document.getElementById('inboxBulkRestoreBtn'),
    async () => {
      try {
        const res = await apiCall('/api/inbox/bulk', {
          method: 'POST',
          body: JSON.stringify({ action: 'restore', ids })
        });
        state.inboxSelectedIds = [];
        if (res.inbox) applyInboxState(res.inbox);
        showToast(`${res.processedCount}건을 검수 대기로 복구했습니다.`);
      } catch (err) {
        showToast(err.message);
      }
    },
    '복구 중...'
  );
}

async function handleInboxPurge() {
  const counts = state.inboxData?.counts || { confirmed: 0, excluded: 0 };
  const targetCount = Number(counts.confirmed || 0) + Number(counts.excluded || 0);
  if (targetCount === 0) return;

  const ok = await showConfirmModal({
    title: '완료·제외 항목 정리',
    message: `확정됨(${counts.confirmed || 0}건) 및 제외됨(${counts.excluded || 0}건) 항목 총 ${targetCount}건을 뱅크샐러드 가계부 목록에서 비우시겠습니까?\n(이미 가계부에 반영된 지출 내역은 그대로 유지됩니다.)`,
    confirmText: '정리하기',
    danger: true
  });
  if (!ok) return;

  await withButtonLoading(
    document.getElementById('inboxPurgeBtn'),
    async () => {
      try {
        const res = await apiCall('/api/inbox/cleanup', {
          method: 'POST',
          body: JSON.stringify({ statuses: ['confirmed', 'excluded'] })
        });
        if (res.inbox) applyInboxState(res.inbox);
        showToast(`${res.removedCount || 0}건이 정리되었습니다.`);
      } catch (err) {
        showToast(err.message);
      }
    },
    '정리 중...'
  );
}

// === Integrated Expense Modal (#expenseModal) for Banksalad Edit & Confirm ===
function renderExpBanksaladOriginBanner(item) {
  const banner = document.getElementById('expBanksaladOriginBanner');
  if (!banner || !item) return;

  const badges = [];
  if ((item.possibleDuplicateInDb || item.isDuplicateSuspect) && item.status === 'pending') {
    badges.push(`<span class="inbox-warn-badge dup">${ACTION_SVGS.warning}<span>중복 의심</span></span>`);
  }
  if (item.isRefund) {
    badges.push(`<span class="inbox-warn-badge refund">${ACTION_SVGS.refund}<span>환불·취소</span></span>`);
  }
  if (item.isForeignCurrency) {
    badges.push(`<span class="inbox-warn-badge fx">${ACTION_SVGS.currency}<span>외화 (${escapeHtml(item.currency || '')})</span></span>`);
  }
  if (Number(item.installmentMonths || 1) > 1) {
    badges.push(`<span class="inbox-inst-pill">할부 ${Number(item.installmentMonths)}개월</span>`);
  }
  const recLabel = getInboxRecommendLabel(item.recommendSource);
  if (recLabel) {
    badges.push(`<span class="inbox-recommend-pill">${ACTION_SVGS.sparkle}<span>${escapeHtml(recLabel)}</span></span>`);
  }

  const rawDtSrc = item.rawDate
    ? `${item.rawDate}${item.rawTime ? `T${item.rawTime}` : ''}`
    : item.datetime;
  const rawDt = formatInboxExcelDatetime(rawDtSrc);
  const rawCat = `${item.rawCategory1 || '-'} > ${item.rawCategory2 || '-'}`;
  const payMethod = item.paymentMethod || '결제수단 미상';

  banner.innerHTML = `
    <div class="inbox-origin-line">
      <div class="inbox-origin-meta">
        <span class="inbox-origin-tag">[원본]</span>
        <span>${escapeHtml(rawDt)} · ${escapeHtml(rawCat)} · ${escapeHtml(payMethod)}</span>
      </div>
      ${badges.length ? `<div class="inbox-origin-badges">${badges.join('')}</div>` : ''}
    </div>
    ${
      item.status === 'confirmed'
        ? `<div class="inbox-origin-confirmed-note">확정됨</div>`
        : ''
    }
  `;
  banner.classList.remove('hidden');
}

window.openInboxExpenseEditModal = function (id) {
  const item = getInboxItemById(id);
  if (!item) return;
  if (typeof clearPassiveToasts === 'function') clearPassiveToasts();

  resetExpenseForm();

  const formEl = document.getElementById('expenseForm');
  const ledgers = getLedgersList();
  const baseLedgerId =
    item.status === 'confirmed' ? item.confirmedLedgerId || item.targetLedgerId : item.targetLedgerId;
  const targetLedgerId = ledgers.some((l) => l.id === baseLedgerId)
    ? baseLedgerId
    : ledgers[0]?.id || 'heehwan';

  if (formEl) {
    formEl.dataset.inboxItemId = id;
    formEl.dataset.ownerKey = targetLedgerId;
  }
  state.editingInboxItemId = id;

  const targetLedgerSel = document.getElementById('expTargetLedger');
  const targetLedgerGroup = document.getElementById('expTargetLedgerGroup');
  if (targetLedgerSel) {
    targetLedgerSel.innerHTML = ledgers
      .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
      .join('');
    targetLedgerSel.value = targetLedgerId;
    targetLedgerSel.disabled = item.status === 'confirmed';
  }
  if (targetLedgerGroup) {
    targetLedgerGroup.classList.remove('hidden');
  }

  renderExpBanksaladOriginBanner(item);

  document.getElementById('expTitle').value = item.title || item.rawTitle || '';

  const cat1Sel = document.getElementById('expCategory1');
  const cat1Keys = Object.keys(state.categories || {});
  const itemEntryType =
    item.entryType === 'transfer' || item.rawType === '이체' || item.category1 === '저축'
      ? 'transfer'
      : 'expense';
  const resolvedCat1 = cat1Keys.includes(item.category1) ? item.category1 : cat1Keys[0] || '';
  if (cat1Sel && resolvedCat1) {
    cat1Sel.value = resolvedCat1;
  }
  updateExpCategory2Options(item.category2 || '');

  state.expModalContext = 'ledger';
  state.editingTxType = itemEntryType;
  state.expTxType = itemEntryType;
  state.expTransferSub = itemEntryType === 'transfer' && item.category1 === '저축' ? 'saving' : 'normal';
  if (typeof populateExpTransferCategorySelect === 'function') {
    populateExpTransferCategorySelect(
      itemEntryType === 'transfer' && item.category1 !== '저축'
        ? item.category2 || ''
        : getTransferCategoriesList()[0]
    );
  }

  const instMonths = Number(item.installmentMonths || 1);
  const instCheck = document.getElementById('expInstallmentCheck');
  const instSel = document.getElementById('expInstallmentMonths');
  const isInst = instMonths > 1 && itemEntryType === 'expense' && resolvedCat1 !== '저축';
  if (instCheck) instCheck.checked = isInst;
  if (instSel) instSel.value = String(isInst ? instMonths : 2);

  const inboxPm = typeof item.expensePaymentMethod === 'string' ? item.expensePaymentMethod : '';
  const hasInboxCardMaster = Boolean(item.cardId && typeof getCardById === 'function' && getCardById(item.cardId));
  state.expLegacyRawPm = itemEntryType === 'expense' && (inboxPm === 'pay' || inboxPm === 'other') ? inboxPm : '';
  state.expPaymentMethod = itemEntryType === 'transfer' ? 'transfer' : inboxPm;
  state.expDeletedCardSnapshotName = !hasInboxCardMaster && item.cardName ? item.cardName : '';
  state.expClearCardSnapshot = false;

  if (typeof syncExpModalFieldsByType === 'function') {
    syncExpModalFieldsByType({ isEdit: false, isInbox: true });
  }
  toggleSavingLinkBanner();
  if (itemEntryType === 'expense' && resolvedCat1 !== '저축') {
    if (instCheck) instCheck.checked = isInst;
    if (instSel) instSel.value = String(isInst ? instMonths : 2);
  }

  populateLinkedAssetSelect(item.linkedAssetId || '', targetLedgerId);
  if (itemEntryType === 'transfer' && state.expTransferSub === 'saving' && item.linkedAssetId) {
    const linkedSel = document.getElementById('expLinkedAsset');
    if (linkedSel) linkedSel.value = item.linkedAssetId;
  }
  if (typeof populateExpCardSelect === 'function') {
    populateExpCardSelect(
      hasInboxCardMaster ? item.cardId : '',
      targetLedgerId,
      state.expDeletedCardSnapshotName
    );
  }
  if (typeof syncExpPaymentMethodUI === 'function') {
    syncExpPaymentMethodUI({ preserveInstallment: true });
  }

  document.getElementById('expAmount').value = formatCommaNumber(item.amount || Math.abs(item.rawAmount || 0));
  const dtStr =
    item.datetime ||
    (item.rawDate ? `${item.rawDate}T${item.rawTime || '00:00'}` : getCurrentLocalDatetime());
  setCustomDatetimeValue(dtStr.slice(0, 16));
  document.getElementById('expPlace').value = item.place || '';
  document.getElementById('expMemo').value = item.memo || '';

  const isConfirmed = item.status === 'confirmed';
  document.getElementById('expenseFormTitle').textContent = isConfirmed
    ? '뱅크샐러드 내역 확인'
    : '뱅크샐러드 내역 편집';

  // Disable income tab in inbox edit mode (allow expense <-> transfer)
  document.querySelectorAll('#expTypeSwitcher [data-tx-type]').forEach((btn) => {
    const isInc = btn.dataset.txType === 'income';
    btn.disabled = isInc || isConfirmed;
  });

  const draftBtn = document.getElementById('expenseInboxDraftBtn');
  if (draftBtn) {
    draftBtn.classList.toggle('hidden', isConfirmed);
  }
  const submitBtn = document.getElementById('expenseSubmitBtn');
  if (submitBtn) {
    submitBtn.textContent = isConfirmed ? '확정 완료됨' : '저장 후 확정';
    submitBtn.disabled = isConfirmed;
  }

  updateInstallmentPreview();

  // AC-10: Lock all editable form controls in read-only confirmed inbox view (after updateInstallmentPreview so chip/select disabled states aren't overwritten)
  if (isConfirmed) {
    [
      'expTitle',
      'expAmount',
      'expPlace',
      'expMemo'
    ].forEach((elId) => {
      const el = document.getElementById(elId);
      if (el) {
        el.readOnly = true;
        el.disabled = true;
      }
    });
    [
      'expTargetLedger',
      'expCategory1',
      'expCategory2',
      'expIncomeCategory',
      'expTransferCategory',
      'expLinkedAsset',
      'expCardId',
      'expInstallmentCheck',
      'expInstallmentMonths',
      'dtPickerTriggerBtn',
      'goManageCategoryBtn',
      'toggleQuickNewAssetBtn',
      'toggleQuickNewCardBtn',
      'openCardManageFromExpBtn'
    ].forEach((elId) => {
      const el = document.getElementById(elId);
      if (el) el.disabled = true;
    });
    document
      .querySelectorAll(
        '#expenseForm .payment-method-btn, #expQuickAmountBar button, #expTransferSubSwitcher button, #expInstallmentInputArea .inst-chip'
      )
      .forEach((btn) => {
        btn.disabled = true;
      });
  }

  if (typeof syncExpenseModalLedgerBadge === 'function') syncExpenseModalLedgerBadge();
  syncAllCustomSelects();

  document.getElementById('expenseModal').classList.remove('hidden');
  if (!isConfirmed) {
    setTimeout(() => {
      document.getElementById('expTitle')?.focus();
    }, 50);
  }
};

window.submitInboxExpenseModal = async function (confirmAfter = false) {
  const formEl = document.getElementById('expenseForm');
  const id = formEl?.dataset?.inboxItemId || state.editingInboxItemId;
  if (!id) return;

  const targetLedgerId = document.getElementById('expTargetLedger')?.value || formEl?.dataset?.ownerKey || state.currentUser;
  const title = (document.getElementById('expTitle')?.value || '').trim();
  const isTransfer = state.expTxType === 'transfer';
  const isSaving = isTransfer && state.expTransferSub === 'saving';
  const category1 = isTransfer
    ? isSaving
      ? '저축'
      : '이체'
    : document.getElementById('expCategory1')?.value || '';
  const category2 = isTransfer
    ? isSaving
      ? document.getElementById('expCategory2')?.value || '예금/비상금'
      : document.getElementById('expTransferCategory')?.value || getTransferCategoriesList()[0]
    : document.getElementById('expCategory2')?.value || '';
  const linkedAssetId = isSaving ? document.getElementById('expLinkedAsset')?.value || '' : '';
  const amount = parseCommaNumber(document.getElementById('expAmount')?.value || '');
  const datetime = document.getElementById('expDatetime')?.value || '';
  const place = isTransfer ? '' : (document.getElementById('expPlace')?.value || '').trim();
  const installmentMonths = isTransfer ? 1 : getSelectedInstallmentMonths();
  const memo = (document.getElementById('expMemo')?.value || '').trim();

  if (!title) {
    showToast('내용을 입력해주세요.');
    document.getElementById('expTitle')?.focus();
    return;
  }
  if (!amount || amount <= 0) {
    showToast('금액을 1원 이상 입력해주세요.');
    document.getElementById('expAmount')?.focus();
    return;
  }
  if (!datetime) {
    showToast('일시를 입력해주세요.');
    return;
  }

  const pmCardPayload = isTransfer
    ? { paymentMethod: 'transfer', cardId: '', clearCardSnapshot: true }
    : typeof getSelectedExpCardPayload === 'function'
    ? getSelectedExpCardPayload()
    : { paymentMethod: '', cardId: '', clearCardSnapshot: false };

  const payload = {
    entryType: isTransfer ? 'transfer' : 'expense',
    targetLedgerId,
    title,
    category1,
    category2,
    linkedAssetId,
    amount,
    datetime,
    place,
    installmentMonths,
    memo,
    expensePaymentMethod: pmCardPayload.paymentMethod,
    cardId: pmCardPayload.cardId,
    ...(pmCardPayload.clearCardSnapshot ? { clearCardSnapshot: true } : {})
  };

  const triggerBtn = confirmAfter
    ? document.getElementById('expenseSubmitBtn')
    : document.getElementById('expenseInboxDraftBtn');

  await withButtonLoading(
    triggerBtn,
    async () => {
      try {
        if (confirmAfter) {
          const res = await apiCall(`/api/inbox/items/${encodeURIComponent(id)}/confirm`, {
            method: 'POST',
            body: JSON.stringify(payload)
          });
          resetExpenseForm();
          closeExpenseModal();
          if (res.state) applyServerState(res.state);
          if (res.inbox) applyInboxState(res.inbox);
          if (document.body.classList.contains('is-inbox-view')) {
            renderInboxView();
          }
          const ledgerLabel = getLedgerLabel(res.item?.confirmedLedgerId || targetLedgerId);
          showToast(`'${ledgerLabel}' 가계부에 반영되었습니다.`, {
            actionText: '실행 취소',
            duration: 4800,
            onAction: () => window.unconfirmInboxItem(id, true)
          });
        } else {
          const res = await apiCall(`/api/inbox/items/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            body: JSON.stringify(payload)
          });
          resetExpenseForm();
          closeExpenseModal();
          if (res.inbox) applyInboxState(res.inbox);
          if (document.body.classList.contains('is-inbox-view')) {
            renderInboxView();
          }
          showToast('임시 저장되었습니다.');
        }
      } catch (err) {
        showToast(err.message);
      }
    },
    confirmAfter ? '확정 중...' : '저장 중...'
  );
};

// === File Upload (.xlsx / .xls / .zip) ===
function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('파일 데이터를 읽을 수 없습니다.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('파일 읽기에 실패했습니다.'));
    reader.readAsDataURL(file);
  });
}

async function handleInboxFileUpload(file) {
  if (!file) return;
  const lowerName = (file.name || '').toLowerCase();
  if (!lowerName.endsWith('.xlsx') && !lowerName.endsWith('.xls') && !lowerName.endsWith('.zip')) {
    showToast('뱅크샐러드 .xlsx, .xls 또는 .zip 파일만 업로드할 수 있습니다.');
    return;
  }

  const useCustomPwd = Boolean(document.getElementById('inboxCustomPasswordCheck')?.checked);
  const customPwd = (document.getElementById('inboxPasswordInput')?.value || '').trim();
  const password = useCustomPwd ? customPwd : '0000';

  const dropzone = document.getElementById('inboxDropzone');
  const titleEl = document.getElementById('inboxDropzoneTitle');
  const origTitle = titleEl?.textContent || '';

  if (dropzone) dropzone.classList.add('is-uploading');
  if (titleEl) titleEl.textContent = `'${file.name}' 분석 및 수집 중...`;

  try {
    const fileBase64 = await readFileAsBase64(file);
    const res = await apiCall('/api/inbox/upload', {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        fileBase64,
        password
      })
    });
    if (res.inbox) applyInboxState(res.inbox);
    const s = res.summary || {};
    showToast(
      `${Number(s.addedCount || 0)}건 수집 (대기 ${Number(s.pendingCount || 0)} · 자동 제외 ${Number(s.autoExcludedCount || 0)} · 중복 스킵 ${Number(s.duplicateCount || 0)})`,
      { duration: 4200 }
    );
    document.getElementById('inboxUploadPanel')?.classList.add('hidden');
  } catch (err) {
    showToast(err.message);
  } finally {
    if (dropzone) dropzone.classList.remove('is-uploading');
    if (titleEl && origTitle) titleEl.textContent = origTitle;
    const fileInput = document.getElementById('inboxFileInput');
    if (fileInput) fileInput.value = '';
  }
}

// === Gmail Apps Script Modal (#gmailSyncModal) ===
function getWebhookEndpointInfo() {
  const host = window.location?.hostname || '';
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '';
  return {
    isLocal,
    webhookUrl: isLocal ? INBOX_PROD_WEBHOOK_URL : `${window.location.origin}/api/inbox/webhook`
  };
}

function buildAppsScriptCode(webhookUrl, token) {
  const safeUrl = String(webhookUrl || INBOX_PROD_WEBHOOK_URL);
  const safeToken = String(token || '<YOUR_IMPORT_TOKEN>');
  return `// FinLog - 뱅크샐러드 Gmail 자동 수집 스크립트 (Google Apps Script)
const FINLOG_WEBHOOK_URL = '${safeUrl}';
const FINLOG_IMPORT_TOKEN = '${safeToken}';
const FINLOG_DEFAULT_PASSWORD = '0000';
const FINLOG_DONE_LABEL = '${INBOX_LABEL_NAME}';

function isThreadSynced(thread) {
  const labels = thread.getLabels();
  for (let i = 0; i < labels.length; i++) {
    const name = labels[i].getName();
    if (name === FINLOG_DONE_LABEL || name === 'FinLog/동기화완료') {
      return true;
    }
  }
  return false;
}

function sendBlobToFinlog(fileName, bytes, msg) {
  const payload = {
    fileName: fileName,
    fileBase64: Utilities.base64Encode(bytes),
    password: FINLOG_DEFAULT_PASSWORD,
    emailSubject: msg.getSubject() || '',
    emailDate: msg.getDate() ? msg.getDate().toISOString() : ''
  };

  const res = UrlFetchApp.fetch(FINLOG_WEBHOOK_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'X-Finlog-Import-Token': FINLOG_IMPORT_TOKEN
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  const code = res.getResponseCode();
  const body = res.getContentText();
  Logger.log('[FinLog] Webhook 응답 (' + code + ') [' + fileName + ']: ' + body);
  return code >= 200 && code < 300;
}

function extractDownloadLinksFromHtml(html) {
  const links = [];
  const re = /https:\\/\\/[^\\s"'<>]+/gi;
  let m;
  while ((m = re.exec(html || '')) !== null) {
    const url = m[0].replace(/&amp;/g, '&');
    if (/(banksalad|s3|cloudfront|download|excel|xlsx|zip|export|file)/i.test(url)) {
      if (links.indexOf(url) === -1) links.push(url);
    }
  }
  return links;
}

function syncBanksaladAttachments() {
  let label = GmailApp.getUserLabelByName(FINLOG_DONE_LABEL);
  if (!label) {
    label = GmailApp.createLabel(FINLOG_DONE_LABEL);
  }

  // 스팸함·전체보관함 포함 검색 + 받은편지함 최신 스레드 병합 (한글 라벨 검색 버그 회피)
  const searched = GmailApp.search('in:anywhere -in:trash (has:attachment OR 뱅크샐러드 OR banksalad)', 0, 30);
  const inboxThreads = GmailApp.getInboxThreads(0, 20);
  const threadMap = {};
  const threads = [];

  [searched, inboxThreads].forEach(function (list) {
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const tid = t.getId();
      if (!threadMap[tid]) {
        threadMap[tid] = true;
        threads.push(t);
      }
    }
  });

  Logger.log('[FinLog] 조회된 스레드 수: ' + threads.length);

  let syncedCount = 0;
  let alreadySyncedCount = 0;

  for (let i = 0; i < threads.length; i++) {
    const thread = threads[i];
    if (isThreadSynced(thread)) {
      alreadySyncedCount += 1;
      continue;
    }

    const messages = thread.getMessages();
    let threadSynced = false;

    for (let j = 0; j < messages.length; j++) {
      const msg = messages[j];
      const subject = msg.getSubject() || '(제목 없음)';
      const from = msg.getFrom() || '';
      const attachments = msg.getAttachments({ includeInlineImages: false, includeAttachments: true });
      Logger.log('[FinLog] 메일 확인 -> 제목: "' + subject + '" | 발신: "' + from + '" | 스팸여부: ' + thread.isInSpam() + ' | 첨부수: ' + attachments.length);

      for (let k = 0; k < attachments.length; k++) {
        const att = attachments[k];
        const fileName = att.getName() || 'attachment';
        const contentType = att.getContentType() || '';
        const bytes = att.getBytes();
        Logger.log('[FinLog]   첨부 #' + k + ': "' + fileName + '" (' + contentType + ', ' + bytes.length + ' bytes)');

        const isTarget =
          /\\.(xlsx|xls|zip)$/i.test(fileName) ||
          /spreadsheet|excel|zip|octet-stream/i.test(contentType);
        if (!isTarget) continue;

        if (sendBlobToFinlog(fileName, bytes, msg)) {
          threadSynced = true;
        }
      }

      // 첨부파일이 없지만 뱅크샐러드 메일인 경우 다운로드 링크 확인
      if (attachments.length === 0 && /(뱅크샐러드|banksalad)/i.test(subject + ' ' + from)) {
        const links = extractDownloadLinksFromHtml(msg.getBody());
        Logger.log('[FinLog]   첨부 없음 · 발견된 후보 링크: ' + JSON.stringify(links));
        for (let l = 0; l < links.length; l++) {
          try {
            const dlRes = UrlFetchApp.fetch(links[l], { muteHttpExceptions: true, followRedirects: true });
            const dlType = (dlRes.getHeaders()['Content-Type'] || dlRes.getHeaders()['content-type'] || '').toLowerCase();
            if (dlRes.getResponseCode() === 200 && dlType.indexOf('text/html') === -1) {
              const dlBlob = dlRes.getBlob();
              const dlName = dlBlob.getName() || 'banksalad_download.zip';
              if (sendBlobToFinlog(dlName, dlBlob.getBytes(), msg)) {
                threadSynced = true;
                break;
              }
            }
          } catch (dlErr) {
            Logger.log('[FinLog]   링크 다운로드 실패: ' + dlErr);
          }
        }
      }
    }

    if (threadSynced) {
      if (thread.isInSpam()) {
        thread.moveToInbox();
      }
      thread.addLabel(label);
      syncedCount += 1;
    }
  }

  Logger.log('[FinLog] 완료 — 전체 스레드: ' + threads.length + ', 신규 전송: ' + syncedCount + ', 이미 처리됨: ' + alreadySyncedCount);
}`;
}

function renderGmailSyncModal() {
  const settings = state.inboxData?.settings || {};
  const syncLogs = state.inboxData?.syncLogs || [];
  const token = settings.importToken || '';
  const { webhookUrl } = getWebhookEndpointInfo();

  const lastWebhookOk = syncLogs.find((l) => l.source === 'webhook' && l.status === 'success');
  const lastWebhookAny = syncLogs.find((l) => l.source === 'webhook');

  const statusBadge = document.getElementById('gmailSyncStatusBadge');
  if (statusBadge) {
    if (lastWebhookOk) {
      statusBadge.textContent = '연동됨';
      statusBadge.className = 'gmail-sync-status-badge is-connected';
    } else if (lastWebhookAny && lastWebhookAny.status === 'error') {
      statusBadge.textContent = '오류 확인 필요';
      statusBadge.className = 'gmail-sync-status-badge is-error';
    } else {
      statusBadge.textContent = '연동 대기';
      statusBadge.className = 'gmail-sync-status-badge';
    }
  }

  const lastAtEl = document.getElementById('gmailSyncLastAt');
  if (lastAtEl) {
    if (lastWebhookAny) {
      lastAtEl.textContent = formatInboxShortTimestamp(lastWebhookAny.at);
      lastAtEl.classList.remove('hidden');
    } else {
      lastAtEl.textContent = '';
      lastAtEl.classList.add('hidden');
    }
  }

  const tokenEl = document.getElementById('gmailTokenPreview');
  if (tokenEl) {
    tokenEl.textContent = state.inboxTokenRevealed ? token || '미발급' : maskInboxToken(token);
    tokenEl.classList.toggle('is-revealed', Boolean(state.inboxTokenRevealed));
  }
  const toggleTokenBtn = document.getElementById('toggleGmailTokenBtn');
  if (toggleTokenBtn) {
    toggleTokenBtn.textContent = state.inboxTokenRevealed ? '숨기기' : '보기';
  }

  const originHintEl = document.getElementById('gmailWebhookOriginHint');
  if (originHintEl) {
    originHintEl.innerHTML = `수신 주소: <code>${escapeHtml(webhookUrl)}</code>`;
  }

  const codePre = document.getElementById('appsScriptCodePre');
  if (codePre) {
    codePre.textContent = buildAppsScriptCode(webhookUrl, token);
  }

  const logListEl = document.getElementById('gmailSyncLogList');
  if (logListEl) {
    const recentLogs = syncLogs.slice(0, 10);
    if (recentLogs.length === 0) {
      logListEl.innerHTML = `<div class="gmail-log-empty">이력 없음</div>`;
    } else {
      logListEl.innerHTML = recentLogs
        .map((log) => {
          const isOk = log.status !== 'error';
          const srcTxt = log.source === 'webhook' ? 'Gmail 웹훅' : '엑셀 업로드';
          const detailTxt = isOk
            ? `수집 ${Number(log.addedCount || 0)}건 (대기 ${Number(log.pendingCount || 0)} · 제외 ${Number(log.autoExcludedCount || 0)} · 중복 ${Number(log.duplicateCount || 0)})`
            : `오류: ${log.error || '처리 실패'}`;

          return `
            <div class="gmail-log-row ${isOk ? 'ok' : 'err'}">
              <div class="gmail-log-row-top">
                <span class="gmail-log-badge ${isOk ? 'ok' : 'err'}">${isOk ? '성공' : '오류'}</span>
                <span class="gmail-log-source">${escapeHtml(srcTxt)}</span>
                <strong class="gmail-log-file">${escapeHtml(log.fileName || '-')}</strong>
                <span class="gmail-log-time">${escapeHtml(formatInboxTimestamp(log.at))}</span>
              </div>
              <div class="gmail-log-detail">${escapeHtml(detailTxt)}</div>
            </div>
          `;
        })
        .join('');
    }
  }
}

async function openGmailSyncModal() {
  const modal = document.getElementById('gmailSyncModal');
  if (!modal) return;
  if (!state.inboxData) {
    try {
      await loadInboxState();
    } catch (err) {
      showToast(err.message);
    }
  }
  renderGmailSyncModal();
  const codeDetails = document.getElementById('gmailCodeDetails');
  if (codeDetails) codeDetails.open = false;
  modal.classList.remove('hidden');
}

function closeGmailSyncModal() {
  const modal = document.getElementById('gmailSyncModal');
  if (modal) modal.classList.add('hidden');
}

async function copyAppsScriptToClipboard() {
  const code = document.getElementById('appsScriptCodePre')?.textContent || '';
  if (!code) return;

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(code);
    } else {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast('Apps Script 코드가 클립보드에 복사되었습니다.');
  } catch {
    showToast('복사에 실패했습니다. 코드 영역을 직접 선택해 복사해주세요.');
  }
}

async function handleRegenerateGmailToken() {
  const ok = await showConfirmModal({
    title: '웹훅 토큰 재발급',
    message: '새 연동 토큰을 발급하면 기존 Google Apps Script에 설정된 토큰은 즉시 무효화됩니다.\n계속하시겠습니까?',
    confirmText: '재발급',
    danger: true
  });
  if (!ok) return;

  await withButtonLoading(
    document.getElementById('regenerateGmailTokenBtn'),
    async () => {
      try {
        const res = await apiCall('/api/inbox/token/regenerate', {
          method: 'POST',
          body: JSON.stringify({})
        });
        state.inboxTokenRevealed = true;
        if (res.inbox) applyInboxState(res.inbox);
        renderGmailSyncModal();
        showToast('새 연동 토큰이 발급되었습니다. Step 2 코드를 다시 복사해주세요.');
      } catch (err) {
        showToast(err.message);
      }
    },
    '발급 중...'
  );
}
