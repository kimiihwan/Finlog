// Multi-Ledger Management, Creation, Editing & Active Ledger Badge

function openLedgerManageModal() {
  renderLedgerManageModal();
  const modal = document.getElementById('ledgerManageModal');
  if (modal) modal.classList.remove('hidden');
}

function closeLedgerManageModal() {
  const modal = document.getElementById('ledgerManageModal');
  if (modal) modal.classList.add('hidden');
}

function renderLedgerManageModalIfOpen() {
  const modal = document.getElementById('ledgerManageModal');
  if (modal && !modal.classList.contains('hidden')) {
    renderLedgerManageModal();
  }
}

function isInActiveLedgerAppView() {
  return (
    !document.body.classList.contains('is-home-view') &&
    !document.body.classList.contains('is-inbox-view')
  );
}

window.switchLedgerFromManage = async function (ledgerId) {
  closeLedgerManageModal();
  if (isInActiveLedgerAppView() && ledgerId === state.currentUser) return;
  await window.selectFinlogUser(ledgerId);
};

function renderLedgerManageRowHtml(ledger) {
  const isCurrent = isInActiveLedgerAppView() && state.currentUser === ledger.id;
  const isDark = isDarkModeActive();
  const pal = computeLedgerPalette(ledger.color, isDark);
  const typeMeta = LEDGER_TYPE_META[ledger.type] || LEDGER_TYPE_META.purpose;
  const info = (state.profileCounts && state.profileCounts[ledger.id]) || { assets: 0, expenses: 0 };
  const desc = (ledger.description || '').trim() || `${typeMeta.label} 가계부`;

  return `
    <div
      class="ledger-manage-card ${isCurrent ? 'is-current' : ''}"
      style="--ledger-accent:${pal.accent}; --ledger-text:${pal.text}; --ledger-soft:${pal.soft}; --ledger-border:${pal.border};"
    >
      <div class="ledger-manage-card-left">
        <div class="ledger-manage-avatar" style="background:${pal.soft}; color:${pal.text}; border-color:${pal.border};">
          ${getLedgerIconSvg(ledger.iconKey)}
        </div>
        <div class="ledger-manage-info">
          <div class="ledger-manage-title-row">
            <strong class="ledger-manage-name">${escapeHtml(ledger.name)}</strong>
            <span class="ledger-type-pill">${escapeHtml(typeMeta.label)}</span>
            ${isCurrent ? `<span class="ledger-current-pill">사용 중</span>` : ''}
          </div>
          <p class="ledger-manage-desc">${escapeHtml(desc)}</p>
          <span class="ledger-manage-stats">계좌 ${Number(info.assets || 0)}개</span>
        </div>
      </div>
      <div class="ledger-manage-actions">
        ${
          !isCurrent
            ? `<button type="button" class="btn btn-outline btn-sm" onclick="switchLedgerFromManage('${escapeJsArg(ledger.id)}')">열기</button>`
            : ''
        }
        <button type="button" class="action-icon-btn" title="가계부 편집" onclick="openEditLedgerModal('${escapeJsArg(ledger.id)}')">${ACTION_SVGS.edit}</button>
        ${
          !ledger.isDefault
            ? `<button type="button" class="action-icon-btn del" title="가계부 삭제" onclick="deleteCustomLedger('${escapeJsArg(ledger.id)}')">${ACTION_SVGS.del}</button>`
            : ''
        }
      </div>
    </div>
  `;
}

