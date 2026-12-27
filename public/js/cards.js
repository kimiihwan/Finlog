// FinLog Cards & Payment Method Module

function getPaymentMethodMeta(pm = '') {
  const key = typeof pm === 'string' ? pm : '';
  return PAYMENT_METHOD_META[key] || PAYMENT_METHOD_META[''];
}

function getPaymentMethodLabel(pm = '') {
  return getPaymentMethodMeta(pm).label;
}

function getCardsList() {
  return Array.isArray(state.cards) ? state.cards : [];
}

function getCardById(cardId) {
  if (!cardId) return null;
  return getCardsList().find((c) => c.id === cardId) || null;
}

function getSortedCardsForLedger(ledgerId = state.currentUser) {
  const cards = [...getCardsList()];
  const targetId = ledgerId || state.currentUser || '';
  return cards.sort((a, b) => {
    const aMine = a.ownerLedgerId && a.ownerLedgerId === targetId ? 0 : !a.ownerLedgerId ? 1 : 2;
    const bMine = b.ownerLedgerId && b.ownerLedgerId === targetId ? 0 : !b.ownerLedgerId ? 1 : 2;
    if (aMine !== bMine) return aMine - bMine;
    return String(a.name || '').localeCompare(String(b.name || ''), 'ko');
  });
}

function getEffectivePaymentMethod(expense) {
  if (!expense) return '';
  const raw = typeof expense.paymentMethod === 'string' ? expense.paymentMethod : '';
  if (raw === 'card' || raw === 'cash' || raw === 'transfer' || raw === 'pay' || raw === 'other') {
    return raw;
  }
  return '';
}

function formatExpenseCardLabel(expense) {
  if (!expense) return '';
  if (expense.cardId) {
    const matched = getCardById(expense.cardId);
    if (matched) return matched.name;
  }
  if (expense.cardName) {
    return `${expense.cardName} (삭제됨)`;
  }
  return '';
}

function formatExpenseSearchPaymentText(expense) {
  if (!expense) return '';
  const pm = getEffectivePaymentMethod(expense);
  const pmMeta = getPaymentMethodMeta(pm);
  const parts = [];
  if (pm) {
    parts.push(pmMeta.label, pmMeta.shortLabel);
  }
  if (expense.cardId) {
    const c = getCardById(expense.cardId);
    if (c) {
      parts.push(c.name || '', c.issuer || '', c.last4 || '');
    }
  }
  if (expense.cardName) {
    parts.push(expense.cardName, '삭제됨');
  }
  return parts.filter(Boolean).join(' ');
}

function formatExpensePaymentBadgeHtml(expense) {
  if (!expense) return '';
  const pm = getEffectivePaymentMethod(expense);
  if (!pm) return '';

  const cardObj = expense.cardId ? getCardById(expense.cardId) : null;
  const isDeletedSnapshot = !cardObj && Boolean(expense.cardName);
  const resolvedCardName = cardObj ? cardObj.name : expense.cardName || '';

  if (pm === 'card') {
    if (cardObj) {
      const color = cardObj.color || '#2563eb';
      const soft = hexToSoftBg(color);
      return `<span class="payment-badge-inline is-card" style="background:${soft}; color:${escapeHtml(color)}; border-color:${escapeHtml(color)}33;" title="${escapeHtml(cardObj.name)}">${escapeHtml(cardObj.name)}</span>`;
    }
    if (isDeletedSnapshot) {
      return `<span class="payment-badge-inline is-card-deleted" title="${escapeHtml(resolvedCardName)} (삭제됨)">${escapeHtml(resolvedCardName)} (삭제됨)</span>`;
    }
    return `<span class="payment-badge-inline is-card-unassigned" title="카드 (미지정)">카드</span>`;
  }

  if (pm === 'pay') {
    if (cardObj) {
      return `<span class="payment-badge-inline is-pay" title="간편결제 · ${escapeHtml(cardObj.name)}">간편 · ${escapeHtml(cardObj.name)}</span>`;
    }
    if (isDeletedSnapshot) {
      return `<span class="payment-badge-inline is-pay is-card-deleted" title="간편결제 · ${escapeHtml(resolvedCardName)} (삭제됨)">간편 · ${escapeHtml(resolvedCardName)}</span>`;
    }
    return `<span class="payment-badge-inline is-pay" title="간편결제">간편결제</span>`;
  }

  if (pm === 'cash') {
    return `<span class="payment-badge-inline is-cash" title="현금">현금</span>`;
  }

  if (pm === 'transfer') {
    return `<span class="payment-badge-inline is-transfer" title="계좌이체">계좌이체</span>`;
  }

  if (pm === 'other') {
    return `<span class="payment-badge-inline is-other" title="기타">기타</span>`;
  }

  return '';
}

