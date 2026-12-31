function renderNewGroupPreviewButton() {
  const el = document.getElementById('newGroupPreviewAvatar');
  if (!el) return;
  const iconSvg = FINLOG_ICON_MAP[state.newGroupIconKey] || FINLOG_ICON_MAP.tag;
  const color = state.newGroupColor || '#7c3aed';
  el.style.background = hexToSoftBg(color);
  el.style.color = color;
  el.innerHTML = iconSvg;
}


// Populate 분류 & 상세분류 selects in form and filter
function populateCategorySelects(preserveSelection = true) {
  const expCat1 = document.getElementById('expCategory1');
  const filterCat1 = document.getElementById('filterCategory1');

  const prevExpCat1 = preserveSelection ? expCat1.value : '';
  const prevExpCat2 = preserveSelection ? (document.getElementById('expCategory2')?.value || '') : '';
  const prevFilterCat1 = preserveSelection ? filterCat1.value : 'ALL';

  const cat1Keys = Object.keys(state.categories);

  expCat1.innerHTML = cat1Keys
    .map((c1) => `<option value="${escapeHtml(c1)}">${escapeHtml(c1)}</option>`)
    .join('');

  const expModal = document.getElementById('expenseModal');
  const isExpModalOpenAsExpense =
    expModal && !expModal.classList.contains('hidden') && state.expTxType === 'expense';
  if (isExpModalOpenAsExpense) {
    Array.from(expCat1.options).forEach((opt) => {
      if (opt.value === '저축') {
        opt.hidden = true;
        opt.disabled = true;
      }
    });
  }

  if (prevExpCat1 && cat1Keys.includes(prevExpCat1)) {
    if (isExpModalOpenAsExpense && prevExpCat1 === '저축') {
      const firstNonSaving = cat1Keys.find((k) => k !== '저축');
      if (firstNonSaving) expCat1.value = firstNonSaving;
    } else {
      expCat1.value = prevExpCat1;
    }
  } else if (isExpModalOpenAsExpense && expCat1.value === '저축') {
    const firstNonSaving = cat1Keys.find((k) => k !== '저축');
    if (firstNonSaving) expCat1.value = firstNonSaving;
  }

  filterCat1.innerHTML =
    `<option value="ALL">전체 분류</option>` +
    cat1Keys.map((c1) => `<option value="${escapeHtml(c1)}">${escapeHtml(c1)}</option>`).join('');

  if (prevFilterCat1 && (prevFilterCat1 === 'ALL' || cat1Keys.includes(prevFilterCat1))) {
    filterCat1.value = prevFilterCat1;
  }

  updateExpCategory2Options(prevExpCat2);
  updateFilterCategory2Options();
  toggleSavingLinkBanner();
  syncAllCustomSelects();
}

function updateExpCategory2Options(selectedCat2 = '') {
  const c1 = document.getElementById('expCategory1').value;
  const expCat2 = document.getElementById('expCategory2');
  const subList =
    state.categories[c1] && state.categories[c1].length > 0 ? state.categories[c1] : ['기타'];

  expCat2.innerHTML = subList
    .map((c2) => `<option value="${escapeHtml(c2)}">${escapeHtml(c2)}</option>`)
    .join('');

  if (selectedCat2 && subList.includes(selectedCat2)) {
    expCat2.value = selectedCat2;
  }

  if (c1 === '저축') {
    const activeLedgerId =
      typeof getActiveExpenseModalLedgerId === 'function'
        ? getActiveExpenseModalLedgerId()
        : getLedgersList()[0]?.id || 'heehwan';
    autoMatchAccountBySubcategory(expCat2.value, activeLedgerId);
  }
  syncAllCustomSelects();
}

function autoMatchAccountBySubcategory(subcat, ledgerId = '') {
  const sel = document.getElementById('expLinkedAsset');
  if (!sel) return;
  const isAllPassed = typeof isAllLedgersMode === 'function' && isAllLedgersMode(ledgerId);
  const resolvedLedgerId =
    ledgerId && !isAllPassed
      ? ledgerId
      : typeof getActiveExpenseModalLedgerId === 'function'
      ? getActiveExpenseModalLedgerId()
      : getLedgersList()[0]?.id || 'heehwan';
  const ledgerAssets =
    typeof getAssetsForLedger === 'function' ? getAssetsForLedger(resolvedLedgerId) : state.assets || [];
  if (ledgerAssets.length === 0) return;
  const matching = ledgerAssets.find((a) => a.type === subcat || a.name.includes(subcat));
  if (matching) {
    sel.value = matching.id;
  } else if (!sel.value && ledgerAssets[0]) {
    sel.value = ledgerAssets[0].id;
  }
  syncAllCustomSelects();
}

