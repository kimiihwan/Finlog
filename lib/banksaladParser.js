const crypto = require('crypto');
const XLSX = require('xlsx');
const officecrypto = require('officecrypto-tool');
const { ZipReader, Uint8ArrayReader, Uint8ArrayWriter } = require('@zip.js/zip.js');
const { HttpError } = require('./http');

const SAVINGS_TRANSFER_RE = /적금|청약|예금|저축|투자|모임통장|비상금|연금|주식|etf|펀드|irp|isa/i;

const HEADER_ALIASES = {
  date: ['날짜', '거래일', '거래일자', '결제일'],
  time: ['시간', '거래시간', '결제시간'],
  type: ['타입', '구분', '유형', '거래구분'],
  category1: ['대분류', '카테고리', '분류'],
  category2: ['소분류', '상세분류', '하위분류'],
  title: ['내용', '거래처', '거래처명', '사용처', '내역', '적요'],
  amount: ['금액', '거래금액', '결제금액'],
  currency: ['화폐', '통화'],
  paymentMethod: ['결제수단', '출금계좌', '카드', '계좌'],
  memo: ['메모', '비고']
};

function pad2(n) {
  return String(n).padStart(2, '0');
}

function normalizeHeaderCell(val) {
  return String(val || '').replace(/\s+/g, '').trim();
}

function isZipMagic(buf) {
  return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
}

async function readZipEntriesWithFallback(uint8, password) {
  const tryOpen = async (pw) => {
    const reader = new ZipReader(
      new Uint8ArrayReader(uint8),
      pw ? { password: pw } : {}
    );
    try {
      const entries = await reader.getEntries();
      const isOoxml = entries.some(
        (e) => String(e.filename || '').toLowerCase() === '[content_types].xml'
      );
      if (isOoxml) {
        await reader.close();
        return { isOoxml: true, extractedBuffer: null };
      }

      const excelEntry = entries.find((e) => {
        if (e.directory) return false;
        const name = String(e.filename || '');
        if (name.startsWith('__MACOSX/')) return false;
        return /\.(xlsx|xls)$/i.test(name);
      });

      if (!excelEntry) {
        await reader.close();
        throw new HttpError(400, '압축 파일 안에 엑셀(.xlsx) 파일이 없습니다.');
      }

      const extracted = await excelEntry.getData(new Uint8ArrayWriter());
      await reader.close();
      return { isOoxml: false, extractedBuffer: Buffer.from(extracted) };
    } catch (err) {
      try {
        await reader.close();
      } catch {}
      throw err;
    }
  };

  const pwStr = password !== undefined && password !== null ? String(password) : '0000';
  try {
    return await tryOpen(pwStr);
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (pwStr) {
      try {
        return await tryOpen('');
      } catch (fallbackErr) {
        if (fallbackErr instanceof HttpError) throw fallbackErr;
      }
    }
    throw new HttpError(
      400,
      '압축 파일 비밀번호가 올바르지 않거나 압축을 해제할 수 없습니다.'
    );
  }
}

async function unwrapZipIfNeeded(buffer, fileName, password) {
  const lowerName = String(fileName || '').toLowerCase();
  if (!isZipMagic(buffer) && !lowerName.endsWith('.zip')) {
    return buffer;
  }

  if (!isZipMagic(buffer)) {
    throw new HttpError(400, '유효한 ZIP 압축 파일이 아닙니다.');
  }

  const uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const { isOoxml, extractedBuffer } = await readZipEntriesWithFallback(uint8, password);
  if (isOoxml) {
    return buffer;
  }
  return extractedBuffer;
}

function mapColumnsFromRow(row) {
  const colMap = {};
  if (!Array.isArray(row)) return colMap;

  const normalized = row.map(normalizeHeaderCell);
  Object.entries(HEADER_ALIASES).forEach(([field, aliases]) => {
    for (let i = 0; i < normalized.length; i += 1) {
      if (aliases.includes(normalized[i])) {
        colMap[field] = i;
        break;
      }
    }
  });
  return colMap;
}