function getCardMonthSpendAllLedgers(cardId, ym = getCurrentYearMonth()) {
  if (!cardId) return 0;
  let total = 0;
  Object.values(state.allProfiles || {}).forEach((prof) => {
    (prof?.expenses || []).forEach((e) => {
      if (e.category1 === '저축') return;
      if (String(e.datetime || '').slice(0, 7) !== ym) return;
      if (e.cardId === cardId) {
        total += Number(e.amount || 0);
      }
    });
  });
  return total;
}

/**
 * Compute exclusive payment summary (sum === pure consumption) and card tracking list.
 * `entries`: array of `{ expense, ledgerId, ledgerName, ledgerColor }`
 */
function computeMonthlyCardTracking(entries, ym, cards = getCardsList()) {
  const paymentSummary = {
    card: { key: 'card', label: '카드', subLabel: '간편연결 포함', amount: 0, count: 0 },
    payUnlinked: { key: 'payUnlinked', label: '간편결제', subLabel: '미연결', amount: 0, count: 0 },
    cash: { key: 'cash', label: '현금', subLabel: '', amount: 0, count: 0 },
    transfer: { key: 'transfer', label: '계좌이체', subLabel: '', amount: 0, count: 0 },
    other: { key: 'other', label: '기타', subLabel: '', amount: 0, count: 0 },
    unspecified: { key: 'unspecified', label: '미지정', subLabel: '기존 내역', amount: 0, count: 0 }
  };

  const cardMap = new Map();
  cards.forEach((c) => {
    cardMap.set(c.id, {
      bucketKey: `card:${c.id}`,
      cardId: c.id,
      card: c,
      name: c.name,
      issuer: c.issuer || '',
      cardType: c.cardType === 'check' ? 'check' : 'credit',
      color: c.color || '#2563eb',
      ownerLedgerId: c.ownerLedgerId || '',
      monthlyTarget: Math.max(0, Number(c.monthlyTarget || 0)),
      last4: c.last4 || '',
      isDeleted: false,
      isUnassigned: false,
      amount: 0,
      count: 0,
      installmentAmount: 0,
      ledgerMap: new Map()
    });
  });

  const addLedgerBreakdown = (bucket, row, amt) => {
    if (!bucket.ledgerMap.has(row.ledgerId)) {
      bucket.ledgerMap.set(row.ledgerId, {
        ledgerId: row.ledgerId,
        ledgerName: row.ledgerName,
        ledgerColor: row.ledgerColor,
        amount: 0,
        count: 0
      });
    }
    const lb = bucket.ledgerMap.get(row.ledgerId);
    lb.amount += amt;
    lb.count += 1;
  };

  let totalCardTracked = 0;

  entries.forEach((row) => {
    const e = row.expense;
    if (!e || e.category1 === '저축') return;
    if (String(e.datetime || '').slice(0, 7) !== ym) return;

    const amt = Number(e.amount || 0);
    const pm = getEffectivePaymentMethod(e);
    const isInst = Number(e.installmentMonths || 1) > 1;
    const hasCardMaster = Boolean(e.cardId && cardMap.has(e.cardId));
    const hasCardSnapshot = !hasCardMaster && Boolean(e.cardName);
    const isCardLinkedPay = pm === 'pay' && (hasCardMaster || hasCardSnapshot);

    if (pm === 'card' || isCardLinkedPay) {
      paymentSummary.card.amount += amt;
      paymentSummary.card.count += 1;
      totalCardTracked += amt;

      let bucket = null;
      if (hasCardMaster) {
        bucket = cardMap.get(e.cardId);
      } else if (hasCardSnapshot) {
        const snapKey = `deleted:${String(e.cardName).trim()}`;
        if (!cardMap.has(snapKey)) {
          cardMap.set(snapKey, {
            bucketKey: snapKey,
            cardId: '',
            card: null,
            name: String(e.cardName).trim(),
            issuer: '',
            cardType: 'credit',
            color: '#64748b',
            ownerLedgerId: '',
            monthlyTarget: 0,
            last4: '',
            isDeleted: true,
            isUnassigned: false,
            amount: 0,
            count: 0,
            installmentAmount: 0,
            ledgerMap: new Map()
          });
        }
        bucket = cardMap.get(snapKey);
      } else {
        const unassignedKey = 'unassigned:card';
        if (!cardMap.has(unassignedKey)) {
          cardMap.set(unassignedKey, {
            bucketKey: unassignedKey,
            cardId: '',
            card: null,
            name: '카드 (미지정)',
            issuer: '',
            cardType: 'credit',
            color: '#64748b',
            ownerLedgerId: '',
            monthlyTarget: 0,
            last4: '',
            isDeleted: false,
            isUnassigned: true,
            amount: 0,
            count: 0,
            installmentAmount: 0,
            ledgerMap: new Map()
          });
        }
        bucket = cardMap.get(unassignedKey);
      }

      bucket.amount += amt;
      bucket.count += 1;
      if (isInst) bucket.installmentAmount += amt;
      addLedgerBreakdown(bucket, row, amt);
    } else if (pm === 'pay') {
      paymentSummary.payUnlinked.amount += amt;
      paymentSummary.payUnlinked.count += 1;
    } else if (pm === 'cash') {
      paymentSummary.cash.amount += amt;
      paymentSummary.cash.count += 1;
    } else if (pm === 'transfer') {
      paymentSummary.transfer.amount += amt;
      paymentSummary.transfer.count += 1;
    } else if (pm === 'other') {
      paymentSummary.other.amount += amt;
      paymentSummary.other.count += 1;
    } else {
      paymentSummary.unspecified.amount += amt;
      paymentSummary.unspecified.count += 1;
    }
  });

  const cardItems = Array.from(cardMap.values())
    .map((item) => {
      const targetPct =
        item.monthlyTarget > 0
          ? Math.round((item.amount / item.monthlyTarget) * 1000) / 10
          : null;
      const sharePct =
        totalCardTracked > 0
          ? Math.round((item.amount / totalCardTracked) * 1000) / 10
          : 0;
      const ledgerBreakdown = Array.from(item.ledgerMap.values()).sort((a, b) => b.amount - a.amount);
      return {
        ...item,
        targetPct,
        sharePct,
        ledgerBreakdown
      };
    })
    .sort((a, b) => {
      if (b.amount !== a.amount) return b.amount - a.amount;
      if (a.isUnassigned !== b.isUnassigned) return a.isUnassigned ? 1 : -1;
      if (a.isDeleted !== b.isDeleted) return a.isDeleted ? 1 : -1;
      return String(a.name || '').localeCompare(String(b.name || ''), 'ko');
    });

  return {
    paymentSummary,
    totalCardTracked,
    cardItems
  };
}

