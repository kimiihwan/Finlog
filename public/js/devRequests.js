function syncDevReqTabChips() {
  document.querySelectorAll('#devFilterAuthorTrack .dev-seg-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filterAuthor === state.devReqFilterAuthor);
  });

  document.querySelectorAll('#devFilterTagTrack .dev-seg-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filterTag === state.devReqFilterTag);
  });

  document.querySelectorAll('.dev-filter-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === state.devReqFilter);
  });

  const isFiltered =
    state.devReqFilterAuthor !== 'ALL' ||
    state.devReqFilterTag !== 'ALL' ||
    state.devReqFilter !== 'all';
  const resetBtn = document.getElementById('devResetFiltersBtn');
  if (resetBtn) {
    resetBtn.classList.toggle('hidden', !isFiltered);
  }
}


// === Shared Feature Request / Dev Board ===
function toggleDevReqDrawer(forceOpen) {
  const drawer = document.getElementById('devReqDrawer');
  const trigger = document.getElementById('devReqSideTrigger');
  const backdrop = document.getElementById('devReqBackdrop');
  if (!drawer) return;

  const shouldOpen = forceOpen !== undefined ? forceOpen : drawer.classList.contains('hidden');
  drawer.classList.toggle('hidden', !shouldOpen);
  if (trigger) trigger.classList.toggle('active', shouldOpen);
  if (backdrop) backdrop.classList.toggle('hidden', !shouldOpen);

  if (shouldOpen) {
    renderDevRequests();
    setTimeout(() => {
      const input = document.getElementById('devReqContentInput');
      if (input) input.focus();
    }, 60);
  }
}