function renderLedgerManageModal() {
  const listEl = document.getElementById('ledgerManageList');
  if (!listEl) return;

  const ledgers = getLedgersList();
  const defaultLedgers = ledgers.filter((l) => l.isDefault);
  const customLedgers = ledgers.filter((l) => !l.isDefault);

  let html = '';
  if (defaultLedgers.length > 0) {
    html += `
      <div class="ledger-manage-section">
        <div class="ledger-manage-section-head">
          <span>기본 가계부</span>
          <small>${defaultLedgers.length}개 · 이름·유형 고정</small>
        </div>
        <div class="ledger-manage-cards">
          ${defaultLedgers.map(renderLedgerManageRowHtml).join('')}
        </div>
      </div>
    `;
  }

  html += `
    <div class="ledger-manage-section">
      <div class="ledger-manage-section-head">
        <span>목적별 가계부</span>
        <small>${customLedgers.length}개</small>
      </div>
  `;

  if (customLedgers.length === 0) {
    html += `
      <div class="ledger-empty-card">
        <div class="ledger-empty-title">목적별 가계부 없음</div>
        <div class="ledger-template-chips">
          ${LEDGER_QUICK_TEMPLATES.map(
            (tpl, idx) => `
            <button type="button" class="ledger-template-chip" onclick="applyLedgerTemplate(${idx})">
              <span class="ledger-template-chip-icon" style="color:${escapeHtml(tpl.color)};">${getLedgerIconSvg(tpl.iconKey)}</span>
              <span>${escapeHtml(tpl.name)}</span>
            </button>
          `
          ).join('')}
        </div>
      </div>
    `;
  } else {
    html += `
      <div class="ledger-manage-cards">
        ${customLedgers.map(renderLedgerManageRowHtml).join('')}
      </div>
    `;
  }

  html += `</div>`;
  listEl.innerHTML = html;
}

function openCreateLedgerModal({ fromLanding = false, template = null } = {}) {
  state.ledgerEditMode = 'create';
  state.ledgerEditId = '';
  state.ledgerEditFromLanding = Boolean(fromLanding);

  const nameInput = document.getElementById('ledgerEditName');
  const descInput = document.getElementById('ledgerEditDesc');
  const colorInput = document.getElementById('ledgerEditCustomColorInput');
  const openAfterCheck = document.getElementById('ledgerOpenAfterCreateCheck');

  if (template) {
    state.ledgerEditType = template.type || 'purpose';
    state.ledgerEditIconKey = template.iconKey || 'sparkles';
    state.ledgerEditColor = template.color || '#7c3aed';
    state.ledgerEditManualIcon = true;
    state.ledgerEditManualColor = true;
    if (nameInput) nameInput.value = template.name || '';
    if (descInput) descInput.value = template.description || '';
  } else {
    state.ledgerEditType = 'purpose';
    state.ledgerEditIconKey = 'sparkles';
    state.ledgerEditColor = '#7c3aed';
    state.ledgerEditManualIcon = false;
    state.ledgerEditManualColor = false;
    if (nameInput) nameInput.value = '';
    if (descInput) descInput.value = '';
  }

  if (nameInput) {
    nameInput.disabled = false;
    nameInput.readOnly = false;
  }
  if (colorInput) {
    colorInput.value = state.ledgerEditColor;
  }
  if (openAfterCheck) {
    openAfterCheck.checked = true;
  }

  renderLedgerEditUI();
  const modal = document.getElementById('ledgerEditModal');
  if (modal) modal.classList.remove('hidden');
  setTimeout(() => {
    if (nameInput) nameInput.focus();
  }, 40);
}

window.openEditLedgerModal = function (ledgerId) {
  const ledger = getLedgersList().find((l) => l.id === ledgerId);
  if (!ledger) return;

  state.ledgerEditMode = 'edit';
  state.ledgerEditId = ledger.id;
  state.ledgerEditFromLanding = false;
  state.ledgerEditType = ledger.type || 'purpose';
  state.ledgerEditIconKey = ledger.iconKey || 'sparkles';
  state.ledgerEditColor = ledger.color || '#7c3aed';
  state.ledgerEditManualIcon = true;
  state.ledgerEditManualColor = true;

  const nameInput = document.getElementById('ledgerEditName');
  const descInput = document.getElementById('ledgerEditDesc');
  const colorInput = document.getElementById('ledgerEditCustomColorInput');

  if (nameInput) {
    nameInput.value = ledger.name || '';
    nameInput.disabled = Boolean(ledger.isDefault);
    nameInput.readOnly = Boolean(ledger.isDefault);
  }
  if (descInput) {
    descInput.value = ledger.description || '';
  }
  if (colorInput) {
    colorInput.value = state.ledgerEditColor;
  }

  renderLedgerEditUI();
  const modal = document.getElementById('ledgerEditModal');
  if (modal) modal.classList.remove('hidden');
  setTimeout(() => {
    if (ledger.isDefault && descInput) descInput.focus();
    else if (nameInput) nameInput.focus();
  }, 40);
};

function closeLedgerEditModal() {
  const modal = document.getElementById('ledgerEditModal');
  if (modal) modal.classList.add('hidden');
}