// === Expense Modal Card Dropdown & Filter Dropdown ===
function populateExpCardSelect(selectedCardId = '', ledgerId = '', deletedSnapshotName = '') {
  const sel = document.getElementById('expCardId');
  if (!sel) return;

  const formEl = document.getElementById('expenseForm');
  const resolvedLedgerId =
    ledgerId ||
    (formEl?.dataset?.inboxItemId
      ? document.getElementById('expTargetLedger')?.value || formEl.dataset.ownerKey || state.currentUser
      : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) || state.currentUser);
  const pm = typeof getSelectedExpPaymentMethod === 'function' ? getSelectedExpPaymentMethod() : state.expPaymentMethod || 'card';
  const sortedCards = getSortedCardsForLedger(resolvedLedgerId);
  const prevVal = selectedCardId !== '' ? selectedCardId : sel.value;

  const noneLabel =
    pm === 'pay' ? '연결 카드 없음 (머니/계좌)' : sortedCards.length === 0 ? '카드 (미지정) · + 새 카드로 등록' : '카드 (미지정)';

  const options = [];
  if (deletedSnapshotName && !selectedCardId) {
    options.push(`<option value="__DELETED_SNAPSHOT__">${escapeHtml(deletedSnapshotName)} (삭제됨)</option>`);
  }
  options.push(`<option value="">${escapeHtml(noneLabel)}</option>`);

  sortedCards.forEach((c) => {
    const typeLabel = c.cardType === 'check' ? '체크' : '신용';
    const last4Txt = c.last4 ? ` (${c.last4})` : '';
    const ownerTxt = c.ownerLedgerId ? ` · ${getLedgerLabel(c.ownerLedgerId)}` : '';
    options.push(
      `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}${escapeHtml(last4Txt)} [${typeLabel}]${escapeHtml(ownerTxt)}</option>`
    );
  });

  sel.innerHTML = options.join('');

  if (deletedSnapshotName && !selectedCardId) {
    sel.value = '__DELETED_SNAPSHOT__';
  } else if (selectedCardId && sortedCards.some((c) => c.id === selectedCardId)) {
    sel.value = selectedCardId;
  } else {
    sel.value = '';
  }

  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('expCardId');
  }
}

