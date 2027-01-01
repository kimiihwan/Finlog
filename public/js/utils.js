// Formatting helpers
function formatKRW(num) {
  const n = Math.round(Number(num) || 0);
  return n.toLocaleString('ko-KR') + '원';
}

function formatCommaNumber(val) {
  const digits = String(val ?? '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('ko-KR');
}

function parseCommaNumber(val) {
  const digits = String(val ?? '').replace(/[^\d]/g, '');
  return Number(digits || 0);
}

function bindCommaAmountInput(inputEl) {
  if (!inputEl) return;
  inputEl.addEventListener('input', () => {
    const rawPos = inputEl.selectionStart || 0;
    const digitsBeforeCursor = inputEl.value.slice(0, rawPos).replace(/[^\d]/g, '').length;
    const formatted = formatCommaNumber(inputEl.value);
    inputEl.value = formatted;

    if (document.activeElement === inputEl) {
      let seenDigits = 0;
      let newPos = formatted.length;
      for (let i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted[i])) {
          seenDigits += 1;
        }
        if (seenDigits === digitsBeforeCursor) {
          newPos = i + 1;
          break;
        }
      }
      if (digitsBeforeCursor === 0) newPos = 0;
      inputEl.setSelectionRange(newPos, newPos);
    }
  });
}

function isKoreanTextTarget(el) {
  if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return false;
  if (el.tagName === 'INPUT') {
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (type !== 'text' && type !== 'search') return false;
    if (el.getAttribute('inputmode') === 'numeric') return false;
  }
  if (el.readOnly || el.disabled) return false;
  return true;
}

function initKoreanDefaultInput() {
  document.addEventListener('focusin', (e) => {
    if (isKoreanTextTarget(e.target)) {
      e.target.setAttribute('lang', 'ko');
    }
  });
}

function formatSignedKRW(num) {
  const n = Math.round(Number(num) || 0);
  if (n > 0) return '+' + n.toLocaleString('ko-KR') + '원';
  if (n < 0) return n.toLocaleString('ko-KR') + '원';
  return '0원';
}

function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  return `${y}년 ${Number(m)}월`;
}

function getPrevMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  const py = d.getFullYear();
  const pm = String(d.getMonth() + 1).padStart(2, '0');
  return `${py}-${pm}`;
}

function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  const ny = d.getFullYear();
  const nm = String(d.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

function formatShortDatetime(dtStr) {
  if (!dtStr) return '-';
  const [datePart, timePart] = dtStr.split('T');
  const [, m, d] = (datePart || '').split('-');
  const time = timePart ? timePart.slice(0, 5) : '';
  if (m && d) {
    return `${Number(m)}.${Number(d)} ${time}`.trim();
  }
  return `${datePart} ${time}`;
}

function getDaysInMonth(ym) {
  if (!ym || !ym.includes('-')) return 30;
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate() || 30;
}

function formatKoreanFullDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const w = WEEKDAYS_KO[dt.getDay()];
  return `${y}년 ${m}월 ${d}일 (${w})`;
}

function formatKoreanMonthDay(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  const w = WEEKDAYS_KO[dt.getDay()];
  return `${m}월 ${d}일 (${w})`;
}

function getCurrentYearMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getTodayDateStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getCurrentLocalDatetime() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function getDefaultDatetimeForSelectedMonth() {
  const now = new Date();
  const currentYM = getCurrentYearMonth();
  if (!state.selectedMonth || state.selectedMonth >= currentYM) {
    return getCurrentLocalDatetime();
  }
  const [y, m] = state.selectedMonth.split('-').map(Number);
  const maxDay = getDaysInMonth(state.selectedMonth);
  const clampedDay = String(Math.min(now.getDate(), maxDay)).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${String(m).padStart(2, '0')}-${clampedDay}T${hh}:${mm}`;
}


function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeJsArg(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '&quot;');
}

// Unified Transaction Type Helpers (SSOT aligned with backend)
function resolveEntryType(exp) {
  if (!exp) return 'expense';
  if (exp.entryType === 'transfer') return 'transfer';
  if (!exp.entryType && String(exp.category1 || '').trim() === '저축') return 'transfer';
  return 'expense';
}

function isSavingTransfer(exp) {
  return resolveEntryType(exp) === 'transfer' && String(exp?.category1 || '').trim() === '저축';
}

function isNormalTransfer(exp) {
  return resolveEntryType(exp) === 'transfer' && String(exp?.category1 || '').trim() !== '저축';
}

function isPureExpense(exp) {
  return resolveEntryType(exp) === 'expense';
}

function isLedgerTransfer(item) {
  return Boolean(item && item.transferId);
}

function isInternalTransferInScope(item, ledgerIdSet) {
  if (!isLedgerTransfer(item) || !ledgerIdSet) return false;
  const fromId = String(item.transferFromLedgerId || '').trim();
  const toId = String(item.transferToLedgerId || '').trim();
  if (!fromId || !toId) return false;
  if (ledgerIdSet instanceof Set) {
    return ledgerIdSet.has(fromId) && ledgerIdSet.has(toId);
  }
  if (Array.isArray(ledgerIdSet)) {
    return ledgerIdSet.includes(fromId) && ledgerIdSet.includes(toId);
  }
  return false;
}

function getTransferCategoriesList() {
  if (typeof state !== 'undefined' && Array.isArray(state.transferCategories) && state.transferCategories.length > 0) {
    return state.transferCategories;
  }
  return Array.isArray(TRANSFER_CATEGORIES_FALLBACK) && TRANSFER_CATEGORIES_FALLBACK.length > 0
    ? TRANSFER_CATEGORIES_FALLBACK
    : ['계좌이체', '모임/정산', '카드대금', '용돈이체', '기타이체'];
}