window.applyLedgerTemplate = function (idx) {
  const tpl = LEDGER_QUICK_TEMPLATES[idx];
  if (!tpl) return;
  openCreateLedgerModal({ fromLanding: false, template: tpl });
};

window.selectLedgerEditType = function (type) {
  if (state.ledgerEditMode === 'edit') {
    const editingLedger = getLedgersList().find((l) => l.id === state.ledgerEditId);
    if (editingLedger?.isDefault) return;
  }
  if (!CUSTOM_LEDGER_TYPES.includes(type)) return;
  state.ledgerEditType = type;
  const meta = LEDGER_TYPE_META[type] || LEDGER_TYPE_META.purpose;
  if (!state.ledgerEditManualIcon) {
    state.ledgerEditIconKey = meta.iconKey;
  }
  if (!state.ledgerEditManualColor) {
    state.ledgerEditColor = meta.color;
    const colorInput = document.getElementById('ledgerEditCustomColorInput');
    if (colorInput) colorInput.value = meta.color;
  }
  renderLedgerEditUI();
};

window.selectLedgerEditColor = function (hex) {
  state.ledgerEditColor = hex;
  state.ledgerEditManualColor = true;
  const colorInput = document.getElementById('ledgerEditCustomColorInput');
  if (colorInput) colorInput.value = hex;
  renderLedgerEditUI();
};

window.selectLedgerEditIcon = function (iconKey) {
  state.ledgerEditIconKey = iconKey;
  state.ledgerEditManualIcon = true;
  renderLedgerEditUI();
};