function populateFilterPaymentMethodSelect() {
  const sel = document.getElementById('filterPaymentMethod');
  if (!sel) return;

  const prev = state.filterPaymentMethod || sel.value || 'ALL';
  const cards = getCardsList();

  const opts = [
    `<option value="ALL">전체 결제수단</option>`,
    `<option value="PM:card">카드 전체</option>`,
    `<option value="PM:pay">간편결제 전체</option>`,
    `<option value="PM:cash">현금</option>`,
    `<option value="PM:transfer">계좌이체</option>`,
    `<option value="PM:other">기타</option>`,
    `<option value="PM:NONE">미지정</option>`
  ];

  cards.forEach((c) => {
    const typeShort = c.cardType === 'check' ? '체크' : '신용';
    opts.push(`<option value="CARD:${escapeHtml(c.id)}">카드: ${escapeHtml(c.name)} (${typeShort})</option>`);
  });

  sel.innerHTML = opts.join('');
  const validValues = new Set(Array.from(sel.options).map((o) => o.value));
  const nextVal = validValues.has(prev) ? prev : 'ALL';
  sel.value = nextVal;
  state.filterPaymentMethod = nextVal;

  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('filterPaymentMethod');
  }
}

// === Quick New Card Inline Form inside Expense Modal ===
async function saveQuickNewCard() {
  const nameInp = document.getElementById('quickCardName');
  const typeSel = document.getElementById('quickCardTypeVal');
  const targetInp = document.getElementById('quickCardMonthlyTarget');
  const btn = document.getElementById('saveQuickCardBtn');

  const name = (nameInp?.value || '').trim();
  const cardType = typeSel?.value === 'check' ? 'check' : 'credit';
  const monthlyTarget = Math.max(0, parseCommaNumber(targetInp?.value || ''));

  if (!name) {
    showToast('카드명을 입력해주세요.');
    nameInp?.focus();
    return;
  }

  const formEl = document.getElementById('expenseForm');
  const ownerLedgerId = formEl?.dataset?.inboxItemId
    ? document.getElementById('expTargetLedger')?.value || formEl.dataset.ownerKey || ''
    : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) || state.currentUser || '';

  await withButtonLoading(btn, async () => {
    try {
      const res = await apiCall('/api/cards', {
        method: 'POST',
        body: JSON.stringify({
          name,
          cardType,
          ownerLedgerId,
          monthlyTarget,
          color: '#2563eb'
        })
      });
      if (res.state) applyServerState(res.state);
      const newCardId = res.card?.id || '';
      state.expDeletedCardSnapshotName = '';
      state.expClearCardSnapshot = false;
      populateExpCardSelect(newCardId, ownerLedgerId, '');
      const cardSel = document.getElementById('expCardId');
      if (cardSel && newCardId) cardSel.value = newCardId;
      syncAllCustomSelects();

      if (nameInp) nameInp.value = '';
      if (targetInp) targetInp.value = '';
      document.getElementById('quickNewCardBox')?.classList.add('hidden');
      showToast(`'${name}' 카드가 등록되었습니다.`);
    } catch (err) {
      showToast(err.message);
    }
  });
}