function renderDevRequests() {
  const listEl = document.getElementById('devReqList');
  const badgeEl = document.getElementById('devReqSideBadge');
  if (!listEl) return;

  syncDevReqTabChips();

  const allReqs = Array.isArray(state.devRequests) ? state.devRequests : [];
  const totalOpenCount = allReqs.filter((r) => r.status !== 'done').length;

  if (badgeEl) {
    if (totalOpenCount > 0) {
      badgeEl.textContent = totalOpenCount;
      badgeEl.classList.remove('hidden');
    } else {
      badgeEl.classList.add('hidden');
    }
  }

  // Filter by selected Author tab and/or Tag tab first
  const tabFiltered = allReqs.filter((r) => {
    const normAuthor = normalizeAuthorLabel(r.author);
    const authorMatch =
      state.devReqFilterAuthor === 'ALL' || normAuthor === normalizeAuthorLabel(state.devReqFilterAuthor);
    const tagMatch =
      state.devReqFilterTag === 'ALL' || (r.tag || '기능추가') === state.devReqFilterTag;
    return authorMatch && tagMatch;
  });

  const openCount = tabFiltered.filter((r) => r.status !== 'done').length;
  const doneCount = tabFiltered.filter((r) => r.status === 'done').length;

  const countAllEl = document.getElementById('devCountAll');
  const countOpenEl = document.getElementById('devCountOpen');
  const countDoneEl = document.getElementById('devCountDone');
  if (countAllEl) countAllEl.textContent = tabFiltered.length;
  if (countOpenEl) countOpenEl.textContent = openCount;
  if (countDoneEl) countDoneEl.textContent = doneCount;

  const filtered = tabFiltered.filter((r) => {
    if (state.devReqFilter === 'open') return r.status !== 'done';
    if (state.devReqFilter === 'done') return r.status === 'done';
    return true;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:34px 16px; color:#94a3b8; font-size:12.5px;">
        해당 조건의 요구사항이 없습니다.<br/>필요한 기능이나 수정 아이디어를 남겨보세요!
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered
    .map((item) => {
      const isDone = item.status === 'done';
      const author = normalizeAuthorLabel(item.author);
      const tag = item.tag || '기능추가';
      const shortDate = formatShortDatetime((item.createdAt || '').slice(0, 16));

      if (state.editingDevReqId === item.id) {
        const editAuthor = normalizeAuthorLabel(state.editingDevReqAuthor || author);
        const editTag = state.editingDevReqTag || tag;
        const dotClassMap = { '우담': 'woodam', '희환': 'heehwan', '공동': 'shared' };
        return `
          <div class="dev-req-edit-card">
            <div class="dev-seg-track cols-3">
              ${['우담', '희환', '공동']
                .map(
                  (a) => `
                <button
                  type="button"
                  class="dev-seg-tab ${editAuthor === a ? 'active' : ''}"
                  onclick="selectDevReqEditAuthor('${a}')"
                ><span class="seg-dot ${dotClassMap[a] || 'heehwan'}"></span>${a}</button>
              `
                )
                .join('')}
            </div>
            <div class="dev-seg-track cols-3">
              ${['기능추가', 'UI/디자인', '수정요청']
                .map(
                  (t) => `
                <button
                  type="button"
                  class="dev-seg-tab ${editTag === t ? 'active' : ''}"
                  onclick="selectDevReqEditTag('${t}')"
                >${t}</button>
              `
                )
                .join('')}
            </div>
            <textarea
              id="devReqEditTextarea-${escapeHtml(item.id)}"
              class="dev-req-edit-textarea"
              rows="3"
              oninput="updateDevReqEditDraft(this.value)"
            >${escapeHtml(state.editingDevReqContent)}</textarea>
            <div class="dev-req-edit-actions">
              <span class="dev-req-edit-label">요구사항 수정 중</span>
              <div class="dev-req-edit-btns">
                <button type="button" class="btn btn-outline btn-sm" onclick="cancelDevRequestEdit()">취소</button>
                <button type="button" class="btn btn-primary btn-sm" onclick="saveDevRequestEdit('${escapeJsArg(item.id)}')">저장</button>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="dev-req-item ${isDone ? 'done' : ''}">
          <button
            type="button"
            class="dev-req-check-btn"
            title="${isDone ? '대기중으로 변경' : '완료로 표시'}"
            onclick="toggleDevRequestStatus('${escapeJsArg(item.id)}', '${isDone ? 'open' : 'done'}')"
          >
            ${ACTION_SVGS.check}
          </button>
          <div class="dev-req-body">
            <div class="dev-req-item-top">
              <span class="dev-author-badge ${escapeHtml(author)}">${escapeHtml(author)}</span>
              <span class="dev-tag-badge">${escapeHtml(tag)}</span>
              <span class="dev-req-time">${escapeHtml(shortDate)}</span>
            </div>
            <div class="dev-req-text">${escapeHtml(item.content)}</div>
          </div>
          <div class="dev-req-actions">
            <button
              type="button"
              class="icon-action-btn"
              title="내용 수정"
              onclick="editDevRequestItem('${escapeJsArg(item.id)}')"
            >${ACTION_SVGS.edit}</button>
            <button
              type="button"
              class="icon-action-btn danger"
              title="삭제"
              onclick="deleteDevRequestItem('${escapeJsArg(item.id)}')"
            >${ACTION_SVGS.del}</button>
          </div>
        </div>
      `;
    })
    .join('');
}

window.toggleDevRequestStatus = async function (id, nextStatus) {
  try {
    const res = await apiCall(`/api/dev-requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus })
    });
    applyServerState(res.state);
  } catch (err) {
    showToast(err.message);
  }
};

window.editDevRequestItem = function (id) {
  const item = (state.devRequests || []).find((r) => r.id === id);
  if (!item) return;
  state.editingDevReqId = item.id;
  state.editingDevReqAuthor = item.author || '희환';
  state.editingDevReqTag = item.tag || '기능추가';
  state.editingDevReqContent = item.content || '';
  renderDevRequests();
  setTimeout(() => {
    const ta = document.getElementById(`devReqEditTextarea-${item.id}`);
    if (ta) {
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    }
  }, 30);
};

window.updateDevReqEditDraft = function (val) {
  state.editingDevReqContent = val;
};

window.selectDevReqEditAuthor = function (author) {
  state.editingDevReqAuthor = author;
  renderDevRequests();
};

window.selectDevReqEditTag = function (tag) {
  state.editingDevReqTag = tag;
  renderDevRequests();
};

window.cancelDevRequestEdit = function () {
  state.editingDevReqId = null;
  renderDevRequests();
};

window.saveDevRequestEdit = async function (id) {
  const ta = document.getElementById(`devReqEditTextarea-${id}`);
  const nextText = (ta ? ta.value : state.editingDevReqContent || '').trim();
  if (!nextText) {
    showToast('요구사항 내용을 입력해주세요.');
    return;
  }
  try {
    const res = await apiCall(`/api/dev-requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        author: state.editingDevReqAuthor,
        tag: state.editingDevReqTag,
        content: nextText
      })
    });
    state.editingDevReqId = null;
    applyServerState(res.state);
    showToast('요구사항이 수정되었습니다.');
  } catch (err) {
    showToast(err.message);
  }
};

window.deleteDevRequestItem = async function (id) {
  const confirmed = await showConfirmModal({
    title: '요구사항 삭제',
    message: '이 요구사항 메모를 삭제하시겠습니까?',
    confirmText: '삭제'
  });
  if (!confirmed) return;
  try {
    const res = await apiCall(`/api/dev-requests/${id}`, {
      method: 'DELETE'
    });
    applyServerState(res.state);
    showToast('삭제되었습니다.');
  } catch (err) {
    showToast(err.message);
  }
};