function renderLedgerEditUI() {
  const isEdit = state.ledgerEditMode === 'edit';
  const editingLedger = isEdit ? getLedgersList().find((l) => l.id === state.ledgerEditId) : null;
  const isDefaultLedger = Boolean(editingLedger?.isDefault);

  const titleEl = document.getElementById('ledgerEditModalTitle');
  const saveBtn = document.getElementById('saveLedgerEditModalBtn');
  const defaultNoteEl = document.getElementById('ledgerEditDefaultNote');
  const openAfterRow = document.getElementById('ledgerOpenAfterCreateRow');

  if (titleEl) {
    titleEl.textContent = isEdit
      ? isDefaultLedger
        ? '기본 가계부 꾸미기'
        : '가계부 편집'
      : '새 가계부 만들기';
  }
  if (saveBtn) {
    saveBtn.textContent = isEdit ? '저장하기' : '만들기';
  }
  if (defaultNoteEl) {
    if (isDefaultLedger) {
      defaultNoteEl.textContent = '기본 가계부는 이름·유형이 고정되며, 설명·색상·아이콘만 변경할 수 있습니다.';
      defaultNoteEl.classList.remove('hidden');
    } else {
      defaultNoteEl.classList.add('hidden');
    }
  }
  if (openAfterRow) {
    openAfterRow.classList.toggle('hidden', isEdit || state.ledgerEditFromLanding);
  }

  const nameRaw = document.getElementById('ledgerEditName')?.value?.trim() || '';
  const descRaw = document.getElementById('ledgerEditDesc')?.value?.trim() || '';
  const previewName = nameRaw || '새 가계부';
  const typeMeta = LEDGER_TYPE_META[state.ledgerEditType] || LEDGER_TYPE_META.purpose;
  const previewDesc = descRaw || `${typeMeta.label} 가계부`;
  const color = state.ledgerEditColor || '#7c3aed';
  const isDark = isDarkModeActive();
  const pal = computeLedgerPalette(color, isDark);
  const iconSvg = getLedgerIconSvg(state.ledgerEditIconKey);

  // Live Preview Card & Header Pill Mini Preview
  const prevAvatar = document.getElementById('ledgerEditPreviewAvatar');
  if (prevAvatar) {
    prevAvatar.style.background = pal.soft;
    prevAvatar.style.color = pal.text;
    prevAvatar.style.borderColor = pal.border;
    prevAvatar.innerHTML = iconSvg;
  }
  const prevName = document.getElementById('ledgerEditPreviewName');
  if (prevName) prevName.textContent = previewName;

  const prevTypeTag = document.getElementById('ledgerEditPreviewTypeTag');
  if (prevTypeTag) {
    prevTypeTag.textContent = typeMeta.label;
    prevTypeTag.style.background = pal.soft;
    prevTypeTag.style.color = pal.text;
    prevTypeTag.style.borderColor = pal.border;
  }
  const prevDesc = document.getElementById('ledgerEditPreviewDesc');
  if (prevDesc) prevDesc.textContent = previewDesc;

  const prevPill = document.getElementById('ledgerEditPreviewPill');
  if (prevPill) {
    prevPill.style.background = pal.soft;
    prevPill.style.borderColor = pal.border;
    prevPill.style.color = pal.text;
    prevPill.innerHTML = `
      <span class="ledger-preview-pill-icon">${iconSvg}</span>
      <span class="ledger-preview-pill-name">${escapeHtml(previewName)}</span>
      <svg class="svg-icon xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
        <path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
  }

  // Type Chips
  const typeGrid = document.getElementById('ledgerEditTypeGrid');
  if (typeGrid) {
    if (isDefaultLedger) {
      typeGrid.innerHTML = `
        <button type="button" class="ledger-type-chip active disabled" disabled>
          <span class="ledger-type-chip-icon">${getLedgerIconSvg(typeMeta.iconKey)}</span>
          <span>${escapeHtml(typeMeta.label)} (고정)</span>
        </button>
      `;
    } else {
      typeGrid.innerHTML = CUSTOM_LEDGER_TYPES.map((tKey) => {
        const meta = LEDGER_TYPE_META[tKey];
        const isActive = state.ledgerEditType === tKey;
        return `
          <button
            type="button"
            class="ledger-type-chip ${isActive ? 'active' : ''}"
            style="${isActive ? `border-color:${pal.accent}; background:${pal.soft}; color:${pal.text};` : ''}"
            onclick="selectLedgerEditType('${escapeJsArg(tKey)}')"
          >
            <span class="ledger-type-chip-icon">${getLedgerIconSvg(meta.iconKey)}</span>
            <span>${escapeHtml(meta.label)}</span>
          </button>
        `;
      }).join('');
    }
  }

  // Color Swatches
  const colorGrid = document.getElementById('ledgerEditColorGrid');
  if (colorGrid) {
    colorGrid.innerHTML = FINLOG_COLOR_SWATCHES.map((swatch) => {
      const isActive = swatch.toLowerCase() === color.toLowerCase();
      return `
        <button
          type="button"
          class="color-swatch-btn ${isActive ? 'active' : ''}"
          style="background:${swatch};"
          onclick="selectLedgerEditColor('${escapeJsArg(swatch)}')"
          title="${escapeHtml(swatch)}"
        >
          ${isActive ? ACTION_SVGS.check : ''}
        </button>
      `;
    }).join('');
  }

  // Icon Library Grid
  const iconGrid = document.getElementById('ledgerEditIconGrid');
  if (iconGrid) {
    iconGrid.innerHTML = FINLOG_ICON_LIBRARY.map((item) => {
      const isActive = item.key === state.ledgerEditIconKey;
      return `
        <button
          type="button"
          class="icon-picker-cell ${isActive ? 'active' : ''}"
          title="${escapeHtml(item.label)}"
          style="${isActive ? `border-color:${pal.accent}; background:${pal.soft}; color:${pal.text};` : ''}"
          onclick="selectLedgerEditIcon('${escapeJsArg(item.key)}')"
        >
          ${item.svg}
        </button>
      `;
    }).join('');
  }
}

async function handleLedgerEditSubmit(e) {
  e.preventDefault();
  const isEdit = state.ledgerEditMode === 'edit';
  const nameInput = document.getElementById('ledgerEditName');
  const descInput = document.getElementById('ledgerEditDesc');
  const openAfterCheck = document.getElementById('ledgerOpenAfterCreateCheck');

  const name = (nameInput?.value || '').trim();
  const description = (descInput?.value || '').trim();

  if (!name || name.length > 20) {
    showToast('가계부 이름을 1~20자로 입력해주세요.');
    if (nameInput && !nameInput.disabled) nameInput.focus();
    return;
  }
  if (description.length > 40) {
    showToast('설명은 40자 이내로 입력해주세요.');
    if (descInput) descInput.focus();
    return;
  }

  const payload = {
    name,
    description,
    type: state.ledgerEditType,
    iconKey: state.ledgerEditIconKey,
    color: state.ledgerEditColor
  };

  const submitBtn = document.getElementById('saveLedgerEditModalBtn');
  await withButtonLoading(submitBtn, async () => {
    try {
      if (isEdit) {
        const res = await apiCall(`/api/ledgers/${encodeURIComponent(state.ledgerEditId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        closeLedgerEditModal();
        applyServerState(res.state);
        showToast(`'${res.ledger?.name || name}' 가계부가 수정되었습니다.`);
      } else {
        const shouldOpenNow = state.ledgerEditFromLanding || Boolean(openAfterCheck?.checked);
        const res = await apiCall('/api/ledgers', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        closeLedgerEditModal();
        applyServerState(res.state);
        if (shouldOpenNow && res.ledger?.id) {
          closeLedgerManageModal();
          await window.selectFinlogUser(res.ledger.id);
        } else {
          showToast(`'${res.ledger?.name || name}' 가계부가 추가되었습니다.`);
        }
      }
    } catch (err) {
      showToast(err.message);
    }
  });
}

