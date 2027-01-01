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

function getInboxSenderMeta(senderKey) {
  if (senderKey === 'heehwan') {
    return { key: 'heehwan', label: '희환', cls: 'is-heehwan' };
  }
  if (senderKey === 'woodam') {
    return { key: 'woodam', label: '우담', cls: 'is-woodam' };
  }
  return { key: '', label: '미지정', cls: 'is-unknown' };
}

function renderInboxSenderBadgeHtml(senderKey, emailFrom = '') {
  const meta = getInboxSenderMeta(senderKey);
  const titleText = emailFrom ? `${meta.label} · ${emailFrom}` : meta.label;
  return `<span class="inbox-source-badge ${meta.cls}" title="${escapeHtml(titleText)}"><span class="inbox-source-dot" aria-hidden="true"></span><span>${escapeHtml(meta.label)}</span></span>`;
}

function getInboxItemEntryType(item) {
  if (!item) return 'expense';
  if (item.entryType === 'income' || item.rawType === '수입') return 'income';
  if (item.entryType === 'transfer' || item.rawType === '이체' || item.category1 === '저축') return 'transfer';
  return 'expense';
}

function getInboxTypeBadgeMeta(item) {
  const t = getInboxItemEntryType(item);
  if (t === 'income') return { type: 'income', label: '수입', cls: 'is-income' };
  if (t === 'transfer') return { type: 'transfer', label: '이체', cls: 'is-transfer' };
  return { type: 'expense', label: '지출', cls: 'is-expense' };
}

function formatInboxRawAmountText(item) {
  const hasRawAmt = item && item.rawAmount !== undefined && item.rawAmount !== null && item.rawAmount !== '';
  const rawNum = hasRawAmt ? Number(item.rawAmount) : Number(item?.amount || 0);
  const absNum = Math.abs(rawNum || 0);
  const cur = String(item?.currency || 'KRW').toUpperCase();
  const isFx = Boolean(item?.isForeignCurrency) && cur !== 'KRW';
  const entryType = getInboxItemEntryType(item);

  let sign = '';
  if (hasRawAmt && rawNum < 0) sign = '-';
  else if (hasRawAmt && rawNum > 0) sign = '+';
  else if (absNum > 0) {
    if (entryType === 'income') sign = '+';
    else if (entryType === 'expense') sign = item?.isRefund ? '+' : '-';
  }

  if (isFx) {
    const formattedFx = absNum.toLocaleString('ko-KR', {
      minimumFractionDigits: Number.isInteger(absNum) ? 0 : 2,
      maximumFractionDigits: 2
    });
    return `${cur} ${sign}${formattedFx}`;
  }
  const rounded = Math.round(absNum);
  return `${sign}${rounded.toLocaleString('ko-KR')}원`;
}

function formatInboxRawAmountHtml(item) {
  const text = formatInboxRawAmountText(item);
  const entryType = getInboxItemEntryType(item);
  let cls = 'is-expense';
  if (item?.isRefund) cls = 'is-refund';
  else if (entryType === 'income') cls = 'is-income';
  else if (entryType === 'transfer') cls = 'is-transfer';

  const rawAbs = Math.abs(Number(item?.rawAmount ?? item?.amount ?? 0));
  const editedAmt = Math.round(Number(item?.amount || 0));
  const isFx = Boolean(item?.isForeignCurrency) && String(item?.currency || 'KRW').toUpperCase() !== 'KRW';
  const titleAttr =
    !isFx && editedAmt > 0 && Math.abs(editedAmt - rawAbs) >= 1
      ? ` title="${escapeHtml(`반영 금액: ${formatKRW(editedAmt)}`)}"`
      : '';
  return `<strong class="inbox-item-amount ${cls}"${titleAttr}>${escapeHtml(text)}</strong>`;
}

