// Banksalad Inbox (내역 수집함) Frontend Module

const INBOX_LABEL_NAME = 'finlog-synced';
const INBOX_PROD_WEBHOOK_URL = 'https://ourfinlog.web.app/api/inbox/webhook';
const inboxPatchTimers = new Map();
const inboxDirtyKeys = new Set();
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

function getInboxRecommendHint(source) {
  switch (source) {
    case 'history':
      return '✨ 과거 내역 추천';
    case 'payment_method':
      return '✨ 결제수단 추천';
    case 'category_map':
      return '✨ 분류 자동 매핑';
    default:
      return '';
  }
}

function getInboxTypeSlug(rawType) {
  if (rawType === '이체') return 'transfer';
  if (rawType === '수입') return 'income';
  return 'expense';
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

  const badgeEl = document.getElementById('headerInboxCountBadge');
  if (badgeEl) {
    if (pendingCount > 0) {
      badgeEl.textContent = pendingCount > 99 ? '99+' : String(pendingCount);
      badgeEl.classList.remove('hidden');
    } else {
      badgeEl.textContent = '0';
      badgeEl.classList.add('hidden');
    }
  }

  const bannerEl = document.getElementById('inboxPendingAlertBanner');
  const bannerTextEl = document.getElementById('inboxPendingAlertText');
  if (bannerEl) {
    if (pendingCount > 0) {
      if (bannerTextEl) {
        bannerTextEl.innerHTML = `뱅크샐러드 내역 <strong>${pendingCount}건</strong>이 검수를 기다리고 있어요`;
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
  const lastLog = syncLogs[0] || null;
  const lastWebhookOk = syncLogs.find((l) => l.source === 'webhook' && l.status === 'success');
  const dotEl = document.getElementById('gmailSyncStatusDot');
  if (dotEl) {
    dotEl.classList.toggle('connected', Boolean(lastWebhookOk));
  }

  const lastMetaEl = document.getElementById('inboxLastSyncMeta');
  if (lastMetaEl) {
    if (lastLog) {
      const srcLabel = lastLog.source === 'webhook' ? 'Gmail 웹훅' : '엑셀 업로드';
      const statusLabel = lastLog.status === 'error' ? '실패' : `${Number(lastLog.addedCount || 0)}건 수집`;
      lastMetaEl.textContent = `최근 동기화: ${formatInboxTimestamp(lastLog.at)} · ${srcLabel} (${statusLabel})`;
    } else {
      lastMetaEl.textContent = '최근 동기화 기록 없음';
    }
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

  const openBtn = document.getElementById('openInboxBtn');
  if (openBtn) openBtn.classList.add('active');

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
}

function syncInboxBulkBar(filteredItems) {
  const bulkBar = document.getElementById('inboxBulkBar');
  if (!bulkBar) return;

  if (state.inboxStatusTab === 'confirmed') {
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

  const selectAllCheck = document.getElementById('inboxSelectAllCheck');
  if (selectAllCheck) {
    selectAllCheck.disabled = selectableIds.length === 0;
    selectAllCheck.checked = selectableIds.length > 0 && activeSelectedCount === selectableIds.length;
    selectAllCheck.indeterminate = activeSelectedCount > 0 && activeSelectedCount < selectableIds.length;
  }

  const summaryEl = document.getElementById('inboxSelectedSummary');
  if (summaryEl) {
    summaryEl.textContent = `${activeSelectedCount}건 선택됨`;
  }

  bulkBar.classList.toggle('has-selection', activeSelectedCount > 0);

  const isPendingTab = state.inboxStatusTab === 'pending';
  const bulkLedgerSel = document.getElementById('inboxBulkLedgerSelect');
  const bulkExcludeBtn = document.getElementById('inboxBulkExcludeBtn');
  const bulkConfirmBtn = document.getElementById('inboxBulkConfirmBtn');
  const bulkRestoreBtn = document.getElementById('inboxBulkRestoreBtn');

  if (bulkLedgerSel) {
    bulkLedgerSel.classList.toggle('hidden', !isPendingTab);
    bulkLedgerSel.disabled = activeSelectedCount === 0;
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

function buildAssetSelectOptionsHtml(ledgerId, selectedAssetId) {
  const assets = getAssetsForLedger(ledgerId);
  if (assets.length === 0) {
    return `<option value="">계좌 없음</option>`;
  }
  return (
    `<option value="">계좌 미지정</option>` +
    assets
      .map((a) => {
        const isSel = a.id === selectedAssetId ? 'selected' : '';
        return `<option value="${escapeHtml(a.id)}" ${isSel}>${escapeHtml(a.name)}</option>`;
      })
      .join('')
  );
}

function renderInboxItemCardHtml(item) {
  const status = item.status || 'pending';
  const isPending = status === 'pending';
  const isConfirmed = status === 'confirmed';
  const isExcluded = status === 'excluded';
  const isSelected = (state.inboxSelectedIds || []).includes(item.id);
  const typeLabel = item.rawType || '지출';
  const typeSlug = getInboxTypeSlug(typeLabel);
  const dtStr = item.datetime || (item.rawDate ? `${item.rawDate}T${item.rawTime || '00:00'}` : '');

  const ledgers = getLedgersList();
  const cat1Keys = Object.keys(state.categories || {});
  const curCat1 = cat1Keys.includes(item.category1) ? item.category1 : cat1Keys[0] || '기타';
  const cat2List =
    state.categories?.[curCat1] && state.categories[curCat1].length > 0
      ? state.categories[curCat1]
      : ['기타'];
  const curCat2 = cat2List.includes(item.category2) ? item.category2 : cat2List[0];

  const warnBadges = [];
  if (item.possibleDuplicateInDb && isPending) {
    warnBadges.push(`<span class="inbox-warn-badge dup">⚠️ 중복 의심</span>`);
  }
  if (item.isRefund) {
    warnBadges.push(`<span class="inbox-warn-badge refund">↩️ 환불·취소</span>`);
  }
  if (item.isForeignCurrency) {
    const curCode = item.currency && item.currency !== 'KRW' ? ` (${escapeHtml(item.currency)})` : '';
    warnBadges.push(`<span class="inbox-warn-badge fx">💱 외화 확인${curCode}</span>`);
  }

  const instMonths = Number(item.installmentMonths || 1);
  const originParts = [
    escapeHtml(item.paymentMethod || '결제수단 미상'),
    `원본: ${escapeHtml(item.rawCategory1 || '-')} &gt; ${escapeHtml(item.rawCategory2 || '-')}`
  ];
  if (item.place) {
    originParts.push(`장소: ${escapeHtml(item.place)}`);
  }

  const recommendHint = getInboxRecommendHint(item.recommendSource);

  let tier2Html = '';
  if (isPending) {
    const ledgerOptions = ledgers
      .map((l) => `<option value="${escapeHtml(l.id)}" ${l.id === item.targetLedgerId ? 'selected' : ''}>${escapeHtml(l.name)}</option>`)
      .join('');
    const cat1Options = cat1Keys
      .map((c1) => `<option value="${escapeHtml(c1)}" ${c1 === curCat1 ? 'selected' : ''}>${escapeHtml(c1)}</option>`)
      .join('');
    const cat2Options = cat2List
      .map((c2) => `<option value="${escapeHtml(c2)}" ${c2 === curCat2 ? 'selected' : ''}>${escapeHtml(c2)}</option>`)
      .join('');
    const isSaving = curCat1 === '저축';
    const assetOptions = buildAssetSelectOptionsHtml(item.targetLedgerId, item.linkedAssetId);

    tier2Html = `
      <div class="inbox-card-tier2">
        <div class="inbox-inline-controls">
          <select class="inbox-inline-select inbox-ledger-select" data-field="targetLedgerId" data-id="${escapeHtml(item.id)}" aria-label="대상 가계부">
            ${ledgerOptions}
          </select>
          <select class="inbox-inline-select inbox-cat1-select" data-field="category1" data-id="${escapeHtml(item.id)}" aria-label="분류">
            ${cat1Options}
          </select>
          <select class="inbox-inline-select inbox-cat2-select" data-field="category2" data-id="${escapeHtml(item.id)}" aria-label="상세분류">
            ${cat2Options}
          </select>
          <select class="inbox-inline-select inbox-asset-select ${isSaving ? '' : 'hidden'}" data-field="linkedAssetId" data-id="${escapeHtml(item.id)}" aria-label="저축 계좌">
            ${assetOptions}
          </select>
          <input
            type="text"
            class="inbox-memo-input"
            data-field="memo"
            data-id="${escapeHtml(item.id)}"
            value="${escapeHtml(item.memo || '')}"
            placeholder="메모 입력..."
            aria-label="메모"
          />
          ${recommendHint ? `<span class="inbox-recommend-hint">${escapeHtml(recommendHint)}</span>` : ''}
        </div>

        <div class="inbox-card-actions">
          <button type="button" class="action-icon-btn inbox-action-btn" data-action="detail" data-id="${escapeHtml(item.id)}" title="상세 수정" aria-label="상세 수정">
            ${ACTION_SVGS.edit}
          </button>
          <button type="button" class="btn btn-outline btn-xs inbox-action-btn" data-action="exclude" data-id="${escapeHtml(item.id)}">제외</button>
          <button type="button" class="btn btn-primary btn-xs inbox-action-btn inbox-confirm-btn" data-action="confirm" data-id="${escapeHtml(item.id)}">✓ 확정</button>
        </div>
      </div>
    `;
  } else if (isConfirmed) {
    const confirmedLedgerName = getLedgerLabel(item.confirmedLedgerId || item.targetLedgerId);
    const confirmedAssets = getAssetsForLedger(item.confirmedLedgerId || item.targetLedgerId);
    const linkedAssetName = item.linkedAssetId
      ? confirmedAssets.find((a) => a.id === item.linkedAssetId)?.name || ''
      : '';
    tier2Html = `
      <div class="inbox-card-status-footer confirmed">
        <div class="inbox-status-footer-meta">
          <span class="inbox-status-pill confirmed">확정 완료</span>
          <span><strong>${escapeHtml(confirmedLedgerName)}</strong> · ${escapeHtml(item.category1 || '')} &gt; ${escapeHtml(item.category2 || '')}</span>
          ${linkedAssetName ? `<span>· 계좌: ${escapeHtml(linkedAssetName)}</span>` : ''}
          ${item.confirmedAt ? `<span class="inbox-status-time">(${escapeHtml(formatInboxTimestamp(item.confirmedAt))})</span>` : ''}
        </div>
        <button type="button" class="btn btn-outline btn-xs inbox-action-btn" data-action="unconfirm" data-id="${escapeHtml(item.id)}">확정 취소</button>
      </div>
    `;
  } else if (isExcluded) {
    const reasonText = item.autoExcludeReason || '수동 제외';
    tier2Html = `
      <div class="inbox-card-status-footer excluded">
        <div class="inbox-status-footer-meta">
          <span class="inbox-status-pill excluded">${escapeHtml(reasonText)}</span>
          <span>대상: ${escapeHtml(getLedgerLabel(item.targetLedgerId))} · ${escapeHtml(item.category1 || '-')} &gt; ${escapeHtml(item.category2 || '-')}</span>
          ${item.memo ? `<span>· 메모: ${escapeHtml(item.memo)}</span>` : ''}
        </div>
        <button type="button" class="btn btn-outline btn-xs inbox-action-btn" data-action="restore" data-id="${escapeHtml(item.id)}">대기로 복구</button>
      </div>
    `;
  }

  return `
    <article
      class="inbox-item-card status-${escapeHtml(status)} ${isSelected ? 'is-selected' : ''} ${item.possibleDuplicateInDb && isPending ? 'has-warning' : ''}"
      data-item-id="${escapeHtml(item.id)}"
    >
      <div class="inbox-card-tier1">
        <div class="inbox-tier1-main">
          ${
            !isConfirmed
              ? `<input type="checkbox" class="inbox-item-check" data-id="${escapeHtml(item.id)}" ${isSelected ? 'checked' : ''} aria-label="항목 선택" />`
              : ''
          }
          <span class="inbox-type-badge type-${typeSlug}">${escapeHtml(typeLabel)}</span>
          <span class="inbox-item-dt">${escapeHtml(formatShortDatetime(dtStr))}</span>
          <div class="inbox-title-wrap">
            ${
              isPending
                ? `<input type="text" class="inbox-title-input" data-field="title" data-id="${escapeHtml(item.id)}" value="${escapeHtml(item.title || '')}" placeholder="지출명 입력" aria-label="지출명" />`
                : `<span class="inbox-title-readonly">${escapeHtml(item.title || item.rawTitle || '')}</span>`
            }
          </div>
        </div>

        <div class="inbox-tier1-right">
          ${warnBadges.length ? `<div class="inbox-warn-badges">${warnBadges.join('')}</div>` : ''}
          ${instMonths > 1 ? `<span class="inbox-inst-pill">할부 ${instMonths}개월</span>` : ''}
          <strong class="inbox-item-amount ${item.isRefund ? 'is-refund' : ''}">${formatKRW(item.amount || Math.abs(item.rawAmount || 0))}</strong>
        </div>
      </div>

      <div class="inbox-card-origin-row">
        <span>${originParts.join(' · ')}</span>
      </div>

      ${tier2Html}
    </article>
  `;
}

function renderInboxView() {
  const counts = state.inboxData?.counts || { pending: 0, confirmed: 0, excluded: 0, total: 0 };
  const elPending = document.getElementById('inboxCountPending');
  const elConfirmed = document.getElementById('inboxCountConfirmed');
  const elExcluded = document.getElementById('inboxCountExcluded');
  if (elPending) elPending.textContent = String(counts.pending || 0);
  if (elConfirmed) elConfirmed.textContent = String(counts.confirmed || 0);
  if (elExcluded) elExcluded.textContent = String(counts.excluded || 0);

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
  syncInboxBulkBar(filtered);

  const listEl = document.getElementById('inboxItemsList');
  if (!listEl) return;

  if (!state.inboxData) {
    listEl.innerHTML = `
      <div class="inbox-empty-state">
        <div class="inbox-empty-icon">📥</div>
        <strong>수집함 데이터를 불러오는 중입니다...</strong>
        <span>잠시만 기다려주세요.</span>
      </div>
    `;
    return;
  }

  if (filtered.length === 0) {
    const emptyMsgMap = {
      pending: '검수 대기 중인 내역이 없습니다',
      confirmed: '확정된 수집 내역이 없습니다',
      excluded: '제외된 수집 내역이 없습니다'
    };
    const emptySubMap = {
      pending: '상단의 [엑셀 올리기] 또는 [Gmail 자동 연동]으로 뱅크샐러드 내역을 불러오세요.',
      confirmed: '검수 대기 탭에서 내역을 확정하면 여기에 이력이 표시됩니다.',
      excluded: '수입·일반 이체·중복 또는 수동 제외한 항목이 여기에 표시됩니다.'
    };
    listEl.innerHTML = `
      <div class="inbox-empty-state">
        <div class="inbox-empty-icon">${state.inboxStatusTab === 'pending' ? '✨' : '🗂️'}</div>
        <strong>${escapeHtml(emptyMsgMap[state.inboxStatusTab] || '내역이 없습니다')}</strong>
        <span>${escapeHtml(emptySubMap[state.inboxStatusTab] || '')}</span>
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered.map(renderInboxItemCardHtml).join('');
}

async function patchInboxItem(id, updates, { silent = true } = {}) {
  try {
    const res = await apiCall(`/api/inbox/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    if (res.inbox) {
      if (silent) {
        state.inboxData = res.inbox;
        if (res.inbox.counts && typeof res.inbox.counts.pending === 'number') {
          state.inboxPendingCount = res.inbox.counts.pending;
        }
        syncInboxBadges();
      } else {
        applyInboxState(res.inbox);
      }
    }
    return res;
  } catch (err) {
    showToast(err.message);
    if (!silent) {
      loadInboxState().catch(() => {});
    }
    return null;
  }
}

function flushInboxPendingPatch(id) {
  const timer = inboxPatchTimers.get(id);
  if (timer) {
    clearTimeout(timer);
    inboxPatchTimers.delete(id);
  }
}

function scheduleInboxTextPatch(id, field, value) {
  const item = getInboxItemById(id);
  if (item) {
    item[field] = value;
  }
  inboxDirtyKeys.add(`${id}:${field}`);
  flushInboxPendingPatch(id);
  const timer = setTimeout(() => {
    inboxPatchTimers.delete(id);
    const cur = getInboxItemById(id);
    if (!cur || cur.status !== 'pending' || inboxInFlightActionIds.has(id)) return;
    inboxDirtyKeys.delete(`${id}:title`);
    inboxDirtyKeys.delete(`${id}:memo`);
    patchInboxItem(id, { title: cur.title, memo: cur.memo }, { silent: true });
  }, 550);
  inboxPatchTimers.set(id, timer);
}

function handleInboxInlineFieldChange(target) {
  const id = target.dataset.id;
  const field = target.dataset.field;
  const item = getInboxItemById(id);
  if (!id || !field || !item || item.status !== 'pending') return;

  const card = target.closest('.inbox-item-card');

  if (field === 'targetLedgerId') {
    const nextLedgerId = target.value;
    item.targetLedgerId = nextLedgerId;
    const assets = getAssetsForLedger(nextLedgerId);
    if (item.linkedAssetId && !assets.some((a) => a.id === item.linkedAssetId)) {
      item.linkedAssetId = '';
    }
    if (card) {
      const assetSel = card.querySelector('.inbox-asset-select');
      if (assetSel) {
        assetSel.innerHTML = buildAssetSelectOptionsHtml(nextLedgerId, item.linkedAssetId);
        assetSel.value = item.linkedAssetId || '';
      }
    }
    patchInboxItem(id, { targetLedgerId: nextLedgerId, linkedAssetId: item.linkedAssetId || '' }, { silent: true });
    return;
  }

  if (field === 'category1') {
    const nextCat1 = target.value;
    item.category1 = nextCat1;
    const subList =
      state.categories?.[nextCat1] && state.categories[nextCat1].length > 0
        ? state.categories[nextCat1]
        : ['기타'];
    item.category2 = subList[0];

    if (nextCat1 === '저축') {
      const assets = getAssetsForLedger(item.targetLedgerId);
      const matched = assets.find((a) => a.type === item.category2 || a.name.includes(item.category2));
      if (!item.linkedAssetId && matched) {
        item.linkedAssetId = matched.id;
      }
    } else {
      item.linkedAssetId = '';
    }

    if (card) {
      const cat2Sel = card.querySelector('.inbox-cat2-select');
      if (cat2Sel) {
        cat2Sel.innerHTML = subList
          .map((c2) => `<option value="${escapeHtml(c2)}" ${c2 === item.category2 ? 'selected' : ''}>${escapeHtml(c2)}</option>`)
          .join('');
        cat2Sel.value = item.category2;
      }
      const assetSel = card.querySelector('.inbox-asset-select');
      if (assetSel) {
        assetSel.classList.toggle('hidden', nextCat1 !== '저축');
        if (nextCat1 === '저축') {
          assetSel.innerHTML = buildAssetSelectOptionsHtml(item.targetLedgerId, item.linkedAssetId);
          assetSel.value = item.linkedAssetId || '';
        }
      }
    }
    patchInboxItem(
      id,
      {
        category1: item.category1,
        category2: item.category2,
        linkedAssetId: item.linkedAssetId || ''
      },
      { silent: true }
    );
    return;
  }

  if (field === 'category2') {
    const nextCat2 = target.value;
    item.category2 = nextCat2;
    if (item.category1 === '저축') {
      const assets = getAssetsForLedger(item.targetLedgerId);
      const matched = assets.find((a) => a.type === nextCat2 || a.name.includes(nextCat2));
      if (matched) {
        item.linkedAssetId = matched.id;
        if (card) {
          const assetSel = card.querySelector('.inbox-asset-select');
          if (assetSel) assetSel.value = matched.id;
        }
      }
    }
    patchInboxItem(
      id,
      { category2: nextCat2, linkedAssetId: item.linkedAssetId || '' },
      { silent: true }
    );
    return;
  }

  if (field === 'linkedAssetId') {
    item.linkedAssetId = target.value;
    patchInboxItem(id, { linkedAssetId: target.value }, { silent: true });
    return;
  }

  if (field === 'title' || field === 'memo') {
    const key = `${id}:${field}`;
    item[field] = target.value;
    if (!inboxDirtyKeys.has(key)) return;
    flushInboxPendingPatch(id);
    const nextValue = target.value;
    setTimeout(() => {
      if (inboxInFlightActionIds.has(id)) return;
      const cur = getInboxItemById(id);
      if (!cur || cur.status !== 'pending') return;
      inboxDirtyKeys.delete(key);
      patchInboxItem(id, { [field]: nextValue }, { silent: true });
    }, 90);
  }
}

window.confirmInboxItem = async function (id, triggerBtn = null) {
  const item = getInboxItemById(id);
  if (!item) return;
  flushInboxPendingPatch(id);
  inboxDirtyKeys.delete(`${id}:title`);
  inboxDirtyKeys.delete(`${id}:memo`);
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
    installmentMonths: Number(item.installmentMonths || 1)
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
  flushInboxPendingPatch(id);
  inboxDirtyKeys.delete(`${id}:title`);
  inboxDirtyKeys.delete(`${id}:memo`);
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
    if (it.possibleDuplicateInDb) dupCount += 1;
  });

  const breakdownText = Array.from(byLedger.entries())
    .map(([label, cnt]) => `${label} ${cnt}건`)
    .join(' · ');

  let message = `${breakdownText} 등 총 ${selectedItems.length}건을 각 가계부에 반영합니다.`;
  if (dupCount > 0) {
    message += `\n\n⚠️ 이 중 ${dupCount}건은 기존 가계부 내역과 중복 의심 항목입니다. 그대로 확정하시겠습니까?`;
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
    message: `확정됨(${counts.confirmed || 0}건) 및 제외됨(${counts.excluded || 0}건) 항목 총 ${targetCount}건을 수집함 목록에서 비우시겠습니까?\n(이미 가계부에 반영된 지출 내역은 그대로 유지됩니다.)`,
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

// === Detail Modal (#inboxDetailModal) ===
function syncInboxDetailCategory2Options(selectedCat2 = '') {
  const c1 = document.getElementById('inboxDetailCategory1')?.value || '';
  const c2Sel = document.getElementById('inboxDetailCategory2');
  const savingBox = document.getElementById('inboxDetailSavingBox');
  const subList =
    state.categories?.[c1] && state.categories[c1].length > 0 ? state.categories[c1] : ['기타'];

  if (c2Sel) {
    c2Sel.innerHTML = subList
      .map((c2) => `<option value="${escapeHtml(c2)}">${escapeHtml(c2)}</option>`)
      .join('');
    if (selectedCat2 && subList.includes(selectedCat2)) {
      c2Sel.value = selectedCat2;
    }
  }

  if (savingBox) {
    savingBox.classList.toggle('hidden', c1 !== '저축');
  }
}

function syncInboxDetailLinkedAssetOptions(selectedAssetId = '') {
  const ledgerId = document.getElementById('inboxDetailLedger')?.value || '';
  const assetSel = document.getElementById('inboxDetailLinkedAsset');
  if (!assetSel) return;

  const prev = selectedAssetId !== undefined ? selectedAssetId : assetSel.value;
  const assets = getAssetsForLedger(ledgerId);
  assetSel.innerHTML = buildAssetSelectOptionsHtml(ledgerId, prev);
  if (prev && assets.some((a) => a.id === prev)) {
    assetSel.value = prev;
  } else {
    assetSel.value = '';
  }
}

function openInboxDetailModal(id) {
  const item = getInboxItemById(id);
  if (!item) return;

  state.editingInboxItemId = id;
  document.getElementById('inboxDetailId').value = id;

  const ledgerSel = document.getElementById('inboxDetailLedger');
  const ledgers = getLedgersList();
  ledgerSel.innerHTML = ledgers
    .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
    .join('');
  ledgerSel.value = ledgers.some((l) => l.id === item.targetLedgerId)
    ? item.targetLedgerId
    : ledgers[0]?.id || 'heehwan';

  document.getElementById('inboxDetailTitle').value = item.title || item.rawTitle || '';

  const cat1Sel = document.getElementById('inboxDetailCategory1');
  const cat1Keys = Object.keys(state.categories || {});
  cat1Sel.innerHTML = cat1Keys
    .map((c1) => `<option value="${escapeHtml(c1)}">${escapeHtml(c1)}</option>`)
    .join('');
  cat1Sel.value = cat1Keys.includes(item.category1) ? item.category1 : cat1Keys[0] || '';

  syncInboxDetailCategory2Options(item.category2 || '');
  syncInboxDetailLinkedAssetOptions(item.linkedAssetId || '');

  document.getElementById('inboxDetailAmount').value = formatCommaNumber(item.amount || Math.abs(item.rawAmount || 0));
  const dtStr = item.datetime || (item.rawDate ? `${item.rawDate}T${item.rawTime || '00:00'}` : getCurrentLocalDatetime());
  document.getElementById('inboxDetailDatetime').value = dtStr.slice(0, 16);
  document.getElementById('inboxDetailPlace').value = item.place || '';
  document.getElementById('inboxDetailInstallmentMonths').value = String(item.installmentMonths || 1);
  document.getElementById('inboxDetailMemo').value = item.memo || '';

  const originBanner = document.getElementById('inboxDetailOriginBanner');
  if (originBanner) {
    const badges = [];
    if (item.possibleDuplicateInDb) badges.push(`<span class="inbox-warn-badge dup">⚠️ 중복 의심</span>`);
    if (item.isRefund) badges.push(`<span class="inbox-warn-badge refund">↩️ 환불·취소</span>`);
    if (item.isForeignCurrency) badges.push(`<span class="inbox-warn-badge fx">💱 외화 (${escapeHtml(item.currency || '')})</span>`);

    originBanner.innerHTML = `
      <div class="inbox-origin-line">
        <span><strong>원본</strong> · ${escapeHtml(item.rawType || '지출')} · ${escapeHtml(item.paymentMethod || '결제수단 미상')} · ${escapeHtml(item.rawCategory1 || '-')} &gt; ${escapeHtml(item.rawCategory2 || '-')}</span>
        ${badges.length ? `<span class="inbox-origin-badges">${badges.join('')}</span>` : ''}
      </div>
    `;
    originBanner.classList.remove('hidden');
  }

  document.getElementById('inboxDetailModal').classList.remove('hidden');
  setTimeout(() => {
    document.getElementById('inboxDetailTitle')?.focus();
  }, 40);
}

function closeInboxDetailModal() {
  state.editingInboxItemId = '';
  const modal = document.getElementById('inboxDetailModal');
  if (modal) modal.classList.add('hidden');
}

async function saveInboxDetail(confirmAfter = false) {
  const id = document.getElementById('inboxDetailId')?.value;
  if (!id) return;

  const targetLedgerId = document.getElementById('inboxDetailLedger')?.value;
  const title = (document.getElementById('inboxDetailTitle')?.value || '').trim();
  const category1 = document.getElementById('inboxDetailCategory1')?.value;
  const category2 = document.getElementById('inboxDetailCategory2')?.value;
  const linkedAssetId =
    category1 === '저축' ? document.getElementById('inboxDetailLinkedAsset')?.value || '' : '';
  const amount = parseCommaNumber(document.getElementById('inboxDetailAmount')?.value || '');
  const datetime = document.getElementById('inboxDetailDatetime')?.value || '';
  const place = (document.getElementById('inboxDetailPlace')?.value || '').trim();
  const installmentMonths = Number(document.getElementById('inboxDetailInstallmentMonths')?.value || 1);
  const memo = (document.getElementById('inboxDetailMemo')?.value || '').trim();

  if (!title) {
    showToast('지출 명을 입력해주세요.');
    document.getElementById('inboxDetailTitle')?.focus();
    return;
  }
  if (!amount || amount <= 0) {
    showToast('금액을 1원 이상 입력해주세요.');
    document.getElementById('inboxDetailAmount')?.focus();
    return;
  }
  if (!datetime) {
    showToast('일시를 입력해주세요.');
    return;
  }

  const payload = {
    targetLedgerId,
    title,
    category1,
    category2,
    linkedAssetId,
    amount,
    datetime,
    place,
    installmentMonths,
    memo
  };

  const triggerBtn = confirmAfter
    ? document.getElementById('inboxDetailConfirmSubmitBtn')
    : document.getElementById('inboxDetailSaveDraftBtn');

  await withButtonLoading(triggerBtn, async () => {
    try {
      if (confirmAfter) {
        const res = await apiCall(`/api/inbox/items/${encodeURIComponent(id)}/confirm`, {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        closeInboxDetailModal();
        if (res.state) applyServerState(res.state);
        if (res.inbox) applyInboxState(res.inbox);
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
        closeInboxDetailModal();
        if (res.inbox) applyInboxState(res.inbox);
        showToast('임시 저장되었습니다.');
      }
    } catch (err) {
      showToast(err.message);
    }
  });
}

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
  const { isLocal, webhookUrl } = getWebhookEndpointInfo();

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
      lastAtEl.textContent = `최근 웹훅: ${formatInboxTimestamp(lastWebhookAny.at)} · ${lastWebhookAny.fileName || '첨부파일'}`;
    } else {
      lastAtEl.textContent = '아직 Gmail 웹훅 수신 이력이 없습니다. 아래 가이드를 따라 설정해주세요.';
    }
  }

  const tokenEl = document.getElementById('gmailTokenPreview');
  if (tokenEl) {
    tokenEl.textContent = state.inboxTokenRevealed ? token || '미발급' : maskInboxToken(token);
  }
  const toggleTokenBtn = document.getElementById('toggleGmailTokenBtn');
  if (toggleTokenBtn) {
    toggleTokenBtn.textContent = state.inboxTokenRevealed ? '숨기기' : '보기';
  }

  const originHintEl = document.getElementById('gmailWebhookOriginHint');
  if (originHintEl) {
    originHintEl.innerHTML = isLocal
      ? `현재 로컬(<code>localhost</code>) 환경이므로 운영 서버 웹훅 주소(<code>${escapeHtml(INBOX_PROD_WEBHOOK_URL)}</code>)가 자동 반영되었습니다. <code>Code.gs</code>에 붙여넣고 <code>syncBanksaladAttachments</code>를 1회 실행해 권한을 허용하세요.`
      : `아래 스크립트를 복사해 <code>Code.gs</code>에 붙여넣고 <code>syncBanksaladAttachments</code>를 1회 실행해 Gmail 권한을 허용하세요. (수신 주소: <code>${escapeHtml(webhookUrl)}</code>)`;
  }

  const codePre = document.getElementById('appsScriptCodePre');
  if (codePre) {
    codePre.textContent = buildAppsScriptCode(webhookUrl, token);
  }

  const logListEl = document.getElementById('gmailSyncLogList');
  if (logListEl) {
    const recentLogs = syncLogs.slice(0, 10);
    if (recentLogs.length === 0) {
      logListEl.innerHTML = `<div class="gmail-log-empty">아직 수집·동기화 이력이 없습니다.</div>`;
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