window.deleteCustomLedger = async function (ledgerId) {
  const ledger = getLedgersList().find((l) => l.id === ledgerId);
  if (!ledger || ledger.isDefault) return;

  const info = (state.profileCounts && state.profileCounts[ledgerId]) || { expenses: 0, assets: 0 };
  const expCount = Number(info.expenses || 0);
  const assetCount = Number(info.assets || 0);

  const confirmed = await showConfirmModal({
    title: `'${ledger.name}' 가계부 삭제`,
    message: `'${ledger.name}' 가계부의 지출 ${expCount}건 · 계좌 ${assetCount}건 데이터가 모두 영구 삭제되며 복구할 수 없습니다.\n\n정말 삭제하시겠습니까?`,
    confirmText: '삭제',
    danger: true
  });
  if (!confirmed) return;

  try {
    const wasCurrent = ledgerId === state.currentUser;
    const res = await apiCall(`/api/ledgers/${encodeURIComponent(ledgerId)}`, {
      method: 'DELETE'
    });
    applyServerState(res.state);
    if (state.inboxData && typeof loadInboxState === 'function') {
      await loadInboxState().catch(() => {});
    }
    if (wasCurrent) {
      const fallbackLabel = getLedgerLabel(res.fallbackUser || state.currentUser || 'heehwan');
      showToast(`'${ledger.name}' 삭제 완료 · '${fallbackLabel}' 가계부로 전환되었습니다.`);
    } else {
      showToast(`'${ledger.name}' 가계부가 삭제되었습니다.`);
    }
  } catch (err) {
    showToast(err.message);
  }
};

function getActiveExpenseModalLedgerId(fallbackId = '') {
  const formEl = document.getElementById('expenseForm');
  const isAllMode = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const useTargetSel =
    Boolean(formEl?.dataset?.inboxItemId) ||
    state.expModalContext === 'home' ||
    (!document.getElementById('expenseId')?.value && isAllMode);
  const defaultRealLedger = fallbackId || getLedgersList()[0]?.id || 'heehwan';
  const rawId = useTargetSel
    ? document.getElementById('expTargetLedger')?.value ||
      formEl?.dataset?.ownerKey ||
      (isAllMode ? defaultRealLedger : state.currentUser)
    : (document.getElementById('expenseId')?.value && formEl?.dataset?.ownerKey) ||
      (isAllMode ? defaultRealLedger : state.currentUser);
  return typeof isAllLedgersMode === 'function' && isAllLedgersMode(rawId)
    ? defaultRealLedger
    : rawId || defaultRealLedger;
}

function syncExpenseModalLedgerBadge() {
  const badgeEl = document.getElementById('expenseModalLedgerBadge');
  if (!badgeEl) return;
  const ownerKey = getActiveExpenseModalLedgerId();
  const ledger = getLedgerById(ownerKey);
  const pal = computeLedgerPalette(ledger?.color, isDarkModeActive());
  badgeEl.style.background = pal.soft;
  badgeEl.style.borderColor = pal.border;
  badgeEl.style.color = pal.text;
  badgeEl.innerHTML = `
    <span class="expense-ledger-badge-icon">${getLedgerIconSvg(ledger?.iconKey)}</span>
    <span>${escapeHtml(ledger?.name || '희환')}</span>
  `;
}