function syncInboxUploadSourceUI() {
  const active = state.inboxUploadSender === 'woodam' ? 'woodam' : 'heehwan';
  state.inboxUploadSender = active;
  document.querySelectorAll('#inboxUploadSourceSwitcher [data-upload-sender]').forEach((btn) => {
    const isAct = btn.dataset.uploadSender === active;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
  });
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
      if (state.inboxFilterSender && state.inboxFilterSender !== 'ALL') {
        if (state.inboxFilterSender === 'unknown') {
          if (it.senderKey) return false;
        } else if (it.senderKey !== state.inboxFilterSender) {
          return false;
        }
      }
      if (state.inboxFilterType !== 'ALL') {
        const t = it.rawType || (it.entryType === 'income' ? '수입' : it.entryType === 'transfer' ? '이체' : '지출');
        if (t !== state.inboxFilterType) return false;
      }
      if (state.inboxFilterLedger !== 'ALL') {
        if (it.targetLedgerId !== state.inboxFilterLedger) return false;
      }
      if (keyword) {
        const senderLabel = getInboxSenderMeta(it.senderKey).label;
        const hay = [
          it.title,
          it.rawTitle,
          it.place,
          it.memo,
          it.rawMemo,
          it.paymentMethod,
          it.category1,
          it.category2,
          it.incomeCategory,
          it.rawCategory1,
          it.rawCategory2,
          it.emailFrom,
          senderLabel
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

  const senderSel = document.getElementById('inboxFilterSender');
  if (senderSel) {
    senderSel.value = state.inboxFilterSender || 'ALL';
  }

  const typeSel = document.getElementById('inboxFilterType');
  if (typeSel) {
    typeSel.value = state.inboxFilterType || 'ALL';
  }

  const bulkSenderSel = document.getElementById('inboxBulkSenderSelect');
  if (bulkSenderSel && !bulkSenderSel.value) {
    bulkSenderSel.value = '';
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
    [
      'inboxFilterMonth',
      'inboxFilterSender',
      'inboxFilterType',
      'inboxFilterLedger',
      'inboxBulkSenderSelect',
      'inboxBulkLedgerSelect'
    ].forEach((id) => renderCustomSelectVisual(id));
  }
}

function syncInboxBulkBar(filteredItems) {
  const bulkBar = document.getElementById('inboxBulkBar');
  if (!bulkBar) return;

  const totalCount = Number(state.inboxData?.counts?.total ?? 0);
  if (totalCount === 0) {
    bulkBar.classList.add('hidden');
    bulkBar.classList.remove('has-selection');
    return;
  }
  bulkBar.classList.remove('hidden');

  const isConfirmedTab = state.inboxStatusTab === 'confirmed';
  const isPendingTab = state.inboxStatusTab === 'pending';

  const selectAllLabel = bulkBar.querySelector('.inbox-select-all-label');
  const summaryEl = document.getElementById('inboxSelectedSummary');
  const confirmedNoteEl = document.getElementById('inboxBulkConfirmedNote');
  const bulkSenderSel = document.getElementById('inboxBulkSenderSelect');
  const bulkSenderWrap = document.querySelector('.finlog-select[data-select-id="inboxBulkSenderSelect"]');
  const bulkLedgerSel = document.getElementById('inboxBulkLedgerSelect');
  const bulkLedgerWrap = document.querySelector('.finlog-select[data-select-id="inboxBulkLedgerSelect"]');
  const bulkExcludeBtn = document.getElementById('inboxBulkExcludeBtn');
  const bulkConfirmBtn = document.getElementById('inboxBulkConfirmBtn');
  const bulkRestoreBtn = document.getElementById('inboxBulkRestoreBtn');

  if (isConfirmedTab) {
    bulkBar.classList.remove('has-selection');
    if (selectAllLabel) selectAllLabel.classList.add('hidden');
    if (summaryEl) summaryEl.classList.add('hidden');
    if (confirmedNoteEl) {
      confirmedNoteEl.textContent = `확정된 내역은 각 행의 [취소]로 되돌릴 수 있어요 · 총 ${filteredItems.length}건`;
      confirmedNoteEl.classList.remove('hidden');
    }
    if (bulkSenderSel) bulkSenderSel.classList.add('hidden');
    if (bulkSenderWrap) bulkSenderWrap.classList.add('hidden');
    if (bulkLedgerSel) bulkLedgerSel.classList.add('hidden');
    if (bulkLedgerWrap) bulkLedgerWrap.classList.add('hidden');
    if (bulkExcludeBtn) bulkExcludeBtn.classList.add('hidden');
    if (bulkConfirmBtn) bulkConfirmBtn.classList.add('hidden');
    if (bulkRestoreBtn) bulkRestoreBtn.classList.add('hidden');
    return;
  }

  if (selectAllLabel) selectAllLabel.classList.remove('hidden');
  if (summaryEl) summaryEl.classList.remove('hidden');
  if (confirmedNoteEl) confirmedNoteEl.classList.add('hidden');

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

  if (summaryEl) {
    summaryEl.textContent = `${activeSelectedCount}건 선택됨`;
  }

  bulkBar.classList.toggle('has-selection', activeSelectedCount > 0);

  if (bulkSenderSel) {
    bulkSenderSel.classList.remove('hidden');
    bulkSenderSel.disabled = activeSelectedCount === 0;
  }
  if (bulkSenderWrap) {
    bulkSenderWrap.classList.remove('hidden');
  }
  if (bulkLedgerSel) {
    bulkLedgerSel.classList.toggle('hidden', !isPendingTab);
    bulkLedgerSel.disabled = activeSelectedCount === 0;
  }
  if (bulkLedgerWrap) {
    bulkLedgerWrap.classList.toggle('hidden', !isPendingTab);
  }
  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('inboxBulkSenderSelect');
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

  const targetLedgerId =
    (isConfirmed ? item.confirmedLedgerId : item.targetLedgerId) || item.targetLedgerId || 'heehwan';
  const ledger = getLedgerById(targetLedgerId);
  const targetLedgerLabel = ledger?.name || getLedgerLabel(targetLedgerId);

  const typeMeta = getInboxTypeBadgeMeta(item);
  const rawTypeLabel = item.rawType || typeMeta.label;
  const typeTitleAttr =
    item.rawType && item.rawType !== typeMeta.label ? ` title="${escapeHtml(`원본: ${rawTypeLabel}`)}"` : '';

  const rawCat1 = item.rawCategory1 || item.category1 || '-';
  const rawCat2 = item.rawCategory2 || item.incomeCategory || item.category2 || '';
  const rawCatText = rawCat2 ? `${rawCat1} > ${rawCat2}` : rawCat1;
  const mappedCatText =
    typeMeta.type === 'income'
      ? `반영: 수입 · ${item.incomeCategory || item.category2 || rawCat2 || '기타수입'}`
      : `반영: ${item.category1 || '-'} > ${item.category2 || '-'}`;
  const catTitleAttr = ` title="${escapeHtml(`${rawCatText}\n${mappedCatText}`)}"`;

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
  if (targetLedgerId && (targetLedgerId !== item.senderKey || isConfirmed)) {
    inlineBadges.push(`<span class="inbox-target-arrow-pill" title="반영 대상 가계부">→ ${escapeHtml(targetLedgerLabel)}</span>`);
  }

  const safeId = escapeHtml(item.id);
  const displayTitle = item.title || item.rawTitle || '-';
  const titleTooltip =
    item.title && item.rawTitle && item.title !== item.rawTitle
      ? `${displayTitle} (원본: ${item.rawTitle})`
      : displayTitle;

  const pmText = item.paymentMethod || '-';
  const memoText = item.memo || item.rawMemo || '-';
  const memoTooltip =
    item.memo && item.rawMemo && item.memo !== item.rawMemo
      ? `${item.memo} (원본: ${item.rawMemo})`
      : memoText;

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
      <td class="col-source" data-label="출처">
        ${renderInboxSenderBadgeHtml(item.senderKey, item.emailFrom || '')}
      </td>
      <td class="col-dt" data-label="일시" title="${escapeHtml(dtFullTitle)}">${escapeHtml(dtFormatted)}</td>
      <td class="col-type" data-label="타입">
        <span class="inbox-type-badge ${typeMeta.cls}"${typeTitleAttr}>${escapeHtml(typeMeta.label)}</span>
      </td>
      <td class="col-raw-cat" data-label="분류"${catTitleAttr}>
        <span class="inbox-excel-raw-cat-text">${escapeHtml(rawCatText)}</span>
      </td>
      <td class="col-title" data-label="내용">
        <div class="inbox-excel-title-cell">
          <button type="button" class="inbox-excel-title-btn" data-action="detail" data-id="${safeId}" title="${escapeHtml(titleTooltip)}">
            ${escapeHtml(displayTitle)}
          </button>
          ${inlineBadges.length ? `<div class="inbox-excel-chips">${inlineBadges.join('')}</div>` : ''}
        </div>
      </td>
      <td class="col-amount text-right" data-label="금액">
        ${formatInboxRawAmountHtml(item)}
      </td>
      <td class="col-pm" data-label="결제수단" title="${escapeHtml(pmText)}">
        <span class="inbox-excel-ellipsis">${escapeHtml(pmText)}</span>
      </td>
      <td class="col-memo" data-label="메모" title="${escapeHtml(memoTooltip)}">
        <span class="inbox-excel-ellipsis">${escapeHtml(memoText)}</span>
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
  let expSum = 0;
  let incSum = 0;
  let trSum = 0;
  filtered.forEach((it) => {
    const absAmt = Math.abs(Number(it.amount || it.rawAmount || 0));
    const t = getInboxItemEntryType(it);
    if (t === 'income') incSum += absAmt;
    else if (t === 'transfer') trSum += absAmt;
    else expSum += absAmt;
  });
  const footerSumParts = [];
  if (expSum > 0) footerSumParts.push(`<span class="inbox-sum-expense">지출 <strong>-${formatKRW(expSum)}</strong></span>`);
  if (incSum > 0) footerSumParts.push(`<span class="inbox-sum-income">수입 <strong>+${formatKRW(incSum)}</strong></span>`);
  if (trSum > 0) footerSumParts.push(`<span class="inbox-sum-transfer">이체 <strong>⇄${formatKRW(trSum)}</strong></span>`);

  listEl.innerHTML = `
    <div class="inbox-excel-wrap">
      <table class="inbox-excel-table">
        <thead>
          <tr>
            <th class="col-check">
              ${!isConfirmedTab ? `<input type="checkbox" class="inbox-table-select-all" aria-label="전체 선택" />` : ''}
            </th>
            <th class="col-source">출처</th>
            <th class="col-dt">일시</th>
            <th class="col-type">타입</th>
            <th class="col-raw-cat">대분류 &gt; 소분류</th>
            <th class="col-title">내용</th>
            <th class="col-amount text-right">금액</th>
            <th class="col-pm">결제수단</th>
            <th class="col-memo">메모</th>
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
      <span class="inbox-excel-footer-sum">${footerSumParts.length ? footerSumParts.join('<span class="inbox-footer-sep">·</span>') : '<strong>0원</strong>'}</span>
    </div>
  `;

  syncInboxBulkBar(filtered);
}

window.confirmInboxItem = async function (id, triggerBtn = null) {
  if (inboxInFlightActionIds.has(id)) return;
  const item = getInboxItemById(id);
  if (!item) return;
  inboxInFlightActionIds.add(id);

  const itemEntryType = getInboxItemEntryType(item);
  const isIncome = itemEntryType === 'income';
  const payload = {
    entryType: itemEntryType,
    targetLedgerId: item.targetLedgerId,
    senderKey: item.senderKey || '',
    title: String(item.title || '').trim() || item.rawTitle || (isIncome ? '미분류 수입' : '미분류 지출'),
    category1: isIncome ? '수입' : item.category1,
    category2: isIncome ? item.incomeCategory || item.category2 || '기타수입' : item.category2,
    ...(isIncome ? { incomeCategory: item.incomeCategory || item.category2 || '기타수입' } : {}),
    amount: Math.abs(Number(item.amount || item.rawAmount || 0)),
    datetime: item.datetime,
    place: isIncome ? '' : item.place || '',
    memo: item.memo || '',
    linkedAssetId: itemEntryType === 'transfer' && item.category1 === '저축' ? item.linkedAssetId || '' : '',
    installmentMonths: itemEntryType === 'expense' ? Number(item.installmentMonths || 1) : 1,
    expensePaymentMethod: itemEntryType === 'expense' ? item.expensePaymentMethod || '' : itemEntryType === 'transfer' ? 'transfer' : '',
    cardId: itemEntryType === 'expense' ? item.cardId || '' : ''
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
      message: '가계부에 반영된 내역을 삭제하고 검수 대기 상태로 되돌리시겠습니까?',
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
async function handleInboxBulkAssignSender(val) {
  const ids = [...(state.inboxSelectedIds || [])];
  if (!val || ids.length === 0) return;

  const senderKey = val === 'unknown' ? '' : val;
  try {
    const res = await apiCall('/api/inbox/bulk', {
      method: 'POST',
      body: JSON.stringify({
        action: 'assign_sender',
        ids,
        senderKey
      })
    });
    state.inboxSelectedIds = [];
    if (res.inbox) applyInboxState(res.inbox);
    const sel = document.getElementById('inboxBulkSenderSelect');
    if (sel) sel.value = '';
    if (typeof renderCustomSelectVisual === 'function') {
      renderCustomSelectVisual('inboxBulkSenderSelect');
    }
    const label = getInboxSenderMeta(senderKey).label;
    showToast(`${res.processedCount}건의 출처를 '${label}'(으)로 지정했습니다.`);
  } catch (err) {
    showToast(err.message);
  }
}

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
  const rawType = item.rawType || getInboxTypeBadgeMeta(item).label;
  const rawCat = `${item.rawCategory1 || '-'} > ${item.rawCategory2 || '-'}`;
  const payMethod = item.paymentMethod || '결제수단 미상';
  const rawAmtText = formatInboxRawAmountText(item);
  const senderBadgeHtml = renderInboxSenderBadgeHtml(item.senderKey, item.emailFrom || '');

  banner.innerHTML = `
    <div class="inbox-origin-line">
      <div class="inbox-origin-meta">
        ${senderBadgeHtml}
        <span class="inbox-origin-tag">[원본]</span>
        <span>${escapeHtml(rawType)} · ${escapeHtml(rawDt)} · ${escapeHtml(rawCat)} · ${escapeHtml(payMethod)} · <strong>${escapeHtml(rawAmtText)}</strong></span>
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

  const isConfirmed = item.status === 'confirmed';
  const formEl = document.getElementById('expenseForm');
  const ledgers = getLedgersList();
  const baseLedgerId =
    isConfirmed ? item.confirmedLedgerId || item.targetLedgerId : item.targetLedgerId;
  const targetLedgerId = ledgers.some((l) => l.id === baseLedgerId)
    ? baseLedgerId
    : ledgers[0]?.id || 'heehwan';

  if (formEl) {
    formEl.dataset.inboxItemId = id;
    formEl.dataset.ownerKey = targetLedgerId;
  }
  state.editingInboxItemId = id;

  const ledgerSenderRow = document.getElementById('expLedgerSenderRow');
  if (ledgerSenderRow) {
    ledgerSenderRow.classList.remove('hidden');
    ledgerSenderRow.classList.remove('is-single-col');
  }

  const targetLedgerSel = document.getElementById('expTargetLedger');
  const targetLedgerGroup = document.getElementById('expTargetLedgerGroup');
  if (targetLedgerSel) {
    targetLedgerSel.innerHTML = ledgers
      .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
      .join('');
    targetLedgerSel.value = targetLedgerId;
    targetLedgerSel.disabled = isConfirmed;
  }
  if (targetLedgerGroup) {
    targetLedgerGroup.classList.remove('hidden');
  }

  const inboxSenderGroup = document.getElementById('expInboxSenderGroup');
  const inboxSenderSel = document.getElementById('expInboxSenderKey');
  if (inboxSenderGroup) {
    inboxSenderGroup.classList.remove('hidden');
  }
  if (inboxSenderSel) {
    inboxSenderSel.value = item.senderKey === 'heehwan' || item.senderKey === 'woodam' ? item.senderKey : '';
    inboxSenderSel.disabled = isConfirmed;
  }

  renderExpBanksaladOriginBanner(item);

  document.getElementById('expTitle').value = item.title || item.rawTitle || '';

  const cat1Sel = document.getElementById('expCategory1');
  const cat1Keys = Object.keys(state.categories || {});
  const itemEntryType = getInboxItemEntryType(item);
  const resolvedCat1 = cat1Keys.includes(item.category1) ? item.category1 : cat1Keys[0] || '';
  if (cat1Sel && resolvedCat1) {
    cat1Sel.value = resolvedCat1;
  }
  updateExpCategory2Options(item.category2 || '');

  state.expModalContext = 'ledger';
  state.editingTxType = itemEntryType;
  state.expTxType =
    itemEntryType === 'transfer' && item.category1 === '저축'
      ? 'saving'
      : itemEntryType;
  state.expTransferSub = itemEntryType === 'transfer' && item.category1 === '저축' ? 'saving' : 'normal';
  if (itemEntryType === 'income' && typeof populateExpIncomeCategorySelect === 'function') {
    populateExpIncomeCategorySelect(item.incomeCategory || item.category2 || item.rawCategory2 || '기타수입');
  }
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
  state.expPaymentMethod = itemEntryType === 'transfer' ? 'transfer' : itemEntryType === 'income' ? '' : inboxPm;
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

  document.getElementById('expenseFormTitle').textContent = isConfirmed
    ? '뱅크샐러드 내역 확인'
    : '뱅크샐러드 내역 편집';

  // Allow switching between 지출/수입 (and hide 가계부 간 이체 mode bar inside inbox)
  document.getElementById('expTransferModeBar')?.classList.add('hidden');
  document.getElementById('expLedgerTransferBox')?.classList.add('hidden');
  document.querySelectorAll('#expTypeSwitcher [data-tx-type]').forEach((btn) => {
    btn.disabled = isConfirmed;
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
      'expInboxSenderKey',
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
  const senderKey = document.getElementById('expInboxSenderKey')?.value || '';
  const title = (document.getElementById('expTitle')?.value || '').trim();
  const txType =
    state.expTxType === 'income'
      ? 'income'
      : state.expTxType === 'saving' ||
        state.expTxType === 'transfer' ||
        (state.expTxType === 'expense' && document.getElementById('expCategory1')?.value === '저축')
      ? 'transfer'
      : 'expense';
  const isIncome = txType === 'income';
  const isTransfer = txType === 'transfer';
  const isSaving =
    isTransfer &&
    (state.expTxType === 'saving' ||
      state.expTransferSub === 'saving' ||
      document.getElementById('expCategory1')?.value === '저축');
  const incomeCategory = isIncome ? document.getElementById('expIncomeCategory')?.value || '기타수입' : '';
  const category1 = isIncome
    ? '수입'
    : isTransfer
    ? isSaving
      ? '저축'
      : '이체'
    : document.getElementById('expCategory1')?.value || '';
  const category2 = isIncome
    ? incomeCategory
    : isTransfer
    ? isSaving
      ? document.getElementById('expCategory2')?.value || '예금/비상금'
      : document.getElementById('expTransferCategory')?.value || getTransferCategoriesList()[0]
    : document.getElementById('expCategory2')?.value || '';
  const linkedAssetId = isSaving ? document.getElementById('expLinkedAsset')?.value || '' : '';
  const amount = parseCommaNumber(document.getElementById('expAmount')?.value || '');
  const datetime = document.getElementById('expDatetime')?.value || '';
  const place = isTransfer || isIncome ? '' : (document.getElementById('expPlace')?.value || '').trim();
  const installmentMonths = isTransfer || isIncome ? 1 : getSelectedInstallmentMonths();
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

  const pmCardPayload = isIncome
    ? { paymentMethod: '', cardId: '', clearCardSnapshot: true }
    : isTransfer
    ? { paymentMethod: 'transfer', cardId: '', clearCardSnapshot: true }
    : typeof getSelectedExpCardPayload === 'function'
    ? getSelectedExpCardPayload()
    : { paymentMethod: '', cardId: '', clearCardSnapshot: false };

  const payload = {
    entryType: txType,
    targetLedgerId,
    senderKey,
    title,
    category1,
    category2,
    ...(isIncome ? { incomeCategory } : {}),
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
        password,
        senderKey: state.inboxUploadSender === 'woodam' ? 'woodam' : 'heehwan'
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
    emailFrom: msg.getFrom() || '',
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

  const senderMap = settings.senderEmailMap || {};
  const heehwanInput = document.getElementById('gmailSenderHeehwan');
  const woodamInput = document.getElementById('gmailSenderWoodam');
  if (heehwanInput) {
    heehwanInput.value = Array.isArray(senderMap.heehwan) ? senderMap.heehwan.join(', ') : '';
  }
  if (woodamInput) {
    woodamInput.value = Array.isArray(senderMap.woodam) ? senderMap.woodam.join(', ') : '';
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
          const logSenderBadge =
            log.senderKey || log.emailFrom
              ? renderInboxSenderBadgeHtml(log.senderKey || '', log.emailFrom || '')
              : '';
          const logEmailFrom = log.emailFrom
            ? `<span class="gmail-log-from" title="${escapeHtml(log.emailFrom)}">${escapeHtml(log.emailFrom)}</span>`
            : '';
          const detailTxt = isOk
            ? `수집 ${Number(log.addedCount || 0)}건 (대기 ${Number(log.pendingCount || 0)} · 제외 ${Number(log.autoExcludedCount || 0)} · 중복 ${Number(log.duplicateCount || 0)})`
            : `오류: ${log.error || '처리 실패'}`;

          return `
            <div class="gmail-log-row ${isOk ? 'ok' : 'err'}">
              <div class="gmail-log-row-top">
                <span class="gmail-log-badge ${isOk ? 'ok' : 'err'}">${isOk ? '성공' : '오류'}</span>
                <span class="gmail-log-source">${escapeHtml(srcTxt)}</span>
                ${logSenderBadge}
                ${logEmailFrom}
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

async function handleSaveGmailSenderMap() {
  const parseEmails = (val) =>
    String(val || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const heehwan = parseEmails(document.getElementById('gmailSenderHeehwan')?.value);
  const woodam = parseEmails(document.getElementById('gmailSenderWoodam')?.value);

  await withButtonLoading(
    document.getElementById('saveGmailSenderMapBtn'),
    async () => {
      try {
        const res = await apiCall('/api/inbox/settings', {
          method: 'PUT',
          body: JSON.stringify({
            senderEmailMap: { heehwan, woodam }
          })
        });
        if (res.inbox) applyInboxState(res.inbox);
        const retroCnt = Number(res.retroactiveUpdatedCount || 0);
        if (retroCnt > 0) {
          showToast(`발신자 이메일 매핑 저장됨 (기존 내역 ${retroCnt}건 소급 반영)`);
        } else {
          showToast('발신자 이메일 매핑이 저장되었습니다.');
        }
      } catch (err) {
        showToast(err.message);
      }
    },
    '저장 중...'
  );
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