// === Card Manage Modal (#cardManageModal, z-index: 1080) ===
function openCardManageModal({ openForm = false } = {}) {
  const modal = document.getElementById('cardManageModal');
  if (!modal) return;

  populateCardOwnerLedgerSelect();
  renderCardIssuerPresets();
  renderCardColorGrid();

  const shouldOpenForm = openForm || getCardsList().length === 0;
  resetCardForm(shouldOpenForm);
  renderCardManageList();

  modal.classList.remove('hidden');
  if (shouldOpenForm) {
    setTimeout(() => {
      document.getElementById('cardName')?.focus();
    }, 50);
  }
}

function closeCardManageModal() {
  closeAllCustomSelects();
  const modal = document.getElementById('cardManageModal');
  if (modal) modal.classList.add('hidden');
}

function renderCardManageModalIfOpen() {
  const modal = document.getElementById('cardManageModal');
  if (!modal || modal.classList.contains('hidden')) return;
  populateCardOwnerLedgerSelect();
  renderCardManageList();
}

function populateCardOwnerLedgerSelect(selectedId = undefined) {
  const sel = document.getElementById('cardOwnerLedger');
  if (!sel) return;
  const prev = selectedId !== undefined ? selectedId : sel.value;
  const ledgers = getLedgersList();
  sel.innerHTML =
    `<option value="">공용 / 미지정</option>` +
    ledgers.map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`).join('');
  sel.value = prev && ledgers.some((l) => l.id === prev) ? prev : '';
  if (typeof renderCustomSelectVisual === 'function') {
    renderCustomSelectVisual('cardOwnerLedger');
  }
}

function renderCardIssuerPresets() {
  const wrap = document.getElementById('cardIssuerPresets');
  if (!wrap) return;
  const currentIssuer = (document.getElementById('cardIssuer')?.value || '').trim();
  wrap.innerHTML = CARD_ISSUER_PRESETS.map((p) => {
    const isActive = currentIssuer === p.issuer || currentIssuer === p.name;
    return `
      <button
        type="button"
        class="card-issuer-chip ${isActive ? 'active' : ''}"
        onclick="applyCardIssuerPreset('${escapeJsArg(p.issuer)}', '${escapeJsArg(p.color)}')"
      >
        <span class="color-dot" style="background:${escapeHtml(p.color)}; width:8px; height:8px;"></span>
        <span>${escapeHtml(p.name)}</span>
      </button>
    `;
  }).join('');
}

window.applyCardIssuerPreset = function (issuer, color) {
  const issuerInp = document.getElementById('cardIssuer');
  if (issuerInp) issuerInp.value = issuer;
  if (color) {
    state.cardEditColor = color;
    renderCardColorGrid();
  }
  renderCardIssuerPresets();
};

function renderCardColorGrid() {
  const grid = document.getElementById('cardColorGrid');
  if (!grid) return;
  const activeColor = String(state.cardEditColor || CARD_COLOR_SWATCHES[0]).toLowerCase();
  grid.innerHTML = CARD_COLOR_SWATCHES.map((hex) => {
    const isSelected = hex.toLowerCase() === activeColor;
    return `
      <button
        type="button"
        class="color-swatch-btn ${isSelected ? 'active' : ''}"
        style="background:${escapeHtml(hex)};"
        title="${escapeHtml(hex)}"
        aria-label="카드 색상 ${escapeHtml(hex)}"
        onclick="selectCardColor('${escapeJsArg(hex)}')"
      >${isSelected ? ACTION_SVGS.check : ''}</button>
    `;
  }).join('');
}

window.selectCardColor = function (hex) {
  if (!hex) return;
  state.cardEditColor = hex;
  renderCardColorGrid();
};

function toggleCardForm() {
  const form = document.getElementById('cardForm');
  if (!form) return;
  if (form.classList.contains('hidden')) {
    resetCardForm(true);
    document.getElementById('cardName')?.focus();
  } else {
    resetCardForm(false);
  }
}

function resetCardForm(showForm = false) {
  state.editingCardId = '';
  state.cardFormOpen = Boolean(showForm);
  state.cardEditColor = CARD_COLOR_SWATCHES[0];

  const form = document.getElementById('cardForm');
  if (form) form.classList.toggle('hidden', !showForm);

  const idInp = document.getElementById('cardId');
  const nameInp = document.getElementById('cardName');
  const typeSel = document.getElementById('cardType');
  const issuerInp = document.getElementById('cardIssuer');
  const last4Inp = document.getElementById('cardLast4');
  const targetInp = document.getElementById('cardMonthlyTarget');
  const memoInp = document.getElementById('cardMemo');
  const titleEl = document.getElementById('cardFormTitle');
  const submitBtn = document.getElementById('cardSubmitBtn');

  if (idInp) idInp.value = '';
  if (nameInp) nameInp.value = '';
  if (typeSel) typeSel.value = 'credit';
  if (issuerInp) issuerInp.value = '';
  if (last4Inp) last4Inp.value = '';
  if (targetInp) targetInp.value = '';
  if (memoInp) memoInp.value = '';
  if (titleEl) titleEl.textContent = '새 카드 등록';
  if (submitBtn) submitBtn.textContent = '카드 저장';

  populateCardOwnerLedgerSelect('');
  renderCardIssuerPresets();
  renderCardColorGrid();
  if (typeof renderCustomSelectVisual === 'function') {
    ['cardType', 'cardOwnerLedger'].forEach((id) => renderCustomSelectVisual(id));
  }
}

window.startEditCard = function (id) {
  const card = getCardById(id);
  if (!card) return;

  state.editingCardId = card.id;
  state.cardFormOpen = true;
  state.cardEditColor = card.color || CARD_COLOR_SWATCHES[0];

  const form = document.getElementById('cardForm');
  if (form) form.classList.remove('hidden');

  document.getElementById('cardId').value = card.id;
  document.getElementById('cardName').value = card.name || '';
  document.getElementById('cardType').value = card.cardType === 'check' ? 'check' : 'credit';
  document.getElementById('cardIssuer').value = card.issuer || '';
  document.getElementById('cardLast4').value = card.last4 || '';
  document.getElementById('cardMonthlyTarget').value =
    Number(card.monthlyTarget || 0) > 0 ? formatCommaNumber(card.monthlyTarget) : '';
  document.getElementById('cardMemo').value = card.memo || '';
  document.getElementById('cardFormTitle').textContent = '카드 정보 수정';
  document.getElementById('cardSubmitBtn').textContent = '수정 저장';

  populateCardOwnerLedgerSelect(card.ownerLedgerId || '');
  renderCardIssuerPresets();
  renderCardColorGrid();
  if (typeof renderCustomSelectVisual === 'function') {
    ['cardType', 'cardOwnerLedger'].forEach((sid) => renderCustomSelectVisual(sid));
  }
  renderCardManageList();
  document.getElementById('cardName')?.focus();
};

function renderCardManageList() {
  const metaEl = document.getElementById('cardManageCountMeta');
  const listEl = document.getElementById('cardManageList');
  const cards = getCardsList();
  const currYm = document.body.classList.contains('is-home-view') && typeof getHomeMonth === 'function'
    ? getHomeMonth()
    : state.selectedMonth || getCurrentYearMonth();

  if (metaEl) {
    metaEl.textContent = `보유 ${cards.length}장`;
  }
  if (!listEl) return;

  if (cards.length === 0) {
    listEl.innerHTML = `
      <div class="home-empty-box">
        <span class="home-empty-icon">${ACTION_SVGS.cardSm}</span>
        <span>등록된 카드가 없습니다. 위 폼에서 첫 카드를 등록해보세요.</span>
      </div>
    `;
    return;
  }

  listEl.innerHTML = cards
    .map((c) => {
      const isEditing = state.editingCardId === c.id;
      const typeMeta = CARD_TYPE_META[c.cardType === 'check' ? 'check' : 'credit'];
      const monthSpend = getCardMonthSpendAllLedgers(c.id, currYm);
      const target = Math.max(0, Number(c.monthlyTarget || 0));
      const ownerLabel = c.ownerLedgerId ? getLedgerLabel(c.ownerLedgerId) : '공용';
      const metaParts = [];
      if (c.issuer) metaParts.push(escapeHtml(c.issuer));
      if (c.last4) metaParts.push(`끝 ${escapeHtml(c.last4)}`);
      metaParts.push(escapeHtml(ownerLabel));
      metaParts.push(target > 0 ? `실적 목표 ${formatKRW(target)}` : '목표 미설정');

      return `
        <div class="card-manage-item ${isEditing ? 'is-editing' : ''}">
          <div class="card-manage-left">
            <span class="card-mini-plate" style="background:${escapeHtml(c.color || '#2563eb')};"></span>
            <div class="card-manage-info">
              <div class="card-manage-title-row">
                <strong>${escapeHtml(c.name)}</strong>
                <span class="card-type-badge ${c.cardType === 'check' ? 'is-check' : 'is-credit'}">${escapeHtml(typeMeta.shortLabel)}</span>
              </div>
              <div class="card-manage-meta">${metaParts.join(' · ')}</div>
              <div class="card-manage-spend">${escapeHtml(formatMonthLabel(currYm))} 사용 <strong>${formatKRW(monthSpend)}</strong></div>
            </div>
          </div>
          <div class="card-manage-actions">
            <button type="button" class="btn btn-outline btn-xs" onclick="startEditCard('${escapeJsArg(c.id)}')">수정</button>
            <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteCard('${escapeJsArg(c.id)}')">${ACTION_SVGS.del}</button>
          </div>
        </div>
      `;
    })
    .join('');
}

async function handleCardFormSubmit(e) {
  e.preventDefault();
  const id = (document.getElementById('cardId')?.value || '').trim();
  const name = (document.getElementById('cardName')?.value || '').trim();
  const cardType = document.getElementById('cardType')?.value === 'check' ? 'check' : 'credit';
  const issuer = (document.getElementById('cardIssuer')?.value || '').trim();
  const last4 = (document.getElementById('cardLast4')?.value || '').replace(/\D/g, '').slice(0, 4);
  const ownerLedgerId = (document.getElementById('cardOwnerLedger')?.value || '').trim();
  const monthlyTarget = Math.max(0, parseCommaNumber(document.getElementById('cardMonthlyTarget')?.value || ''));
  const memo = (document.getElementById('cardMemo')?.value || '').trim();
  const color = state.cardEditColor || CARD_COLOR_SWATCHES[0];

  if (!name) {
    showToast('카드명을 입력해주세요.');
    document.getElementById('cardName')?.focus();
    return;
  }

  const rawLast4 = (document.getElementById('cardLast4')?.value || '').trim();
  if (rawLast4 && !/^\d{4}$/.test(rawLast4)) {
    showToast('카드 번호 끝 4자리는 숫자 4자리로 입력해주세요.');
    document.getElementById('cardLast4')?.focus();
    return;
  }

  const payload = { name, cardType, issuer, last4, ownerLedgerId, monthlyTarget, color, memo };
  const submitBtn = document.getElementById('cardSubmitBtn');

  await withButtonLoading(submitBtn, async () => {
    try {
      let res;
      if (id) {
        res = await apiCall(`/api/cards/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        showToast(
          res.syncedExpenseCount > 0
            ? `카드가 수정되었습니다. (연결 지출 ${res.syncedExpenseCount}건 동기화)`
            : '카드가 수정되었습니다.'
        );
      } else {
        res = await apiCall('/api/cards', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        showToast(`'${name}' 카드가 등록되었습니다.`);
      }
      resetCardForm(false);
      if (res.state) applyServerState(res.state);
    } catch (err) {
      showToast(err.message);
    }
  });
}

window.deleteCard = async function (id) {
  const card = getCardById(id);
  if (!card) return;

  const confirmed = await showConfirmModal({
    title: `'${card.name}' 카드 삭제`,
    message: '카드를 삭제해도 기존 지출 내역은 유지되며 삭제된 카드로 표시됩니다.\n계속 삭제하시겠습니까?',
    confirmText: '카드 삭제',
    danger: true
  });
  if (!confirmed) return;

  try {
    const res = await apiCall(`/api/cards/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    if (state.editingCardId === id) {
      resetCardForm(false);
    }
    if (res.state) applyServerState(res.state);
    showToast(
      res.preservedExpenseCount > 0
        ? `'${card.name}' 삭제 완료 (기존 지출 ${res.preservedExpenseCount}건 카드명 보존)`
        : `'${card.name}' 카드가 삭제되었습니다.`
    );
  } catch (err) {
    showToast(err.message);
  }
};