function updateFilterCategory2Options() {
  const c1 = document.getElementById('filterCategory1').value;
  const filterCat2 = document.getElementById('filterCategory2');
  const prevVal = filterCat2.value;

  const subSet = new Set();
  if (c1 === 'ALL') {
    Object.values(state.categories).forEach((arr) => arr.forEach((item) => subSet.add(item)));
  } else {
    (state.categories[c1] || []).forEach((item) => subSet.add(item));
  }

  const subArr = Array.from(subSet);
  filterCat2.innerHTML =
    `<option value="ALL">전체 상세분류</option>` +
    subArr.map((c2) => `<option value="${escapeHtml(c2)}">${escapeHtml(c2)}</option>`).join('');

  if (subArr.includes(prevVal)) {
    filterCat2.value = prevVal;
  } else {
    filterCat2.value = 'ALL';
  }
  syncAllCustomSelects();
}

function closeBudgetModal() {
  const modal = document.getElementById('budgetModal');
  if (modal) modal.classList.add('hidden');
}

function getBudgetTargetLedgerId() {
  const isAll = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  if (!isAll) return state.currentUser || 'heehwan';
  const sel = document.getElementById('budgetTargetLedgerSelect');
  const ledgers = getLedgersList();
  if (sel && sel.value && ledgers.some((l) => l.id === sel.value)) {
    return sel.value;
  }
  return ledgers[0]?.id || 'heehwan';
}

function getLedgerMonthExpenses(ledgerId, ym) {
  const prof = state.allProfiles?.[ledgerId];
  const list = Array.isArray(prof?.expenses) ? prof.expenses : [];
  return list.filter((e) => String(e.datetime || '').slice(0, 7) === ym);
}