function findHeaderRowIndex(rows) {
  const maxScan = Math.min(15, rows.length);
  for (let r = 0; r < maxScan; r += 1) {
    const colMap = mapColumnsFromRow(rows[r]);
    if (
      colMap.date !== undefined &&
      colMap.amount !== undefined &&
      colMap.title !== undefined
    ) {
      return { headerIdx: r, colMap };
    }
  }
  return null;
}

function findTargetSheet(workbook) {
  const names = Array.isArray(workbook?.SheetNames) ? workbook.SheetNames : [];
  if (!names.length) return null;

  const preferredNames = [
    ...names.filter((n) => String(n).includes('가계부 내역')),
    ...names.filter(
      (n) => !String(n).includes('가계부 내역') && normalizeHeaderCell(n).includes('가계부내역')
    )
  ];

  const orderedNames = [
    ...preferredNames,
    ...names.filter((n) => !preferredNames.includes(n))
  ];

  for (const name of orderedNames) {
    const sheet = workbook.Sheets[name];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '' });
    const headerInfo = findHeaderRowIndex(rows);
    if (headerInfo) {
      return { sheetName: name, rows, ...headerInfo };
    }
  }

  return null;
}

function parseExcelDate(val) {
  if (val === null || val === undefined || val === '') return '';

  if (typeof val === 'number' && Number.isFinite(val)) {
    if (val <= 0 || val > 2958465) return '';
    const parsed = XLSX.SSF.parse_date_code(val);
    if (!parsed || !parsed.y || !parsed.m || !parsed.d) return '';
    return `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`;
  }

  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return `${val.getFullYear()}-${pad2(val.getMonth() + 1)}-${pad2(val.getDate())}`;
  }

  const str = String(val).trim();
  const m = str.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?:\b|\s|T|$)/);
  if (!m) return '';
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  return `${y}-${pad2(mo)}-${pad2(d)}`;
}

function parseExcelTime(val) {
  if (val === null || val === undefined || val === '') return '12:00';

  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
    const frac = val % 1;
    const totalSec = Math.round(frac * 86400);
    const hh = Math.floor(totalSec / 3600) % 24;
    const mm = Math.floor((totalSec % 3600) / 60);
    return `${pad2(hh)}:${pad2(mm)}`;
  }

  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return `${pad2(val.getHours())}:${pad2(val.getMinutes())}`;
  }

  const str = String(val).trim();
  const isPm = /오후|pm/i.test(str);
  const isAm = /오전|am/i.test(str);
  const m = str.match(/(\d{1,2}):(\d{1,2})(?::\d{1,2})?/);
  if (!m) return '12:00';
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  if (isPm && hh < 12) hh += 12;
  if (isAm && hh === 12) hh = 0;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return '12:00';
  return `${pad2(hh)}:${pad2(mm)}`;
}