function renderBudgetModalInputs(focusCat1 = '', targetLedgerOverride = '') {
  const listEl = document.getElementById('budgetCategoryInputsList');
  if (!listEl) return;

  const isAll = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const targetRow = document.getElementById('budgetTargetLedgerRow');
  const targetSel = document.getElementById('budgetTargetLedgerSelect');
  const ledgers = getLedgersList();

  let targetLedgerId = state.currentUser || 'heehwan';
  if (isAll) {
    if (targetRow) targetRow.classList.remove('hidden');
    if (targetSel) {
      targetSel.innerHTML = ledgers
        .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
        .join('');
      const chosen =
        targetLedgerOverride && ledgers.some((l) => l.id === targetLedgerOverride)
          ? targetLedgerOverride
          : targetSel.value && ledgers.some((l) => l.id === targetSel.value)
          ? targetSel.value
          : ledgers[0]?.id || 'heehwan';
      targetSel.value = chosen;
      targetLedgerId = chosen;
      if (typeof renderCustomSelectVisual === 'function') {
        renderCustomSelectVisual('budgetTargetLedgerSelect');
      }
    } else {
      targetLedgerId = ledgers[0]?.id || 'heehwan';
    }
  } else if (targetRow) {
    targetRow.classList.add('hidden');
  }

  const currExps = isAll
    ? getLedgerMonthExpenses(targetLedgerId, state.selectedMonth)
    : getMonthExpenses(state.selectedMonth);
  const prevExps = isAll
    ? getLedgerMonthExpenses(targetLedgerId, getPrevMonth(state.selectedMonth))
    : getMonthExpenses(getPrevMonth(state.selectedMonth));

  const currMap = {};
  currExps.forEach((e) => {
    currMap[e.category1] = (currMap[e.category1] || 0) + Number(e.amount || 0);
  });

  const prevMap = {};
  prevExps.forEach((e) => {
    prevMap[e.category1] = (prevMap[e.category1] || 0) + Number(e.amount || 0);
  });

  const catKeys = Object.keys(state.categories || {});
  const budgets = isAll
    ? state.allProfiles?.[targetLedgerId]?.budgets || {}
    : state.budgets || {};

  listEl.innerHTML = catKeys
    .map((cat1, idx) => {
      const val = Number(budgets[cat1] || 0);
      const currAmt = Math.round(currMap[cat1] || 0);
      const prevAmt = Math.round(prevMap[cat1] || 0);
      const inputId = `budgetInput-${idx}`;

      return `
        <div class="budget-input-row" data-cat1="${escapeHtml(cat1)}">
          <div class="budget-input-cat">
            ${renderCatAvatarHtml(cat1, 'sm')}
            <div class="budget-input-cat-meta">
              <strong>${escapeHtml(cat1)}</strong>
              <small>당월 ${formatKRW(currAmt)} · 전월 ${formatKRW(prevAmt)}</small>
            </div>
          </div>
          <div class="budget-input-controls">
            <div class="budget-input-field-wrap">
              <input
                type="text"
                inputmode="numeric"
                id="${inputId}"
                class="budget-cat-input"
                data-cat1="${escapeHtml(cat1)}"
                placeholder="미설정 (0)"
                value="${val > 0 ? formatCommaNumber(val) : ''}"
              />
              <span class="budget-unit">원</span>
            </div>
            <div class="budget-quick-Step-btns">
              <button type="button" class="chip-btn" onclick="adjustBudgetInput('${inputId}', 50000)">+5만</button>
              <button type="button" class="chip-btn" onclick="adjustBudgetInput('${inputId}', 100000)">+10만</button>
              <button type="button" class="chip-btn reset" onclick="adjustBudgetInput('${inputId}', 0, true)">해제</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('.budget-cat-input').forEach((inp) => {
    bindCommaAmountInput(inp);
    inp.addEventListener('input', updateBudgetModalTotalSum);
  });

  updateBudgetModalTotalSum();

  if (focusCat1) {
    setTimeout(() => {
      const targetInp = Array.from(listEl.querySelectorAll('.budget-cat-input')).find(
        (el) => el.dataset.cat1 === focusCat1
      );
      if (targetInp) {
        targetInp.focus();
        targetInp.select();
      }
    }, 40);
  }
}

function updateBudgetModalTotalSum() {
  const sumEl = document.getElementById('budgetModalTotalSum');
  if (!sumEl) return;
  let total = 0;
  document.querySelectorAll('#budgetCategoryInputsList .budget-cat-input').forEach((inp) => {
    total += parseCommaNumber(inp.value);
  });
  sumEl.textContent = formatKRW(total);
}

window.adjustBudgetInput = function (inputId, delta, isClear = false) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  if (isClear) {
    inp.value = '';
  } else {
    const cur = parseCommaNumber(inp.value);
    inp.value = formatCommaNumber(cur + delta);
  }
  updateBudgetModalTotalSum();
};

function fillPrevMonthBudgets() {
  const isAll = typeof isAllLedgersMode === 'function' && isAllLedgersMode();
  const prevExps = isAll
    ? getLedgerMonthExpenses(getBudgetTargetLedgerId(), getPrevMonth(state.selectedMonth))
    : getMonthExpenses(getPrevMonth(state.selectedMonth));
  const prevMap = {};
  prevExps.forEach((e) => {
    prevMap[e.category1] = (prevMap[e.category1] || 0) + Number(e.amount || 0);
  });
  document.querySelectorAll('#budgetCategoryInputsList .budget-cat-input').forEach((inp) => {
    const c1 = inp.dataset.cat1;
    const amt = Math.round(prevMap[c1] || 0);
    inp.value = amt > 0 ? formatCommaNumber(amt) : '';
  });
  updateBudgetModalTotalSum();
  showToast('전월 분류별 지출액으로 채웠습니다.');
}

function clearAllBudgets() {
  document.querySelectorAll('#budgetCategoryInputsList .budget-cat-input').forEach((inp) => {
    inp.value = '';
  });
  updateBudgetModalTotalSum();
}


// 5. Category Manager Modal (분류 & 상세분류 편집 + 아이콘/색상 커스텀)
function renderCategoryManager() {
  const grid = document.getElementById('categoryManagerGrid');
  if (!grid) return;

  renderNewGroupPreviewButton();

  const entries = Object.entries(state.categories);
  if (entries.length === 0) {
    grid.innerHTML = `<div style="padding:24px; color:#94a3b8;">분류 없음</div>`;
    return;
  }

  grid.innerHTML = entries
    .map(([cat1, subList], idx) => {
      const isSaving = cat1 === '저축';
      const safeId = `sub-input-${idx}`;
      return `
        <div class="cat-group-card ${isSaving ? 'saving-group' : ''}">
          <div class="cat-group-header">
            <div class="cat-group-title" style="cursor:pointer;" title="클릭하여 아이콘·색상·이름 수정" onclick="renameCategoryGroup('${escapeJsArg(cat1)}')">
              ${renderCatAvatarHtml(cat1, 'sm')}
              <span>${escapeHtml(cat1)}</span>
            </div>
            <div class="row-actions">
              <button type="button" class="action-icon-btn" title="아이콘·색상·이름 수정" onclick="renameCategoryGroup('${escapeJsArg(cat1)}')">${ACTION_SVGS.edit}</button>
              <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteCategoryGroup('${escapeJsArg(cat1)}')">${ACTION_SVGS.del}</button>
            </div>
          </div>

          <div class="subcat-list">
            ${
              subList.length === 0
                ? `<div style="font-size:12px; color:#94a3b8; padding:4px 0;">상세분류 없음</div>`
                : subList
                    .map((sub, subIdx) => {
                      const isEditing =
                        state.editingSubCat &&
                        state.editingSubCat.category1 === cat1 &&
                        state.editingSubCat.oldSubName === sub;
                      const editInputId = `sub-edit-input-${idx}-${subIdx}`;
                      if (isEditing) {
                        return `
                          <div class="subcat-item editing">
                            <input
                              type="text"
                              id="${editInputId}"
                              class="subcat-edit-input"
                              value="${escapeHtml(state.editingSubCat.draftValue ?? sub)}"
                              oninput="updateSubCategoryDraft(this.value)"
                              onkeydown="if(event.key==='Enter'){event.preventDefault(); saveSubCategoryEdit('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}', '${editInputId}');} else if(event.key==='Escape'){event.preventDefault(); event.stopPropagation(); cancelSubCategoryEdit();}"
                            />
                            <div class="row-actions">
                              <button type="button" class="action-icon-btn" style="color:var(--user-accent);" title="저장 (Enter)" onclick="saveSubCategoryEdit('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}', '${editInputId}')">${ACTION_SVGS.check}</button>
                              <button type="button" class="action-icon-btn del" title="취소 (ESC)" onclick="cancelSubCategoryEdit()">${ACTION_SVGS.close}</button>
                            </div>
                          </div>
                        `;
                      }
                      return `
                        <div class="subcat-item">
                          <span ondblclick="renameSubCategory('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}')" title="더블클릭 또는 수정 아이콘으로 이름 변경">${escapeHtml(sub)}</span>
                          <div class="row-actions">
                            <button type="button" class="action-icon-btn" title="수정" onclick="renameSubCategory('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}')">${ACTION_SVGS.edit}</button>
                            <button type="button" class="action-icon-btn del" title="삭제" onclick="deleteSubCategory('${escapeJsArg(cat1)}', '${escapeJsArg(sub)}')">${ACTION_SVGS.del}</button>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>

          <div class="subcat-add-row">
            <input type="text" id="${safeId}" placeholder="상세분류 추가..." onkeydown="if(event.key==='Enter'){event.preventDefault(); addSubCategory('${escapeJsArg(cat1)}', '${safeId}');}" />
            <button type="button" class="btn btn-outline btn-sm inline-svg-link" onclick="addSubCategory('${escapeJsArg(cat1)}', '${safeId}')" title="상세분류 추가" aria-label="상세분류 추가">${ACTION_SVGS.plus}</button>
          </div>
        </div>
      `;
    })
    .join('');
}

// Open Category Edit Modal (mode: 'edit' for existing category, 'new-style' for new category banner)
window.renameCategoryGroup = function (cat1) {
  const theme = getCategoryTheme(cat1);
  document.getElementById('catEditMode').value = 'edit';
  document.getElementById('catEditOldName').value = cat1;
  document.getElementById('catEditModalTitle').textContent = '분류 수정 (아이콘 · 색상 · 이름)';
  document.getElementById('catEditNameGroup').classList.remove('hidden');
  document.getElementById('catEditNameInput').required = true;
  document.getElementById('catEditNameInput').value = cat1;

  state.editingIconKey = theme.iconKey;
  state.editingColor = theme.color;
  document.getElementById('catEditCustomColorInput').value = theme.color;

  renderCategoryEditPickerUI();
  document.getElementById('categoryEditModal').classList.remove('hidden');
};

function openNewCategoryStyleModal() {
  const draftName = document.getElementById('newGroupNameInput').value.trim() || '새 분류';
  document.getElementById('catEditMode').value = 'new-style';
  document.getElementById('catEditOldName').value = '';
  document.getElementById('catEditModalTitle').textContent = '새 분류 아이콘 · 색상 선택';
  document.getElementById('catEditNameGroup').classList.add('hidden');
  document.getElementById('catEditNameInput').required = false;
  document.getElementById('catEditNameInput').value = draftName;

  state.editingIconKey = state.newGroupIconKey || 'pet';
  state.editingColor = state.newGroupColor || '#7c3aed';
  document.getElementById('catEditCustomColorInput').value = state.editingColor;

  renderCategoryEditPickerUI();
  document.getElementById('categoryEditModal').classList.remove('hidden');
}

function closeCategoryEditModal() {
  document.getElementById('categoryEditModal').classList.add('hidden');
}

function renderCategoryEditPickerUI() {
  const nameVal = document.getElementById('catEditNameInput').value.trim() || '분류 이름';
  const color = state.editingColor || '#4f46e5';
  const softBg = hexToSoftBg(color);
  const iconSvg = FINLOG_ICON_MAP[state.editingIconKey] || FINLOG_ICON_MAP.tag;

  // Update Live Preview
  const liveAvatar = document.getElementById('catEditLiveAvatar');
  liveAvatar.style.background = softBg;
  liveAvatar.style.color = color;
  liveAvatar.innerHTML = iconSvg;

  document.getElementById('catEditLiveName').textContent = nameVal;

  const liveChip = document.getElementById('catEditLiveChip');
  liveChip.style.background = softBg;
  liveChip.style.color = color;
  liveChip.innerHTML = `<span style="width:15px;height:15px;display:inline-flex;">${iconSvg}</span><span>${escapeHtml(nameVal)}</span>`;

  // Render Color Swatches
  const colorGrid = document.getElementById('catEditColorGrid');
  colorGrid.innerHTML = FINLOG_COLOR_SWATCHES.map((swatch) => {
    const isActive = swatch.toLowerCase() === color.toLowerCase();
    return `
      <button
        type="button"
        class="color-swatch-btn ${isActive ? 'active' : ''}"
        style="background:${swatch};"
        onclick="selectCatEditColor('${swatch}')"
        title="${swatch}"
      >
        ${isActive ? ACTION_SVGS.check : ''}
      </button>
    `;
  }).join('');

  // Render Household Ledger Icons (icon-only, no text labels)
  const iconGrid = document.getElementById('catEditIconGrid');
  iconGrid.innerHTML = FINLOG_ICON_LIBRARY.map((item) => {
    const isActive = item.key === state.editingIconKey;
    return `
      <button
        type="button"
        class="icon-picker-cell ${isActive ? 'active' : ''}"
        style="${isActive ? `border-color:${color}; background:${softBg}; color:${color};` : ''}"
        onclick="selectCatEditIcon('${item.key}')"
      >
        ${item.svg}
      </button>
    `;
  }).join('');
}

window.selectCatEditColor = function (hexColor) {
  state.editingColor = hexColor;
  document.getElementById('catEditCustomColorInput').value = hexColor;
  renderCategoryEditPickerUI();
};

window.selectCatEditIcon = function (iconKey) {
  state.editingIconKey = iconKey;
  renderCategoryEditPickerUI();
};

function countExpensesUsingCategory(category1, category2 = null) {
  let count = 0;
  const profiles = state.allProfiles || {};
  const keys = Object.keys(profiles);
  if (keys.length > 0) {
    keys.forEach((uKey) => {
      const exps = profiles[uKey]?.expenses || [];
      exps.forEach((e) => {
        if (uKey === 'shared' && e.sharedOriginId) return;
        if (e.category1 === category1 && (category2 === null || e.category2 === category2)) {
          count += 1;
        }
      });
    });
    return count;
  }
  return (state.expenses || []).filter(
    (e) => e.category1 === category1 && (category2 === null || e.category2 === category2)
  ).length;
}

window.deleteCategoryGroup = async function (category1) {
  const affectedCount = countExpensesUsingCategory(category1);
  const confirmMsg =
    affectedCount > 0
      ? `'${category1}' 분류를 삭제하시겠습니까?\n\n이 분류로 기록된 기존 내역 ${affectedCount}건은 유실되지 않도록 '기타' 분류로 안전하게 자동 이동됩니다.`
      : `'${category1}' 분류를 삭제하시겠습니까?`;
  const confirmed = await showConfirmModal({
    title: '분류 삭제',
    message: confirmMsg,
    confirmText: '삭제'
  });
  if (!confirmed) {
    return;
  }
  try {
    const res = await apiCall('/api/categories/group', {
      method: 'DELETE',
      body: JSON.stringify({ category1 })
    });
    if (state.editingSubCat && state.editingSubCat.category1 === category1) {
      state.editingSubCat = null;
    }
    applyServerState(res.state);
    renderCategoryManager();
    if (res.migratedCount > 0) {
      showToast(`'${category1}' 삭제 완료 (기존 내역 ${res.migratedCount}건, '${res.fallbackCategory || '기타'}'로 이동)`);
    } else {
      showToast(`'${category1}' 분류가 삭제되었습니다.`);
    }
  } catch (err) {
    showToast(err.message);
  }
};

window.addSubCategory = async function (category1, inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const category2 = input.value.trim();
  if (!category2) {
    showToast('상세분류 이름을 입력해주세요.');
    return;
  }
  try {
    const res = await apiCall('/api/categories', {
      method: 'POST',
      body: JSON.stringify({ category1, category2 })
    });
    input.value = '';
    applyServerState(res.state);
    renderCategoryManager();
    showToast(`[${category1} · ${category2}] 추가 완료`);
  } catch (err) {
    showToast(err.message);
  }
};

window.renameSubCategory = function (category1, oldSubName) {
  state.editingSubCat = {
    category1,
    oldSubName,
    draftValue: oldSubName
  };
  renderCategoryManager();
  setTimeout(() => {
    const input = document.querySelector('.subcat-edit-input');
    if (input) {
      input.focus();
      input.select();
    }
  }, 20);
};

window.updateSubCategoryDraft = function (val) {
  if (state.editingSubCat) {
    state.editingSubCat.draftValue = val;
  }
};

window.cancelSubCategoryEdit = function () {
  if (!state.editingSubCat) return;
  state.editingSubCat = null;
  renderCategoryManager();
};

window.saveSubCategoryEdit = async function (category1, oldSubName, inputId) {
  const input = document.getElementById(inputId);
  const newSubName = (input ? input.value : state.editingSubCat?.draftValue || '').trim();
  if (!newSubName || newSubName === oldSubName) {
    state.editingSubCat = null;
    renderCategoryManager();
    return;
  }
  try {
    const res = await apiCall('/api/categories/sub', {
      method: 'PUT',
      body: JSON.stringify({ category1, oldSubName, newSubName })
    });
    state.editingSubCat = null;
    applyServerState(res.state);
    renderCategoryManager();
    showToast(`'${newSubName}'(으)로 변경되었습니다.`);
  } catch (err) {
    showToast(err.message);
  }
};

window.deleteSubCategory = async function (category1, category2) {
  const affectedCount = countExpensesUsingCategory(category1, category2);
  const confirmMsg =
    affectedCount > 0
      ? `[${category1}] '${category2}' 상세분류를 삭제하시겠습니까?\n\n해당 상세분류를 사용 중인 내역 ${affectedCount}건은 동일 분류 내 기본 상세분류로 안전하게 이동됩니다.`
      : `'${category2}' 상세분류를 삭제하시겠습니까?`;
  const confirmed = await showConfirmModal({
    title: '상세분류 삭제',
    message: confirmMsg,
    confirmText: '삭제'
  });
  if (!confirmed) return;
  try {
    const res = await apiCall('/api/categories/sub', {
      method: 'DELETE',
      body: JSON.stringify({ category1, category2 })
    });
    if (
      state.editingSubCat &&
      state.editingSubCat.category1 === category1 &&
      state.editingSubCat.oldSubName === category2
    ) {
      state.editingSubCat = null;
    }
    applyServerState(res.state);
    renderCategoryManager();
    if (res.migratedCount > 0) {
      showToast(`'${category2}' 삭제 완료 (기존 내역 ${res.migratedCount}건, '${res.fallbackSub || '기타'}'로 이동)`);
    } else {
      showToast(`'${category2}' 삭제 완료`);
    }
  } catch (err) {
    showToast(err.message);
  }
};