function parseRawAmount(val) {
  if (val === null || val === undefined || val === '') return NaN;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : NaN;
  }
  const cleaned = String(val)
    .trim()
    .replace(/[\s,원₩$￦]/g, '');
  if (!cleaned || !/^[+-]?\d+(?:\.\d+)?$/.test(cleaned)) {
    return NaN;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function normalizeRawType(val) {
  const s = String(val || '').trim();
  if (!s) return '지출';
  if (s === '수입' || s.includes('수입')) return '수입';
  if (s === '이체' || s.includes('이체')) return '이체';
  if (s === '지출' || s.includes('지출')) return '지출';
  return s;
}

function normalizeCurrency(val) {
  const s = String(val || '').trim().toUpperCase();
  if (!s || s === '원' || s === '₩') return 'KRW';
  return s;
}

function classifyRow({ rawType, rawCategory1, rawCategory2, rawTitle, rawMemo }) {
  if (rawType === '수입') {
    return { status: 'excluded', autoExcludeReason: '수입 내역' };
  }
  if (rawType === '이체') {
    const combined = `${rawCategory1} ${rawCategory2} ${rawTitle} ${rawMemo}`;
    if (SAVINGS_TRANSFER_RE.test(combined)) {
      return { status: 'pending', autoExcludeReason: '' };
    }
    return { status: 'excluded', autoExcludeReason: '일반 이체' };
  }
  return { status: 'pending', autoExcludeReason: '' };
}

async function parseBanksaladBuffer({ buffer, fileName = '', password = '0000' }) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new HttpError(400, '업로드된 파일 데이터가 비어 있습니다.');
  }

  let xlsxBuf = await unwrapZipIfNeeded(buffer, fileName, password);

  let encrypted = false;
  try {
    encrypted = officecrypto.isEncrypted(xlsxBuf);
  } catch {
    encrypted = false;
  }

  if (encrypted) {
    const pw = password !== undefined && password !== null && String(password) !== ''
      ? String(password)
      : '0000';
    try {
      xlsxBuf = await officecrypto.decrypt(xlsxBuf, { password: pw });
    } catch {
      throw new HttpError(
        400,
        '엑셀 비밀번호가 올바르지 않거나 파일을 복호화할 수 없습니다. (기본 비밀번호: 0000)'
      );
    }
  }

  let workbook;
  try {
    workbook = XLSX.read(xlsxBuf, { type: 'buffer', cellDates: false });
  } catch {
    throw new HttpError(400, '엑셀 파일을 읽을 수 없습니다. 파일 형식을 확인해주세요.');
  }

  const target = findTargetSheet(workbook);
  if (!target) {
    throw new HttpError(400, '뱅크샐러드 가계부 내역 시트를 찾을 수 없습니다.');
  }

  const { rows, headerIdx, colMap, sheetName } = target;
  const occCountMap = new Map();
  const parsedRows = [];

  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    const getCell = (field) => {
      const idx = colMap[field];
      return idx !== undefined ? row[idx] : '';
    };

    const rawDate = parseExcelDate(getCell('date'));
    const rawAmountNum = parseRawAmount(getCell('amount'));
    if (!rawDate || !Number.isFinite(rawAmountNum)) {
      continue;
    }

    const amount = Math.abs(Math.round(rawAmountNum));
    if (amount <= 0) {
      continue;
    }

    const rawTime = parseExcelTime(getCell('time'));
    const rawType = normalizeRawType(getCell('type'));
    const rawCategory1 = String(getCell('category1') || '').trim();
    const rawCategory2 = String(getCell('category2') || '').trim();
    const rawTitleCell = String(getCell('title') || '').trim();
    const rawMemo = String(getCell('memo') || '').trim();
    const paymentMethod = String(getCell('paymentMethod') || '').trim();
    const currency = normalizeCurrency(getCell('currency'));

    const rawTitle = rawTitleCell || rawCategory2 || rawCategory1 || '내역';
    const normTitle = rawTitle.replace(/\s+/g, '').toLowerCase();

    const sig = [
      rawDate,
      rawTime,
      rawType,
      normTitle,
      rawAmountNum,
      paymentMethod,
      rawCategory1,
      rawCategory2
    ].join('|');

    const occIdx = occCountMap.get(sig) || 0;
    occCountMap.set(sig, occIdx + 1);
    const dedupeKey = crypto
      .createHash('sha256')
      .update(`${sig}#${occIdx}`)
      .digest('hex');

    const { status, autoExcludeReason } = classifyRow({
      rawType,
      rawCategory1,
      rawCategory2,
      rawTitle,
      rawMemo
    });

    parsedRows.push({
      dedupeKey,
      rawDate,
      rawTime,
      datetime: `${rawDate}T${rawTime}`,
      rawType,
      rawCategory1,
      rawCategory2,
      rawTitle,
      rawAmount: rawAmountNum,
      amount,
      currency,
      isForeignCurrency: currency !== 'KRW',
      isRefund: rawType === '지출' && rawAmountNum > 0,
      paymentMethod,
      rawMemo,
      status,
      autoExcludeReason
    });
  }

  return {
    sheetName,
    rows: parsedRows
  };
}

module.exports = {
  parseBanksaladBuffer
};
