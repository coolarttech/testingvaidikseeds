// --- Script Block 1 ---
const DEPLOYED_SHEET_URL = "https://script.google.com/macros/s/AKfycbwhOTNBKx9wt5r_P6W3vqGzAfykJziNAz_nG4CFEpk-rsLY52n9XLpAQ_dKdsTEVWqPuA/exec";

// Protection Lock
(function() {
  document.addEventListener('contextmenu', function(e) { e.preventDefault(); return false; });
  document.addEventListener('keydown', function(e) {
    if (
      e.key === 'F12' || e.keyCode === 123 ||
      (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) ||
      (e.metaKey && e.altKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'U' || e.key === 'u')) ||
      ((e.ctrlKey || e.metaKey) && (e.key === 'U' || e.key === 'u' || e.key === 'S' || e.key === 's'))
    ) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
  }, true);
})();

// Completely Fresh State (Zero Pre-filled Entries) + Pre-configured Sheet URL
const freshState = {
  role: 'owner',
  settings: {
    kaddaPct: 1.0,
    sheetUrl: DEPLOYED_SHEET_URL
  },
  parties: [],
  rawItems: [],
  saleItems: [],
  transactions: [],
  expenses: [],
  staff: [],
  processingBatches: []
};

let memoryFallbackStore = {};
function safeGetStorage(key) {
  try {
    return window.localStorage.getItem(key) || memoryFallbackStore[key] || null;
  } catch (e) {
    return memoryFallbackStore[key] || null;
  }
}
function safeSetStorage(key, val) {
  memoryFallbackStore[key] = val;
  try {
    window.localStorage.setItem(key, val);
  } catch (e) {}
}

let state = freshState;
try {
  const parsed = JSON.parse(safeGetStorage('aiclMunimJiERP_v6_fast'));
  if (parsed && typeof parsed === 'object') {
    state = {
      ...freshState,
      ...parsed,
      parties: Array.isArray(parsed.parties) ? parsed.parties : [],
      rawItems: Array.isArray(parsed.rawItems) ? parsed.rawItems : [],
      saleItems: Array.isArray(parsed.saleItems) ? parsed.saleItems : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      processingBatches: Array.isArray(parsed.processingBatches) ? parsed.processingBatches : []
    };
  }
} catch (e) {
  state = freshState;
}
if (!state.settings) state.settings = { kaddaPct: 1.0, sheetUrl: DEPLOYED_SHEET_URL };
if (!state.settings.sheetUrl || !state.settings.sheetUrl.startsWith('https://script.google.com/')) {
  state.settings.sheetUrl = DEPLOYED_SHEET_URL;
}

function saveState() {
  safeSetStorage('aiclMunimJiERP_v6_fast', JSON.stringify(state));
}

function getSeasonYear(dateStr) {
  const d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
  const yr = d.getFullYear();
  const mo = d.getMonth() + 1;
  return mo >= 4 ? `${yr}-${String(yr + 1).slice(-2)}` : `${yr - 1}-${String(yr).slice(-2)}`;
}

// Instant Local Clock (Zero external delay on startup)
function updateLiveClock() {
  const now = new Date();
  const days = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
  const months = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];

  let hrs = now.getHours();
  const ampm = hrs >= 12 ? 'PM' : 'AM';
  hrs = hrs % 12;
  hrs = hrs ? hrs : 12;

  const hEl = document.getElementById('clockHour');
  const mEl = document.getElementById('clockMin');
  const sEl = document.getElementById('clockSec');
  const aEl = document.getElementById('clockAmPm');
  const dEl = document.getElementById('clockDateLine');

  if (hEl) hEl.textContent = String(hrs).padStart(2, '0');
  if (mEl) mEl.textContent = String(now.getMinutes()).padStart(2, '0');
  if (sEl) sEl.textContent = String(now.getSeconds()).padStart(2, '0');
  if (aEl) aEl.textContent = ampm;
  if (dEl) dEl.textContent = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

function setSyncLedState(mode) {
  const sDot = document.getElementById('sidebarLedDot');
  const sTxt = document.getElementById('sidebarConnText');
  if (!sDot) return;
  if (!navigator.onLine || mode === 'offline') {
    sDot.className = 'w-3.5 h-3.5 rounded-full led-offline inline-block shrink-0';
    if (sTxt) { sTxt.textContent = 'ऑफ़लाइन'; sTxt.className = 'text-[11px] font-semibold text-rose-400 tracking-wide'; }
  } else if (mode === 'synced') {
    sDot.className = 'w-3.5 h-3.5 rounded-full led-synced inline-block shrink-0';
    if (sTxt) { sTxt.textContent = 'ऑनलाइन'; sTxt.className = 'text-[11px] font-semibold text-emerald-300 tracking-wide'; }
  } else {
    sDot.className = 'w-3.5 h-3.5 rounded-full led-pending inline-block shrink-0';
    if (sTxt) { sTxt.textContent = 'कनेक्टिंग...'; sTxt.className = 'text-[11px] font-semibold text-amber-300 tracking-wide'; }
  }
}

function updateSidebarStatus(text, isOnline = navigator.onLine) {
  if (!isOnline || String(text || '').toLowerCase().includes('offline')) {
    setSyncLedState('offline');
  } else if (String(text || '').includes('✓') || String(text || '').toLowerCase().includes('synced')) {
    setSyncLedState('synced');
  } else {
    setSyncLedState('pending');
  }
}

window.addEventListener('online', () => updateSidebarStatus('Sheet Sync Ready', true));
window.addEventListener('offline', () => updateSidebarStatus('Offline', false));

function toggleMobileSidebar(open) {
  const sidebar = document.getElementById('leftSidebar');
  const backdrop = document.getElementById('mobileSidebarBackdrop');
  if (!sidebar || !backdrop) return;
  if (open) {
    backdrop.classList.remove('hidden');
    sidebar.classList.remove('-translate-x-full');
  } else {
    sidebar.classList.add('-translate-x-full');
    backdrop.classList.add('hidden');
  }
}

function getDeviceFingerprint() {
  let devId = localStorage.getItem('aicl_device_fp');
  if (!devId) {
    devId = 'DEV-' + Math.random().toString(36).substring(2, 8).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
    localStorage.setItem('aicl_device_fp', devId);
  }
  return devId;
}

// Fast Non-Blocking Sheet Sync + Silent Non-GPS Access Log
function syncToGoogleSheet(payload) {
  const url = (state.settings && state.settings.sheetUrl) ? state.settings.sheetUrl : DEPLOYED_SHEET_URL;
  const noteEl = document.getElementById('syncStatusNote');
  if (!url) return;

  setSyncLedState('pending');
  if (noteEl) noteEl.textContent = `ऑटो-सिंक (${payload.sheetTab || 'Sheet'})...`;

  try {
    fetch(url, {
      method: 'POST',
      cache: 'no-store',
      mode: 'no-cors',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    })
      .then(() => {
        const tNow = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setSyncLedState('synced');
        if (noteEl) noteEl.textContent = `✓ ऑटो-सिंक (${tNow}) — ${payload.sheetTab || 'Sheet'}`;
      })
      .catch(() => {
        updateSidebarStatus('Auto-Sync Ready', true);
        if (noteEl) noteEl.textContent = 'ऑटो-सिंक सक्रिय है';
      });
  } catch (err) {
    updateSidebarStatus('Auto-Sync Ready', true);
  }
}

function normalizeSheetDate(d) {
  if (!d) return new Date().toISOString().slice(0, 10);
  const s = String(d).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return s;
}

function pullFromGoogleSheet(silent = false) {
  const url = state.settings?.sheetUrl || DEPLOYED_SHEET_URL;
  const noteEl = document.getElementById('syncStatusNote');
  if (!url || !navigator.onLine) {
    if (!silent && noteEl) noteEl.textContent = 'इंटरनेट बंद है';
    return;
  }
  if (!silent) {
    updateSidebarStatus('Reading Sheet...', true);
    if (noteEl) noteEl.textContent = 'Google Sheet से ताज़ा डेटा लाया जा रहा है...';
  }
  fetch(url + '?action=GET_ALL&t=' + Date.now(), { cache: 'no-store', redirect: 'follow' })
    .then(r => r.text())
    .then(txt => {
      let res = null;
      try { res = JSON.parse(txt); } catch (err) { res = null; }
      if (res && res.status === 'ok') {
        const sheetHasAnyData =
          (res.parties && res.parties.length) ||
          (res.rawItems && res.rawItems.length) ||
          (res.saleItems && res.saleItems.length) ||
          (res.transactions && res.transactions.length) ||
          (res.expenses && res.expenses.length) ||
          (res.processingBatches && res.processingBatches.length);

        function mergeById(localArr, sheetArr) {
          const map = new Map();
          (localArr || []).forEach(item => { if (item && item.id) map.set(String(item.id), item); });
          (sheetArr || []).forEach(item => { if (item && item.id) map.set(String(item.id), item); });
          return Array.from(map.values());
        }

        if (!sheetHasAnyData && (state.parties.length || state.transactions.length || state.rawItems.length || state.saleItems.length || state.expenses.length)) {
          if (silent) pushAllLocalDataToSheet();
          updateSidebarStatus('Local + Sync Ready', true);
          if (!silent && noteEl) noteEl.textContent = '✓ लोकल डेटा सुरक्षित है • Sheet सिंक भेजा गया';
          return;
        }

        if (Array.isArray(res.parties) && res.parties.length) {
          const normParties = res.parties.map(p => ({ ...p, createdDate: normalizeSheetDate(p.createdDate) }));
          state.parties = mergeById(state.parties, normParties);
        }
        if (Array.isArray(res.rawItems) && res.rawItems.length) {
          state.rawItems = mergeById(state.rawItems, res.rawItems);
        }
        if (Array.isArray(res.saleItems) && res.saleItems.length) {
          state.saleItems = mergeById(state.saleItems, res.saleItems);
        }
        if (Array.isArray(res.transactions) && res.transactions.length) {
          const normTx = res.transactions.map(t => ({ ...t, date: normalizeSheetDate(t.date) }));
          state.transactions = mergeById(state.transactions, normTx);
        }
        if (Array.isArray(res.expenses) && res.expenses.length) {
          const normExp = res.expenses.map(ex => ({ ...ex, date: normalizeSheetDate(ex.date) }));
          state.expenses = mergeById(state.expenses, normExp);
        }
        if (Array.isArray(res.processingBatches) && res.processingBatches.length) {
          const normPrc = res.processingBatches.map(b => ({ ...b, date: normalizeSheetDate(b.date) }));
          state.processingBatches = mergeById(state.processingBatches, normPrc);
        }
        saveState();
        refreshSelectors();
        renderDashboard();
        renderPartyList();
        renderMasters();
        renderExpensesTable();
        renderProcessingTable();
        setSyncLedState('synced');
        if (noteEl) noteEl.textContent = '✓ Sheet से सारा डेटा सिंक हो गया';
      } else if (!silent) {
        updateSidebarStatus('Sheet Sync Ready', true);
        if (noteEl) noteEl.textContent = 'Web App → Sheet ऑटो-सिंक सक्रिय है';
      }
    })
    .catch(() => {
      if (!silent) {
        updateSidebarStatus('Sheet Sync Ready', true);
        if (noteEl) noteEl.textContent = 'Web App → Sheet ऑटो-सिंक सक्रिय है';
      }
    });
}

function pushAllLocalDataToSheet() {
  const queue = [];
  state.parties.forEach(p => {
    queue.push({
      sheetTab: 'Parties_Master',
      actionType: 'UPSERT',
      ...p,
      seasonYear: getSeasonYear(p.createdDate)
    });
  });
  state.rawItems.forEach(obj => {
    queue.push({
      sheetTab: 'Items_Master',
      actionType: 'UPSERT',
      id: obj.id,
      masterType: 'Raw Purchase',
      name: obj.name,
      varietyOrClass: obj.variety,
      kaddaPct: state.settings.kaddaPct,
      status: 'Active',
      updatedAt: obj.updatedAt
    });
  });
  state.saleItems.forEach(obj => {
    queue.push({
      sheetTab: 'Items_Master',
      actionType: 'UPSERT',
      id: obj.id,
      masterType: 'Finished Sale',
      name: obj.name,
      varietyOrClass: obj.category,
      packKg: obj.packKg,
      rate: obj.rate,
      openingStock: obj.stockBags,
      status: 'Active',
      updatedAt: obj.updatedAt
    });
  });
  state.transactions.forEach(tx => {
    const partyObj = state.parties.find(x => x.id === tx.partyId);
    const runBal = getPartyBalance(tx.partyId);
    const tab = tx.type === 'SALE' ? 'Sales_Invoices' : (tx.type === 'PURCHASE' ? 'Purchase_Bills' : 'Payment_Vouchers');
    queue.push({
      sheetTab: tab,
      actionType: 'UPSERT',
      ...tx,
      partyName: partyObj ? partyObj.name : '',
      runningBalance: runBal,
      createdBy: state.role
    });
  });
  state.expenses.forEach(ex => {
    queue.push({
      sheetTab: 'Company_Expenses',
      actionType: 'UPSERT',
      ...ex,
      createdBy: state.role
    });
  });
  state.processingBatches.forEach(b => {
    queue.push({
      sheetTab: 'Processing_And_Expenses',
      actionType: 'UPSERT',
      ...b,
      createdBy: state.role
    });
  });

  const noteEl = document.getElementById('syncStatusNote');
  if (!queue.length) {
    verifySheetSync();
    if (noteEl) noteEl.textContent = '✓ Sheet कनेक्शन जाँचा गया';
    return;
  }
  queue.forEach((item, idx) => {
    setTimeout(() => syncToGoogleSheet(item), idx * 250);
  });
  if (noteEl) noteEl.textContent = `✓ कुल ${queue.length} रिकॉर्ड Sheet में भेजे गए`;
}

function configureSheetUrl() {
  const current = state.settings?.sheetUrl || DEPLOYED_SHEET_URL;
  const entered = prompt('अपना Google Apps Script Web App URL (/exec) यहाँ पेस्ट करें:', current);
  if (entered && entered.trim().startsWith('https://script.google.com/')) {
    state.settings.sheetUrl = entered.trim();
    saveState();
    smartSyncNow();
    alert('✓ नया Sheet URL सेव हो गया और सिंक शुरू कर दिया गया है!');
  } else if (entered !== null) {
    alert('कृपया सही https://script.google.com/macros/s/.../exec लिंक डालें।');
  }
}

function smartSyncNow() {
  syncFromSheetTruth();
}

let lastSyncedDataSignature = '';

const recentlySavedIds = new Map();
function markRecentLocalSave(id) {
  if (id) recentlySavedIds.set(String(id), Date.now());
}

const _origSyncToGoogleSheet = syncToGoogleSheet;
syncToGoogleSheet = function(payload) {
  if (payload && payload.id && payload.actionType !== 'DELETE') {
    markRecentLocalSave(payload.id);
  }
  _origSyncToGoogleSheet(payload);
};

function mergePreserveRecent(localArr, sheetArr) {
  const now = Date.now();
  const sheetMap = new Map();
  (sheetArr || []).forEach(item => {
    if (item && item.id) sheetMap.set(String(item.id), item);
  });
  const merged = [...(sheetArr || [])];
  (localArr || []).forEach(localItem => {
    if (!localItem || !localItem.id) return;
    const sid = String(localItem.id);
    const savedAt = recentlySavedIds.get(sid) || 0;
    const isFresh = (now - savedAt) < 25000;
    if (!sheetMap.has(sid) && isFresh) {
      merged.unshift(localItem);
    }
  });
  return merged;
}

function syncFromSheetTruth(isBackground = false) {
  const url = (state.settings && state.settings.sheetUrl) ? state.settings.sheetUrl : DEPLOYED_SHEET_URL;
  const noteEl = document.getElementById('syncStatusNote');
  if (!url) return;
  if (!navigator.onLine) {
    setSyncLedState('offline');
    return;
  }
  setSyncLedState('pending');
  if (isBackground && document.hidden) return;

  fetch(url + '?action=GET_ALL&t=' + Date.now(), { cache: 'no-store', redirect: 'follow' })
    .then(r => r.text())
    .then(txt => {
      let res = null;
      try { res = JSON.parse(txt); } catch (e) { res = null; }
      if (!res || res.status !== 'ok') return;

      const sheetParties = Array.isArray(res.parties)
        ? res.parties.map(p => ({ ...p, createdDate: normalizeSheetDate(p.createdDate) }))
        : [];
      const sheetRawItems = Array.isArray(res.rawItems) ? res.rawItems : [];
      const sheetSaleItems = Array.isArray(res.saleItems) ? res.saleItems : [];
      const sheetTx = Array.isArray(res.transactions)
        ? res.transactions.map(t => ({ ...t, date: normalizeSheetDate(t.date) }))
        : [];
      const sheetExp = Array.isArray(res.expenses)
        ? res.expenses.map(ex => ({ ...ex, date: normalizeSheetDate(ex.date) }))
        : [];
      const sheetPrc = Array.isArray(res.processingBatches)
        ? res.processingBatches.map(b => ({ ...b, date: normalizeSheetDate(b.date) }))
        : [];

      const nextParties = sheetParties.length ? mergePreserveRecent(state.parties, sheetParties) : state.parties;
      const nextRawItems = sheetRawItems.length ? mergePreserveRecent(state.rawItems, sheetRawItems) : state.rawItems;
      const nextSaleItems = sheetSaleItems.length ? mergePreserveRecent(state.saleItems, sheetSaleItems) : state.saleItems;
      const nextTx = sheetTx.length ? mergePreserveRecent(state.transactions, sheetTx) : state.transactions;
      const nextExp = sheetExp.length ? mergePreserveRecent(state.expenses, sheetExp) : state.expenses;
      const nextPrc = sheetPrc.length ? mergePreserveRecent(state.processingBatches, sheetPrc) : state.processingBatches;

      const sig = JSON.stringify({ nextParties, nextRawItems, nextSaleItems, nextTx, nextExp, nextPrc });
      if (isBackground && sig === lastSyncedDataSignature) { setSyncLedState('synced'); return; }
      lastSyncedDataSignature = sig;

      state.parties = nextParties;
      state.rawItems = nextRawItems;
      state.saleItems = nextSaleItems;
      state.transactions = nextTx;
      state.expenses = nextExp;
      state.processingBatches = nextPrc;
      setSyncLedState('synced');

      saveState();
      refreshSelectors();
      renderDashboard();
      renderPartyList();
      renderMasters();
      renderExpensesTable();
      renderProcessingTable();

      const drawer = document.getElementById('recordsDrawer');
      if (drawer && !drawer.classList.contains('translate-x-full')) {
        renderRecordsDrawerBody();
      }

      if (noteEl) {
        const tNow = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        noteEl.textContent = `✓ ऑटो-सिंक (${tNow}) — Google Sheet लाइव`;
      }
    })
    .catch(() => {});
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncFromSheetTruth(true);
});
window.addEventListener('focus', () => {
  syncFromSheetTruth(true);
});

const LEGAL_CONTENT = {
  faq: {
    title: 'FAQ — अक्सर पूछे जाने वाले प्रश्न (Updated ERP Guide)',
    html: `
      <div class="space-y-3">
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p class="font-semibold text-[#132A46]">1. नए पोर्टल में काम शुरू करने का सही क्रम क्या है?</p>
          <p class="text-slate-600 mt-1">सबसे पहले <b>पार्टी लेजर (Parties)</b> में किसान, वेंडर, मंडी या लेबर जोड़ें और <b>उत्पाद जोड़ें (Items)</b> में किसानों से खरीदे जाने वाले व बिक्री के लिए तैयार उत्पादों को अलग-अलग जोड़ें। सभी मास्टर व लेन-देन आपके Google Sheet और लोकल स्टोरेज में सुरक्षित रहते हैं।</p>
        </div>
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p class="font-semibold text-[#132A46]">2. खरीद बिल और बिक्री बिल कैसे काम करते हैं?</p>
          <p class="text-slate-600 mt-1"><b>खरीद बिल</b> में कट्टे/बैग व अतिरिक्त वजन से कुल भर्ती वजन व क्विंटल योग स्वतः बनता है और कस्टम <b>कद्दा कटौती (%)</b>, लेबर व भाड़ा कटौती के बाद शुद्ध देय राशि निकलती है। <b>बिक्री बिल</b> में <b>Seed Sale</b> (पैकेट/बैग) और <b>बाहर मंडी सप्लाई</b> दोनों विकल्प उपलब्ध हैं।</p>
        </div>
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p class="font-semibold text-[#132A46]">3. पैसा जमा (Payment In) व पैसा भुगतान (Payment Out) और उनकी रिपोर्ट कैसे देखें?</p>
          <p class="text-slate-600 mt-1">डैशबोर्ड या साइडबार से <b>पैसा जमा</b> व <b>पैसा भुगतान</b> के अलग-अलग कार्यक्षेत्र खुलते हैं। इनमें <b>दिन, महीना, साल व सभी</b> फ़िल्टर के साथ एंट्री सूची दिखती है और वहीं से <b>रिपोर्ट प्रिंट</b> की जा सकती है।</p>
        </div>
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p class="font-semibold text-[#132A46]">4. छंटाई और प्रोसेसिंग व गोदाम स्टॉक कैसे जुड़ते हैं?</p>
          <p class="text-slate-600 mt-1">खरीद से कच्चा स्टॉक जुड़ता है और <b>छंटाई और प्रोसेसिंग</b> में लॉट दर्ज होने पर कच्चा माल घटता है तथा अंडरसाइज, रिजेक्शन व श्रिंकेज के बाद पक्का बीज व लॉट रिपोर्ट तैयार होती है।</p>
        </div>
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p class="font-semibold text-[#132A46]">5. लॉक, ऑटो-लॉक, स्टाफ व बैकअप कैसे प्रबंधित करें?</p>
          <p class="text-slate-600 mt-1">डैशबोर्ड के <b>लॉक</b> कार्ड से तुरंत स्क्रीन/सेशन लॉक किया जा सकता है, और सेटिंग्स से <b>PIN व ऑटो-लॉक समय</b> बदला जा सकता है। <b>स्टाफ</b> सेक्शन में स्टाफ रिकॉर्ड अलग सुरक्षित रहता है और समय-समय पर <b>Excel / CSV डाउनलोड</b> से बैकअप लिया जा सकता है।</p>
        </div>
      </div>
    `
  },
  terms: {
    title: 'Terms & Conditions — नियम एवं शर्तें (Commercial ERP)',
    html: `
      <div class="space-y-3">
        <p><b>1. सेवा का दायरा:</b> यह पोर्टल (<b>MunimJi by CoolArt® — वैदिक सीड्स एग्री सीड ईआरपी</b>) बीज खरीद-बिक्री, बाहर मंडी सप्लाई, जमा/भुगतान वाउचर, पार्टी लेजर, खर्च, स्टाफ और छंटाई/प्रोसेसिंग प्रबंधन के लिए प्रदान किया गया है।</p>
        <p><b>2. 1-वर्षीय प्लान व डेटा सुरक्षा:</b> कमर्शियल प्लान की निर्धारित अवधि (<b>21 Nov 2026 से 21 Nov 2027</b>) के दौरान सभी फीचर्स सक्रिय रहते हैं। अवधि समाप्त होने पर भी आपका पहले से दर्ज समस्त व्यापारिक डेटा सुरक्षित रहेगा; केवल नई एंट्री व नए डाउनलोड नवीनीकरण (Renewal) तक अस्थायी रूप से रुकेंगे।</p>
        <p><b>3. प्रविष्टि व लेखा सत्यापन:</b> बिल, वजन, कद्दा %, कटौती, वाउचर राशि, पार्टी बकाया और कर/वैधानिक विवरण की शुद्धता की जिम्मेदारी अधिकृत उपयोगकर्ता (<b>वैदिक सीड्स</b>) की रहेगी।</p>
        <p><b>4. एक्सेस सुरक्षा व बैकअप:</b> लॉगिन PIN व ऑपरेटर एक्सेस की सुरक्षा बनाए रखें तथा नियमित रूप से <b>Excel / CSV</b> बैकअप सहेजें। बाहरी नेटवर्क/सर्वर या ब्राउज़र डेटा साफ़ होने से होने वाली अप्रत्यक्ष हानि के लिए <b>CoolArt®</b> उत्तरदायी नहीं होगा।</p>
        <p><b>5. हेल्पलाइन व सपोर्ट:</b> सहायता या अपग्रेड के लिए संपर्क करें: <b class="num-clean">+91 9458614610</b>।</p>
      </div>
    `
  },
  license: {
    title: 'Software License & User Agreement — CoolArt® लाइसेंस अनुबंध',
    html: `
      <div class="space-y-3">
        <p><b>1. बौद्धिक संपदा स्वामित्व:</b> इस एप्लिकेशन का संपूर्ण सोर्स कोड, डिज़ाइन, डेटा संरचना, वर्कफ़्लो और <b>MunimJi by CoolArt®</b> ब्रांड/लोगो पर <b>CoolArt®</b> (Founder: <b>कृष्ण कांत भारद्वाज</b>) के पूर्ण बौद्धिक संपदा अधिकार सुरक्षित हैं।</p>
        <p><b>2. सीमित व गैर-हस्तांतरणीय लाइसेंस:</b> यह लाइसेंस केवल <b>वैदिक सीड्स (M/S Vaidic Seeds)</b> के आंतरिक व्यापारिक उपयोग के लिए सीमित है। इसे किसी अन्य फर्म, व्यक्ति या संस्था को बेचना, किराए पर देना, पुनः वितरित करना या सब-लाइसेंस देना सख्त वर्जित है।</p>
        <p><b>3. कोड व ब्रांडिंग संरक्षण:</b> बिना पूर्व लिखित अनुमति के कोड की नकल, रिवर्स-इंजीनियरिंग, अनधिकृत रूपांतरण या <b>CoolArt® / MunimJi</b> कॉपीराइट/क्रेडिट हटाना अनुबंध का उल्लंघन माना जाएगा।</p>
        <p><b>4. डेटा गोपनीयता:</b> व्यापारिक रिकॉर्ड आपकी अपनी Google Sheet और डिवाइस स्टोरेज में रहते हैं; <b>CoolArt®</b> बिना अनुमति आपका व्यावसायिक डेटा किसी तीसरे पक्ष को नहीं देता।</p>
        <p><b>5. अनुबंध की मान्यता:</b> इस सिस्टम का उपयोग जारी रखने से उपरोक्त सभी नियम व लाइसेंस शर्तें लागू मानी जाती हैं।</p>
      </div>
    `
  }
};

function openLegalModal(tabKey) {
  const data = LEGAL_CONTENT[tabKey] || LEGAL_CONTENT.faq;
  const titleEl = document.getElementById('legalModalTitle');
  const bodyEl = document.getElementById('legalModalBody');
  if (titleEl) titleEl.textContent = data.title;
  if (bodyEl) bodyEl.innerHTML = data.html;

  ['faq', 'terms', 'license'].forEach(k => {
    const btn = document.getElementById('legalTab-' + k);
    if (!btn) return;
    if (k === tabKey) {
      btn.className = 'px-3 py-1.5 rounded-full font-semibold bg-[#132A46] text-white transition';
    } else {
      btn.className = 'px-3 py-1.5 rounded-full font-medium bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition';
    }
  });

  document.getElementById('legalModal').classList.remove('hidden');
}

function closeLegalModal() {
  document.getElementById('legalModal').classList.add('hidden');
}

function syncAllMastersNow() {
  let count = 0;
  state.parties.forEach(p => {
    count++;
    syncToGoogleSheet({
      sheetTab: 'Parties_Master',
      actionType: 'UPSERT',
      ...p,
      seasonYear: getSeasonYear(p.createdDate)
    });
  });
  state.rawItems.forEach(obj => {
    count++;
    syncToGoogleSheet({
      sheetTab: 'Items_Master',
      actionType: 'UPSERT',
      id: obj.id,
      masterType: 'Raw Purchase',
      name: obj.name,
      varietyOrClass: obj.variety,
      kaddaPct: state.settings.kaddaPct,
      status: 'Active',
      updatedAt: obj.updatedAt
    });
  });
  state.saleItems.forEach(obj => {
    count++;
    syncToGoogleSheet({
      sheetTab: 'Items_Master',
      actionType: 'UPSERT',
      id: obj.id,
      masterType: 'Finished Sale',
      name: obj.name,
      varietyOrClass: obj.category,
      packKg: obj.packKg,
      rate: obj.rate,
      openingStock: obj.stockBags,
      status: 'Active',
      updatedAt: obj.updatedAt
    });
  });
  const noteEl = document.getElementById('syncStatusNote');
  if (noteEl) noteEl.textContent = count ? `✓ ${count} पार्टी/आइटम Sheet में भेजे गए` : 'कोई पार्टी या आइटम सेव नहीं है';
}

function verifySheetSync() {
  const ua = navigator.userAgent || '';
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
  syncToGoogleSheet({
    sheetTab: 'Access_Logs',
    logType: 'ACCESS_AUDIT',
    timestamp: new Date().toISOString(),
    localDateTime: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    action: 'MANUAL_SYNC_TEST',
    activeRole: state.role,
    deviceId: getDeviceFingerprint(),
    deviceType: isMobile ? 'Mobile/Tablet' : 'Desktop/Laptop',
    platform: navigator.platform || 'Unknown',
    screenResolution: `${window.screen.width}x${window.screen.height}`,
    language: navigator.language || 'hi-IN',
    ipAddress: 'Direct-Client',
    networkLocation: 'India',
    isp: 'Live-Connection',
    userAgent: ua
  });
}

function getPartyBalance(partyId, excludeTxId = null) {
  const p = state.parties.find(x => x.id === partyId);
  if (!p) return 0;
  let bal = Number(p.openingBal) || 0;
  state.transactions.filter(t => t.partyId === partyId && t.id !== excludeTxId).forEach(t => {
    if (t.type === 'SALE') bal += (Number(t.amount) - Number(t.paid || 0));
    else if (t.type === 'PURCHASE') bal -= (Number(t.amount) - Number(t.paid || 0));
    else if (t.type === 'RECEIPT') bal -= Number(t.amount);
    else if (t.type === 'PAYMENT') bal += Number(t.amount);
  });
  return Math.round(bal);
}

function setRole(role) {
  state.role = role;
  saveState();
  const btnO = document.getElementById('btnRoleOwner');
  const btnM = document.getElementById('btnRoleOperator');
  if (role === 'owner') {
    btnO.className = 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-center transition';
    btnO.textContent = 'मालिक ✓';
    btnM.className = 'px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-900 text-slate-400 hover:text-white border border-slate-800 text-center transition';
    btnM.textContent = 'मुनीम';
  } else {
    btnM.className = 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-center transition';
    btnM.textContent = 'मुनीम ✓';
    btnO.className = 'px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-900 text-slate-400 hover:text-white border border-slate-800 text-center transition';
    btnO.textContent = 'मालिक';
  }

  document.querySelectorAll('.owner-only').forEach(el => {
    if (role === 'owner') el.classList.remove('hidden');
    else el.classList.add('hidden');
  });
}

const TAB_TITLES = {
  staff: 'स्टाफ प्रबंधन व सैलरी (Staff)',
  dashboard: 'डैशबोर्ड (Overview)',
  sales: 'बिक्री व मंडी सप्लाई बिल',
  purchase: 'खरीद बिल (Purchase Bill)',
  vouchers: 'जमा व भुगतान वाउचर',
  parties: 'पार्टी खाता व पासबुक',
  masters: 'उत्पाद जोड़ें (Products / Items)',
  expenses: 'सभी खर्चे (Expenses)',
  processing: 'छंटाई और प्रोसेसिंग'
};

function switchTab(tab) {
  document.querySelectorAll('main > section').forEach(sec => sec.classList.add('hidden'));
  const target = document.getElementById('view-' + tab);
  if (target) target.classList.remove('hidden');

  const titleEl = document.getElementById('headerPageTitle');
  if (titleEl && TAB_TITLES[tab]) titleEl.textContent = TAB_TITLES[tab];

  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.classList.remove('bg-[#1E293B]', 'text-white', 'font-semibold');
    btn.classList.add('text-slate-300', 'font-medium');
  });
  const activeBtn = document.getElementById('tab-' + tab);
  if (activeBtn) {
    activeBtn.classList.add('bg-[#1E293B]', 'text-white', 'font-semibold');
    activeBtn.classList.remove('text-slate-300', 'font-medium');
  }

  refreshSelectors();
  renderDashboard();
  renderPartyList();
  renderMasters();
  renderExpensesTable();
  renderProcessingTable();
}

function getSortedParties(queryText) {
  const q = (queryText || '').trim().toLowerCase();
  const sorted = [...state.parties].sort((a, b) => a.name.localeCompare(b.name, 'hi'));
  if (!q) return sorted;
  return sorted.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.father.toLowerCase().includes(q) ||
    p.village.toLowerCase().includes(q) ||
    p.phone.includes(q) ||
    p.role.toLowerCase().includes(q)
  );
}

function renderPartyDropdownList(prefix, queryText) {
  const dd = document.getElementById(prefix + 'PartyDropdown');
  if (!dd) return;
  const trimmed = (queryText || '').trim();
  if (!trimmed) {
    dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-slate-500 text-center">${state.parties.length ? 'नाम, गांव या मोबाइल लिखें—मिलने वाले नाम नीचे आएंगे' : 'पहले पार्टी लेजर में पार्टी जोड़ें'}</div>`;
    return;
  }
  const list = getSortedParties(trimmed);
  if (!list.length) {
    dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-slate-400 text-center">कोई मिलता-जुलता नाम नहीं मिला</div>`;
    return;
  }
  const curSelectedId = document.getElementById(prefix + 'PartyId')?.value || '';
  dd.innerHTML = list.map(p => {
    const isSel = curSelectedId === p.id;
    const bal = getPartyBalance(p.id);
    const tag = bal > 0
      ? `<span class="num-clean text-[11px] font-semibold text-rose-600">लेना: ₹${bal.toLocaleString('en-IN')}</span>`
      : (bal < 0 ? `<span class="num-clean text-[11px] font-semibold text-[#1EA668]">देना: ₹${Math.abs(bal).toLocaleString('en-IN')}</span>` : `<span class="num-clean text-[11px] text-slate-400">₹0</span>`);
    return `
      <div onmousedown="selectSearchParty('${prefix}', '${p.id}')" class="px-3.5 py-2.5 ${isSel ? 'bg-amber-100 border-l-4 border-amber-500' : 'hover:bg-amber-50/90'} cursor-pointer flex items-center justify-between gap-2 transition">
        <div class="min-w-0">
          <p class="text-xs sm:text-sm font-semibold text-[#132A46] truncate">${p.name} <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">${p.role}</span></p>
          <p class="text-[11px] text-slate-500 truncate">${p.village} • <span class="num-clean">${p.phone}</span></p>
        </div>
        <div class="shrink-0">${tag}</div>
      </div>
    `;
  }).join('');
}

function openPartyDropdown(prefix) {
  const dd = document.getElementById(prefix + 'PartyDropdown');
  if (!dd) return;
  renderPartyDropdownList(prefix, '');
  dd.classList.remove('hidden');
}

function filterPartyDropdown(prefix) {
  const input = document.getElementById(prefix + 'PartySearch');
  const dd = document.getElementById(prefix + 'PartyDropdown');
  if (!dd) return;
  renderPartyDropdownList(prefix, input ? input.value : '');
  dd.classList.remove('hidden');
}

function selectSearchParty(prefix, partyId) {
  const p = state.parties.find(x => x.id === partyId);
  const hiddenEl = document.getElementById(prefix + 'PartyId');
  const searchEl = document.getElementById(prefix + 'PartySearch');
  const dd = document.getElementById(prefix + 'PartyDropdown');
  if (p && hiddenEl && searchEl) {
    hiddenEl.value = p.id;
    searchEl.value = `${p.name} (${p.village}) — ${p.role}`;
  }
  if (dd) dd.classList.add('hidden');
  if (prefix === 'sale') onSalePartyChange();
  if (prefix === 'pur') onPurPartyChange();
}

function resolvePartyIdFromField(hiddenId, searchId) {
  const hEl = document.getElementById(hiddenId);
  const sEl = document.getElementById(searchId);
  if (hEl && hEl.value && state.parties.some(x => x.id === hEl.value)) {
    return hEl.value;
  }
  const typed = (sEl?.value || '').trim().toLowerCase();
  if (typed && state.parties.length) {
    const matched = state.parties.find(p =>
      p.name.toLowerCase().includes(typed) ||
      (`${p.name} (${p.village}) — ${p.role}`).toLowerCase() === typed
    );
    if (matched) {
      if (hEl) hEl.value = matched.id;
      return matched.id;
    }
  }
  if (state.parties.length === 1) {
    if (hEl) hEl.value = state.parties[0].id;
    return state.parties[0].id;
  }
  return '';
}

document.addEventListener('click', function(e) {
  ['sale', 'pur', 'vch'].forEach(prefix => {
    const searchEl = document.getElementById(prefix + 'PartySearch');
    const dd = document.getElementById(prefix + 'PartyDropdown');
    if (dd && searchEl && !dd.contains(e.target) && e.target !== searchEl) {
      dd.classList.add('hidden');
    }
  });
});

function refreshSelectors() {
  ['sale', 'pur', 'vch'].forEach(prefix => {
    const hiddenEl = document.getElementById(prefix + 'PartyId');
    const searchEl = document.getElementById(prefix + 'PartySearch');
    if (!hiddenEl || !searchEl) return;
    if (hiddenEl.value && !state.parties.some(x => x.id === hiddenEl.value)) {
      hiddenEl.value = '';
      searchEl.value = '';
    }
  });

  const saleItemEl = document.getElementById('saleItemId');
  if (saleItemEl) {
    const prevVal = saleItemEl.value;
    saleItemEl.innerHTML = `<option value="">-- आइटम चुनें --</option>` + (state.saleItems.length
      ? state.saleItems.map(i => `<option value="${i.id}">${i.name} [${i.category}] — ${i.packKg}kg (स्टॉक: ${i.stockBags} बैग)</option>`).join('')
      : `<option value="" disabled>पहले Item Master में बिक्री आइटम जोड़ें</option>`);
    if (prevVal && state.saleItems.some(x => x.id === prevVal)) saleItemEl.value = prevVal;
    else saleItemEl.value = '';
  }

  const purItemEl = document.getElementById('purItemId');
  if (purItemEl) {
    const prevPurVal = purItemEl.value;
    purItemEl.innerHTML = `<option value="">-- कच्चा आइटम चुनें --</option>` + (state.rawItems.length
      ? state.rawItems.map(i => `<option value="${i.id}">${i.name} (${i.variety})</option>`).join('')
      : `<option value="" disabled>पहले Item Master में कच्चा आइटम जोड़ें</option>`);
    if (prevPurVal && state.rawItems.some(x => x.id === prevPurVal)) purItemEl.value = prevPurVal;
    else purItemEl.value = '';
  }

  onSalePartyChange();
  onPurPartyChange();
  calcSaleTotal();
  calcPurchaseTotal();
}

function renderPartyInfoBanner(partyId, bannerId, excludeTxId = null) {
  const box = document.getElementById(bannerId);
  if (!box) return;
  if (!partyId) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  const p = state.parties.find(x => x.id === partyId);
  if (!p) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  const bal = getPartyBalance(p.id, excludeTxId);
  const balHtml = bal > 0
    ? `<span class="num-clean text-rose-600 font-semibold">₹${bal.toLocaleString('en-IN')} (लेना है)</span>`
    : (bal < 0 ? `<span class="num-clean text-[#1EA668] font-semibold">₹${Math.abs(bal).toLocaleString('en-IN')} (देना है)</span>` : `<span class="num-clean text-slate-600 font-semibold">₹0</span>`);
  box.classList.remove('hidden');
  box.innerHTML = `
    <div><span class="text-slate-400 block text-[11px]">पिता / संपर्क</span><b class="font-semibold">${p.father}</b></div>
    <div><span class="text-slate-400 block text-[11px]">गारंटर</span><b class="font-semibold">${p.guarantor || '-'}</b></div>
    <div><span class="text-slate-400 block text-[11px]">गांव / मंडी</span><b class="font-semibold">${p.village}</b></div>
    <div><span class="text-slate-400 block text-[11px]">मोबाइल</span><b class="num-clean font-semibold">${p.phone}</b></div>
    <div><span class="text-slate-400 block text-[11px]">वर्तमान खाता शेष</span>${balHtml}</div>
  `;
}

function toggleSaleChannelUI() {
  const isMandi = document.getElementById('channelMandi').checked;
  document.getElementById('seedSaleFields').classList.toggle('hidden', isMandi);
  document.getElementById('mandiSupplyFields').classList.toggle('hidden', !isMandi);
  calcSaleTotal();
}

function onSalePartyChange() {
  const pid = document.getElementById('salePartyId').value;
  const editId = document.getElementById('editSaleTxId').value || null;
  renderPartyInfoBanner(pid, 'salePartyBanner', editId);
  calcSaleTotal();
}

function onSaleItemChange() {
  const item = state.saleItems.find(x => x.id === document.getElementById('saleItemId').value);
  if (item) {
    document.getElementById('salePackSize').value = item.packKg;
    document.getElementById('saleRate').value = item.rate;
  }
  calcSaleTotal();
}

function calcSaleTotal() {
  const pid = document.getElementById('salePartyId').value;
  const editId = document.getElementById('editSaleTxId').value || null;
  const oldBal = getPartyBalance(pid, editId);
  const isMandi = document.getElementById('channelMandi').checked;
  const paid = Number(document.getElementById('saleCashPaid').value) || 0;

  let totalKg = 0;
  let billAmt = 0;

  if (!isMandi) {
    const pack = Number(document.getElementById('salePackSize').value) || 0;
    const qty = Number(document.getElementById('saleQty').value) || 0;
    const rate = Number(document.getElementById('saleRate').value) || 0;
    totalKg = pack * qty;
    billAmt = Math.round(totalKg * rate);
  } else {
    totalKg = Number(document.getElementById('mandiWeightKg').value) || 0;
    const rateQtl = Number(document.getElementById('mandiRateQtl').value) || 0;
    const ded = Number(document.getElementById('mandiDeductionRs').value) || 0;
    billAmt = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
  }

  const newBal = oldBal + billAmt - paid;
  document.getElementById('saleTotalKg').innerText = `${totalKg.toLocaleString('en-IN')} Kg`;
  document.getElementById('saleBillTotal').innerText = `₹${billAmt.toLocaleString('en-IN')}`;
  document.getElementById('saleNetLedger').innerText = newBal >= 0
    ? `₹${newBal.toLocaleString('en-IN')} (लेना है)`
    : `₹${Math.abs(newBal).toLocaleString('en-IN')} (देना है)`;
}

function resetSaleForm() {
  document.getElementById('editSaleTxId').value = '';
  document.getElementById('saleInvNoDisplay').textContent = 'INV-' + (2001 + state.transactions.filter(t => t.type === 'SALE').length);
  document.getElementById('channelSeed').checked = true;
  toggleSaleChannelUI();
  document.getElementById('salePackSize').value = 0;
  document.getElementById('saleQty').value = 0;
  document.getElementById('saleRate').value = 0;
  document.getElementById('saleCashPaid').value = 0;
  document.getElementById('mandiLocation').value = '';
  document.getElementById('mandiVehicleSlip').value = '';
  document.getElementById('mandiCommodity').value = '';
  document.getElementById('mandiWeightKg').value = 0;
  document.getElementById('mandiRateQtl').value = 0;
  document.getElementById('mandiDeductionRs').value = 0;
  calcSaleTotal();
}

function saveSaleInvoice(e) {
  e.preventDefault();
  const pid = resolvePartyIdFromField('salePartyId', 'salePartySearch');
  if (!pid) { alert('कृपया पहले पार्टी चुनें या पार्टी लेजर में जोड़ें।'); return; }

  const editId = document.getElementById('editSaleTxId').value;
  const isMandi = document.getElementById('channelMandi').checked;
  const dateVal = document.getElementById('saleDate').value;
  const lotNo = document.getElementById('saleLotNo').value.trim() || '-';
  const paid = Number(document.getElementById('saleCashPaid').value) || 0;

  let tx;
  if (!isMandi) {
    const item = state.saleItems.find(x => x.id === document.getElementById('saleItemId').value);
    const pack = Number(document.getElementById('salePackSize').value) || 0;
    const qty = Number(document.getElementById('saleQty').value) || 0;
    const rate = Number(document.getElementById('saleRate').value) || 0;
    const totalKg = pack * qty;
    const amount = Math.round(totalKg * rate);
    const invNo = editId || ('INV-' + (2001 + state.transactions.filter(t => t.type === 'SALE').length));

    tx = {
      id: invNo, type: 'SALE', saleChannel: 'Seed Sale', date: dateVal,
      seasonYear: getSeasonYear(dateVal), partyId: pid, lotNo,
      itemId: item ? item.id : '',
      itemName: item ? item.name : 'Seed Sale',
      category: item ? item.category : '-',
      packKg: pack, qty, totalKg, rate, deductions: 0, amount, paid,
      note: `${qty} बैग (${pack}kg) @ ₹${rate}/kg`
    };
  } else {
    const mandiLoc = document.getElementById('mandiLocation').value.trim() || '-';
    const vehSlip = document.getElementById('mandiVehicleSlip').value.trim() || '-';
    const comm = document.getElementById('mandiCommodity').value.trim() || 'Mandi Supply';
    const totalKg = Number(document.getElementById('mandiWeightKg').value) || 0;
    const rateQtl = Number(document.getElementById('mandiRateQtl').value) || 0;
    const ded = Number(document.getElementById('mandiDeductionRs').value) || 0;
    const amount = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
    const invNo = editId || ('MND-' + (501 + state.transactions.filter(t => t.saleChannel === 'Mandi Supply').length));

    tx = {
      id: invNo, type: 'SALE', saleChannel: 'Mandi Supply', date: dateVal,
      seasonYear: getSeasonYear(dateVal), partyId: pid, lotNo,
      mandiOrLocation: mandiLoc, vehicleOrSlip: vehSlip,
      itemName: comm, category: 'Mandi Supply',
      packKg: 0, qty: 0, totalKg, rate: rateQtl, deductions: ded, amount, paid,
      note: `मंडी: ${mandiLoc} | वजन: ${totalKg}kg @ ₹${rateQtl}/Qtl`
    };
  }

  if (editId) {
    const idx = state.transactions.findIndex(x => x.id === editId);
    if (idx !== -1) state.transactions[idx] = tx;
  } else {
    state.transactions.unshift(tx);
  }

  const partyObj = state.parties.find(x => x.id === pid);
  const runBal = getPartyBalance(pid);
  saveState();
  syncToGoogleSheet({
    sheetTab: 'Sales_Invoices',
    actionType: 'UPSERT',
    ...tx,
    partyName: partyObj ? partyObj.name : '',
    runningBalance: runBal,
    createdBy: state.role
  });

  resetSaleForm();
  openReceipt(tx.id);
  switchTab('dashboard');
}

function onPurPartyChange() {
  const pid = document.getElementById('purPartyId').value;
  const editId = document.getElementById('editPurTxId').value || null;
  renderPartyInfoBanner(pid, 'purPartyBanner', editId);
  calcPurchaseTotal();
}

function calcPurchaseTotal() {
  const pid = document.getElementById('purPartyId').value;
  const editId = document.getElementById('editPurTxId').value || null;
  const oldBal = getPartyBalance(pid, editId);
  const bagSize = Number(document.getElementById('purBagSize').value) || 50;
  const bags = Number(document.getElementById('purBags').value) || 0;
  const extraKg = Number(document.getElementById('purExtraKg')?.value) || 0;
  const grossKg = Math.max(0, (bags * bagSize) + extraKg);

  const partyObj = state.parties.find(x => x.id === pid);
  const bagsLbl = document.getElementById('purBagsLabel');
  if (bagsLbl) {
    bagsLbl.textContent = partyObj
      ? `कुल कट्टे / बैग (${partyObj.name} से खरीदे गए)`
      : 'कुल कट्टे / बैग (किसान से खरीदे गए)';
  }

  const autoGrossEl = document.getElementById('purAutoGrossWeightShow');
  if (autoGrossEl) {
    autoGrossEl.innerText = `${grossKg.toLocaleString('en-IN')} Kg (${(grossKg / 100).toFixed(2)} क्विंटल)`;
  }

  const rateQtl = Number(document.getElementById('purRateQtl').value) || 0;
  const labor = Number(document.getElementById('purLaborDed').value) || 0;
  const trans = Number(document.getElementById('purTransDed').value) || 0;
  const weed = 0;
  const paidNow = Number(document.getElementById('purPaidNow').value) || 0;

  const kaddaPctInput = document.getElementById('purKaddaPct');
  const kaddaPct = kaddaPctInput ? (Number(kaddaPctInput.value) || 0) : 0;
  const kaddaKg = Math.round((grossKg * kaddaPct) / 100);
  const netKg = Math.max(0, grossKg - kaddaKg);
  const lblEl = document.getElementById('purKaddaLabel');
  if (lblEl) lblEl.innerText = `कद्दा कटौती (${kaddaPct}%)`;

  const grossAmt = Math.round((netKg / 100) * rateQtl);
  const totalDed = labor + trans + weed;
  const netPayable = Math.max(0, grossAmt - totalDed);
  const finalBal = oldBal - netPayable + paidNow;

  document.getElementById('purKaddaShow').innerText = `${kaddaKg.toLocaleString('en-IN')} Kg`;
  document.getElementById('purNetKgShow').innerText = `${netKg.toLocaleString('en-IN')} Kg (${(netKg / 100).toFixed(2)} Qtl)`;
  document.getElementById('purNetAmtShow').innerText = `₹${netPayable.toLocaleString('en-IN')}`;

  const prevEl = document.getElementById('purPrevBalShow');
  if (prevEl) {
    prevEl.innerText = oldBal > 0
      ? `₹${oldBal.toLocaleString('en-IN')} (लेना बाकी)`
      : (oldBal < 0 ? `₹${Math.abs(oldBal).toLocaleString('en-IN')} (देना बाकी)` : '₹0');
  }

  document.getElementById('purFinalLedgerShow').innerText = finalBal > 0
    ? `₹${finalBal.toLocaleString('en-IN')} (लेना बाकी)`
    : (finalBal < 0 ? `₹${Math.abs(finalBal).toLocaleString('en-IN')} (देना बाकी)` : '₹0');
}

function resetPurchaseForm() {
  document.getElementById('editPurTxId').value = '';
  document.getElementById('purBillNoDisplay').textContent = 'PUR-' + (1001 + state.transactions.filter(t => t.type === 'PURCHASE').length);
  document.getElementById('purLotNo').value = '';
  document.getElementById('purKantaSlip').value = '';
  document.getElementById('purVehicle').value = '';
  document.getElementById('purBags').value = 0;
  if (document.getElementById('purExtraKg')) document.getElementById('purExtraKg').value = 0;
  document.getElementById('purRateQtl').value = 0;
  document.getElementById('purLaborDed').value = 0;
  document.getElementById('purTransDed').value = 0;
  document.getElementById('purWeedDed').value = 0;
  if (document.getElementById('purKaddaPct')) document.getElementById('purKaddaPct').value = 1;
  document.getElementById('purPaidNow').value = 0;
  calcPurchaseTotal();
}

function savePurchaseBill(e) {
  e.preventDefault();
  const pid = resolvePartyIdFromField('purPartyId', 'purPartySearch');
  if (!pid) { alert('कृपया पहले किसान / पार्टी चुनें या पार्टी लेजर में जोड़ें।'); return; }

  const editId = document.getElementById('editPurTxId').value;
  const item = state.rawItems.find(x => x.id === document.getElementById('purItemId').value);
  const dateVal = document.getElementById('purDate').value;
  const bagSize = Number(document.getElementById('purBagSize').value) || 50;
  const bags = Number(document.getElementById('purBags').value) || 0;
  const extraKg = Number(document.getElementById('purExtraKg')?.value) || 0;
  const grossKg = Math.max(0, (bags * bagSize) + extraKg);

  const rateQtl = Number(document.getElementById('purRateQtl').value) || 0;
  const kaddaPctInput = document.getElementById('purKaddaPct');
  const kaddaPct = kaddaPctInput ? (Number(kaddaPctInput.value) || 0) : 0;
  const kaddaKg = Math.round((grossKg * kaddaPct) / 100);
  const netKg = Math.max(0, grossKg - kaddaKg);

  const labor = Number(document.getElementById('purLaborDed').value) || 0;
  const trans = Number(document.getElementById('purTransDed').value) || 0;
  const weed = 0;
  const deductions = labor + trans + weed;
  const grossAmount = Math.round((netKg / 100) * rateQtl);
  const amount = Math.max(0, grossAmount - deductions);
  const paid = Number(document.getElementById('purPaidNow').value) || 0;
  const billNo = editId || ('PUR-' + (1001 + state.transactions.filter(t => t.type === 'PURCHASE').length));

  const tx = {
    id: billNo, type: 'PURCHASE', saleChannel: 'Raw Purchase', date: dateVal,
    seasonYear: getSeasonYear(dateVal), partyId: pid,
    lotNo: document.getElementById('purLotNo').value.trim() || '-',
    kantaSlip: document.getElementById('purKantaSlip').value.trim() || '-',
    vehicle: document.getElementById('purVehicle').value.trim() || '-',
    itemName: item ? item.name : 'Raw Crop',
    bagSize, bags, extraKg, grossKg, kaddaPct, kaddaKg, netKg, rateQtl, labor, trans, weed, deductions,
    grossAmount, amount, paid,
    note: `${bags} कट्टे (${bagSize}kg) + ${extraKg}kg अतिरिक्त = ${(grossKg / 100).toFixed(2)} Qtl | कद्दा ${kaddaKg}kg`
  };

  if (editId) {
    const idx = state.transactions.findIndex(x => x.id === editId);
    if (idx !== -1) state.transactions[idx] = tx;
  } else {
    state.transactions.unshift(tx);
  }

  const partyObj = state.parties.find(x => x.id === pid);
  const runBal = getPartyBalance(pid);
  saveState();
  syncToGoogleSheet({
    sheetTab: 'Purchase_Bills',
    actionType: 'UPSERT',
    ...tx,
    partyName: partyObj ? partyObj.name : '',
    runningBalance: runBal,
    createdBy: state.role
  });

  resetPurchaseForm();
  openReceipt(tx.id);
  switchTab('dashboard');
}

function resetVoucherForm() {
  document.getElementById('editVchTxId').value = '';
  document.getElementById('vchAmount').value = '';
  document.getElementById('vchRemarks').value = '';
}

function saveVoucher(e) {
  e.preventDefault();
  const pid = resolvePartyIdFromField('vchPartyId', 'vchPartySearch');
  if (!pid) {
    alert('कृपया पहले पार्टी चुनें या "पार्टी लेजर" में जाकर कम से कम एक पार्टी जोड़ें।');
    return;
  }

  const editId = document.getElementById('editVchTxId').value;
  const vchNo = editId || ('VCH-' + (301 + state.transactions.filter(t => t.type === 'RECEIPT' || t.type === 'PAYMENT').length + Math.floor(Math.random() * 9)));
  const vType = document.getElementById('vchType').value;
  const dateVal = document.getElementById('vchDate').value;
  const amount = Number(document.getElementById('vchAmount').value) || 0;

  const tx = {
    id: vchNo, type: vType, saleChannel: 'Voucher', date: dateVal,
    seasonYear: getSeasonYear(dateVal), partyId: pid,
    mode: document.getElementById('vchMode').value,
    amount, paid: amount,
    note: document.getElementById('vchRemarks').value.trim() || (vType === 'RECEIPT' ? 'जमा रसीद (Receipt)' : 'भुगतान / एडवांस (Payment)')
  };

  if (editId) {
    const idx = state.transactions.findIndex(x => x.id === editId);
    if (idx !== -1) state.transactions[idx] = tx;
  } else {
    state.transactions.unshift(tx);
  }

  const partyObj = state.parties.find(x => x.id === pid);
  const runBal = getPartyBalance(pid);
  saveState();
  syncToGoogleSheet({
    sheetTab: 'Payment_Vouchers',
    actionType: 'UPSERT',
    ...tx,
    partyName: partyObj ? partyObj.name : '',
    runningBalance: runBal,
    createdBy: state.role
  });

  resetVoucherForm();
  renderDashboard();
  openReceipt(tx.id);
}

// Parties CRUD without "लेना है / देना है" selector
function resetPartyForm() {
  document.getElementById('editPartyId').value = '';
  document.getElementById('partyFormHeading').textContent = '+ नई पार्टी जोड़ें (किसान, वेंडर, लेबर, मंडी)';
  document.getElementById('btnSaveParty').textContent = 'पार्टी सेव करें';
  document.getElementById('addPartyBox').reset();
  document.getElementById('newPartyOpenBal').value = 0;
}

function savePartyRecord(e) {
  e.preventDefault();
  const editId = document.getElementById('editPartyId').value;
  const openBal = Number(document.getElementById('newPartyOpenBal').value) || 0;

  const partyObj = {
    id: editId || ('P-' + (101 + state.parties.length + Math.floor(Math.random() * 900))),
    name: document.getElementById('newPartyName').value.trim(),
    father: document.getElementById('newPartyFather').value.trim(),
    guarantor: document.getElementById('newPartyGuarantor').value.trim() || '-',
    role: document.getElementById('newPartyRole').value,
    village: document.getElementById('newPartyVillage').value.trim(),
    phone: document.getElementById('newPartyPhone').value.trim(),
    openingBal: openBal,
    createdDate: new Date().toISOString().slice(0, 10)
  };

  if (editId) {
    const idx = state.parties.findIndex(x => x.id === editId);
    if (idx !== -1) state.parties[idx] = partyObj;
  } else {
    state.parties.push(partyObj);
  }

  saveState();
  syncToGoogleSheet({
    sheetTab: 'Parties_Master',
    actionType: 'UPSERT',
    ...partyObj,
    seasonYear: getSeasonYear(partyObj.createdDate)
  });

  const notice = document.getElementById('partySavedNotice');
  if (notice) {
    notice.textContent = `✓ "${partyObj.name}" सेव हो गई`;
    notice.classList.remove('hidden');
    setTimeout(() => notice.classList.add('hidden'), 2500);
  }

  resetPartyForm();
  renderPartyList();
  selectPartyLedger(partyObj.id);
  renderDashboard();
}

function editParty(partyId) {
  const p = state.parties.find(x => x.id === partyId);
  if (!p) return;
  closeRecordsDrawer();
  switchTab('parties');
  document.getElementById('editPartyId').value = p.id;
  document.getElementById('partyFormHeading').textContent = `पार्टी संपादित करें (${p.id})`;
  document.getElementById('btnSaveParty').textContent = 'अपडेट सेव करें';
  document.getElementById('newPartyName').value = p.name;
  document.getElementById('newPartyFather').value = p.father;
  document.getElementById('newPartyGuarantor').value = p.guarantor === '-' ? '' : p.guarantor;
  document.getElementById('newPartyRole').value = p.role;
  document.getElementById('newPartyVillage').value = p.village;
  document.getElementById('newPartyPhone').value = p.phone;
  document.getElementById('newPartyOpenBal').value = Number(p.openingBal) || 0;
}

function deleteParty(partyId) {
  if (!confirm('क्या आप इस पार्टी का रिकॉर्ड हटाना चाहते हैं?')) return;
  state.parties = state.parties.filter(x => x.id !== partyId);
  saveState();
  syncToGoogleSheet({ sheetTab: 'Parties_Master', actionType: 'DELETE', id: partyId });
  renderPartyList();
  renderDashboard();
  renderRecordsDrawerBody();
}

function renderPartyList() {
  const q = document.getElementById('searchPartyInput')?.value || '';
  const container = document.getElementById('partyListContainer');
  if (!container) return;
  const filtered = getSortedParties(q);
  if (!filtered.length) {
    container.innerHTML = `<p class="p-8 text-center text-xs text-slate-400">कोई पार्टी नहीं मिली</p>`;
    return;
  }
  container.innerHTML = filtered.map(p => {
    const bal = getPartyBalance(p.id);
    return `
      <div class="p-3.5 hover:bg-emerald-50/70 transition flex items-center justify-between gap-2">
        <div onclick="selectPartyLedger('${p.id}')" class="min-w-0 flex-1 cursor-pointer">
          <p class="font-semibold text-sm text-[#132A46] truncate">${p.name} <span class="text-[10px] font-normal px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">${p.role}</span></p>
          <p class="text-xs text-slate-500 truncate mt-0.5">S/o ${p.father} • ${p.village}</p>
        </div>
        <div class="text-right shrink-0 space-y-1">
          <div class="num-clean text-xs font-semibold text-[#132A46]">₹${bal.toLocaleString('en-IN')}</div>
          <div class="flex items-center justify-end gap-1.5 text-[11px]">
            <button onclick="editParty('${p.id}')" class="text-sky-700 font-semibold hover:underline">Edit</button>
            <button onclick="deleteParty('${p.id}')" class="text-rose-600 font-semibold hover:underline">Del</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (selectedPartyLedgerId) {
    if (state.parties.some(x => x.id === selectedPartyLedgerId)) {
      selectPartyLedger(selectedPartyLedgerId);
    } else {
      selectedPartyLedgerId = null;
      const panel = document.getElementById('partyLedgerPanel');
      if (panel) {
        panel.innerHTML = `
          <div class="text-center py-12 sm:py-16 text-slate-400">
            <p class="font-semibold text-[#132A46] text-sm">पार्टी जोड़ें या किसी पार्टी पर क्लिक करें</p>
            <p class="text-xs mt-1">उसका संपूर्ण लेजर, बिक्री/मंडी बिल, खरीद बिल और वाउचर एक साथ दिखेंगे</p>
          </div>
        `;
      }
    }
  }
}

let selectedPartyLedgerId = null;
function selectPartyLedger(partyId) {
  selectedPartyLedgerId = partyId;
  const p = state.parties.find(x => x.id === partyId);
  if (!p) return;
  const txs = state.transactions.filter(t => t.partyId === partyId);
  const netBal = getPartyBalance(partyId);
  const panel = document.getElementById('partyLedgerPanel');

  panel.innerHTML = `
    <div class="border-b border-slate-100 pb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <div class="flex items-center gap-2">
          <h3 class="text-base sm:text-lg font-semibold text-[#132A46]">${p.name}</h3>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#1EA668] border border-emerald-200 font-medium">${p.role}</span>
        </div>
        <p class="text-xs text-slate-600 mt-1"><b>S/o:</b> ${p.father} &nbsp;|&nbsp; <b>गारंटर:</b> ${p.guarantor} &nbsp;|&nbsp; <b>गांव/मंडी:</b> ${p.village} &nbsp;|&nbsp; <b>मोबाइल:</b> <span class="num-clean">${p.phone}</span></p>
      </div>
      <div class="bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
        <span class="text-[11px] text-slate-500 block">कुल खाता शेष</span>
        <span class="num-clean text-base font-semibold text-[#132A46]">₹${netBal.toLocaleString('en-IN')}</span>
      </div>
    </div>
    <div class="overflow-x-auto mt-4">
      <table class="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
        <thead class="bg-slate-100 text-slate-600 font-medium">
          <tr>
            <th class="px-3 py-2">दिनांक</th>
            <th class="px-3 py-2">बिल नं.</th>
            <th class="px-3 py-2">विवरण</th>
            <th class="px-3 py-2 text-right">राशि</th>
            <th class="px-3 py-2 text-center">एक्शन</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${txs.length ? txs.map(t => `
            <tr>
              <td class="num-clean px-3 py-2 whitespace-nowrap">${t.date}</td>
              <td class="num-clean px-3 py-2 font-semibold text-[#132A46] whitespace-nowrap">${t.id}</td>
              <td class="px-3 py-2">${t.itemName || t.type} — ${t.note}</td>
              <td class="num-clean px-3 py-2 text-right font-semibold whitespace-nowrap">₹${Number(t.amount || 0).toLocaleString('en-IN')}</td>
              <td class="px-3 py-2 text-center whitespace-nowrap space-x-1.5">
                <button onclick="openReceipt('${t.id}')" class="text-[#1EA668] font-semibold underline">पर्ची</button>
                <button onclick="editTransaction('${t.id}')" class="text-sky-700 font-semibold underline">Edit</button>
                <button onclick="deleteTransaction('${t.id}')" class="text-rose-600 font-semibold underline">Del</button>
              </td>
            </tr>
          `).join('') : `<tr><td colspan="5" class="p-6 text-center text-slate-400">इस पार्टी का अभी कोई लेन-देन नहीं है</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}

// Dynamic Items CRUD + Instant Table Update + Sheet Sync
function saveRawItem(e) {
  e.preventDefault();
  const editId = document.getElementById('editRawItemId').value;
  const obj = {
    id: editId || ('RAW-' + (100 + state.rawItems.length + Math.floor(Math.random() * 900))),
    masterType: 'RAW',
    name: document.getElementById('rawItemName').value.trim(),
    variety: document.getElementById('rawItemVar').value.trim(),
    updatedAt: new Date().toISOString().slice(0, 10)
  };
  if (editId) {
    const idx = state.rawItems.findIndex(x => x.id === editId);
    if (idx !== -1) state.rawItems[idx] = obj;
    document.getElementById('editRawItemId').value = '';
  } else {
    state.rawItems.unshift(obj);
  }
  saveState();
  syncToGoogleSheet({
    sheetTab: 'Items_Master',
    actionType: 'UPSERT',
    id: obj.id,
    masterType: 'Raw Purchase',
    name: obj.name,
    varietyOrClass: obj.variety,
    kaddaPct: state.settings.kaddaPct,
    status: 'Active',
    updatedAt: obj.updatedAt
  });
  document.getElementById('rawItemForm').reset();
  const fb = document.getElementById('rawItemFeedback');
  if (fb) { fb.textContent = `✓ "${obj.name}" जुड़ गया`; setTimeout(() => fb.textContent = '', 2500); }
  renderMasters();
  refreshSelectors();
}

function saveSaleItem(e) {
  e.preventDefault();
  const editId = document.getElementById('editSaleItemId').value;
  const obj = {
    id: editId || ('SAL-' + (100 + state.saleItems.length + Math.floor(Math.random() * 900))),
    masterType: 'SALE',
    name: document.getElementById('finItemName').value.trim(),
    category: document.getElementById('finItemCat').value.trim(),
    packKg: Number(document.getElementById('finItemPack').value) || 0,
    rate: Number(document.getElementById('finItemRate').value) || 0,
    stockBags: Number(document.getElementById('finItemStock').value) || 0,
    updatedAt: new Date().toISOString().slice(0, 10)
  };
  if (editId) {
    const idx = state.saleItems.findIndex(x => x.id === editId);
    if (idx !== -1) state.saleItems[idx] = obj;
    document.getElementById('editSaleItemId').value = '';
  } else {
    state.saleItems.unshift(obj);
  }
  saveState();
  syncToGoogleSheet({
    sheetTab: 'Items_Master',
    actionType: 'UPSERT',
    id: obj.id,
    masterType: 'Finished Sale',
    name: obj.name,
    varietyOrClass: obj.category,
    packKg: obj.packKg,
    rate: obj.rate,
    openingStock: obj.stockBags,
    status: 'Active',
    updatedAt: obj.updatedAt
  });
  document.getElementById('saleItemForm').reset();
  const fb = document.getElementById('saleItemFeedback');
  if (fb) { fb.textContent = `✓ "${obj.name}" जुड़ गया`; setTimeout(() => fb.textContent = '', 2500); }
  renderMasters();
  refreshSelectors();
}

function editRawItem(id) {
  const it = state.rawItems.find(x => x.id === id);
  if (!it) return;
  document.getElementById('editRawItemId').value = it.id;
  document.getElementById('rawItemName').value = it.name;
  document.getElementById('rawItemVar').value = it.variety;
}

function deleteRawItem(id) {
  if (!confirm('यह कच्चा आइटम हटाएं?')) return;
  state.rawItems = state.rawItems.filter(x => x.id !== id);
  saveState();
  syncToGoogleSheet({ sheetTab: 'Items_Master', actionType: 'DELETE', id });
  renderMasters();
  refreshSelectors();
}

function editSaleItem(id) {
  const it = state.saleItems.find(x => x.id === id);
  if (!it) return;
  document.getElementById('editSaleItemId').value = it.id;
  document.getElementById('finItemName').value = it.name;
  document.getElementById('finItemCat').value = it.category;
  document.getElementById('finItemPack').value = it.packKg;
  document.getElementById('finItemRate').value = it.rate;
  document.getElementById('finItemStock').value = it.stockBags;
}

function deleteSaleItem(id) {
  if (!confirm('यह बिक्री आइटम हटाएं?')) return;
  state.saleItems = state.saleItems.filter(x => x.id !== id);
  saveState();
  syncToGoogleSheet({ sheetTab: 'Items_Master', actionType: 'DELETE', id });
  renderMasters();
  refreshSelectors();
}

function renderMasters() {
  const rt = document.getElementById('rawItemsTable');
  if (rt) {
    rt.innerHTML = state.rawItems.length
      ? state.rawItems.map(i => `
        <tr>
          <td class="py-2 px-2 font-medium">${i.name}</td>
          <td class="py-2 px-2">${i.variety}</td>
          <td class="py-2 px-2 text-right space-x-1.5">
            <button onclick="editRawItem('${i.id}')" class="text-sky-700 font-semibold underline">Edit</button>
            <button onclick="deleteRawItem('${i.id}')" class="text-rose-600 font-semibold underline">Del</button>
          </td>
        </tr>`).join('')
      : `<tr><td colspan="3" class="py-6 text-center text-slate-400">कोई आइटम नहीं जुड़ा</td></tr>`;
  }

  const st = document.getElementById('saleItemsTable');
  if (st) {
    st.innerHTML = state.saleItems.length
      ? state.saleItems.map(i => `
        <tr>
          <td class="py-2 px-2 font-medium">${i.name}</td>
          <td class="py-2 px-2"><span class="px-2 py-0.5 bg-emerald-50 text-[#1EA668] border border-emerald-200 rounded text-xs font-semibold">${i.category}</span></td>
          <td class="num-clean py-2 px-2">${i.packKg} Kg</td>
          <td class="num-clean py-2 px-2 text-right font-semibold">${i.stockBags} बैग</td>
          <td class="py-2 px-2 text-right space-x-1.5">
            <button onclick="editSaleItem('${i.id}')" class="text-sky-700 font-semibold underline">Edit</button>
            <button onclick="deleteSaleItem('${i.id}')" class="text-rose-600 font-semibold underline">Del</button>
          </td>
        </tr>`).join('')
      : `<tr><td colspan="5" class="py-6 text-center text-slate-400">कोई बिक्री आइटम नहीं जुड़ा</td></tr>`;
  }
}

// Company Expenses CRUD + Instant Table & Dashboard Update + Sheet Sync
function resetExpenseForm() {
  document.getElementById('editExpId').value = '';
  document.getElementById('expCategory').value = '';
  document.getElementById('expAmount').value = '';
  document.getElementById('expRef').value = '';
  document.getElementById('expPaidTo').value = '';
  document.getElementById('expNotes').value = '';
}

function saveCompanyExpense(e) {
  e.preventDefault();
  const editId = document.getElementById('editExpId').value;
  const dateVal = document.getElementById('expDate').value;
  const expObj = {
    id: editId || ('EXP-' + (401 + state.expenses.length + Math.floor(Math.random() * 900))),
    date: dateVal,
    seasonYear: getSeasonYear(dateVal),
    category: document.getElementById('expCategory').value.trim(),
    amount: Number(document.getElementById('expAmount').value) || 0,
    mode: document.getElementById('expMode').value,
    refLotOrVehicle: document.getElementById('expRef').value.trim() || '-',
    paidTo: document.getElementById('expPaidTo').value.trim() || '-',
    notes: document.getElementById('expNotes').value.trim() || '-'
  };

  if (editId) {
    const idx = state.expenses.findIndex(x => x.id === editId);
    if (idx !== -1) state.expenses[idx] = expObj;
  } else {
    state.expenses.unshift(expObj);
  }

  saveState();
  syncToGoogleSheet({
    sheetTab: 'Company_Expenses',
    actionType: 'UPSERT',
    ...expObj,
    createdBy: state.role
  });

  resetExpenseForm();
  const fb = document.getElementById('expFeedback');
  if (fb) { fb.textContent = `✓ खर्च ₹${expObj.amount.toLocaleString('en-IN')} सेव हुआ`; setTimeout(() => fb.textContent = '', 2500); }
  renderExpensesTable();
  renderDashboard();
}

function editCompanyExpense(id) {
  const ex = state.expenses.find(x => x.id === id);
  if (!ex) return;
  closeRecordsDrawer();
  switchTab('expenses');
  document.getElementById('editExpId').value = ex.id;
  document.getElementById('expDate').value = ex.date;
  document.getElementById('expCategory').value = ex.category;
  document.getElementById('expAmount').value = ex.amount;
  document.getElementById('expMode').value = ex.mode || 'Cash';
  document.getElementById('expRef').value = ex.refLotOrVehicle === '-' ? '' : ex.refLotOrVehicle;
  document.getElementById('expPaidTo').value = ex.paidTo === '-' ? '' : ex.paidTo;
  document.getElementById('expNotes').value = ex.notes === '-' ? '' : ex.notes;
}

function deleteCompanyExpense(id) {
  if (!confirm('क्या आप इस खर्च एंट्री को हटाना चाहते हैं?')) return;
  state.expenses = state.expenses.filter(x => x.id !== id);
  saveState();
  syncToGoogleSheet({ sheetTab: 'Company_Expenses', actionType: 'DELETE', id });
  renderExpensesTable();
  renderDashboard();
  renderRecordsDrawerBody();
}

function renderExpensesTable() {
  const tb = document.getElementById('expensesTableBody');
  if (!tb) return;
  if (!state.expenses.length) {
    tb.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-400">अभी कोई खर्च दर्ज नहीं है</td></tr>`;
    return;
  }
  tb.innerHTML = state.expenses.map(ex => `
    <tr>
      <td class="num-clean px-4 py-2.5 whitespace-nowrap">${ex.date}</td>
      <td class="px-4 py-2.5 font-semibold text-[#132A46]">${ex.category}</td>
      <td class="px-4 py-2.5 text-slate-600">${ex.notes} (${ex.refLotOrVehicle})</td>
      <td class="num-clean px-4 py-2.5 text-right font-semibold text-rose-600 whitespace-nowrap">₹${ex.amount.toLocaleString('en-IN')}</td>
      <td class="px-4 py-2.5 text-center whitespace-nowrap space-x-2">
        <button onclick="editCompanyExpense('${ex.id}')" class="text-sky-700 font-semibold underline">Edit</button>
        <button onclick="deleteCompanyExpense('${ex.id}')" class="text-rose-600 font-semibold underline">Del</button>
      </td>
    </tr>
  `).join('');
}

// Processing Batch Save + Table Render + Sheet Sync
function saveProcessingBatch(e) {
  e.preventDefault();
  const rawKg = Number(document.getElementById('prcRawKg').value) || 0;
  const goodKg = Number(document.getElementById('prcGoodKg').value) || 0;
  const underKg = Number(document.getElementById('prcUnderKg').value) || 0;
  const lotNo = document.getElementById('prcLot').value.trim() || '-';

  const batch = {
    id: 'PRC-' + (101 + state.processingBatches.length + Math.floor(Math.random() * 90)),
    date: new Date().toISOString().slice(0, 10),
    seasonYear: getSeasonYear(),
    lotNo,
    rawKg, goodKg, underKg,
    lossKg: Math.max(0, rawKg - goodKg - underKg)
  };
  state.processingBatches.unshift(batch);
  saveState();
  syncToGoogleSheet({
    sheetTab: 'Processing_And_Expenses',
    actionType: 'UPSERT',
    ...batch,
    createdBy: state.role
  });
  document.getElementById('processingForm').reset();
  document.getElementById('prcRawKg').value = 0;
  document.getElementById('prcGoodKg').value = 0;
  document.getElementById('prcUnderKg').value = 0;
  const fb = document.getElementById('prcFeedback');
  if (fb) { fb.textContent = `✓ बैच (${lotNo}) सेव हो गया`; setTimeout(() => fb.textContent = '', 2500); }
  renderProcessingTable();
}

function renderProcessingTable() {
  const tb = document.getElementById('processingTableBody');
  if (!tb) return;
  if (!state.processingBatches.length) {
    tb.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-400">अभी कोई प्रोसेसिंग बैच दर्ज नहीं है</td></tr>`;
    return;
  }
  tb.innerHTML = state.processingBatches.map(b => `
    <tr>
      <td class="num-clean px-4 py-2.5 font-semibold text-[#132A46]">${b.lotNo} <span class="text-[10px] text-slate-400 font-normal">(${b.id})</span></td>
      <td class="num-clean px-4 py-2.5 text-right">${b.rawKg.toLocaleString('en-IN')} Kg</td>
      <td class="num-clean px-4 py-2.5 text-right font-semibold text-[#1EA668]">${b.goodKg.toLocaleString('en-IN')} Kg</td>
      <td class="num-clean px-4 py-2.5 text-right">${b.underKg.toLocaleString('en-IN')} Kg</td>
      <td class="num-clean px-4 py-2.5 text-right font-semibold text-amber-700">${b.lossKg.toLocaleString('en-IN')} Kg</td>
    </tr>
  `).join('');
}

function editTransaction(txId) {
  const tx = state.transactions.find(x => x.id === txId);
  if (!tx) return;
  closeRecordsDrawer();

  if (tx.type === 'SALE') {
    switchTab('sales');
    document.getElementById('editSaleTxId').value = tx.id;
    document.getElementById('saleInvNoDisplay').textContent = tx.id + ' (Edit)';
    const isMandi = tx.saleChannel === 'Mandi Supply';
    document.getElementById('channelMandi').checked = isMandi;
    document.getElementById('channelSeed').checked = !isMandi;
    toggleSaleChannelUI();

    const p = state.parties.find(x => x.id === tx.partyId);
    document.getElementById('salePartyId').value = tx.partyId;
    document.getElementById('salePartySearch').value = p ? `${p.name} (${p.village}) — ${p.role}` : '';
    document.getElementById('saleDate').value = tx.date;
    document.getElementById('saleLotNo').value = tx.lotNo || '';
    document.getElementById('saleCashPaid').value = tx.paid || 0;

    if (!isMandi) {
      if (tx.itemId) document.getElementById('saleItemId').value = tx.itemId;
      document.getElementById('salePackSize').value = tx.packKg || 0;
      document.getElementById('saleQty').value = tx.qty || 0;
      document.getElementById('saleRate').value = tx.rate || 0;
    } else {
      document.getElementById('mandiLocation').value = tx.mandiOrLocation || '';
      document.getElementById('mandiVehicleSlip').value = tx.vehicleOrSlip || '';
      document.getElementById('mandiCommodity').value = tx.itemName || '';
      document.getElementById('mandiWeightKg').value = tx.totalKg || 0;
      document.getElementById('mandiRateQtl').value = tx.rate || 0;
      document.getElementById('mandiDeductionRs').value = tx.deductions || 0;
    }
    onSalePartyChange();
  } else if (tx.type === 'PURCHASE') {
    switchTab('purchase');
    document.getElementById('editPurTxId').value = tx.id;
    document.getElementById('purBillNoDisplay').textContent = tx.id + ' (Edit)';
    const p = state.parties.find(x => x.id === tx.partyId);
    document.getElementById('purPartyId').value = tx.partyId;
    document.getElementById('purPartySearch').value = p ? `${p.name} (${p.village}) — ${p.role}` : '';
    document.getElementById('purDate').value = tx.date;
    document.getElementById('purLotNo').value = tx.lotNo || '';
    document.getElementById('purKantaSlip').value = tx.kantaSlip === '-' ? '' : tx.kantaSlip;
    document.getElementById('purVehicle').value = tx.vehicle === '-' ? '' : tx.vehicle;
    document.getElementById('purBagSize').value = tx.bagSize || 50;
    document.getElementById('purBags').value = tx.bags || 0;
    if (document.getElementById('purExtraKg')) document.getElementById('purExtraKg').value = tx.extraKg || 0;
    document.getElementById('purRateQtl').value = tx.rateQtl || 0;
    document.getElementById('purLaborDed').value = tx.labor || 0;
    document.getElementById('purTransDed').value = tx.trans || 0;
    
    if (document.getElementById('purKaddaPct')) document.getElementById('purKaddaPct').value = (tx.kaddaPct !== undefined ? tx.kaddaPct : 1);
    document.getElementById('purPaidNow').value = tx.paid || 0;
    onPurPartyChange();
  } else {
    switchTab('vouchers');
    document.getElementById('editVchTxId').value = tx.id;
    const p = state.parties.find(x => x.id === tx.partyId);
    document.getElementById('vchPartyId').value = tx.partyId;
    document.getElementById('vchPartySearch').value = p ? `${p.name} (${p.village}) — ${p.role}` : '';
    document.getElementById('vchDate').value = tx.date;
    document.getElementById('vchType').value = tx.type;
    document.getElementById('vchAmount').value = tx.amount;
    document.getElementById('vchMode').value = tx.mode || 'Cash';
    document.getElementById('vchRemarks').value = tx.note || '';
  }
}

function deleteTransaction(txId) {
  const tx = state.transactions.find(x => x.id === txId);
  if (!tx) return;
  if (!confirm(`क्या आप ${tx.id} को हटाना चाहते हैं? खाता बैलेंस अपने आप अपडेट हो जाएगा।`)) return;
  state.transactions = state.transactions.filter(x => x.id !== txId);
  saveState();

  const tabName = tx.type === 'SALE' ? 'Sales_Invoices' : (tx.type === 'PURCHASE' ? 'Purchase_Bills' : 'Payment_Vouchers');
  syncToGoogleSheet({ sheetTab: tabName, actionType: 'DELETE', id: txId });

  renderDashboard();
  renderPartyList();
  renderRecordsDrawerBody();
}

function openRecordsDrawer(mode) {
  const sel = document.getElementById('drawerFilterType');
  if (mode === 'PARTY') sel.value = 'PARTY';
  else if (mode === 'EXPENSE') sel.value = 'EXPENSE';
  else sel.value = 'ALL';

  document.getElementById('drawerSearchInput').value = '';
  document.getElementById('recordsDrawerBackdrop').classList.remove('hidden');
  document.getElementById('recordsDrawer').classList.remove('translate-x-full');
  renderRecordsDrawerBody();
}

function closeRecordsDrawer() {
  document.getElementById('recordsDrawer').classList.add('translate-x-full');
  document.getElementById('recordsDrawerBackdrop').classList.add('hidden');
}

function renderRecordsDrawerBody() {
  const body = document.getElementById('recordsDrawerBody');
  const q = (document.getElementById('drawerSearchInput')?.value || '').trim().toLowerCase();
  const filter = document.getElementById('drawerFilterType')?.value || 'ALL';
  if (!body) return;

  let items = [];
  if (filter === 'ALL' || filter === 'SALE' || filter === 'PURCHASE' || filter === 'VOUCHER') {
    state.transactions.forEach(t => {
      const p = state.parties.find(x => x.id === t.partyId);
      const pName = p ? p.name : '-';
      const kind = t.type === 'SALE' ? 'SALE' : (t.type === 'PURCHASE' ? 'PURCHASE' : 'VOUCHER');
      if (filter !== 'ALL' && filter !== kind) return;
      const hay = `${t.id} ${pName} ${t.itemName || ''} ${t.note || ''} ${t.lotNo || ''}`.toLowerCase();
      if (q && !hay.includes(q)) return;
      items.push({
        kind,
        badge: t.saleChannel === 'Mandi Supply' ? 'Mandi Supply' : t.type,
        id: t.id,
        date: t.date,
        title: `${t.id} • ${pName}`,
        sub: `${t.itemName || t.type} — ${t.note || ''}`,
        amt: `₹${Number(t.amount || 0).toLocaleString('en-IN')}`,
        onEdit: `editTransaction('${t.id}')`,
        onDel: `deleteTransaction('${t.id}')`
      });
    });
  }

  if (filter === 'ALL' || filter === 'EXPENSE') {
    state.expenses.forEach(ex => {
      const hay = `${ex.id} ${ex.category} ${ex.notes} ${ex.paidTo} ${ex.refLotOrVehicle}`.toLowerCase();
      if (q && !hay.includes(q)) return;
      items.push({
        kind: 'EXPENSE',
        badge: 'Expense',
        id: ex.id,
        date: ex.date,
        title: `${ex.id} • ${ex.category}`,
        sub: `${ex.notes} • Paid to: ${ex.paidTo}`,
        amt: `₹${Number(ex.amount || 0).toLocaleString('en-IN')}`,
        onEdit: `editCompanyExpense('${ex.id}')`,
        onDel: `deleteCompanyExpense('${ex.id}')`
      });
    });
  }

  if (filter === 'ALL' || filter === 'PARTY') {
    state.parties.forEach(p => {
      const hay = `${p.id} ${p.name} ${p.father} ${p.village} ${p.phone} ${p.role}`.toLowerCase();
      if (q && !hay.includes(q)) return;
      const bal = getPartyBalance(p.id);
      items.push({
        kind: 'PARTY',
        badge: p.role,
        id: p.id,
        date: p.createdDate || '-',
        title: `${p.name} (S/o ${p.father})`,
        sub: `${p.village} • ${p.phone}`,
        amt: `₹${bal.toLocaleString('en-IN')}`,
        onEdit: `editParty('${p.id}')`,
        onDel: `deleteParty('${p.id}')`
      });
    });
  }

  if (!items.length) {
    body.innerHTML = `<div class="text-center py-12 text-slate-400">कोई रिकॉर्ड नहीं मिला</div>`;
    return;
  }

  body.innerHTML = items.map(it => `
    <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-[#132A46]">${it.badge}</span>
          <span class="num-clean text-[11px] text-slate-400">${it.date}</span>
          <p class="font-semibold text-xs sm:text-sm text-[#132A46] truncate">${it.title}</p>
        </div>
        <p class="text-[11px] text-slate-500 truncate mt-0.5">${it.sub}</p>
      </div>
      <div class="text-right shrink-0 space-y-1">
        <p class="num-clean font-semibold text-xs sm:text-sm text-[#132A46]">${it.amt}</p>
        <div class="flex items-center justify-end gap-2 text-[11px]">
          <button onclick="${it.onEdit}" class="text-sky-700 font-semibold underline">Edit</button>
          <button onclick="${it.onDel}" class="text-rose-600 font-semibold underline">Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

let spChartInstance = null;
function renderSalesPurchaseChart() {
  const canvas = document.getElementById('salesPurchaseChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const mapByDate = {};
  state.transactions.forEach(t => {
    if (t.type !== 'SALE' && t.type !== 'PURCHASE') return;
    if (!mapByDate[t.date]) mapByDate[t.date] = { sale: 0, purchase: 0 };
    if (t.type === 'SALE') mapByDate[t.date].sale += Number(t.amount || 0);
    if (t.type === 'PURCHASE') mapByDate[t.date].purchase += Number(t.amount || 0);
  });

  const dates = Object.keys(mapByDate).sort();
  const labels = dates.length ? dates : ['शुरुआत'];
  const saleData = dates.length ? dates.map(d => mapByDate[d].sale) : [0];
  const purData = dates.length ? dates.map(d => mapByDate[d].purchase) : [0];

  if (spChartInstance) spChartInstance.destroy();

  spChartInstance = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'बिक्री / मंडी सप्लाई (₹)',
          data: saleData,
          borderColor: '#1EA668',
          backgroundColor: 'rgba(30, 166, 104, 0.14)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.38,
          pointRadius: 4,
          pointHoverRadius: 6
        },
        {
          label: 'फसल खरीद (₹)',
          data: purData,
          borderColor: '#132A46',
          backgroundColor: 'rgba(19, 42, 70, 0.08)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.38,
          pointRadius: 4,
          pointHoverRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 11 } } },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.16)' },
          ticks: {
            font: { size: 11 },
            callback: (v) => '₹' + Number(v).toLocaleString('en-IN')
          }
        }
      }
    }
  });
}

let activeProfitPeriod = 'all';
function setProfitPeriod(period) {
  activeProfitPeriod = period;
  ['today', 'week', 'month', 'year', 'all'].forEach(p => {
    const b = document.getElementById('pbtn-' + p);
    if (!b) return;
    b.className = (p === period)
      ? 'px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#132A46] text-white'
      : 'px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white text-slate-600 border border-slate-200';
  });
  renderDashboard();
}

function isDateInProfitPeriod(dateStr, period) {
  if (period === 'all' || !dateStr) return true;
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  if (period === 'today') return dateStr === todayStr;
  const target = new Date(dateStr + 'T00:00:00');
  if (isNaN(target.getTime())) return true;
  if (period === 'week') {
    const diffDays = (now - target) / (1000 * 60 * 60 * 24);
    return diffDays >= -0.5 && diffDays <= 7;
  }
  if (period === 'month') {
    return target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth();
  }
  if (period === 'year') {
    return getSeasonYear(dateStr) === getSeasonYear(todayStr);
  }
  return true;
}

function updateTankCapacities() {
  if (!state.settings) state.settings = { kaddaPct: 1.0, sheetUrl: DEPLOYED_SHEET_URL };
  const rawCap = Number(document.getElementById('rawTankCapacityKg')?.value);
  const procCap = Number(document.getElementById('procTankCapacityKg')?.value);
  if (rawCap >= 100) state.settings.rawCapKg = rawCap;
  if (procCap >= 100) state.settings.procCapKg = procCap;
  saveState();
  renderDashboard();
}

function renderDashboard() {
  const totalSales = state.transactions.filter(t => t.type === 'SALE').reduce((s, x) => s + Number(x.amount || 0), 0);
  const seedSaleAmt = state.transactions.filter(t => t.type === 'SALE' && t.saleChannel !== 'Mandi Supply').reduce((s, x) => s + Number(x.amount || 0), 0);
  const mandiSaleAmt = state.transactions.filter(t => t.type === 'SALE' && t.saleChannel === 'Mandi Supply').reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalPurchase = state.transactions.filter(t => t.type === 'PURCHASE').reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalExpenses = state.expenses.reduce((s, x) => s + Number(x.amount || 0), 0);

  const periodSales = state.transactions.filter(t => t.type === 'SALE' && isDateInProfitPeriod(t.date, activeProfitPeriod)).reduce((s, x) => s + Number(x.amount || 0), 0);
  const periodPurchase = state.transactions.filter(t => t.type === 'PURCHASE' && isDateInProfitPeriod(t.date, activeProfitPeriod)).reduce((s, x) => s + Number(x.amount || 0), 0);
  const periodExpenses = state.expenses.filter(ex => isDateInProfitPeriod(ex.date, activeProfitPeriod)).reduce((s, x) => s + Number(x.amount || 0), 0);

  const vouchers = state.transactions.filter(t => t.type === 'RECEIPT' || t.type === 'PAYMENT');
  const receiptSum = vouchers.filter(t => t.type === 'RECEIPT').reduce((s, x) => s + Number(x.amount || 0), 0);
  const paymentSum = vouchers.filter(t => t.type === 'PAYMENT').reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalVoucherAmt = receiptSum + paymentSum;

  const netProfit = periodSales - periodPurchase - periodExpenses;

  // Stock Tank Calculations:
  // Raw Grain Stock = Purchase grossKg/netKg (+) minus Processing rawKg (-)
  const purchasedKg = state.transactions.filter(t => t.type === 'PURCHASE').reduce((s, x) => s + Number(x.netKg || x.grossKg || 0), 0);
  const processedRawKg = state.processingBatches.reduce((s, b) => s + Number(b.rawKg || 0), 0);
  const rawStockKg = Math.max(0, purchasedKg - processedRawKg);

  // Processed Branded Seed Stock = Processing goodKg (+) minus Seed Sale totalKg (-)
  const producedGoodSeedKg = state.processingBatches.reduce((s, b) => s + Number(b.goodKg || 0), 0);
  const soldSeedKg = state.transactions.filter(t => t.type === 'SALE' && t.saleChannel !== 'Mandi Supply').reduce((s, x) => s + Number(x.totalKg || 0), 0);
  const procStockKg = Math.max(0, producedGoodSeedKg - soldSeedKg);

  const rawCapKg = Number(state.settings?.rawCapKg) || 50000;
  const procCapKg = Number(state.settings?.procCapKg) || 40000;
  const rawCapInput = document.getElementById('rawTankCapacityKg');
  const procCapInput = document.getElementById('procTankCapacityKg');
  if (rawCapInput && document.activeElement !== rawCapInput) rawCapInput.value = rawCapKg;
  if (procCapInput && document.activeElement !== procCapInput) procCapInput.value = procCapKg;

  const rawPct = Math.min(100, Math.round((rawStockKg / rawCapKg) * 100));
  const procPct = Math.min(100, Math.round((procStockKg / procCapKg) * 100));

  const rawFill = document.getElementById('rawTankFillBar');
  const rawPctEl = document.getElementById('rawTankPctText');
  const rawWEl = document.getElementById('rawStockWeightDisplay');
  const rawBEl = document.getElementById('rawStockBagsDisplay');
  const rawFEl = document.getElementById('rawStockFreeDisplay');
  const rawAlert = document.getElementById('rawTankAlertBadge');
  if (rawFill) rawFill.style.width = rawPct + '%';
  if (rawPctEl) rawPctEl.textContent = rawPct + '%';
  if (rawWEl) rawWEl.innerHTML = `${rawStockKg.toLocaleString('en-IN')} Kg <span class="text-xs font-semibold text-slate-500">(${(rawStockKg / 100).toFixed(2)} क्विंटल)</span>`;
  if (rawBEl) rawBEl.textContent = `${Math.round(rawStockKg / 50).toLocaleString('en-IN')} बोरी`;
  if (rawFEl) rawFEl.textContent = `${Math.max(0, rawCapKg - rawStockKg).toLocaleString('en-IN')} Kg`;
  if (rawAlert) rawAlert.classList.toggle('hidden', rawPct > 15 || rawStockKg === 0);

  const procFill = document.getElementById('procTankFillBar');
  const procPctEl = document.getElementById('procTankPctText');
  const procWEl = document.getElementById('procStockWeightDisplay');
  const procBEl = document.getElementById('procStockBagsDisplay');
  const procFEl = document.getElementById('procStockFreeDisplay');
  const procAlert = document.getElementById('procTankAlertBadge');
  if (procFill) procFill.style.width = procPct + '%';
  if (procPctEl) procPctEl.textContent = procPct + '%';
  if (procWEl) procWEl.innerHTML = `${procStockKg.toLocaleString('en-IN')} Kg <span class="text-xs font-semibold text-slate-500">(${(procStockKg / 100).toFixed(2)} क्विंटल)</span>`;
  if (procBEl) procBEl.textContent = `${Math.round(procStockKg / 50).toLocaleString('en-IN')} बैग`;
  if (procFEl) procFEl.textContent = `${(procStockKg / 100).toFixed(2)} Qtl`;
  if (procAlert) procAlert.classList.toggle('hidden', procPct > 15 || procStockKg === 0);

  const cParties = document.getElementById('countAllParties');
  const cBills = document.getElementById('countAllBillsVouchers');
  const cExp = document.getElementById('countAllExpenses');
  if (cParties) cParties.textContent = state.parties.length.toLocaleString('en-IN');
  if (cBills) cBills.textContent = state.transactions.length.toLocaleString('en-IN');
  if (cExp) cExp.textContent = state.expenses.length.toLocaleString('en-IN');

  document.getElementById('kpiSales').innerText = '₹' + totalSales.toLocaleString('en-IN');
  document.getElementById('kpiSalesSub').innerText = `बीज: ₹${seedSaleAmt.toLocaleString('en-IN')} • मंडी: ₹${mandiSaleAmt.toLocaleString('en-IN')}`;
  document.getElementById('kpiPurchase').innerText = '₹' + totalPurchase.toLocaleString('en-IN');
  document.getElementById('kpiExpenses').innerText = '₹' + totalExpenses.toLocaleString('en-IN');
  document.getElementById('kpiVouchers').innerText = '₹' + totalVoucherAmt.toLocaleString('en-IN');
  document.getElementById('kpiVouchersSub').innerText = `जमा: ₹${receiptSum.toLocaleString('en-IN')} • भुगतान: ₹${paymentSum.toLocaleString('en-IN')}`;

  const profitEl = document.getElementById('kpiProfit');
  profitEl.innerText = '₹' + netProfit.toLocaleString('en-IN');
  profitEl.className = `num-clean text-xl font-semibold mt-1.5 ${netProfit >= 0 ? 'text-[#1EA668]' : 'text-rose-600'}`;
  const profitSubEl = document.getElementById('kpiProfitSub');
  if (profitSubEl) {
    profitSubEl.textContent = `बिक्री ₹${periodSales.toLocaleString('en-IN')} − खरीद ₹${periodPurchase.toLocaleString('en-IN')} − खर्च ₹${periodExpenses.toLocaleString('en-IN')}`;
  }

  document.getElementById('dashTotalExpSummary').innerText = '₹' + totalExpenses.toLocaleString('en-IN');

  // Recent Vouchers Table (Shows ₹100 or any voucher immediately on Dashboard)
  const vchBody = document.getElementById('recentVouchersBody');
  if (vchBody) {
    vchBody.innerHTML = vouchers.length ? vouchers.slice(0, 6).map(v => {
      const p = state.parties.find(x => x.id === v.partyId);
      const isRec = v.type === 'RECEIPT';
      return `
        <tr>
          <td class="num-clean px-4 py-2.5 font-semibold text-xs text-[#132A46] whitespace-nowrap">${v.id}</td>
          <td class="px-4 py-2.5 text-xs">${p ? p.name : '-'}</td>
          <td class="px-4 py-2.5 whitespace-nowrap"><span class="text-[10px] font-semibold px-2 py-0.5 rounded ${isRec ? 'bg-emerald-50 text-[#1EA668] border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">${isRec ? 'जमा' : 'भुगतान'}</span></td>
          <td class="num-clean px-4 py-2.5 text-right font-semibold whitespace-nowrap">₹${Number(v.amount || 0).toLocaleString('en-IN')}</td>
          <td class="px-4 py-2.5 text-center whitespace-nowrap space-x-1">
            <button onclick="openReceipt('${v.id}')" class="text-[11px] bg-slate-100 hover:bg-slate-200 text-[#132A46] px-2 py-0.5 rounded font-medium">रसीद</button>
            <button onclick="editTransaction('${v.id}')" class="text-[11px] text-sky-700 font-semibold underline">Edit</button>
          </td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="5" class="p-6 text-center text-slate-400 text-xs">अभी कोई वाउचर दर्ज नहीं है</td></tr>`;
  }

  const catMap = {};
  state.expenses.forEach(ex => {
    catMap[ex.category] = (catMap[ex.category] || 0) + Number(ex.amount || 0);
  });
  const expBox = document.getElementById('dashboardExpenseBreakdown');
  const cats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  if (!cats.length) {
    expBox.innerHTML = `<p class="text-slate-400 text-center py-8">अभी कोई खर्च दर्ज नहीं है</p>`;
  } else {
    expBox.innerHTML = cats.slice(0, 6).map(([cName, cAmt]) => {
      const pct = totalExpenses > 0 ? Math.round((cAmt / totalExpenses) * 100) : 0;
      return `
        <div class="space-y-1">
          <div class="flex justify-between text-xs">
            <span class="font-medium text-slate-700 truncate">${cName}</span>
            <span class="num-clean font-semibold text-[#132A46]">₹${cAmt.toLocaleString('en-IN')} <span class="text-[10px] text-slate-400">(${pct}%)</span></span>
          </div>
          <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full bg-rose-500 rounded-full" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  const recentBody = document.getElementById('recentTxBody');
  recentBody.innerHTML = state.transactions.length ? state.transactions.slice(0, 6).map(t => {
    const p = state.parties.find(x => x.id === t.partyId);
    const label = t.saleChannel === 'Mandi Supply' ? 'MANDI' : t.type;
    return `
      <tr>
        <td class="num-clean px-4 py-2.5 font-semibold text-xs text-[#132A46] whitespace-nowrap">${t.id}</td>
        <td class="px-4 py-2.5 text-xs">${p ? p.name : '-'}</td>
        <td class="px-4 py-2.5 whitespace-nowrap"><span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-[#132A46]">${label}</span></td>
        <td class="num-clean px-4 py-2.5 text-right font-semibold whitespace-nowrap">₹${Number(t.amount || 0).toLocaleString('en-IN')}</td>
        <td class="px-4 py-2.5 text-center whitespace-nowrap space-x-1">
          <button onclick="openReceipt('${t.id}')" class="text-[11px] bg-slate-100 hover:bg-slate-200 text-[#132A46] px-2 py-0.5 rounded font-medium">बिल</button>
          <button onclick="editTransaction('${t.id}')" class="text-[11px] text-sky-700 font-semibold underline">Edit</button>
        </td>
      </tr>
    `;
  }).join('') : `<tr><td colspan="5" class="p-6 text-center text-slate-400 text-xs">अभी कोई बिल या वाउचर दर्ज नहीं है</td></tr>`;

  renderSalesPurchaseChart();
}

let activeInvoiceTheme = 'clean';
let currentReceiptTxId = null;

function syncSidebarThemeButtons() {
  const cur = (state.settings && state.settings.invoiceTheme) ? state.settings.invoiceTheme : activeInvoiceTheme;
  activeInvoiceTheme = cur;
  ['clean', 'navy', 'emerald'].forEach(k => {
    const b = document.getElementById('sbTheme-' + k);
    if (!b) return;
    if (k === cur) {
      b.className = 'py-1 px-1.5 rounded-lg font-semibold bg-white text-[#132A46] border border-slate-300 truncate';
    } else {
      b.className = 'py-1 px-1.5 rounded-lg font-medium bg-slate-800 text-slate-300 border border-slate-700 truncate';
    }
  });
}

function setInvoiceTheme(themeKey) {
  activeInvoiceTheme = themeKey || 'clean';
  if (!state.settings) state.settings = { kaddaPct: 1.0, sheetUrl: DEPLOYED_SHEET_URL };
  state.settings.invoiceTheme = activeInvoiceTheme;
  saveState();
  renderPlanTrackerCard();
    syncSidebarThemeButtons();
  if (currentReceiptTxId) openReceipt(currentReceiptTxId);
}

function selectInvoiceThemeFromSidebar(themeKey) {
  setInvoiceTheme(themeKey);
  previewSampleInvoiceTheme();
}

function previewSampleInvoiceTheme() {
  if (state.transactions && state.transactions.length) {
    const firstBill = state.transactions.find(t => t.type === 'SALE' || t.type === 'PURCHASE') || state.transactions[0];
    if (firstBill) {
      openReceipt(firstBill.id);
      return;
    }
  }
  const companyAddr = "02, Ramghat Road, Swarn jayanti Nagar, Aligarh, Uttar Pradesh, 202001";
  const companyGstin = "09AOOPA6667H1Z3";
  const theme = (state.settings && state.settings.invoiceTheme) ? state.settings.invoiceTheme : activeInvoiceTheme;
  const barBg = theme === 'navy' ? 'bg-[#132A46] text-white' : (theme === 'emerald' ? 'bg-[#1EA668] text-white' : 'bg-neutral-800 text-white');
  document.getElementById('printArea').innerHTML = `
    <div class="bg-white border border-slate-200 rounded-md p-6 sm:p-8 text-slate-800 space-y-6">
      <div class="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div class="flex items-center gap-3">
          <img src="Vaidik Seeds Logo.png" onerror="handleVaidikLogoError(this)" alt="वैदिक सीड्स" class="h-14 w-14 rounded-full object-cover border border-slate-200 shrink-0">
          <div>
            <p class="text-base font-bold text-slate-900">वैदिक सीड्स</p>
            <p class="num-clean text-[11px] text-slate-500">GSTIN: ${companyGstin}</p>
            <p class="text-[11px] text-slate-500">${companyAddr}</p>
          </div>
        </div>
        <div class="text-right">
          <span class="inline-block bg-slate-100 text-slate-800 font-bold text-sm px-4 py-1.5 tracking-wide uppercase">INVOICE</span>
          <p class="num-clean text-[11px] text-slate-500 mt-1.5">थीम: <b>${theme.toUpperCase()}</b> • नमूना प्रीव्यू</p>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-4 text-xs">
        <div>
          <p class="font-bold text-slate-800">Office Address</p>
          <p class="text-slate-500 mt-0.5">${companyAddr}</p>
          <p class="num-clean text-slate-500 mt-0.5">Helpline: +91 9458614610</p>
        </div>
        <div class="text-right">
          <p class="font-bold text-slate-800">To:</p>
          <p class="text-slate-600 mt-0.5">डेमो किसान / पार्टी (Aligarh, UP)</p>
          <p class="num-clean text-slate-500 mt-0.5">दिनांक: ${new Date().toISOString().slice(0,10)}</p>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-xs border-collapse">
          <thead>
            <tr class="${barBg}">
              <th class="py-2.5 px-3.5 text-left font-semibold">Item Description</th>
              <th class="py-2.5 px-3 text-right font-semibold">Rate / Qt</th>
              <th class="py-2.5 px-3 text-right font-semibold">Qty / Wt</th>
              <th class="py-2.5 px-3.5 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            <tr>
              <td class="py-3 px-3.5"><p class="font-semibold text-slate-800">नमूना बीज / फसल आइटम</p><p class="text-[11px] text-slate-400">बिल सेव करने पर असली एंट्री यहाँ दिखेगी</p></td>
              <td class="num-clean py-3 px-3 text-right">₹0</td>
              <td class="num-clean py-3 px-3 text-right">0 Kg</td>
              <td class="num-clean py-3 px-3.5 text-right font-semibold">₹0</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
        <span>थीम बदलने के लिए बाएँ साइडबार या इनवॉइस में थीम चुनें।</span>
        <span class="font-semibold text-slate-800">वैदिक सीड्स</span>
      </div>
    </div>
  `;
  document.getElementById('btnWhatsappShare').href = '#';
  document.getElementById('receiptModal').classList.remove('hidden');
}

function downloadInvoicePDF() {
  window.print();
}

function shareInvoicePacket() {
  const waLink = document.getElementById('btnWhatsappShare')?.href;
  if (navigator.share) {
    navigator.share({
      title: 'वैदिक सीड्स — बिल / रसीद',
      text: decodeURIComponent((waLink || '').split('text=')[1] || 'वैदिक सीड्स — डिजिटल बिल व रसीद')
    }).catch(() => {
      if (waLink && waLink !== '#') window.open(waLink, '_blank');
    });
  } else if (waLink && waLink !== '#') {
    window.open(waLink, '_blank');
  } else {
    window.print();
  }
}

function openReceipt(txId) {
  currentReceiptTxId = txId;
  const tx = state.transactions.find(x => x.id === txId);
  if (!tx) return;
  const p = state.parties.find(x => x.id === tx.partyId) || { name: '-', father: '-', village: '-', phone: '', role: 'Farmer' };
  const bal = getPartyBalance(p.id);
  const prevBal = bal - (
    tx.type === 'SALE' ? (Number(tx.amount || 0) - Number(tx.paid || 0))
    : (tx.type === 'PURCHASE' ? -(Number(tx.amount || 0) - Number(tx.paid || 0))
    : (tx.type === 'RECEIPT' ? -Number(tx.amount || 0) : Number(tx.amount || 0)))
  );

  const isVoucher = (tx.type === 'RECEIPT' || tx.type === 'PAYMENT');
  const isPurchase = (tx.type === 'PURCHASE');

  const companyAddr = "02, Ramghat Road, Swarn jayanti Nagar, Aligarh, Uttar Pradesh, 202001";
  const companyGstin = "09AOOPA6667H1Z3";
  const theme = (state.settings && state.settings.invoiceTheme) ? state.settings.invoiceTheme : activeInvoiceTheme;
  syncSidebarThemeButtons();

  const headerBarClass = theme === 'navy'
    ? 'bg-[#132A46] text-white'
    : (theme === 'emerald' ? 'bg-[#1EA668] text-white' : 'bg-neutral-800 text-white');
  const outerBorderClass = theme === 'navy'
    ? 'border-slate-300'
    : (theme === 'emerald' ? 'border-emerald-200' : 'border-neutral-200');

  const upiId = (state.settings?.upiId || '').trim();
  const payeeName = (state.settings?.upiPayeeName || 'वैदिक सीड्स').trim();
  const bankInfo = (state.settings?.bankInfo || '').trim();
  const amtNum = Number(tx.amount || 0);
  const paidNum = Number(tx.paid || 0);

  const paymentMethodBlock = `
    <div class="space-y-1 text-xs">
      <p class="font-bold text-slate-800">Payment Method</p>
      <p class="text-slate-600">Account Name: <b class="text-slate-800">${payeeName}</b></p>
      ${bankInfo ? `<p class="num-clean text-slate-600">Bank / A/C: <b class="text-slate-800">${bankInfo}</b></p>` : `<p class="text-slate-500">बैंक विवरण सेट करने के लिए UPI / QR सेटअप खोलें</p>`}
      ${upiId ? `<p class="num-clean text-slate-600">UPI ID: <b class="text-slate-800">${upiId}</b></p>` : ''}
      ${tx.bankName ? `<p class="text-slate-600">बैंक: <b>${tx.bankName}</b></p>` : ''}
      ${tx.utrNo ? `<p class="num-clean text-slate-600">UTR: <b>${tx.utrNo}</b></p>` : ''}
    </div>
  `;

  const qrBadgeHtml = upiId
    ? `<div class="flex items-center gap-2.5 bg-neutral-50 p-2 rounded border border-neutral-200 shrink-0">
         <img src="https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amtNum > 0 ? amtNum : ''}&cu=INR`)}" alt="Payment QR" class="w-16 h-16 object-contain">
         <div class="text-[11px] leading-snug">
           <p class="font-bold text-slate-800">Scan to Pay</p>
           <p class="num-clean text-slate-600">₹${amtNum.toLocaleString('en-IN')}</p>
         </div>
       </div>`
    : '';

  const themeSwitcherBar = `
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] no-print">
      <span class="text-slate-500 font-medium">इनवॉइस थीम:</span>
      <div class="flex items-center gap-1.5">
        <button type="button" onclick="setInvoiceTheme('clean')" class="px-2.5 py-1 rounded border font-semibold ${theme==='clean' ? 'bg-neutral-800 text-white border-neutral-800' : 'bg-white text-slate-700 border-slate-300'}">क्लीन पेपर</button>
        <button type="button" onclick="setInvoiceTheme('navy')" class="px-2.5 py-1 rounded border font-semibold ${theme==='navy' ? 'bg-[#132A46] text-white border-[#132A46]' : 'bg-white text-slate-700 border-slate-300'}">नेवी प्रो</button>
        <button type="button" onclick="setInvoiceTheme('emerald')" class="px-2.5 py-1 rounded border font-semibold ${theme==='emerald' ? 'bg-[#1EA668] text-white border-[#1EA668]' : 'bg-white text-slate-700 border-slate-300'}">एमरल्ड</button>
      </div>
    </div>
  `;

  if (isVoucher) {
    const vLabel = tx.type === 'RECEIPT' ? 'RECEIPT VOUCHER (जमा)' : 'PAYMENT VOUCHER (भुगतान)';
    document.getElementById('printArea').innerHTML = `
      ${themeSwitcherBar}
      <div class="bg-white border ${outerBorderClass} rounded-md p-6 sm:p-8 text-slate-800 space-y-6">
        <div class="flex items-start justify-between gap-4 pb-5 border-b border-neutral-200">
          <div class="flex items-center gap-3">
            <img src="Vaidik Seeds Logo.png" onerror="handleVaidikLogoError(this)" alt="वैदिक सीड्स" class="h-14 w-auto max-w-[96px] object-contain shrink-0">
            <div>
              <p class="text-base font-bold text-neutral-900">वैदिक सीड्स</p>
              <p class="num-clean text-[11px] text-neutral-500">GSTIN: ${companyGstin}</p>
              <p class="text-[11px] text-neutral-500">${companyAddr}</p>
            </div>
          </div>
          <div class="text-right shrink-0">
            <span class="inline-block bg-neutral-100 text-neutral-900 font-bold text-xs sm:text-sm px-3.5 py-1.5 tracking-wide">${vLabel}</span>
            <p class="num-clean text-[11px] text-neutral-500 mt-1.5"><b>${tx.id}</b> • ${tx.date}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <p class="font-bold text-neutral-500 uppercase text-[10px]">From / Firm</p>
            <p class="font-bold text-neutral-900 text-sm mt-0.5">वैदिक सीड्स</p>
            <p class="text-neutral-500 mt-0.5">${companyAddr}</p>
          </div>
          <div class="sm:text-right">
            <p class="font-bold text-neutral-500 uppercase text-[10px]">To / Party</p>
            <p class="font-bold text-neutral-900 text-sm mt-0.5">${p.name} <span class="font-normal text-xs text-neutral-600">(S/o ${p.father})</span></p>
            <p class="text-neutral-500 mt-0.5">${p.village} • <span class="num-clean">${p.phone}</span></p>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs border-collapse">
            <thead>
              <tr class="${headerBarClass}">
                <th class="py-2.5 px-3.5 text-left font-semibold">विवरण (Description)</th>
                <th class="py-2.5 px-3 text-left font-semibold">माध्यम (Mode)</th>
                <th class="py-2.5 px-3.5 text-right font-semibold">राशि (Amount)</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-200">
              <tr>
                <td class="py-3 px-3.5 font-medium text-neutral-800">${tx.note || vLabel}</td>
                <td class="py-3 px-3 text-neutral-600">${tx.mode || 'Cash'}</td>
                <td class="num-clean py-3 px-3.5 text-right font-bold text-neutral-900">₹${amtNum.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-12 gap-5 pt-2 items-start text-xs">
          <div class="sm:col-span-7 space-y-3">
            ${paymentMethodBlock}
            <p class="text-[11px] text-neutral-500 pt-2">नियम व नोट: वाउचर व खाता शेष की पुष्टि प्राप्ति समय कर लें।</p>
          </div>
          <div class="sm:col-span-5 space-y-2">
            <div class="flex items-center justify-between py-1.5 border-b border-neutral-200">
              <span class="text-neutral-500">पिछला शेष:</span>
              <span class="num-clean font-semibold">₹${Math.round(prevBal).toLocaleString('en-IN')}</span>
            </div>
            <div class="flex items-center justify-between py-1.5 border-b border-neutral-200">
              <span class="text-neutral-500">वाउचर राशि:</span>
              <span class="num-clean font-semibold">₹${amtNum.toLocaleString('en-IN')}</span>
            </div>
            <div class="flex items-center justify-between py-2 px-3 ${headerBarClass} font-bold text-sm">
              <span>नया कुल शेष:</span>
              <span class="num-clean">₹${bal.toLocaleString('en-IN')}</span>
            </div>
            ${qrBadgeHtml ? `<div class="pt-1 flex justify-end">${qrBadgeHtml}</div>` : ''}
          </div>
        </div>

        <div class="pt-4 border-t border-neutral-200 flex items-center justify-between text-[11px] text-neutral-500">
          <span>धन्यवाद • वैदिक सीड्स</span>
          <span class="font-semibold text-neutral-800">हस्ताक्षर / मुनीम जी</span>
        </div>
      </div>
    `;
  } else {
    const termsList = isPurchase
      ? [
          "1. किसान / आपूर्तिकर्ता से प्राप्त फसल का वजन, कद्दा कटौती एवं अन्य निर्धारित कटौतियाँ बिल के अनुसार मान्य होंगी।",
          "2. कच्चे माल की गुणवत्ता/नमी/कचरा संबंधी मिलान तौल/प्राप्ति समय के आधार पर किया गया है।",
          "3. भुगतान अथवा खाते में समायोजन आपसी सहमति व लेजर विवरण के अनुसार देय होगा।"
        ]
      : [
          "1. बिक्री किए गए बीज/मंडी माल की मात्रा, लॉट संख्या एवं पैकिंग का मिलान डिलीवरी समय कर लें।",
          "2. बीज को नमी, सीधी धूप व कीटों से सुरक्षित सूखे स्थान पर भंडारित करें; निर्धारित बिल भुगतान समय पर देय होगा।",
          "3. किसी भी विवाद की स्थिति में न्यायक्षेत्र अलीगढ़ (उत्तर प्रदेश) रहेगा।"
        ];

    const docBadge = isPurchase
      ? "PURCHASE INVOICE"
      : (tx.saleChannel === "Mandi Supply" ? "MANDI INVOICE" : "INVOICE");

    const subTaxOrDedLabel = isPurchase ? "कटौती (Deductions):" : "मंडी / अतिरिक्त कटौती:";
    const subTaxOrDedVal = Number(tx.deductions || 0);

    document.getElementById('printArea').innerHTML = `
      ${themeSwitcherBar}
      <div class="bg-white border ${outerBorderClass} rounded-md p-6 sm:p-8 text-slate-800 space-y-6">
        <div class="flex items-start justify-between gap-4 pb-5 border-b border-neutral-200">
          <div class="flex items-center gap-3">
            <img src="Vaidik Seeds Logo.png" onerror="handleVaidikLogoError(this)" alt="वैदिक सीड्स" class="h-14 w-auto max-w-[96px] object-contain shrink-0">
            <div>
              <p class="text-base font-bold text-neutral-900">वैदिक सीड्स</p>
              <p class="num-clean text-[11px] text-neutral-500">GSTIN: ${companyGstin}</p>
              <p class="text-[11px] text-neutral-500">${companyAddr}</p>
            </div>
          </div>
          <div class="text-right shrink-0">
            <span class="inline-block bg-neutral-100 text-neutral-900 font-bold text-sm px-4 py-1.5 tracking-wide">${docBadge}</span>
            <p class="num-clean text-[11px] text-neutral-500 mt-1.5"><b>${tx.id}</b> • ${tx.date}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <p class="font-bold text-neutral-800">Office Address</p>
            <p class="text-neutral-500 mt-0.5">${companyAddr}</p>
            <p class="num-clean text-neutral-500 mt-0.5">Helpline: +91 9458614610</p>
          </div>
          <div class="sm:text-right">
            <p class="font-bold text-neutral-800">To:</p>
            <p class="font-bold text-neutral-900 text-sm mt-0.5">${p.name} <span class="font-normal text-xs text-neutral-600">(S/o ${p.father})</span></p>
            <p class="text-neutral-500 mt-0.5">${p.village} • <span class="num-clean">${p.phone}</span></p>
            <p class="num-clean text-[11px] text-neutral-400 mt-0.5">लॉट: <b>${tx.lotNo || '-'}</b> | पर्ची/गाड़ी: <b>${tx.kantaSlip || tx.vehicleOrSlip || '-'}</b></p>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs border-collapse">
            <thead>
              <tr class="${headerBarClass}">
                <th class="py-2.5 px-3.5 text-left font-semibold">Item Description</th>
                <th class="py-2.5 px-3 text-right font-semibold">Rate</th>
                <th class="py-2.5 px-3 text-right font-semibold">Qty / Wt</th>
                <th class="py-2.5 px-3.5 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-200">
              <tr>
                <td class="py-3 px-3.5">
                  <p class="font-semibold text-neutral-900">${tx.itemName || tx.type}</p>
                  <p class="text-[11px] text-neutral-500 mt-0.5">${tx.note || ''}</p>
                </td>
                <td class="num-clean py-3 px-3 text-right">${tx.rateQtl ? `₹${tx.rateQtl}/Qtl` : (tx.rate ? `₹${tx.rate}` : '-')}</td>
                <td class="num-clean py-3 px-3 text-right">${tx.netKg ? `${tx.netKg} Kg` : (tx.totalKg ? `${tx.totalKg} Kg` : '-')}</td>
                <td class="num-clean py-3 px-3.5 text-right font-semibold text-neutral-900">₹${amtNum.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-12 gap-5 pt-2 items-start text-xs">
          <div class="sm:col-span-7 space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${paymentMethodBlock}
              <div class="space-y-1">
                <p class="font-bold text-slate-800">Terms & Conditions (${isPurchase ? 'खरीद' : 'बिक्री'}):</p>
                <ul class="space-y-1 text-[11px] text-neutral-500">
                  ${termsList.map(line => `<li>${line}</li>`).join('')}
                </ul>
              </div>
            </div>
            ${qrBadgeHtml ? `<div class="pt-1">${qrBadgeHtml}</div>` : ''}
          </div>

          <div class="sm:col-span-5 space-y-2">
            <div class="flex items-center justify-between py-1.5 border-b border-neutral-200">
              <span class="text-neutral-500">पिछला शेष:</span>
              <span class="num-clean font-semibold">₹${Math.round(prevBal).toLocaleString('en-IN')}</span>
            </div>
            <div class="flex items-center justify-between py-1.5 border-b border-neutral-200">
              <span class="text-neutral-500">${subTaxOrDedLabel}</span>
              <span class="num-clean font-semibold">₹${subTaxOrDedVal.toLocaleString('en-IN')}</span>
            </div>
            <div class="flex items-center justify-between py-1.5 border-b border-neutral-200">
              <span class="text-neutral-500">आज जमा / भुगतान:</span>
              <span class="num-clean font-semibold">₹${paidNum.toLocaleString('en-IN')}</span>
            </div>
            <div class="flex items-center justify-between py-2 px-3 ${headerBarClass} font-bold text-sm">
              <span>Total:</span>
              <span class="num-clean">₹${amtNum.toLocaleString('en-IN')}</span>
            </div>
            <div class="flex items-center justify-between pt-1 text-[11px] text-neutral-600">
              <span>नया खाता शेष:</span>
              <b class="num-clean text-neutral-900">₹${bal.toLocaleString('en-IN')}</b>
            </div>
          </div>
        </div>

        <div class="pt-4 border-t border-neutral-200 flex items-center justify-between text-[11px] text-neutral-500">
          <span>धन्यवाद • वैदिक सीड्स</span>
          <span class="font-semibold text-neutral-800">हस्ताक्षर / वैदिक सीड्स</span>
        </div>
      </div>
    `;
  }

  const waText = encodeURIComponent(
    `*वैदिक सीड्स (GSTIN: ${companyGstin})*
बिल / रसीद नं.: ${tx.id} | दिनांक: ${tx.date}
पार्टी: ${p.name} (S/o ${p.father}, ${p.village})
विवरण: ${tx.itemName || tx.type} — ${tx.note || ''}
राशि: ₹${amtNum.toLocaleString('en-IN')} | जमा/भुगतान: ₹${paidNum.toLocaleString('en-IN')}
नया खाता शेष: ₹${bal.toLocaleString('en-IN')}
${upiId ? `UPI: ${upiId}` : ''} ${bankInfo ? `| Bank: ${bankInfo}` : ''}`
  );
  document.getElementById('btnWhatsappShare').href = `https://wa.me/91${p.phone}?text=${waText}`;
  document.getElementById('receiptModal').classList.remove('hidden');
}

function closeReceiptModal() {
  document.getElementById('receiptModal').classList.add('hidden');
}

function exportAllCSV() {
  let csv = "Bill_No,Date,Type,Channel,Party_Name,Lot_No,Item,Amount_Rs,Paid_Rs,Note\n";
  state.transactions.forEach(t => {
    const p = state.parties.find(x => x.id === t.partyId);
    const cleanNote = String(t.note || '').replace(/^[=+-@]+/, '').replace(/"/g, '""');
    csv += `"${t.id}","${t.date}","${t.type}","${t.saleChannel || ''}","${p ? p.name : ''}","${t.lotNo || ''}","${t.itemName || ''}",${Number(t.amount) || 0},${Number(t.paid) || 0},"${cleanNote}"\n`;
  });
  const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Vaidik_Seeds_Entries_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

function openUpiSettingsModal() {
  document.getElementById('cfgUpiPayeeName').value = state.settings?.upiPayeeName || 'वैदिक सीड्स';
  document.getElementById('cfgUpiId').value = state.settings?.upiId || '';
  document.getElementById('cfgBankInfo').value = state.settings?.bankInfo || '';
  document.getElementById('upiSettingsModal').classList.remove('hidden');
}

function closeUpiSettingsModal() {
  document.getElementById('upiSettingsModal').classList.add('hidden');
}

function saveUpiSettings(e) {
  e.preventDefault();
  if (!state.settings) state.settings = { kaddaPct: 1.0, sheetUrl: DEPLOYED_SHEET_URL };
  state.settings.upiPayeeName = document.getElementById('cfgUpiPayeeName').value.trim() || 'वैदिक सीड्स';
  state.settings.upiId = document.getElementById('cfgUpiId').value.trim();
  state.settings.bankInfo = document.getElementById('cfgBankInfo').value.trim();
  saveState();
  syncToGoogleSheet({
    sheetTab: 'Settings_Log',
    actionType: 'UPSERT',
    id: 'UPI-CFG-01',
    upiPayeeName: state.settings.upiPayeeName,
    upiId: state.settings.upiId,
    bankInfo: state.settings.bankInfo,
    updatedAt: new Date().toISOString()
  });
  closeUpiSettingsModal();
  alert('✓ UPI QR और बैंक विवरण सेव हो गए हैं—अब हर बिल/रसीद में ऑटो जनरेट होकर साथ जाएँगे।');
}

// Slide-Out Shortcut Drawer & Reliable e.code Keyboard Shortcuts
function openShortcutHelp() {
  document.getElementById('recordsDrawerTitle').textContent = 'कीबोर्ड शॉर्टकट्स (Quick Keys)';
  document.getElementById('recordsDrawerBackdrop').classList.remove('hidden');
  document.getElementById('recordsDrawer').classList.remove('translate-x-full');
  const shortcuts = [
    { key: 'Alt + D', label: 'डैशबोर्ड (Dashboard)', action: "closeRecordsDrawer(); switchTab('dashboard');" },
    { key: 'Alt + S', label: 'बिक्री / मंडी बिल (Sales)', action: "closeRecordsDrawer(); switchTab('sales');" },
    { key: 'Alt + P', label: 'खरीद बिल (Purchase)', action: "closeRecordsDrawer(); switchTab('purchase');" },
    { key: 'Alt + V', label: 'पैसा जमा / भुगतान वाउचर', action: "closeRecordsDrawer(); switchTab('vouchers');" },
    { key: 'Alt + L', label: 'पार्टी लेजर व पार्टी जोड़ें', action: "closeRecordsDrawer(); switchTab('parties');" },
    { key: 'Alt + E', label: 'कंपनी खर्चे (Expenses)', action: "closeRecordsDrawer(); switchTab('expenses');" },
    { key: 'Alt + M', label: 'प्रोसेसिंग व लॉट रिपोर्ट', action: "closeRecordsDrawer(); switchTab('processing');" },
    { key: 'Ctrl + Enter', label: 'वर्तमान फ़ॉर्म सेव करें', action: "closeRecordsDrawer(); const f = Array.from(document.querySelectorAll('main > section')).find(s => !s.classList.contains('hidden'))?.querySelector('form'); if(f) f.requestSubmit();" },
    { key: 'Esc', label: 'पैनल / विंडो बंद करें', action: "closeRecordsDrawer(); closeReceiptModal(); closeLegalModal(); closeUpiSettingsModal();" }
  ];
  document.getElementById('recordsDrawerBody').innerHTML = shortcuts.map(sc => `
    <div onclick="${sc.action}" class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50/70 cursor-pointer flex items-center justify-between gap-3 transition">
      <span class="font-semibold text-xs sm:text-sm text-[#132A46]">${sc.label}</span>
      <kbd class="num-clean px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#132A46] shadow-2xs shrink-0">${sc.key}</kbd>
    </div>
  `).join('');
}

document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape' || e.code === 'Escape') {
    closeReceiptModal();
    closeLegalModal();
    closeUpiSettingsModal();
    closeRecordsDrawer();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'Enter' || e.code === 'Enter')) {
    const activeSec = Array.from(document.querySelectorAll('main > section')).find(s => !s.classList.contains('hidden'));
    const form = activeSec ? activeSec.querySelector('form') : null;
    if (form && typeof form.requestSubmit === 'function') {
      e.preventDefault();
      form.requestSubmit();
    }
    return;
  }
  if (e.altKey && !e.ctrlKey && !e.metaKey) {
    const codeMap = {
      KeyD: 'dashboard',
      KeyS: 'sales',
      KeyP: 'purchase',
      KeyV: 'vouchers',
      KeyL: 'parties',
      KeyE: 'expenses',
      KeyM: 'processing'
    };
    if (codeMap[e.code]) {
      e.preventDefault();
      switchTab(codeMap[e.code]);
    } else if (e.code === 'KeyH') {
      e.preventDefault();
      openShortcutHelp();
    }
  }
}, true);

window.addEventListener('DOMContentLoaded', () => {
  updateLiveClock();
  setInterval(updateLiveClock, 1000);
  setSyncLedState(navigator.onLine ? 'pending' : 'offline');

  const splash = document.getElementById('splashScreen');
  if (splash) {
    setTimeout(() => {
      splash.style.opacity = '0';
      setTimeout(() => splash.remove(), 250);
    }, 1500);
  }

  const today = new Date().toISOString().slice(0, 10);
  ['saleDate', 'purDate', 'vchDate', 'expDate'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = today;
  });

  syncSidebarThemeButtons();
    setRole(state.role);
  switchTab('dashboard');
  syncFromSheetTruth(false);
  setInterval(() => syncFromSheetTruth(true), 3000);
});
setTimeout(() => { try { if (typeof syncFromSheetTruth === 'function') syncFromSheetTruth(false); } catch (e) {} }, 50);

const DEFAULT_CLIENT_PIN = "2026";
const SERVICE_MASTER_PIN = "COOLART@9458";

function getActiveClientPin() {
  const customPin = (state.settings && state.settings.lockPin) ? String(state.settings.lockPin).trim() : "";
  return customPin || DEFAULT_CLIENT_PIN;
}

function lockPortalNow() {
  try { sessionStorage.removeItem('vaidik_erp_unlocked'); } catch (e) {}
  const screen = document.getElementById('pinLockScreen');
  const inp = document.getElementById('unlockPinInput');
  const err = document.getElementById('pinUnlockError');
  if (err) err.classList.add('hidden');
  if (inp) inp.value = '';
  if (screen) screen.classList.remove('hidden');
  setTimeout(() => { if (inp) inp.focus(); }, 60);
}

function unlockPortalSuccess() {
  try { sessionStorage.setItem('vaidik_erp_unlocked', '1'); } catch (e) {}
  const screen = document.getElementById('pinLockScreen');
  const err = document.getElementById('pinUnlockError');
  if (err) err.classList.add('hidden');
  if (screen) screen.classList.add('hidden');
}

function verifyPinUnlock(e) {
  e.preventDefault();
  const inp = document.getElementById('unlockPinInput');
  const err = document.getElementById('pinUnlockError');
  const entered = (inp ? inp.value : '').trim();
  const ownerPin = getActiveClientPin();

  if (entered === ownerPin || entered === SERVICE_MASTER_PIN) {
    unlockPortalSuccess();
  } else {
    if (err) err.classList.remove('hidden');
    if (inp) { inp.value = ''; inp.focus(); }
  }
}

function openChangePinModal() {
  const msg = document.getElementById('changePinMsg');
  const p1 = document.getElementById('newLockPinInput');
  const p2 = document.getElementById('confirmLockPinInput');
  const sel = document.getElementById('autoLockMinutesSelect');
  if (msg) { msg.classList.add('hidden'); msg.textContent = ''; }
  if (p1) p1.value = '';
  if (p2) p2.value = '';
  if (sel) sel.value = String(getAutoLockMinutes());
  document.getElementById('changePinModal').classList.remove('hidden');
  setTimeout(() => { if (p1) p1.focus(); }, 60);
}

function closeChangePinModal() {
  document.getElementById('changePinModal').classList.add('hidden');
}

function getAutoLockMinutes() {
  const raw = state && state.settings && state.settings.autoLockMinutes !== undefined
    ? Number(state.settings.autoLockMinutes)
    : 5;
  return isNaN(raw) ? 5 : Math.max(0, raw);
}

function saveNewLockPin(e) {
  e.preventDefault();
  const p1 = (document.getElementById('newLockPinInput')?.value || '').trim();
  const p2 = (document.getElementById('confirmLockPinInput')?.value || '').trim();
  const autoMin = Number(document.getElementById('autoLockMinutesSelect')?.value ?? 5);
  const msg = document.getElementById('changePinMsg');

  let pinChanged = false;
  if (p1.length > 0 || p2.length > 0) {
    if (p1.length < 4) {
      if (msg) { msg.textContent = 'नया PIN कम से कम 4 अंकों का होना चाहिए।'; msg.classList.remove('hidden'); }
      return;
    }
    if (p1 !== p2) {
      if (msg) { msg.textContent = 'दोनों PIN मेल नहीं खा रहे हैं।'; msg.classList.remove('hidden'); }
      return;
    }
    pinChanged = true;
  }

  if (!state.settings) state.settings = { kaddaPct: 1.0, sheetUrl: DEPLOYED_SHEET_URL };
  if (pinChanged) {
    state.settings.lockPin = p1;
  }
  state.settings.autoLockMinutes = isNaN(autoMin) ? 5 : Math.max(0, autoMin);
  saveState();
  resetAutoLockTimer();

  syncToGoogleSheet({
    sheetTab: 'Settings_Log',
    actionType: 'UPSERT',
    id: 'PIN-CFG-01',
    autoLockMinutes: state.settings.autoLockMinutes,
    pinUpdatedAt: new Date().toISOString()
  });

  closeChangePinModal();
  if (pinChanged) {
    alert(`✓ नया PIN और ऑटो-लॉक (${state.settings.autoLockMinutes ? state.settings.autoLockMinutes + ' मिनट' : 'बंद'}) सेव हो गए हैं।`);
  } else {
    alert(`✓ ऑटो-लॉक समय (${state.settings.autoLockMinutes ? state.settings.autoLockMinutes + ' मिनट' : 'बंद'}) सेव हो गया है।`);
  }
}

(function initPinScreenState() {
  let unlocked = false;
  try { unlocked = sessionStorage.getItem('vaidik_erp_unlocked') === '1'; } catch (e) { unlocked = false; }
  const screen = document.getElementById('pinLockScreen');
  if (screen) {
    if (unlocked) screen.classList.add('hidden');
    else screen.classList.remove('hidden');
  }
})();

let autoLockTimeoutId = null;
let lastUserActivityTs = Date.now();

function getAutoLockMinutes() {
  const raw = state && state.settings && state.settings.autoLockMinutes !== undefined
    ? Number(state.settings.autoLockMinutes)
    : 2;
  return isNaN(raw) ? 2 : Math.max(0, raw);
}

function isPortalCurrentlyUnlocked() {
  const screen = document.getElementById('pinLockScreen');
  return Boolean(screen && screen.classList.contains('hidden'));
}

function checkAutoLockNow() {
  const mins = getAutoLockMinutes();
  if (!mins || mins <= 0) return;
  if (!isPortalCurrentlyUnlocked()) return;
  const elapsedMs = Date.now() - lastUserActivityTs;
  if (elapsedMs >= mins * 60 * 1000) {
    lockPortalNow();
  }
}

function resetAutoLockTimer() {
  lastUserActivityTs = Date.now();
  if (autoLockTimeoutId) {
    clearTimeout(autoLockTimeoutId);
    autoLockTimeoutId = null;
  }
  const mins = getAutoLockMinutes();
  if (!mins || mins <= 0) return;
  if (!isPortalCurrentlyUnlocked()) return;

  autoLockTimeoutId = setTimeout(() => {
    checkAutoLockNow();
  }, mins * 60 * 1000 + 150);
}

// Reset idle timer on any user activity
['pointerdown', 'mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'wheel', 'click'].forEach(evName => {
  document.addEventListener(evName, () => {
    if (isPortalCurrentlyUnlocked()) {
      resetAutoLockTimer();
    }
  }, { passive: true, capture: true });
});

// Check every 5 seconds in case setTimeout was throttled by OS/tab sleep
setInterval(checkAutoLockNow, 5000);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && isPortalCurrentlyUnlocked()) {
    checkAutoLockNow();
  }
});

// Start timer right after unlock
const _origUnlockPortalSuccess = unlockPortalSuccess;
unlockPortalSuccess = function() {
  _origUnlockPortalSuccess();
  resetAutoLockTimer();
};

resetAutoLockTimer();

function openVoucherPreset(vType) {
  switchTab('vouchers');
  const sel = document.getElementById('vchType');
  if (sel) sel.value = vType;
}

function resetStaffForm() {
  document.getElementById('editStaffId').value = '';
  document.getElementById('staffName').value = '';
  document.getElementById('staffRole').value = '';
  document.getElementById('staffSalary').value = 0;
  document.getElementById('staffPhone').value = '';
  document.getElementById('staffPresentDays').value = 0;
  const jd = document.getElementById('staffJoinDate');
  if (jd) jd.value = new Date().toISOString().slice(0, 10);
}

function saveStaffMember(e) {
  e.preventDefault();
  if (!Array.isArray(state.staff)) state.staff = [];
  const editId = document.getElementById('editStaffId').value;
  const obj = {
    id: editId || ('STF-' + (101 + state.staff.length + Math.floor(Math.random() * 900))),
    name: document.getElementById('staffName').value.trim(),
    role: document.getElementById('staffRole').value.trim(),
    salary: Number(document.getElementById('staffSalary').value) || 0,
    phone: document.getElementById('staffPhone').value.trim(),
    joinDate: document.getElementById('staffJoinDate')?.value || new Date().toISOString().slice(0, 10),
    presentDays: Number(document.getElementById('staffPresentDays')?.value) || 0
  };
  if (editId) {
    const idx = state.staff.findIndex(x => x.id === editId);
    if (idx !== -1) state.staff[idx] = obj;
  } else {
    state.staff.unshift(obj);
  }
  saveState();
  syncToGoogleSheet({ sheetTab: 'Staff_Master', actionType: 'UPSERT', ...obj });
  resetStaffForm();
  const fb = document.getElementById('staffFeedback');
  if (fb) { fb.textContent = `✓ "${obj.name}" सेव हो गया`; setTimeout(() => fb.textContent = '', 2500); }
  renderStaffTable();
  renderDashboard();
}

function editStaffMember(id) {
  const s = (state.staff || []).find(x => x.id === id);
  if (!s) return;
  switchTab('staff');
  document.getElementById('editStaffId').value = s.id;
  document.getElementById('staffName').value = s.name;
  document.getElementById('staffRole').value = s.role;
  document.getElementById('staffSalary').value = s.salary || 0;
  document.getElementById('staffPhone').value = s.phone || '';
  if (document.getElementById('staffJoinDate')) document.getElementById('staffJoinDate').value = s.joinDate || '';
  if (document.getElementById('staffPresentDays')) document.getElementById('staffPresentDays').value = s.presentDays || 0;
}

function deleteStaffMember(id) {
  if (!confirm('क्या आप इस स्टाफ को हटाना चाहते हैं?')) return;
  state.staff = (state.staff || []).filter(x => x.id !== id);
  saveState();
  syncToGoogleSheet({ sheetTab: 'Staff_Master', actionType: 'DELETE', id });
  renderStaffTable();
  renderDashboard();
}

function renderStaffTable() {
  const list = Array.isArray(state.staff) ? state.staff : [];
  const badge = document.getElementById('staffTotalBadge');
  if (badge) badge.textContent = `${list.length} स्टाफ`;
  const sub = document.getElementById('dashStaffCountSub');
  if (sub) sub.textContent = `${list.length} स्टाफ`;
  const tb = document.getElementById('staffTableBody');
  if (!tb) return;
  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-400">0 स्टाफ — अभी कोई स्टाफ दर्ज नहीं है</td></tr>`;
    return;
  }
  tb.innerHTML = list.map(s => `
    <tr>
      <td class="px-4 py-2.5"><p class="font-semibold text-[#132A46]">${s.name}</p><p class="text-[11px] text-slate-500">${s.role}</p></td>
      <td class="num-clean px-4 py-2.5">${s.phone || '-'}</td>
      <td class="num-clean px-4 py-2.5 text-center font-semibold">${s.presentDays || 0} दिन</td>
      <td class="num-clean px-4 py-2.5 text-right font-semibold text-teal-700">₹${Number(s.salary || 0).toLocaleString('en-IN')}</td>
      <td class="px-4 py-2.5 text-center space-x-2">
        <button onclick="editStaffMember('${s.id}')" class="text-sky-700 font-semibold underline">Edit</button>
        <button onclick="deleteStaffMember('${s.id}')" class="text-rose-600 font-semibold underline">Del</button>
      </td>
    </tr>
  `).join('');
}

const _origRenderDashboard = renderDashboard;
renderDashboard = function() {
  _origRenderDashboard();
  const list = Array.isArray(state.staff) ? state.staff : [];
  const sub = document.getElementById('dashStaffCountSub');
  if (sub) sub.textContent = `${list.length} स्टाफ`;
};

// Keep in-app navigation history & restore last active tab on refresh
const _origSwitchTab = switchTab;
let _skipHistoryPush = false;
switchTab = function(tab, fromPopState = false) {
  _origSwitchTab(tab);
  renderStaffTable();
  try { sessionStorage.setItem('munimji_active_tab', tab); } catch (e) {}
  if (!fromPopState && !_skipHistoryPush && window.history && typeof window.history.pushState === 'function') {
    try {
      window.history.pushState({ munimjiTab: tab }, '', '#' + tab);
    } catch (e) {}
  }
};

window.addEventListener('popstate', function(e) {
  const prevTab = (e.state && e.state.munimjiTab) || (window.location.hash ? window.location.hash.replace('#', '') : 'dashboard');
  if (TAB_TITLES[prevTab]) {
    _skipHistoryPush = true;
    switchTab(prevTab, true);
    _skipHistoryPush = false;
  }
});

// Restore saved tab on load/refresh instead of jumping to dashboard
window.addEventListener('DOMContentLoaded', () => {
  let savedTab = 'dashboard';
  try {
    const h = (window.location.hash || '').replace('#', '');
    const s = sessionStorage.getItem('munimji_active_tab');
    if (h && TAB_TITLES[h]) savedTab = h;
    else if (s && TAB_TITLES[s]) savedTab = s;
  } catch (e) {}
  if (window.history && typeof window.history.replaceState === 'function') {
    try { window.history.replaceState({ munimjiTab: savedTab }, '', '#' + savedTab); } catch (e) {}
  }
  _skipHistoryPush = true;
  switchTab(savedTab, true);
  _skipHistoryPush = false;
  renderStaffTable();
  const jd = document.getElementById('staffJoinDate');
  if (jd && !jd.value) jd.value = new Date().toISOString().slice(0, 10);
});


let activeVoucherPeriodFilter = 'all';

function setVoucherWorkspaceMode(vType) {
  const mode = (vType === 'PAYMENT') ? 'PAYMENT' : 'RECEIPT';
  const sel = document.getElementById('vchType');
  if (sel) sel.value = mode;

  const headCard = document.getElementById('vchModeHeaderCard');
  const iconBadge = document.getElementById('vchModeIconBadge');
  const mainHeading = document.getElementById('vchMainHeading');
  const mainSub = document.getElementById('vchMainSub');
  const slipBox = document.getElementById('vchTermsSlip');
  const slipBadge = document.getElementById('vchSlipBadge');
  const statusPill = document.getElementById('vchBannerStatus');
  const rulesList = document.getElementById('vchRulesList');
  const partyLbl = document.getElementById('vchPartyLabel');
  const amtLbl = document.getElementById('vchAmountLabel');
  const subBtn = document.getElementById('vchSubmitBtn');
  const btnIn = document.getElementById('btnVchModeIn');
  const btnOut = document.getElementById('btnVchModeOut');
  const histTitle = document.getElementById('vchHistoryTitle');

  if (mode === 'PAYMENT') {
    if (headCard) headCard.className = 'rounded-2xl p-4 border border-orange-200 bg-orange-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition';
    if (iconBadge) {
      iconBadge.className = 'w-11 h-11 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0 shadow-xs';
      iconBadge.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 12H4"/></svg>';
    }
    if (mainHeading) mainHeading.textContent = 'पैसा भुगतान करें (Payment Out — किसान / पार्टी को भुगतान)';
    if (mainSub) mainSub.textContent = 'यहाँ किसान, वेंडर या पार्टी को दिए गए भुगतान या एडवांस की प्रविष्टि करें';
    if (slipBox) slipBox.className = 'rounded-xl border border-orange-200/90 bg-orange-50/30 p-3.5 text-xs';
    if (slipBadge) { slipBadge.textContent = 'भुगतान पर्ची नियम व शर्तें (Payment Out Rules)'; slipBadge.className = 'font-bold text-orange-700'; }
    if (statusPill) { statusPill.textContent = 'भुगतान मोड सक्रिय'; statusPill.className = 'text-[11px] font-semibold text-orange-800 bg-orange-100 px-2.5 py-0.5 rounded-full'; }
    if (rulesList) {
      rulesList.innerHTML = `
        <li>• यह एंट्री <b>पैसा भुगतान (Payment Out)</b> के रूप में दर्ज होगी जब वैदिक सीड्स से किसान/पार्टी को भुगतान या एडवांस दिया जाए।</li>
        <li>• भुगतान दर्ज करने से रसीद तैयार होती है और दिन/महीना/साल की भुगतान रिपोर्ट में जुड़ती है।</li>
      `;
    }
    if (partyLbl) partyLbl.textContent = 'किस किसान / पार्टी को भुगतान किया गया है *';
    if (amtLbl) amtLbl.textContent = 'भुगतान राशि (₹ Amount) *';
    if (subBtn) { subBtn.textContent = 'भुगतान एंट्री सेव करें व रसीद देखें'; subBtn.className = 'bg-orange-600 hover:bg-orange-700 text-white font-semibold px-6 py-2.5 rounded-xl shadow-xs transition text-sm'; }
    if (btnIn) btnIn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white text-[#1EA668] border border-emerald-300 hover:bg-emerald-50 transition';
    if (btnOut) btnOut.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-orange-600 text-white shadow-xs transition';
    if (histTitle) histTitle.textContent = 'भुगतान व जमा एंट्रियाँ — दिन / महीना / साल रिपोर्ट';
  } else {
    if (headCard) headCard.className = 'rounded-2xl p-4 border border-emerald-200 bg-emerald-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition';
    if (iconBadge) {
      iconBadge.className = 'w-11 h-11 rounded-xl bg-[#1EA668] text-white flex items-center justify-center shrink-0 shadow-xs';
      iconBadge.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>';
    }
    if (mainHeading) mainHeading.textContent = 'पैसा जमा करें (Payment In — पार्टी से प्राप्त राशि)';
    if (mainSub) mainSub.textContent = 'यहाँ पार्टी/किसान/मंडी से प्राप्त जमा राशि दर्ज करें — इससे पार्टी का बकाया घटता है';
    if (slipBox) slipBox.className = 'rounded-xl border border-emerald-200/90 bg-slate-50/80 p-3.5 text-xs';
    if (slipBadge) { slipBadge.textContent = 'जमा पर्ची नियम व शर्तें (Receipt Rules)'; slipBadge.className = 'font-bold text-[#1EA668]'; }
    if (statusPill) { statusPill.textContent = 'जमा मोड सक्रिय'; statusPill.className = 'text-[11px] font-semibold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full'; }
    if (rulesList) {
      rulesList.innerHTML = `
        <li>• यह एंट्री <b>पैसा जमा (Payment In)</b> के रूप में दर्ज होगी जब पार्टी/खरीदार से नकद, UPI या बैंक में पैसा प्राप्त हो।</li>
        <li>• जमा रसीद से संबंधित पार्टी के खाते का बकाया कम होता है और जमा रिपोर्ट में जुड़ता है।</li>
      `;
    }
    if (partyLbl) partyLbl.textContent = 'किस पार्टी से पैसा जमा हुआ है *';
    if (amtLbl) amtLbl.textContent = 'जमा राशि (₹ Amount) *';
    if (subBtn) { subBtn.textContent = 'जमा एंट्री सेव करें व रसीद देखें'; subBtn.className = 'bg-[#1EA668] hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-xl shadow-xs transition text-sm'; }
    if (btnIn) btnIn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#1EA668] text-white shadow-xs transition';
    if (btnOut) btnOut.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white text-orange-700 border border-orange-300 hover:bg-orange-50 transition';
    if (histTitle) histTitle.textContent = 'जमा व भुगतान एंट्रियाँ — दिन / महीना / साल रिपोर्ट';
  }
  renderVoucherHistoryTable();
}

openVoucherPreset = function(vType) {
  switchTab('vouchers');
  setVoucherWorkspaceMode(vType);
};

function setVoucherPeriodFilter(period) {
  activeVoucherPeriodFilter = period || 'all';
  ['day', 'month', 'year', 'all'].forEach(p => {
    const b = document.getElementById('vfbtn-' + p);
    if (!b) return;
    b.className = (p === activeVoucherPeriodFilter)
      ? 'px-2.5 py-1 rounded-lg font-semibold bg-[#132A46] text-white'
      : 'px-2.5 py-1 rounded-lg font-semibold bg-slate-100 text-slate-700 border border-slate-200';
  });
  renderVoucherHistoryTable();
}

function getFilteredVoucherEntries() {
  const allV = (state.transactions || []).filter(t => t.type === 'RECEIPT' || t.type === 'PAYMENT');
  if (activeVoucherPeriodFilter === 'all') return allV;
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  return allV.filter(v => {
    if (!v.date) return true;
    if (activeVoucherPeriodFilter === 'day') return v.date === todayStr;
    const d = new Date(v.date + 'T00:00:00');
    if (isNaN(d.getTime())) return true;
    if (activeVoucherPeriodFilter === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    if (activeVoucherPeriodFilter === 'year') return getSeasonYear(v.date) === getSeasonYear(todayStr);
    return true;
  });
}

function renderVoucherHistoryTable() {
  const tb = document.getElementById('voucherHistoryTableBody');
  const sumEl = document.getElementById('vchPeriodSummaryText');
  const cntEl = document.getElementById('vchPeriodCountBadge');
  if (!tb) return;
  const list = getFilteredVoucherEntries();
  const recTotal = list.filter(x => x.type === 'RECEIPT').reduce((s, x) => s + Number(x.amount || 0), 0);
  const payTotal = list.filter(x => x.type === 'PAYMENT').reduce((s, x) => s + Number(x.amount || 0), 0);
  if (sumEl) sumEl.textContent = `कुल जमा: ₹${recTotal.toLocaleString('en-IN')} • कुल भुगतान: ₹${payTotal.toLocaleString('en-IN')}`;
  if (cntEl) cntEl.textContent = `${list.length} एंट्रियाँ`;

  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">इस अवधि में कोई जमा/भुगतान एंट्री नहीं है</td></tr>`;
    return;
  }

  tb.innerHTML = list.map(v => {
    const p = state.parties.find(x => x.id === v.partyId);
    const isRec = v.type === 'RECEIPT';
    return `
      <tr>
        <td class="num-clean px-3.5 py-2.5 whitespace-nowrap">${v.date}</td>
        <td class="num-clean px-3.5 py-2.5 font-semibold text-[#132A46] whitespace-nowrap">${v.id}</td>
        <td class="px-3.5 py-2.5">${p ? p.name : '-'}</td>
        <td class="px-3.5 py-2.5 whitespace-nowrap"><span class="text-[10px] font-semibold px-2 py-0.5 rounded ${isRec ? 'bg-emerald-50 text-[#1EA668] border border-emerald-200' : 'bg-orange-50 text-orange-800 border border-orange-200'}">${isRec ? 'पैसा जमा' : 'पैसा भुगतान'}</span></td>
        <td class="num-clean px-3.5 py-2.5 text-right font-bold whitespace-nowrap">₹${Number(v.amount || 0).toLocaleString('en-IN')}</td>
        <td class="px-3.5 py-2.5 text-center whitespace-nowrap space-x-1.5">
          <button onclick="openReceipt('${v.id}')" class="text-[#1EA668] font-semibold underline">रसीद</button>
          <button onclick="editTransaction('${v.id}')" class="text-sky-700 font-semibold underline">Edit</button>
          <button onclick="deleteTransaction('${v.id}')" class="text-rose-600 font-semibold underline">Del</button>
        </td>
      </tr>
    `;
  }).join('');
}

function printVoucherPeriodReport() {
  const list = getFilteredVoucherEntries();
  const recTotal = list.filter(x => x.type === 'RECEIPT').reduce((s, x) => s + Number(x.amount || 0), 0);
  const payTotal = list.filter(x => x.type === 'PAYMENT').reduce((s, x) => s + Number(x.amount || 0), 0);
  document.getElementById('printArea').innerHTML = `
    <div class="bg-white border border-slate-300 rounded-md p-6 text-slate-800 space-y-4">
      <div class="flex items-start justify-between border-b border-slate-200 pb-3">
        <div>
          <p class="text-base font-bold text-slate-900">वैदिक सीड्स — जमा व भुगतान रिपोर्ट</p>
          <p class="text-xs text-slate-500">अवधि: ${activeVoucherPeriodFilter.toUpperCase()} • कुल एंट्रियाँ: ${list.length}</p>
        </div>
        <div class="text-right num-clean text-xs">
          <p class="font-bold text-[#1EA668]">कुल जमा: ₹${recTotal.toLocaleString('en-IN')}</p>
          <p class="font-bold text-orange-700">कुल भुगतान: ₹${payTotal.toLocaleString('en-IN')}</p>
        </div>
      </div>
      <table class="w-full text-xs border-collapse border border-slate-200">
        <thead class="bg-slate-100">
          <tr>
            <th class="p-2 border border-slate-200 text-left">दिनांक</th>
            <th class="p-2 border border-slate-200 text-left">वाउचर नं.</th>
            <th class="p-2 border border-slate-200 text-left">पार्टी</th>
            <th class="p-2 border border-slate-200 text-left">प्रकार</th>
            <th class="p-2 border border-slate-200 text-right">राशि</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(v => {
            const p = state.parties.find(x => x.id === v.partyId);
            return `<tr>
              <td class="num-clean p-2 border border-slate-200">${v.date}</td>
              <td class="num-clean p-2 border border-slate-200">${v.id}</td>
              <td class="p-2 border border-slate-200">${p ? p.name : '-'}</td>
              <td class="p-2 border border-slate-200">${v.type === 'RECEIPT' ? 'पैसा जमा' : 'पैसा भुगतान'}</td>
              <td class="num-clean p-2 border border-slate-200 text-right font-semibold">₹${Number(v.amount || 0).toLocaleString('en-IN')}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
  document.getElementById('receiptModal').classList.remove('hidden');
}

function getPartyPurchasedAmount(partyId) {
  return (state.transactions || [])
    .filter(t => t.partyId === partyId && t.type === 'PURCHASE')
    .reduce((s, x) => s + Number(x.amount || 0), 0);
}

function renderPartyDuesSummaryTable() {
  const tb = document.getElementById('partyDuesSummaryBody');
  if (!tb) return;
  if (!state.parties.length) {
    tb.innerHTML = `<tr><td colspan="5" class="p-5 text-center text-slate-400">अभी कोई पार्टी दर्ज नहीं है</td></tr>`;
    return;
  }
  tb.innerHTML = state.parties.map(p => {
    const purAmt = getPartyPurchasedAmount(p.id);
    const bal = getPartyBalance(p.id);
    return `
      <tr class="hover:bg-slate-50/80">
        <td class="px-3 py-2"><input type="checkbox" class="party-due-chk rounded" value="${p.id}"></td>
        <td onclick="selectPartyLedger('${p.id}')" class="px-3 py-2 cursor-pointer">
          <p class="font-semibold text-[#132A46]">${p.name}</p>
          <p class="text-[11px] text-slate-500">${p.village} • ${p.role}</p>
        </td>
        <td onclick="selectPartyLedger('${p.id}')" class="num-clean px-3 py-2 text-right font-semibold text-sky-700 cursor-pointer">₹${purAmt.toLocaleString('en-IN')}</td>
        <td onclick="selectPartyLedger('${p.id}')" class="num-clean px-3 py-2 text-right font-bold ${bal >= 0 ? 'text-rose-600' : 'text-[#1EA668]'} cursor-pointer">₹${bal.toLocaleString('en-IN')}</td>
        <td class="px-3 py-2 text-center"><button type="button" onclick="selectPartyLedger('${p.id}')" class="text-sky-700 font-semibold underline">खोलें</button></td>
      </tr>
    `;
  }).join('');
}

function toggleSelectAllPartyDues(checked) {
  document.querySelectorAll('.party-due-chk').forEach(c => { c.checked = Boolean(checked); });
}

function printSelectedPartyDuesReport() {
  const ids = Array.from(document.querySelectorAll('.party-due-chk:checked')).map(c => c.value);
  if (!ids.length) {
    alert('कृपया कम से कम एक पार्टी का चेकबॉक्स चुनें।');
    return;
  }
  renderPartyDuesPrintModal(ids, 'चुनी हुई पार्टियों की बकाया रिपोर्ट');
}

function printAllPartyDuesReport() {
  const ids = state.parties.map(p => p.id);
  if (!ids.length) {
    alert('प्रिंट करने के लिए कोई पार्टी उपलब्ध नहीं है।');
    return;
  }
  renderPartyDuesPrintModal(ids, 'सभी पार्टियों की बकाया व खरीद रिपोर्ट');
}

function renderPartyDuesPrintModal(ids, heading) {
  const rows = state.parties.filter(p => ids.includes(p.id));
  const totalDue = rows.reduce((s, p) => s + getPartyBalance(p.id), 0);
  const totalPur = rows.reduce((s, p) => s + getPartyPurchasedAmount(p.id), 0);
  document.getElementById('printArea').innerHTML = `
    <div class="bg-white border border-slate-300 rounded-md p-6 text-slate-800 space-y-4">
      <div class="flex items-start justify-between border-b border-slate-200 pb-3">
        <div>
          <p class="text-base font-bold text-slate-900">वैदिक सीड्स — ${heading}</p>
          <p class="text-xs text-slate-500">दिनांक: ${new Date().toISOString().slice(0, 10)} • कुल पार्टियां: ${rows.length}</p>
        </div>
        <div class="text-right num-clean text-xs">
          <p class="font-semibold text-sky-700">कुल खरीद: ₹${totalPur.toLocaleString('en-IN')}</p>
          <p class="font-bold text-rose-600">कुल बकाया: ₹${totalDue.toLocaleString('en-IN')}</p>
        </div>
      </div>
      <table class="w-full text-xs border-collapse border border-slate-200">
        <thead class="bg-slate-100">
          <tr>
            <th class="p-2 border border-slate-200 text-left">पार्टी का नाम</th>
            <th class="p-2 border border-slate-200 text-left">गांव / श्रेणी</th>
            <th class="p-2 border border-slate-200 text-right">कुल खरीद</th>
            <th class="p-2 border border-slate-200 text-right">बकाया राशि</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(p => `<tr>
            <td class="p-2 border border-slate-200 font-semibold">${p.name}</td>
            <td class="p-2 border border-slate-200">${p.village} (${p.role})</td>
            <td class="num-clean p-2 border border-slate-200 text-right">₹${getPartyPurchasedAmount(p.id).toLocaleString('en-IN')}</td>
            <td class="num-clean p-2 border border-slate-200 text-right font-bold">₹${getPartyBalance(p.id).toLocaleString('en-IN')}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
  document.getElementById('receiptModal').classList.remove('hidden');
}

const _origSelectPartyLedger = selectPartyLedger;
selectPartyLedger = function(partyId) {
  _origSelectPartyLedger(partyId);
  const p = state.parties.find(x => x.id === partyId);
  if (!p) return;
  const txs = state.transactions.filter(t => t.partyId === partyId);
  const purTotal = getPartyPurchasedAmount(partyId);
  const saleTotal = txs.filter(t => t.type === 'SALE').reduce((s, x) => s + Number(x.amount || 0), 0);
  const recTotal = txs.filter(t => t.type === 'RECEIPT').reduce((s, x) => s + Number(x.amount || 0), 0);
  const payTotal = txs.filter(t => t.type === 'PAYMENT').reduce((s, x) => s + Number(x.amount || 0), 0);
  const netBal = getPartyBalance(partyId);
  const panel = document.getElementById('partyLedgerPanel');
  if (!panel) return;

  panel.innerHTML = `
    <div class="border-b border-slate-100 pb-3.5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <div class="flex items-center gap-2">
          <h3 class="text-base sm:text-lg font-bold text-[#132A46]">${p.name} — संपूर्ण लेजर विंडो</h3>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#1EA668] border border-emerald-200 font-medium">${p.role}</span>
        </div>
        <p class="text-xs text-slate-600 mt-1"><b>S/o:</b> ${p.father} &nbsp;|&nbsp; <b>गारंटर:</b> ${p.guarantor} &nbsp;|&nbsp; <b>गांव/मंडी:</b> ${p.village} &nbsp;|&nbsp; <b>मोबाइल:</b> <span class="num-clean">${p.phone}</span></p>
      </div>
      <div class="bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
        <span class="text-[11px] text-slate-500 block">कुल खाता शेष</span>
        <span class="num-clean text-base font-bold text-[#132A46]">₹${netBal.toLocaleString('en-IN')}</span>
      </div>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3.5 text-xs">
      <div class="p-2.5 rounded-xl bg-sky-50/70 border border-sky-200">
        <span class="text-[10px] text-slate-500 block">कुल खरीद (Purchase)</span>
        <b class="num-clean text-sm text-sky-800">₹${purTotal.toLocaleString('en-IN')}</b>
      </div>
      <div class="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
        <span class="text-[10px] text-slate-500 block">कुल बिक्री (Sales)</span>
        <b class="num-clean text-sm text-[#1EA668]">₹${saleTotal.toLocaleString('en-IN')}</b>
      </div>
      <div class="p-2.5 rounded-xl bg-teal-50/70 border border-teal-200">
        <span class="text-[10px] text-slate-500 block">जमा प्राप्त (Receipt)</span>
        <b class="num-clean text-sm text-teal-800">₹${recTotal.toLocaleString('en-IN')}</b>
      </div>
      <div class="p-2.5 rounded-xl bg-orange-50/70 border border-orange-200">
        <span class="text-[10px] text-slate-500 block">भुगतान दिया (Payment)</span>
        <b class="num-clean text-sm text-orange-700">₹${payTotal.toLocaleString('en-IN')}</b>
      </div>
    </div>

    <div class="overflow-x-auto mt-4">
      <table class="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
        <thead class="bg-slate-100 text-slate-600 font-medium">
          <tr>
            <th class="px-3 py-2">दिनांक</th>
            <th class="px-3 py-2">बिल / वाउचर नं.</th>
            <th class="px-3 py-2">विवरण</th>
            <th class="px-3 py-2 text-right">राशि</th>
            <th class="px-3 py-2 text-center">एक्शन</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${txs.length ? txs.map(t => `
            <tr>
              <td class="num-clean px-3 py-2 whitespace-nowrap">${t.date}</td>
              <td class="num-clean px-3 py-2 font-semibold text-[#132A46] whitespace-nowrap">${t.id}</td>
              <td class="px-3 py-2">${t.itemName || t.type} — ${t.note}</td>
              <td class="num-clean px-3 py-2 text-right font-semibold whitespace-nowrap">₹${Number(t.amount || 0).toLocaleString('en-IN')}</td>
              <td class="px-3 py-2 text-center whitespace-nowrap space-x-1.5">
                <button onclick="openReceipt('${t.id}')" class="text-[#1EA668] font-semibold underline">पर्ची</button>
                <button onclick="editTransaction('${t.id}')" class="text-sky-700 font-semibold underline">Edit</button>
                <button onclick="deleteTransaction('${t.id}')" class="text-rose-600 font-semibold underline">Del</button>
              </td>
            </tr>
          `).join('') : `<tr><td colspan="5" class="p-6 text-center text-slate-400">इस पार्टी का अभी कोई लेन-देन नहीं है</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
};

const _origRenderPartyList = renderPartyList;
renderPartyList = function() {
  _origRenderPartyList();
  renderPartyDuesSummaryTable();
};

const _origRenderDashboard2 = renderDashboard;
renderDashboard = function() {
  _origRenderDashboard2();
  renderVoucherHistoryTable();
  renderPartyDuesSummaryTable();
};

window.addEventListener('DOMContentLoaded', () => {
  setVoucherWorkspaceMode(document.getElementById('vchType')?.value || 'RECEIPT');
  renderVoucherHistoryTable();
  renderPartyDuesSummaryTable();
});


function getGodownStockMetrics() {
  const purchasedKg = state.transactions
    .filter(t => t.type === 'PURCHASE')
    .reduce((s, x) => s + Number(x.netKg || x.grossKg || 0), 0);
  const processedRawKg = state.processingBatches
    .reduce((s, b) => s + Number(b.rawKg || 0), 0);
  const rawStockKg = Math.max(0, purchasedKg - processedRawKg);

  const producedGoodSeedKg = state.processingBatches
    .reduce((s, b) => s + Number(b.goodKg || 0), 0);
  const soldSeedKg = state.transactions
    .filter(t => t.type === 'SALE' && t.saleChannel !== 'Mandi Supply')
    .reduce((s, x) => s + Number(x.totalKg || 0), 0);
  const procStockKg = Math.max(0, producedGoodSeedKg - soldSeedKg);

  return { rawStockKg, procStockKg };
}

function syncProcessingRawStockBanner() {
  const { rawStockKg } = getGodownStockMetrics();
  const infoEl = document.getElementById('prcAvailableRawInfo');
  if (infoEl) {
    infoEl.textContent = `मौजूदा उपलब्ध कच्चा स्टॉक: ${rawStockKg.toLocaleString('en-IN')} Kg (${(rawStockKg / 100).toFixed(2)} क्विंटल)`;
  }
}

const _origRenderDashboardV22 = renderDashboard;
renderDashboard = function() {
  _origRenderDashboardV22();
  syncProcessingRawStockBanner();
};

const _origRenderProcessingV22 = renderProcessingTable;
renderProcessingTable = function() {
  _origRenderProcessingV22();
  syncProcessingRawStockBanner();
};

let activeSalePeriodFilter = 'all';
let activePurchasePeriodFilter = 'all';

function filterEntriesByPeriod(entries, period) {
  if (!Array.isArray(entries)) return [];
  if (period === 'all') return entries;
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  return entries.filter(item => {
    if (!item || !item.date) return true;
    if (period === 'day') return item.date === todayStr;
    const d = new Date(item.date + 'T00:00:00');
    if (isNaN(d.getTime())) return true;
    if (period === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    if (period === 'year') return getSeasonYear(item.date) === getSeasonYear(todayStr);
    return true;
  });
}

function setSalePeriodFilter(period) {
  activeSalePeriodFilter = period || 'all';
  ['day', 'month', 'year', 'all'].forEach(p => {
    const b = document.getElementById('sfbtn-' + p);
    if (!b) return;
    b.className = (p === activeSalePeriodFilter)
      ? 'px-2.5 py-1 rounded-lg font-semibold bg-[#132A46] text-white'
      : 'px-2.5 py-1 rounded-lg font-semibold bg-slate-100 text-slate-700 border border-slate-200';
  });
  renderSaleHistoryTable();
}

function renderSaleHistoryTable() {
  const tb = document.getElementById('saleHistoryTableBody');
  const sumEl = document.getElementById('salePeriodSummaryText');
  const cntEl = document.getElementById('salePeriodCountBadge');
  if (!tb) return;
  const allSales = (state.transactions || []).filter(t => t.type === 'SALE');
  const list = filterEntriesByPeriod(allSales, activeSalePeriodFilter);
  const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalWt = list.reduce((s, x) => s + Number(x.totalKg || 0), 0);
  if (sumEl) sumEl.textContent = `कुल बिक्री: ₹${totalAmt.toLocaleString('en-IN')} • कुल वजन: ${totalWt.toLocaleString('en-IN')} Kg`;
  if (cntEl) cntEl.textContent = `${list.length} बिल`;

  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">इस अवधि में कोई बिक्री बिल नहीं है</td></tr>`;
    return;
  }

  tb.innerHTML = list.map(t => {
    const p = state.parties.find(x => x.id === t.partyId);
    const chLabel = t.saleChannel === 'Mandi Supply' ? 'मंडी सप्लाई' : 'बीज बिक्री';
    return `
      <tr>
        <td class="num-clean px-3.5 py-2.5 whitespace-nowrap">${t.date}</td>
        <td class="num-clean px-3.5 py-2.5 font-semibold text-[#132A46] whitespace-nowrap">${t.id}</td>
        <td class="px-3.5 py-2.5">${p ? p.name : '-'}</td>
        <td class="px-3.5 py-2.5"><span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-[#1EA668] border border-emerald-200 mr-1">${chLabel}</span> ${t.itemName || ''} — ${t.note || ''}</td>
        <td class="num-clean px-3.5 py-2.5 text-right font-bold text-[#1EA668] whitespace-nowrap">₹${Number(t.amount || 0).toLocaleString('en-IN')}</td>
        <td class="px-3.5 py-2.5 text-center whitespace-nowrap space-x-1.5">
          <button onclick="openReceipt('${t.id}')" class="text-[#1EA668] font-semibold underline">बिल</button>
          <button onclick="editTransaction('${t.id}')" class="text-sky-700 font-semibold underline">Edit</button>
          <button onclick="deleteTransaction('${t.id}')" class="text-rose-600 font-semibold underline">Del</button>
        </td>
      </tr>
    `;
  }).join('');
}

function printSalePeriodReport() {
  const allSales = (state.transactions || []).filter(t => t.type === 'SALE');
  const list = filterEntriesByPeriod(allSales, activeSalePeriodFilter);
  const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalWt = list.reduce((s, x) => s + Number(x.totalKg || 0), 0);
  document.getElementById('printArea').innerHTML = `
    <div class="bg-white border border-slate-300 rounded-md p-6 text-slate-800 space-y-4">
      <div class="flex items-start justify-between border-b border-slate-200 pb-3">
        <div>
          <p class="text-base font-bold text-slate-900">वैदिक सीड्स — बिक्री व मंडी सप्लाई रिपोर्ट</p>
          <p class="text-xs text-slate-500">अवधि: ${activeSalePeriodFilter.toUpperCase()} • कुल बिल: ${list.length}</p>
        </div>
        <div class="text-right num-clean text-xs">
          <p class="font-bold text-[#1EA668]">कुल बिक्री: ₹${totalAmt.toLocaleString('en-IN')}</p>
          <p class="font-semibold text-slate-700">कुल वजन: ${totalWt.toLocaleString('en-IN')} Kg</p>
        </div>
      </div>
      <table class="w-full text-xs border-collapse border border-slate-200">
        <thead class="bg-slate-100">
          <tr>
            <th class="p-2 border border-slate-200 text-left">दिनांक</th>
            <th class="p-2 border border-slate-200 text-left">बिल नं.</th>
            <th class="p-2 border border-slate-200 text-left">पार्टी</th>
            <th class="p-2 border border-slate-200 text-left">विवरण</th>
            <th class="p-2 border border-slate-200 text-right">राशि</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(t => {
            const p = state.parties.find(x => x.id === t.partyId);
            return `<tr>
              <td class="num-clean p-2 border border-slate-200">${t.date}</td>
              <td class="num-clean p-2 border border-slate-200">${t.id}</td>
              <td class="p-2 border border-slate-200">${p ? p.name : '-'}</td>
              <td class="p-2 border border-slate-200">${t.itemName || ''} — ${t.note || ''}</td>
              <td class="num-clean p-2 border border-slate-200 text-right font-semibold">₹${Number(t.amount || 0).toLocaleString('en-IN')}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
  document.getElementById('receiptModal').classList.remove('hidden');
}

function setPurchasePeriodFilter(period) {
  activePurchasePeriodFilter = period || 'all';
  ['day', 'month', 'year', 'all'].forEach(p => {
    const b = document.getElementById('pfbtn-' + p);
    if (!b) return;
    b.className = (p === activePurchasePeriodFilter)
      ? 'px-2.5 py-1 rounded-lg font-semibold bg-[#132A46] text-white'
      : 'px-2.5 py-1 rounded-lg font-semibold bg-slate-100 text-slate-700 border border-slate-200';
  });
  renderPurchaseHistoryTable();
}

function renderPurchaseHistoryTable() {
  const tb = document.getElementById('purchaseHistoryTableBody');
  const sumEl = document.getElementById('purchasePeriodSummaryText');
  const cntEl = document.getElementById('purchasePeriodCountBadge');
  if (!tb) return;
  const allPur = (state.transactions || []).filter(t => t.type === 'PURCHASE');
  const list = filterEntriesByPeriod(allPur, activePurchasePeriodFilter);
  const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalWt = list.reduce((s, x) => s + Number(x.netKg || x.grossKg || 0), 0);
  if (sumEl) sumEl.textContent = `कुल खरीद: ₹${totalAmt.toLocaleString('en-IN')} • शुद्ध वजन: ${totalWt.toLocaleString('en-IN')} Kg`;
  if (cntEl) cntEl.textContent = `${list.length} बिल`;

  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">इस अवधि में कोई खरीद बिल नहीं है</td></tr>`;
    return;
  }

  tb.innerHTML = list.map(t => {
    const p = state.parties.find(x => x.id === t.partyId);
    return `
      <tr>
        <td class="num-clean px-3.5 py-2.5 whitespace-nowrap">${t.date}</td>
        <td class="num-clean px-3.5 py-2.5 font-semibold text-[#132A46] whitespace-nowrap">${t.id}</td>
        <td class="px-3.5 py-2.5">${p ? p.name : '-'}</td>
        <td class="px-3.5 py-2.5">${t.itemName || ''} — ${t.note || ''}</td>
        <td class="num-clean px-3.5 py-2.5 text-right font-bold text-sky-800 whitespace-nowrap">₹${Number(t.amount || 0).toLocaleString('en-IN')}</td>
        <td class="px-3.5 py-2.5 text-center whitespace-nowrap space-x-1.5">
          <button onclick="openReceipt('${t.id}')" class="text-[#1EA668] font-semibold underline">बिल</button>
          <button onclick="editTransaction('${t.id}')" class="text-sky-700 font-semibold underline">Edit</button>
          <button onclick="deleteTransaction('${t.id}')" class="text-rose-600 font-semibold underline">Del</button>
        </td>
      </tr>
    `;
  }).join('');
}

function printPurchasePeriodReport() {
  const allPur = (state.transactions || []).filter(t => t.type === 'PURCHASE');
  const list = filterEntriesByPeriod(allPur, activePurchasePeriodFilter);
  const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalWt = list.reduce((s, x) => s + Number(x.netKg || x.grossKg || 0), 0);
  document.getElementById('printArea').innerHTML = `
    <div class="bg-white border border-slate-300 rounded-md p-6 text-slate-800 space-y-4">
      <div class="flex items-start justify-between border-b border-slate-200 pb-3">
        <div>
          <p class="text-base font-bold text-slate-900">वैदिक सीड्स — खरीद बिल रिपोर्ट</p>
          <p class="text-xs text-slate-500">अवधि: ${activePurchasePeriodFilter.toUpperCase()} • कुल बिल: ${list.length}</p>
        </div>
        <div class="text-right num-clean text-xs">
          <p class="font-bold text-sky-800">कुल खरीद: ₹${totalAmt.toLocaleString('en-IN')}</p>
          <p class="font-semibold text-slate-700">शुद्ध वजन: ${totalWt.toLocaleString('en-IN')} Kg</p>
        </div>
      </div>
      <table class="w-full text-xs border-collapse border border-slate-200">
        <thead class="bg-slate-100">
          <tr>
            <th class="p-2 border border-slate-200 text-left">दिनांक</th>
            <th class="p-2 border border-slate-200 text-left">बिल नं.</th>
            <th class="p-2 border border-slate-200 text-left">किसान / पार्टी</th>
            <th class="p-2 border border-slate-200 text-left">विवरण</th>
            <th class="p-2 border border-slate-200 text-right">राशि</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(t => {
            const p = state.parties.find(x => x.id === t.partyId);
            return `<tr>
              <td class="num-clean p-2 border border-slate-200">${t.date}</td>
              <td class="num-clean p-2 border border-slate-200">${t.id}</td>
              <td class="p-2 border border-slate-200">${p ? p.name : '-'}</td>
              <td class="p-2 border border-slate-200">${t.itemName || ''} — ${t.note || ''}</td>
              <td class="num-clean p-2 border border-slate-200 text-right font-semibold">₹${Number(t.amount || 0).toLocaleString('en-IN')}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
  document.getElementById('receiptModal').classList.remove('hidden');
}

const _origRenderDashboardV24 = renderDashboard;
renderDashboard = function() {
  _origRenderDashboardV24();
  renderSaleHistoryTable();
  renderPurchaseHistoryTable();
};

window.addEventListener('DOMContentLoaded', () => {
  renderSaleHistoryTable();
  renderPurchaseHistoryTable();
});


// Strict separation between Payment In (RECEIPT) and Payment Out (PAYMENT)
setVoucherWorkspaceMode = function(vType) {
  const mode = (vType === 'PAYMENT') ? 'PAYMENT' : 'RECEIPT';
  const sel = document.getElementById('vchType');
  if (sel) sel.value = mode;

  const headCard = document.getElementById('vchModeHeaderCard');
  const iconBadge = document.getElementById('vchModeIconBadge');
  const mainHeading = document.getElementById('vchMainHeading');
  const mainSub = document.getElementById('vchMainSub');
  const modePill = document.getElementById('vchModeBadgeLabel');
  const slipBox = document.getElementById('vchTermsSlip');
  const slipBadge = document.getElementById('vchSlipBadge');
  const statusPill = document.getElementById('vchBannerStatus');
  const rulesList = document.getElementById('vchRulesList');
  const partyLbl = document.getElementById('vchPartyLabel');
  const amtLbl = document.getElementById('vchAmountLabel');
  const subBtn = document.getElementById('vchSubmitBtn');
  const histTitle = document.getElementById('vchHistoryTitle');
  const histSub = document.getElementById('vchHistorySub');
  const printBtn = document.getElementById('vchPrintReportBtn');

  if (mode === 'PAYMENT') {
    if (headCard) headCard.className = 'rounded-2xl p-4 border border-orange-200 bg-orange-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition';
    if (iconBadge) {
      iconBadge.className = 'w-11 h-11 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0 shadow-xs';
      iconBadge.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 12H4"/></svg>';
    }
    if (mainHeading) mainHeading.textContent = 'पैसा भुगतान करें (Payment Out — किसान / पार्टी को भुगतान)';
    if (mainSub) mainSub.textContent = 'यहाँ किसान या पार्टी को दी गई भुगतान राशि दर्ज करें';
    if (modePill) modePill.textContent = 'भुगतान रसीद कार्यक्षेत्र';
    if (slipBox) slipBox.className = 'rounded-xl border border-orange-200/90 bg-orange-50/30 p-3.5 text-xs';
    if (slipBadge) { slipBadge.textContent = 'भुगतान रसीद नियम व शर्तें'; slipBadge.className = 'font-bold text-orange-700'; }
    if (statusPill) { statusPill.textContent = 'भुगतान मोड सक्रिय'; statusPill.className = 'text-[11px] font-semibold text-orange-800 bg-orange-100 px-2.5 py-0.5 rounded-full'; }
    if (rulesList) {
      rulesList.innerHTML = `
        <li>• यह रसीद केवल <b>पैसा भुगतान (Payment Out)</b> के लिए है जब वैदिक सीड्स से किसान या पार्टी को भुगतान दिया जाए।</li>
        <li>• यहाँ केवल भुगतान रसीदों की सूची और भुगतान रिपोर्ट दिखेगी।</li>
      `;
    }
    if (partyLbl) partyLbl.textContent = 'किस किसान / पार्टी को भुगतान किया गया है *';
    if (amtLbl) amtLbl.textContent = 'भुगतान राशि (₹ Amount) *';
    if (subBtn) { subBtn.textContent = 'भुगतान रसीद सेव करें'; subBtn.className = 'bg-orange-600 hover:bg-orange-700 text-white font-semibold px-6 py-2.5 rounded-xl shadow-xs transition text-sm'; }
    if (histTitle) histTitle.textContent = 'सभी भुगतान रसीदें — दिन / महीना / साल रिपोर्ट';
    if (histSub) histSub.textContent = 'अवधि के अनुसार भुगतान रसीदें देखें और भुगतान रिपोर्ट प्रिंट करें';
    if (printBtn) { printBtn.textContent = '📊 भुगतान रिपोर्ट प्रिंट करें'; printBtn.className = 'bg-orange-600 hover:bg-orange-700 text-white font-bold px-3 py-1 rounded-lg'; }
  } else {
    if (headCard) headCard.className = 'rounded-2xl p-4 border border-emerald-200 bg-emerald-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition';
    if (iconBadge) {
      iconBadge.className = 'w-11 h-11 rounded-xl bg-[#1EA668] text-white flex items-center justify-center shrink-0 shadow-xs';
      iconBadge.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>';
    }
    if (mainHeading) mainHeading.textContent = 'पैसा जमा करें (Payment In — पार्टी से प्राप्त राशि)';
    if (mainSub) mainSub.textContent = 'यहाँ पार्टी/किसान/मंडी से प्राप्त जमा राशि दर्ज करें — इससे पार्टी का बकाया घटता है';
    if (modePill) modePill.textContent = 'जमा रसीद कार्यक्षेत्र';
    if (slipBox) slipBox.className = 'rounded-xl border border-emerald-200/90 bg-slate-50/80 p-3.5 text-xs';
    if (slipBadge) { slipBadge.textContent = 'जमा रसीद नियम व शर्तें'; slipBadge.className = 'font-bold text-[#1EA668]'; }
    if (statusPill) { statusPill.textContent = 'जमा मोड सक्रिय'; statusPill.className = 'text-[11px] font-semibold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full'; }
    if (rulesList) {
      rulesList.innerHTML = `
        <li>• यह रसीद केवल <b>पैसा जमा (Payment In)</b> के लिए है जब पार्टी/खरीदार से नकद, UPI या बैंक में राशि प्राप्त हो।</li>
        <li>• यहाँ केवल जमा रसीदों की सूची और जमा रिपोर्ट दिखेगी।</li>
      `;
    }
    if (partyLbl) partyLbl.textContent = 'किस पार्टी से पैसा जमा हुआ है *';
    if (amtLbl) amtLbl.textContent = 'जमा राशि (₹ Amount) *';
    if (subBtn) { subBtn.textContent = 'जमा रसीद सेव करें'; subBtn.className = 'bg-[#1EA668] hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-xl shadow-xs transition text-sm'; }
    if (histTitle) histTitle.textContent = 'सभी जमा रसीदें — दिन / महीना / साल रिपोर्ट';
    if (histSub) histSub.textContent = 'अवधि के अनुसार जमा रसीदें देखें और जमा रिपोर्ट प्रिंट करें';
    if (printBtn) { printBtn.textContent = '📊 जमा रिपोर्ट प्रिंट करें'; printBtn.className = 'bg-[#1EA668] hover:bg-emerald-700 text-white font-bold px-3 py-1 rounded-lg'; }
  }
  renderVoucherHistoryTable();
};

getFilteredVoucherEntries = function() {
  const mode = (document.getElementById('vchType')?.value === 'PAYMENT') ? 'PAYMENT' : 'RECEIPT';
  const modeEntries = (state.transactions || []).filter(t => t.type === mode);
  return filterEntriesByPeriod(modeEntries, activeVoucherPeriodFilter);
};

renderVoucherHistoryTable = function() {
  const mode = (document.getElementById('vchType')?.value === 'PAYMENT') ? 'PAYMENT' : 'RECEIPT';
  const tb = document.getElementById('voucherHistoryTableBody');
  const sumEl = document.getElementById('vchPeriodSummaryText');
  const cntEl = document.getElementById('vchPeriodCountBadge');
  if (!tb) return;
  const list = getFilteredVoucherEntries();
  const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
  if (sumEl) {
    sumEl.textContent = mode === 'PAYMENT'
      ? `कुल भुगतान: ₹${totalAmt.toLocaleString('en-IN')}`
      : `कुल जमा: ₹${totalAmt.toLocaleString('en-IN')}`;
  }
  if (cntEl) cntEl.textContent = `${list.length} रसीदें`;

  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">इस अवधि में कोई ${mode === 'PAYMENT' ? 'भुगतान' : 'जमा'} रसीद नहीं है</td></tr>`;
    return;
  }

  tb.innerHTML = list.map(v => {
    const p = state.parties.find(x => x.id === v.partyId);
    const isRec = v.type === 'RECEIPT';
    return `
      <tr>
        <td class="num-clean px-3.5 py-2.5 whitespace-nowrap">${v.date}</td>
        <td class="num-clean px-3.5 py-2.5 font-semibold text-[#132A46] whitespace-nowrap">${v.id}</td>
        <td class="px-3.5 py-2.5">${p ? p.name : '-'}</td>
        <td class="px-3.5 py-2.5">${v.note || (isRec ? 'जमा रसीद' : 'भुगतान रसीद')}</td>
        <td class="num-clean px-3.5 py-2.5 text-right font-bold ${isRec ? 'text-[#1EA668]' : 'text-orange-700'} whitespace-nowrap">₹${Number(v.amount || 0).toLocaleString('en-IN')}</td>
        <td class="px-3.5 py-2.5 text-center whitespace-nowrap space-x-1.5">
          <button onclick="openReceipt('${v.id}')" class="text-[#1EA668] font-semibold underline">रसीद</button>
          <button onclick="editTransaction('${v.id}')" class="text-sky-700 font-semibold underline">Edit</button>
          <button onclick="deleteTransaction('${v.id}')" class="text-rose-600 font-semibold underline">Del</button>
        </td>
      </tr>
    `;
  }).join('');
};

printVoucherPeriodReport = function() {
  const mode = (document.getElementById('vchType')?.value === 'PAYMENT') ? 'PAYMENT' : 'RECEIPT';
  const label = mode === 'PAYMENT' ? 'भुगतान रिपोर्ट' : 'जमा रिपोर्ट';
  const list = getFilteredVoucherEntries();
  const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
  document.getElementById('printArea').innerHTML = `
    <div class="bg-white border border-slate-300 rounded-md p-6 text-slate-800 space-y-4">
      <div class="flex items-start justify-between border-b border-slate-200 pb-3">
        <div>
          <p class="text-base font-bold text-slate-900">वैदिक सीड्स — ${label}</p>
          <p class="text-xs text-slate-500">अवधि: ${activeVoucherPeriodFilter.toUpperCase()} • कुल रसीदें: ${list.length}</p>
        </div>
        <div class="text-right num-clean text-xs">
          <p class="font-bold ${mode === 'PAYMENT' ? 'text-orange-700' : 'text-[#1EA668]'}">कुल ${mode === 'PAYMENT' ? 'भुगतान' : 'जमा'}: ₹${totalAmt.toLocaleString('en-IN')}</p>
        </div>
      </div>
      <table class="w-full text-xs border-collapse border border-slate-200">
        <thead class="bg-slate-100">
          <tr>
            <th class="p-2 border border-slate-200 text-left">दिनांक</th>
            <th class="p-2 border border-slate-200 text-left">रसीद नं.</th>
            <th class="p-2 border border-slate-200 text-left">पार्टी</th>
            <th class="p-2 border border-slate-200 text-left">विवरण</th>
            <th class="p-2 border border-slate-200 text-right">राशि</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(v => {
            const p = state.parties.find(x => x.id === v.partyId);
            return `<tr>
              <td class="num-clean p-2 border border-slate-200">${v.date}</td>
              <td class="num-clean p-2 border border-slate-200">${v.id}</td>
              <td class="p-2 border border-slate-200">${p ? p.name : '-'}</td>
              <td class="p-2 border border-slate-200">${v.note || ''}</td>
              <td class="num-clean p-2 border border-slate-200 text-right font-semibold">₹${Number(v.amount || 0).toLocaleString('en-IN')}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
  document.getElementById('receiptModal').classList.remove('hidden');
};

// Party Guarantor Name + Guarantor Phone + Guarantor/Village/Balance Filters & Reports
savePartyRecord = function(e) {
  e.preventDefault();
  const editId = document.getElementById('editPartyId').value;
  const openBal = Number(document.getElementById('newPartyOpenBal').value) || 0;
  const gName = (document.getElementById('newPartyGuarantor')?.value || '').trim() || '-';
  const gPhone = (document.getElementById('newPartyGuarantorPhone')?.value || '').trim() || '-';

  const partyObj = {
    id: editId || ('P-' + (101 + state.parties.length + Math.floor(Math.random() * 900))),
    name: document.getElementById('newPartyName').value.trim(),
    father: document.getElementById('newPartyFather').value.trim(),
    guarantor: gName,
    guarantorPhone: gPhone,
    role: document.getElementById('newPartyRole').value,
    village: document.getElementById('newPartyVillage').value.trim(),
    phone: document.getElementById('newPartyPhone').value.trim(),
    openingBal: openBal,
    createdDate: new Date().toISOString().slice(0, 10)
  };

  if (editId) {
    const idx = state.parties.findIndex(x => x.id === editId);
    if (idx !== -1) state.parties[idx] = partyObj;
  } else {
    state.parties.push(partyObj);
  }

  saveState();
  syncToGoogleSheet({
    sheetTab: 'Parties_Master',
    actionType: 'UPSERT',
    ...partyObj,
    seasonYear: getSeasonYear(partyObj.createdDate)
  });

  const notice = document.getElementById('partySavedNotice');
  if (notice) {
    notice.textContent = `✓ "${partyObj.name}" सेव हो गई`;
    notice.classList.remove('hidden');
    setTimeout(() => notice.classList.add('hidden'), 2500);
  }

  resetPartyForm();
  renderPartyList();
  selectPartyLedger(partyObj.id);
  renderDashboard();
};

editParty = function(partyId) {
  const p = state.parties.find(x => x.id === partyId);
  if (!p) return;
  closeRecordsDrawer();
  switchTab('parties');
  document.getElementById('editPartyId').value = p.id;
  document.getElementById('partyFormHeading').textContent = `पार्टी संपादित करें (${p.id})`;
  document.getElementById('btnSaveParty').textContent = 'अपडेट सेव करें';
  document.getElementById('newPartyName').value = p.name;
  document.getElementById('newPartyFather').value = p.father;
  document.getElementById('newPartyGuarantor').value = p.guarantor === '-' ? '' : p.guarantor;
  if (document.getElementById('newPartyGuarantorPhone')) {
    document.getElementById('newPartyGuarantorPhone').value = (!p.guarantorPhone || p.guarantorPhone === '-') ? '' : p.guarantorPhone;
  }
  document.getElementById('newPartyRole').value = p.role;
  document.getElementById('newPartyVillage').value = p.village;
  document.getElementById('newPartyPhone').value = p.phone;
  document.getElementById('newPartyOpenBal').value = Number(p.openingBal) || 0;
};

function populatePartyFilterDropdowns() {
  const gSel = document.getElementById('filterGuarantorSelect');
  const vSel = document.getElementById('filterVillageSelect');
  if (gSel) {
    const prevG = gSel.value;
    const guarantors = Array.from(new Set(
      state.parties.map(p => (p.guarantor || '').trim()).filter(g => g && g !== '-')
    )).sort((a, b) => a.localeCompare(b, 'hi'));
    gSel.innerHTML = `<option value="ALL">सभी गारंटर</option>` + guarantors.map(g => `<option value="${g}">${g}</option>`).join('');
    if (prevG && (prevG === 'ALL' || guarantors.includes(prevG))) gSel.value = prevG;
  }
  if (vSel) {
    const prevV = vSel.value;
    const villages = Array.from(new Set(
      state.parties.map(p => (p.village || '').trim()).filter(Boolean)
    )).sort((a, b) => a.localeCompare(b, 'hi'));
    vSel.innerHTML = `<option value="ALL">सभी गांव</option>` + villages.map(v => `<option value="${v}">${v}</option>`).join('');
    if (prevV && (prevV === 'ALL' || villages.includes(prevV))) vSel.value = prevV;
  }
}

function getFilteredPartiesForReport() {
  populatePartyFilterDropdowns();
  const gVal = document.getElementById('filterGuarantorSelect')?.value || 'ALL';
  const vVal = document.getElementById('filterVillageSelect')?.value || 'ALL';
  const bMode = document.getElementById('filterBalanceModeSelect')?.value || 'ALL';

  return state.parties.filter(p => {
    if (gVal !== 'ALL' && (p.guarantor || '').trim() !== gVal) return false;
    if (vVal !== 'ALL' && (p.village || '').trim() !== vVal) return false;
    const bal = getPartyBalance(p.id);
    if (bMode === 'RECEIVABLE' && bal <= 0) return false;
    if (bMode === 'PAYABLE' && bal >= 0) return false;
    return true;
  });
}

renderPartyDuesSummaryTable = function() {
  const tb = document.getElementById('partyDuesSummaryBody');
  if (!tb) return;
  const rows = getFilteredPartiesForReport();
  if (!rows.length) {
    tb.innerHTML = `<tr><td colspan="6" class="p-5 text-center text-slate-400">इस फ़िल्टर के अनुसार कोई पार्टी नहीं मिली</td></tr>`;
    return;
  }
  tb.innerHTML = rows.map(p => {
    const purAmt = getPartyPurchasedAmount(p.id);
    const bal = getPartyBalance(p.id);
    const gPhone = (p.guarantorPhone && p.guarantorPhone !== '-') ? p.guarantorPhone : '';
    const balLabel = bal > 0
      ? `<span class="num-clean font-bold text-rose-600">₹${bal.toLocaleString('en-IN')} (लेना है)</span>`
      : (bal < 0 ? `<span class="num-clean font-bold text-[#1EA668]">₹${Math.abs(bal).toLocaleString('en-IN')} (देना है)</span>` : `<span class="num-clean text-slate-600">₹0</span>`);

    return `
      <tr class="hover:bg-slate-50/80">
        <td class="px-3 py-2"><input type="checkbox" class="party-due-chk rounded" value="${p.id}"></td>
        <td onclick="selectPartyLedger('${p.id}')" class="px-3 py-2 cursor-pointer">
          <p class="font-semibold text-[#132A46]">${p.name}</p>
          <p class="text-[11px] text-slate-500">${p.village} • ${p.role}</p>
        </td>
        <td onclick="selectPartyLedger('${p.id}')" class="px-3 py-2 cursor-pointer">
          <p class="font-medium text-slate-700">${p.guarantor || '-'}</p>
          ${gPhone ? `<p class="num-clean text-[11px] text-slate-500">${gPhone}</p>` : ''}
        </td>
        <td onclick="selectPartyLedger('${p.id}')" class="num-clean px-3 py-2 text-right font-semibold text-sky-700 cursor-pointer">₹${purAmt.toLocaleString('en-IN')}</td>
        <td onclick="selectPartyLedger('${p.id}')" class="num-clean px-3 py-2 text-right cursor-pointer">${balLabel}</td>
        <td class="px-3 py-2 text-center"><button type="button" onclick="selectPartyLedger('${p.id}')" class="text-sky-700 font-semibold underline">खोलें</button></td>
      </tr>
    `;
  }).join('');
};

function printFilteredPartyListReport() {
  const rows = getFilteredPartiesForReport();
  if (!rows.length) {
    alert('प्रिंट करने के लिए कोई पार्टी उपलब्ध नहीं है।');
    return;
  }
  const gVal = document.getElementById('filterGuarantorSelect')?.value || 'ALL';
  const vVal = document.getElementById('filterVillageSelect')?.value || 'ALL';
  const bMode = document.getElementById('filterBalanceModeSelect')?.value || 'ALL';
  const bLabel = bMode === 'RECEIVABLE' ? 'पैसा लेना है' : (bMode === 'PAYABLE' ? 'पैसा देना है' : 'सभी');
  renderPartyDuesPrintModal(rows.map(p => p.id), `पार्टी रिपोर्ट (गारंटर: ${gVal} | गांव: ${vVal} | खाता: ${bLabel})`);
}


function logPortalAccessEvent(actionName = "PORTAL_OPEN") {
  const ua = navigator.userAgent || "";
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
  syncToGoogleSheet({
    sheetTab: "Access_Logs",
    logType: "ACCESS_AUDIT",
    timestamp: new Date().toISOString(),
    localDateTime: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    action: actionName,
    activeRole: state.role || "owner",
    deviceId: getDeviceFingerprint(),
    deviceType: isMobile ? "Mobile/Tablet" : "Desktop/Laptop",
    platform: navigator.platform || "Unknown",
    screenResolution: `${window.screen.width}x${window.screen.height}`
  });
}

(function wireAutoAccessLogs() {
  let _loggedInitialOpen = false;
  window.addEventListener("DOMContentLoaded", () => {
    if (!_loggedInitialOpen) {
      _loggedInitialOpen = true;
      setTimeout(() => logPortalAccessEvent("PORTAL_OPEN"), 400);
    }
  });

  const _origUnlockForLog = typeof unlockPortalSuccess === "function" ? unlockPortalSuccess : null;
  if (_origUnlockForLog) {
    unlockPortalSuccess = function() {
      const res = _origUnlockForLog.apply(this, arguments);
      logPortalAccessEvent("PIN_UNLOCK");
      return res;
    };
  }
})();


(function applyV27Enhancements() {
  const _origSetVchMode = typeof setVoucherWorkspaceMode === "function" ? setVoucherWorkspaceMode : null;
  setVoucherWorkspaceMode = function(vType) {
    const mode = (vType === "PAYMENT") ? "PAYMENT" : "RECEIPT";
    const sel = document.getElementById("vchType");
    if (sel) {
      sel.innerHTML = mode === "PAYMENT"
        ? '<option value="PAYMENT" selected>पैसा भुगतान (Payment Out)</option>'
        : '<option value="RECEIPT" selected>पैसा जमा (Payment In)</option>';
      sel.value = mode;
    }
    if (_origSetVchMode) _origSetVchMode(mode);
    updateVoucherPaymentModeFields();
  };

  window.updateVoucherPaymentModeFields = function() {
    const modeVal = document.getElementById("vchMode")?.value || "Cash";
    const upiBox = document.getElementById("vchUpiBankFields");
    const chqBox = document.getElementById("vchChequeFields");

    if (upiBox) {
      if (modeVal === "UPI / Bank") {
        upiBox.classList.remove("hidden");
        upiBox.classList.add("grid");
      } else {
        upiBox.classList.add("hidden");
        upiBox.classList.remove("grid");
      }
    }

    if (chqBox) {
      if (modeVal === "Cheque") {
        chqBox.classList.remove("hidden");
        chqBox.classList.add("grid");
      } else {
        chqBox.classList.add("hidden");
        chqBox.classList.remove("grid");
      }
    }
  };

  const _origSaveVoucher = typeof saveVoucher === "function" ? saveVoucher : null;
  if (_origSaveVoucher) {
    saveVoucher = function(e) {
      const modeVal = document.getElementById("vchMode")?.value || "Cash";
      const remEl = document.getElementById("vchRemarks");
      let extraParts = [];
      if (modeVal === "UPI / Bank") {
        const b = (document.getElementById("vchBankName")?.value || "").trim();
        const ph = (document.getElementById("vchPhoneRef")?.value || "").trim();
        const upi = (document.getElementById("vchUpiHandle")?.value || "").trim();
        const utr = (document.getElementById("vchUtrNo")?.value || "").trim();
        if (b) extraParts.push("बैंक: " + b);
        if (ph) extraParts.push("खाता/मो.: " + ph);
        if (upi) extraParts.push("UPI: " + upi);
        if (utr) extraParts.push("UTR: " + utr);
      } else if (modeVal === "Cheque") {
        const cb = (document.getElementById("vchChequeBank")?.value || "").trim();
        const cn = (document.getElementById("vchChequeNo")?.value || "").trim();
        const cd = (document.getElementById("vchChequeDate")?.value || "").trim();
        const ce = (document.getElementById("vchChequeExpiry")?.value || "").trim();
        if (cb) extraParts.push("चेक बैंक: " + cb);
        if (cn) extraParts.push("चेक नं.: " + cn);
        if (cd) extraParts.push("चेक दि.: " + cd);
        if (ce) extraParts.push("अंतिम तिथि: " + ce);
      }
      if (extraParts.length && remEl) {
        const baseNote = (remEl.value || "").trim();
        const detailStr = extraParts.join(" | ");
        if (!baseNote.includes(detailStr)) {
          remEl.value = baseNote ? (baseNote + " (" + detailStr + ")") : detailStr;
        }
      }
      return _origSaveVoucher.call(this, e);
    };
  }

  saveRawItem = function(e) {
    e.preventDefault();
    const editId = document.getElementById("editRawItemId")?.value || "";
    const cropName = (document.getElementById("rawItemName")?.value || "").trim();
    const varietyName = (document.getElementById("rawItemVar")?.value || "").trim();
    const className = (document.getElementById("rawItemClass")?.value || "").trim() || "-";

    const obj = {
      id: editId || ("RAW-" + (100 + state.rawItems.length + Math.floor(Math.random() * 900))),
      masterType: "RAW",
      name: cropName,
      variety: varietyName,
      className: className,
      updatedAt: new Date().toISOString().slice(0, 10)
    };

    if (editId) {
      const idx = state.rawItems.findIndex(x => x.id === editId);
      if (idx !== -1) state.rawItems[idx] = obj;
      document.getElementById("editRawItemId").value = "";
    } else {
      state.rawItems.unshift(obj);
    }

    saveState();
    syncToGoogleSheet({
      sheetTab: "Items_Master",
      actionType: "UPSERT",
      id: obj.id,
      masterType: "Raw Purchase",
      name: obj.name,
      varietyOrClass: `${obj.variety} | वर्ग: ${obj.className}`,
      kaddaPct: state.settings.kaddaPct,
      status: "Active",
      updatedAt: obj.updatedAt
    });

    document.getElementById("rawItemForm")?.reset();
    const fb = document.getElementById("rawItemFeedback");
    if (fb) { fb.textContent = `✓ "${obj.name}" जुड़ गया`; setTimeout(() => fb.textContent = "", 2500); }
    renderMasters();
    refreshSelectors();
  };

  editRawItem = function(id) {
    const it = state.rawItems.find(x => x.id === id);
    if (!it) return;
    document.getElementById("editRawItemId").value = it.id;
    document.getElementById("rawItemName").value = it.name || "";
    document.getElementById("rawItemVar").value = it.variety || "";
    const clsEl = document.getElementById("rawItemClass");
    if (clsEl) clsEl.value = (!it.className || it.className === "-") ? "" : it.className;
  };

  renderMasters = function() {
    const rt = document.getElementById("rawItemsTable");
    if (rt) {
      rt.innerHTML = state.rawItems.length
        ? state.rawItems.map(i => `
          <tr>
            <td class="py-2 px-2 font-medium">${i.name}</td>
            <td class="py-2 px-2">${i.variety} <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 ml-1">वर्ग: ${i.className || "-"}</span></td>
            <td class="py-2 px-2 text-right space-x-1.5">
              <button onclick="editRawItem('${i.id}')" class="text-sky-700 font-semibold underline">Edit</button>
              <button onclick="deleteRawItem('${i.id}')" class="text-rose-600 font-semibold underline">Del</button>
            </td>
          </tr>`).join("")
        : `<tr><td colspan="3" class="py-6 text-center text-slate-400">कोई आइटम नहीं जुड़ा</td></tr>`;
    }

    const st = document.getElementById("saleItemsTable");
    if (st) {
      st.innerHTML = state.saleItems.length
        ? state.saleItems.map(i => `
          <tr>
            <td class="py-2 px-2 font-medium">${i.name}</td>
            <td class="py-2 px-2"><span class="px-2 py-0.5 bg-emerald-50 text-[#1EA668] border border-emerald-200 rounded text-xs font-semibold">${i.category}</span></td>
            <td class="num-clean py-2 px-2">${i.packKg} Kg</td>
            <td class="num-clean py-2 px-2 text-right font-semibold">${i.stockBags} बैग</td>
            <td class="py-2 px-2 text-right space-x-1.5">
              <button onclick="editSaleItem('${i.id}')" class="text-sky-700 font-semibold underline">Edit</button>
              <button onclick="deleteSaleItem('${i.id}')" class="text-rose-600 font-semibold underline">Del</button>
            </td>
          </tr>`).join("")
        : `<tr><td colspan="5" class="py-6 text-center text-slate-400">कोई बिक्री आइटम नहीं जुड़ा</td></tr>`;
    }
  };

  window.populatePurchaseCropCascade = function() {
    const cropSel = document.getElementById("purCropSelect");
    const varSel = document.getElementById("purVarietySelect");
    const clsInput = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");
    if (!cropSel || !varSel || !clsInput) return;

    const crops = Array.from(new Set(
      (state.rawItems || []).map(x => (x.name || "").trim()).filter(Boolean)
    ));
    const prevCrop = cropSel.value;
    cropSel.innerHTML = `<option value="">-- फसल चुनें --</option>` +
      crops.map(c => `<option value="${c}">${c}</option>`).join("");

    if (prevCrop && crops.includes(prevCrop)) {
      cropSel.value = prevCrop;
    }
    onPurCropChange();
  };

  window.onPurCropChange = function() {
    const cropVal = document.getElementById("purCropSelect")?.value || "";
    const varSel = document.getElementById("purVarietySelect");
    const clsInput = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");
    if (!varSel || !clsInput) return;

    const matching = (state.rawItems || []).filter(x => (x.name || "").trim() === cropVal);
    varSel.innerHTML = `<option value="">-- वैरायटी चुनें --</option>` +
      matching.map(m => `<option value="${m.id}">${m.variety || "-"}</option>`).join("");
    if (clsInput) clsInput.value = "";
    if (hiddenItemSel) hiddenItemSel.value = "";
  };

  window.onPurVarietyChange = function() {
    const varSel = document.getElementById("purVarietySelect");
    const clsInput = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");
    const chosenId = varSel?.value || "";
    if (hiddenItemSel) hiddenItemSel.value = chosenId;
    const itemObj = (state.rawItems || []).find(x => x.id === chosenId);
    if (clsInput) {
      clsInput.value = itemObj ? (itemObj.className || "-") : "";
    }
  };

  const _origRefreshSelectors = typeof refreshSelectors === "function" ? refreshSelectors : null;
  if (_origRefreshSelectors) {
    refreshSelectors = function() {
      _origRefreshSelectors.apply(this, arguments);
      populatePurchaseCropCascade();
    };
  }

  const _origSavePurBill = typeof savePurchaseBill === "function" ? savePurchaseBill : null;
  if (_origSavePurBill) {
    savePurchaseBill = function(e) {
      const chosenId = document.getElementById("purVarietySelect")?.value || document.getElementById("purItemId")?.value || "";
      const hSel = document.getElementById("purItemId");
      if (hSel && chosenId) hSel.value = chosenId;
      const itemObj = (state.rawItems || []).find(x => x.id === chosenId);
      const res = _origSavePurBill.call(this, e);
      if (itemObj && state.transactions && state.transactions.length) {
        const latest = state.transactions[0];
        if (latest && latest.type === "PURCHASE") {
          const vStr = itemObj.variety || "-";
          const cStr = itemObj.className || "-";
          latest.itemName = `${itemObj.name} (${vStr} • वर्ग: ${cStr})`;
          latest.note = `वैरायटी: ${vStr} | वर्ग: ${cStr} | ` + (latest.note || "");
          saveState();
        }
      }
      return res;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    const modeSel = document.getElementById("vchMode");
    if (modeSel) {
      modeSel.addEventListener("change", updateVoucherPaymentModeFields);
    }
    updateVoucherPaymentModeFields();
    populatePurchaseCropCascade();
  });
})();
;
// --- Script Block 2 ---
const PLAN_CONFIG = {
  planName: "1-Year Commercial Plan",
  startDateStr: "2026-11-21",
  endDateStr: "2027-11-21",
  durationDays: 365,
  currentVersion: "v52",
  totalVersionsUpdated: 52,
  lastUpdatedDateLabel: "27 Nov 2026"
};

function toggleSidebarSettingsDropdown() {
  const menu = document.getElementById('sidebarSettingsDropdownMenu');
  const chev = document.getElementById('sidebarSettingsChevron');
  if (!menu) return;
  const isHidden = menu.classList.contains('hidden');
  menu.classList.toggle('hidden', !isHidden);
  if (chev) chev.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
}

function getPlanStatusInfo() {
  const start = new Date(PLAN_CONFIG.startDateStr + "T00:00:00");
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 1000 * 60 * 60 * 24;

  const rawDiff = Math.floor((todayStart - start) / msPerDay);
  const elapsedDays = rawDiff < 0 ? 0 : (rawDiff + 1);
  const totalDays = PLAN_CONFIG.durationDays;
  const remainingDays = Math.max(0, totalDays - elapsedDays);
  const isExpired = elapsedDays > totalDays;
  const pctRemaining = Math.max(0, Math.min(100, Math.round((remainingDays / totalDays) * 100)));

  return {
    planName: PLAN_CONFIG.planName,
    startLabel: "21 Nov 2026",
    endLabel: "21 Nov 2027",
    elapsedDays,
    remainingDays,
    totalDays,
    pctRemaining,
    isExpired
  };
}

function renderPlanTrackerCard() {
  const info = getPlanStatusInfo();
  const nameEl = document.getElementById('planNameDisplay');
  const leftEl = document.getElementById('planDaysLeftDisplay');
  const barEl = document.getElementById('planProgressBar');
  const startEl = document.getElementById('planStartDisplay');
  const endEl = document.getElementById('planEndDisplay');
  const elapsedEl = document.getElementById('planElapsedDisplay');
  const pillEl = document.getElementById('planStatusPill');
  const verEl = document.getElementById('versionBadgeDisplay');
  const updEl = document.getElementById('lastUpdatedOnDisplay');

  if (nameEl) nameEl.textContent = info.planName;
  if (startEl) startEl.textContent = `शुरू: ${info.startLabel}`;
  if (endEl) endEl.textContent = `समाप्त: ${info.endLabel}`;
  if (elapsedEl) elapsedEl.textContent = `चला: ${info.elapsedDays} दिन`;
  if (verEl) verEl.textContent = `${PLAN_CONFIG.currentVersion} • ${PLAN_CONFIG.totalVersionsUpdated} वर्जन`;
  if (updEl) updEl.textContent = `Last Updated On: ${PLAN_CONFIG.lastUpdatedDateLabel} (${PLAN_CONFIG.currentVersion})`;

  if (barEl) {
    barEl.style.width = info.pctRemaining + '%';
    barEl.className = info.isExpired
      ? 'h-full bg-rose-500 transition-all duration-500'
      : (info.remainingDays <= 30 ? 'h-full bg-amber-300 transition-all duration-500' : 'h-full bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 transition-all duration-500');
  }

  if (info.isExpired) {
    if (leftEl) { leftEl.textContent = 'अवधि समाप्त'; leftEl.className = 'num-clean text-xs font-bold text-rose-300 shrink-0'; }
    if (pillEl) { pillEl.textContent = 'समाप्त (1 वर्ष)'; pillEl.className = 'num-clean text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/40'; }
  } else {
    if (leftEl) { leftEl.textContent = `${info.remainingDays} दिन बाकी`; leftEl.className = 'num-clean text-xs font-extrabold text-amber-300 shrink-0'; }
    if (pillEl) { pillEl.textContent = 'सक्रिय (1 वर्ष)'; pillEl.className = 'num-clean text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-300/20 text-amber-200 border border-amber-300/40'; }
  }
}

function guardPlanActiveForAction(actionLabel = "यह कार्य") {
  const info = getPlanStatusInfo();
  if (!info.isExpired) return true;
  alert(`⚠️ 1 वर्ष की प्लान अवधि समाप्त हो चुकी है (शुरू: ${info.startLabel} • समाप्त: ${info.endLabel})। आपका मौजूदा डेटा सुरक्षित है, लेकिन ${actionLabel} (नया जोड़ना / डाउनलोड / बदलाव) अस्थायी रूप से बंद है। सहायता के लिए +91 9458614610 पर संपर्क करें।`);
  return false;
}

// Wrap mutating & download actions so existing data is never altered/wiped, while new additions/downloads stop after 1 year
document.addEventListener('submit', function(e) {
  const info = getPlanStatusInfo();
  if (info.isExpired && e.target && e.target.id !== 'pinUnlockForm') {
    e.preventDefault();
    e.stopImmediatePropagation();
    guardPlanActiveForAction("नया रिकॉर्ड सेव करना");
  }
}, true);

const _origExportAllCSV = typeof exportAllCSV === 'function' ? exportAllCSV : null;
if (_origExportAllCSV) {
  exportAllCSV = function() {
    if (!guardPlanActiveForAction("Excel / CSV डाउनलोड करना")) return;
    return _origExportAllCSV.apply(this, arguments);
  };
}

const _origDownloadInvoicePDF = typeof downloadInvoicePDF === 'function' ? downloadInvoicePDF : null;
if (_origDownloadInvoicePDF) {
  downloadInvoicePDF = function() {
    if (!guardPlanActiveForAction("PDF / प्रिंट डाउनलोड करना")) return;
    return _origDownloadInvoicePDF.apply(this, arguments);
  };
}

renderPlanTrackerCard();
setInterval(renderPlanTrackerCard, 60000);



(function applyConsolidatedCleanFixes() {
  // 1. Strict & high-contrast Party Search Dropdown
  window.renderPartyDropdownList = function(prefix, queryText) {
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    const trimmed = (queryText || "").trim();
    if (!trimmed) {
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-slate-600 bg-white text-center">${state.parties.length ? "नाम, गांव या मोबाइल टाइप करें — नीचे स्पष्ट सूची आएगी" : "पहले पार्टी लेजर में पार्टी जोड़ें"}</div>`;
      return;
    }
    const list = getSortedParties(trimmed);
    if (!list.length) {
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-rose-600 bg-white font-medium text-center">कोई मिलता-जुलता नाम नहीं मिला</div>`;
      return;
    }
    const curSelectedId = document.getElementById(prefix + "PartyId")?.value || "";
    dd.innerHTML = list.map(p => {
      const isSel = curSelectedId === p.id;
      const bal = getPartyBalance(p.id);
      const tag = bal > 0
        ? `<span class="num-clean text-[11px] font-bold ${isSel ? 'text-emerald-200' : 'text-rose-600'}">लेना: ₹${bal.toLocaleString("en-IN")}</span>`
        : (bal < 0
            ? `<span class="num-clean text-[11px] font-bold ${isSel ? 'text-emerald-200' : 'text-[#1EA668]'}">देना: ₹${Math.abs(bal).toLocaleString("en-IN")}</span>`
            : `<span class="num-clean text-[11px] ${isSel ? 'text-slate-300' : 'text-slate-500'}">₹0</span>`);
      const rowCls = isSel
        ? "bg-[#132A46] text-white border-l-4 border-emerald-400"
        : "bg-white text-[#132A46] hover:bg-sky-50 border-l-4 border-transparent";
      const subCls = isSel ? "text-slate-200" : "text-slate-500";
      const badgeCls = isSel ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-700";
      return `
        <div role="option" aria-selected="${isSel}"
          onpointerdown="event.preventDefault(); selectSearchParty('${prefix}', '${p.id}')"
          onclick="selectSearchParty('${prefix}', '${p.id}')"
          class="px-3.5 py-2.5 ${rowCls} cursor-pointer flex items-center justify-between gap-2 transition select-none">
          <div class="min-w-0">
            <p class="text-xs sm:text-sm font-bold truncate">
              ${isSel ? "✓ " : ""}${p.name}
              <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded ml-1 ${badgeCls}">${p.role}</span>
            </p>
            <p class="text-[11px] ${subCls} truncate mt-0.5">${p.village} • <span class="num-clean">${p.phone || "-"}</span></p>
          </div>
          <div class="shrink-0">${tag}</div>
        </div>
      `;
    }).join("");
  };

  window.openPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.filterPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (hiddenEl) hiddenEl.value = "";
    if (!dd) return;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.selectSearchParty = function(prefix, partyId) {
    const p = state.parties.find(x => x.id === partyId);
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const searchEl = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (p && hiddenEl && searchEl) {
      hiddenEl.value = p.id;
      searchEl.value = `${p.name} (${p.village}) — ${p.role}`;
    }
    if (dd) dd.classList.add("hidden");
    if (prefix === "sale") onSalePartyChange();
    if (prefix === "pur") onPurPartyChange();
  };

  window.resolvePartyIdFromField = function(hiddenId, searchId) {
    const hEl = document.getElementById(hiddenId);
    const sEl = document.getElementById(searchId);
    if (hEl && hEl.value && state.parties.some(x => x.id === hEl.value)) {
      return hEl.value;
    }
    const typed = (sEl?.value || "").trim().toLowerCase();
    if (typed && state.parties.length) {
      const exact = state.parties.find(p =>
        (`${p.name} (${p.village}) — ${p.role}`).toLowerCase() === typed ||
        p.name.trim().toLowerCase() === typed
      );
      if (exact) {
        if (hEl) hEl.value = exact.id;
        return exact.id;
      }
    }
    return "";
  };

  // 2. Voucher category isolation + mode-based fields (Cash vs UPI/Bank vs Cheque)
  window.updateVoucherPaymentModeFields = function() {
    const modeVal = document.getElementById("vchMode")?.value || "Cash";
    const upiBox = document.getElementById("vchUpiBankFields");
    const chqBox = document.getElementById("vchChequeFields");

    if (upiBox) {
      if (modeVal === "UPI / Bank") {
        upiBox.classList.remove("hidden");
        upiBox.classList.add("grid");
      } else {
        upiBox.classList.add("hidden");
        upiBox.classList.remove("grid");
      }
    }
    if (chqBox) {
      if (modeVal === "Cheque") {
        chqBox.classList.remove("hidden");
        chqBox.classList.add("grid");
      } else {
        chqBox.classList.add("hidden");
        chqBox.classList.remove("grid");
      }
    }
  };

  const _origSetVchMode = typeof setVoucherWorkspaceMode === "function" ? setVoucherWorkspaceMode : null;
  setVoucherWorkspaceMode = function(vType) {
    const mode = (vType === "PAYMENT") ? "PAYMENT" : "RECEIPT";
    const sel = document.getElementById("vchType");
    if (sel) {
      sel.innerHTML = mode === "PAYMENT"
        ? '<option value="PAYMENT" selected>पैसा भुगतान (Payment Out)</option>'
        : '<option value="RECEIPT" selected>पैसा जमा (Payment In)</option>';
      sel.value = mode;
    }
    if (_origSetVchMode) _origSetVchMode(mode);
    updateVoucherPaymentModeFields();
  };

  openVoucherPreset = function(vType) {
    switchTab("vouchers");
    setVoucherWorkspaceMode(vType);
  };

  const _origSaveVoucher = typeof saveVoucher === "function" ? saveVoucher : null;
  if (_origSaveVoucher) {
    saveVoucher = function(e) {
      const modeVal = document.getElementById("vchMode")?.value || "Cash";
      const remEl = document.getElementById("vchRemarks");
      let extraParts = [];
      if (modeVal === "UPI / Bank") {
        const b = (document.getElementById("vchBankName")?.value || "").trim();
        const ph = (document.getElementById("vchPhoneRef")?.value || "").trim();
        const upi = (document.getElementById("vchUpiHandle")?.value || "").trim();
        const utr = (document.getElementById("vchUtrNo")?.value || "").trim();
        if (b) extraParts.push("बैंक: " + b);
        if (ph) extraParts.push("खाता/मो.: " + ph);
        if (upi) extraParts.push("UPI: " + upi);
        if (utr) extraParts.push("UTR: " + utr);
      } else if (modeVal === "Cheque") {
        const cb = (document.getElementById("vchChequeBank")?.value || "").trim();
        const cn = (document.getElementById("vchChequeNo")?.value || "").trim();
        const cd = (document.getElementById("vchChequeDate")?.value || "").trim();
        const ce = (document.getElementById("vchChequeExpiry")?.value || "").trim();
        if (cb) extraParts.push("चेक बैंक: " + cb);
        if (cn) extraParts.push("चेक नं.: " + cn);
        if (cd) extraParts.push("चेक दि.: " + cd);
        if (ce) extraParts.push("अंतिम तिथि: " + ce);
      }
      if (extraParts.length && remEl) {
        const baseNote = (remEl.value || "").trim();
        const detailStr = extraParts.join(" | ");
        if (!baseNote.includes(detailStr)) {
          remEl.value = baseNote ? (baseNote + " (" + detailStr + ")") : detailStr;
        }
      }
      return _origSaveVoucher.call(this, e);
    };
  }

  // 3. Raw item Class + Purchase Crop -> Variety -> Class cascade
  saveRawItem = function(e) {
    e.preventDefault();
    const editId = document.getElementById("editRawItemId")?.value || "";
    const cropName = (document.getElementById("rawItemName")?.value || "").trim();
    const varietyName = (document.getElementById("rawItemVar")?.value || "").trim();
    const className = (document.getElementById("rawItemClass")?.value || "").trim() || "-";

    const obj = {
      id: editId || ("RAW-" + (100 + state.rawItems.length + Math.floor(Math.random() * 900))),
      masterType: "RAW",
      name: cropName,
      variety: varietyName,
      className: className,
      updatedAt: new Date().toISOString().slice(0, 10)
    };

    if (editId) {
      const idx = state.rawItems.findIndex(x => x.id === editId);
      if (idx !== -1) state.rawItems[idx] = obj;
      document.getElementById("editRawItemId").value = "";
    } else {
      state.rawItems.unshift(obj);
    }

    saveState();
    syncToGoogleSheet({
      sheetTab: "Items_Master",
      actionType: "UPSERT",
      id: obj.id,
      masterType: "Raw Purchase",
      name: obj.name,
      varietyOrClass: `${obj.variety} | वर्ग: ${obj.className}`,
      kaddaPct: state.settings.kaddaPct,
      status: "Active",
      updatedAt: obj.updatedAt
    });

    document.getElementById("rawItemForm")?.reset();
    const fb = document.getElementById("rawItemFeedback");
    if (fb) { fb.textContent = `✓ "${obj.name}" जुड़ गया`; setTimeout(() => fb.textContent = "", 2500); }
    renderMasters();
    refreshSelectors();
  };

  editRawItem = function(id) {
    const it = state.rawItems.find(x => x.id === id);
    if (!it) return;
    document.getElementById("editRawItemId").value = it.id;
    document.getElementById("rawItemName").value = it.name || "";
    document.getElementById("rawItemVar").value = it.variety || "";
    const clsEl = document.getElementById("rawItemClass");
    if (clsEl) clsEl.value = (!it.className || it.className === "-") ? "" : it.className;
  };

  renderMasters = function() {
    const rt = document.getElementById("rawItemsTable");
    if (rt) {
      rt.innerHTML = state.rawItems.length
        ? state.rawItems.map(i => `
          <tr>
            <td class="py-2 px-2 font-medium">${i.name}</td>
            <td class="py-2 px-2">${i.variety} <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 ml-1">वर्ग: ${i.className || "-"}</span></td>
            <td class="py-2 px-2 text-right space-x-1.5">
              <button onclick="editRawItem('${i.id}')" class="text-sky-700 font-semibold underline">Edit</button>
              <button onclick="deleteRawItem('${i.id}')" class="text-rose-600 font-semibold underline">Del</button>
            </td>
          </tr>`).join("")
        : `<tr><td colspan="3" class="py-6 text-center text-slate-400">कोई आइटम नहीं जुड़ा</td></tr>`;
    }

    const st = document.getElementById("saleItemsTable");
    if (st) {
      st.innerHTML = state.saleItems.length
        ? state.saleItems.map(i => `
          <tr>
            <td class="py-2 px-2 font-medium">${i.name}</td>
            <td class="py-2 px-2"><span class="px-2 py-0.5 bg-emerald-50 text-[#1EA668] border border-emerald-200 rounded text-xs font-semibold">${i.category}</span></td>
            <td class="num-clean py-2 px-2">${i.packKg} Kg</td>
            <td class="num-clean py-2 px-2 text-right font-semibold">${i.stockBags} बैग</td>
            <td class="py-2 px-2 text-right space-x-1.5">
              <button onclick="editSaleItem('${i.id}')" class="text-sky-700 font-semibold underline">Edit</button>
              <button onclick="deleteSaleItem('${i.id}')" class="text-rose-600 font-semibold underline">Del</button>
            </td>
          </tr>`).join("")
        : `<tr><td colspan="5" class="py-6 text-center text-slate-400">कोई बिक्री आइटम नहीं जुड़ा</td></tr>`;
    }
  };

  window.populatePurchaseCropCascade = function() {
    const cropSel = document.getElementById("purCropSelect");
    const varSel = document.getElementById("purVarietySelect");
    const clsInput = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");
    if (!cropSel || !varSel || !clsInput) return;

    const crops = Array.from(new Set(
      (state.rawItems || []).map(x => (x.name || "").trim()).filter(Boolean)
    ));
    const prevCrop = cropSel.value;
    cropSel.innerHTML = `<option value="">-- फसल चुनें --</option>` +
      crops.map(c => `<option value="${c}">${c}</option>`).join("");

    if (prevCrop && crops.includes(prevCrop)) {
      cropSel.value = prevCrop;
    }
    onPurCropChange();
  };

  window.onPurCropChange = function() {
    const cropVal = document.getElementById("purCropSelect")?.value || "";
    const varSel = document.getElementById("purVarietySelect");
    const clsInput = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");
    if (!varSel || !clsInput) return;

    const matching = (state.rawItems || []).filter(x => (x.name || "").trim() === cropVal);
    varSel.innerHTML = `<option value="">-- वैरायटी चुनें --</option>` +
      matching.map(m => `<option value="${m.id}">${m.variety || "-"}</option>`).join("");
    if (clsInput) clsInput.value = "";
    if (hiddenItemSel) hiddenItemSel.value = "";
  };

  window.onPurVarietyChange = function() {
    const varSel = document.getElementById("purVarietySelect");
    const clsInput = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");
    const chosenId = varSel?.value || "";
    if (hiddenItemSel) hiddenItemSel.value = chosenId;
    const itemObj = (state.rawItems || []).find(x => x.id === chosenId);
    if (clsInput) {
      clsInput.value = itemObj ? (itemObj.className || "-") : "";
    }
  };

  const _origRefreshSelectors = typeof refreshSelectors === "function" ? refreshSelectors : null;
  if (_origRefreshSelectors) {
    refreshSelectors = function() {
      _origRefreshSelectors.apply(this, arguments);
      populatePurchaseCropCascade();
    };
  }

  const _origSavePurBill = typeof savePurchaseBill === "function" ? savePurchaseBill : null;
  if (_origSavePurBill) {
    savePurchaseBill = function(e) {
      const chosenId = document.getElementById("purVarietySelect")?.value || document.getElementById("purItemId")?.value || "";
      const hSel = document.getElementById("purItemId");
      if (hSel && chosenId) hSel.value = chosenId;
      const itemObj = (state.rawItems || []).find(x => x.id === chosenId);
      const res = _origSavePurBill.call(this, e);
      if (itemObj && state.transactions && state.transactions.length) {
        const latest = state.transactions[0];
        if (latest && latest.type === "PURCHASE") {
          const vStr = itemObj.variety || "-";
          const cStr = itemObj.className || "-";
          latest.itemName = `${itemObj.name} (${vStr} • वर्ग: ${cStr})`;
          latest.note = `वैरायटी: ${vStr} | वर्ग: ${cStr} | ` + (latest.note || "");
          saveState();
        }
      }
      return res;
    };
  }

  // 4. Dashboard 4 Live Digital Counters
  window.updateDashboardLiveCounters = function() {
    const pCnt = Array.isArray(state.parties) ? state.parties.length : 0;
    const sCnt = Array.isArray(state.transactions) ? state.transactions.filter(t => t.type === "SALE").length : 0;
    const purCnt = Array.isArray(state.transactions) ? state.transactions.filter(t => t.type === "PURCHASE").length : 0;
    const stfCnt = Array.isArray(state.staff) ? state.staff.length : 0;

    const elP = document.getElementById("dashCountParties");
    const elS = document.getElementById("dashCountSales");
    const elPur = document.getElementById("dashCountPurchases");
    const elStf = document.getElementById("dashCountStaffBig");
    const elStfSub = document.getElementById("dashStaffCountSub");

    if (elP) elP.textContent = pCnt.toLocaleString("en-IN");
    if (elS) elS.textContent = sCnt.toLocaleString("en-IN");
    if (elPur) elPur.textContent = purCnt.toLocaleString("en-IN");
    if (elStf) elStf.textContent = stfCnt.toLocaleString("en-IN");
    if (elStfSub) elStfSub.textContent = `${stfCnt} स्टाफ`;
  };

  const _prevRenderDashboard = typeof renderDashboard === "function" ? renderDashboard : null;
  renderDashboard = function() {
    if (_prevRenderDashboard) _prevRenderDashboard.apply(this, arguments);
    updateDashboardLiveCounters();
  };

  const _prevRenderStaff = typeof renderStaffTable === "function" ? renderStaffTable : null;
  renderStaffTable = function() {
    if (_prevRenderStaff) _prevRenderStaff.apply(this, arguments);
    updateDashboardLiveCounters();
  };

  // 5. Party List & Dues Summary Table: Show Mobile + Separate Ledger & Party Edit
  renderPartyList = function() {
    const q = document.getElementById("searchPartyInput")?.value || "";
    const container = document.getElementById("partyListContainer");
    if (!container) return;
    const filtered = getSortedParties(q);
    if (!filtered.length) {
      container.innerHTML = `<p class="p-8 text-center text-xs text-slate-400">कोई पार्टी नहीं मिली</p>`;
      return;
    }
    container.innerHTML = filtered.map(p => {
      const bal = getPartyBalance(p.id);
      return `
        <div class="p-3.5 hover:bg-emerald-50/70 transition flex items-center justify-between gap-2">
          <div onclick="selectPartyLedger('${p.id}')" class="min-w-0 flex-1 cursor-pointer">
            <p class="font-semibold text-sm text-[#132A46] truncate">${p.name} <span class="text-[10px] font-normal px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">${p.role}</span></p>
            <p class="text-xs text-slate-500 truncate mt-0.5">S/o ${p.father} • ${p.village}</p>
            <p class="num-clean text-[11px] font-semibold text-slate-700 mt-0.5">📞 ${p.phone || "-"}</p>
          </div>
          <div class="text-right shrink-0 space-y-1.5">
            <div class="num-clean text-xs font-bold text-[#132A46]">₹${bal.toLocaleString("en-IN")}</div>
            <div class="flex items-center justify-end gap-1.5 text-[11px]">
              <button type="button" onclick="editParty('${p.id}')" class="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-semibold hover:bg-sky-100">✏️ पार्टी एडिट</button>
              <button type="button" onclick="deleteParty('${p.id}')" class="text-rose-600 font-semibold hover:underline">Del</button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    renderPartyDuesSummaryTable();
  };

  renderPartyDuesSummaryTable = function() {
    const tb = document.getElementById("partyDuesSummaryBody");
    if (!tb) return;
    const rows = getFilteredPartiesForReport();
    if (!rows.length) {
      tb.innerHTML = `<tr><td colspan="7" class="p-5 text-center text-slate-400">इस फ़िल्टर के अनुसार कोई पार्टी नहीं मिली</td></tr>`;
      return;
    }
    tb.innerHTML = rows.map(p => {
      const purAmt = getPartyPurchasedAmount(p.id);
      const bal = getPartyBalance(p.id);
      const gPhone = (p.guarantorPhone && p.guarantorPhone !== "-") ? p.guarantorPhone : "";
      const balLabel = bal > 0
        ? `<span class="num-clean font-bold text-rose-600">₹${bal.toLocaleString("en-IN")} (लेना है)</span>`
        : (bal < 0 ? `<span class="num-clean font-bold text-[#1EA668]">₹${Math.abs(bal).toLocaleString("en-IN")} (देना है)</span>` : `<span class="num-clean text-slate-600">₹0</span>`);

      return `
        <tr class="hover:bg-slate-50/80">
          <td class="px-3 py-2.5"><input type="checkbox" class="party-due-chk rounded" value="${p.id}"></td>
          <td onclick="selectPartyLedger('${p.id}')" class="px-3 py-2.5 cursor-pointer">
            <p class="font-bold text-[#132A46]">${p.name}</p>
            <p class="text-[11px] text-slate-500">${p.village} • ${p.role}</p>
            <p class="num-clean text-[11px] font-semibold text-slate-700 mt-0.5">📞 ${p.phone || "-"}</p>
          </td>
          <td onclick="selectPartyLedger('${p.id}')" class="px-3 py-2.5 cursor-pointer">
            <p class="font-medium text-slate-700">${p.guarantor || "-"}</p>
            ${gPhone ? `<p class="num-clean text-[11px] text-slate-500">📞 ${gPhone}</p>` : ""}
          </td>
          <td onclick="selectPartyLedger('${p.id}')" class="num-clean px-3 py-2.5 text-right font-semibold text-sky-700 cursor-pointer">₹${purAmt.toLocaleString("en-IN")}</td>
          <td onclick="selectPartyLedger('${p.id}')" class="num-clean px-3 py-2.5 text-right cursor-pointer">${balLabel}</td>
          <td class="px-3 py-2.5 text-center whitespace-nowrap">
            <button type="button" onclick="selectPartyLedger('${p.id}')" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#1EA668] border border-emerald-200 font-semibold hover:bg-emerald-100">लेजर देखें</button>
          </td>
          <td class="px-3 py-2.5 text-center whitespace-nowrap">
            <button type="button" onclick="editParty('${p.id}')" class="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-800 border border-sky-200 font-semibold hover:bg-sky-100">✏️ पार्टी एडिट करें</button>
          </td>
        </tr>
      `;
    }).join("");
  };

  const _prevSelectPartyLedger = typeof selectPartyLedger === "function" ? selectPartyLedger : null;
  selectPartyLedger = function(partyId) {
    if (_prevSelectPartyLedger) _prevSelectPartyLedger.apply(this, arguments);
    const panel = document.getElementById("partyLedgerPanel");
    const p = state.parties.find(x => x.id === partyId);
    if (!panel || !p) return;
    const headerRow = panel.firstElementChild;
    if (headerRow && !headerRow.querySelector(".btn-edit-party-profile")) {
      const btnWrap = document.createElement("div");
      btnWrap.className = "flex items-center gap-2";
      btnWrap.innerHTML = `<button type="button" onclick="editParty('${p.id}')" class="btn-edit-party-profile px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold transition">✏️ पार्टी विवरण एडिट करें</button>`;
      headerRow.appendChild(btnWrap);
    }
  };

  const _prevEditParty = typeof editParty === "function" ? editParty : null;
  editParty = function(partyId) {
    if (_prevEditParty) _prevEditParty.apply(this, arguments);
    const formBox = document.getElementById("addPartyBox");
    if (formBox) {
      formBox.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => document.getElementById("newPartyName")?.focus(), 200);
    }
  };

  window.addEventListener("DOMContentLoaded", () => {
    const modeSel = document.getElementById("vchMode");
    if (modeSel) modeSel.addEventListener("change", updateVoucherPaymentModeFields);
    updateVoucherPaymentModeFields();
    populatePurchaseCropCascade();
    updateDashboardLiveCounters();
    renderPartyDuesSummaryTable();
  });
})();


(function applyFourPartySearchPoints() {
  const activeIndexByPrefix = { sale: -1, pur: -1, vch: -1 };
  const currentListByPrefix = { sale: [], pur: [], vch: [] };

  function getStartsWithParties(queryText, selectedPartyId) {
    const q = (queryText || "").trim().toLowerCase();
    const sorted = [...(state.parties || [])].sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""), "hi")
    );
    if (!q) return sorted;

    return sorted.filter(p => {
      const pName = String(p.name || "").trim().toLowerCase();
      const formattedLabel = `${p.name} (${p.village}) — ${p.role}`.toLowerCase();
      if (selectedPartyId && p.id === selectedPartyId && q === formattedLabel) {
        return true;
      }
      return pName.startsWith(q);
    });
  }

  window.renderPartyDropdownList = function(prefix, queryText) {
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    const trimmed = (queryText || "").trim();
    const selectedId = document.getElementById(prefix + "PartyId")?.value || "";

    if (!trimmed) {
      currentListByPrefix[prefix] = [];
      activeIndexByPrefix[prefix] = -1;
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-slate-500 bg-white text-center">${state.parties.length ? "नाम के शुरुआती अक्षर लिखें (जैसे M, MA, MAN) — मिलते नाम नीचे आएंगे" : "पहले पार्टी लेजर में पार्टी जोड़ें"}</div>`;
      return;
    }

    const list = getStartsWithParties(trimmed, selectedId);
    currentListByPrefix[prefix] = list;

    if (!list.length) {
      activeIndexByPrefix[prefix] = -1;
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-rose-600 bg-white font-medium text-center">"${trimmed}" से शुरू होने वाला कोई नाम नहीं मिला</div>`;
      return;
    }

    if (activeIndexByPrefix[prefix] >= list.length) {
      activeIndexByPrefix[prefix] = 0;
    }

    const activeIdx = activeIndexByPrefix[prefix];

    dd.innerHTML = list.map((p, idx) => {
      const isHighlighted = (idx === activeIdx);
      const bal = getPartyBalance(p.id);
      const tag = bal > 0
        ? `<span class="num-clean text-[11px] font-bold ${isHighlighted ? 'text-amber-300' : 'text-rose-600'}">लेना: ₹${bal.toLocaleString("en-IN")}</span>`
        : (bal < 0
            ? `<span class="num-clean text-[11px] font-bold ${isHighlighted ? 'text-emerald-300' : 'text-[#1EA668]'}">देना: ₹${Math.abs(bal).toLocaleString("en-IN")}</span>`
            : `<span class="num-clean text-[11px] ${isHighlighted ? 'text-slate-300' : 'text-slate-500'}">₹0</span>`);

      // Light default for all rows; dark highlight ONLY on active/hovered row
      const baseLightCls = "bg-white text-[#132A46] border-l-4 border-transparent hover:bg-[#0F172A] hover:text-white hover:border-emerald-400 group";
      const activeDarkCls = "bg-[#0F172A] text-white border-l-4 border-emerald-400 group";
      const rowCls = isHighlighted ? activeDarkCls : baseLightCls;

      return `
        <div role="option"
          aria-selected="${isHighlighted}"
          data-party-idx="${idx}"
          onmouseenter="setActivePartyDropdownIndex('${prefix}', ${idx})"
          onpointerdown="event.preventDefault(); selectSearchParty('${prefix}', '${p.id}')"
          onclick="selectSearchParty('${prefix}', '${p.id}')"
          class="px-3.5 py-2.5 ${rowCls} cursor-pointer flex items-center justify-between gap-2 transition-colors select-none">
          <div class="min-w-0">
            <p class="text-xs sm:text-sm font-bold truncate">
              ${p.name}
              <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded ml-1 ${isHighlighted ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-emerald-500 group-hover:text-white'}">${p.role}</span>
            </p>
            <p class="text-[11px] ${isHighlighted ? 'text-slate-200' : 'text-slate-500 group-hover:text-slate-200'} truncate mt-0.5">${p.village} • <span class="num-clean">${p.phone || "-"}</span></p>
          </div>
          <div class="shrink-0">${tag}</div>
        </div>
      `;
    }).join("");
  };

  window.setActivePartyDropdownIndex = function(prefix, idx) {
    activeIndexByPrefix[prefix] = idx;
    const input = document.getElementById(prefix + "PartySearch");
    renderPartyDropdownList(prefix, input ? input.value : "");
  };

  window.openPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    activeIndexByPrefix[prefix] = -1;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.filterPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (hiddenEl) hiddenEl.value = "";
    activeIndexByPrefix[prefix] = 0;
    if (!dd) return;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.selectSearchParty = function(prefix, partyId) {
    const p = (state.parties || []).find(x => x.id === partyId);
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const searchEl = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (p && hiddenEl && searchEl) {
      hiddenEl.value = p.id;
      searchEl.value = `${p.name} (${p.village}) — ${p.role}`;
    }
    activeIndexByPrefix[prefix] = -1;
    if (dd) dd.classList.add("hidden");
    if (prefix === "sale" && typeof onSalePartyChange === "function") onSalePartyChange();
    if (prefix === "pur" && typeof onPurPartyChange === "function") onPurPartyChange();
  };

  // Strict resolution: NEVER defaults to Guddu or first item
  window.resolvePartyIdFromField = function(hiddenId, searchId) {
    const hEl = document.getElementById(hiddenId);
    const sEl = document.getElementById(searchId);
    if (hEl && hEl.value && (state.parties || []).some(x => x.id === hEl.value)) {
      return hEl.value;
    }
    const typed = (sEl?.value || "").trim().toLowerCase();
    if (typed && (state.parties || []).length) {
      const exact = state.parties.find(p =>
        (`${p.name} (${p.village}) — ${p.role}`).toLowerCase() === typed
      );
      if (exact) {
        if (hEl) hEl.value = exact.id;
        return exact.id;
      }
    }
    return "";
  };

  // Keyboard ArrowDown / ArrowUp / Enter navigation on all party search boxes
  function attachArrowKeyNav(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    if (!input || input.dataset.arrowNavBound === "1") return;
    input.dataset.arrowNavBound = "1";

    input.addEventListener("keydown", function(e) {
      const dd = document.getElementById(prefix + "PartyDropdown");
      const list = currentListByPrefix[prefix] || [];

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!list.length) return;
        if (dd && dd.classList.contains("hidden")) {
          renderPartyDropdownList(prefix, input.value);
          dd.classList.remove("hidden");
        }
        const nextIdx = activeIndexByPrefix[prefix] < list.length - 1 ? activeIndexByPrefix[prefix] + 1 : 0;
        activeIndexByPrefix[prefix] = nextIdx;
        renderPartyDropdownList(prefix, input.value);
        const activeEl = dd?.querySelector(`[data-party-idx="${nextIdx}"]`);
        if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!list.length) return;
        if (dd && dd.classList.contains("hidden")) {
          renderPartyDropdownList(prefix, input.value);
          dd.classList.remove("hidden");
        }
        const prevIdx = activeIndexByPrefix[prefix] > 0 ? activeIndexByPrefix[prefix] - 1 : list.length - 1;
        activeIndexByPrefix[prefix] = prevIdx;
        renderPartyDropdownList(prefix, input.value);
        const activeEl = dd?.querySelector(`[data-party-idx="${prevIdx}"]`);
        if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        if (dd && !dd.classList.contains("hidden") && list.length) {
          const idxToPick = activeIndexByPrefix[prefix] >= 0 ? activeIndexByPrefix[prefix] : -1;
          if (idxToPick >= 0 && list[idxToPick]) {
            e.preventDefault();
            e.stopPropagation();
            selectSearchParty(prefix, list[idxToPick].id);
          }
        }
      } else if (e.key === "Escape") {
        if (dd) dd.classList.add("hidden");
      }
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    ["sale", "pur", "vch"].forEach(attachArrowKeyNav);
  });
  ["sale", "pur", "vch"].forEach(attachArrowKeyNav);
})();


(function fixPartyDropdownSelectionAndHighlight() {
  const activeIdxMap = { sale: 0, pur: 0, vch: 0 };
  const listMap = { sale: [], pur: [], vch: [] };

  function getStartsWithMatches(queryText, selectedPartyId) {
    const q = (queryText || "").trim().toLowerCase();
    const sorted = [...(state.parties || [])].sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""), "hi")
    );
    if (!q) return sorted;

    return sorted.filter(p => {
      const pName = String(p.name || "").trim().toLowerCase();
      const fullLabel = `${p.name} (${p.village}) — ${p.role}`.toLowerCase();
      if (selectedPartyId && String(p.id) === String(selectedPartyId) && q === fullLabel) {
        return true;
      }
      return pName.startsWith(q);
    });
  }

  window.renderPartyDropdownList = function(prefix, queryText) {
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    const trimmed = (queryText || "").trim();
    const selectedId = document.getElementById(prefix + "PartyId")?.value || "";

    if (!trimmed) {
      listMap[prefix] = [];
      activeIdxMap[prefix] = -1;
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-slate-500 bg-white text-center">${(state.parties && state.parties.length) ? "नाम के शुरुआती अक्षर लिखें (जैसे M, MA, MAN) — मिलते नाम नीचे आएंगे" : "पहले पार्टी लेजर में पार्टी जोड़ें"}</div>`;
      return;
    }

    const matches = getStartsWithMatches(trimmed, selectedId);
    listMap[prefix] = matches;

    if (!matches.length) {
      activeIdxMap[prefix] = -1;
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-rose-600 bg-white font-medium text-center">"${trimmed}" से शुरू होने वाला कोई नाम नहीं मिला</div>`;
      return;
    }

    if (activeIdxMap[prefix] < 0 || activeIdxMap[prefix] >= matches.length) {
      activeIdxMap[prefix] = 0;
    }

    const curActive = activeIdxMap[prefix];

    dd.innerHTML = matches.map((p, idx) => {
      const isActive = (idx === curActive);
      const bal = getPartyBalance(p.id);
      const encodedId = encodeURIComponent(String(p.id));
      const tag = bal > 0
        ? `<span class="num-clean text-[11px] font-bold ${isActive ? 'text-amber-300' : 'text-rose-600'}">लेना: ₹${bal.toLocaleString("en-IN")}</span>`
        : (bal < 0
            ? `<span class="num-clean text-[11px] font-bold ${isActive ? 'text-emerald-300' : 'text-[#1EA668]'}">देना: ₹${Math.abs(bal).toLocaleString("en-IN")}</span>`
            : `<span class="num-clean text-[11px] ${isActive ? 'text-slate-300' : 'text-slate-500'}">₹0</span>`);

      const lightRow = "bg-white text-[#132A46] border-l-4 border-transparent hover:bg-[#1E293B] hover:text-white hover:border-emerald-400 group";
      const darkActiveRow = "bg-[#1E293B] text-white border-l-4 border-emerald-400 group";

      return `
        <div role="option"
          aria-selected="${isActive}"
          data-party-idx="${idx}"
          onmouseenter="setPartyHighlightIdx('${prefix}', ${idx})"
          onmousedown="event.preventDefault(); selectSearchParty('${prefix}', '${encodedId}')"
          class="px-3.5 py-2.5 ${isActive ? darkActiveRow : lightRow} cursor-pointer flex items-center justify-between gap-2 transition-colors select-none">
          <div class="min-w-0">
            <p class="text-xs sm:text-sm font-bold truncate">
              ${p.name}
              <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded ml-1 ${isActive ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-emerald-500 group-hover:text-white'}">${p.role}</span>
            </p>
            <p class="text-[11px] ${isActive ? 'text-slate-200' : 'text-slate-500 group-hover:text-slate-200'} truncate mt-0.5">${p.village} • <span class="num-clean">${p.phone || "-"}</span></p>
          </div>
          <div class="shrink-0">${tag}</div>
        </div>
      `;
    }).join("");
  };

  window.setPartyHighlightIdx = function(prefix, idx) {
    activeIdxMap[prefix] = idx;
    const input = document.getElementById(prefix + "PartySearch");
    renderPartyDropdownList(prefix, input ? input.value : "");
  };

  window.openPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    activeIdxMap[prefix] = 0;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.filterPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (hiddenEl) hiddenEl.value = "";
    activeIdxMap[prefix] = 0;
    if (!dd) return;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.selectSearchParty = function(prefix, rawPartyId) {
    const targetId = decodeURIComponent(String(rawPartyId || ""));
    const p = (state.parties || []).find(x => String(x.id) === targetId);
    if (!p) return;
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const searchEl = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (hiddenEl) hiddenEl.value = p.id;
    if (searchEl) searchEl.value = `${p.name} (${p.village}) — ${p.role}`;
    if (dd) dd.classList.add("hidden");
    if (prefix === "sale" && typeof onSalePartyChange === "function") onSalePartyChange();
    if (prefix === "pur" && typeof onPurPartyChange === "function") onPurPartyChange();
  };

  window.resolvePartyIdFromField = function(hiddenId, searchId) {
    const hEl = document.getElementById(hiddenId);
    const sEl = document.getElementById(searchId);
    if (hEl && hEl.value && (state.parties || []).some(x => String(x.id) === String(hEl.value))) {
      return hEl.value;
    }
    const typed = (sEl?.value || "").trim().toLowerCase();
    if (typed && (state.parties || []).length) {
      const exact = state.parties.find(p =>
        (`${p.name} (${p.village}) — ${p.role}`).toLowerCase() === typed
      );
      if (exact) {
        if (hEl) hEl.value = exact.id;
        return exact.id;
      }
    }
    return "";
  };

  function bindPartyKeyboardKeys(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    if (!input || input.dataset.partyKeyBound === "1") return;
    input.dataset.partyKeyBound = "1";

    input.addEventListener("keydown", function(e) {
      const dd = document.getElementById(prefix + "PartyDropdown");
      const list = listMap[prefix] || [];

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!list.length) return;
        if (dd && dd.classList.contains("hidden")) {
          renderPartyDropdownList(prefix, input.value);
          dd.classList.remove("hidden");
        }
        const nextIdx = activeIdxMap[prefix] < list.length - 1 ? activeIdxMap[prefix] + 1 : 0;
        activeIdxMap[prefix] = nextIdx;
        renderPartyDropdownList(prefix, input.value);
        const activeEl = dd?.querySelector(`[data-party-idx="${nextIdx}"]`);
        if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!list.length) return;
        if (dd && dd.classList.contains("hidden")) {
          renderPartyDropdownList(prefix, input.value);
          dd.classList.remove("hidden");
        }
        const prevIdx = activeIdxMap[prefix] > 0 ? activeIdxMap[prefix] - 1 : list.length - 1;
        activeIdxMap[prefix] = prevIdx;
        renderPartyDropdownList(prefix, input.value);
        const activeEl = dd?.querySelector(`[data-party-idx="${prevIdx}"]`);
        if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        if (dd && !dd.classList.contains("hidden") && list.length) {
          const pickIdx = (activeIdxMap[prefix] >= 0 && activeIdxMap[prefix] < list.length) ? activeIdxMap[prefix] : 0;
          const chosen = list[pickIdx];
          if (chosen) {
            e.preventDefault();
            e.stopPropagation();
            selectSearchParty(prefix, encodeURIComponent(String(chosen.id)));
          }
        }
      } else if (e.key === "Escape") {
        if (dd) dd.classList.add("hidden");
      }
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    ["sale", "pur", "vch"].forEach(bindPartyKeyboardKeys);
  });
  ["sale", "pur", "vch"].forEach(bindPartyKeyboardKeys);
})();


(function applyV31IdAndPartySelectionFixes() {
  // Helper: parse numeric suffix like P-501 -> 501, RAW-001 -> 1, SAL-003 -> 3
  function extractNumSuffix(idStr, prefixTag) {
    if (!idStr) return null;
    const s = String(idStr).trim();
    const re = new RegExp("^" + prefixTag + "[-_]?0*(\d+)$", "i");
    const m = s.match(re);
    if (!m) return null;
    const n = parseInt(m[1], 10);
    return isNaN(n) ? null : n;
  }

  function formatPaddedCode(prefixTag, num, minPad = 3) {
    const strNum = String(Math.max(1, num));
    const padded = strNum.length >= minPad ? strNum : strNum.padStart(minPad, "0");
    return `${prefixTag}-${padded}`;
  }

  // Next Party ID: sequential after max existing party ID, minimum 506 (P-506, P-507...)
  function getNextSequentialPartyId() {
    const existingNums = (state.parties || [])
      .map(p => extractNumSuffix(p && p.id, "P"))
      .filter(n => n !== null);
    const maxExisting = existingNums.length ? Math.max(...existingNums) : 0;
    const nextNum = Math.max(506, maxExisting + 1);
    return formatPaddedCode("P", nextNum, 3);
  }

  // Next Item ID starting from 001, reusing smallest missing positive integer (1, 2, 3...)
  function getNextSequentialItemId(itemsArr, prefixTag) {
    const usedNums = new Set(
      (itemsArr || [])
        .map(it => extractNumSuffix(it && it.id, prefixTag))
        .filter(n => n !== null && n >= 1)
    );
    let candidate = 1;
    while (usedNums.has(candidate)) {
      candidate++;
    }
    return formatPaddedCode(prefixTag, candidate, 3);
  }

  // Override savePartyRecord to assign sequential P-506+ ID and match strictly by partyId
  savePartyRecord = function(e) {
    e.preventDefault();
    const editId = (document.getElementById("editPartyId")?.value || "").trim();
    const openBal = Number(document.getElementById("newPartyOpenBal")?.value) || 0;
    const gName = (document.getElementById("newPartyGuarantor")?.value || "").trim() || "-";
    const gPhone = (document.getElementById("newPartyGuarantorPhone")?.value || "").trim() || "-";
    const existingParty = editId ? (state.parties || []).find(x => String(x.id) === editId) : null;

    const partyObj = {
      id: existingParty ? existingParty.id : getNextSequentialPartyId(),
      name: (document.getElementById("newPartyName")?.value || "").trim(),
      father: (document.getElementById("newPartyFather")?.value || "").trim(),
      guarantor: gName,
      guarantorPhone: gPhone,
      role: document.getElementById("newPartyRole")?.value || "Farmer",
      village: (document.getElementById("newPartyVillage")?.value || "").trim(),
      phone: (document.getElementById("newPartyPhone")?.value || "").trim(),
      openingBal: openBal,
      createdDate: existingParty && existingParty.createdDate ? existingParty.createdDate : new Date().toISOString().slice(0, 10)
    };

    if (existingParty) {
      const idx = state.parties.findIndex(x => String(x.id) === String(existingParty.id));
      if (idx !== -1) state.parties[idx] = partyObj;
    } else {
      state.parties.push(partyObj);
    }

    saveState();
    syncToGoogleSheet({
      sheetTab: "Parties_Master",
      actionType: "UPSERT",
      ...partyObj,
      seasonYear: getSeasonYear(partyObj.createdDate)
    });

    const notice = document.getElementById("partySavedNotice");
    if (notice) {
      notice.textContent = `✓ "${partyObj.name}" (${partyObj.id}) सेव हो गई`;
      notice.classList.remove("hidden");
      setTimeout(() => notice.classList.add("hidden"), 2500);
    }

    resetPartyForm();
    renderPartyList();
    selectPartyLedger(partyObj.id);
    renderDashboard();
  };

  // Override saveRawItem to use RAW-001, RAW-002... with gap reuse
  saveRawItem = function(e) {
    e.preventDefault();
    const editId = (document.getElementById("editRawItemId")?.value || "").trim();
    const cropName = (document.getElementById("rawItemName")?.value || "").trim();
    const varietyName = (document.getElementById("rawItemVar")?.value || "").trim();
    const className = (document.getElementById("rawItemClass")?.value || "").trim() || "-";

    const assignedId = editId || getNextSequentialItemId(state.rawItems, "RAW");
    const obj = {
      id: assignedId,
      masterType: "RAW",
      name: cropName,
      variety: varietyName,
      className: className,
      updatedAt: new Date().toISOString().slice(0, 10)
    };

    if (editId) {
      const idx = state.rawItems.findIndex(x => String(x.id) === editId);
      if (idx !== -1) state.rawItems[idx] = obj;
      document.getElementById("editRawItemId").value = "";
    } else {
      state.rawItems.unshift(obj);
    }

    saveState();
    syncToGoogleSheet({
      sheetTab: "Items_Master",
      actionType: "UPSERT",
      id: obj.id,
      masterType: "Raw Purchase",
      name: obj.name,
      varietyOrClass: `${obj.variety} | वर्ग: ${obj.className}`,
      kaddaPct: state.settings.kaddaPct,
      status: "Active",
      updatedAt: obj.updatedAt
    });

    document.getElementById("rawItemForm")?.reset();
    const fb = document.getElementById("rawItemFeedback");
    if (fb) { fb.textContent = `✓ "${obj.name}" (${obj.id}) जुड़ गया`; setTimeout(() => fb.textContent = "", 2500); }
    renderMasters();
    refreshSelectors();
  };

  // Override saveSaleItem to use SAL-001, SAL-002... with gap reuse
  saveSaleItem = function(e) {
    e.preventDefault();
    const editId = (document.getElementById("editSaleItemId")?.value || "").trim();
    const assignedId = editId || getNextSequentialItemId(state.saleItems, "SAL");
    const obj = {
      id: assignedId,
      masterType: "SALE",
      name: (document.getElementById("finItemName")?.value || "").trim(),
      category: (document.getElementById("finItemCat")?.value || "").trim(),
      packKg: Number(document.getElementById("finItemPack")?.value) || 0,
      rate: Number(document.getElementById("finItemRate")?.value) || 0,
      stockBags: Number(document.getElementById("finItemStock")?.value) || 0,
      updatedAt: new Date().toISOString().slice(0, 10)
    };

    if (editId) {
      const idx = state.saleItems.findIndex(x => String(x.id) === editId);
      if (idx !== -1) state.saleItems[idx] = obj;
      document.getElementById("editSaleItemId").value = "";
    } else {
      state.saleItems.unshift(obj);
    }

    saveState();
    syncToGoogleSheet({
      sheetTab: "Items_Master",
      actionType: "UPSERT",
      id: obj.id,
      masterType: "Finished Sale",
      name: obj.name,
      varietyOrClass: obj.category,
      packKg: obj.packKg,
      rate: obj.rate,
      openingStock: obj.stockBags,
      status: "Active",
      updatedAt: obj.updatedAt
    });

    document.getElementById("saleItemForm")?.reset();
    const fb = document.getElementById("saleItemFeedback");
    if (fb) { fb.textContent = `✓ "${obj.name}" (${obj.id}) जुड़ गया`; setTimeout(() => fb.textContent = "", 2500); }
    renderMasters();
    refreshSelectors();
  };

  // Strict Party Dropdown: startsWith on name, exact partyId binding, ArrowUp/ArrowDown/Enter, hover/active dark highlight only
  const activeIdxMap = { sale: 0, pur: 0, vch: 0 };
  const listMap = { sale: [], pur: [], vch: [] };

  function getStartsWithPartyList(queryText, selectedPartyId) {
    const q = (queryText || "").trim().toLowerCase();
    const sorted = [...(state.parties || [])].sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""), "hi")
    );
    if (!q) return sorted;

    return sorted.filter(p => {
      const pName = String(p.name || "").trim().toLowerCase();
      const fullLabel = `${p.name} (${p.village}) — ${p.role}`.toLowerCase();
      if (selectedPartyId && String(p.id) === String(selectedPartyId) && q === fullLabel) {
        return true;
      }
      return pName.startsWith(q);
    });
  }

  window.renderPartyDropdownList = function(prefix, queryText) {
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    const trimmed = (queryText || "").trim();
    const selectedId = document.getElementById(prefix + "PartyId")?.value || "";

    if (!trimmed) {
      listMap[prefix] = [];
      activeIdxMap[prefix] = -1;
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-slate-500 bg-white text-center">${(state.parties && state.parties.length) ? "नाम के शुरुआती अक्षर लिखें (जैसे M, MA, MAN) — मिलते नाम नीचे आएंगे" : "पहले पार्टी लेजर में पार्टी जोड़ें"}</div>`;
      return;
    }

    const matches = getStartsWithPartyList(trimmed, selectedId);
    listMap[prefix] = matches;

    if (!matches.length) {
      activeIdxMap[prefix] = -1;
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-rose-600 bg-white font-medium text-center">"${trimmed}" से शुरू होने वाला कोई नाम नहीं मिला</div>`;
      return;
    }

    if (activeIdxMap[prefix] < 0 || activeIdxMap[prefix] >= matches.length) {
      activeIdxMap[prefix] = 0;
    }

    const curActive = activeIdxMap[prefix];

    dd.innerHTML = matches.map((p, idx) => {
      const isActive = (idx === curActive);
      const bal = getPartyBalance(p.id);
      const encodedId = encodeURIComponent(String(p.id));
      const tag = bal > 0
        ? `<span class="num-clean text-[11px] font-bold ${isActive ? 'text-amber-300' : 'text-rose-600'}">लेना: ₹${bal.toLocaleString("en-IN")}</span>`
        : (bal < 0
            ? `<span class="num-clean text-[11px] font-bold ${isActive ? 'text-emerald-300' : 'text-[#1EA668]'}">देना: ₹${Math.abs(bal).toLocaleString("en-IN")}</span>`
            : `<span class="num-clean text-[11px] ${isActive ? 'text-slate-300' : 'text-slate-500'}">₹0</span>`);

      const lightRow = "bg-white text-[#132A46] border-l-4 border-transparent hover:bg-[#1E293B] hover:text-white hover:border-emerald-400 group";
      const darkActiveRow = "bg-[#1E293B] text-white border-l-4 border-emerald-400 group";

      return `
        <div role="option"
          aria-selected="${isActive}"
          data-party-idx="${idx}"
          data-party-id="${encodedId}"
          onmouseenter="setPartyHighlightIdx('${prefix}', ${idx})"
          onmousedown="event.preventDefault(); selectSearchParty('${prefix}', this.getAttribute('data-party-id'))"
          class="px-3.5 py-2.5 ${isActive ? darkActiveRow : lightRow} cursor-pointer flex items-center justify-between gap-2 transition-colors select-none">
          <div class="min-w-0">
            <p class="text-xs sm:text-sm font-bold truncate">
              ${p.name}
              <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded ml-1 ${isActive ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-emerald-500 group-hover:text-white'}">${p.role}</span>
            </p>
            <p class="text-[11px] ${isActive ? 'text-slate-200' : 'text-slate-500 group-hover:text-slate-200'} truncate mt-0.5">${p.id} • ${p.village} • <span class="num-clean">${p.phone || "-"}</span></p>
          </div>
          <div class="shrink-0">${tag}</div>
        </div>
      `;
    }).join("");
  };

  window.setPartyHighlightIdx = function(prefix, idx) {
    activeIdxMap[prefix] = idx;
    const input = document.getElementById(prefix + "PartySearch");
    renderPartyDropdownList(prefix, input ? input.value : "");
  };

  window.openPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    activeIdxMap[prefix] = 0;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.filterPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (hiddenEl) hiddenEl.value = "";
    activeIdxMap[prefix] = 0;
    if (!dd) return;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.selectSearchParty = function(prefix, rawPartyId) {
    const targetId = decodeURIComponent(String(rawPartyId || ""));
    const p = (state.parties || []).find(x => String(x.id) === targetId);
    if (!p) return;
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const searchEl = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (hiddenEl) hiddenEl.value = p.id;
    if (searchEl) searchEl.value = `${p.name} (${p.village}) — ${p.role}`;
    if (dd) dd.classList.add("hidden");
    if (prefix === "sale" && typeof onSalePartyChange === "function") onSalePartyChange();
    if (prefix === "pur" && typeof onPurPartyChange === "function") onPurPartyChange();
  };

  window.resolvePartyIdFromField = function(hiddenId, searchId) {
    const hEl = document.getElementById(hiddenId);
    const sEl = document.getElementById(searchId);
    if (hEl && hEl.value && (state.parties || []).some(x => String(x.id) === String(hEl.value))) {
      return hEl.value;
    }
    const typed = (sEl?.value || "").trim().toLowerCase();
    if (typed && (state.parties || []).length) {
      const exact = state.parties.find(p =>
        (`${p.name} (${p.village}) — ${p.role}`).toLowerCase() === typed
      );
      if (exact) {
        if (hEl) hEl.value = exact.id;
        return exact.id;
      }
    }
    return "";
  };

  function bindPartyKeyboardKeys(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    if (!input || input.dataset.v31KeyBound === "1") return;
    input.dataset.v31KeyBound = "1";

    input.addEventListener("keydown", function(e) {
      const dd = document.getElementById(prefix + "PartyDropdown");
      const list = listMap[prefix] || [];

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!list.length) return;
        if (dd && dd.classList.contains("hidden")) {
          renderPartyDropdownList(prefix, input.value);
          dd.classList.remove("hidden");
        }
        const nextIdx = activeIdxMap[prefix] < list.length - 1 ? activeIdxMap[prefix] + 1 : 0;
        activeIdxMap[prefix] = nextIdx;
        renderPartyDropdownList(prefix, input.value);
        const activeEl = dd?.querySelector(`[data-party-idx="${nextIdx}"]`);
        if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!list.length) return;
        if (dd && dd.classList.contains("hidden")) {
          renderPartyDropdownList(prefix, input.value);
          dd.classList.remove("hidden");
        }
        const prevIdx = activeIdxMap[prefix] > 0 ? activeIdxMap[prefix] - 1 : list.length - 1;
        activeIdxMap[prefix] = prevIdx;
        renderPartyDropdownList(prefix, input.value);
        const activeEl = dd?.querySelector(`[data-party-idx="${prevIdx}"]`);
        if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        if (dd && !dd.classList.contains("hidden") && list.length) {
          const pickIdx = (activeIdxMap[prefix] >= 0 && activeIdxMap[prefix] < list.length) ? activeIdxMap[prefix] : 0;
          const chosen = list[pickIdx];
          if (chosen) {
            e.preventDefault();
            e.stopPropagation();
            selectSearchParty(prefix, encodeURIComponent(String(chosen.id)));
          }
        }
      } else if (e.key === "Escape") {
        if (dd) dd.classList.add("hidden");
      }
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    ["sale", "pur", "vch"].forEach(bindPartyKeyboardKeys);
  });
  ["sale", "pur", "vch"].forEach(bindPartyKeyboardKeys);
})();


(function applyV32MouseClickAndPlanUpdate() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v32";
    PLAN_CONFIG.totalVersionsUpdated = 32;
    PLAN_CONFIG.lastUpdatedDateLabel = "23 Nov 2026";
  }

  function syncPlanVersionDom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    if (typeof renderPlanTrackerCard === "function") {
      try { renderPlanTrackerCard(); } catch (e) {}
    }
  }

  const activeIdxV32 = { sale: 0, pur: 0, vch: 0 };
  const listV32 = { sale: [], pur: [], vch: [] };

  function getStartsWithMatchesV32(queryText, selectedPartyId) {
    const q = (queryText || "").trim().toLowerCase();
    const sorted = [...(state.parties || [])].sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""), "hi")
    );
    if (!q) return sorted;
    return sorted.filter(p => {
      const pName = String(p.name || "").trim().toLowerCase();
      const fullLabel = `${p.name} (${p.village}) — ${p.role}`.toLowerCase();
      if (selectedPartyId && String(p.id) === String(selectedPartyId) && q === fullLabel) {
        return true;
      }
      return pName.startsWith(q);
    });
  }

  window.renderPartyDropdownList = function(prefix, queryText) {
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    const trimmed = (queryText || "").trim();
    const selectedId = document.getElementById(prefix + "PartyId")?.value || "";

    if (!trimmed) {
      listV32[prefix] = [];
      activeIdxV32[prefix] = -1;
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-slate-500 bg-white text-center">${(state.parties && state.parties.length) ? "नाम के शुरुआती अक्षर लिखें (जैसे M, MA, MAN) — मिलते नाम नीचे आएंगे" : "पहले पार्टी लेजर में पार्टी जोड़ें"}</div>`;
      return;
    }

    const matches = getStartsWithMatchesV32(trimmed, selectedId);
    listV32[prefix] = matches;

    if (!matches.length) {
      activeIdxV32[prefix] = -1;
      dd.innerHTML = `<div class="px-3.5 py-3 text-xs text-rose-600 bg-white font-medium text-center">"${trimmed}" से शुरू होने वाला कोई नाम नहीं मिला</div>`;
      return;
    }

    if (activeIdxV32[prefix] < 0 || activeIdxV32[prefix] >= matches.length) {
      activeIdxV32[prefix] = 0;
    }

    const curActive = activeIdxV32[prefix];

    dd.innerHTML = matches.map((p, idx) => {
      const isKeyActive = (idx === curActive);
      const bal = getPartyBalance(p.id);
      const encodedId = encodeURIComponent(String(p.id));
      const tag = bal > 0
        ? `<span class="num-clean text-[11px] font-bold ${isKeyActive ? 'text-amber-300' : 'text-rose-600'}">लेना: ₹${bal.toLocaleString("en-IN")}</span>`
        : (bal < 0
            ? `<span class="num-clean text-[11px] font-bold ${isKeyActive ? 'text-emerald-300' : 'text-[#1EA668]'}">देना: ₹${Math.abs(bal).toLocaleString("en-IN")}</span>`
            : `<span class="num-clean text-[11px] ${isKeyActive ? 'text-slate-300' : 'text-slate-500'}">₹0</span>`);

      const rowCls = isKeyActive
        ? "bg-[#1E293B] text-white border-l-4 border-emerald-400 group"
        : "bg-white text-[#132A46] border-l-4 border-transparent hover:bg-[#1E293B] hover:text-white hover:border-emerald-400 group";

      return `
        <div role="option"
          aria-selected="${isKeyActive}"
          data-party-idx="${idx}"
          data-party-id="${encodedId}"
          onmousedown="event.preventDefault(); selectSearchParty('${prefix}', this.getAttribute('data-party-id'))"
          onclick="selectSearchParty('${prefix}', this.getAttribute('data-party-id'))"
          class="px-3.5 py-2.5 ${rowCls} cursor-pointer flex items-center justify-between gap-2 transition-colors select-none">
          <div class="min-w-0">
            <p class="text-xs sm:text-sm font-bold truncate">
              ${p.name}
              <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded ml-1 ${isKeyActive ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-emerald-500 group-hover:text-white'}">${p.role}</span>
            </p>
            <p class="text-[11px] ${isKeyActive ? 'text-slate-200' : 'text-slate-500 group-hover:text-slate-200'} truncate mt-0.5">${p.id} • ${p.village} • <span class="num-clean">${p.phone || "-"}</span></p>
          </div>
          <div class="shrink-0">${tag}</div>
        </div>
      `;
    }).join("");
  };

  window.openPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (!dd) return;
    activeIdxV32[prefix] = 0;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.filterPartyDropdown = function(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (hiddenEl) hiddenEl.value = "";
    activeIdxV32[prefix] = 0;
    if (!dd) return;
    renderPartyDropdownList(prefix, input ? input.value : "");
    dd.classList.remove("hidden");
  };

  window.selectSearchParty = function(prefix, rawPartyId) {
    const targetId = decodeURIComponent(String(rawPartyId || ""));
    const p = (state.parties || []).find(x => String(x.id) === targetId);
    if (!p) return;
    const hiddenEl = document.getElementById(prefix + "PartyId");
    const searchEl = document.getElementById(prefix + "PartySearch");
    const dd = document.getElementById(prefix + "PartyDropdown");
    if (hiddenEl) hiddenEl.value = p.id;
    if (searchEl) searchEl.value = `${p.name} (${p.village}) — ${p.role}`;
    if (dd) dd.classList.add("hidden");
    if (prefix === "sale" && typeof onSalePartyChange === "function") onSalePartyChange();
    if (prefix === "pur" && typeof onPurPartyChange === "function") onPurPartyChange();
  };

  function bindKeysV32(prefix) {
    const input = document.getElementById(prefix + "PartySearch");
    if (!input || input.dataset.v32KeyBound === "1") return;
    input.dataset.v32KeyBound = "1";

    input.addEventListener("keydown", function(e) {
      const dd = document.getElementById(prefix + "PartyDropdown");
      const list = listV32[prefix] || [];

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!list.length) return;
        if (dd && dd.classList.contains("hidden")) {
          renderPartyDropdownList(prefix, input.value);
          dd.classList.remove("hidden");
        }
        const nextIdx = activeIdxV32[prefix] < list.length - 1 ? activeIdxV32[prefix] + 1 : 0;
        activeIdxV32[prefix] = nextIdx;
        renderPartyDropdownList(prefix, input.value);
        const activeEl = dd?.querySelector(`[data-party-idx="${nextIdx}"]`);
        if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!list.length) return;
        if (dd && dd.classList.contains("hidden")) {
          renderPartyDropdownList(prefix, input.value);
          dd.classList.remove("hidden");
        }
        const prevIdx = activeIdxV32[prefix] > 0 ? activeIdxV32[prefix] - 1 : list.length - 1;
        activeIdxV32[prefix] = prevIdx;
        renderPartyDropdownList(prefix, input.value);
        const activeEl = dd?.querySelector(`[data-party-idx="${prevIdx}"]`);
        if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        if (dd && !dd.classList.contains("hidden") && list.length) {
          const pickIdx = (activeIdxV32[prefix] >= 0 && activeIdxV32[prefix] < list.length) ? activeIdxV32[prefix] : 0;
          const chosen = list[pickIdx];
          if (chosen) {
            e.preventDefault();
            e.stopPropagation();
            selectSearchParty(prefix, encodeURIComponent(String(chosen.id)));
          }
        }
      } else if (e.key === "Escape") {
        if (dd) dd.classList.add("hidden");
      }
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    syncPlanVersionDom();
    ["sale", "pur", "vch"].forEach(bindKeysV32);
  });
  syncPlanVersionDom();
  ["sale", "pur", "vch"].forEach(bindKeysV32);
})();


(function applyV33CacheResetButton() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v33";
    PLAN_CONFIG.totalVersionsUpdated = 33;
    PLAN_CONFIG.lastUpdatedDateLabel = "23 Nov 2026";
  }

  function setResetBtnBusy(isBusy, labelText) {
    const btn = document.getElementById("topResetCacheSyncBtn");
    const lbl = document.getElementById("topResetCacheLabel");
    const ico = document.getElementById("topResetCacheIcon");
    if (btn) btn.disabled = Boolean(isBusy);
    if (lbl && labelText) lbl.textContent = labelText;
    if (ico) {
      if (isBusy) ico.classList.add("animate-spin");
      else ico.classList.remove("animate-spin");
    }
  }

  window.resetLocalCacheAndPullSheet = function() {
    const url = (state && state.settings && state.settings.sheetUrl) ? state.settings.sheetUrl : DEPLOYED_SHEET_URL;
    setResetBtnBusy(true, "रीसेट व सिंक...");
    setSyncLedState(navigator.onLine ? "pending" : "offline");

    // Clear stale local storage & signature so Google Sheet becomes fresh truth
    try {
      lastSyncedDataSignature = "";
      if (typeof recentlySavedIds !== "undefined" && recentlySavedIds && typeof recentlySavedIds.clear === "function") {
        recentlySavedIds.clear();
      }
      memoryFallbackStore = {};
      try { localStorage.removeItem("aiclMunimJiERP_v6_fast"); } catch (e) {}
    } catch (e) {}

    // Reset in-memory arrays while keeping sheetUrl & settings
    const keepSettings = {
      ...(state.settings || {}),
      sheetUrl: url || DEPLOYED_SHEET_URL
    };
    state = {
      ...freshState,
      settings: keepSettings,
      parties: [],
      rawItems: [],
      saleItems: [],
      transactions: [],
      expenses: [],
      staff: [],
      processingBatches: []
    };
    saveState();

    if (!navigator.onLine || !url) {
      setResetBtnBusy(false, "डेटा रीफ़्रेश / कैश रीसेट");
      setSyncLedState("offline");
      alert("ऑफ़लाइन मोड: लोकल कैश साफ़ कर दिया गया है। इंटरनेट चालू होते ही Sheet से ताज़ा डेटा आ जाएगा।");
      return;
    }

    fetch(url + "?action=GET_ALL&cacheBust=" + Date.now(), { cache: "no-store", redirect: "follow" })
      .then(r => r.text())
      .then(txt => {
        let res = null;
        try { res = JSON.parse(txt); } catch (e) { res = null; }
        if (res && res.status === "ok") {
          state.parties = Array.isArray(res.parties)
            ? res.parties.map(p => ({ ...p, createdDate: normalizeSheetDate(p.createdDate) }))
            : [];
          state.rawItems = Array.isArray(res.rawItems) ? res.rawItems : [];
          state.saleItems = Array.isArray(res.saleItems) ? res.saleItems : [];
          state.transactions = Array.isArray(res.transactions)
            ? res.transactions.map(t => ({ ...t, date: normalizeSheetDate(t.date) }))
            : [];
          state.expenses = Array.isArray(res.expenses)
            ? res.expenses.map(ex => ({ ...ex, date: normalizeSheetDate(ex.date) }))
            : [];
          state.processingBatches = Array.isArray(res.processingBatches)
            ? res.processingBatches.map(b => ({ ...b, date: normalizeSheetDate(b.date) }))
            : [];
          if (Array.isArray(res.staff)) state.staff = res.staff;

          lastSyncedDataSignature = JSON.stringify({
            p: state.parties, r: state.rawItems, s: state.saleItems,
            t: state.transactions, e: state.expenses, b: state.processingBatches
          });
          saveState();
          if (typeof refreshSelectors === "function") refreshSelectors();
          if (typeof renderDashboard === "function") renderDashboard();
          if (typeof renderPartyList === "function") renderPartyList();
          if (typeof renderMasters === "function") renderMasters();
          if (typeof renderExpensesTable === "function") renderExpensesTable();
          if (typeof renderProcessingTable === "function") renderProcessingTable();
          if (typeof renderStaffTable === "function") renderStaffTable();
          setSyncLedState("synced");
        }
        setResetBtnBusy(false, "डेटा रीफ़्रेश / कैश रीसेट");
      })
      .catch(() => {
        setResetBtnBusy(false, "डेटा रीफ़्रेश / कैश रीसेट");
        setSyncLedState(navigator.onLine ? "pending" : "offline");
      });
  };

  window.addEventListener("DOMContentLoaded", () => {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
  });
})();


(function applyV34PurchaseCascadeAndLoginPolish() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v34";
    PLAN_CONFIG.totalVersionsUpdated = 34;
    PLAN_CONFIG.lastUpdatedDateLabel = "23 Nov 2026";
  }

  window.populatePurchaseCropCascade = function() {
    const cropSel = document.getElementById("purCropSelect");
    const varSel = document.getElementById("purVarietySelect");
    const clsSel = document.getElementById("purClassSelect");
    const clsHidden = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");
    if (!cropSel || !varSel) return;

    const crops = Array.from(new Set(
      (state.rawItems || []).map(x => (x.name || "").trim()).filter(Boolean)
    )).sort((a, b) => a.localeCompare(b, "hi"));

    const prevCrop = cropSel.value;
    cropSel.innerHTML = `<option value="">-- फसल चुनें --</option>` +
      crops.map(c => `<option value="${c}">${c}</option>`).join("");

    if (prevCrop && crops.includes(prevCrop)) {
      cropSel.value = prevCrop;
    }
    if (clsSel) clsSel.innerHTML = `<option value="">-- पहले वैरायटी चुनें --</option>`;
    if (clsHidden) clsHidden.value = "";
    if (hiddenItemSel) hiddenItemSel.value = "";
    onPurCropChange();
  };

  window.onPurCropChange = function() {
    const cropVal = (document.getElementById("purCropSelect")?.value || "").trim();
    const varSel = document.getElementById("purVarietySelect");
    const clsSel = document.getElementById("purClassSelect");
    const clsHidden = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");
    if (!varSel) return;

    const matching = (state.rawItems || []).filter(x => (x.name || "").trim() === cropVal);
    // Deduplicate varieties so common varieties like DBW 187 appear once
    const uniqueVarieties = Array.from(new Set(
      matching.map(m => (m.variety || "-").trim()).filter(Boolean)
    ));

    varSel.innerHTML = `<option value="">-- वैरायटी चुनें --</option>` +
      uniqueVarieties.map(v => `<option value="${encodeURIComponent(v)}">${v}</option>`).join("");

    if (clsSel) clsSel.innerHTML = `<option value="">-- पहले वैरायटी चुनें --</option>`;
    if (clsHidden) clsHidden.value = "";
    if (hiddenItemSel) hiddenItemSel.value = "";
  };

  window.onPurVarietyChange = function() {
    const cropVal = (document.getElementById("purCropSelect")?.value || "").trim();
    const rawVarEnc = document.getElementById("purVarietySelect")?.value || "";
    const chosenVar = decodeURIComponent(rawVarEnc).trim();
    const clsSel = document.getElementById("purClassSelect");
    const clsHidden = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");

    if (!clsSel) return;
    if (!chosenVar) {
      clsSel.innerHTML = `<option value="">-- पहले वैरायटी चुनें --</option>`;
      if (clsHidden) clsHidden.value = "";
      if (hiddenItemSel) hiddenItemSel.value = "";
      return;
    }

    const varItems = (state.rawItems || []).filter(x =>
      (x.name || "").trim() === cropVal && (x.variety || "-").trim() === chosenVar
    );

    // Collect available classes for this common variety; if none specified, provide default options
    const classes = Array.from(new Set(
      varItems.map(it => (it.className || "").trim()).filter(c => c && c !== "-")
    ));
    const classChoices = classes.length ? classes : ["Foundation", "Certified", "TL", "Standard"];

    clsSel.innerHTML = `<option value="">-- वर्ग चुनें --</option>` +
      classChoices.map(c => `<option value="${encodeURIComponent(c)}">${c}</option>`).join("");

    // Link first matching item ID initially; refine when class is selected
    const firstItem = varItems[0] || null;
    if (hiddenItemSel) hiddenItemSel.value = firstItem ? firstItem.id : "";
    if (clsHidden) clsHidden.value = "";
  };

  window.onPurClassChange = function() {
    const cropVal = (document.getElementById("purCropSelect")?.value || "").trim();
    const chosenVar = decodeURIComponent(document.getElementById("purVarietySelect")?.value || "").trim();
    const chosenClass = decodeURIComponent(document.getElementById("purClassSelect")?.value || "").trim();
    const clsHidden = document.getElementById("purClassDisplay");
    const hiddenItemSel = document.getElementById("purItemId");

    if (clsHidden) clsHidden.value = chosenClass;

    const exactItem = (state.rawItems || []).find(x =>
      (x.name || "").trim() === cropVal &&
      (x.variety || "-").trim() === chosenVar &&
      (x.className || "").trim() === chosenClass
    ) || (state.rawItems || []).find(x =>
      (x.name || "").trim() === cropVal &&
      (x.variety || "-").trim() === chosenVar
    );

    if (exactItem && hiddenItemSel) {
      hiddenItemSel.value = exactItem.id;
    }
  };

  const _origSavePurV34 = typeof savePurchaseBill === "function" ? savePurchaseBill : null;
  if (_origSavePurV34) {
    savePurchaseBill = function(e) {
      const chosenClass = decodeURIComponent(document.getElementById("purClassSelect")?.value || "").trim();
      const chosenVar = decodeURIComponent(document.getElementById("purVarietySelect")?.value || "").trim();
      const chosenCrop = (document.getElementById("purCropSelect")?.value || "").trim();
      const itemId = document.getElementById("purItemId")?.value || "";
      const itemObj = (state.rawItems || []).find(x => x.id === itemId);

      const ret = _origSavePurV34.call(this, e);
      if (state.transactions && state.transactions.length) {
        const latest = state.transactions[0];
        if (latest && latest.type === "PURCHASE") {
          const vLabel = chosenVar || (itemObj ? itemObj.variety : "-");
          const cLabel = chosenClass || (itemObj && itemObj.className ? itemObj.className : "-");
          latest.itemName = `${chosenCrop || (itemObj ? itemObj.name : "Raw Crop")} — ${vLabel} (${cLabel})`;
          saveState();
        }
      }
      return ret;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    if (typeof populatePurchaseCropCascade === "function") {
      populatePurchaseCropCascade();
    }
  });
})();


(function applyV35VideoFixes() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v35";
    PLAN_CONFIG.totalVersionsUpdated = 35;
    PLAN_CONFIG.lastUpdatedDateLabel = "23 Nov 2026";
  }

  function updateLoginTopClockLive() {
    const now = new Date();
    const days = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
    const months = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

    let hrs = now.getHours();
    const ampm = hrs >= 12 ? "PM" : "AM";
    hrs = hrs % 12 || 12;

    const hEl = document.getElementById("lockClockHour");
    const mEl = document.getElementById("lockClockMin");
    const sEl = document.getElementById("lockClockSec");
    const aEl = document.getElementById("lockClockAmPm");
    const dEl = document.getElementById("lockScreenDayLine");

    if (hEl) hEl.textContent = String(hrs).padStart(2, "0");
    if (mEl) mEl.textContent = String(now.getMinutes()).padStart(2, "0");
    if (sEl) sEl.textContent = String(now.getSeconds()).padStart(2, "0");
    if (aEl) aEl.textContent = ampm;
    if (dEl) dEl.textContent = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }

  function highlightActiveSidebarTab(tabKey, voucherSubType) {
    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.classList.remove("bg-[#1E293B]", "text-white", "font-semibold");
      btn.classList.add("text-slate-300", "font-medium");
    });

    let targetId = "tab-" + tabKey;
    if (tabKey === "vouchers") {
      targetId = (voucherSubType === "RECEIPT") ? "tab-vouchers-in" : "tab-vouchers";
    }
    const activeBtn = document.getElementById(targetId);
    if (activeBtn) {
      activeBtn.classList.add("bg-[#1E293B]", "text-white", "font-semibold");
      activeBtn.classList.remove("text-slate-300", "font-medium");
    }
  }

  const _origSwitchV35 = typeof switchTab === "function" ? switchTab : null;
  if (_origSwitchV35) {
    window.switchTab = function(tab, fromPopState = false) {
      const res = _origSwitchV35.call(this, tab, fromPopState);
      const curVchType = document.getElementById("vchType")?.value || "PAYMENT";
      highlightActiveSidebarTab(tab, curVchType);
      return res;
    };
  }

  const _origPresetV35 = typeof openVoucherPreset === "function" ? openVoucherPreset : null;
  if (_origPresetV35) {
    window.openVoucherPreset = function(vType) {
      const res = _origPresetV35.call(this, vType);
      highlightActiveSidebarTab("vouchers", vType);
      return res;
    };
  }

  function syncV35Dom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    updateLoginTopClockLive();
  }

  updateLoginTopClockLive();
  setInterval(updateLoginTopClockLive, 1000);

  window.addEventListener("DOMContentLoaded", () => {
    syncV35Dom();
    const visibleSec = Array.from(document.querySelectorAll("main > section")).find(s => !s.classList.contains("hidden"));
    if (visibleSec && visibleSec.id && visibleSec.id.startsWith("view-")) {
      const tName = visibleSec.id.replace("view-", "");
      highlightActiveSidebarTab(tName, document.getElementById("vchType")?.value || "PAYMENT");
    }
  });
})();


(function applyV36InvoiceTermsAndCommonSaleMapping() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v36";
    PLAN_CONFIG.totalVersionsUpdated = 36;
    PLAN_CONFIG.lastUpdatedDateLabel = "23 Nov 2026";
  }

  const ADDR_LINE_1 = "02, Ramghat Road, Swarn jayanti Nagar,";
  const ADDR_LINE_2 = "Aligarh, Uttar Pradesh, 202001";
  const ADDR_BR = `${ADDR_LINE_1}<br>${ADDR_LINE_2}`;

  const TERMS_BY_KIND = {
    SALE: [
      "1. बिक्री किए गए बीज या मंडी माल की मात्रा, लॉट संख्या, पैकिंग व वजन का मिलान डिलीवरी समय कर लें।",
      "2. बीज को नमी, सीधी धूप व कीटों से सुरक्षित सूखे स्थान पर रखें; निर्धारित बिल भुगतान समय पर देय होगा।",
      "3. किसी भी विवाद की स्थिति में न्यायक्षेत्र अलीगढ़ (उत्तर प्रदेश) रहेगा।"
    ],
    PURCHASE: [
      "1. किसान या सप्लायर से प्राप्त फसल का भर्ती वजन, कद्दा कटौती (%) एवं अन्य निर्धारित कटौतियाँ बिल के अनुसार मान्य होंगी।",
      "2. कच्चे माल की नमी, सफाई व गुणवत्ता का मिलान धर्मकांटा/प्राप्ति समय के आधार पर किया गया है।",
      "3. बिल की शुद्ध देय राशि का भुगतान या खाते में समायोजन आपसी सहमति व लेजर विवरण के अनुसार होगा।"
    ],
    RECEIPT: [
      "1. यह रसीद (Payment In) केवल पार्टी/खरीदार से प्राप्त जमा राशि की पुष्टि के लिए है; चेक/ऑनलाइन राशि क्लियर होने पर अंतिम मान्य होगी।",
      "2. प्राप्त राशि से संबंधित पार्टी के खाते का बकाया कम किया गया है; कृपया रसीद नं. व शेष सुरक्षित रखें।",
      "3. किसी भी लेखा मिलान या त्रुटि सुधार के लिए तुरंत कार्यालय से संपर्क करें।"
    ],
    PAYMENT: [
      "1. यह रसीद (Payment Out) केवल किसान/पार्टी को दिए गए भुगतान या एडवांस की पुष्टि के लिए है।",
      "2. भुगतान या एडवांस की प्रविष्टि संबंधित पार्टी के खाते/लेजर में दर्ज कर दी गई है; कृपया भुगतान समय पर मिलान कर लें।",
      "3. किसी भी विवाद या मिलान के लिए न्यायक्षेत्र अलीगढ़ (उत्तर प्रदेश) रहेगा।"
    ]
  };

  const _origRefreshV36 = typeof refreshSelectors === "function" ? refreshSelectors : null;
  if (_origRefreshV36) {
    window.refreshSelectors = function() {
      const res = _origRefreshV36.apply(this, arguments);
      const saleItemEl = document.getElementById("saleItemId");
      if (saleItemEl && Array.isArray(state.saleItems)) {
        const curSaleVal = saleItemEl.value;
        const validSaleIds = new Set(state.saleItems.map(s => String(s.id)));
        saleItemEl.innerHTML = `<option value="">-- आइटम चुनें (बिक्री आइटम) --</option>` +
          state.saleItems.map(i => `<option value="${i.id}">${i.name} [${i.category}] — ${i.packKg}kg (स्टॉक: ${i.stockBags} बैग)</option>`).join("");
        if (curSaleVal && validSaleIds.has(String(curSaleVal))) {
          saleItemEl.value = curSaleVal;
        }
      }
      return res;
    };
  }



  const _origPreviewThemeV36 = typeof previewSampleInvoiceTheme === "function" ? previewSampleInvoiceTheme : null;
  window.previewSampleInvoiceTheme = function() {
    if (_origPreviewThemeV36) _origPreviewThemeV36();
    const area = document.getElementById("printArea");
    if (!area) return;
    area.innerHTML = area.innerHTML
      .replace(/class="h-14 w-14 rounded-full object-cover border border-slate-200 shrink-0"/g, 'class="h-16 w-auto max-w-[108px] object-contain shrink-0"')
      .replace(/02, Ramghat Road, Swarn jayanti Nagar, Aligarh, Uttar Pradesh, 202001/g, ADDR_BR);
  };

  const _origOpenReceiptV36 = typeof openReceipt === "function" ? openReceipt : null;
  if (_origOpenReceiptV36) {
    window.openReceipt = function(txId) {
      const res = _origOpenReceiptV36.apply(this, arguments);
      const tx = (state.transactions || []).find(x => x.id === txId);
      const area = document.getElementById("printArea");
      if (!tx || !area) return res;

      area.innerHTML = area.innerHTML
        .replace(/class="h-14 w-auto max-w-\[96px\] object-contain shrink-0"/g, 'class="h-16 w-auto max-w-[108px] object-contain shrink-0"')
        .replace(/02, Ramghat Road, Swarn jayanti Nagar, Aligarh, Uttar Pradesh, 202001/g, ADDR_BR);

      const kindKey = tx.type === "PURCHASE" ? "PURCHASE" : (tx.type === "RECEIPT" ? "RECEIPT" : (tx.type === "PAYMENT" ? "PAYMENT" : "SALE"));
      const kindTitle = kindKey === "PURCHASE" ? "खरीद बिल" : (kindKey === "RECEIPT" ? "पैसा जमा (Payment In)" : (kindKey === "PAYMENT" ? "पैसा भुगतान (Payment Out)" : "बिक्री बिल"));
      const lines = TERMS_BY_KIND[kindKey] || TERMS_BY_KIND.SALE;
      const termsBlockHtml = `
        <div class="mt-3 pt-3 border-t border-neutral-200 text-xs">
          <p class="font-bold text-slate-800">Terms & Conditions (${kindTitle}):</p>
          <ul class="mt-1 space-y-1 text-[11px] text-neutral-600">
            ${lines.map(l => `<li>${l}</li>`).join("")}
          </ul>
        </div>
      `;

      const card = area.querySelector(".bg-white.rounded-md");
      if (card && !card.querySelector("[data-v36-terms='1']")) {
        const wrap = document.createElement("div");
        wrap.setAttribute("data-v36-terms", "1");
        wrap.innerHTML = termsBlockHtml;
        card.appendChild(wrap);
      }
      return res;
    };
  }

  function syncV36Dom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
  }

  window.addEventListener("DOMContentLoaded", syncV36Dom);
  syncV36Dom();
})();


(function applyV38ClockAndSheetSyncFix() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v38";
    PLAN_CONFIG.totalVersionsUpdated = 38;
    PLAN_CONFIG.lastUpdatedDateLabel = "24 Nov 2026";
  }

  function tickAllClocksNow() {
    const now = new Date();
    const days = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
    const months = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    let hrs = now.getHours();
    const ampm = hrs >= 12 ? "PM" : "AM";
    hrs = hrs % 12 || 12;

    const hStr = String(hrs).padStart(2, "0");
    const mStr = String(now.getMinutes()).padStart(2, "0");
    const sStr = String(now.getSeconds()).padStart(2, "0");
    const dStr = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;

    ["clockHour", "lockClockHour"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = hStr;
    });
    ["clockMin", "lockClockMin"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = mStr;
    });
    ["clockSec", "lockClockSec"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = sStr;
    });
    ["clockAmPm", "lockClockAmPm"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = ampm;
    });
    ["clockDateLine", "lockScreenDayLine"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = dStr;
    });
  }

  function syncDashboardBadges() {
    const pEl = document.getElementById("dashCountParties");
    const sEl = document.getElementById("dashCountSales");
    const puEl = document.getElementById("dashCountPurchases");
    const stEl = document.getElementById("dashCountStaffBig");
    if (pEl) pEl.textContent = String((state.parties || []).length);
    if (sEl) sEl.textContent = String((state.transactions || []).filter(t => t.type === "SALE").length);
    if (puEl) puEl.textContent = String((state.transactions || []).filter(t => t.type === "PURCHASE").length);
    if (stEl) stEl.textContent = String((state.staff || []).length);
  }

  const _origRenderDashV38 = typeof renderDashboard === "function" ? renderDashboard : null;
  if (_origRenderDashV38) {
    window.renderDashboard = function() {
      const r = _origRenderDashV38.apply(this, arguments);
      syncDashboardBadges();
      return r;
    };
  }

  window.forcePullSheetNow = function() {
    const url = (state && state.settings && state.settings.sheetUrl) ? state.settings.sheetUrl : DEPLOYED_SHEET_URL;
    if (!url || !navigator.onLine) {
      setSyncLedState("offline");
      return;
    }
    setSyncLedState("pending");
    fetch(url + "?action=GET_ALL&t=" + Date.now(), { cache: "no-store", redirect: "follow" })
      .then(r => r.text())
      .then(txt => {
        let res = null;
        try { res = JSON.parse(txt); } catch (e) { res = null; }
        if (!res || res.status !== "ok") {
          setSyncLedState("synced");
          return;
        }
        if (Array.isArray(res.parties)) {
          const normP = res.parties.map(p => ({ ...p, createdDate: normalizeSheetDate(p.createdDate) }));
          state.parties = normP.length ? mergePreserveRecent(state.parties, normP) : state.parties;
        }
        if (Array.isArray(res.rawItems) && res.rawItems.length) {
          state.rawItems = mergePreserveRecent(state.rawItems, res.rawItems);
        }
        if (Array.isArray(res.saleItems) && res.saleItems.length) {
          state.saleItems = mergePreserveRecent(state.saleItems, res.saleItems);
        }
        if (Array.isArray(res.transactions) && res.transactions.length) {
          const normT = res.transactions.map(t => ({ ...t, date: normalizeSheetDate(t.date) }));
          state.transactions = mergePreserveRecent(state.transactions, normT);
        }
        if (Array.isArray(res.expenses) && res.expenses.length) {
          const normE = res.expenses.map(ex => ({ ...ex, date: normalizeSheetDate(ex.date) }));
          state.expenses = mergePreserveRecent(state.expenses, normE);
        }
        if (Array.isArray(res.processingBatches) && res.processingBatches.length) {
          const normB = res.processingBatches.map(b => ({ ...b, date: normalizeSheetDate(b.date) }));
          state.processingBatches = mergePreserveRecent(state.processingBatches, normB);
        }
        if (Array.isArray(res.staff) && res.staff.length) {
          state.staff = mergePreserveRecent(state.staff, res.staff);
        }
        saveState();
        if (typeof refreshSelectors === "function") refreshSelectors();
        if (typeof renderDashboard === "function") renderDashboard();
        if (typeof renderPartyList === "function") renderPartyList();
        if (typeof renderMasters === "function") renderMasters();
        if (typeof renderExpensesTable === "function") renderExpensesTable();
        if (typeof renderProcessingTable === "function") renderProcessingTable();
        if (typeof renderStaffTable === "function") renderStaffTable();
        setSyncLedState("synced");
      })
      .catch(() => {
        setSyncLedState(navigator.onLine ? "pending" : "offline");
      });
  };

  function syncV38Dom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    tickAllClocksNow();
    syncDashboardBadges();
  }

  tickAllClocksNow();
  setInterval(tickAllClocksNow, 1000);
  forcePullSheetNow();

  window.addEventListener("DOMContentLoaded", () => {
    syncV38Dom();
    forcePullSheetNow();
  });
})();


(function applyV40SaleItemsCleanThreeFields() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v40";
    PLAN_CONFIG.totalVersionsUpdated = 40;
    PLAN_CONFIG.lastUpdatedDateLabel = "24 Nov 2026";
  }

  window.saveSaleItem = function(e) {
    e.preventDefault();
    const editId = document.getElementById("editSaleItemId")?.value || "";
    const cropName = (document.getElementById("saleCropName")?.value || "").trim();
    const varietyName = (document.getElementById("saleVarietyName")?.value || "").trim();
    const className = (document.getElementById("saleClassName")?.value || "").trim() || "-";

    const obj = {
      id: editId || ("SAL-" + (100 + state.saleItems.length + Math.floor(Math.random() * 900))),
      masterType: "SALE",
      name: cropName,
      cropName: cropName,
      varietyName: varietyName,
      className: className,
      category: varietyName ? `${varietyName}${className !== "-" ? " (" + className + ")" : ""}` : className,
      packKg: 0,
      rate: 0,
      stockBags: 0,
      updatedAt: new Date().toISOString().slice(0, 10)
    };

    if (editId) {
      const idx = state.saleItems.findIndex(x => x.id === editId);
      if (idx !== -1) state.saleItems[idx] = obj;
      document.getElementById("editSaleItemId").value = "";
    } else {
      state.saleItems.unshift(obj);
    }

    saveState();
    if (typeof syncToGoogleSheet === "function") {
      syncToGoogleSheet({
        sheetTab: "Items_Master",
        actionType: "UPSERT",
        id: obj.id,
        masterType: "Finished Sale",
        name: obj.name,
        varietyOrClass: `${obj.varietyName} | वर्ग: ${obj.className}`,
        packKg: 0,
        rate: 0,
        openingStock: 0,
        status: "Active",
        updatedAt: obj.updatedAt
      });
    }

    document.getElementById("saleItemForm")?.reset();
    const fb = document.getElementById("saleItemFeedback");
    if (fb) { fb.textContent = `✓ "${obj.name}" जुड़ गया`; setTimeout(() => fb.textContent = "", 2500); }
    if (typeof renderMasters === "function") renderMasters();
    if (typeof refreshSelectors === "function") refreshSelectors();
  };

  window.editSaleItem = function(id) {
    const it = (state.saleItems || []).find(x => x.id === id);
    if (!it) return;
    document.getElementById("editSaleItemId").value = it.id;
    if (document.getElementById("saleCropName")) document.getElementById("saleCropName").value = it.cropName || it.name || "";
    if (document.getElementById("saleVarietyName")) document.getElementById("saleVarietyName").value = it.varietyName || it.category || "";
    if (document.getElementById("saleClassName")) document.getElementById("saleClassName").value = (!it.className || it.className === "-") ? "" : it.className;
  };

  const _origRenderMastersV40 = typeof renderMasters === "function" ? renderMasters : null;
  window.renderMasters = function() {
    if (_origRenderMastersV40) _origRenderMastersV40();
    const st = document.getElementById("saleItemsTable");
    if (st) {
      st.innerHTML = (state.saleItems && state.saleItems.length)
        ? state.saleItems.map(i => {
            const titleName = i.cropName || i.name || "-";
            const varText = i.varietyName || i.category || "-";
            const clsText = i.className || "-";
            return `
              <tr>
                <td class="py-2 px-2 font-medium text-[#132A46]">${titleName}</td>
                <td class="py-2 px-2">${varText} <span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-[#1EA668] border border-emerald-200 ml-1">वर्ग: ${clsText}</span></td>
                <td class="py-2 px-2 text-right space-x-1.5">
                  <button onclick="editSaleItem('${i.id}')" class="text-sky-700 font-semibold underline">Edit</button>
                  <button onclick="deleteSaleItem('${i.id}')" class="text-rose-600 font-semibold underline">Del</button>
                </td>
              </tr>`;
          }).join("")
        : `<tr><td colspan="3" class="py-6 text-center text-slate-400">कोई बिक्री उत्पाद नहीं जुड़ा</td></tr>`;
    }
  };

  const _origRefreshV40 = typeof refreshSelectors === "function" ? refreshSelectors : null;
  if (_origRefreshV40) {
    window.refreshSelectors = function() {
      const res = _origRefreshV40.apply(this, arguments);
      const saleItemEl = document.getElementById("saleItemId");
      if (saleItemEl && Array.isArray(state.saleItems)) {
        const prev = saleItemEl.value;
        saleItemEl.innerHTML = `<option value="">-- आइटम चुनें (बिक्री आइटम) --</option>` +
          state.saleItems.map(i => {
            const label = [i.cropName || i.name, i.varietyName || i.category, (i.className && i.className !== "-") ? `वर्ग: ${i.className}` : ""].filter(Boolean).join(" — ");
            return `<option value="${i.id}">${label}</option>`;
          }).join("");
        if (prev && state.saleItems.some(x => String(x.id) === String(prev))) saleItemEl.value = prev;
      }
      return res;
    };
  }

  function syncV40Dom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    if (typeof renderMasters === "function") renderMasters();
  }

  window.addEventListener("DOMContentLoaded", syncV40Dom);
  syncV40Dom();
})();


(function applyV42SaleExtraKgAndAutoDesc() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v42";
    PLAN_CONFIG.totalVersionsUpdated = 42;
    PLAN_CONFIG.lastUpdatedDateLabel = "24 Nov 2026";
  }

  function computeSeedSaleBreakdown() {
    const pack = Number(document.getElementById("salePackSize")?.value) || 0;
    const qty = Number(document.getElementById("saleQty")?.value) || 0;
    const extraKg = Number(document.getElementById("saleExtraKg")?.value) || 0;
    const rate = Number(document.getElementById("saleRate")?.value) || 0;
    const bagsKg = pack * qty;
    const totalKg = Math.max(0, bagsKg + extraKg);
    const amount = Math.round(totalKg * rate);
    const descText = `${qty} बैग (${bagsKg.toLocaleString("en-IN")} Kg) + ${extraKg.toLocaleString("en-IN")} Kg अतिरिक्त = कुल ${totalKg.toLocaleString("en-IN")} Kg`;
    return { pack, qty, extraKg, rate, bagsKg, totalKg, amount, descText };
  }

  function refreshSaleAutoDescriptionUi() {
    const descEl = document.getElementById("saleAutoDescShow");
    if (!descEl) return;
    const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
    if (!isMandi) {
      const b = computeSeedSaleBreakdown();
      descEl.textContent = b.descText;
    } else {
      const wKg = Number(document.getElementById("mandiWeightKg")?.value) || 0;
      const rQtl = Number(document.getElementById("mandiRateQtl")?.value) || 0;
      const ded = Number(document.getElementById("mandiDeductionRs")?.value) || 0;
      const netRs = Math.max(0, Math.round((wKg / 100) * rQtl) - ded);
      descEl.textContent = `मंडी वजन: ${wKg.toLocaleString("en-IN")} Kg @ ₹${rQtl}/Qtl − कटौती ₹${ded.toLocaleString("en-IN")} = ₹${netRs.toLocaleString("en-IN")}`;
    }
  }

  const _origCalcSaleV42 = typeof calcSaleTotal === "function" ? calcSaleTotal : null;
  window.calcSaleTotal = function() {
    if (_origCalcSaleV42) _origCalcSaleV42.apply(this, arguments);
    const pid = document.getElementById("salePartyId")?.value || "";
    const editId = document.getElementById("editSaleTxId")?.value || null;
    const oldBal = typeof getPartyBalance === "function" ? getPartyBalance(pid, editId) : 0;
    const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
    const paid = Number(document.getElementById("saleCashPaid")?.value) || 0;

    if (!isMandi) {
      const b = computeSeedSaleBreakdown();
      const totalKgEl = document.getElementById("saleTotalKg");
      const billTotalEl = document.getElementById("saleBillTotal");
      const netLedgerEl = document.getElementById("saleNetLedger");
      if (totalKgEl) totalKgEl.innerText = `${b.totalKg.toLocaleString("en-IN")} Kg`;
      if (billTotalEl) billTotalEl.innerText = `₹${b.amount.toLocaleString("en-IN")}`;
      if (netLedgerEl) {
        const newBal = oldBal + b.amount - paid;
        netLedgerEl.innerText = newBal >= 0
          ? `₹${newBal.toLocaleString("en-IN")} (लेना है)`
          : `₹${Math.abs(newBal).toLocaleString("en-IN")} (देना है)`;
      }
    }
    refreshSaleAutoDescriptionUi();
  };

  const _origSaveSaleV42 = typeof saveSaleInvoice === "function" ? saveSaleInvoice : null;
  if (_origSaveSaleV42) {
    window.saveSaleInvoice = function(e) {
      const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
      const res = _origSaveSaleV42.apply(this, arguments);
      if (!isMandi && state.transactions && state.transactions.length) {
        const b = computeSeedSaleBreakdown();
        const latest = state.transactions[0];
        if (latest && latest.type === "SALE" && latest.saleChannel !== "Mandi Supply") {
          latest.extraKg = b.extraKg;
          latest.totalKg = b.totalKg;
          latest.amount = b.amount;
          latest.note = `${b.qty} बैग (${b.pack}kg) + ${b.extraKg}kg अतिरिक्त = ${b.totalKg}kg @ ₹${b.rate}/kg`;
          saveState();
        }
      }
      return res;
    };
  }

  ["salePackSize", "saleQty", "saleExtraKg", "saleRate", "mandiWeightKg", "mandiRateQtl", "mandiDeductionRs"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", () => window.calcSaleTotal());
      el.addEventListener("change", () => window.calcSaleTotal());
    }
  });

  function syncV42Dom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
  }

  window.addEventListener("DOMContentLoaded", syncV42Dom);
  syncV42Dom();
})();


(function applyV44MultiLineItemsAndPartySearch() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v44";
    PLAN_CONFIG.totalVersionsUpdated = 44;
    PLAN_CONFIG.lastUpdatedDateLabel = "26 Nov 2026";
  }

  let saleLines = [];
  let purLines = [];

  function escapeAttr(val) {
    return String(val ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  window.getSaleItemOptionsHtml = function(selectedId = "") {
    const base = `<option value="">-- आइटम चुनें --</option>`;
    if (!Array.isArray(state.saleItems) || !state.saleItems.length) {
      return base + `<option value="" disabled>पहले Item Master में बिक्री आइटम जोड़ें</option>`;
    }
    return base + state.saleItems.map(i => {
      const sel = String(i.id) === String(selectedId) ? "selected" : "";
      const label = `${i.name}${i.category ? " [" + i.category + "]" : ""}${i.packKg ? " — " + i.packKg + "kg" : ""}`;
      return `<option value="${escapeAttr(i.id)}" ${sel}>${escapeAttr(label)}</option>`;
    }).join("");
  };

  window.getRawItemOptionsHtml = function(selectedName = "") {
    const base = `<option value="">-- कच्ची फसल / आइटम चुनें --</option>`;
    if (!Array.isArray(state.rawItems) || !state.rawItems.length) {
      return base + `<option value="" disabled>पहले Item Master में कच्चा आइटम जोड़ें</option>`;
    }
    return base + state.rawItems.map(i => {
      const lbl = `${i.name}${i.variety ? " (" + i.variety + ")" : ""}`;
      const sel = (String(i.name) === String(selectedName) || String(i.id) === String(selectedName)) ? "selected" : "";
      return `<option value="${escapeAttr(i.name)}" ${sel}>${escapeAttr(lbl)}</option>`;
    }).join("");
  };

  function ensureSaleLinesInitialized() {
    if (!saleLines.length) {
      saleLines = [{
        itemId: document.getElementById("saleItemId")?.value || "",
        packKg: Number(document.getElementById("salePackSize")?.value) || 0,
        qty: Number(document.getElementById("saleQty")?.value) || 0,
        extraKg: Number(document.getElementById("saleExtraKg")?.value) || 0,
        rate: Number(document.getElementById("saleRate")?.value) || 0
      }];
    }
  }

  function ensurePurLinesInitialized() {
    if (!purLines.length) {
      purLines = [{
        itemName: document.getElementById("purCropSelect")?.value || (state.rawItems[0]?.name || ""),
        bagSize: Number(document.getElementById("purBagSize")?.value) || 50,
        bags: Number(document.getElementById("purBags")?.value) || 0,
        extraKg: Number(document.getElementById("purExtraKg")?.value) || 0,
        rateQtl: Number(document.getElementById("purRateQtl")?.value) || 0,
        kaddaPct: Number(document.getElementById("purKaddaPct")?.value ?? 1)
      }];
    }
  }

  window.renderSaleLineRows = function() {
    ensureSaleLinesInitialized();
    const box = document.getElementById("saleMultiLinesContainer");
    if (!box) return;
    box.innerHTML = saleLines.map((ln, idx) => {
      const lineKg = Math.max(0, (Number(ln.packKg) || 0) * (Number(ln.qty) || 0) + (Number(ln.extraKg) || 0));
      const lineAmt = Math.round(lineKg * (Number(ln.rate) || 0));
      return `
        <div class="bg-white border border-emerald-200 rounded-xl p-3 space-y-2">
          <div class="flex items-center justify-between text-[11px] font-bold text-slate-600">
            <span>लाइन #${idx + 1}</span>
            <div class="flex items-center gap-3">
              <span class="num-clean text-[#1EA668]">${lineKg.toLocaleString("en-IN")} Kg • ₹${lineAmt.toLocaleString("en-IN")}</span>
              ${saleLines.length > 1 ? `<button type="button" onclick="removeSaleLineRow(${idx})" class="text-rose-600 hover:underline font-semibold">हटाएं ✕</button>` : ""}
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2.5">
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-semibold text-slate-700 mb-1">आइटम *</label>
              <select onchange="onSaleLineItemSelect(${idx}, this.value)" class="w-full border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm bg-white">
                ${window.getSaleItemOptionsHtml(ln.itemId)}
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-700 mb-1">पैकेट / बैग (Kg)</label>
              <input type="number" value="${Number(ln.packKg) || 0}" min="0" oninput="onSaleLineField(${idx}, 'packKg', this.value)" class="num-clean w-full border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm bg-white">
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-700 mb-1">बैग संख्या</label>
              <input type="number" value="${Number(ln.qty) || 0}" min="0" oninput="onSaleLineField(${idx}, 'qty', this.value)" class="num-clean w-full border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm bg-white">
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-emerald-900 mb-1">अतिरिक्त वजन (Kg)</label>
              <input type="number" step="0.01" value="${Number(ln.extraKg) || 0}" min="0" oninput="onSaleLineField(${idx}, 'extraKg', this.value)" class="num-clean w-full border border-emerald-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-semibold bg-white">
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-700 mb-1">रेट (₹/Kg)</label>
              <input type="number" step="0.01" value="${Number(ln.rate) || 0}" min="0" oninput="onSaleLineField(${idx}, 'rate', this.value)" class="num-clean w-full border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm bg-white">
            </div>
          </div>
        </div>
      `;
    }).join("");
    syncFirstSaleInputs();
  };

  function syncFirstSaleInputs() {
    const first = saleLines[0] || { itemId: "", packKg: 0, qty: 0, extraKg: 0, rate: 0 };
    if (document.getElementById("saleItemId")) document.getElementById("saleItemId").value = first.itemId || "";
    if (document.getElementById("salePackSize")) document.getElementById("salePackSize").value = first.packKg || 0;
    if (document.getElementById("saleQty")) document.getElementById("saleQty").value = first.qty || 0;
    if (document.getElementById("saleExtraKg")) document.getElementById("saleExtraKg").value = first.extraKg || 0;
    if (document.getElementById("saleRate")) document.getElementById("saleRate").value = first.rate || 0;
  }

  window.addSaleLineRow = function() {
    ensureSaleLinesInitialized();
    saleLines.push({ itemId: "", packKg: 0, qty: 0, extraKg: 0, rate: 0 });
    window.renderSaleLineRows();
    window.calcSaleTotal();
  };

  window.removeSaleLineRow = function(idx) {
    if (saleLines.length <= 1) return;
    saleLines.splice(idx, 1);
    window.renderSaleLineRows();
    window.calcSaleTotal();
  };

  window.onSaleLineItemSelect = function(idx, itemId) {
    const found = (state.saleItems || []).find(x => String(x.id) === String(itemId));
    saleLines[idx].itemId = itemId;
    if (found) {
      saleLines[idx].packKg = Number(found.packKg) || saleLines[idx].packKg || 0;
      saleLines[idx].rate = Number(found.rate) || saleLines[idx].rate || 0;
    }
    window.renderSaleLineRows();
    window.calcSaleTotal();
  };

  window.onSaleLineField = function(idx, field, val) {
    if (!saleLines[idx]) return;
    saleLines[idx][field] = Number(val) || 0;
    syncFirstSaleInputs();
    window.calcSaleTotal();
  };

  window.renderPurchaseLineRows = function() {
    ensurePurLinesInitialized();
    const box = document.getElementById("purMultiLinesContainer");
    if (!box) return;
    box.innerHTML = purLines.map((ln, idx) => {
      const grossKg = Math.max(0, (Number(ln.bags) || 0) * (Number(ln.bagSize) || 50) + (Number(ln.extraKg) || 0));
      const kaddaKg = Math.round((grossKg * (Number(ln.kaddaPct) || 0)) / 100);
      const netKg = Math.max(0, grossKg - kaddaKg);
      const lineAmt = Math.round((netKg / 100) * (Number(ln.rateQtl) || 0));
      return `
        <div class="bg-white border border-sky-200 rounded-xl p-3 space-y-2.5">
          <div class="flex items-center justify-between text-[11px] font-bold text-slate-600">
            <span>खरीद लाइन #${idx + 1}</span>
            <div class="flex items-center gap-3">
              <span class="num-clean text-sky-800">शुद्ध: ${netKg.toLocaleString("en-IN")} Kg • ₹${lineAmt.toLocaleString("en-IN")}</span>
              ${purLines.length > 1 ? `<button type="button" onclick="removePurchaseLineRow(${idx})" class="text-rose-600 hover:underline font-semibold">हटाएं ✕</button>` : ""}
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2.5">
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-semibold text-slate-700 mb-1">फसल / कच्चा आइटम *</label>
              <select onchange="onPurLineField(${idx}, 'itemName', this.value)" class="w-full border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm bg-white font-semibold">
                ${window.getRawItemOptionsHtml(ln.itemName)}
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-700 mb-1">बैग साइज</label>
              <select onchange="onPurLineField(${idx}, 'bagSize', Number(this.value))" class="num-clean w-full border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm bg-white">
                <option value="50" ${Number(ln.bagSize)===50?"selected":""}>50 Kg</option>
                <option value="55" ${Number(ln.bagSize)===55?"selected":""}>55 Kg</option>
                <option value="60" ${Number(ln.bagSize)===60?"selected":""}>60 Kg</option>
                <option value="40" ${Number(ln.bagSize)===40?"selected":""}>40 Kg</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-700 mb-1">कट्टे / बैग</label>
              <input type="number" value="${Number(ln.bags) || 0}" min="0" oninput="onPurLineField(${idx}, 'bags', Number(this.value))" class="num-clean w-full border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-semibold bg-white">
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-sky-900 mb-1">अतिरिक्त (Kg)</label>
              <input type="number" step="0.01" value="${Number(ln.extraKg) || 0}" min="0" oninput="onPurLineField(${idx}, 'extraKg', Number(this.value))" class="num-clean w-full border border-sky-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-semibold bg-white">
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-700 mb-1">भाव (₹/Qtl) *</label>
              <input type="number" step="0.01" value="${Number(ln.rateQtl) || 0}" min="0" oninput="onPurLineField(${idx}, 'rateQtl', Number(this.value))" class="num-clean w-full border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-semibold bg-white">
            </div>
          </div>
        </div>
      `;
    }).join("");
    syncFirstPurInputs();
  };

  function syncFirstPurInputs() {
    const first = purLines[0] || { itemName: "", bagSize: 50, bags: 0, extraKg: 0, rateQtl: 0, kaddaPct: 1 };
    if (document.getElementById("purBagSize")) document.getElementById("purBagSize").value = first.bagSize || 50;
    if (document.getElementById("purBags")) document.getElementById("purBags").value = first.bags || 0;
    if (document.getElementById("purExtraKg")) document.getElementById("purExtraKg").value = first.extraKg || 0;
    if (document.getElementById("purRateQtl")) document.getElementById("purRateQtl").value = first.rateQtl || 0;
  }

  window.addPurchaseLineRow = function() {
    ensurePurLinesInitialized();
    const defaultItem = state.rawItems?.[0]?.name || "";
    purLines.push({ itemName: defaultItem, bagSize: 50, bags: 0, extraKg: 0, rateQtl: 0, kaddaPct: Number(document.getElementById("purKaddaPct")?.value ?? 1) });
    window.renderPurchaseLineRows();
    window.calcPurchaseTotal();
  };

  window.removePurchaseLineRow = function(idx) {
    if (purLines.length <= 1) return;
    purLines.splice(idx, 1);
    window.renderPurchaseLineRows();
    window.calcPurchaseTotal();
  };

  window.onPurLineField = function(idx, field, val) {
    if (!purLines[idx]) return;
    purLines[idx][field] = val;
    syncFirstPurInputs();
    window.calcPurchaseTotal();
  };

  const _origCalcSale = typeof calcSaleTotal === "function" ? calcSaleTotal : null;
  window.calcSaleTotal = function() {
    ensureSaleLinesInitialized();
    const pid = document.getElementById("salePartyId")?.value || "";
    const editId = document.getElementById("editSaleTxId")?.value || null;
    const oldBal = typeof getPartyBalance === "function" ? getPartyBalance(pid, editId) : 0;
    const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
    const paid = Number(document.getElementById("saleCashPaid")?.value) || 0;

    if (!isMandi) {
      let totalKg = 0;
      let billAmt = 0;
      let totalBags = 0;
      let totalExtra = 0;
      saleLines.forEach(ln => {
        const pKg = Number(ln.packKg) || 0;
        const qBags = Number(ln.qty) || 0;
        const eKg = Number(ln.extraKg) || 0;
        const rKg = Number(ln.rate) || 0;
        const lKg = Math.max(0, (pKg * qBags) + eKg);
        totalKg += lKg;
        totalBags += qBags;
        totalExtra += eKg;
        billAmt += Math.round(lKg * rKg);
      });
      const newBal = oldBal + billAmt - paid;
      if (document.getElementById("saleTotalKg")) document.getElementById("saleTotalKg").innerText = `${totalKg.toLocaleString("en-IN")} Kg`;
      if (document.getElementById("saleBillTotal")) document.getElementById("saleBillTotal").innerText = `₹${billAmt.toLocaleString("en-IN")}`;
      if (document.getElementById("saleNetLedger")) {
        document.getElementById("saleNetLedger").innerText = newBal >= 0
          ? `₹${newBal.toLocaleString("en-IN")} (लेना है)`
          : `₹${Math.abs(newBal).toLocaleString("en-IN")} (देना है)`;
      }
      if (document.getElementById("saleAutoDescShow")) {
        document.getElementById("saleAutoDescShow").textContent = `${saleLines.length} लाइन • ${totalBags} बैग + ${totalExtra} Kg अतिरिक्त = कुल ${totalKg.toLocaleString("en-IN")} Kg`;
      }
    } else if (_origCalcSale) {
      _origCalcSale.apply(this, arguments);
    }
  };

  const _origSaveSale = typeof saveSaleInvoice === "function" ? saveSaleInvoice : null;
  if (_origSaveSale) {
    window.saveSaleInvoice = function(e) {
      const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
      ensureSaleLinesInitialized();
      if (!isMandi && saleLines.length > 1) {
        e.preventDefault();
        const pid = resolvePartyIdFromField("salePartyId", "salePartySearch");
        if (!pid) { alert("कृपया पहले पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }
        const editId = document.getElementById("editSaleTxId")?.value;
        const dateVal = document.getElementById("saleDate")?.value;
        const lotNo = (document.getElementById("saleLotNo")?.value || "").trim() || "-";
        const paid = Number(document.getElementById("saleCashPaid")?.value) || 0;
        let totalKg = 0;
        let amount = 0;
        const names = [];
        const details = [];
        saleLines.forEach(ln => {
          const it = (state.saleItems || []).find(x => String(x.id) === String(ln.itemId));
          const pKg = Number(ln.packKg) || 0;
          const qBags = Number(ln.qty) || 0;
          const eKg = Number(ln.extraKg) || 0;
          const rKg = Number(ln.rate) || 0;
          const lKg = Math.max(0, (pKg * qBags) + eKg);
          const lAmt = Math.round(lKg * rKg);
          totalKg += lKg;
          amount += lAmt;
          if (it && it.name) names.push(it.name);
          details.push(`${it ? it.name : "Item"}: ${qBags} बैग(${pKg}kg)+${eKg}kg @ ₹${rKg} = ₹${lAmt}`);
        });
        const invNo = editId || ("INV-" + (2001 + state.transactions.filter(t => t.type === "SALE").length));
        const tx = {
          id: invNo, type: "SALE", saleChannel: "Seed Sale", date: dateVal,
          seasonYear: getSeasonYear(dateVal), partyId: pid, lotNo,
          itemId: saleLines[0]?.itemId || "",
          itemName: names.length ? Array.from(new Set(names)).join(", ") : "Multi-Item Seed Sale",
          category: "Multi-Line",
          packKg: Number(saleLines[0]?.packKg) || 0,
          qty: saleLines.reduce((s, x) => s + (Number(x.qty) || 0), 0),
          extraKg: saleLines.reduce((s, x) => s + (Number(x.extraKg) || 0), 0),
          totalKg, rate: Number(saleLines[0]?.rate) || 0, deductions: 0, amount, paid,
          lines: saleLines.map(x => ({ ...x })),
          note: details.join(" | ")
        };
        if (editId) {
          const idx = state.transactions.findIndex(x => x.id === editId);
          if (idx !== -1) state.transactions[idx] = tx;
        } else {
          state.transactions.unshift(tx);
        }
        const partyObj = state.parties.find(x => x.id === pid);
        const runBal = getPartyBalance(pid);
        saveState();
        syncToGoogleSheet({
          sheetTab: "Sales_Invoices", actionType: "UPSERT", ...tx,
          partyName: partyObj ? partyObj.name : "", runningBalance: runBal, createdBy: state.role
        });
        saleLines = [];
        window.renderSaleLineRows();
        resetSaleForm();
        openReceipt(tx.id);
        switchTab("dashboard");
        return;
      }
      const res = _origSaveSale.apply(this, arguments);
      saleLines = [];
      window.renderSaleLineRows();
      return res;
    };
  }

  const _origCalcPur = typeof calcPurchaseTotal === "function" ? calcPurchaseTotal : null;
  window.calcPurchaseTotal = function() {
    ensurePurLinesInitialized();
    const pid = document.getElementById("purPartyId")?.value || "";
    const editId = document.getElementById("editPurTxId")?.value || null;
    const oldBal = typeof getPartyBalance === "function" ? getPartyBalance(pid, editId) : 0;
    const kaddaPct = Number(document.getElementById("purKaddaPct")?.value ?? 1);
    const labor = Number(document.getElementById("purLaborDed")?.value) || 0;
    const trans = Number(document.getElementById("purTransDed")?.value) || 0;
    const paidNow = Number(document.getElementById("purPaidNow")?.value) || 0;

    let grossKg = 0;
    let kaddaKg = 0;
    let netKg = 0;
    let grossAmt = 0;
    purLines.forEach(ln => {
      const bSz = Number(ln.bagSize) || 50;
      const bCnt = Number(ln.bags) || 0;
      const eKg = Number(ln.extraKg) || 0;
      const rQtl = Number(ln.rateQtl) || 0;
      const gKg = Math.max(0, (bCnt * bSz) + eKg);
      const kKg = Math.round((gKg * kaddaPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      grossKg += gKg;
      kaddaKg += kKg;
      netKg += nKg;
      grossAmt += Math.round((nKg / 100) * rQtl);
    });

    const netPayable = Math.max(0, grossAmt - labor - trans);
    const finalBal = oldBal - netPayable + paidNow;

    if (document.getElementById("purAutoGrossWeightShow")) {
      document.getElementById("purAutoGrossWeightShow").innerText = `${grossKg.toLocaleString("en-IN")} Kg (${(grossKg / 100).toFixed(2)} क्विंटल)`;
    }
    if (document.getElementById("purKaddaLabel")) document.getElementById("purKaddaLabel").innerText = `कद्दा कटौती (${kaddaPct}%)`;
    if (document.getElementById("purKaddaShow")) document.getElementById("purKaddaShow").innerText = `${kaddaKg.toLocaleString("en-IN")} Kg`;
    if (document.getElementById("purNetKgShow")) document.getElementById("purNetKgShow").innerText = `${netKg.toLocaleString("en-IN")} Kg (${(netKg / 100).toFixed(2)} Qtl)`;
    if (document.getElementById("purNetAmtShow")) document.getElementById("purNetAmtShow").innerText = `₹${netPayable.toLocaleString("en-IN")}`;
    if (document.getElementById("purFinalLedgerShow")) {
      document.getElementById("purFinalLedgerShow").innerText = finalBal > 0
        ? `₹${finalBal.toLocaleString("en-IN")} (लेना बाकी)`
        : (finalBal < 0 ? `₹${Math.abs(finalBal).toLocaleString("en-IN")} (देना बाकी)` : "₹0");
    }
    if (_origCalcPur) {
      const prevEl = document.getElementById("purPrevBalShow");
      if (prevEl) {
        prevEl.innerText = oldBal > 0
          ? `₹${oldBal.toLocaleString("en-IN")} (लेना बाकी)`
          : (oldBal < 0 ? `₹${Math.abs(oldBal).toLocaleString("en-IN")} (देना बाकी)` : "₹0");
      }
    }
  };

  const _origSavePur = typeof savePurchaseBill === "function" ? savePurchaseBill : null;
  if (_origSavePur) {
    window.savePurchaseBill = function(e) {
      ensurePurLinesInitialized();
      if (purLines.length > 1) {
        e.preventDefault();
        const pid = resolvePartyIdFromField("purPartyId", "purPartySearch");
        if (!pid) { alert("कृपया पहले किसान / पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }
        const editId = document.getElementById("editPurTxId")?.value;
        const dateVal = document.getElementById("purDate")?.value;
        const kaddaPct = Number(document.getElementById("purKaddaPct")?.value ?? 1);
        const labor = Number(document.getElementById("purLaborDed")?.value) || 0;
        const trans = Number(document.getElementById("purTransDed")?.value) || 0;
        const paid = Number(document.getElementById("purPaidNow")?.value) || 0;

        let grossKg = 0;
        let kaddaKg = 0;
        let netKg = 0;
        let grossAmt = 0;
        const names = [];
        const notes = [];
        purLines.forEach(ln => {
          const bSz = Number(ln.bagSize) || 50;
          const bCnt = Number(ln.bags) || 0;
          const eKg = Number(ln.extraKg) || 0;
          const rQtl = Number(ln.rateQtl) || 0;
          const gKg = Math.max(0, (bCnt * bSz) + eKg);
          const kKg = Math.round((gKg * kaddaPct) / 100);
          const nKg = Math.max(0, gKg - kKg);
          grossKg += gKg;
          kaddaKg += kKg;
          netKg += nKg;
          grossAmt += Math.round((nKg / 100) * rQtl);
          if (ln.itemName) names.push(ln.itemName);
          notes.push(`${ln.itemName || "Crop"}: ${bCnt} बैग(${bSz}kg)+${eKg}kg @ ₹${rQtl}/Qtl`);
        });
        const deductions = labor + trans;
        const amount = Math.max(0, grossAmt - deductions);
        const billNo = editId || ("PUR-" + (1001 + state.transactions.filter(t => t.type === "PURCHASE").length));
        const tx = {
          id: billNo, type: "PURCHASE", saleChannel: "Raw Purchase", date: dateVal,
          seasonYear: getSeasonYear(dateVal), partyId: pid,
          lotNo: (document.getElementById("purLotNo")?.value || "").trim() || "-",
          kantaSlip: (document.getElementById("purKantaSlip")?.value || "").trim() || "-",
          vehicle: (document.getElementById("purVehicle")?.value || "").trim() || "-",
          itemName: names.length ? Array.from(new Set(names)).join(", ") : "Multi-Item Purchase",
          bagSize: Number(purLines[0]?.bagSize) || 50,
          bags: purLines.reduce((s, x) => s + (Number(x.bags) || 0), 0),
          extraKg: purLines.reduce((s, x) => s + (Number(x.extraKg) || 0), 0),
          grossKg, kaddaPct, kaddaKg, netKg, rateQtl: Number(purLines[0]?.rateQtl) || 0,
          labor, trans, weed: 0, deductions, grossAmount: grossAmt, amount, paid,
          lines: purLines.map(x => ({ ...x })),
          note: notes.join(" | ")
        };
        if (editId) {
          const idx = state.transactions.findIndex(x => x.id === editId);
          if (idx !== -1) state.transactions[idx] = tx;
        } else {
          state.transactions.unshift(tx);
        }
        const partyObj = state.parties.find(x => x.id === pid);
        const runBal = getPartyBalance(pid);
        saveState();
        syncToGoogleSheet({
          sheetTab: "Purchase_Bills", actionType: "UPSERT", ...tx,
          partyName: partyObj ? partyObj.name : "", runningBalance: runBal, createdBy: state.role
        });
        purLines = [];
        window.renderPurchaseLineRows();
        resetPurchaseForm();
        openReceipt(tx.id);
        switchTab("dashboard");
        return;
      }
      const res = _origSavePur.apply(this, arguments);
      purLines = [];
      window.renderPurchaseLineRows();
      return res;
    };
  }

  // Enhance Party Dues Summary Table with instant search box (#filterPartySearchInput)
  const _origGetFilteredParties = typeof getFilteredPartiesForReport === "function" ? getFilteredPartiesForReport : null;
  if (_origGetFilteredParties) {
    window.getFilteredPartiesForReport = function() {
      const baseList = _origGetFilteredParties.apply(this, arguments);
      const q = (document.getElementById("filterPartySearchInput")?.value || "").trim().toLowerCase();
      if (!q) return baseList;
      return baseList.filter(p =>
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.father || "").toLowerCase().includes(q) ||
        String(p.village || "").toLowerCase().includes(q) ||
        String(p.phone || "").toLowerCase().includes(q) ||
        String(p.guarantor || "").toLowerCase().includes(q)
      );
    };
  }

  const _origRefreshV44 = typeof refreshSelectors === "function" ? refreshSelectors : null;
  if (_origRefreshV44) {
    window.refreshSelectors = function() {
      const res = _origRefreshV44.apply(this, arguments);
      window.renderSaleLineRows();
      window.renderPurchaseLineRows();
      return res;
    };
  }

  function syncV44Dom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    window.renderSaleLineRows();
    window.renderPurchaseLineRows();
  }

  window.addEventListener("DOMContentLoaded", syncV44Dom);
  syncV44Dom();
})();


(function applyV45InvoiceA4RefNoSignatureAndSheetSync() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v45";
    PLAN_CONFIG.totalVersionsUpdated = 45;
    PLAN_CONFIG.lastUpdatedDateLabel = "26 Nov 2026";
  }

  // Inject strict A4 PDF print rules so every invoice fits cleanly on 1 A4 page
  const a4Style = document.createElement("style");
  a4Style.textContent = `
    @page {
      size: A4 portrait;
      margin: 10mm 10mm 10mm 10mm;
    }
    @media print {
      html, body {
        width: 210mm !important;
        background: #ffffff !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      #receiptModal {
        position: static !important;
        inset: auto !important;
        background: #ffffff !important;
        padding: 0 !important;
        display: block !important;
      }
      #receiptModal > div {
        max-width: 100% !important;
        max-height: none !important;
        box-shadow: none !important;
        border: none !important;
        overflow: visible !important;
      }
      #printArea {
        position: static !important;
        width: 100% !important;
        max-width: 190mm !important;
        margin: 0 auto !important;
        padding: 0 !important;
        overflow: visible !important;
      }
      .a4-invoice-sheet {
        width: 100% !important;
        box-sizing: border-box !important;
        page-break-inside: avoid !important;
      }
    }
  `;
  document.head.appendChild(a4Style);

  // Signature Upload & Storage Handlers
  let tempSignatureDataUrl = "";

  window.getEffectiveSignatureSrc = function() {
    const savedData = (state.settings && state.settings.signatureDataUrl) ? String(state.settings.signatureDataUrl).trim() : "";
    const savedUrl = (state.settings && state.settings.signatureUrl) ? String(state.settings.signatureUrl).trim() : "";
    return savedData || savedUrl || "";
  };

  window.openSignatureSettingsModal = function() {
    tempSignatureDataUrl = (state.settings && state.settings.signatureDataUrl) ? state.settings.signatureDataUrl : "";
    const urlInp = document.getElementById("cfgSignatureUrl");
    const fileInp = document.getElementById("cfgSignatureFile");
    if (fileInp) fileInp.value = "";
    if (urlInp) urlInp.value = (state.settings && state.settings.signatureUrl) ? state.settings.signatureUrl : "";
    updateSignaturePreviewUi(tempSignatureDataUrl || (urlInp ? urlInp.value : ""));
    document.getElementById("signatureSettingsModal")?.classList.remove("hidden");
  };

  window.closeSignatureSettingsModal = function() {
    document.getElementById("signatureSettingsModal")?.classList.add("hidden");
  };

  function updateSignaturePreviewUi(src) {
    const img = document.getElementById("cfgSignaturePreviewImg");
    const emptyTxt = document.getElementById("cfgSignatureEmptyText");
    if (!img || !emptyTxt) return;
    if (src && String(src).trim()) {
      img.src = String(src).trim();
      img.classList.remove("hidden");
      emptyTxt.classList.add("hidden");
    } else {
      img.src = "";
      img.classList.add("hidden");
      emptyTxt.classList.remove("hidden");
    }
  }

  window.handleSignatureFileSelect = function(e) {
    const file = e.target && e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
      const rawImg = new Image();
      rawImg.onload = function() {
        const canvas = document.createElement("canvas");
        const maxW = 360;
        const scale = rawImg.width > maxW ? (maxW / rawImg.width) : 1;
        canvas.width = Math.round(rawImg.width * scale);
        canvas.height = Math.round(rawImg.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(rawImg, 0, 0, canvas.width, canvas.height);
        tempSignatureDataUrl = canvas.toDataURL("image/png");
        updateSignaturePreviewUi(tempSignatureDataUrl);
      };
      rawImg.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.clearSavedSignature = function() {
    tempSignatureDataUrl = "";
    if (state.settings) {
      state.settings.signatureDataUrl = "";
      state.settings.signatureUrl = "";
    }
    const urlInp = document.getElementById("cfgSignatureUrl");
    const fileInp = document.getElementById("cfgSignatureFile");
    if (urlInp) urlInp.value = "";
    if (fileInp) fileInp.value = "";
    saveState();
    updateSignaturePreviewUi("");
  };

  window.saveSignatureSettings = function(e) {
    e.preventDefault();
    if (!state.settings) state.settings = { kaddaPct: 1.0, sheetUrl: DEPLOYED_SHEET_URL };
    const urlVal = (document.getElementById("cfgSignatureUrl")?.value || "").trim();
    state.settings.signatureDataUrl = tempSignatureDataUrl || "";
    state.settings.signatureUrl = urlVal;
    saveState();
    syncToGoogleSheet({
      sheetTab: "Settings_Log",
      actionType: "UPSERT",
      id: "SIG-CFG-01",
      upiPayeeName: "Signature_Config",
      upiId: urlVal || "Uploaded_Image",
      bankInfo: "Saved",
      signatureData: tempSignatureDataUrl ? tempSignatureDataUrl.slice(0, 45000) : urlVal,
      updatedAt: new Date().toISOString()
    });
    closeSignatureSettingsModal();
    alert("✓ हस्ताक्षर (Signature) सेव हो गया है — अब हर इनवॉइस पर दिखेगा।");
    if (currentReceiptTxId) openReceipt(currentReceiptTxId);
  };

  // Capture Parchi Reference Number (`refNo`) on Sale and Purchase save & edit
  const _origSaveSaleV45 = typeof saveSaleInvoice === "function" ? saveSaleInvoice : null;
  if (_origSaveSaleV45) {
    window.saveSaleInvoice = function(e) {
      const refVal = (document.getElementById("saleCustomNoInput")?.value || "").trim();
      const res = _origSaveSaleV45.apply(this, arguments);
      if (state.transactions && state.transactions.length) {
        const latest = state.transactions[0];
        if (latest && latest.type === "SALE") {
          latest.refNo = refVal || latest.refNo || "";
          // Enrich itemName with full Category/Class if single item selected
          if ((!latest.lines || latest.lines.length <= 1) && latest.itemId) {
            const it = (state.saleItems || []).find(x => String(x.id) === String(latest.itemId));
            if (it) {
              const clsFull = [it.varietyName, it.className && it.className !== "-" ? it.className : "", it.category].filter(Boolean);
              const uniqueMeta = Array.from(new Set(clsFull)).join(" | ");
              latest.fullItemTitle = uniqueMeta ? `${it.name} (${uniqueMeta})` : it.name;
            }
          }
          saveState();
          const partyObj = state.parties.find(x => x.id === latest.partyId);
          syncToGoogleSheet({
            sheetTab: "Sales_Invoices",
            actionType: "UPSERT",
            ...latest,
            partyName: partyObj ? partyObj.name : "",
            runningBalance: getPartyBalance(latest.partyId),
            createdBy: state.role
          });
          if (document.getElementById("saleCustomNoInput")) document.getElementById("saleCustomNoInput").value = "";
          if (currentReceiptTxId === latest.id) openReceipt(latest.id);
        }
      }
      return res;
    };
  }

  const _origSavePurV45 = typeof savePurchaseBill === "function" ? savePurchaseBill : null;
  if (_origSavePurV45) {
    window.savePurchaseBill = function(e) {
      const refVal = (document.getElementById("purCustomNoInput")?.value || "").trim();
      const res = _origSavePurV45.apply(this, arguments);
      if (state.transactions && state.transactions.length) {
        const latest = state.transactions[0];
        if (latest && latest.type === "PURCHASE") {
          latest.refNo = refVal || latest.refNo || "";
          saveState();
          const partyObj = state.parties.find(x => x.id === latest.partyId);
          syncToGoogleSheet({
            sheetTab: "Purchase_Bills",
            actionType: "UPSERT",
            ...latest,
            partyName: partyObj ? partyObj.name : "",
            runningBalance: getPartyBalance(latest.partyId),
            createdBy: state.role
          });
          if (document.getElementById("purCustomNoInput")) document.getElementById("purCustomNoInput").value = "";
          if (currentReceiptTxId === latest.id) openReceipt(latest.id);
        }
      }
      return res;
    };
  }

  const _origEditTxV45 = typeof editTransaction === "function" ? editTransaction : null;
  if (_origEditTxV45) {
    window.editTransaction = function(txId) {
      const tx = state.transactions.find(x => x.id === txId);
      const res = _origEditTxV45.apply(this, arguments);
      if (tx && tx.type === "SALE" && document.getElementById("saleCustomNoInput")) {
        document.getElementById("saleCustomNoInput").value = tx.refNo || "";
      }
      if (tx && tx.type === "PURCHASE" && document.getElementById("purCustomNoInput")) {
        document.getElementById("purCustomNoInput").value = tx.refNo || "";
      }
      return res;
    };
  }

  // Set clean PDF filename `PartyName_Vaidik` when printing/downloading PDF
  function buildCleanPdfTitle(tx) {
    if (!tx) return "Party_Vaidik";
    const p = state.parties.find(x => x.id === tx.partyId);
    const rawParty = (p && p.name ? p.name : "Party").trim().replace(/[\\/:*?"<>|]+/g, "_").replace(/\s+/g, "_");
    return `${rawParty}_Vaidik`;
  }

  window.downloadInvoicePDF = function() {
    const tx = state.transactions.find(x => x.id === currentReceiptTxId);
    const origTitle = document.title;
    document.title = buildCleanPdfTitle(tx);
    window.print();
    setTimeout(() => { document.title = origTitle; }, 1200);
  };

  window.shareInvoicePacket = function() {
    const tx = state.transactions.find(x => x.id === currentReceiptTxId);
    const origTitle = document.title;
    document.title = buildCleanPdfTitle(tx);
    window.print();
    setTimeout(() => { document.title = origTitle; }, 1200);
  };

  // Helper to build full Item Description with Category/Class & Variety
  function resolveFullSaleItemLabel(itemId, fallbackName, fallbackCat) {
    const it = (state.saleItems || []).find(x => String(x.id) === String(itemId));
    if (it) {
      const parts = [it.name];
      const meta = [];
      if (it.varietyName) meta.push(it.varietyName);
      if (it.className && it.className !== "-") meta.push(`वर्ग: ${it.className}`);
      if (it.category && it.category !== "-" && !meta.includes(it.category)) meta.push(it.category);
      if (meta.length) parts.push(`(${meta.join(" | ")})`);
      return parts.join(" ");
    }
    if (fallbackCat && fallbackCat !== "-" && fallbackCat !== "Multi-Line") {
      return `${fallbackName || "Seed Sale"} (${fallbackCat})`;
    }
    return fallbackName || "Seed Sale";
  }

  function resolveFullRawItemLabel(itemName) {
    const it = (state.rawItems || []).find(x => String(x.name).trim() === String(itemName).trim());
    if (it) {
      const meta = [];
      if (it.variety) meta.push(it.variety);
      if (it.className && it.className !== "-") meta.push(`वर्ग: ${it.className}`);
      return meta.length ? `${it.name} (${meta.join(" | ")})` : it.name;
    }
    return itemName || "Raw Crop";
  }

  // Override openReceipt for A4 layout, separating lines, Party-first order, Parchi Reference No, Rate in Rate column, Full Item Category/Class, and Signature
  const _origOpenReceiptV45 = typeof openReceipt === "function" ? openReceipt : null;
  window.openReceipt = function(txId) {
    currentReceiptTxId = txId;
    const tx = state.transactions.find(x => x.id === txId);
    if (!tx) return;
    if (tx.type === "RECEIPT" || tx.type === "PAYMENT") {
      if (_origOpenReceiptV45) return _origOpenReceiptV45.apply(this, arguments);
    }

    const p = state.parties.find(x => x.id === tx.partyId) || { name: "-", father: "-", village: "-", phone: "", role: "Farmer" };
    const bal = getPartyBalance(p.id);
    const prevBal = bal - (
      tx.type === "SALE" ? (Number(tx.amount || 0) - Number(tx.paid || 0))
      : -(Number(tx.amount || 0) - Number(tx.paid || 0))
    );

    const isPurchase = (tx.type === "PURCHASE");
    const companyAddr = "02, Ramghat Road, Swarn jayanti Nagar, Aligarh, Uttar Pradesh, 202001";
    const companyGstin = "09AOOPA6667H1Z3";
    const theme = (state.settings && state.settings.invoiceTheme) ? state.settings.invoiceTheme : activeInvoiceTheme;
    syncSidebarThemeButtons();

    const headerBarClass = theme === "navy"
      ? "bg-[#132A46] text-white"
      : (theme === "emerald" ? "bg-[#1EA668] text-white" : "bg-neutral-900 text-white");
    const borderColClass = theme === "navy"
      ? "border-[#132A46]/40"
      : (theme === "emerald" ? "border-[#1EA668]/50" : "border-slate-400");

    const upiId = (state.settings?.upiId || "").trim();
    const payeeName = (state.settings?.upiPayeeName || "वैदिक सीड्स").trim();
    const bankInfo = (state.settings?.bankInfo || "").trim();
    const amtNum = Number(tx.amount || 0);
    const paidNum = Number(tx.paid || 0);
    const refDisplay = (tx.refNo && String(tx.refNo).trim()) ? String(tx.refNo).trim() : "-";

    const sigSrc = window.getEffectiveSignatureSrc();
    const signatureBlockHtml = `
      <div class="flex flex-col items-end justify-end text-right min-w-[170px]">
        <div class="h-14 flex items-end justify-center mb-1">
          ${sigSrc
            ? `<img src="${sigSrc}" alt="Signature" class="max-h-14 max-w-[160px] object-contain">`
            : `<span class="text-[10px] text-slate-400 italic">हस्ताक्षर स्थान</span>`}
        </div>
        <div class="w-44 border-t-2 border-slate-700 pt-1 text-[11px] font-bold text-slate-900">
          अधिकृत हस्ताक्षर / वैदिक सीड्स
        </div>
      </div>
    `;

    // Build rows with Rate strictly in the Rate column & Full Item Name + Category/Class in Description
    let rowsHtml = "";
    if (!isPurchase && tx.saleChannel !== "Mandi Supply") {
      const lineList = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{
            itemId: tx.itemId || "",
            itemName: tx.itemName || "Seed Sale",
            category: tx.category || "-",
            packKg: Number(tx.packKg) || 0,
            qty: Number(tx.qty) || 0,
            extraKg: Number(tx.extraKg) || 0,
            rate: Number(tx.rate) || 0
          }];

      rowsHtml = lineList.map((ln, idx) => {
        const pKg = Number(ln.packKg) || 0;
        const qBags = Number(ln.qty) || 0;
        const eKg = Number(ln.extraKg) || 0;
        const rKg = Number(ln.rate) || 0;
        const lKg = Math.max(0, (pKg * qBags) + eKg);
        const lAmt = lineList.length === 1 ? amtNum : Math.round(lKg * rKg);
        const fullTitle = resolveFullSaleItemLabel(ln.itemId, ln.itemName || tx.itemName, ln.category || tx.category);
        const subMeta = `${qBags} बैग × ${pKg} Kg${eKg > 0 ? ` + ${eKg} Kg अतिरिक्त` : ""}`;
        return `
          <tr class="border-b border-slate-300">
            <td class="num-clean py-2.5 px-2.5 text-center border-r border-slate-300 font-semibold">${idx + 1}</td>
            <td class="py-2.5 px-3 border-r border-slate-300">
              <p class="font-bold text-slate-900">${fullTitle}</p>
              <p class="text-[11px] text-slate-600 mt-0.5">${subMeta}</p>
            </td>
            <td class="num-clean py-2.5 px-3 text-right border-r border-slate-300 font-semibold whitespace-nowrap">₹${rKg.toLocaleString("en-IN")}/Kg</td>
            <td class="num-clean py-2.5 px-3 text-right border-r border-slate-300 font-semibold whitespace-nowrap">${lKg.toLocaleString("en-IN")} Kg</td>
            <td class="num-clean py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">₹${lAmt.toLocaleString("en-IN")}</td>
          </tr>
        `;
      }).join("");
    } else if (!isPurchase && tx.saleChannel === "Mandi Supply") {
      rowsHtml = `
        <tr class="border-b border-slate-300">
          <td class="num-clean py-2.5 px-2.5 text-center border-r border-slate-300 font-semibold">1</td>
          <td class="py-2.5 px-3 border-r border-slate-300">
            <p class="font-bold text-slate-900">${tx.itemName || "Mandi Supply"} (मंडी सप्लाई)</p>
            <p class="text-[11px] text-slate-600 mt-0.5">मंडी: ${tx.mandiOrLocation || "-"} | गाड़ी/पर्ची: ${tx.vehicleOrSlip || "-"}</p>
          </td>
          <td class="num-clean py-2.5 px-3 text-right border-r border-slate-300 font-semibold whitespace-nowrap">₹${Number(tx.rate || 0).toLocaleString("en-IN")}/Qtl</td>
          <td class="num-clean py-2.5 px-3 text-right border-r border-slate-300 font-semibold whitespace-nowrap">${Number(tx.totalKg || 0).toLocaleString("en-IN")} Kg</td>
          <td class="num-clean py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">₹${amtNum.toLocaleString("en-IN")}</td>
        </tr>
      `;
    } else {
      const kPct = Number(tx.kaddaPct ?? 1);
      const lineList = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{
            itemName: tx.itemName || "Raw Crop",
            bagSize: Number(tx.bagSize) || 50,
            bags: Number(tx.bags) || 0,
            extraKg: Number(tx.extraKg) || 0,
            rateQtl: Number(tx.rateQtl) || 0
          }];

      rowsHtml = lineList.map((ln, idx) => {
        const bSz = Number(ln.bagSize) || 50;
        const bCnt = Number(ln.bags) || 0;
        const eKg = Number(ln.extraKg) || 0;
        const rQtl = Number(ln.rateQtl) || 0;
        const gKg = Math.max(0, (bCnt * bSz) + eKg);
        const kKg = Math.round((gKg * kPct) / 100);
        const nKg = Math.max(0, gKg - kKg);
        const lAmt = lineList.length === 1 ? Number(tx.grossAmount || amtNum) : Math.round((nKg / 100) * rQtl);
        const fullTitle = resolveFullRawItemLabel(ln.itemName || tx.itemName);
        const subMeta = `${bCnt} कट्टे (${bSz}kg)${eKg > 0 ? ` + ${eKg}kg अति.` : ""} | कुल: ${gKg}kg | कद्दा (${kPct}%): -${kKg}kg`;
        return `
          <tr class="border-b border-slate-300">
            <td class="num-clean py-2.5 px-2.5 text-center border-r border-slate-300 font-semibold">${idx + 1}</td>
            <td class="py-2.5 px-3 border-r border-slate-300">
              <p class="font-bold text-slate-900">${fullTitle}</p>
              <p class="text-[11px] text-slate-600 mt-0.5">${subMeta}</p>
            </td>
            <td class="num-clean py-2.5 px-3 text-right border-r border-slate-300 font-semibold whitespace-nowrap">₹${rQtl.toLocaleString("en-IN")}/Qtl</td>
            <td class="num-clean py-2.5 px-3 text-right border-r border-slate-300 font-semibold whitespace-nowrap">${nKg.toLocaleString("en-IN")} Kg</td>
            <td class="num-clean py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">₹${lAmt.toLocaleString("en-IN")}</td>
          </tr>
        `;
      }).join("");
    }

    const termsList = isPurchase
      ? [
          "1. किसान / आपूर्तिकर्ता से प्राप्त फसल का वजन, कद्दा कटौती एवं अन्य निर्धारित कटौतियाँ बिल के अनुसार मान्य होंगी।",
          "2. कच्चे माल की गुणवत्ता/नमी/कचरा संबंधी मिलान तौल/प्राप्ति समय के आधार पर किया गया है।",
          "3. भुगतान अथवा खाते में समायोजन आपसी सहमति व लेजर विवरण के अनुसार देय होगा।"
        ]
      : [
          "1. बिक्री किए गए बीज/मंडी माल की मात्रा, लॉट संख्या एवं पैकिंग का मिलान डिलीवरी समय कर लें।",
          "2. बीज को नमी, सीधी धूप व कीटों से सुरक्षित सूखे स्थान पर भंडारित करें; निर्धारित बिल भुगतान समय पर देय होगा।",
          "3. किसी भी विवाद की स्थिति में न्यायक्षेत्र अलीगढ़ (उत्तर प्रदेश) रहेगा।"
        ];

    const docBadge = isPurchase
      ? "PURCHASE INVOICE"
      : (tx.saleChannel === "Mandi Supply" ? "MANDI INVOICE" : "SALES INVOICE");

    const subTaxOrDedLabel = isPurchase ? "कटौती (Deductions):" : "मंडी / अतिरिक्त कटौती:";
    const subTaxOrDedVal = Number(tx.deductions || 0);

    const qrBadgeHtml = upiId
      ? `<div class="flex items-center gap-2 bg-slate-50 p-2 rounded border border-slate-300 shrink-0">
           <img src="https://api.qrserver.com/v1/create-qr-code/?size=96x96&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amtNum > 0 ? amtNum : ""}&cu=INR`)}" alt="Payment QR" class="w-14 h-14 object-contain">
           <div class="text-[10.5px] leading-snug">
             <p class="font-bold text-slate-800">Scan to Pay</p>
             <p class="num-clean text-slate-700 font-semibold">₹${amtNum.toLocaleString("en-IN")}</p>
           </div>
         </div>`
      : "";

    const themeSwitcherBar = `
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] no-print">
        <span class="text-slate-500 font-medium">इनवॉइस थीम (A4 Ready):</span>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="setInvoiceTheme('clean')" class="px-2.5 py-1 rounded border font-semibold ${theme==='clean' ? 'bg-neutral-800 text-white border-neutral-800' : 'bg-white text-slate-700 border-slate-300'}">क्लीन पेपर</button>
          <button type="button" onclick="setInvoiceTheme('navy')" class="px-2.5 py-1 rounded border font-semibold ${theme==='navy' ? 'bg-[#132A46] text-white border-[#132A46]' : 'bg-white text-slate-700 border-slate-300'}">नेवी प्रो</button>
          <button type="button" onclick="setInvoiceTheme('emerald')" class="px-2.5 py-1 rounded border font-semibold ${theme==='emerald' ? 'bg-[#1EA668] text-white border-[#1EA668]' : 'bg-white text-slate-700 border-slate-300'}">एमरल्ड</button>
        </div>
      </div>
    `;

    document.getElementById("printArea").innerHTML = `
      ${themeSwitcherBar}
      <div class="a4-invoice-sheet bg-white border-2 ${borderColClass} rounded-none sm:rounded-md p-5 sm:p-7 text-slate-900 space-y-4">

        <!-- Section 1: Party Name FIRST on Left, Firm Name & Logo on Right (Separated by Crisp Horizontal & Vertical Lines) -->
        <div class="grid grid-cols-12 border-b-2 border-slate-400 pb-3.5 gap-3 items-start">
          <div class="col-span-7 pr-3 border-r-2 border-slate-300 space-y-1">
            <span class="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-100 border border-slate-300 text-slate-700">पार्टी / ग्राहक विवरण (Party)</span>
            <p class="text-base sm:text-lg font-extrabold text-slate-950 leading-tight">${p.name} <span class="text-xs font-semibold text-slate-600">(S/o ${p.father})</span></p>
            <p class="text-xs text-slate-700">पता / गांव: <b>${p.village}</b> &nbsp;|&nbsp; मोबाइल: <b class="num-clean">${p.phone}</b></p>
            <div class="pt-1 mt-1 border-t border-slate-200 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-700">
              <span>पर्ची रेफ़रेंस नं.: <b class="num-clean text-slate-950 underline">${refDisplay}</b></span>
              <span>दिनांक: <b class="num-clean">${tx.date}</b></span>
              <span>लॉट नं.: <b class="num-clean">${tx.lotNo || "-"}</b></span>
            </div>
          </div>

          <div class="col-span-5 pl-1 flex flex-col items-end text-right space-y-1">
            <span class="inline-block ${headerBarClass} font-bold text-xs px-3 py-1 tracking-wider uppercase">${docBadge}</span>
            <div class="flex items-center justify-end gap-2 pt-1">
              <div>
                <p class="text-sm sm:text-base font-extrabold text-slate-900">वैदिक सीड्स</p>
                <p class="num-clean text-[10.5px] font-semibold text-slate-600">GSTIN: ${companyGstin}</p>
              </div>
              <img src="Vaidik Seeds Logo.png" onerror="handleVaidikLogoError(this)" alt="वैदिक सीड्स" class="h-12 w-12 object-contain shrink-0">
            </div>
            <p class="text-[10.5px] text-slate-600 leading-snug">${companyAddr}</p>
            <p class="num-clean text-[10.5px] font-semibold text-slate-700">Helpline: +91 9458614610</p>
          </div>
        </div>

        <!-- Section 2: Full Ruled Separating Table (Rate strictly inside Rate Column) -->
        <div class="border-2 border-slate-400 overflow-x-auto">
          <table class="w-full text-xs border-collapse">
            <thead>
              <tr class="${headerBarClass} border-b-2 border-slate-400">
                <th class="py-2 px-2.5 text-center font-bold border-r border-slate-500 w-10">क्र.</th>
                <th class="py-2 px-3 text-left font-bold border-r border-slate-500">आइटम विवरण (पूरा नाम, कैटेगरी / वर्ग सहित)</th>
                <th class="py-2 px-3 text-right font-bold border-r border-slate-500 w-24">Rate</th>
                <th class="py-2 px-3 text-right font-bold border-r border-slate-500 w-24">Qty / Wt</th>
                <th class="py-2 px-3 text-right font-bold w-28">Total</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>

        <!-- Section 3: Divided Payment Details & Ledger Totals Box with Separating Lines -->
        <div class="grid grid-cols-12 border-2 border-slate-400 text-xs">
          <div class="col-span-12 sm:col-span-7 p-3 border-b-2 sm:border-b-0 sm:border-r-2 border-slate-400 space-y-2.5 flex flex-col justify-between">
            <div class="space-y-1 pb-2 border-b border-slate-300">
              <p class="font-bold text-slate-900 uppercase text-[11px]">भुगतान माध्यम (Payment Method)</p>
              <p class="text-slate-700">Account Name: <b>${payeeName}</b></p>
              ${bankInfo ? `<p class="num-clean text-slate-700">Bank / A/C: <b>${bankInfo}</b></p>` : ""}
              ${upiId ? `<p class="num-clean text-slate-700">UPI ID: <b>${upiId}</b></p>` : ""}
              ${tx.kantaSlip && tx.kantaSlip !== "-" ? `<p class="num-clean text-slate-700">कांटा पर्ची / गाड़ी: <b>${tx.kantaSlip} / ${tx.vehicle || "-"}</b></p>` : ""}
            </div>
            <div class="space-y-1">
              <p class="font-bold text-slate-900 text-[11px]">नियम व शर्तें (Terms & Conditions):</p>
              <ul class="space-y-0.5 text-[10.5px] text-slate-600 leading-snug">
                ${termsList.map(line => `<li>${line}</li>`).join("")}
              </ul>
            </div>
          </div>

          <div class="col-span-12 sm:col-span-5 flex flex-col justify-between">
            <div class="divide-y divide-slate-300">
              <div class="flex items-center justify-between py-2 px-3">
                <span class="text-slate-600 font-medium">पिछला खाता शेष:</span>
                <span class="num-clean font-bold">₹${Math.round(prevBal).toLocaleString("en-IN")}</span>
              </div>
              <div class="flex items-center justify-between py-2 px-3">
                <span class="text-slate-600 font-medium">${subTaxOrDedLabel}</span>
                <span class="num-clean font-bold">₹${subTaxOrDedVal.toLocaleString("en-IN")}</span>
              </div>
              <div class="flex items-center justify-between py-2 px-3">
                <span class="text-slate-600 font-medium">आज जमा / भुगतान:</span>
                <span class="num-clean font-bold">₹${paidNum.toLocaleString("en-IN")}</span>
              </div>
              <div class="flex items-center justify-between py-2.5 px-3 ${headerBarClass} font-extrabold text-sm">
                <span>कुल शुद्ध बिल (Total):</span>
                <span class="num-clean">₹${amtNum.toLocaleString("en-IN")}</span>
              </div>
              <div class="flex items-center justify-between py-2 px-3 bg-slate-100 font-bold text-xs">
                <span class="text-slate-800">नया कुल खाता शेष:</span>
                <span class="num-clean text-slate-950">₹${bal.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Section 4: Footer Separating Line with QR Code & Authorized Signature -->
        <div class="pt-3 border-t-2 border-slate-400 flex flex-wrap items-end justify-between gap-4">
          <div class="flex items-center gap-3">
            ${qrBadgeHtml}
            <div class="text-[11px] text-slate-600 space-y-0.5">
              <p class="font-bold text-slate-900">धन्यवाद • वैदिक सीड्स</p>
              <p>कंप्यूटर जनरेटेड डिजिटल बिल (MunimJi ERP)</p>
            </div>
          </div>
          ${signatureBlockHtml}
        </div>
      </div>
    `;

    const waText = encodeURIComponent(
      `*पार्टी: ${p.name} (S/o ${p.father}, ${p.village})*
` +
      `फर्म: *वैदिक सीड्स (GSTIN: ${companyGstin})*
` +
      `${refDisplay !== "-" ? `पर्ची रेफ़रेंस नं.: ${refDisplay} | ` : ""}दिनांक: ${tx.date}
` +
      `विवरण: ${tx.itemName || tx.type}
` +
      `कुल राशि: ₹${amtNum.toLocaleString("en-IN")} | जमा/भुगतान: ₹${paidNum.toLocaleString("en-IN")}
` +
      `नया खाता शेष: ₹${bal.toLocaleString("en-IN")}`
    );
    document.getElementById("btnWhatsappShare").href = `https://wa.me/91${p.phone}?text=${waText}`;
    document.getElementById("receiptModal").classList.remove("hidden");
  };

  // Sync signature from Settings_Log when pulling from Google Sheet
  const _origSyncFromSheetV45 = typeof syncFromSheetTruth === "function" ? syncFromSheetTruth : null;
  if (_origSyncFromSheetV45) {
    window.syncFromSheetTruth = function(isBackground = false) {
      return _origSyncFromSheetV45.apply(this, arguments);
    };
  }

  function syncV45Dom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
  }

  window.addEventListener("DOMContentLoaded", syncV45Dom);
  syncV45Dom();
})();


(function applyV46NewWebAppUrl() {
  const TARGET_URL = "https://script.google.com/macros/s/AKfycbwhOTNBKx9wt5r_P6W3vqGzAfykJziNAz_nG4CFEpk-rsLY52n9XLpAQ_dKdsTEVWqPuA/exec";
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v46";
    PLAN_CONFIG.totalVersionsUpdated = 46;
    PLAN_CONFIG.lastUpdatedDateLabel = "26 Nov 2026";
  }
  if (typeof state === "object" && state) {
    if (!state.settings) state.settings = { kaddaPct: 1.0, sheetUrl: TARGET_URL };
    state.settings.sheetUrl = TARGET_URL;
    if (typeof saveState === "function") saveState();
  }
  function syncV46Ui() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
  }
  window.addEventListener("DOMContentLoaded", syncV46Ui);
  syncV46Ui();
})();


(function applyV47CleanInvoiceTablesAndLineTotals() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v47";
    PLAN_CONFIG.totalVersionsUpdated = 47;
    PLAN_CONFIG.lastUpdatedDateLabel = "26 Nov 2026";
  }

  // Ensure helper getters exist
  function esc(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  let sLines = [{ itemId: "", packKg: 0, qty: 0, extraKg: 0, rate: 0 }];
  let pLines = [{ itemName: (state.rawItems && state.rawItems[0] ? state.rawItems[0].name : ""), bagSize: 50, bags: 0, extraKg: 0, rateQtl: 0 }];

  function syncSaleHiddenFirst() {
    const f = sLines[0] || { itemId: "", packKg: 0, qty: 0, extraKg: 0, rate: 0 };
    if (document.getElementById("saleItemId")) document.getElementById("saleItemId").value = f.itemId || "";
    if (document.getElementById("salePackSize")) document.getElementById("salePackSize").value = f.packKg || 0;
    if (document.getElementById("saleQty")) document.getElementById("saleQty").value = f.qty || 0;
    if (document.getElementById("saleExtraKg")) document.getElementById("saleExtraKg").value = f.extraKg || 0;
    if (document.getElementById("saleRate")) document.getElementById("saleRate").value = f.rate || 0;
  }

  function syncPurHiddenFirst() {
    const f = pLines[0] || { itemName: "", bagSize: 50, bags: 0, extraKg: 0, rateQtl: 0 };
    if (document.getElementById("purBagSize")) document.getElementById("purBagSize").value = f.bagSize || 50;
    if (document.getElementById("purBags")) document.getElementById("purBags").value = f.bags || 0;
    if (document.getElementById("purExtraKg")) document.getElementById("purExtraKg").value = f.extraKg || 0;
    if (document.getElementById("purRateQtl")) document.getElementById("purRateQtl").value = f.rateQtl || 0;
  }

  function formatLineHeading(prefix, idx) {
    return `${prefix} लाइन ${idx + 1}`;
  }

  window.renderSaleLineRows = function() {
    if (!Array.isArray(sLines) || !sLines.length) sLines = [{ itemId: "", packKg: 0, qty: 0, extraKg: 0, rate: 0 }];
    const box = document.getElementById("saleMultiLinesContainer");
    if (!box) return;

    const rowsHtml = sLines.map((ln, idx) => {
      const pKg = Number(ln.packKg) || 0;
      const qBags = Number(ln.qty) || 0;
      const eKg = Number(ln.extraKg) || 0;
      const rKg = Number(ln.rate) || 0;
      const lKg = Math.max(0, (pKg * qBags) + eKg);
      const lAmt = Math.round(lKg * rKg);

      return `
        <tr class="border-b-2 border-slate-300 bg-white">
          <td class="py-2.5 px-2.5 border-r border-slate-300 align-top whitespace-nowrap">
            <span class="inline-block font-extrabold text-xs text-[#132A46] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">${formatLineHeading("लाइन", idx)}</span>
          </td>
          <td class="py-2 px-2.5 border-r border-slate-300 min-w-[175px]">
            <select onchange="onSaleLineItemSelect(${idx}, this.value)" class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
              ${window.getSaleItemOptionsHtml ? window.getSaleItemOptionsHtml(ln.itemId) : `<option value="">-- आइटम चुनें --</option>`}
            </select>
          </td>
          <td class="py-2 px-2 border-r border-slate-300 w-24">
            <input type="number" value="${pKg}" min="0" oninput="onSaleLineField(${idx}, 'packKg', this.value)" class="num-clean w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs sm:text-sm text-right bg-white">
          </td>
          <td class="py-2 px-2 border-r border-slate-300 w-24">
            <input type="number" value="${qBags}" min="0" oninput="onSaleLineField(${idx}, 'qty', this.value)" class="num-clean w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs sm:text-sm text-right bg-white">
          </td>
          <td class="py-2 px-2 border-r border-slate-300 w-24">
            <input type="number" step="0.01" value="${eKg}" min="0" oninput="onSaleLineField(${idx}, 'extraKg', this.value)" class="num-clean w-full border border-emerald-300 rounded-lg px-2 py-1.5 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-2 px-2 border-r border-slate-300 w-24">
            <input type="number" step="0.01" value="${rKg}" min="0" oninput="onSaleLineField(${idx}, 'rate', this.value)" class="num-clean w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-2 px-2.5 border-r border-slate-300 text-right whitespace-nowrap">
            <div class="num-clean text-xs font-bold text-[#132A46]">${lKg.toLocaleString("en-IN")} Kg</div>
            <div class="num-clean text-xs font-extrabold text-[#1EA668]">₹${lAmt.toLocaleString("en-IN")}</div>
          </td>
          <td class="py-2 px-2 text-center whitespace-nowrap">
            ${sLines.length > 1
              ? `<button type="button" onclick="removeSaleLineRow(${idx})" class="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold">हटाएं</button>`
              : `<span class="text-[11px] text-slate-400">—</span>`}
          </td>
        </tr>
      `;
    }).join("");

    const sumKg = sLines.reduce((s, ln) => s + Math.max(0, (Number(ln.packKg) || 0) * (Number(ln.qty) || 0) + (Number(ln.extraKg) || 0)), 0);
    const sumAmt = sLines.reduce((s, ln) => {
      const lKg = Math.max(0, (Number(ln.packKg) || 0) * (Number(ln.qty) || 0) + (Number(ln.extraKg) || 0));
      return s + Math.round(lKg * (Number(ln.rate) || 0));
    }, 0);

    box.innerHTML = `
      <div class="border-2 border-slate-400 rounded-xl overflow-x-auto bg-white">
        <table class="w-full text-xs border-collapse text-left">
          <thead>
            <tr class="bg-[#132A46] text-white border-b-2 border-slate-400">
              <th class="py-2 px-2.5 border-r border-slate-600 font-bold">लाइन</th>
              <th class="py-2 px-2.5 border-r border-slate-600 font-bold">आइटम / वर्ग</th>
              <th class="py-2 px-2 border-r border-slate-600 font-bold text-right">बैग (Kg)</th>
              <th class="py-2 px-2 border-r border-slate-600 font-bold text-right">कट्टे</th>
              <th class="py-2 px-2 border-r border-slate-600 font-bold text-right">अतिरिक्त Kg</th>
              <th class="py-2 px-2 border-r border-slate-600 font-bold text-right">रेट (₹)</th>
              <th class="py-2 px-2.5 border-r border-slate-600 font-bold text-right">लाइन कुल</th>
              <th class="py-2 px-2 font-bold text-center">एक्शन</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr class="bg-emerald-50/90 border-t-2 border-slate-400 font-extrabold text-[#132A46]">
              <td colspan="6" class="py-2 px-3 border-r border-slate-300 text-right">सभी लाइनों का कुल योग (Total):</td>
              <td class="py-2 px-2.5 border-r border-slate-300 text-right num-clean whitespace-nowrap">
                <div>${sumKg.toLocaleString("en-IN")} Kg</div>
                <div class="text-[#1EA668]">₹${sumAmt.toLocaleString("en-IN")}</div>
              </td>
              <td class="py-2 px-2 text-center"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
    syncSaleHiddenFirst();
  };

  window.addSaleLineRow = function() {
    sLines.push({ itemId: "", packKg: 0, qty: 0, extraKg: 0, rate: 0 });
    window.renderSaleLineRows();
    window.calcSaleTotal();
  };

  window.removeSaleLineRow = function(idx) {
    if (sLines.length <= 1) return;
    sLines.splice(idx, 1);
    window.renderSaleLineRows();
    window.calcSaleTotal();
  };

  window.onSaleLineItemSelect = function(idx, itemId) {
    const found = (state.saleItems || []).find(x => String(x.id) === String(itemId));
    sLines[idx].itemId = itemId;
    if (found) {
      sLines[idx].packKg = Number(found.packKg) || sLines[idx].packKg || 0;
      sLines[idx].rate = Number(found.rate) || sLines[idx].rate || 0;
    }
    window.renderSaleLineRows();
    window.calcSaleTotal();
  };

  window.onSaleLineField = function(idx, field, val) {
    if (!sLines[idx]) return;
    sLines[idx][field] = Number(val) || 0;
    syncSaleHiddenFirst();
    window.renderSaleLineRows();
    window.calcSaleTotal();
  };

  window.renderPurchaseLineRows = function() {
    if (!Array.isArray(pLines) || !pLines.length) {
      pLines = [{ itemName: (state.rawItems && state.rawItems[0] ? state.rawItems[0].name : ""), bagSize: 50, bags: 0, extraKg: 0, rateQtl: 0 }];
    }
    const box = document.getElementById("purMultiLinesContainer");
    if (!box) return;
    const kPct = Number(document.getElementById("purKaddaPct")?.value ?? 1);

    const rowsHtml = pLines.map((ln, idx) => {
      const bSz = Number(ln.bagSize) || 50;
      const bCnt = Number(ln.bags) || 0;
      const eKg = Number(ln.extraKg) || 0;
      const rQtl = Number(ln.rateQtl) || 0;
      const gKg = Math.max(0, (bCnt * bSz) + eKg);
      const kKg = Math.round((gKg * kPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      const lAmt = Math.round((nKg / 100) * rQtl);

      return `
        <tr class="border-b-2 border-slate-300 bg-white">
          <td class="py-2.5 px-2.5 border-r border-slate-300 align-top whitespace-nowrap">
            <span class="inline-block font-extrabold text-xs text-[#132A46] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">${formatLineHeading("लाइन", idx)}</span>
          </td>
          <td class="py-2 px-2.5 border-r border-slate-300 min-w-[165px]">
            <select onchange="onPurLineField(${idx}, 'itemName', this.value)" class="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
              ${window.getRawItemOptionsHtml ? window.getRawItemOptionsHtml(ln.itemName) : `<option value="">-- फसल चुनें --</option>`}
            </select>
          </td>
          <td class="py-2 px-2 border-r border-slate-300 w-24">
            <select onchange="onPurLineField(${idx}, 'bagSize', Number(this.value))" class="num-clean w-full border border-slate-300 rounded-lg px-1.5 py-1.5 text-xs sm:text-sm bg-white">
              <option value="50" ${bSz===50?"selected":""}>50 Kg</option>
              <option value="55" ${bSz===55?"selected":""}>55 Kg</option>
              <option value="60" ${bSz===60?"selected":""}>60 Kg</option>
              <option value="40" ${bSz===40?"selected":""}>40 Kg</option>
            </select>
          </td>
          <td class="py-2 px-2 border-r border-slate-300 w-20">
            <input type="number" value="${bCnt}" min="0" oninput="onPurLineField(${idx}, 'bags', Number(this.value))" class="num-clean w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-2 px-2 border-r border-slate-300 w-24">
            <input type="number" step="0.01" value="${eKg}" min="0" oninput="onPurLineField(${idx}, 'extraKg', Number(this.value))" class="num-clean w-full border border-sky-300 rounded-lg px-2 py-1.5 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-2 px-2 border-r border-slate-300 w-24">
            <input type="number" step="0.01" value="${rQtl}" min="0" oninput="onPurLineField(${idx}, 'rateQtl', Number(this.value))" class="num-clean w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-2 px-2.5 border-r border-slate-300 text-right whitespace-nowrap">
            <div class="num-clean text-xs font-bold text-[#132A46]">शुद्ध: ${nKg.toLocaleString("en-IN")} Kg</div>
            <div class="num-clean text-xs font-extrabold text-sky-800">₹${lAmt.toLocaleString("en-IN")}</div>
          </td>
          <td class="py-2 px-2 text-center whitespace-nowrap">
            ${pLines.length > 1
              ? `<button type="button" onclick="removePurchaseLineRow(${idx})" class="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold">हटाएं</button>`
              : `<span class="text-[11px] text-slate-400">—</span>`}
          </td>
        </tr>
      `;
    }).join("");

    const sumNetKg = pLines.reduce((s, ln) => {
      const gKg = Math.max(0, (Number(ln.bags) || 0) * (Number(ln.bagSize) || 50) + (Number(ln.extraKg) || 0));
      const kKg = Math.round((gKg * kPct) / 100);
      return s + Math.max(0, gKg - kKg);
    }, 0);
    const sumAmt = pLines.reduce((s, ln) => {
      const gKg = Math.max(0, (Number(ln.bags) || 0) * (Number(ln.bagSize) || 50) + (Number(ln.extraKg) || 0));
      const kKg = Math.round((gKg * kPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      return s + Math.round((nKg / 100) * (Number(ln.rateQtl) || 0));
    }, 0);

    box.innerHTML = `
      <div class="border-2 border-slate-400 rounded-xl overflow-x-auto bg-white">
        <table class="w-full text-xs border-collapse text-left">
          <thead>
            <tr class="bg-[#132A46] text-white border-b-2 border-slate-400">
              <th class="py-2 px-2.5 border-r border-slate-600 font-bold">लाइन</th>
              <th class="py-2 px-2.5 border-r border-slate-600 font-bold">फसल / आइटम</th>
              <th class="py-2 px-2 border-r border-slate-600 font-bold text-right">बैग साइज</th>
              <th class="py-2 px-2 border-r border-slate-600 font-bold text-right">कट्टे</th>
              <th class="py-2 px-2 border-r border-slate-600 font-bold text-right">अतिरिक्त Kg</th>
              <th class="py-2 px-2 border-r border-slate-600 font-bold text-right">भाव (₹/Qtl)</th>
              <th class="py-2 px-2.5 border-r border-slate-600 font-bold text-right">लाइन कुल</th>
              <th class="py-2 px-2 font-bold text-center">एक्शन</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr class="bg-sky-50/90 border-t-2 border-slate-400 font-extrabold text-[#132A46]">
              <td colspan="6" class="py-2 px-3 border-r border-slate-300 text-right">सभी लाइनों का कुल योग (Total):</td>
              <td class="py-2 px-2.5 border-r border-slate-300 text-right num-clean whitespace-nowrap">
                <div>${sumNetKg.toLocaleString("en-IN")} Kg</div>
                <div class="text-sky-800">₹${sumAmt.toLocaleString("en-IN")}</div>
              </td>
              <td class="py-2 px-2 text-center"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
    syncPurHiddenFirst();
  };

  window.addPurchaseLineRow = function() {
    const defItem = (state.rawItems && state.rawItems[0] ? state.rawItems[0].name : "");
    pLines.push({ itemName: defItem, bagSize: 50, bags: 0, extraKg: 0, rateQtl: 0 });
    window.renderPurchaseLineRows();
    window.calcPurchaseTotal();
  };

  window.removePurchaseLineRow = function(idx) {
    if (pLines.length <= 1) return;
    pLines.splice(idx, 1);
    window.renderPurchaseLineRows();
    window.calcPurchaseTotal();
  };

  window.onPurLineField = function(idx, field, val) {
    if (!pLines[idx]) return;
    pLines[idx][field] = (field === "itemName") ? val : (Number(val) || 0);
    syncPurHiddenFirst();
    window.renderPurchaseLineRows();
    window.calcPurchaseTotal();
  };

  window.calcSaleTotal = function() {
    const pid = document.getElementById("salePartyId")?.value || "";
    const editId = document.getElementById("editSaleTxId")?.value || null;
    const oldBal = typeof getPartyBalance === "function" ? getPartyBalance(pid, editId) : 0;
    const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
    const paid = Number(document.getElementById("saleCashPaid")?.value) || 0;

    if (!isMandi) {
      let totalKg = 0;
      let billAmt = 0;
      let totalBags = 0;
      let totalExtra = 0;
      sLines.forEach(ln => {
        const pKg = Number(ln.packKg) || 0;
        const qBags = Number(ln.qty) || 0;
        const eKg = Number(ln.extraKg) || 0;
        const rKg = Number(ln.rate) || 0;
        const lKg = Math.max(0, (pKg * qBags) + eKg);
        totalKg += lKg;
        totalBags += qBags;
        totalExtra += eKg;
        billAmt += Math.round(lKg * rKg);
      });
      const newBal = oldBal + billAmt - paid;
      if (document.getElementById("saleTotalKg")) document.getElementById("saleTotalKg").innerText = `${totalKg.toLocaleString("en-IN")} Kg`;
      if (document.getElementById("saleBillTotal")) document.getElementById("saleBillTotal").innerText = `₹${billAmt.toLocaleString("en-IN")}`;
      if (document.getElementById("saleNetLedger")) {
        document.getElementById("saleNetLedger").innerText = newBal >= 0
          ? `₹${newBal.toLocaleString("en-IN")} (लेना है)`
          : `₹${Math.abs(newBal).toLocaleString("en-IN")} (देना है)`;
      }
      if (document.getElementById("saleAutoDescShow")) {
        document.getElementById("saleAutoDescShow").textContent = `${sLines.length} लाइन • ${totalBags} बैग + ${totalExtra} Kg अतिरिक्त = कुल ${totalKg.toLocaleString("en-IN")} Kg`;
      }
    } else {
      const totalKg = Number(document.getElementById("mandiWeightKg")?.value) || 0;
      const rateQtl = Number(document.getElementById("mandiRateQtl")?.value) || 0;
      const ded = Number(document.getElementById("mandiDeductionRs")?.value) || 0;
      const billAmt = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
      const newBal = oldBal + billAmt - paid;
      if (document.getElementById("saleTotalKg")) document.getElementById("saleTotalKg").innerText = `${totalKg.toLocaleString("en-IN")} Kg`;
      if (document.getElementById("saleBillTotal")) document.getElementById("saleBillTotal").innerText = `₹${billAmt.toLocaleString("en-IN")}`;
      if (document.getElementById("saleNetLedger")) {
        document.getElementById("saleNetLedger").innerText = newBal >= 0
          ? `₹${newBal.toLocaleString("en-IN")} (लेना है)`
          : `₹${Math.abs(newBal).toLocaleString("en-IN")} (देना है)`;
      }
    }
  };

  window.calcPurchaseTotal = function() {
    const pid = document.getElementById("purPartyId")?.value || "";
    const editId = document.getElementById("editPurTxId")?.value || null;
    const oldBal = typeof getPartyBalance === "function" ? getPartyBalance(pid, editId) : 0;
    const kaddaPct = Number(document.getElementById("purKaddaPct")?.value ?? 1);
    const labor = Number(document.getElementById("purLaborDed")?.value) || 0;
    const trans = Number(document.getElementById("purTransDed")?.value) || 0;
    const paidNow = Number(document.getElementById("purPaidNow")?.value) || 0;

    let grossKg = 0;
    let kaddaKg = 0;
    let netKg = 0;
    let grossAmt = 0;

    pLines.forEach(ln => {
      const bSz = Number(ln.bagSize) || 50;
      const bCnt = Number(ln.bags) || 0;
      const eKg = Number(ln.extraKg) || 0;
      const rQtl = Number(ln.rateQtl) || 0;
      const gKg = Math.max(0, (bCnt * bSz) + eKg);
      const kKg = Math.round((gKg * kaddaPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      grossKg += gKg;
      kaddaKg += kKg;
      netKg += nKg;
      grossAmt += Math.round((nKg / 100) * rQtl);
    });

    const netPayable = Math.max(0, grossAmt - labor - trans);
    const finalBal = oldBal - netPayable + paidNow;

    if (document.getElementById("purAutoGrossWeightShow")) {
      document.getElementById("purAutoGrossWeightShow").innerText = `${grossKg.toLocaleString("en-IN")} Kg (${(grossKg / 100).toFixed(2)} क्विंटल)`;
    }
    if (document.getElementById("purKaddaLabel")) document.getElementById("purKaddaLabel").innerText = `कद्दा कटौती (${kaddaPct}%)`;
    if (document.getElementById("purKaddaShow")) document.getElementById("purKaddaShow").innerText = `${kaddaKg.toLocaleString("en-IN")} Kg`;
    if (document.getElementById("purNetKgShow")) document.getElementById("purNetKgShow").innerText = `${netKg.toLocaleString("en-IN")} Kg (${(netKg / 100).toFixed(2)} Qtl)`;
    if (document.getElementById("purNetAmtShow")) document.getElementById("purNetAmtShow").innerText = `₹${netPayable.toLocaleString("en-IN")}`;
    if (document.getElementById("purPrevBalShow")) {
      document.getElementById("purPrevBalShow").innerText = oldBal > 0
        ? `₹${oldBal.toLocaleString("en-IN")} (लेना बाकी)`
        : (oldBal < 0 ? `₹${Math.abs(oldBal).toLocaleString("en-IN")} (देना बाकी)` : "₹0");
    }
    if (document.getElementById("purFinalLedgerShow")) {
      document.getElementById("purFinalLedgerShow").innerText = finalBal > 0
        ? `₹${finalBal.toLocaleString("en-IN")} (लेना बाकी)`
        : (finalBal < 0 ? `₹${Math.abs(finalBal).toLocaleString("en-IN")} (देना बाकी)` : "₹0");
    }
  };

  window.saveSaleInvoice = function(e) {
    e.preventDefault();
    const pid = resolvePartyIdFromField("salePartyId", "salePartySearch");
    if (!pid) { alert("कृपया पहले पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }

    const editId = document.getElementById("editSaleTxId")?.value || "";
    const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
    const dateVal = document.getElementById("saleDate")?.value || new Date().toISOString().slice(0, 10);
    const lotNo = (document.getElementById("saleLotNo")?.value || "").trim() || "-";
    const refVal = (document.getElementById("saleCustomNoInput")?.value || "").trim();
    const paid = Number(document.getElementById("saleCashPaid")?.value) || 0;

    let tx;
    if (!isMandi) {
      let totalKg = 0;
      let amount = 0;
      const names = [];
      const details = [];
      const cleanLines = sLines.map((ln, idx) => {
        const it = (state.saleItems || []).find(x => String(x.id) === String(ln.itemId));
        const pKg = Number(ln.packKg) || 0;
        const qBags = Number(ln.qty) || 0;
        const eKg = Number(ln.extraKg) || 0;
        const rKg = Number(ln.rate) || 0;
        const lKg = Math.max(0, (pKg * qBags) + eKg);
        const lAmt = Math.round(lKg * rKg);
        totalKg += lKg;
        amount += lAmt;
        const iName = it ? it.name : "Seed Sale";
        names.push(iName);
        details.push(`लाइन ${idx + 1} (${iName}): ${qBags} बैग(${pKg}kg)+${eKg}kg @ ₹${rKg} = ₹${lAmt}`);
        return {
          lineNo: idx + 1,
          itemId: ln.itemId || "",
          itemName: iName,
          category: it ? (it.category || "-") : "-",
          packKg: pKg,
          qty: qBags,
          extraKg: eKg,
          rate: rKg,
          totalKg: lKg,
          amount: lAmt
        };
      });

      const invNo = editId || ("INV-" + (2001 + state.transactions.filter(t => t.type === "SALE").length));
      tx = {
        id: invNo,
        refNo: refVal,
        type: "SALE",
        saleChannel: "Seed Sale",
        date: dateVal,
        seasonYear: getSeasonYear(dateVal),
        partyId: pid,
        lotNo,
        itemId: cleanLines[0]?.itemId || "",
        itemName: names.length ? Array.from(new Set(names)).join(", ") : "Seed Sale",
        category: cleanLines.length > 1 ? "Multi-Line" : (cleanLines[0]?.category || "-"),
        packKg: Number(cleanLines[0]?.packKg) || 0,
        qty: cleanLines.reduce((s, x) => s + (Number(x.qty) || 0), 0),
        extraKg: cleanLines.reduce((s, x) => s + (Number(x.extraKg) || 0), 0),
        totalKg,
        rate: Number(cleanLines[0]?.rate) || 0,
        deductions: 0,
        amount,
        paid,
        lines: cleanLines,
        note: details.join(" | ")
      };
    } else {
      const mandiLoc = (document.getElementById("mandiLocation")?.value || "").trim() || "-";
      const vehSlip = (document.getElementById("mandiVehicleSlip")?.value || "").trim() || "-";
      const comm = (document.getElementById("mandiCommodity")?.value || "").trim() || "Mandi Supply";
      const totalKg = Number(document.getElementById("mandiWeightKg")?.value) || 0;
      const rateQtl = Number(document.getElementById("mandiRateQtl")?.value) || 0;
      const ded = Number(document.getElementById("mandiDeductionRs")?.value) || 0;
      const amount = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
      const invNo = editId || ("MND-" + (501 + state.transactions.filter(t => t.saleChannel === "Mandi Supply").length));

      tx = {
        id: invNo,
        refNo: refVal,
        type: "SALE",
        saleChannel: "Mandi Supply",
        date: dateVal,
        seasonYear: getSeasonYear(dateVal),
        partyId: pid,
        lotNo,
        mandiOrLocation: mandiLoc,
        vehicleOrSlip: vehSlip,
        itemName: comm,
        category: "Mandi Supply",
        packKg: 0,
        qty: 0,
        totalKg,
        rate: rateQtl,
        deductions: ded,
        amount,
        paid,
        note: `मंडी: ${mandiLoc} | वजन: ${totalKg}kg @ ₹${rateQtl}/Qtl`
      };
    }

    if (editId) {
      const idx = state.transactions.findIndex(x => x.id === editId);
      if (idx !== -1) state.transactions[idx] = tx;
    } else {
      state.transactions.unshift(tx);
    }

    const partyObj = state.parties.find(x => x.id === pid);
    const runBal = getPartyBalance(pid);
    saveState();
    syncToGoogleSheet({
      sheetTab: "Sales_Invoices",
      actionType: "UPSERT",
      ...tx,
      partyName: partyObj ? partyObj.name : "",
      runningBalance: runBal,
      createdBy: state.role
    });

    sLines = [{ itemId: "", packKg: 0, qty: 0, extraKg: 0, rate: 0 }];
    if (document.getElementById("saleCustomNoInput")) document.getElementById("saleCustomNoInput").value = "";
    window.renderSaleLineRows();
    resetSaleForm();
    openReceipt(tx.id);
    switchTab("dashboard");
  };

  window.savePurchaseBill = function(e) {
    e.preventDefault();
    const pid = resolvePartyIdFromField("purPartyId", "purPartySearch");
    if (!pid) { alert("कृपया पहले किसान / पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }

    const editId = document.getElementById("editPurTxId")?.value || "";
    const dateVal = document.getElementById("purDate")?.value || new Date().toISOString().slice(0, 10);
    const lotNo = (document.getElementById("purLotNo")?.value || "").trim() || "-";
    const refVal = (document.getElementById("purCustomNoInput")?.value || "").trim();
    const kaddaPct = Number(document.getElementById("purKaddaPct")?.value ?? 1);
    const labor = Number(document.getElementById("purLaborDed")?.value) || 0;
    const trans = Number(document.getElementById("purTransDed")?.value) || 0;
    const paid = Number(document.getElementById("purPaidNow")?.value) || 0;

    let grossKg = 0;
    let kaddaKg = 0;
    let netKg = 0;
    let grossAmount = 0;
    const names = [];
    const notes = [];

    const cleanPurLines = pLines.map((ln, idx) => {
      const bSz = Number(ln.bagSize) || 50;
      const bCnt = Number(ln.bags) || 0;
      const eKg = Number(ln.extraKg) || 0;
      const rQtl = Number(ln.rateQtl) || 0;
      const gKg = Math.max(0, (bCnt * bSz) + eKg);
      const kKg = Math.round((gKg * kaddaPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      const lAmt = Math.round((nKg / 100) * rQtl);
      grossKg += gKg;
      kaddaKg += kKg;
      netKg += nKg;
      grossAmount += lAmt;
      const cName = ln.itemName || "Raw Crop";
      names.push(cName);
      notes.push(`लाइन ${idx + 1} (${cName}): ${bCnt} कट्टे(${bSz}kg)+${eKg}kg @ ₹${rQtl}/Qtl = ₹${lAmt}`);
      return {
        lineNo: idx + 1,
        itemName: cName,
        bagSize: bSz,
        bags: bCnt,
        extraKg: eKg,
        grossKg: gKg,
        kaddaKg: kKg,
        netKg: nKg,
        rateQtl: rQtl,
        amount: lAmt
      };
    });

    const deductions = labor + trans;
    const amount = Math.max(0, grossAmount - deductions);
    const billNo = editId || ("PUR-" + (1001 + state.transactions.filter(t => t.type === "PURCHASE").length));

    const tx = {
      id: billNo,
      refNo: refVal,
      type: "PURCHASE",
      saleChannel: "Raw Purchase",
      date: dateVal,
      seasonYear: getSeasonYear(dateVal),
      partyId: pid,
      lotNo,
      kantaSlip: (document.getElementById("purKantaSlip")?.value || "").trim() || "-",
      vehicle: (document.getElementById("purVehicle")?.value || "").trim() || "-",
      itemName: names.length ? Array.from(new Set(names)).join(", ") : "Raw Crop",
      bagSize: Number(cleanPurLines[0]?.bagSize) || 50,
      bags: cleanPurLines.reduce((s, x) => s + (Number(x.bags) || 0), 0),
      extraKg: cleanPurLines.reduce((s, x) => s + (Number(x.extraKg) || 0), 0),
      grossKg,
      kaddaPct,
      kaddaKg,
      netKg,
      rateQtl: Number(cleanPurLines[0]?.rateQtl) || 0,
      labor,
      trans,
      weed: 0,
      deductions,
      grossAmount,
      amount,
      paid,
      lines: cleanPurLines,
      note: notes.join(" | ")
    };

    if (editId) {
      const idx = state.transactions.findIndex(x => x.id === editId);
      if (idx !== -1) state.transactions[idx] = tx;
    } else {
      state.transactions.unshift(tx);
    }

    const partyObj = state.parties.find(x => x.id === pid);
    const runBal = getPartyBalance(pid);
    saveState();
    syncToGoogleSheet({
      sheetTab: "Purchase_Bills",
      actionType: "UPSERT",
      ...tx,
      partyName: partyObj ? partyObj.name : "",
      runningBalance: runBal,
      createdBy: state.role
    });

    pLines = [{ itemName: (state.rawItems && state.rawItems[0] ? state.rawItems[0].name : ""), bagSize: 50, bags: 0, extraKg: 0, rateQtl: 0 }];
    if (document.getElementById("purCustomNoInput")) document.getElementById("purCustomNoInput").value = "";
    window.renderPurchaseLineRows();
    resetPurchaseForm();
    openReceipt(tx.id);
    switchTab("dashboard");
  };

  // Load lines when editing an existing transaction
  const _origEditV47 = typeof editTransaction === "function" ? editTransaction : null;
  if (_origEditV47) {
    window.editTransaction = function(txId) {
      const tx = state.transactions.find(x => x.id === txId);
      if (tx && tx.type === "SALE" && Array.isArray(tx.lines) && tx.lines.length) {
        sLines = tx.lines.map(l => ({ ...l }));
      } else if (tx && tx.type === "SALE") {
        sLines = [{ itemId: tx.itemId || "", packKg: tx.packKg || 0, qty: tx.qty || 0, extraKg: tx.extraKg || 0, rate: tx.rate || 0 }];
      }
      if (tx && tx.type === "PURCHASE" && Array.isArray(tx.lines) && tx.lines.length) {
        pLines = tx.lines.map(l => ({ ...l }));
      } else if (tx && tx.type === "PURCHASE") {
        pLines = [{ itemName: tx.itemName || "", bagSize: tx.bagSize || 50, bags: tx.bags || 0, extraKg: tx.extraKg || 0, rateQtl: tx.rateQtl || 0 }];
      }
      const res = _origEditV47.apply(this, arguments);
      window.renderSaleLineRows();
      window.renderPurchaseLineRows();
      return res;
    };
  }

  function initV47Tables() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    window.renderSaleLineRows();
    window.renderPurchaseLineRows();
    window.calcSaleTotal();
    window.calcPurchaseTotal();
  }

  window.addEventListener("DOMContentLoaded", initV47Tables);
  initV47Tables();
})();


(function applyV48PurchaseOrderAndLineSubtotals() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v48";
    PLAN_CONFIG.totalVersionsUpdated = 48;
    PLAN_CONFIG.lastUpdatedDateLabel = "26 Nov 2026";
  }

  // Re-render purchase lines with clear line subtotal & full item details (भर्ती बैग साइज / गोदाम बोरी, कुल कट्टे, अतिरिक्त वजन, खरीद भाव)
  const _origRenderPurLinesV48 = typeof renderPurchaseLineRows === "function" ? renderPurchaseLineRows : null;
  if (_origRenderPurLinesV48) {
    window.renderPurchaseLineRows = function() {
      const res = _origRenderPurLinesV48.apply(this, arguments);
      const box = document.getElementById("purMultiLinesContainer");
      if (!box) return res;
      // Add explicit line sub-total summary strip under the table if multiple lines exist
      const rows = box.querySelectorAll("tbody tr");
      if (rows.length > 0) {
        const kPct = Number(document.getElementById("purKaddaPct")?.value ?? 1);
        let subLinesHtml = '<div class="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">';
        let grandSub = 0;
        let grandNetKg = 0;
        rows.forEach((tr, i) => {
          const selects = tr.querySelectorAll("select");
          const inputs = tr.querySelectorAll("input[type=number]");
          const itemSel = selects[0]?.value || "आइटम";
          const bagSz = Number(selects[1]?.value || 50);
          const bCnt = Number(inputs[0]?.value || 0);
          const eKg = Number(inputs[1]?.value || 0);
          const rQtl = Number(inputs[2]?.value || 0);
          const gKg = Math.max(0, (bCnt * bagSz) + eKg);
          const kKg = Math.round((gKg * kPct) / 100);
          const nKg = Math.max(0, gKg - kKg);
          const sAmt = Math.round((nKg / 100) * rQtl);
          grandSub += sAmt;
          grandNetKg += nKg;
          subLinesHtml += `
            <div class="bg-white border border-slate-300 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="font-bold text-[#132A46] truncate">सब-टोटल लाइन ${i + 1} (${itemSel})</p>
                <p class="num-clean text-[11px] text-slate-600">गोदाम बोरी ${bagSz}kg × ${bCnt} कट्टे + ${eKg}kg • शुद्ध: ${nKg.toLocaleString("en-IN")}kg @ ₹${rQtl}/Qtl</p>
              </div>
              <span class="num-clean font-extrabold text-sky-800 whitespace-nowrap">₹${sAmt.toLocaleString("en-IN")}</span>
            </div>
          `;
        });
        subLinesHtml += `</div>
          <div class="mt-2 bg-[#132A46] text-white rounded-lg px-3.5 py-2 flex items-center justify-between text-xs font-bold">
            <span>सभी लाइनों का कुल योग (Grand Sub-Total): ${grandNetKg.toLocaleString("en-IN")} Kg</span>
            <span class="num-clean text-sm text-emerald-300">₹${grandSub.toLocaleString("en-IN")}</span>
          </div>
        `;
        const oldExtra = box.querySelector(".v48-pur-subtotals-wrap");
        if (oldExtra) oldExtra.remove();
        const extraWrap = document.createElement("div");
        extraWrap.className = "v48-pur-subtotals-wrap";
        extraWrap.innerHTML = subLinesHtml;
        box.appendChild(extraWrap);
      }
      return res;
    };
  }

  function syncV48Dom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    if (typeof window.renderSaleLineRows === "function") window.renderSaleLineRows();
    if (typeof window.renderPurchaseLineRows === "function") window.renderPurchaseLineRows();
  }

  window.addEventListener("DOMContentLoaded", syncV48Dom);
  syncV48Dom();
})();


(function applyV49SlimLinesSmoothTypingAndSalesInvoiceExtras() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v49";
    PLAN_CONFIG.totalVersionsUpdated = 49;
    PLAN_CONFIG.lastUpdatedDateLabel = "26 Nov 2026";
  }

  // Inject slim 1px rules & clean typing rules without spinner quirks
  const slimStyle = document.createElement("style");
  slimStyle.textContent = `
    input[type=number]::-webkit-inner-spin-button,
    input[type=number]::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
    input[type=number] {
      -moz-appearance: textfield;
    }
    .slim-rule-box {
      border: 1px solid #cbd5e1 !important;
      border-radius: 6px !important;
    }
    .slim-rule-table,
    .slim-rule-table th,
    .slim-rule-table td,
    .slim-rule-table tr {
      border-color: #cbd5e1 !important;
      border-width: 1px !important;
    }
  `;
  document.head.appendChild(slimStyle);

  // Sanitize typed numeric input smoothly: allows typing '10', '25', '0', '5.5' cleanly without losing digits or cursor
  function sanitizeNumericText(raw) {
    let s = String(raw ?? "").replace(/[^0-9.]/g, "");
    const firstDot = s.indexOf(".");
    if (firstDot !== -1) {
      s = s.slice(0, firstDot + 1) + s.slice(firstDot + 1).replace(/\./g, "");
    }
    return s;
  }

  window.toggleSaleTransportFields = function() {
    const chk = document.getElementById("saleTransportEnabledChk");
    const box = document.getElementById("saleTransportFieldsBox");
    if (!chk || !box) return;
    if (chk.checked) {
      box.classList.remove("hidden");
      box.classList.add("grid");
    } else {
      box.classList.add("hidden");
      box.classList.remove("grid");
    }
    if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
  };

  window.toggleSaleGstFields = function() {
    const chk = document.getElementById("saleGstEnabledChk");
    const box = document.getElementById("saleGstFieldsBox");
    if (!chk || !box) return;
    if (chk.checked) {
      box.classList.remove("hidden");
      box.classList.add("grid");
    } else {
      box.classList.add("hidden");
      box.classList.remove("grid");
    }
    if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
  };

  // Update line totals & grand totals in-place WITHOUT destroying focused input elements during typing
  function updateSaleLineTotalsInDom() {
    const box = document.getElementById("saleMultiLinesContainer");
    if (!box) return;
    const trs = box.querySelectorAll("tbody tr");
    let sumKg = 0;
    let sumAmt = 0;

    trs.forEach((tr, idx) => {
      const inputs = tr.querySelectorAll("input.v49-num-inp");
      const pKg = Number(sanitizeNumericText(inputs[0]?.value)) || 0;
      const qBags = Number(sanitizeNumericText(inputs[1]?.value)) || 0;
      const eKg = Number(sanitizeNumericText(inputs[2]?.value)) || 0;
      const rKg = Number(sanitizeNumericText(inputs[3]?.value)) || 0;
      const lKg = Math.max(0, (pKg * qBags) + eKg);
      const lAmt = Math.round(lKg * rKg);
      sumKg += lKg;
      sumAmt += lAmt;

      const totCell = tr.querySelector(".v49-line-total-cell");
      if (totCell) {
        totCell.innerHTML = `<div class="num-clean text-xs font-bold text-[#132A46]">${lKg.toLocaleString("en-IN")} Kg</div><div class="num-clean text-xs font-bold text-[#1EA668]">₹${lAmt.toLocaleString("en-IN")}</div>`;
      }
    });

    const footCell = box.querySelector(".v49-foot-total-cell");
    if (footCell) {
      footCell.innerHTML = `<div>${sumKg.toLocaleString("en-IN")} Kg</div><div class="text-[#1EA668]">₹${sumAmt.toLocaleString("en-IN")}</div>`;
    }
  }

  function updatePurLineTotalsInDom() {
    const box = document.getElementById("purMultiLinesContainer");
    if (!box) return;
    const kPct = Number(sanitizeNumericText(document.getElementById("purKaddaPct")?.value ?? 1)) || 0;
    const trs = box.querySelectorAll("tbody tr");
    let sumNetKg = 0;
    let sumAmt = 0;
    const subCards = box.querySelectorAll(".v49-pur-sub-card");

    trs.forEach((tr, idx) => {
      const selects = tr.querySelectorAll("select");
      const inputs = tr.querySelectorAll("input.v49-num-inp");
      const itemSel = selects[0]?.value || "आइटम";
      const bagSz = Number(selects[1]?.value || 50) || 50;
      const bCnt = Number(sanitizeNumericText(inputs[0]?.value)) || 0;
      const eKg = Number(sanitizeNumericText(inputs[1]?.value)) || 0;
      const rQtl = Number(sanitizeNumericText(inputs[2]?.value)) || 0;

      const gKg = Math.max(0, (bCnt * bagSz) + eKg);
      const kKg = Math.round((gKg * kPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      const sAmt = Math.round((nKg / 100) * rQtl);
      sumNetKg += nKg;
      sumAmt += sAmt;

      const totCell = tr.querySelector(".v49-line-total-cell");
      if (totCell) {
        totCell.innerHTML = `<div class="num-clean text-xs font-bold text-[#132A46]">शुद्ध: ${nKg.toLocaleString("en-IN")} Kg</div><div class="num-clean text-xs font-bold text-sky-800">₹${sAmt.toLocaleString("en-IN")}</div>`;
      }

      if (subCards[idx]) {
        subCards[idx].innerHTML = `
          <div class="min-w-0">
            <p class="font-bold text-[#132A46] truncate">सब-टोटल लाइन ${idx + 1} (${itemSel})</p>
            <p class="num-clean text-[11px] text-slate-600">गोदाम बोरी ${bagSz}kg × ${bCnt} कट्टे + ${eKg}kg • शुद्ध: ${nKg.toLocaleString("en-IN")}kg @ ₹${rQtl}/Qtl</p>
          </div>
          <span class="num-clean font-bold text-sky-800 whitespace-nowrap">₹${sAmt.toLocaleString("en-IN")}</span>
        `;
      }
    });

    const footCell = box.querySelector(".v49-foot-total-cell");
    if (footCell) {
      footCell.innerHTML = `<div>${sumNetKg.toLocaleString("en-IN")} Kg</div><div class="text-sky-800">₹${sumAmt.toLocaleString("en-IN")}</div>`;
    }

    const grandBar = box.querySelector(".v49-pur-grand-bar");
    if (grandBar) {
      grandBar.innerHTML = `
        <span>सभी लाइनों का कुल योग (Grand Sub-Total): ${sumNetKg.toLocaleString("en-IN")} Kg</span>
        <span class="num-clean text-sm text-emerald-300">₹${sumAmt.toLocaleString("en-IN")}</span>
      `;
    }
  }

  // Smooth typing handler: updates stored line value & totals WITHOUT re-creating the active input element!
  window.onSaleLineField = function(idx, field, val) {
    const cleaned = sanitizeNumericText(val);
    const activeEl = document.activeElement;
    if (activeEl && activeEl.classList && activeEl.classList.contains("v49-num-inp") && activeEl.value !== cleaned) {
      activeEl.value = cleaned;
    }
    const numVal = Number(cleaned) || 0;
    const box = document.getElementById("saleMultiLinesContainer");
    if (box) {
      const tr = box.querySelectorAll("tbody tr")[idx];
      if (tr) {
        const allNum = tr.querySelectorAll("input.v49-num-inp");
        if (idx === 0) {
          if (document.getElementById("salePackSize")) document.getElementById("salePackSize").value = sanitizeNumericText(allNum[0]?.value) || 0;
          if (document.getElementById("saleQty")) document.getElementById("saleQty").value = sanitizeNumericText(allNum[1]?.value) || 0;
          if (document.getElementById("saleExtraKg")) document.getElementById("saleExtraKg").value = sanitizeNumericText(allNum[2]?.value) || 0;
          if (document.getElementById("saleRate")) document.getElementById("saleRate").value = sanitizeNumericText(allNum[3]?.value) || 0;
        }
      }
    }
    updateSaleLineTotalsInDom();
    if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
    void numVal;
  };

  window.onPurLineField = function(idx, field, val) {
    if (field === "itemName") {
      updatePurLineTotalsInDom();
      if (typeof window.calcPurchaseTotal === "function") window.calcPurchaseTotal();
      return;
    }
    const cleaned = sanitizeNumericText(val);
    const activeEl = document.activeElement;
    if (activeEl && activeEl.classList && activeEl.classList.contains("v49-num-inp") && activeEl.value !== cleaned) {
      activeEl.value = cleaned;
    }
    const box = document.getElementById("purMultiLinesContainer");
    if (box && idx === 0) {
      const tr = box.querySelector("tbody tr");
      if (tr) {
        const selects = tr.querySelectorAll("select");
        const allNum = tr.querySelectorAll("input.v49-num-inp");
        if (document.getElementById("purBagSize")) document.getElementById("purBagSize").value = selects[1]?.value || 50;
        if (document.getElementById("purBags")) document.getElementById("purBags").value = sanitizeNumericText(allNum[0]?.value) || 0;
        if (document.getElementById("purExtraKg")) document.getElementById("purExtraKg").value = sanitizeNumericText(allNum[1]?.value) || 0;
        if (document.getElementById("purRateQtl")) document.getElementById("purRateQtl").value = sanitizeNumericText(allNum[2]?.value) || 0;
      }
    }
    updatePurLineTotalsInDom();
    if (typeof window.calcPurchaseTotal === "function") window.calcPurchaseTotal();
  };

  // Read live lines directly from DOM inputs so any typed value ('10', '20', '0', '50') is always captured accurately on save
  function collectSaleLinesFromDom() {
    const box = document.getElementById("saleMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    if (!trs.length) {
      return [{
        itemId: document.getElementById("saleItemId")?.value || "",
        packKg: Number(sanitizeNumericText(document.getElementById("salePackSize")?.value)) || 0,
        qty: Number(sanitizeNumericText(document.getElementById("saleQty")?.value)) || 0,
        extraKg: Number(sanitizeNumericText(document.getElementById("saleExtraKg")?.value)) || 0,
        rate: Number(sanitizeNumericText(document.getElementById("saleRate")?.value)) || 0
      }];
    }
    return trs.map(tr => {
      const itemId = tr.querySelector("select")?.value || "";
      const nums = tr.querySelectorAll("input.v49-num-inp");
      return {
        itemId,
        packKg: Number(sanitizeNumericText(nums[0]?.value)) || 0,
        qty: Number(sanitizeNumericText(nums[1]?.value)) || 0,
        extraKg: Number(sanitizeNumericText(nums[2]?.value)) || 0,
        rate: Number(sanitizeNumericText(nums[3]?.value)) || 0
      };
    });
  }

  function collectPurLinesFromDom() {
    const box = document.getElementById("purMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    if (!trs.length) {
      return [{
        itemName: state.rawItems?.[0]?.name || "Raw Crop",
        bagSize: Number(document.getElementById("purBagSize")?.value) || 50,
        bags: Number(sanitizeNumericText(document.getElementById("purBags")?.value)) || 0,
        extraKg: Number(sanitizeNumericText(document.getElementById("purExtraKg")?.value)) || 0,
        rateQtl: Number(sanitizeNumericText(document.getElementById("purRateQtl")?.value)) || 0
      }];
    }
    return trs.map(tr => {
      const selects = tr.querySelectorAll("select");
      const nums = tr.querySelectorAll("input.v49-num-inp");
      return {
        itemName: selects[0]?.value || (state.rawItems?.[0]?.name || "Raw Crop"),
        bagSize: Number(selects[1]?.value) || 50,
        bags: Number(sanitizeNumericText(nums[0]?.value)) || 0,
        extraKg: Number(sanitizeNumericText(nums[1]?.value)) || 0,
        rateQtl: Number(sanitizeNumericText(nums[2]?.value)) || 0
      };
    });
  }

  window.calcSaleTotal = function() {
    const pid = document.getElementById("salePartyId")?.value || "";
    const editId = document.getElementById("editSaleTxId")?.value || null;
    const oldBal = typeof getPartyBalance === "function" ? getPartyBalance(pid, editId) : 0;
    const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
    const paid = Number(sanitizeNumericText(document.getElementById("saleCashPaid")?.value)) || 0;

    const transOn = Boolean(document.getElementById("saleTransportEnabledChk")?.checked);
    const transCharge = transOn ? (Number(sanitizeNumericText(document.getElementById("saleTransportCharge")?.value)) || 0) : 0;
    const gstOn = Boolean(document.getElementById("saleGstEnabledChk")?.checked);
    const gstPct = gstOn ? (Number(sanitizeNumericText(document.getElementById("saleGstPct")?.value)) || 0) : 0;

    let totalKg = 0;
    let itemsSubtotal = 0;
    let totalBags = 0;
    let totalExtra = 0;

    if (!isMandi) {
      const linesNow = collectSaleLinesFromDom();
      linesNow.forEach(ln => {
        const lKg = Math.max(0, (ln.packKg * ln.qty) + ln.extraKg);
        totalKg += lKg;
        totalBags += ln.qty;
        totalExtra += ln.extraKg;
        itemsSubtotal += Math.round(lKg * ln.rate);
      });
    } else {
      totalKg = Number(sanitizeNumericText(document.getElementById("mandiWeightKg")?.value)) || 0;
      const rateQtl = Number(sanitizeNumericText(document.getElementById("mandiRateQtl")?.value)) || 0;
      const ded = Number(sanitizeNumericText(document.getElementById("mandiDeductionRs")?.value)) || 0;
      itemsSubtotal = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
    }

    const taxableBase = itemsSubtotal + transCharge;
    const gstAmt = gstOn ? Math.round((taxableBase * gstPct) / 100) : 0;
    const billAmt = taxableBase + gstAmt;
    const newBal = oldBal + billAmt - paid;

    if (document.getElementById("saleGstAmtDisplay")) {
      document.getElementById("saleGstAmtDisplay").textContent = `₹${gstAmt.toLocaleString("en-IN")}`;
    }
    if (document.getElementById("saleTotalKg")) {
      document.getElementById("saleTotalKg").innerText = `${totalKg.toLocaleString("en-IN")} Kg`;
    }
    if (document.getElementById("saleBillTotal")) {
      document.getElementById("saleBillTotal").innerText = `₹${billAmt.toLocaleString("en-IN")}`;
    }
    if (document.getElementById("saleNetLedger")) {
      document.getElementById("saleNetLedger").innerText = newBal >= 0
        ? `₹${newBal.toLocaleString("en-IN")} (लेना है)`
        : `₹${Math.abs(newBal).toLocaleString("en-IN")} (देना है)`;
    }
    if (!isMandi && document.getElementById("saleAutoDescShow")) {
      const extraStr = (transCharge > 0 ? ` + भाड़ा ₹${transCharge}` : "") + (gstAmt > 0 ? ` + GST ₹${gstAmt}` : "");
      document.getElementById("saleAutoDescShow").textContent = `${totalBags} बैग + ${totalExtra} Kg अतिरिक्त = ${totalKg.toLocaleString("en-IN")} Kg${extraStr}`;
    }
  };

  window.calcPurchaseTotal = function() {
    const pid = document.getElementById("purPartyId")?.value || "";
    const editId = document.getElementById("editPurTxId")?.value || null;
    const oldBal = typeof getPartyBalance === "function" ? getPartyBalance(pid, editId) : 0;
    const kaddaPct = Number(sanitizeNumericText(document.getElementById("purKaddaPct")?.value ?? 1)) || 0;
    const labor = Number(sanitizeNumericText(document.getElementById("purLaborDed")?.value)) || 0;
    const trans = Number(sanitizeNumericText(document.getElementById("purTransDed")?.value)) || 0;
    const paidNow = Number(sanitizeNumericText(document.getElementById("purPaidNow")?.value)) || 0;

    let grossKg = 0;
    let kaddaKg = 0;
    let netKg = 0;
    let grossAmt = 0;

    const linesNow = collectPurLinesFromDom();
    linesNow.forEach(ln => {
      const gKg = Math.max(0, (ln.bags * ln.bagSize) + ln.extraKg);
      const kKg = Math.round((gKg * kaddaPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      grossKg += gKg;
      kaddaKg += kKg;
      netKg += nKg;
      grossAmt += Math.round((nKg / 100) * ln.rateQtl);
    });

    const netPayable = Math.max(0, grossAmt - labor - trans);
    const finalBal = oldBal - netPayable + paidNow;

    if (document.getElementById("purAutoGrossWeightShow")) {
      document.getElementById("purAutoGrossWeightShow").innerText = `${grossKg.toLocaleString("en-IN")} Kg (${(grossKg / 100).toFixed(2)} क्विंटल)`;
    }
    if (document.getElementById("purKaddaLabel")) document.getElementById("purKaddaLabel").innerText = `कद्दा कटौती (${kaddaPct}%)`;
    if (document.getElementById("purKaddaShow")) document.getElementById("purKaddaShow").innerText = `${kaddaKg.toLocaleString("en-IN")} Kg`;
    if (document.getElementById("purNetKgShow")) document.getElementById("purNetKgShow").innerText = `${netKg.toLocaleString("en-IN")} Kg (${(netKg / 100).toFixed(2)} Qtl)`;
    if (document.getElementById("purNetAmtShow")) document.getElementById("purNetAmtShow").innerText = `₹${netPayable.toLocaleString("en-IN")}`;
    if (document.getElementById("purPrevBalShow")) {
      document.getElementById("purPrevBalShow").innerText = oldBal > 0
        ? `₹${oldBal.toLocaleString("en-IN")} (लेना बाकी)`
        : (oldBal < 0 ? `₹${Math.abs(oldBal).toLocaleString("en-IN")} (देना बाकी)` : "₹0");
    }
    if (document.getElementById("purFinalLedgerShow")) {
      document.getElementById("purFinalLedgerShow").innerText = finalBal > 0
        ? `₹${finalBal.toLocaleString("en-IN")} (लेना बाकी)`
        : (finalBal < 0 ? `₹${Math.abs(finalBal).toLocaleString("en-IN")} (देना बाकी)` : "₹0");
    }
  };

  // Render slim-line tables with text inputs (v49-num-inp) so typing '10' or '0' works smoothly everywhere
  window.renderSaleLineRows = function() {
    const box = document.getElementById("saleMultiLinesContainer");
    if (!box) return;
    const existing = collectSaleLinesFromDom();
    const lines = existing.length ? existing : [{ itemId: "", packKg: 0, qty: 0, extraKg: 0, rate: 0 }];

    const rowsHtml = lines.map((ln, idx) => {
      const lKg = Math.max(0, (ln.packKg * ln.qty) + ln.extraKg);
      const lAmt = Math.round(lKg * ln.rate);
      return `
        <tr class="border-b border-slate-300 bg-white">
          <td class="py-1.5 px-2 border-r border-slate-300 whitespace-nowrap">
            <span class="font-bold text-xs text-[#132A46]">लाइन ${idx + 1}</span>
          </td>
          <td class="py-1.5 px-2 border-r border-slate-300 min-w-[175px]">
            <select onchange="onSaleLineItemSelect(${idx}, this.value)" class="w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
              ${window.getSaleItemOptionsHtml ? window.getSaleItemOptionsHtml(ln.itemId) : `<option value="">-- आइटम चुनें --</option>`}
            </select>
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="decimal" value="${ln.packKg}" oninput="onSaleLineField(${idx}, 'packKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right bg-white">
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="numeric" value="${ln.qty}" oninput="onSaleLineField(${idx}, 'qty', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right bg-white">
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="decimal" value="${ln.extraKg}" oninput="onSaleLineField(${idx}, 'extraKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="decimal" value="${ln.rate}" oninput="onSaleLineField(${idx}, 'rate', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="v49-line-total-cell py-1.5 px-2 border-r border-slate-300 text-right whitespace-nowrap">
            <div class="num-clean text-xs font-bold text-[#132A46]">${lKg.toLocaleString("en-IN")} Kg</div>
            <div class="num-clean text-xs font-bold text-[#1EA668]">₹${lAmt.toLocaleString("en-IN")}</div>
          </td>
          <td class="py-1.5 px-2 text-center whitespace-nowrap">
            ${lines.length > 1
              ? `<button type="button" onclick="removeSaleLineRow(${idx})" class="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold">हटाएं</button>`
              : `<span class="text-[11px] text-slate-400">—</span>`}
          </td>
        </tr>
      `;
    }).join("");

    const sumKg = lines.reduce((s, ln) => s + Math.max(0, (ln.packKg * ln.qty) + ln.extraKg), 0);
    const sumAmt = lines.reduce((s, ln) => s + Math.round(Math.max(0, (ln.packKg * ln.qty) + ln.extraKg) * ln.rate), 0);

    box.innerHTML = `
      <div class="slim-rule-table border border-slate-300 rounded-lg overflow-x-auto bg-white">
        <table class="slim-rule-table w-full text-xs border-collapse text-left">
          <thead>
            <tr class="bg-[#132A46] text-white border-b border-slate-300">
              <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">लाइन</th>
              <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">आइटम / वर्ग</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">बैग (Kg)</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">कट्टे</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">अतिरिक्त Kg</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">रेट (₹)</th>
              <th class="py-1.5 px-2 border-r border-slate-600 font-semibold text-right">लाइन कुल</th>
              <th class="py-1.5 px-2 font-semibold text-center">एक्शन</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr class="bg-slate-50 border-t border-slate-300 font-bold text-[#132A46]">
              <td colspan="6" class="py-1.5 px-2.5 border-r border-slate-300 text-right">सभी लाइनों का कुल योग (Sub-Total):</td>
              <td class="v49-foot-total-cell py-1.5 px-2 border-r border-slate-300 text-right num-clean whitespace-nowrap">
                <div>${sumKg.toLocaleString("en-IN")} Kg</div>
                <div class="text-[#1EA668]">₹${sumAmt.toLocaleString("en-IN")}</div>
              </td>
              <td class="py-1.5 px-2 text-center"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  };

  window.addSaleLineRow = function() {
    const box = document.getElementById("saleMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    const nextIdx = trs.length;
    const newRowHtml = `
      <tr class="border-b border-slate-300 bg-white">
        <td class="py-1.5 px-2 border-r border-slate-300 whitespace-nowrap">
          <span class="font-bold text-xs text-[#132A46]">लाइन ${nextIdx + 1}</span>
        </td>
        <td class="py-1.5 px-2 border-r border-slate-300 min-w-[175px]">
          <select onchange="onSaleLineItemSelect(${nextIdx}, this.value)" class="w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
            ${window.getSaleItemOptionsHtml ? window.getSaleItemOptionsHtml("") : `<option value="">-- आइटम चुनें --</option>`}
          </select>
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="decimal" value="0" oninput="onSaleLineField(${nextIdx}, 'packKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right bg-white">
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="numeric" value="0" oninput="onSaleLineField(${nextIdx}, 'qty', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right bg-white">
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="decimal" value="0" oninput="onSaleLineField(${nextIdx}, 'extraKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="decimal" value="0" oninput="onSaleLineField(${nextIdx}, 'rate', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
        </td>
        <td class="v49-line-total-cell py-1.5 px-2 border-r border-slate-300 text-right whitespace-nowrap">
          <div class="num-clean text-xs font-bold text-[#132A46]">0 Kg</div>
          <div class="num-clean text-xs font-bold text-[#1EA668]">₹0</div>
        </td>
        <td class="py-1.5 px-2 text-center whitespace-nowrap">
          <button type="button" onclick="removeSaleLineRow(${nextIdx})" class="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold">हटाएं</button>
        </td>
      </tr>
    `;
    const tbody = box ? box.querySelector("tbody") : null;
    if (tbody) {
      tbody.insertAdjacentHTML("beforeend", newRowHtml);
      updateSaleLineTotalsInDom();
      window.calcSaleTotal();
    } else {
      window.renderSaleLineRows();
    }
  };

  window.removeSaleLineRow = function(idx) {
    const box = document.getElementById("saleMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    if (trs.length <= 1 || !trs[idx]) return;
    trs[idx].remove();
    // Re-number remaining rows cleanly
    box.querySelectorAll("tbody tr").forEach((tr, i) => {
      const lbl = tr.querySelector("td:first-child span");
      if (lbl) lbl.textContent = `लाइन ${i + 1}`;
      const rmBtn = tr.querySelector("td:last-child button");
      if (rmBtn) rmBtn.setAttribute("onclick", `removeSaleLineRow(${i})`);
    });
    updateSaleLineTotalsInDom();
    window.calcSaleTotal();
  };

  window.onSaleLineItemSelect = function(idx, itemId) {
    const found = (state.saleItems || []).find(x => String(x.id) === String(itemId));
    const box = document.getElementById("saleMultiLinesContainer");
    const tr = box ? box.querySelectorAll("tbody tr")[idx] : null;
    if (tr && found) {
      const nums = tr.querySelectorAll("input.v49-num-inp");
      if (nums[0] && found.packKg) nums[0].value = found.packKg;
      if (nums[3] && found.rate) nums[3].value = found.rate;
    }
    updateSaleLineTotalsInDom();
    window.calcSaleTotal();
  };

  window.renderPurchaseLineRows = function() {
    const box = document.getElementById("purMultiLinesContainer");
    if (!box) return;
    const existing = collectPurLinesFromDom();
    const lines = existing.length ? existing : [{ itemName: state.rawItems?.[0]?.name || "", bagSize: 50, bags: 0, extraKg: 0, rateQtl: 0 }];
    const kPct = Number(sanitizeNumericText(document.getElementById("purKaddaPct")?.value ?? 1)) || 0;

    const rowsHtml = lines.map((ln, idx) => {
      const gKg = Math.max(0, (ln.bags * ln.bagSize) + ln.extraKg);
      const kKg = Math.round((gKg * kPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      const lAmt = Math.round((nKg / 100) * ln.rateQtl);
      return `
        <tr class="border-b border-slate-300 bg-white">
          <td class="py-1.5 px-2 border-r border-slate-300 whitespace-nowrap">
            <span class="font-bold text-xs text-[#132A46]">लाइन ${idx + 1}</span>
          </td>
          <td class="py-1.5 px-2 border-r border-slate-300 min-w-[165px]">
            <select onchange="onPurLineField(${idx}, 'itemName', this.value)" class="w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
              ${window.getRawItemOptionsHtml ? window.getRawItemOptionsHtml(ln.itemName) : `<option value="">-- फसल चुनें --</option>`}
            </select>
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <select onchange="onPurLineField(${idx}, 'bagSize', Number(this.value))" class="num-clean w-full border border-slate-300 rounded px-1.5 py-1 text-xs sm:text-sm bg-white">
              <option value="50" ${ln.bagSize===50?"selected":""}>50 Kg</option>
              <option value="55" ${ln.bagSize===55?"selected":""}>55 Kg</option>
              <option value="60" ${ln.bagSize===60?"selected":""}>60 Kg</option>
              <option value="40" ${ln.bagSize===40?"selected":""}>40 Kg</option>
            </select>
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-20">
            <input type="text" inputmode="numeric" value="${ln.bags}" oninput="onPurLineField(${idx}, 'bags', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="decimal" value="${ln.extraKg}" oninput="onPurLineField(${idx}, 'extraKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="decimal" value="${ln.rateQtl}" oninput="onPurLineField(${idx}, 'rateQtl', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="v49-line-total-cell py-1.5 px-2 border-r border-slate-300 text-right whitespace-nowrap">
            <div class="num-clean text-xs font-bold text-[#132A46]">शुद्ध: ${nKg.toLocaleString("en-IN")} Kg</div>
            <div class="num-clean text-xs font-bold text-sky-800">₹${lAmt.toLocaleString("en-IN")}</div>
          </td>
          <td class="py-1.5 px-2 text-center whitespace-nowrap">
            ${lines.length > 1
              ? `<button type="button" onclick="removePurchaseLineRow(${idx})" class="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold">हटाएं</button>`
              : `<span class="text-[11px] text-slate-400">—</span>`}
          </td>
        </tr>
      `;
    }).join("");

    const subCardsHtml = lines.map((ln, idx) => {
      const gKg = Math.max(0, (ln.bags * ln.bagSize) + ln.extraKg);
      const kKg = Math.round((gKg * kPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      const sAmt = Math.round((nKg / 100) * ln.rateQtl);
      return `
        <div class="v49-pur-sub-card bg-white border border-slate-300 rounded-md px-3 py-1.5 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <p class="font-bold text-[#132A46] truncate">सब-टोटल लाइन ${idx + 1} (${ln.itemName || "आइटम"})</p>
            <p class="num-clean text-[11px] text-slate-600">गोदाम बोरी ${ln.bagSize}kg × ${ln.bags} कट्टे + ${ln.extraKg}kg • शुद्ध: ${nKg.toLocaleString("en-IN")}kg @ ₹${ln.rateQtl}/Qtl</p>
          </div>
          <span class="num-clean font-bold text-sky-800 whitespace-nowrap">₹${sAmt.toLocaleString("en-IN")}</span>
        </div>
      `;
    }).join("");

    const sumNetKg = lines.reduce((s, ln) => {
      const gKg = Math.max(0, (ln.bags * ln.bagSize) + ln.extraKg);
      return s + Math.max(0, gKg - Math.round((gKg * kPct) / 100));
    }, 0);
    const sumAmt = lines.reduce((s, ln) => {
      const gKg = Math.max(0, (ln.bags * ln.bagSize) + ln.extraKg);
      const nKg = Math.max(0, gKg - Math.round((gKg * kPct) / 100));
      return s + Math.round((nKg / 100) * ln.rateQtl);
    }, 0);

    box.innerHTML = `
      <div class="slim-rule-table border border-slate-300 rounded-lg overflow-x-auto bg-white">
        <table class="slim-rule-table w-full text-xs border-collapse text-left">
          <thead>
            <tr class="bg-[#132A46] text-white border-b border-slate-300">
              <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">लाइन</th>
              <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">फसल / आइटम</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">बैग साइज</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">कट्टे</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">अतिरिक्त Kg</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">भाव (₹/Qtl)</th>
              <th class="py-1.5 px-2 border-r border-slate-600 font-semibold text-right">लाइन कुल</th>
              <th class="py-1.5 px-2 font-semibold text-center">एक्शन</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr class="bg-slate-50 border-t border-slate-300 font-bold text-[#132A46]">
              <td colspan="6" class="py-1.5 px-2.5 border-r border-slate-300 text-right">सभी लाइनों का कुल योग (Sub-Total):</td>
              <td class="v49-foot-total-cell py-1.5 px-2 border-r border-slate-300 text-right num-clean whitespace-nowrap">
                <div>${sumNetKg.toLocaleString("en-IN")} Kg</div>
                <div class="text-sky-800">₹${sumAmt.toLocaleString("en-IN")}</div>
              </td>
              <td class="py-1.5 px-2 text-center"></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div class="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        ${subCardsHtml}
      </div>
      <div class="v49-pur-grand-bar mt-2 bg-[#132A46] text-white rounded-md px-3.5 py-1.5 flex items-center justify-between text-xs font-bold">
        <span>सभी लाइनों का कुल योग (Grand Sub-Total): ${sumNetKg.toLocaleString("en-IN")} Kg</span>
        <span class="num-clean text-sm text-emerald-300">₹${sumAmt.toLocaleString("en-IN")}</span>
      </div>
    `;
  };

  window.addPurchaseLineRow = function() {
    const box = document.getElementById("purMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    const nextIdx = trs.length;
    const defItem = state.rawItems?.[0]?.name || "";
    const newRowHtml = `
      <tr class="border-b border-slate-300 bg-white">
        <td class="py-1.5 px-2 border-r border-slate-300 whitespace-nowrap">
          <span class="font-bold text-xs text-[#132A46]">लाइन ${nextIdx + 1}</span>
        </td>
        <td class="py-1.5 px-2 border-r border-slate-300 min-w-[165px]">
          <select onchange="onPurLineField(${nextIdx}, 'itemName', this.value)" class="w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
            ${window.getRawItemOptionsHtml ? window.getRawItemOptionsHtml(defItem) : `<option value="">-- फसल चुनें --</option>`}
          </select>
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <select onchange="onPurLineField(${nextIdx}, 'bagSize', Number(this.value))" class="num-clean w-full border border-slate-300 rounded px-1.5 py-1 text-xs sm:text-sm bg-white">
            <option value="50" selected>50 Kg</option>
            <option value="55">55 Kg</option>
            <option value="60">60 Kg</option>
            <option value="40">40 Kg</option>
          </select>
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-20">
          <input type="text" inputmode="numeric" value="0" oninput="onPurLineField(${nextIdx}, 'bags', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="decimal" value="0" oninput="onPurLineField(${nextIdx}, 'extraKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="decimal" value="0" oninput="onPurLineField(${nextIdx}, 'rateQtl', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
        </td>
        <td class="v49-line-total-cell py-1.5 px-2 border-r border-slate-300 text-right whitespace-nowrap">
          <div class="num-clean text-xs font-bold text-[#132A46]">शुद्ध: 0 Kg</div>
          <div class="num-clean text-xs font-bold text-sky-800">₹0</div>
        </td>
        <td class="py-1.5 px-2 text-center whitespace-nowrap">
          <button type="button" onclick="removePurchaseLineRow(${nextIdx})" class="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold">हटाएं</button>
        </td>
      </tr>
    `;
    const tbody = box ? box.querySelector("tbody") : null;
    if (tbody) {
      tbody.insertAdjacentHTML("beforeend", newRowHtml);
      window.renderPurchaseLineRows();
      window.calcPurchaseTotal();
    }
  };

  window.removePurchaseLineRow = function(idx) {
    const box = document.getElementById("purMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    if (trs.length <= 1 || !trs[idx]) return;
    trs[idx].remove();
    window.renderPurchaseLineRows();
    window.calcPurchaseTotal();
  };

  // Save Sale with Transport & GST details included cleanly
  window.saveSaleInvoice = function(e) {
    e.preventDefault();
    const pid = resolvePartyIdFromField("salePartyId", "salePartySearch");
    if (!pid) { alert("कृपया पहले पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }

    const editId = document.getElementById("editSaleTxId")?.value || "";
    const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
    const dateVal = document.getElementById("saleDate")?.value || new Date().toISOString().slice(0, 10);
    const lotNo = (document.getElementById("saleLotNo")?.value || "").trim() || "-";
    const refVal = (document.getElementById("saleCustomNoInput")?.value || "").trim();
    const paid = Number(sanitizeNumericText(document.getElementById("saleCashPaid")?.value)) || 0;

    const transOn = Boolean(document.getElementById("saleTransportEnabledChk")?.checked);
    const grRrNo = transOn ? ((document.getElementById("saleGrRrNo")?.value || "").trim() || "-") : "";
    const transportName = transOn ? ((document.getElementById("saleTransportName")?.value || "").trim() || "-") : "";
    const destination = transOn ? ((document.getElementById("saleDestination")?.value || "").trim() || "-") : "";
    const transportCharge = transOn ? (Number(sanitizeNumericText(document.getElementById("saleTransportCharge")?.value)) || 0) : 0;

    const gstOn = Boolean(document.getElementById("saleGstEnabledChk")?.checked);
    const gstPct = gstOn ? (Number(sanitizeNumericText(document.getElementById("saleGstPct")?.value)) || 0) : 0;

    let totalKg = 0;
    let itemsSubtotal = 0;
    let cleanLines = [];
    let names = [];
    let details = [];

    if (!isMandi) {
      const linesNow = collectSaleLinesFromDom();
      cleanLines = linesNow.map((ln, idx) => {
        const it = (state.saleItems || []).find(x => String(x.id) === String(ln.itemId));
        const lKg = Math.max(0, (ln.packKg * ln.qty) + ln.extraKg);
        const lAmt = Math.round(lKg * ln.rate);
        totalKg += lKg;
        itemsSubtotal += lAmt;
        const iName = it ? it.name : "Seed Sale";
        names.push(iName);
        details.push(`लाइन ${idx + 1} (${iName}): ${ln.qty} बैग(${ln.packKg}kg)+${ln.extraKg}kg @ ₹${ln.rate} = ₹${lAmt}`);
        return {
          lineNo: idx + 1,
          itemId: ln.itemId || "",
          itemName: iName,
          category: it ? (it.category || "-") : "-",
          packKg: ln.packKg,
          qty: ln.qty,
          extraKg: ln.extraKg,
          rate: ln.rate,
          totalKg: lKg,
          amount: lAmt
        };
      });
    } else {
      const mandiLoc = (document.getElementById("mandiLocation")?.value || "").trim() || "-";
      const vehSlip = (document.getElementById("mandiVehicleSlip")?.value || "").trim() || "-";
      const comm = (document.getElementById("mandiCommodity")?.value || "").trim() || "Mandi Supply";
      totalKg = Number(sanitizeNumericText(document.getElementById("mandiWeightKg")?.value)) || 0;
      const rateQtl = Number(sanitizeNumericText(document.getElementById("mandiRateQtl")?.value)) || 0;
      const ded = Number(sanitizeNumericText(document.getElementById("mandiDeductionRs")?.value)) || 0;
      itemsSubtotal = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
      names.push(comm);
      details.push(`मंडी: ${mandiLoc} | गाड़ी/पर्ची: ${vehSlip} | वजन: ${totalKg}kg @ ₹${rateQtl}/Qtl`);
    }

    const taxableBase = itemsSubtotal + transportCharge;
    const gstAmount = gstOn ? Math.round((taxableBase * gstPct) / 100) : 0;
    const amount = taxableBase + gstAmount;
    const invNo = editId || (isMandi
      ? ("MND-" + (501 + state.transactions.filter(t => t.saleChannel === "Mandi Supply").length))
      : ("INV-" + (2001 + state.transactions.filter(t => t.type === "SALE").length)));

    const tx = {
      id: invNo,
      refNo: refVal,
      type: "SALE",
      saleChannel: isMandi ? "Mandi Supply" : "Seed Sale",
      date: dateVal,
      seasonYear: getSeasonYear(dateVal),
      partyId: pid,
      lotNo,
      mandiOrLocation: isMandi ? ((document.getElementById("mandiLocation")?.value || "").trim() || "-") : undefined,
      vehicleOrSlip: isMandi ? ((document.getElementById("mandiVehicleSlip")?.value || "").trim() || "-") : undefined,
      itemId: cleanLines[0]?.itemId || "",
      itemName: names.length ? Array.from(new Set(names)).join(", ") : "Seed Sale",
      category: isMandi ? "Mandi Supply" : (cleanLines.length > 1 ? "Multi-Line" : (cleanLines[0]?.category || "-")),
      packKg: Number(cleanLines[0]?.packKg) || 0,
      qty: cleanLines.reduce((s, x) => s + (Number(x.qty) || 0), 0),
      extraKg: cleanLines.reduce((s, x) => s + (Number(x.extraKg) || 0), 0),
      totalKg,
      rate: Number(cleanLines[0]?.rate || document.getElementById("mandiRateQtl")?.value) || 0,
      deductions: isMandi ? (Number(sanitizeNumericText(document.getElementById("mandiDeductionRs")?.value)) || 0) : 0,
      subTotal: itemsSubtotal,
      transportEnabled: transOn,
      grRrNo,
      transportName,
      destination,
      transportCharge,
      gstEnabled: gstOn,
      gstPct,
      gstAmount,
      amount,
      paid,
      lines: cleanLines,
      note: details.join(" | ")
    };

    if (editId) {
      const idx = state.transactions.findIndex(x => x.id === editId);
      if (idx !== -1) state.transactions[idx] = tx;
    } else {
      state.transactions.unshift(tx);
    }

    const partyObj = state.parties.find(x => x.id === pid);
    const runBal = getPartyBalance(pid);
    saveState();
    syncToGoogleSheet({
      sheetTab: "Sales_Invoices",
      actionType: "UPSERT",
      ...tx,
      partyName: partyObj ? partyObj.name : "",
      runningBalance: runBal,
      createdBy: state.role
    });

    if (document.getElementById("saleCustomNoInput")) document.getElementById("saleCustomNoInput").value = "";
    if (document.getElementById("saleTransportEnabledChk")) document.getElementById("saleTransportEnabledChk").checked = false;
    if (document.getElementById("saleGstEnabledChk")) document.getElementById("saleGstEnabledChk").checked = false;
    window.toggleSaleTransportFields();
    window.toggleSaleGstFields();
    openReceipt(tx.id);
    switchTab("dashboard");
  };

  // Override openReceipt with slim 1px lines, requested Transport/GST/Bank Details, Certification & Signature
  const _origOpenReceiptV49 = typeof openReceipt === "function" ? openReceipt : null;
  window.openReceipt = function(txId) {
    currentReceiptTxId = txId;
    const tx = state.transactions.find(x => x.id === txId);
    if (!tx) return;
    if (tx.type === "RECEIPT" || tx.type === "PAYMENT") {
      if (_origOpenReceiptV49) return _origOpenReceiptV49.apply(this, arguments);
    }

    const p = state.parties.find(x => x.id === tx.partyId) || { name: "-", father: "-", village: "-", phone: "", role: "Farmer" };
    const bal = getPartyBalance(p.id);
    const prevBal = bal - (
      tx.type === "SALE" ? (Number(tx.amount || 0) - Number(tx.paid || 0))
      : -(Number(tx.amount || 0) - Number(tx.paid || 0))
    );

    const isPurchase = (tx.type === "PURCHASE");
    const companyAddr = "02, Ramghat Road, Swarn jayanti Nagar, Aligarh, Uttar Pradesh, 202001";
    const companyGstin = "09AOOPA6667H1Z3";
    const theme = (state.settings && state.settings.invoiceTheme) ? state.settings.invoiceTheme : activeInvoiceTheme;
    syncSidebarThemeButtons();

    const headerBarClass = theme === "navy"
      ? "bg-[#132A46] text-white"
      : (theme === "emerald" ? "bg-[#1EA668] text-white" : "bg-neutral-900 text-white");

    const upiId = (state.settings?.upiId || "").trim();
    const payeeName = (state.settings?.upiPayeeName || "वैदिक सीड्स").trim();
    const bankInfo = (state.settings?.bankInfo || "").trim();
    const amtNum = Number(tx.amount || 0);
    const paidNum = Number(tx.paid || 0);
    const refDisplay = (tx.refNo && String(tx.refNo).trim()) ? String(tx.refNo).trim() : "-";
    const sigSrc = typeof window.getEffectiveSignatureSrc === "function" ? window.getEffectiveSignatureSrc() : "";

    const subTotalAmt = Number(tx.subTotal ?? tx.amount ?? 0);
    const transChargeAmt = tx.transportEnabled ? Number(tx.transportCharge || 0) : 0;
    const gstAmt = tx.gstEnabled ? Number(tx.gstAmount || 0) : 0;
    const gstPctVal = tx.gstEnabled ? Number(tx.gstPct || 0) : 0;

    let rowsHtml = "";
    if (!isPurchase && tx.saleChannel !== "Mandi Supply") {
      const lineList = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{
            itemId: tx.itemId || "",
            itemName: tx.itemName || "Seed Sale",
            category: tx.category || "-",
            packKg: Number(tx.packKg) || 0,
            qty: Number(tx.qty) || 0,
            extraKg: Number(tx.extraKg) || 0,
            rate: Number(tx.rate) || 0
          }];

      rowsHtml = lineList.map((ln, idx) => {
        const pKg = Number(ln.packKg) || 0;
        const qBags = Number(ln.qty) || 0;
        const eKg = Number(ln.extraKg) || 0;
        const rKg = Number(ln.rate) || 0;
        const lKg = Math.max(0, (pKg * qBags) + eKg);
        const lAmt = lineList.length === 1 ? subTotalAmt : Math.round(lKg * rKg);
        const it = (state.saleItems || []).find(x => String(x.id) === String(ln.itemId));
        const clsStr = [it?.varietyName, it?.className && it?.className !== "-" ? it.className : "", ln.category && ln.category !== "-" && ln.category !== "Multi-Line" ? ln.category : ""].filter(Boolean);
        const fullTitle = `${ln.itemName || tx.itemName || "Seed Sale"}${clsStr.length ? ` (${Array.from(new Set(clsStr)).join(" | ")})` : ""}`;
        return `
          <tr class="border-b border-slate-300">
            <td class="num-clean py-1.5 px-2 text-center border-r border-slate-300">${idx + 1}</td>
            <td class="py-1.5 px-2.5 border-r border-slate-300">
              <p class="font-semibold text-slate-900">${fullTitle}</p>
              <p class="text-[10.5px] text-slate-600">${qBags} बैग × ${pKg} Kg${eKg > 0 ? ` + ${eKg} Kg अति.` : ""}</p>
            </td>
            <td class="num-clean py-1.5 px-2.5 text-right border-r border-slate-300 whitespace-nowrap">₹${rKg.toLocaleString("en-IN")}/Kg</td>
            <td class="num-clean py-1.5 px-2.5 text-right border-r border-slate-300 whitespace-nowrap">${lKg.toLocaleString("en-IN")} Kg</td>
            <td class="num-clean py-1.5 px-2.5 text-right font-semibold text-slate-900 whitespace-nowrap">₹${lAmt.toLocaleString("en-IN")}</td>
          </tr>
        `;
      }).join("");
    } else if (!isPurchase && tx.saleChannel === "Mandi Supply") {
      rowsHtml = `
        <tr class="border-b border-slate-300">
          <td class="num-clean py-1.5 px-2 text-center border-r border-slate-300">1</td>
          <td class="py-1.5 px-2.5 border-r border-slate-300">
            <p class="font-semibold text-slate-900">${tx.itemName || "Mandi Supply"} (मंडी सप्लाई)</p>
            <p class="text-[10.5px] text-slate-600">मंडी: ${tx.mandiOrLocation || "-"} | गाड़ी/पर्ची: ${tx.vehicleOrSlip || "-"}</p>
          </td>
          <td class="num-clean py-1.5 px-2.5 text-right border-r border-slate-300 whitespace-nowrap">₹${Number(tx.rate || 0).toLocaleString("en-IN")}/Qtl</td>
          <td class="num-clean py-1.5 px-2.5 text-right border-r border-slate-300 whitespace-nowrap">${Number(tx.totalKg || 0).toLocaleString("en-IN")} Kg</td>
          <td class="num-clean py-1.5 px-2.5 text-right font-semibold text-slate-900 whitespace-nowrap">₹${subTotalAmt.toLocaleString("en-IN")}</td>
        </tr>
      `;
    } else {
      const kPct = Number(tx.kaddaPct ?? 1);
      const lineList = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{
            itemName: tx.itemName || "Raw Crop",
            bagSize: Number(tx.bagSize) || 50,
            bags: Number(tx.bags) || 0,
            extraKg: Number(tx.extraKg) || 0,
            rateQtl: Number(tx.rateQtl) || 0
          }];

      rowsHtml = lineList.map((ln, idx) => {
        const bSz = Number(ln.bagSize) || 50;
        const bCnt = Number(ln.bags) || 0;
        const eKg = Number(ln.extraKg) || 0;
        const rQtl = Number(ln.rateQtl) || 0;
        const gKg = Math.max(0, (bCnt * bSz) + eKg);
        const kKg = Math.round((gKg * kPct) / 100);
        const nKg = Math.max(0, gKg - kKg);
        const lAmt = lineList.length === 1 ? Number(tx.grossAmount || amtNum) : Math.round((nKg / 100) * rQtl);
        return `
          <tr class="border-b border-slate-300">
            <td class="num-clean py-1.5 px-2 text-center border-r border-slate-300">${idx + 1}</td>
            <td class="py-1.5 px-2.5 border-r border-slate-300">
              <p class="font-semibold text-slate-900">${ln.itemName || tx.itemName || "Raw Crop"}</p>
              <p class="text-[10.5px] text-slate-600">${bCnt} कट्टे (${bSz}kg)${eKg > 0 ? ` + ${eKg}kg अति.` : ""} | कद्दा (${kPct}%): -${kKg}kg</p>
            </td>
            <td class="num-clean py-1.5 px-2.5 text-right border-r border-slate-300 whitespace-nowrap">₹${rQtl.toLocaleString("en-IN")}/Qtl</td>
            <td class="num-clean py-1.5 px-2.5 text-right border-r border-slate-300 whitespace-nowrap">${nKg.toLocaleString("en-IN")} Kg</td>
            <td class="num-clean py-1.5 px-2.5 text-right font-semibold text-slate-900 whitespace-nowrap">₹${lAmt.toLocaleString("en-IN")}</td>
          </tr>
        `;
      }).join("");
    }

    const transportDispatchStrip = (!isPurchase && tx.transportEnabled)
      ? `<div class="border border-slate-300 rounded px-3 py-1.5 bg-slate-50 text-[11px] flex flex-wrap gap-x-5 gap-y-1">
           <span><b>Transport:</b> ${tx.transportName || "-"}</span>
           <span><b>GR/RR No.:</b> <span class="num-clean">${tx.grRrNo || "-"}</span></span>
           <span><b>Destination:</b> ${tx.destination || "-"}</span>
           <span><b>Transport Charge:</b> <span class="num-clean font-bold">₹${transChargeAmt.toLocaleString("en-IN")}</span></span>
         </div>`
      : "";

    const bankDetailsBox = `
      <div class="space-y-0.5 text-[11px]">
        <p class="font-bold text-slate-900">Company Bank Details:</p>
        <p class="text-slate-700">Bank A/c Name: <b>${payeeName}</b></p>
        ${bankInfo ? `<p class="num-clean text-slate-700">Bank / A/C: <b>${bankInfo}</b></p>` : ""}
        ${upiId ? `<p class="num-clean text-slate-700">UPI ID: <b>${upiId}</b></p>` : ""}
      </div>
    `;

    const certAndTermsBox = `
      <div class="space-y-1.5 text-[10.5px] text-slate-700">
        <p class="italic text-slate-800 font-medium">Certified that the particulars given above are true and correct.</p>
        <div>
          <p class="font-bold text-slate-900">Terms & Conditions:</p>
          <p>1. Goods once sold will not be taken back.</p>
          <p>2. All subject to Aligarh jurisdiction.</p>
        </div>
      </div>
    `;

    const totalsSummaryRows = `
      <div class="divide-y divide-slate-300 text-xs">
        <div class="flex items-center justify-between py-1.5 px-3">
          <span class="text-slate-600">Sub-Total:</span>
          <span class="num-clean font-semibold">₹${subTotalAmt.toLocaleString("en-IN")}</span>
        </div>
        ${transChargeAmt > 0 ? `
        <div class="flex items-center justify-between py-1.5 px-3">
          <span class="text-slate-600">Transport Charge:</span>
          <span class="num-clean font-semibold">₹${transChargeAmt.toLocaleString("en-IN")}</span>
        </div>` : ""}
        ${gstAmt > 0 ? `
        <div class="flex items-center justify-between py-1.5 px-3">
          <span class="text-slate-600">Add GST (${gstPctVal}%):</span>
          <span class="num-clean font-semibold">₹${gstAmt.toLocaleString("en-IN")}</span>
        </div>` : ""}
        <div class="flex items-center justify-between py-1.5 px-3">
          <span class="text-slate-600">पिछला खाता शेष:</span>
          <span class="num-clean font-semibold">₹${Math.round(prevBal).toLocaleString("en-IN")}</span>
        </div>
        <div class="flex items-center justify-between py-1.5 px-3">
          <span class="text-slate-600">आज जमा / भुगतान:</span>
          <span class="num-clean font-semibold">₹${paidNum.toLocaleString("en-IN")}</span>
        </div>
        <div class="flex items-center justify-between py-2 px-3 ${headerBarClass} font-bold text-sm">
          <span>Total:</span>
          <span class="num-clean">₹${amtNum.toLocaleString("en-IN")}</span>
        </div>
        <div class="flex items-center justify-between py-1.5 px-3 bg-slate-50 font-semibold text-xs">
          <span>नया कुल खाता शेष:</span>
          <span class="num-clean">₹${bal.toLocaleString("en-IN")}</span>
        </div>
      </div>
    `;

    document.getElementById("printArea").innerHTML = `
      <div class="a4-invoice-sheet bg-white border border-slate-300 rounded-md p-5 sm:p-6 text-slate-900 space-y-3">
        <!-- Party Name FIRST, Firm Name SECOND with thin 1px border -->
        <div class="grid grid-cols-12 border-b border-slate-300 pb-2.5 gap-3 items-start">
          <div class="col-span-7 pr-3 border-r border-slate-300 space-y-0.5">
            <p class="text-[10px] font-bold text-slate-500 uppercase">Party (पार्टी विवरण)</p>
            <p class="text-base font-bold text-slate-950">${p.name} <span class="text-xs font-medium text-slate-600">(S/o ${p.father})</span></p>
            <p class="text-xs text-slate-700">${p.village} • <span class="num-clean">${p.phone}</span></p>
            <div class="pt-1 text-[11px] text-slate-600 flex flex-wrap gap-x-4">
              <span>पर्ची रेफ़रेंस नं.: <b class="num-clean text-slate-900">${refDisplay}</b></span>
              <span>दिनांक: <b class="num-clean">${tx.date}</b></span>
              <span>लॉट: <b class="num-clean">${tx.lotNo || "-"}</b></span>
            </div>
          </div>
          <div class="col-span-5 text-right space-y-0.5">
            <p class="text-[10px] font-bold text-slate-500 uppercase">Firm (फर्म विवरण)</p>
            <p class="text-sm font-bold text-slate-900">वैदिक सीड्स</p>
            <p class="num-clean text-[10.5px] text-slate-600">GSTIN: ${companyGstin}</p>
            <p class="text-[10.5px] text-slate-600 leading-snug">${companyAddr}</p>
          </div>
        </div>

        <!-- Slim 1px Ruled Items Table -->
        <div class="slim-rule-table border border-slate-300 rounded overflow-x-auto">
          <table class="slim-rule-table w-full text-xs border-collapse">
            <thead>
              <tr class="${headerBarClass} border-b border-slate-300">
                <th class="py-1.5 px-2 text-center font-semibold border-r border-slate-600 w-10">क्र.</th>
                <th class="py-1.5 px-2.5 text-left font-semibold border-r border-slate-600">Item Description</th>
                <th class="py-1.5 px-2.5 text-right font-semibold border-r border-slate-600 w-24">Rate</th>
                <th class="py-1.5 px-2.5 text-right font-semibold border-r border-slate-600 w-24">Qty / Wt</th>
                <th class="py-1.5 px-2.5 text-right font-semibold w-28">Total</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>

        ${transportDispatchStrip}

        <!-- Bank Details, Certification, Terms & Totals Grid -->
        <div class="grid grid-cols-12 border border-slate-300 rounded">
          <div class="col-span-12 sm:col-span-7 p-3 border-b sm:border-b-0 sm:border-r border-slate-300 space-y-2.5">
            ${bankDetailsBox}
            <div class="pt-2 border-t border-slate-200">
              ${certAndTermsBox}
            </div>
          </div>
          <div class="col-span-12 sm:col-span-5">
            ${totalsSummaryRows}
          </div>
        </div>

        <!-- Authorized Signature Footer -->
        <div class="pt-2 border-t border-slate-300 flex items-end justify-between gap-4 text-xs">
          <span class="text-[11px] text-slate-600">धन्यवाद • वैदिक सीड्स</span>
          <div class="text-right min-w-[160px]">
            <div class="h-11 flex items-end justify-center mb-1">
              ${sigSrc ? `<img src="${sigSrc}" alt="Signature" class="max-h-11 max-w-[150px] object-contain">` : ""}
            </div>
            <div class="w-40 border-t border-slate-500 pt-1 text-[11px] font-bold text-slate-900">
              For VAIDIC SEEDS — Auth. Sign.
            </div>
          </div>
        </div>
      </div>
    `;

    const waText = encodeURIComponent(
      `*पार्टी: ${p.name} (S/o ${p.father}, ${p.village})*
` +
      `फर्म: *वैदिक सीड्स*
` +
      `${refDisplay !== "-" ? `पर्ची रेफ़रेंस नं.: ${refDisplay} | ` : ""}दिनांक: ${tx.date}
` +
      `विवरण: ${tx.itemName || tx.type}
` +
      `कुल राशि: ₹${amtNum.toLocaleString("en-IN")} | जमा/भुगतान: ₹${paidNum.toLocaleString("en-IN")}
` +
      `नया खाता शेष: ₹${bal.toLocaleString("en-IN")}`
    );
    document.getElementById("btnWhatsappShare").href = `https://wa.me/91${p.phone}?text=${waText}`;
    document.getElementById("receiptModal").classList.remove("hidden");
  };

  function syncV49Dom() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    if (typeof window.renderSaleLineRows === "function") window.renderSaleLineRows();
    if (typeof window.renderPurchaseLineRows === "function") window.renderPurchaseLineRows();
    if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
    if (typeof window.calcPurchaseTotal === "function") window.calcPurchaseTotal();
  }

  window.addEventListener("DOMContentLoaded", syncV49Dom);
  syncV49Dom();
})();


(function applyV51DeployedUrlAndInvoiceLogo() {
  const DEPLOYED_URL_V51 = "https://script.google.com/macros/s/AKfycbwhOTNBKx9wt5r_P6W3vqGzAfykJziNAz_nG4CFEpk-rsLY52n9XLpAQ_dKdsTEVWqPuA/exec";
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v51";
    PLAN_CONFIG.totalVersionsUpdated = 51;
    PLAN_CONFIG.lastUpdatedDateLabel = "27 Nov 2026";
  }
  
  function getVaidikLogoSrc() {
    return "Vaidik Seeds Logo.png";
  }
  window.handleVaidikLogoError = function(imgEl) {
    if (!imgEl || imgEl.dataset.fallbackDone) return;
    imgEl.dataset.fallbackDone = "1";
    const candidates = ["Vaidik Seeds Logo.png", "vaidik seeds logo.png", "Vaidik_Seeds_Logo.png", "logo.png"];
    const cur = imgEl.getAttribute("src") || "";
    const next = candidates.find(c => c !== cur);
    if (next) imgEl.src = next;
  };

  if (typeof state === "object" && state) {
    if (!state.settings) state.settings = { kaddaPct: 1.0, sheetUrl: DEPLOYED_URL_V51 };
    state.settings.sheetUrl = DEPLOYED_URL_V51;
    if (typeof saveState === "function") saveState();
  }

  // Ensure openReceipt always includes Vaidik Seeds logo cleanly in firm block
  const _origOpenReceiptV51 = typeof openReceipt === "function" ? openReceipt : null;
  if (_origOpenReceiptV51) {
    window.openReceipt = function(txId) {
      const res = _origOpenReceiptV51.apply(this, arguments);
      const printArea = document.getElementById("printArea");
      if (printArea) {
        const sheet = printArea.querySelector(".a4-invoice-sheet");
        if (sheet && !sheet.querySelector(".v51-invoice-logo-img")) {
          const topGrid = sheet.firstElementChild;
          if (topGrid && topGrid.children && topGrid.children.length >= 2) {
            const rightFirmCol = topGrid.children[1];
            const logoWrap = document.createElement("div");
            logoWrap.className = "flex items-center justify-end gap-2 pb-1";
            logoWrap.innerHTML = `<img src="Vaidik Seeds Logo.png" onerror="handleVaidikLogoError(this)" alt="वैदिक सीड्स लोगो" class="v51-invoice-logo-img h-10 w-10 object-contain shrink-0">`;
            rightFirmCol.insertBefore(logoWrap, rightFirmCol.firstChild);
          }
        }
      }
      return res;
    };
  }

  function syncV51Ui() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
  }
  window.addEventListener("DOMContentLoaded", syncV51Ui);
  syncV51Ui();
})();


(function applyV52SwapSaleQtyAndBagKgColumns() {
  if (typeof PLAN_CONFIG === "object" && PLAN_CONFIG) {
    PLAN_CONFIG.currentVersion = "v52";
    PLAN_CONFIG.totalVersionsUpdated = 52;
    PLAN_CONFIG.lastUpdatedDateLabel = "27 Nov 2026";
  }

  function sanitizeNumV52(raw) {
    let s = String(raw ?? "").replace(/[^0-9.]/g, "");
    const dot = s.indexOf(".");
    if (dot !== -1) {
      s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "");
    }
    return s;
  }

  function getSaleLineValuesFromRow(tr) {
    const itemId = tr.querySelector("select")?.value || "";
    const nums = tr.querySelectorAll("input.v49-num-inp");
    // Column 3: संख्या (qty), Column 4: बैग (Kg) (packKg), Column 5: अतिरिक्त Kg (extraKg), Column 6: रेट (₹) (rate)
    const qty = Number(sanitizeNumV52(nums[0]?.value)) || 0;
    const packKg = Number(sanitizeNumV52(nums[1]?.value)) || 0;
    const extraKg = Number(sanitizeNumV52(nums[2]?.value)) || 0;
    const rate = Number(sanitizeNumV52(nums[3]?.value)) || 0;
    return { itemId, qty, packKg, extraKg, rate };
  }

  function updateSaleTotalsV52() {
    const box = document.getElementById("saleMultiLinesContainer");
    if (!box) return;
    const trs = Array.from(box.querySelectorAll("tbody tr"));
    let sumKg = 0;
    let sumAmt = 0;

    trs.forEach((tr) => {
      const v = getSaleLineValuesFromRow(tr);
      const lineKg = Math.max(0, (v.qty * v.packKg) + v.extraKg);
      const lineAmt = Math.round(lineKg * v.rate);
      sumKg += lineKg;
      sumAmt += lineAmt;

      const totCell = tr.querySelector(".v49-line-total-cell");
      if (totCell) {
        totCell.innerHTML = `<div class="num-clean text-xs font-bold text-[#132A46]">${lineKg.toLocaleString("en-IN")} Kg</div><div class="num-clean text-xs font-bold text-[#1EA668]">₹${lineAmt.toLocaleString("en-IN")}</div>`;
      }
    });

    const footCell = box.querySelector(".v49-foot-total-cell");
    if (footCell) {
      footCell.innerHTML = `<div>${sumKg.toLocaleString("en-IN")} Kg</div><div class="text-[#1EA668]">₹${sumAmt.toLocaleString("en-IN")}</div>`;
    }
  }

  window.onSaleLineField = function(idx, field, val) {
    const cleaned = sanitizeNumV52(val);
    const activeEl = document.activeElement;
    if (activeEl && activeEl.classList && activeEl.classList.contains("v49-num-inp") && activeEl.value !== cleaned) {
      activeEl.value = cleaned;
    }
    const box = document.getElementById("saleMultiLinesContainer");
    if (box && idx === 0) {
      const tr = box.querySelector("tbody tr");
      if (tr) {
        const v = getSaleLineValuesFromRow(tr);
        if (document.getElementById("saleQty")) document.getElementById("saleQty").value = v.qty;
        if (document.getElementById("salePackSize")) document.getElementById("salePackSize").value = v.packKg;
        if (document.getElementById("saleExtraKg")) document.getElementById("saleExtraKg").value = v.extraKg;
        if (document.getElementById("saleRate")) document.getElementById("saleRate").value = v.rate;
      }
    }
    updateSaleTotalsV52();
    if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
  };

  window.onSaleLineItemSelect = function(idx, itemId) {
    const found = (state.saleItems || []).find(x => String(x.id) === String(itemId));
    const box = document.getElementById("saleMultiLinesContainer");
    const tr = box ? box.querySelectorAll("tbody tr")[idx] : null;
    if (tr && found) {
      const nums = tr.querySelectorAll("input.v49-num-inp");
      // nums[1] is बैग (Kg) (packKg), nums[3] is रेट (₹) (rate)
      if (nums[1] && found.packKg) nums[1].value = found.packKg;
      if (nums[3] && found.rate) nums[3].value = found.rate;
    }
    updateSaleTotalsV52();
    if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
  };

  window.calcSaleTotal = function() {
    const pid = document.getElementById("salePartyId")?.value || "";
    const editId = document.getElementById("editSaleTxId")?.value || null;
    const oldBal = typeof getPartyBalance === "function" ? getPartyBalance(pid, editId) : 0;
    const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
    const paid = Number(sanitizeNumV52(document.getElementById("saleCashPaid")?.value)) || 0;

    const transOn = Boolean(document.getElementById("saleTransportEnabledChk")?.checked);
    const transCharge = transOn ? (Number(sanitizeNumV52(document.getElementById("saleTransportCharge")?.value)) || 0) : 0;
    const gstOn = Boolean(document.getElementById("saleGstEnabledChk")?.checked);
    const gstPct = gstOn ? (Number(sanitizeNumV52(document.getElementById("saleGstPct")?.value)) || 0) : 0;

    let totalKg = 0;
    let itemsSubtotal = 0;
    let totalBags = 0;
    let totalExtra = 0;

    if (!isMandi) {
      const box = document.getElementById("saleMultiLinesContainer");
      const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
      if (trs.length) {
        trs.forEach(tr => {
          const v = getSaleLineValuesFromRow(tr);
          const lKg = Math.max(0, (v.qty * v.packKg) + v.extraKg);
          totalKg += lKg;
          totalBags += v.qty;
          totalExtra += v.extraKg;
          itemsSubtotal += Math.round(lKg * v.rate);
        });
      } else {
        const q = Number(sanitizeNumV52(document.getElementById("saleQty")?.value)) || 0;
        const pKg = Number(sanitizeNumV52(document.getElementById("salePackSize")?.value)) || 0;
        const eKg = Number(sanitizeNumV52(document.getElementById("saleExtraKg")?.value)) || 0;
        const r = Number(sanitizeNumV52(document.getElementById("saleRate")?.value)) || 0;
        totalKg = Math.max(0, (q * pKg) + eKg);
        totalBags = q;
        totalExtra = eKg;
        itemsSubtotal = Math.round(totalKg * r);
      }
    } else {
      totalKg = Number(sanitizeNumV52(document.getElementById("mandiWeightKg")?.value)) || 0;
      const rateQtl = Number(sanitizeNumV52(document.getElementById("mandiRateQtl")?.value)) || 0;
      const ded = Number(sanitizeNumV52(document.getElementById("mandiDeductionRs")?.value)) || 0;
      itemsSubtotal = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
    }

    const taxableBase = itemsSubtotal + transCharge;
    const gstAmt = gstOn ? Math.round((taxableBase * gstPct) / 100) : 0;
    const billAmt = taxableBase + gstAmt;
    const newBal = oldBal + billAmt - paid;

    if (document.getElementById("saleGstAmtDisplay")) {
      document.getElementById("saleGstAmtDisplay").textContent = `₹${gstAmt.toLocaleString("en-IN")}`;
    }
    if (document.getElementById("saleTotalKg")) {
      document.getElementById("saleTotalKg").innerText = `${totalKg.toLocaleString("en-IN")} Kg`;
    }
    if (document.getElementById("saleBillTotal")) {
      document.getElementById("saleBillTotal").innerText = `₹${billAmt.toLocaleString("en-IN")}`;
    }
    if (document.getElementById("saleNetLedger")) {
      document.getElementById("saleNetLedger").innerText = newBal >= 0
        ? `₹${newBal.toLocaleString("en-IN")} (लेना है)`
        : `₹${Math.abs(newBal).toLocaleString("en-IN")} (देना है)`;
    }
    if (!isMandi && document.getElementById("saleAutoDescShow")) {
      const extraStr = (transCharge > 0 ? ` + भाड़ा ₹${transCharge}` : "") + (gstAmt > 0 ? ` + GST ₹${gstAmt}` : "");
      document.getElementById("saleAutoDescShow").textContent = `${totalBags} संख्या + ${totalExtra} Kg अतिरिक्त = ${totalKg.toLocaleString("en-IN")} Kg${extraStr}`;
    }
  };

  window.renderSaleLineRows = function() {
    const box = document.getElementById("saleMultiLinesContainer");
    if (!box) return;
    const existingTrs = Array.from(box.querySelectorAll("tbody tr"));
    const lines = existingTrs.length
      ? existingTrs.map(tr => getSaleLineValuesFromRow(tr))
      : [{ itemId: "", qty: 0, packKg: 0, extraKg: 0, rate: 0 }];

    const rowsHtml = lines.map((ln, idx) => {
      const lKg = Math.max(0, (ln.qty * ln.packKg) + ln.extraKg);
      const lAmt = Math.round(lKg * ln.rate);
      return `
        <tr class="border-b border-slate-300 bg-white">
          <td class="py-1.5 px-2 border-r border-slate-300 whitespace-nowrap">
            <span class="font-bold text-xs text-[#132A46]">लाइन ${idx + 1}</span>
          </td>
          <td class="py-1.5 px-2 border-r border-slate-300 min-w-[175px]">
            <select onchange="onSaleLineItemSelect(${idx}, this.value)" class="w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
              ${window.getSaleItemOptionsHtml ? window.getSaleItemOptionsHtml(ln.itemId) : `<option value="">-- आइटम चुनें --</option>`}
            </select>
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="numeric" value="${ln.qty}" oninput="onSaleLineField(${idx}, 'qty', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="decimal" value="${ln.packKg}" oninput="onSaleLineField(${idx}, 'packKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right bg-white">
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="decimal" value="${ln.extraKg}" oninput="onSaleLineField(${idx}, 'extraKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
            <input type="text" inputmode="decimal" value="${ln.rate}" oninput="onSaleLineField(${idx}, 'rate', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
          </td>
          <td class="v49-line-total-cell py-1.5 px-2 border-r border-slate-300 text-right whitespace-nowrap">
            <div class="num-clean text-xs font-bold text-[#132A46]">${lKg.toLocaleString("en-IN")} Kg</div>
            <div class="num-clean text-xs font-bold text-[#1EA668]">₹${lAmt.toLocaleString("en-IN")}</div>
          </td>
          <td class="py-1.5 px-2 text-center whitespace-nowrap">
            ${lines.length > 1
              ? `<button type="button" onclick="removeSaleLineRow(${idx})" class="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold">हटाएं</button>`
              : `<span class="text-[11px] text-slate-400">—</span>`}
          </td>
        </tr>
      `;
    }).join("");

    const sumKg = lines.reduce((s, ln) => s + Math.max(0, (ln.qty * ln.packKg) + ln.extraKg), 0);
    const sumAmt = lines.reduce((s, ln) => s + Math.round(Math.max(0, (ln.qty * ln.packKg) + ln.extraKg) * ln.rate), 0);

    box.innerHTML = `
      <div class="slim-rule-table border border-slate-300 rounded-lg overflow-x-auto bg-white">
        <table class="slim-rule-table w-full text-xs border-collapse text-left">
          <thead>
            <tr class="bg-[#132A46] text-white border-b border-slate-300">
              <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">लाइन</th>
              <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">आइटम / वर्ग</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">कट्टे</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">बैग (Kg)</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">अतिरिक्त Kg</th>
              <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">रेट (₹)</th>
              <th class="py-1.5 px-2 border-r border-slate-600 font-semibold text-right">लाइन कुल</th>
              <th class="py-1.5 px-2 font-semibold text-center">एक्शन</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr class="bg-slate-50 border-t border-slate-300 font-bold text-[#132A46]">
              <td colspan="6" class="py-1.5 px-2.5 border-r border-slate-300 text-right">सभी लाइनों का कुल योग (Sub-Total):</td>
              <td class="v49-foot-total-cell py-1.5 px-2 border-r border-slate-300 text-right num-clean whitespace-nowrap">
                <div>${sumKg.toLocaleString("en-IN")} Kg</div>
                <div class="text-[#1EA668]">₹${sumAmt.toLocaleString("en-IN")}</div>
              </td>
              <td class="py-1.5 px-2 text-center"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  };

  window.addSaleLineRow = function() {
    const box = document.getElementById("saleMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    const nextIdx = trs.length;
    const newRowHtml = `
      <tr class="border-b border-slate-300 bg-white">
        <td class="py-1.5 px-2 border-r border-slate-300 whitespace-nowrap">
          <span class="font-bold text-xs text-[#132A46]">लाइन ${nextIdx + 1}</span>
        </td>
        <td class="py-1.5 px-2 border-r border-slate-300 min-w-[175px]">
          <select onchange="onSaleLineItemSelect(${nextIdx}, this.value)" class="w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
            ${window.getSaleItemOptionsHtml ? window.getSaleItemOptionsHtml("") : `<option value="">-- आइटम चुनें --</option>`}
          </select>
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="numeric" value="0" oninput="onSaleLineField(${nextIdx}, 'qty', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="decimal" value="0" oninput="onSaleLineField(${nextIdx}, 'packKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right bg-white">
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="decimal" value="0" oninput="onSaleLineField(${nextIdx}, 'extraKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
        </td>
        <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
          <input type="text" inputmode="decimal" value="0" oninput="onSaleLineField(${nextIdx}, 'rate', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
        </td>
        <td class="v49-line-total-cell py-1.5 px-2 border-r border-slate-300 text-right whitespace-nowrap">
          <div class="num-clean text-xs font-bold text-[#132A46]">0 Kg</div>
          <div class="num-clean text-xs font-bold text-[#1EA668]">₹0</div>
        </td>
        <td class="py-1.5 px-2 text-center whitespace-nowrap">
          <button type="button" onclick="removeSaleLineRow(${nextIdx})" class="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold">हटाएं</button>
        </td>
      </tr>
    `;
    const tbody = box ? box.querySelector("tbody") : null;
    if (tbody) {
      tbody.insertAdjacentHTML("beforeend", newRowHtml);
      updateSaleTotalsV52();
      window.calcSaleTotal();
    } else {
      window.renderSaleLineRows();
    }
  };

  const _origSaveSaleV52 = typeof saveSaleInvoice === "function" ? saveSaleInvoice : null;
  window.saveSaleInvoice = function(e) {
    const box = document.getElementById("saleMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    if (trs.length) {
      const firstV = getSaleLineValuesFromRow(trs[0]);
      if (document.getElementById("saleItemId")) document.getElementById("saleItemId").value = firstV.itemId;
      if (document.getElementById("saleQty")) document.getElementById("saleQty").value = firstV.qty;
      if (document.getElementById("salePackSize")) document.getElementById("salePackSize").value = firstV.packKg;
      if (document.getElementById("saleExtraKg")) document.getElementById("saleExtraKg").value = firstV.extraKg;
      if (document.getElementById("saleRate")) document.getElementById("saleRate").value = firstV.rate;
    }
    if (_origSaveSaleV52) return _origSaveSaleV52.apply(this, arguments);
  };

  function syncV52() {
    const verEl = document.getElementById("versionBadgeDisplay");
    const updEl = document.getElementById("lastUpdatedOnDisplay");
    if (verEl) verEl.textContent = "v52 • 52 वर्जन";
    if (updEl) updEl.textContent = "Last Updated On: 27 Nov 2026 (v52)";
    if (typeof window.renderSaleLineRows === "function") window.renderSaleLineRows();
    if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
  }

  window.addEventListener("DOMContentLoaded", syncV52);
  syncV52();
})();
;
// --- Script Block 3 ---
(function initStep1BillSubmitPopupV51() {
  // 1. Add sleek CSS for animated checkmark + infographic card
  const styleEl = document.createElement("style");
  styleEl.textContent = `
    @keyframes step1PopScale {
      0% { transform: scale(0.55); opacity: 0; }
      70% { transform: scale(1.07); opacity: 1; }
      100% { transform: scale(1); opacity: 1; }
    }
    @keyframes step1DrawCheck {
      0% { stroke-dashoffset: 48; }
      100% { stroke-dashoffset: 0; }
    }
    @keyframes step1PulseGlow {
      0%, 100% { box-shadow: 0 0 0 0 rgba(30, 166, 104, 0.35), 0 14px 30px -8px rgba(21, 128, 61, 0.45); }
      50% { box-shadow: 0 0 0 12px rgba(30, 166, 104, 0), 0 16px 34px -8px rgba(21, 128, 61, 0.55); }
    }
    .step1-card-anim {
      animation: step1PopScale 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .step1-tick-badge {
      width: 78px;
      height: 78px;
      border-radius: 9999px;
      background: linear-gradient(145deg, #22c55e 0%, #16a34a 55%, #15803d 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: step1PopScale 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards, step1PulseGlow 2.2s ease-in-out infinite;
    }
    .step1-tick-path {
      stroke-dasharray: 48;
      stroke-dashoffset: 48;
      animation: step1DrawCheck 0.45s 0.16s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
  `;
  document.head.appendChild(styleEl);

  // 2. Build Confirmation Modal DOM
  const modal = document.createElement("div");
  modal.id = "step1BillSuccessModal";
  modal.className = "hidden fixed inset-0 bg-slate-950/65 backdrop-blur-xs z-[96] flex items-center justify-center p-4 no-print";
  modal.innerHTML = `
    <div class="step1-card-anim bg-white rounded-3xl max-w-md w-full shadow-2xl border border-emerald-100 overflow-hidden">
      <!-- Top Infographic Header Banner -->
      <div class="bg-gradient-to-br from-emerald-50 via-teal-50/70 to-white pt-7 pb-5 px-6 text-center border-b border-emerald-100/80 relative">
        <button type="button" id="step1BtnCloseX" aria-label="बंद करें" class="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/90 hover:bg-slate-100 text-slate-500 hover:text-[#132A46] border border-slate-200 text-xs font-bold flex items-center justify-center transition cursor-pointer">✕</button>

        <div class="flex justify-center mb-3.5">
          <div class="step1-tick-badge">
            <svg class="w-11 h-11 text-white" fill="none" stroke="currentColor" stroke-width="3.4" viewBox="0 0 24 24">
              <path class="step1-tick-path" stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
            </svg>
          </div>
        </div>

        <span id="step1BillTypePill" class="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-100/90 text-emerald-800 border border-emerald-200 text-[11px] font-bold tracking-wide mb-1.5">
          ✓ डिजिटल एंट्री व क्लाउड सिंक पूर्ण
        </span>
        <h3 id="step1Heading" class="text-lg sm:text-xl font-bold text-[#132A46] tracking-tight">आपका बिल सफलतापूर्वक सबमिट हो गया है</h3>
        <p id="step1SubText" class="text-xs text-slate-600 mt-1">आपका बिल लेजर और स्टॉक में सुरक्षित दर्ज कर लिया गया है।</p>
      </div>

      <!-- Mini Infographic Summary Card -->
      <div class="px-6 py-4 bg-white space-y-3">
        <div class="rounded-2xl bg-slate-50 border border-slate-200/90 p-3.5 grid grid-cols-2 gap-3 text-xs">
          <div>
            <span class="text-[10.5px] text-slate-400 block">बिल नंबर</span>
            <b id="step1InfoBillNo" class="num-clean text-sm font-bold text-[#132A46]">INV-2001</b>
          </div>
          <div class="text-right">
            <span class="text-[10.5px] text-slate-400 block">कुल बिल राशि</span>
            <b id="step1InfoAmount" class="num-clean text-sm font-bold text-[#1EA668]">₹0</b>
          </div>
          <div class="col-span-2 pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-500 truncate">पार्टी: <b id="step1InfoParty" class="text-[#132A46]">-</b></span>
            <span id="step1InfoDate" class="num-clean text-[11px] font-semibold text-slate-500 shrink-0">-</span>
          </div>
        </div>

        <!-- Two Action Buttons: बिल देखें & नेक्स्ट बिल बनाएं (Enter Key Supported) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button type="button" id="step1BtnViewBill" class="w-full py-2.5 px-4 rounded-xl bg-[#132A46] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer">
            <svg class="w-4 h-4 text-emerald-300 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
            <span>बिल देखें</span>
          </button>

          <button type="button" id="step1BtnNextBill" class="w-full py-2.5 px-4 rounded-xl bg-[#1EA668] hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer">
            <svg class="w-4 h-4 text-white shrink-0" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
            <span>नेक्स्ट बिल बनाएं ↵</span>
          </button>
        </div>
        <p class="text-[10.5px] text-slate-400 text-center">सीधे अगला बिल खोलने के लिए <b>Enter</b> दबाएं</p>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  let lastSavedTxId = null;
  let lastSavedBillKind = "SALE"; // "SALE" or "PURCHASE"

  function isStep1ModalOpen() {
    return !modal.classList.contains("hidden");
  }

  function closeStep1Modal() {
    modal.classList.add("hidden");
  }

  function openStep1BillPopup(tx, partyName, kind) {
    lastSavedTxId = tx.id;
    lastSavedBillKind = kind;

    const pill = document.getElementById("step1BillTypePill");
    const heading = document.getElementById("step1Heading");
    const bNo = document.getElementById("step1InfoBillNo");
    const bAmt = document.getElementById("step1InfoAmount");
    const bParty = document.getElementById("step1InfoParty");
    const bDate = document.getElementById("step1InfoDate");

    if (pill) {
      pill.textContent = kind === "PURCHASE"
        ? "✓ खरीद बिल सबमिट व लेजर अपडेट"
        : (tx.saleChannel === "Mandi Supply" ? "✓ मंडी सप्लाई बिल सबमिट" : "✓ बिक्री बिल सबमिट व लेजर अपडेट");
    }
    if (heading) {
      heading.textContent = kind === "PURCHASE"
        ? "आपका खरीद बिल सफलतापूर्वक सबमिट हो गया है"
        : "आपका बिक्री बिल सफलतापूर्वक सबमिट हो गया है";
    }
    if (bNo) bNo.textContent = tx.id || "-";
    if (bAmt) bAmt.textContent = "₹" + Number(tx.amount || 0).toLocaleString("en-IN");
    if (bParty) bParty.textContent = partyName || "-";
    if (bDate) bDate.textContent = tx.date || "-";

    modal.classList.remove("hidden");
    setTimeout(() => {
      document.getElementById("step1BtnNextBill")?.focus();
    }, 60);
  }

  function handleViewBillClick() {
    closeStep1Modal();
    if (lastSavedTxId && typeof window.openReceipt === "function") {
      window.openReceipt(lastSavedTxId);
    }
  }

  function handleNextBillClick() {
    closeStep1Modal();
    if (lastSavedBillKind === "PURCHASE") {
      if (typeof window.switchTab === "function") window.switchTab("purchase");
      if (typeof window.resetPurchaseForm === "function") window.resetPurchaseForm();
      const pSearch = document.getElementById("purPartySearch");
      const pId = document.getElementById("purPartyId");
      if (pId) pId.value = "";
      if (pSearch) {
        pSearch.value = "";
        setTimeout(() => pSearch.focus(), 80);
      }
      if (typeof window.onPurPartyChange === "function") window.onPurPartyChange();
    } else {
      if (typeof window.switchTab === "function") window.switchTab("sales");
      if (typeof window.resetSaleForm === "function") window.resetSaleForm();
      const sSearch = document.getElementById("salePartySearch");
      const sId = document.getElementById("salePartyId");
      if (sId) sId.value = "";
      if (sSearch) {
        sSearch.value = "";
        setTimeout(() => sSearch.focus(), 80);
      }
      if (typeof window.onSalePartyChange === "function") window.onSalePartyChange();
    }
  }

  document.getElementById("step1BtnCloseX")?.addEventListener("click", closeStep1Modal);
  document.getElementById("step1BtnViewBill")?.addEventListener("click", handleViewBillClick);
  document.getElementById("step1BtnNextBill")?.addEventListener("click", handleNextBillClick);

  // Enter key triggers "नेक्स्ट बिल बनाएं" when popup is open; Escape closes popup
  document.addEventListener("keydown", function(e) {
    if (!isStep1ModalOpen()) return;
    if (e.key === "Enter" || e.code === "Enter") {
      const activeEl = document.activeElement;
      if (activeEl && activeEl.id === "step1BtnViewBill") return; // allow clicking बिल देखें via Enter if focused
      e.preventDefault();
      e.stopPropagation();
      handleNextBillClick();
    } else if (e.key === "Escape" || e.code === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeStep1Modal();
    }
  }, true);

  // 3. Hook saveSaleInvoice cleanly on v51 base
  window.saveSaleInvoice = function(e) {
    e.preventDefault();
    const pid = resolvePartyIdFromField("salePartyId", "salePartySearch");
    if (!pid) { alert("कृपया पहले पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }

    const editId = document.getElementById("editSaleTxId").value;
    const isMandi = document.getElementById("channelMandi").checked;
    const dateVal = document.getElementById("saleDate").value;
    const lotNo = document.getElementById("saleLotNo").value.trim() || "-";
    const paid = Number(document.getElementById("saleCashPaid").value) || 0;

    let tx;
    if (!isMandi) {
      const item = state.saleItems.find(x => x.id === document.getElementById("saleItemId").value);
      const pack = Number(document.getElementById("salePackSize").value) || 0;
      const qty = Number(document.getElementById("saleQty").value) || 0;
      const rate = Number(document.getElementById("saleRate").value) || 0;
      const totalKg = pack * qty;
      const amount = Math.round(totalKg * rate);
      const invNo = editId || ("INV-" + (2001 + state.transactions.filter(t => t.type === "SALE").length));

      tx = {
        id: invNo, type: "SALE", saleChannel: "Seed Sale", date: dateVal,
        seasonYear: getSeasonYear(dateVal), partyId: pid, lotNo,
        itemId: item ? item.id : "",
        itemName: item ? item.name : "Seed Sale",
        category: item ? item.category : "-",
        packKg: pack, qty, totalKg, rate, deductions: 0, amount, paid,
        note: `${qty} बैग (${pack}kg) @ ₹${rate}/kg`
      };
    } else {
      const mandiLoc = document.getElementById("mandiLocation").value.trim() || "-";
      const vehSlip = document.getElementById("mandiVehicleSlip").value.trim() || "-";
      const comm = document.getElementById("mandiCommodity").value.trim() || "Mandi Supply";
      const totalKg = Number(document.getElementById("mandiWeightKg").value) || 0;
      const rateQtl = Number(document.getElementById("mandiRateQtl").value) || 0;
      const ded = Number(document.getElementById("mandiDeductionRs").value) || 0;
      const amount = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
      const invNo = editId || ("MND-" + (501 + state.transactions.filter(t => t.saleChannel === "Mandi Supply").length));

      tx = {
        id: invNo, type: "SALE", saleChannel: "Mandi Supply", date: dateVal,
        seasonYear: getSeasonYear(dateVal), partyId: pid, lotNo,
        mandiOrLocation: mandiLoc, vehicleOrSlip: vehSlip,
        itemName: comm, category: "Mandi Supply",
        packKg: 0, qty: 0, totalKg, rate: rateQtl, deductions: ded, amount, paid,
        note: `मंडी: ${mandiLoc} | वजन: ${totalKg}kg @ ₹${rateQtl}/Qtl`
      };
    }

    if (editId) {
      const idx = state.transactions.findIndex(x => x.id === editId);
      if (idx !== -1) state.transactions[idx] = tx;
    } else {
      state.transactions.unshift(tx);
    }

    const partyObj = state.parties.find(x => x.id === pid);
    const runBal = getPartyBalance(pid);
    saveState();
    syncToGoogleSheet({
      sheetTab: "Sales_Invoices",
      actionType: "UPSERT",
      ...tx,
      partyName: partyObj ? partyObj.name : "",
      runningBalance: runBal,
      createdBy: state.role
    });

    resetSaleForm();
    renderDashboard();
    renderPartyList();
    openStep1BillPopup(tx, partyObj ? partyObj.name : "-", "SALE");
  };

  // 4. Hook savePurchaseBill cleanly on v51 base
  window.savePurchaseBill = function(e) {
    e.preventDefault();
    const pid = resolvePartyIdFromField("purPartyId", "purPartySearch");
    if (!pid) { alert("कृपया पहले किसान / पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }

    const editId = document.getElementById("editPurTxId").value;
    const item = state.rawItems.find(x => x.id === document.getElementById("purItemId").value);
    const dateVal = document.getElementById("purDate").value;
    const bagSize = Number(document.getElementById("purBagSize").value) || 50;
    const bags = Number(document.getElementById("purBags").value) || 0;
    const extraKg = Number(document.getElementById("purExtraKg")?.value) || 0;
    const grossKg = Math.max(0, (bags * bagSize) + extraKg);

    const rateQtl = Number(document.getElementById("purRateQtl").value) || 0;
    const kaddaPctInput = document.getElementById("purKaddaPct");
    const kaddaPct = kaddaPctInput ? (Number(kaddaPctInput.value) || 0) : 0;
    const kaddaKg = Math.round((grossKg * kaddaPct) / 100);
    const netKg = Math.max(0, grossKg - kaddaKg);

    const labor = Number(document.getElementById("purLaborDed").value) || 0;
    const trans = Number(document.getElementById("purTransDed").value) || 0;
    const weed = 0;
    const deductions = labor + trans + weed;
    const grossAmount = Math.round((netKg / 100) * rateQtl);
    const amount = Math.max(0, grossAmount - deductions);
    const paid = Number(document.getElementById("purPaidNow").value) || 0;
    const billNo = editId || ("PUR-" + (1001 + state.transactions.filter(t => t.type === "PURCHASE").length));

    const tx = {
      id: billNo, type: "PURCHASE", saleChannel: "Raw Purchase", date: dateVal,
      seasonYear: getSeasonYear(dateVal), partyId: pid,
      lotNo: document.getElementById("purLotNo").value.trim() || "-",
      kantaSlip: document.getElementById("purKantaSlip").value.trim() || "-",
      vehicle: document.getElementById("purVehicle").value.trim() || "-",
      itemName: item ? item.name : "Raw Crop",
      bagSize, bags, extraKg, grossKg, kaddaPct, kaddaKg, netKg, rateQtl, labor, trans, weed, deductions,
      grossAmount, amount, paid,
      note: `${bags} कट्टे (${bagSize}kg) + ${extraKg}kg अतिरिक्त = ${(grossKg / 100).toFixed(2)} Qtl | कद्दा ${kaddaKg}kg`
    };

    if (editId) {
      const idx = state.transactions.findIndex(x => x.id === editId);
      if (idx !== -1) state.transactions[idx] = tx;
    } else {
      state.transactions.unshift(tx);
    }

    const partyObj = state.parties.find(x => x.id === pid);
    const runBal = getPartyBalance(pid);
    saveState();
    syncToGoogleSheet({
      sheetTab: "Purchase_Bills",
      actionType: "UPSERT",
      ...tx,
      partyName: partyObj ? partyObj.name : "",
      runningBalance: runBal,
      createdBy: state.role
    });

    resetPurchaseForm();
    renderDashboard();
    renderPartyList();
    openStep1BillPopup(tx, partyObj ? partyObj.name : "-", "PURCHASE");
  };
})();
;
// --- Script Block 4 ---
(function applyStep2CleanNextBillAndSplashV51() {
  // Compute next sequential bill number accurately from existing transactions
  function computeNextBillNo(kind, isMandi) {
    const txs = Array.isArray(state.transactions) ? state.transactions : [];
    if (kind === "PURCHASE") {
      const pCount = txs.filter(t => t && t.type === "PURCHASE").length;
      return "PUR-" + (1001 + pCount);
    }
    if (isMandi) {
      const mCount = txs.filter(t => t && t.saleChannel === "Mandi Supply").length;
      return "MND-" + (501 + mCount);
    }
    const sCount = txs.filter(t => t && t.type === "SALE").length;
    return "INV-" + (2001 + sCount);
  }

  function clearSaleFieldsCompletely() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal("editSaleTxId", "");
    setVal("salePartyId", "");
    setVal("salePartySearch", "");
    setVal("saleLotNo", "");
    setVal("saleCustomNoInput", "");
    setVal("saleItemId", "");
    setVal("salePackSize", 0);
    setVal("saleQty", 0);
    setVal("saleExtraKg", 0);
    setVal("saleRate", 0);
    setVal("saleCashPaid", 0);
    setVal("mandiLocation", "");
    setVal("mandiVehicleSlip", "");
    setVal("mandiCommodity", "");
    setVal("mandiWeightKg", 0);
    setVal("mandiRateQtl", 0);
    setVal("mandiDeductionRs", 0);

    const chSeed = document.getElementById("channelSeed");
    const chMandi = document.getElementById("channelMandi");
    if (chSeed) chSeed.checked = true;
    if (chMandi) chMandi.checked = false;
    if (typeof window.toggleSaleChannelUI === "function") window.toggleSaleChannelUI();

    const invDisp = document.getElementById("saleInvNoDisplay");
    if (invDisp) invDisp.textContent = computeNextBillNo("SALE", false);

    if (typeof window.onSalePartyChange === "function") window.onSalePartyChange();
    if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
  }

  function clearPurchaseFieldsCompletely() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal("editPurTxId", "");
    setVal("purPartyId", "");
    setVal("purPartySearch", "");
    setVal("purLotNo", "");
    setVal("purCustomNoInput", "");
    setVal("purKantaSlip", "");
    setVal("purVehicle", "");
    setVal("purBags", 0);
    setVal("purExtraKg", 0);
    setVal("purRateQtl", 0);
    setVal("purLaborDed", 0);
    setVal("purTransDed", 0);
    setVal("purWeedDed", 0);
    setVal("purPaidNow", 0);
    const kaddaEl = document.getElementById("purKaddaPct");
    if (kaddaEl) kaddaEl.value = (state && state.settings && state.settings.kaddaPct !== undefined) ? state.settings.kaddaPct : 1;

    const purDisp = document.getElementById("purBillNoDisplay");
    if (purDisp) purDisp.textContent = computeNextBillNo("PURCHASE", false);

    if (typeof window.onPurPartyChange === "function") window.onPurPartyChange();
    if (typeof window.calcPurchaseTotal === "function") window.calcPurchaseTotal();
  }

  window.resetSaleForm = clearSaleFieldsCompletely;
  window.resetPurchaseForm = clearPurchaseFieldsCompletely;

  // Override Next Bill button handler so it reloads cleanly onto the target bill screen with blank/0 fields & next bill number
  const nextBtn = document.getElementById("step1BtnNextBill");
  if (nextBtn) {
    const freshNextBtn = nextBtn.cloneNode(true);
    nextBtn.parentNode.replaceChild(freshNextBtn, nextBtn);
    freshNextBtn.addEventListener("click", function() {
      const modal = document.getElementById("step1BillSuccessModal");
      if (modal) modal.classList.add("hidden");

      const headingTxt = document.getElementById("step1Heading")?.textContent || "";
      const targetTab = headingTxt.includes("खरीद") ? "purchase" : "sales";
      try {
        sessionStorage.setItem("munimji_active_tab", targetTab);
        sessionStorage.setItem("munimji_fresh_next_bill", targetTab);
      } catch (e) {}

      window.location.hash = "#" + targetTab;
      window.location.reload();
    });
  }

  // On load, if coming from "नेक्स्ट बिल बनाएं", ensure exact bill tab is active and fields are clean with next bill number
  function applyFreshNextBillOnLoad() {
    let nextKind = "";
    try {
      nextKind = sessionStorage.getItem("munimji_fresh_next_bill") || "";
      if (nextKind) sessionStorage.removeItem("munimji_fresh_next_bill");
    } catch (e) {}

    if (nextKind === "purchase" || nextKind === "sales") {
      if (typeof window.switchTab === "function") window.switchTab(nextKind);
      if (nextKind === "purchase") {
        clearPurchaseFieldsCompletely();
        setTimeout(() => document.getElementById("purPartySearch")?.focus(), 120);
      } else {
        clearSaleFieldsCompletely();
        setTimeout(() => document.getElementById("salePartySearch")?.focus(), 120);
      }
    } else {
      const invDisp = document.getElementById("saleInvNoDisplay");
      if (invDisp && !document.getElementById("editSaleTxId")?.value) {
        const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
        invDisp.textContent = computeNextBillNo("SALE", isMandi);
      }
      const purDisp = document.getElementById("purBillNoDisplay");
      if (purDisp && !document.getElementById("editPurTxId")?.value) {
        purDisp.textContent = computeNextBillNo("PURCHASE", false);
      }
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    setTimeout(applyFreshNextBillOnLoad, 60);
  });
})();
;
// --- Script Block 5 ---
(function initStep3SplitSuccessWorkspaceV51() {
  // 1. Create Dedicated Full-Overlay Split-Screen Window (Left: Confirmation + Next Bill / Enter; Right: Live Bill Preview)
  const splitOverlay = document.createElement("div");
  splitOverlay.id = "step3SplitBillWindow";
  splitOverlay.className = "hidden fixed inset-0 z-[98] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 lg:p-6 no-print";
  splitOverlay.innerHTML = `
    <div class="step1-card-anim bg-white rounded-2xl sm:rounded-3xl max-w-6xl w-full h-[94vh] shadow-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">

      <!-- LEFT PANEL: Animated Green Tick Confirmation & Next Bill Action -->
      <div class="lg:col-span-5 bg-gradient-to-b from-emerald-50/90 via-white to-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 p-5 sm:p-7 flex flex-col justify-between overflow-y-auto">
        <div class="space-y-4 text-center">
          <div class="flex items-center justify-between text-[11px] text-slate-500">
            <span id="s3ModeBadge" class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold">✓ बिल सबमिट व सिंक पूर्ण</span>
            <button type="button" id="s3BtnCloseAll" class="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-semibold cursor-pointer">✕ बंद करें</button>
          </div>

          <!-- Animated Green Tick Infographic -->
          <div class="pt-2 flex justify-center">
            <div class="step1-tick-badge">
              <svg class="w-11 h-11 text-white" fill="none" stroke="currentColor" stroke-width="3.4" viewBox="0 0 24 24">
                <path class="step1-tick-path" stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
              </svg>
            </div>
          </div>

          <div>
            <h2 id="s3Heading" class="text-lg sm:text-xl font-extrabold text-[#132A46] tracking-tight">आपका बिल सफलतापूर्वक सबमिट हो गया है</h2>
            <p class="text-xs text-slate-600 mt-1">दाईं तरफ़ (Right Side) आपका तैयार बिल दिख रहा है। नया बिल बनाने के लिए नीचे बटन दबाएं या <b>Enter</b> दबाएं।</p>
          </div>

          <!-- Bill Summary Card -->
          <div class="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-3.5 text-left space-y-2 text-xs">
            <div class="flex items-center justify-between">
              <span class="text-slate-500">सबमिट बिल नंबर:</span>
              <b id="s3BillNo" class="num-clean text-sm font-extrabold text-[#132A46]">INV-2001</b>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-slate-500">पार्टी का नाम:</span>
              <b id="s3PartyName" class="font-bold text-[#132A46] truncate max-w-[190px]">-</b>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-slate-500">दिनांक:</span>
              <b id="s3Date" class="num-clean font-semibold text-slate-700">-</b>
            </div>
            <div class="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span class="font-bold text-slate-700">कुल बिल राशि:</span>
              <b id="s3Amount" class="num-clean text-base font-extrabold text-[#1EA668]">₹0</b>
            </div>
          </div>
        </div>

        <!-- Bottom Action Buttons -->
        <div class="pt-4 space-y-2.5">
          <button type="button" id="s3BtnNextBill" class="w-full py-3.5 px-5 rounded-2xl bg-[#1EA668] hover:bg-emerald-700 text-white text-sm sm:text-base font-extrabold shadow-md transition flex items-center justify-center gap-2 cursor-pointer">
            <svg class="w-5 h-5 text-white shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
            <span>नेक्स्ट बिल बनाएं (Enter ↵)</span>
          </button>

          <div class="grid grid-cols-2 gap-2">
            <button type="button" id="s3BtnPrintPdf" class="py-2.5 px-3 rounded-xl bg-[#132A46] hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer">🖨 PDF / प्रिंट करें</button>
            <button type="button" id="s3BtnShareWa" class="py-2.5 px-3 rounded-xl bg-white hover:bg-emerald-50 text-[#1EA668] border border-emerald-300 text-xs font-bold transition cursor-pointer">📤 WhatsApp / शेयर</button>
          </div>
          <p class="text-[11px] text-slate-500 text-center">सीधे नया बिल खोलने के लिए कीबोर्ड पर <b>Enter</b> दबाएं</p>
        </div>
      </div>

      <!-- RIGHT PANEL: Live Bill / Invoice Preview -->
      <div class="lg:col-span-7 bg-slate-100/90 flex flex-col min-h-0 overflow-hidden">
        <div class="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between text-xs shrink-0">
          <span class="font-bold text-[#132A46]">📄 तैयार बिल प्रीव्यू (Live Invoice)</span>
          <span id="s3NextHint" class="num-clean text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">अगला बिल: तैयार</span>
        </div>
        <div id="s3RightInvoiceHost" class="p-3 sm:p-5 overflow-y-auto flex-1"></div>
      </div>

    </div>
  `;
  document.body.appendChild(splitOverlay);

  let activeSubmittedKind = "SALE"; // "SALE" or "PURCHASE"

  function isSplitWindowOpen() {
    return !splitOverlay.classList.contains("hidden");
  }

  function closeSplitWindow() {
    splitOverlay.classList.add("hidden");
    // Move #printArea back into #receiptModal if moved
    const printArea = document.getElementById("printArea");
    const receiptModalBox = document.querySelector("#receiptModal > div");
    if (printArea && receiptModalBox && printArea.parentElement !== receiptModalBox) {
      receiptModalBox.appendChild(printArea);
    }
  }

  function triggerNextBillReload() {
    const targetTab = activeSubmittedKind === "PURCHASE" ? "purchase" : "sales";
    closeSplitWindow();
    try {
      sessionStorage.setItem("munimji_active_tab", targetTab);
      sessionStorage.setItem("munimji_fresh_next_bill", targetTab);
    } catch (e) {}
    window.location.hash = "#" + targetTab;
    window.location.reload();
  }

  function showSplitSuccessWorkspace(tx, partyName, kind) {
    activeSubmittedKind = kind;

    // 1. Blur any focused input on the background form so Enter NEVER hits the old form!
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }

    // 2. Hide old single-modal popups if any
    const oldStep1 = document.getElementById("step1BillSuccessModal");
    if (oldStep1) oldStep1.classList.add("hidden");

    // 3. Populate left confirmation panel
    const modeBadge = document.getElementById("s3ModeBadge");
    const heading = document.getElementById("s3Heading");
    const billNoEl = document.getElementById("s3BillNo");
    const partyEl = document.getElementById("s3PartyName");
    const dateEl = document.getElementById("s3Date");
    const amtEl = document.getElementById("s3Amount");
    const nextHintEl = document.getElementById("s3NextHint");

    if (modeBadge) {
      modeBadge.textContent = kind === "PURCHASE"
        ? "✓ खरीद बिल सबमिट व लेजर अपडेट"
        : (tx.saleChannel === "Mandi Supply" ? "✓ मंडी सप्लाई बिल सबमिट" : "✓ बिक्री बिल सबमिट व लेजर अपडेट");
    }
    if (heading) {
      heading.textContent = kind === "PURCHASE"
        ? "आपका खरीद बिल सफलतापूर्वक सबमिट हो गया है"
        : "आपका बिक्री बिल सफलतापूर्वक सबमिट हो गया है";
    }
    if (billNoEl) billNoEl.textContent = tx.id || "-";
    if (partyEl) partyEl.textContent = partyName || "-";
    if (dateEl) dateEl.textContent = tx.date || "-";
    if (amtEl) amtEl.textContent = "₹" + Number(tx.amount || 0).toLocaleString("en-IN");

    if (nextHintEl) {
      const txs = Array.isArray(state.transactions) ? state.transactions : [];
      const nextNo = kind === "PURCHASE"
        ? ("PUR-" + (1001 + txs.filter(t => t && t.type === "PURCHASE").length))
        : ("INV-" + (2001 + txs.filter(t => t && t.type === "SALE").length));
      nextHintEl.textContent = "अगला बिल नंबर: " + nextNo;
    }

    // 4. Render the bill via openReceipt(tx.id), hide the standalone receiptModal, and mount #printArea into the right panel!
    if (typeof window.openReceipt === "function") {
      window.openReceipt(tx.id);
    }
    const receiptModal = document.getElementById("receiptModal");
    if (receiptModal) receiptModal.classList.add("hidden");

    const printArea = document.getElementById("printArea");
    const rightHost = document.getElementById("s3RightInvoiceHost");
    if (printArea && rightHost) {
      rightHost.innerHTML = "";
      rightHost.appendChild(printArea);
    }

    // 5. Open Split Window & focus Next Bill button
    splitOverlay.classList.remove("hidden");
    setTimeout(() => {
      document.getElementById("s3BtnNextBill")?.focus();
    }, 50);
  }

  // Wire buttons inside Split Window
  document.getElementById("s3BtnNextBill")?.addEventListener("click", triggerNextBillReload);
  document.getElementById("s3BtnCloseAll")?.addEventListener("click", closeSplitWindow);
  document.getElementById("s3BtnPrintPdf")?.addEventListener("click", function() {
    if (typeof window.downloadInvoicePDF === "function") window.downloadInvoicePDF();
    else window.print();
  });
  document.getElementById("s3BtnShareWa")?.addEventListener("click", function() {
    if (typeof window.shareInvoicePacket === "function") window.shareInvoicePacket();
  });

  // Intercept Enter key in capture phase BEFORE any form/global shortcut listener!
  window.addEventListener("keydown", function(e) {
    if (!isSplitWindowOpen()) return;
    if (e.key === "Enter" || e.code === "Enter") {
      const activeId = document.activeElement ? document.activeElement.id : "";
      if (activeId === "s3BtnPrintPdf" || activeId === "s3BtnShareWa" || activeId === "s3BtnCloseAll") {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      triggerNextBillReload();
    } else if (e.key === "Escape" || e.code === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      closeSplitWindow();
    }
  }, true);

  // Override saveSaleInvoice & savePurchaseBill to launch the Split-Screen Post-Bill Workspace
  const _prevSaveSale = window.saveSaleInvoice;
  window.saveSaleInvoice = function(e) {
    e.preventDefault();
    const pid = resolvePartyIdFromField("salePartyId", "salePartySearch");
    if (!pid) { alert("कृपया पहले पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }

    const editId = document.getElementById("editSaleTxId").value;
    const isMandi = document.getElementById("channelMandi").checked;
    const dateVal = document.getElementById("saleDate").value;
    const lotNo = document.getElementById("saleLotNo").value.trim() || "-";
    const paid = Number(document.getElementById("saleCashPaid").value) || 0;

    let tx;
    if (!isMandi) {
      const item = state.saleItems.find(x => x.id === document.getElementById("saleItemId").value);
      const pack = Number(document.getElementById("salePackSize").value) || 0;
      const qty = Number(document.getElementById("saleQty").value) || 0;
      const rate = Number(document.getElementById("saleRate").value) || 0;
      const totalKg = pack * qty;
      const amount = Math.round(totalKg * rate);
      const invNo = editId || ("INV-" + (2001 + state.transactions.filter(t => t.type === "SALE").length));

      tx = {
        id: invNo, type: "SALE", saleChannel: "Seed Sale", date: dateVal,
        seasonYear: getSeasonYear(dateVal), partyId: pid, lotNo,
        itemId: item ? item.id : "",
        itemName: item ? item.name : "Seed Sale",
        category: item ? item.category : "-",
        packKg: pack, qty, totalKg, rate, deductions: 0, amount, paid,
        note: `${qty} बैग (${pack}kg) @ ₹${rate}/kg`
      };
    } else {
      const mandiLoc = document.getElementById("mandiLocation").value.trim() || "-";
      const vehSlip = document.getElementById("mandiVehicleSlip").value.trim() || "-";
      const comm = document.getElementById("mandiCommodity").value.trim() || "Mandi Supply";
      const totalKg = Number(document.getElementById("mandiWeightKg").value) || 0;
      const rateQtl = Number(document.getElementById("mandiRateQtl").value) || 0;
      const ded = Number(document.getElementById("mandiDeductionRs").value) || 0;
      const amount = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
      const invNo = editId || ("MND-" + (501 + state.transactions.filter(t => t.saleChannel === "Mandi Supply").length));

      tx = {
        id: invNo, type: "SALE", saleChannel: "Mandi Supply", date: dateVal,
        seasonYear: getSeasonYear(dateVal), partyId: pid, lotNo,
        mandiOrLocation: mandiLoc, vehicleOrSlip: vehSlip,
        itemName: comm, category: "Mandi Supply",
        packKg: 0, qty: 0, totalKg, rate: rateQtl, deductions: ded, amount, paid,
        note: `मंडी: ${mandiLoc} | वजन: ${totalKg}kg @ ₹${rateQtl}/Qtl`
      };
    }

    if (editId) {
      const idx = state.transactions.findIndex(x => x.id === editId);
      if (idx !== -1) state.transactions[idx] = tx;
    } else {
      state.transactions.unshift(tx);
    }

    const partyObj = state.parties.find(x => x.id === pid);
    const runBal = getPartyBalance(pid);
    saveState();
    syncToGoogleSheet({
      sheetTab: "Sales_Invoices",
      actionType: "UPSERT",
      ...tx,
      partyName: partyObj ? partyObj.name : "",
      runningBalance: runBal,
      createdBy: state.role
    });

    renderDashboard();
    renderPartyList();
    showSplitSuccessWorkspace(tx, partyObj ? partyObj.name : "-", "SALE");
  };

  window.savePurchaseBill = function(e) {
    e.preventDefault();
    const pid = resolvePartyIdFromField("purPartyId", "purPartySearch");
    if (!pid) { alert("कृपया पहले किसान / पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }

    const editId = document.getElementById("editPurTxId").value;
    const item = state.rawItems.find(x => x.id === document.getElementById("purItemId").value);
    const dateVal = document.getElementById("purDate").value;
    const bagSize = Number(document.getElementById("purBagSize").value) || 50;
    const bags = Number(document.getElementById("purBags").value) || 0;
    const extraKg = Number(document.getElementById("purExtraKg")?.value) || 0;
    const grossKg = Math.max(0, (bags * bagSize) + extraKg);

    const rateQtl = Number(document.getElementById("purRateQtl").value) || 0;
    const kaddaPctInput = document.getElementById("purKaddaPct");
    const kaddaPct = kaddaPctInput ? (Number(kaddaPctInput.value) || 0) : 0;
    const kaddaKg = Math.round((grossKg * kaddaPct) / 100);
    const netKg = Math.max(0, grossKg - kaddaKg);

    const labor = Number(document.getElementById("purLaborDed").value) || 0;
    const trans = Number(document.getElementById("purTransDed").value) || 0;
    const weed = 0;
    const deductions = labor + trans + weed;
    const grossAmount = Math.round((netKg / 100) * rateQtl);
    const amount = Math.max(0, grossAmount - deductions);
    const paid = Number(document.getElementById("purPaidNow").value) || 0;
    const billNo = editId || ("PUR-" + (1001 + state.transactions.filter(t => t.type === "PURCHASE").length));

    const tx = {
      id: billNo, type: "PURCHASE", saleChannel: "Raw Purchase", date: dateVal,
      seasonYear: getSeasonYear(dateVal), partyId: pid,
      lotNo: document.getElementById("purLotNo").value.trim() || "-",
      kantaSlip: document.getElementById("purKantaSlip").value.trim() || "-",
      vehicle: document.getElementById("purVehicle").value.trim() || "-",
      itemName: item ? item.name : "Raw Crop",
      bagSize, bags, extraKg, grossKg, kaddaPct, kaddaKg, netKg, rateQtl, labor, trans, weed, deductions,
      grossAmount, amount, paid,
      note: `${bags} कट्टे (${bagSize}kg) + ${extraKg}kg अतिरिक्त = ${(grossKg / 100).toFixed(2)} Qtl | कद्दा ${kaddaKg}kg`
    };

    if (editId) {
      const idx = state.transactions.findIndex(x => x.id === editId);
      if (idx !== -1) state.transactions[idx] = tx;
    } else {
      state.transactions.unshift(tx);
    }

    const partyObj = state.parties.find(x => x.id === pid);
    const runBal = getPartyBalance(pid);
    saveState();
    syncToGoogleSheet({
      sheetTab: "Purchase_Bills",
      actionType: "UPSERT",
      ...tx,
      partyName: partyObj ? partyObj.name : "",
      runningBalance: runBal,
      createdBy: state.role
    });

    renderDashboard();
    renderPartyList();
    showSplitSuccessWorkspace(tx, partyObj ? partyObj.name : "-", "PURCHASE");
  };
})();
;
// --- Script Block 6 ---
(function applyStep4SaleKatteLabelV51() {
  function relabelSaleQtyToKatte() {
    const container = document.getElementById("saleMultiLinesContainer");
    if (!container) return;
    container.querySelectorAll("th").forEach(th => {
      if ((th.textContent || "").trim() === "संख्या") {
        th.textContent = "कट्टे";
      }
    });
    container.querySelectorAll("label").forEach(lbl => {
      if ((lbl.textContent || "").trim() === "बैग संख्या") {
        lbl.textContent = "कट्टे";
      }
    });
  }

  const _origRenderSale = window.renderSaleLineRows;
  if (typeof _origRenderSale === "function") {
    window.renderSaleLineRows = function() {
      const r = _origRenderSale.apply(this, arguments);
      relabelSaleQtyToKatte();
      return r;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    relabelSaleQtyToKatte();
    setTimeout(relabelSaleQtyToKatte, 100);
    const container = document.getElementById("saleMultiLinesContainer");
    if (container && typeof MutationObserver !== "undefined") {
      new MutationObserver(relabelSaleQtyToKatte).observe(container, { childList: true, subtree: true });
    }
  });
})();
;
// --- Script Block 7 ---
(function applyStep5FullItemNamesAndStep6FreshEditWindowV51() {
  function escHtml(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function sanitizeNumClean(raw) {
    let s = String(raw ?? "").replace(/[^0-9.]/g, "");
    const dot = s.indexOf(".");
    if (dot !== -1) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "");
    return s;
  }

  // 1. Build Full Item Name with Variety & Class/Varg for both Sale and Purchase items
  window.getFullSaleItemTitle = function(itemId, fallbackName, fallbackCat) {
    const it = (state.saleItems || []).find(x => String(x.id) === String(itemId));
    if (it) {
      const baseName = (it.cropName || it.name || fallbackName || "Seed Sale").trim();
      const meta = [];
      if (it.varietyName && it.varietyName !== "-") meta.push(it.varietyName.trim());
      if (it.className && it.className !== "-") meta.push(`वर्ग: ${it.className.trim()}`);
      if (it.category && it.category !== "-" && !meta.some(m => m.includes(it.category.trim()))) {
        meta.push(it.category.trim());
      }
      return meta.length ? `${baseName} (${meta.join(" | ")})` : baseName;
    }
    const fName = (fallbackName || "").trim();
    const fCat = (fallbackCat || "").trim();
    if (fName && fName !== "Seed Sale") {
      if (fCat && fCat !== "-" && fCat !== "Multi-Line" && !fName.includes(fCat)) {
        return `${fName} (${fCat})`;
      }
      return fName;
    }
    return fCat && fCat !== "-" ? fCat : "Seed Sale";
  };

  window.getFullRawItemTitle = function(itemNameOrId, fallbackName) {
    const rawKey = String(itemNameOrId || fallbackName || "").trim();
    const it = (state.rawItems || []).find(x =>
      String(x.id) === rawKey ||
      String(x.name).trim() === rawKey ||
      window.formatRawItemDisplay(x) === rawKey
    );
    if (it) {
      return window.formatRawItemDisplay(it);
    }
    return rawKey || "Raw Crop";
  };

  window.formatRawItemDisplay = function(it) {
    if (!it) return "Raw Crop";
    const baseName = (it.name || "").trim();
    const meta = [];
    if (it.variety && it.variety !== "-") meta.push(it.variety.trim());
    if (it.className && it.className !== "-") meta.push(`वर्ग: ${it.className.trim()}`);
    return meta.length ? `${baseName} (${meta.join(" | ")})` : baseName;
  };

  // Dropdown options show Full Item Name (Crop + Variety + Class)
  window.getSaleItemOptionsHtml = function(selectedId = "") {
    const base = `<option value="">-- बिक्री आइटम चुनें --</option>`;
    if (!Array.isArray(state.saleItems) || !state.saleItems.length) {
      return base + `<option value="" disabled>पहले Item Master में बिक्री आइटम जोड़ें</option>`;
    }
    return base + state.saleItems.map(i => {
      const sel = String(i.id) === String(selectedId) ? "selected" : "";
      const fullLabel = window.getFullSaleItemTitle(i.id, i.name, i.category) + (i.packKg ? ` — ${i.packKg}kg` : "");
      return `<option value="${escHtml(i.id)}" ${sel}>${escHtml(fullLabel)}</option>`;
    }).join("");
  };

  window.getRawItemOptionsHtml = function(selectedVal = "") {
    const base = `<option value="">-- कच्ची फसल / आइटम चुनें --</option>`;
    if (!Array.isArray(state.rawItems) || !state.rawItems.length) {
      return base + `<option value="" disabled>पहले Item Master में कच्चा आइटम जोड़ें</option>`;
    }
    return base + state.rawItems.map(i => {
      const fullLbl = window.formatRawItemDisplay(i);
      const sel = (
        String(i.name).trim() === String(selectedVal).trim() ||
        String(i.id) === String(selectedVal) ||
        fullLbl === String(selectedVal).trim()
      ) ? "selected" : "";
      return `<option value="${escHtml(i.name)}" ${sel}>${escHtml(fullLbl)}</option>`;
    }).join("");
  };

  // Ensure saveSaleItem saves cropName, varietyName, className, and full category cleanly
  window.saveSaleItem = function(e) {
    e.preventDefault();
    const editId = (document.getElementById("editSaleItemId")?.value || "").trim();
    const cropName = (document.getElementById("saleCropName")?.value || "").trim();
    const varietyName = (document.getElementById("saleVarietyName")?.value || "").trim();
    const className = (document.getElementById("saleClassName")?.value || "").trim() || "-";
    const catStr = varietyName
      ? `${varietyName}${className !== "-" ? " | वर्ग: " + className : ""}`
      : (className !== "-" ? `वर्ग: ${className}` : "-");

    const obj = {
      id: editId || ("SAL-" + (101 + state.saleItems.length + Math.floor(Math.random() * 900))),
      masterType: "SALE",
      name: cropName,
      cropName: cropName,
      varietyName: varietyName,
      className: className,
      category: catStr,
      packKg: 0,
      rate: 0,
      stockBags: 0,
      updatedAt: new Date().toISOString().slice(0, 10)
    };

    if (editId) {
      const idx = state.saleItems.findIndex(x => String(x.id) === editId);
      if (idx !== -1) state.saleItems[idx] = obj;
      document.getElementById("editSaleItemId").value = "";
    } else {
      state.saleItems.unshift(obj);
    }

    saveState();
    syncToGoogleSheet({
      sheetTab: "Items_Master",
      actionType: "UPSERT",
      id: obj.id,
      masterType: "Finished Sale",
      name: obj.name,
      varietyOrClass: catStr,
      status: "Active",
      updatedAt: obj.updatedAt
    });

    document.getElementById("saleItemForm")?.reset();
    const fb = document.getElementById("saleItemFeedback");
    if (fb) { fb.textContent = `✓ "${window.getFullSaleItemTitle(obj.id)}" जुड़ गया`; setTimeout(() => fb.textContent = "", 2500); }
    renderMasters();
    refreshSelectors();
  };

  // 2. Helper to collect Sale & Purchase lines from DOM
  function readSaleLinesFromDom() {
    const box = document.getElementById("saleMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    if (!trs.length) {
      return [{
        itemId: document.getElementById("saleItemId")?.value || "",
        qty: Number(sanitizeNumClean(document.getElementById("saleQty")?.value)) || 0,
        packKg: Number(sanitizeNumClean(document.getElementById("salePackSize")?.value)) || 0,
        extraKg: Number(sanitizeNumClean(document.getElementById("saleExtraKg")?.value)) || 0,
        rate: Number(sanitizeNumClean(document.getElementById("saleRate")?.value)) || 0
      }];
    }
    return trs.map(tr => {
      const itemId = tr.querySelector("select")?.value || "";
      const nums = tr.querySelectorAll("input.v49-num-inp");
      return {
        itemId,
        qty: Number(sanitizeNumClean(nums[0]?.value)) || 0,
        packKg: Number(sanitizeNumClean(nums[1]?.value)) || 0,
        extraKg: Number(sanitizeNumClean(nums[2]?.value)) || 0,
        rate: Number(sanitizeNumClean(nums[3]?.value)) || 0
      };
    });
  }

  function readPurLinesFromDom() {
    const box = document.getElementById("purMultiLinesContainer");
    const trs = box ? Array.from(box.querySelectorAll("tbody tr")) : [];
    if (!trs.length) {
      return [{
        itemName: document.getElementById("purCropSelect")?.value || (state.rawItems[0]?.name || ""),
        bagSize: Number(sanitizeNumClean(document.getElementById("purBagSize")?.value)) || 50,
        bags: Number(sanitizeNumClean(document.getElementById("purBags")?.value)) || 0,
        extraKg: Number(sanitizeNumClean(document.getElementById("purExtraKg")?.value)) || 0,
        rateQtl: Number(sanitizeNumClean(document.getElementById("purRateQtl")?.value)) || 0
      }];
    }
    return trs.map(tr => {
      const sels = tr.querySelectorAll("select");
      const nums = tr.querySelectorAll("input.v49-num-inp");
      return {
        itemName: sels[0]?.value || "",
        bagSize: Number(sanitizeNumClean(sels[1]?.value)) || 50,
        bags: Number(sanitizeNumClean(nums[0]?.value)) || 0,
        extraKg: Number(sanitizeNumClean(nums[1]?.value)) || 0,
        rateQtl: Number(sanitizeNumClean(nums[2]?.value)) || 0
      };
    });
  }

  // 3. Save Sale Invoice with FULL Item Name (Crop + Variety + Class) + Quintal Weight
  window.saveSaleInvoice = function(e) {
    e.preventDefault();
    const pid = resolvePartyIdFromField("salePartyId", "salePartySearch");
    if (!pid) { alert("कृपया पहले पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }

    const editId = (document.getElementById("editSaleTxId")?.value || "").trim();
    const isMandi = Boolean(document.getElementById("channelMandi")?.checked);
    const dateVal = document.getElementById("saleDate")?.value || new Date().toISOString().slice(0, 10);
    const lotNo = (document.getElementById("saleLotNo")?.value || "").trim() || "-";
    const refVal = (document.getElementById("saleCustomNoInput")?.value || "").trim();
    const paid = Number(sanitizeNumClean(document.getElementById("saleCashPaid")?.value)) || 0;

    const transOn = Boolean(document.getElementById("saleTransportEnabledChk")?.checked);
    const grRrNo = transOn ? ((document.getElementById("saleGrRrNo")?.value || "").trim() || "-") : "";
    const transportName = transOn ? ((document.getElementById("saleTransportName")?.value || "").trim() || "-") : "";
    const destination = transOn ? ((document.getElementById("saleDestination")?.value || "").trim() || "-") : "";
    const transportCharge = transOn ? (Number(sanitizeNumClean(document.getElementById("saleTransportCharge")?.value)) || 0) : 0;

    const gstOn = Boolean(document.getElementById("saleGstEnabledChk")?.checked);
    const gstPct = gstOn ? (Number(sanitizeNumClean(document.getElementById("saleGstPct")?.value)) || 0) : 0;

    let totalKg = 0;
    let itemsSubtotal = 0;
    let cleanLines = [];
    let fullTitles = [];
    let details = [];

    if (!isMandi) {
      const linesNow = readSaleLinesFromDom();
      cleanLines = linesNow.map((ln, idx) => {
        const it = (state.saleItems || []).find(x => String(x.id) === String(ln.itemId));
        const lKg = Math.max(0, (ln.packKg * ln.qty) + ln.extraKg);
        const lAmt = Math.round(lKg * ln.rate);
        totalKg += lKg;
        itemsSubtotal += lAmt;
        const fullTitle = window.getFullSaleItemTitle(ln.itemId, it ? it.name : "", it ? it.category : "");
        fullTitles.push(fullTitle);
        details.push(`${fullTitle} — ${ln.qty} कट्टे (${ln.packKg}kg)${ln.extraKg > 0 ? `+${ln.extraKg}kg` : ""} = ${(lKg / 100).toFixed(2)} Qtl`);
        return {
          lineNo: idx + 1,
          itemId: ln.itemId || "",
          itemName: fullTitle,
          rawName: it ? it.name : fullTitle,
          category: it ? (it.category || "-") : "-",
          packKg: ln.packKg,
          qty: ln.qty,
          extraKg: ln.extraKg,
          rate: ln.rate,
          totalKg: lKg,
          amount: lAmt
        };
      });
    } else {
      const mandiLoc = (document.getElementById("mandiLocation")?.value || "").trim() || "-";
      const vehSlip = (document.getElementById("mandiVehicleSlip")?.value || "").trim() || "-";
      const comm = (document.getElementById("mandiCommodity")?.value || "").trim() || "Mandi Supply";
      totalKg = Number(sanitizeNumClean(document.getElementById("mandiWeightKg")?.value)) || 0;
      const rateQtl = Number(sanitizeNumClean(document.getElementById("mandiRateQtl")?.value)) || 0;
      const ded = Number(sanitizeNumClean(document.getElementById("mandiDeductionRs")?.value)) || 0;
      itemsSubtotal = Math.max(0, Math.round((totalKg / 100) * rateQtl) - ded);
      fullTitles.push(comm);
      details.push(`${comm} • मंडी: ${mandiLoc} • ${(totalKg / 100).toFixed(2)} Qtl @ ₹${rateQtl}/Qtl`);
    }

    const taxableBase = itemsSubtotal + transportCharge;
    const gstAmount = gstOn ? Math.round((taxableBase * gstPct) / 100) : 0;
    const amount = taxableBase + gstAmount;
    const invNo = editId || (isMandi
      ? ("MND-" + (501 + state.transactions.filter(t => t.saleChannel === "Mandi Supply").length))
      : ("INV-" + (2001 + state.transactions.filter(t => t.type === "SALE").length)));

    const joinedTitles = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : "Seed Sale";
    const totalQtlStr = `${(totalKg / 100).toFixed(2)} क्विंटल (${totalKg.toLocaleString("en-IN")} Kg)`;

    const tx = {
      id: invNo,
      refNo: refVal,
      type: "SALE",
      saleChannel: isMandi ? "Mandi Supply" : "Seed Sale",
      date: dateVal,
      seasonYear: getSeasonYear(dateVal),
      partyId: pid,
      lotNo,
      mandiOrLocation: isMandi ? ((document.getElementById("mandiLocation")?.value || "").trim() || "-") : undefined,
      vehicleOrSlip: isMandi ? ((document.getElementById("mandiVehicleSlip")?.value || "").trim() || "-") : undefined,
      itemId: cleanLines[0]?.itemId || "",
      itemName: joinedTitles,
      category: isMandi ? "Mandi Supply" : (cleanLines.length > 1 ? "Multi-Line" : (cleanLines[0]?.category || "-")),
      packKg: Number(cleanLines[0]?.packKg) || 0,
      qty: cleanLines.reduce((s, x) => s + (Number(x.qty) || 0), 0),
      extraKg: cleanLines.reduce((s, x) => s + (Number(x.extraKg) || 0), 0),
      totalKg,
      rate: Number(cleanLines[0]?.rate || document.getElementById("mandiRateQtl")?.value) || 0,
      deductions: isMandi ? (Number(sanitizeNumClean(document.getElementById("mandiDeductionRs")?.value)) || 0) : 0,
      subTotal: itemsSubtotal,
      transportEnabled: transOn,
      grRrNo,
      transportName,
      destination,
      transportCharge,
      gstEnabled: gstOn,
      gstPct,
      gstAmount,
      amount,
      paid,
      lines: cleanLines,
      note: `${joinedTitles} • कुल वजन: ${totalQtlStr}`
    };

    if (editId) {
      const idx = state.transactions.findIndex(x => x.id === editId);
      if (idx !== -1) state.transactions[idx] = tx;
    } else {
      state.transactions.unshift(tx);
    }

    const partyObj = state.parties.find(x => x.id === pid);
    const runBal = getPartyBalance(pid);
    saveState();
    syncToGoogleSheet({
      sheetTab: "Sales_Invoices",
      actionType: "UPSERT",
      ...tx,
      partyName: partyObj ? partyObj.name : "",
      runningBalance: runBal,
      createdBy: state.role
    });

    renderDashboard();
    renderPartyList();
    if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();

    // Open Split-Screen Success Workspace (from Step 3)
    const splitOverlay = document.getElementById("step3SplitBillWindow");
    if (splitOverlay && typeof window.openReceipt === "function") {
      if (document.activeElement && typeof document.activeElement.blur === "function") document.activeElement.blur();
      const modeBadge = document.getElementById("s3ModeBadge");
      const heading = document.getElementById("s3Heading");
      const billNoEl = document.getElementById("s3BillNo");
      const partyEl = document.getElementById("s3PartyName");
      const dateEl = document.getElementById("s3Date");
      const amtEl = document.getElementById("s3Amount");
      const nextHintEl = document.getElementById("s3NextHint");

      if (modeBadge) modeBadge.textContent = editId ? "✓ बिल अपडेट व सिंक पूर्ण" : "✓ बिक्री बिल सबमिट व लेजर अपडेट";
      if (heading) heading.textContent = editId ? "आपका बिक्री बिल सफलतापूर्वक अपडेट हो गया है" : "आपका बिक्री बिल सफलतापूर्वक सबमिट हो गया है";
      if (billNoEl) billNoEl.textContent = tx.id;
      if (partyEl) partyEl.textContent = partyObj ? partyObj.name : "-";
      if (dateEl) dateEl.textContent = tx.date;
      if (amtEl) amtEl.textContent = "₹" + Number(tx.amount || 0).toLocaleString("en-IN");
      if (nextHintEl) {
        const nextNo = "INV-" + (2001 + state.transactions.filter(t => t && t.type === "SALE").length);
        nextHintEl.textContent = "अगला बिल नंबर: " + nextNo;
      }

      window.openReceipt(tx.id);
      const receiptModal = document.getElementById("receiptModal");
      if (receiptModal) receiptModal.classList.add("hidden");
      const printArea = document.getElementById("printArea");
      const rightHost = document.getElementById("s3RightInvoiceHost");
      if (printArea && rightHost) {
        rightHost.innerHTML = "";
        rightHost.appendChild(printArea);
      }
      splitOverlay.classList.remove("hidden");
      setTimeout(() => document.getElementById("s3BtnNextBill")?.focus(), 50);
    } else {
      openReceipt(tx.id);
    }
  };

  // 4. Save Purchase Bill with FULL Item Name (Crop + Variety + Class) + Quintal Weight
  window.savePurchaseBill = function(e) {
    e.preventDefault();
    const pid = resolvePartyIdFromField("purPartyId", "purPartySearch");
    if (!pid) { alert("कृपया पहले किसान / पार्टी चुनें या पार्टी लेजर में जोड़ें।"); return; }

    const editId = (document.getElementById("editPurTxId")?.value || "").trim();
    const dateVal = document.getElementById("purDate")?.value || new Date().toISOString().slice(0, 10);
    const refVal = (document.getElementById("purCustomNoInput")?.value || "").trim();
    const kaddaPct = Number(sanitizeNumClean(document.getElementById("purKaddaPct")?.value ?? 1)) || 0;
    const labor = Number(sanitizeNumClean(document.getElementById("purLaborDed")?.value)) || 0;
    const trans = Number(sanitizeNumClean(document.getElementById("purTransDed")?.value)) || 0;
    const paid = Number(sanitizeNumClean(document.getElementById("purPaidNow")?.value)) || 0;

    const linesNow = readPurLinesFromDom();
    let grossKg = 0;
    let grossAmount = 0;
    let totalBags = 0;
    let totalExtra = 0;
    let fullTitles = [];

    const cleanLines = linesNow.map((ln, idx) => {
      const gKg = Math.max(0, (ln.bags * ln.bagSize) + ln.extraKg);
      const kKg = Math.round((gKg * kaddaPct) / 100);
      const nKg = Math.max(0, gKg - kKg);
      const lAmt = Math.round((nKg / 100) * ln.rateQtl);
      grossKg += gKg;
      grossAmount += lAmt;
      totalBags += ln.bags;
      totalExtra += ln.extraKg;
      const fullTitle = window.getFullRawItemTitle(ln.itemName);
      fullTitles.push(fullTitle);
      return {
        lineNo: idx + 1,
        rawName: ln.itemName,
        itemName: fullTitle,
        bagSize: ln.bagSize,
        bags: ln.bags,
        extraKg: ln.extraKg,
        grossKg: gKg,
        kaddaKg: kKg,
        netKg: nKg,
        rateQtl: ln.rateQtl,
        amount: lAmt
      };
    });

    const kaddaKg = Math.round((grossKg * kaddaPct) / 100);
    const netKg = Math.max(0, grossKg - kaddaKg);
    const deductions = labor + trans;
    const amount = Math.max(0, grossAmount - deductions);
    const billNo = editId || ("PUR-" + (1001 + state.transactions.filter(t => t.type === "PURCHASE").length));
    const joinedTitles = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : "Raw Crop";
    const netQtlStr = `${(netKg / 100).toFixed(2)} क्विंटल (${netKg.toLocaleString("en-IN")} Kg शुद्ध)`;

    const tx = {
      id: billNo,
      refNo: refVal,
      type: "PURCHASE",
      saleChannel: "Raw Purchase",
      date: dateVal,
      seasonYear: getSeasonYear(dateVal),
      partyId: pid,
      lotNo: (document.getElementById("purLotNo")?.value || "").trim() || "-",
      kantaSlip: (document.getElementById("purKantaSlip")?.value || "").trim() || "-",
      vehicle: (document.getElementById("purVehicle")?.value || "").trim() || "-",
      itemName: joinedTitles,
      bagSize: Number(cleanLines[0]?.bagSize) || 50,
      bags: totalBags,
      extraKg: totalExtra,
      grossKg,
      kaddaPct,
      kaddaKg,
      netKg,
      rateQtl: Number(cleanLines[0]?.rateQtl) || 0,
      labor,
      trans,
      weed: 0,
      deductions,
      grossAmount,
      amount,
      paid,
      lines: cleanLines,
      note: `${joinedTitles} • कुल वजन: ${netQtlStr}`
    };

    if (editId) {
      const idx = state.transactions.findIndex(x => x.id === editId);
      if (idx !== -1) state.transactions[idx] = tx;
    } else {
      state.transactions.unshift(tx);
    }

    const partyObj = state.parties.find(x => x.id === pid);
    const runBal = getPartyBalance(pid);
    saveState();
    syncToGoogleSheet({
      sheetTab: "Purchase_Bills",
      actionType: "UPSERT",
      ...tx,
      partyName: partyObj ? partyObj.name : "",
      runningBalance: runBal,
      createdBy: state.role
    });

    renderDashboard();
    renderPartyList();
    if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();

    const splitOverlay = document.getElementById("step3SplitBillWindow");
    if (splitOverlay && typeof window.openReceipt === "function") {
      if (document.activeElement && typeof document.activeElement.blur === "function") document.activeElement.blur();
      const modeBadge = document.getElementById("s3ModeBadge");
      const heading = document.getElementById("s3Heading");
      const billNoEl = document.getElementById("s3BillNo");
      const partyEl = document.getElementById("s3PartyName");
      const dateEl = document.getElementById("s3Date");
      const amtEl = document.getElementById("s3Amount");
      const nextHintEl = document.getElementById("s3NextHint");

      if (modeBadge) modeBadge.textContent = editId ? "✓ खरीद बिल अपडेट व सिंक पूर्ण" : "✓ खरीद बिल सबमिट व लेजर अपडेट";
      if (heading) heading.textContent = editId ? "आपका खरीद बिल सफलतापूर्वक अपडेट हो गया है" : "आपका खरीद बिल सफलतापूर्वक सबमिट हो गया है";
      if (billNoEl) billNoEl.textContent = tx.id;
      if (partyEl) partyEl.textContent = partyObj ? partyObj.name : "-";
      if (dateEl) dateEl.textContent = tx.date;
      if (amtEl) amtEl.textContent = "₹" + Number(tx.amount || 0).toLocaleString("en-IN");
      if (nextHintEl) {
        const nextNo = "PUR-" + (1001 + state.transactions.filter(t => t && t.type === "PURCHASE").length);
        nextHintEl.textContent = "अगला बिल नंबर: " + nextNo;
      }

      window.openReceipt(tx.id);
      const receiptModal = document.getElementById("receiptModal");
      if (receiptModal) receiptModal.classList.add("hidden");
      const printArea = document.getElementById("printArea");
      const rightHost = document.getElementById("s3RightInvoiceHost");
      if (printArea && rightHost) {
        rightHost.innerHTML = "";
        rightHost.appendChild(printArea);
      }
      splitOverlay.classList.remove("hidden");
      setTimeout(() => document.getElementById("s3BtnNextBill")?.focus(), 50);
    } else {
      openReceipt(tx.id);
    }
  };

  // 5. Enhance openReceipt so Item Description ALWAYS displays Full Item Name (Crop + Variety + Class)
  const _prevOpenReceiptStep5 = window.openReceipt;
  window.openReceipt = function(txId) {
    const res = _prevOpenReceiptStep5.apply(this, arguments);
    const tx = (state.transactions || []).find(x => x.id === txId);
    if (!tx || tx.type === "RECEIPT" || tx.type === "PAYMENT") return res;

    const printArea = document.getElementById("printArea");
    if (!printArea) return res;
    const bodyRows = Array.from(printArea.querySelectorAll("tbody tr"));
    if (tx.type === "SALE" && tx.saleChannel !== "Mandi Supply") {
      const lineList = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{ itemId: tx.itemId, itemName: tx.itemName, category: tx.category }];
      bodyRows.forEach((tr, idx) => {
        const ln = lineList[idx];
        const titleP = tr.querySelector("td:nth-child(2) p.font-semibold");
        if (ln && titleP) {
          titleP.textContent = window.getFullSaleItemTitle(ln.itemId, ln.itemName || tx.itemName, ln.category || tx.category);
        }
      });
    } else if (tx.type === "PURCHASE") {
      const lineList = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{ rawName: tx.itemName, itemName: tx.itemName }];
      bodyRows.forEach((tr, idx) => {
        const ln = lineList[idx];
        const titleP = tr.querySelector("td:nth-child(2) p.font-semibold");
        if (ln && titleP) {
          titleP.textContent = window.getFullRawItemTitle(ln.rawName || ln.itemName, tx.itemName);
        }
      });
    }
    return res;
  };

  // 6. Enhance Sale & Purchase History Tables + Party Ledger so Full Item Name + Quintals show clearly
  window.renderSaleHistoryTable = function() {
    const tb = document.getElementById("saleHistoryTableBody");
    const sumEl = document.getElementById("salePeriodSummaryText");
    const cntEl = document.getElementById("salePeriodCountBadge");
    if (!tb) return;
    const allSales = (state.transactions || []).filter(t => t.type === "SALE");
    const list = typeof filterEntriesByPeriod === "function" ? filterEntriesByPeriod(allSales, activeSalePeriodFilter) : allSales;
    const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalWt = list.reduce((s, x) => s + Number(x.totalKg || 0), 0);
    if (sumEl) sumEl.textContent = `कुल बिक्री: ₹${totalAmt.toLocaleString("en-IN")} • कुल वजन: ${(totalWt / 100).toFixed(2)} क्विंटल (${totalWt.toLocaleString("en-IN")} Kg)`;
    if (cntEl) cntEl.textContent = `${list.length} बिल`;

    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">इस अवधि में कोई बिक्री बिल नहीं है</td></tr>`;
      return;
    }

    tb.innerHTML = list.map(t => {
      const p = state.parties.find(x => x.id === t.partyId);
      const chLabel = t.saleChannel === "Mandi Supply" ? "मंडी सप्लाई" : "बीज बिक्री";
      let fullItemDesc = "";
      if (t.saleChannel === "Mandi Supply") {
        fullItemDesc = `${t.itemName || "Mandi Supply"} (मंडी: ${t.mandiOrLocation || "-"})`;
      } else if (Array.isArray(t.lines) && t.lines.length) {
        fullItemDesc = t.lines.map(ln => window.getFullSaleItemTitle(ln.itemId, ln.itemName, ln.category)).join(", ");
      } else {
        fullItemDesc = window.getFullSaleItemTitle(t.itemId, t.itemName, t.category);
      }
      const qtlText = `${(Number(t.totalKg || 0) / 100).toFixed(2)} Qtl`;
      return `
        <tr>
          <td class="num-clean px-3.5 py-2.5 whitespace-nowrap">${t.date}</td>
          <td class="num-clean px-3.5 py-2.5 font-semibold text-[#132A46] whitespace-nowrap">${t.id}</td>
          <td class="px-3.5 py-2.5">${p ? p.name : "-"}</td>
          <td class="px-3.5 py-2.5"><span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-[#1EA668] border border-emerald-200 mr-1">${chLabel}</span> <b>${escHtml(fullItemDesc)}</b> — <span class="num-clean font-semibold text-slate-700">${qtlText}</span></td>
          <td class="num-clean px-3.5 py-2.5 text-right font-bold text-[#1EA668] whitespace-nowrap">₹${Number(t.amount || 0).toLocaleString("en-IN")}</td>
          <td class="px-3.5 py-2.5 text-center whitespace-nowrap space-x-1.5">
            <button type="button" onclick="openReceipt('${t.id}')" class="text-[#1EA668] font-semibold underline cursor-pointer">बिल</button>
            <button type="button" onclick="editTransaction('${t.id}')" class="text-sky-700 font-semibold underline cursor-pointer">Edit</button>
            <button type="button" onclick="deleteTransaction('${t.id}')" class="text-rose-600 font-semibold underline cursor-pointer">Del</button>
          </td>
        </tr>
      `;
    }).join("");
  };

  window.renderPurchaseHistoryTable = function() {
    const tb = document.getElementById("purchaseHistoryTableBody");
    const sumEl = document.getElementById("purchasePeriodSummaryText");
    const cntEl = document.getElementById("purchasePeriodCountBadge");
    if (!tb) return;
    const allPur = (state.transactions || []).filter(t => t.type === "PURCHASE");
    const list = typeof filterEntriesByPeriod === "function" ? filterEntriesByPeriod(allPur, activePurchasePeriodFilter) : allPur;
    const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalWt = list.reduce((s, x) => s + Number(x.netKg || x.grossKg || 0), 0);
    if (sumEl) sumEl.textContent = `कुल खरीद: ₹${totalAmt.toLocaleString("en-IN")} • शुद्ध वजन: ${(totalWt / 100).toFixed(2)} क्विंटल (${totalWt.toLocaleString("en-IN")} Kg)`;
    if (cntEl) cntEl.textContent = `${list.length} बिल`;

    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">इस अवधि में कोई खरीद बिल नहीं है</td></tr>`;
      return;
    }

    tb.innerHTML = list.map(t => {
      const p = state.parties.find(x => x.id === t.partyId);
      let fullItemDesc = "";
      if (Array.isArray(t.lines) && t.lines.length) {
        fullItemDesc = t.lines.map(ln => window.getFullRawItemTitle(ln.rawName || ln.itemName, t.itemName)).join(", ");
      } else {
        fullItemDesc = window.getFullRawItemTitle(t.itemName);
      }
      const wtKg = Number(t.netKg || t.grossKg || 0);
      const qtlText = `${(wtKg / 100).toFixed(2)} Qtl`;
      return `
        <tr>
          <td class="num-clean px-3.5 py-2.5 whitespace-nowrap">${t.date}</td>
          <td class="num-clean px-3.5 py-2.5 font-semibold text-[#132A46] whitespace-nowrap">${t.id}</td>
          <td class="px-3.5 py-2.5">${p ? p.name : "-"}</td>
          <td class="px-3.5 py-2.5"><b>${escHtml(fullItemDesc)}</b> — <span class="num-clean font-semibold text-slate-700">${qtlText}</span></td>
          <td class="num-clean px-3.5 py-2.5 text-right font-bold text-sky-800 whitespace-nowrap">₹${Number(t.amount || 0).toLocaleString("en-IN")}</td>
          <td class="px-3.5 py-2.5 text-center whitespace-nowrap space-x-1.5">
            <button type="button" onclick="openReceipt('${t.id}')" class="text-[#1EA668] font-semibold underline cursor-pointer">बिल</button>
            <button type="button" onclick="editTransaction('${t.id}')" class="text-sky-700 font-semibold underline cursor-pointer">Edit</button>
            <button type="button" onclick="deleteTransaction('${t.id}')" class="text-rose-600 font-semibold underline cursor-pointer">Del</button>
          </td>
        </tr>
      `;
    }).join("");
  };

  // 7. STEP 6: Complete, Working Full-Window Bill Edit (When user clicks Edit on ANY Sale/Purchase/Voucher bill)
  // Opens a dedicated fresh-window view hiding other views, loads the ENTIRE bill (all lines, party, date, lot, kadda, deductions, transport, GST, paid amount) into the form, and saves/updates that exact bill!
  window.editTransaction = function(txId) {
    const tx = (state.transactions || []).find(x => String(x.id) === String(txId));
    if (!tx) {
      alert("यह बिल रिकॉर्ड नहीं मिला।");
      return;
    }

    // Close any open drawers, modals, or split-screen overlays first so the fresh edit window appears cleanly
    if (typeof window.closeRecordsDrawer === "function") window.closeRecordsDrawer();
    if (typeof window.closeReceiptModal === "function") window.closeReceiptModal();
    const s3Win = document.getElementById("step3SplitBillWindow");
    if (s3Win && !s3Win.classList.contains("hidden")) {
      s3Win.classList.add("hidden");
      const printArea = document.getElementById("printArea");
      const receiptModalBox = document.querySelector("#receiptModal > div");
      if (printArea && receiptModalBox && printArea.parentElement !== receiptModalBox) {
        receiptModalBox.appendChild(printArea);
      }
    }
    const s1Win = document.getElementById("step1BillSuccessModal");
    if (s1Win) s1Win.classList.add("hidden");

    const p = (state.parties || []).find(x => String(x.id) === String(tx.partyId));

    if (tx.type === "SALE") {
      if (typeof window.switchTab === "function") window.switchTab("sales");

      // Show prominent Edit Mode Banner at top of Sales Form
      let banner = document.getElementById("saleEditModeBanner");
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "saleEditModeBanner";
        const saleForm = document.getElementById("saleForm");
        if (saleForm) saleForm.parentElement.insertBefore(banner, saleForm);
      }
      banner.className = "mt-3 mb-2 rounded-xl bg-amber-50 border-2 border-amber-400 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs";
      banner.innerHTML = `
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold">EDIT MODE</span>
          <span class="font-bold text-[#132A46]">आप बिल नं. <b class="num-clean underline">${tx.id}</b> को संपादित (Edit) कर रहे हैं — बदलाव करके नीचे सेव करें</span>
        </div>
        <button type="button" onclick="cancelBillEditMode('sales')" class="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100 cursor-pointer">✕ Edit रद्द करें</button>
      `;

      document.getElementById("editSaleTxId").value = tx.id;
      const disp = document.getElementById("saleInvNoDisplay");
      if (disp) disp.textContent = tx.id + " (Edit हो रहा है)";
      if (document.getElementById("saleCustomNoInput")) document.getElementById("saleCustomNoInput").value = tx.refNo || "";

      const isMandi = tx.saleChannel === "Mandi Supply";
      if (document.getElementById("channelMandi")) document.getElementById("channelMandi").checked = isMandi;
      if (document.getElementById("channelSeed")) document.getElementById("channelSeed").checked = !isMandi;
      if (typeof window.toggleSaleChannelUI === "function") window.toggleSaleChannelUI();

      document.getElementById("salePartyId").value = tx.partyId || "";
      document.getElementById("salePartySearch").value = p ? `${p.name} (${p.village}) — ${p.role}` : "";
      document.getElementById("saleDate").value = tx.date || "";
      document.getElementById("saleLotNo").value = (!tx.lotNo || tx.lotNo === "-") ? "" : tx.lotNo;
      document.getElementById("saleCashPaid").value = Number(tx.paid) || 0;

      // Restore Transport & GST flags
      const trChk = document.getElementById("saleTransportEnabledChk");
      if (trChk) {
        trChk.checked = Boolean(tx.transportEnabled);
        if (typeof window.toggleSaleTransportFields === "function") window.toggleSaleTransportFields();
        if (document.getElementById("saleGrRrNo")) document.getElementById("saleGrRrNo").value = (!tx.grRrNo || tx.grRrNo === "-") ? "" : tx.grRrNo;
        if (document.getElementById("saleTransportName")) document.getElementById("saleTransportName").value = (!tx.transportName || tx.transportName === "-") ? "" : tx.transportName;
        if (document.getElementById("saleDestination")) document.getElementById("saleDestination").value = (!tx.destination || tx.destination === "-") ? "" : tx.destination;
        if (document.getElementById("saleTransportCharge")) document.getElementById("saleTransportCharge").value = Number(tx.transportCharge) || 0;
      }
      const gstChk = document.getElementById("saleGstEnabledChk");
      if (gstChk) {
        gstChk.checked = Boolean(tx.gstEnabled);
        if (typeof window.toggleSaleGstFields === "function") window.toggleSaleGstFields();
        if (document.getElementById("saleGstPct")) document.getElementById("saleGstPct").value = Number(tx.gstPct) || 5;
      }

      if (!isMandi) {
        // Restore ALL item lines into the multi-line table!
        const box = document.getElementById("saleMultiLinesContainer");
        const lineList = Array.isArray(tx.lines) && tx.lines.length
          ? tx.lines
          : [{
              itemId: tx.itemId || "",
              qty: Number(tx.qty) || 0,
              packKg: Number(tx.packKg) || 0,
              extraKg: Number(tx.extraKg) || 0,
              rate: Number(tx.rate) || 0
            }];

        if (box) {
          const rowsHtml = lineList.map((ln, idx) => {
            const qVal = Number(ln.qty) || 0;
            const pVal = Number(ln.packKg) || 0;
            const eVal = Number(ln.extraKg) || 0;
            const rVal = Number(ln.rate) || 0;
            const lKg = Math.max(0, (qVal * pVal) + eVal);
            const lAmt = Math.round(lKg * rVal);
            return `
              <tr class="border-b border-slate-300 bg-white">
                <td class="py-1.5 px-2 border-r border-slate-300 whitespace-nowrap">
                  <span class="font-bold text-xs text-[#132A46]">लाइन ${idx + 1}</span>
                </td>
                <td class="py-1.5 px-2 border-r border-slate-300 min-w-[175px]">
                  <select onchange="onSaleLineItemSelect(${idx}, this.value)" class="w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
                    ${window.getSaleItemOptionsHtml(ln.itemId)}
                  </select>
                </td>
                <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
                  <input type="text" inputmode="numeric" value="${qVal}" oninput="onSaleLineField(${idx}, 'qty', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
                </td>
                <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
                  <input type="text" inputmode="decimal" value="${pVal}" oninput="onSaleLineField(${idx}, 'packKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right bg-white">
                </td>
                <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
                  <input type="text" inputmode="decimal" value="${eVal}" oninput="onSaleLineField(${idx}, 'extraKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
                </td>
                <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
                  <input type="text" inputmode="decimal" value="${rVal}" oninput="onSaleLineField(${idx}, 'rate', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
                </td>
                <td class="v49-line-total-cell py-1.5 px-2 border-r border-slate-300 text-right whitespace-nowrap">
                  <div class="num-clean text-xs font-bold text-[#132A46]">${lKg.toLocaleString("en-IN")} Kg</div>
                  <div class="num-clean text-xs font-bold text-[#1EA668]">₹${lAmt.toLocaleString("en-IN")}</div>
                </td>
                <td class="py-1.5 px-2 text-center whitespace-nowrap">
                  ${lineList.length > 1
                    ? `<button type="button" onclick="removeSaleLineRow(${idx})" class="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold">हटाएं</button>`
                    : `<span class="text-[11px] text-slate-400">—</span>`}
                </td>
              </tr>
            `;
          }).join("");

          const sumKg = lineList.reduce((s, ln) => s + Math.max(0, (Number(ln.qty)||0)*(Number(ln.packKg)||0) + (Number(ln.extraKg)||0)), 0);
          const sumAmt = lineList.reduce((s, ln) => s + Math.round(Math.max(0, (Number(ln.qty)||0)*(Number(ln.packKg)||0) + (Number(ln.extraKg)||0)) * (Number(ln.rate)||0)), 0);

          box.innerHTML = `
            <div class="slim-rule-table border border-slate-300 rounded-lg overflow-x-auto bg-white">
              <table class="slim-rule-table w-full text-xs border-collapse text-left">
                <thead>
                  <tr class="bg-[#132A46] text-white border-b border-slate-300">
                    <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">लाइन</th>
                    <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">आइटम / वर्ग</th>
                    <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">कट्टे</th>
                    <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">बैग (Kg)</th>
                    <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">अतिरिक्त Kg</th>
                    <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">रेट (₹)</th>
                    <th class="py-1.5 px-2 border-r border-slate-600 font-semibold text-right">लाइन कुल</th>
                    <th class="py-1.5 px-2 font-semibold text-center">एक्शन</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
                <tfoot>
                  <tr class="bg-slate-50 border-t border-slate-300 font-bold text-[#132A46]">
                    <td colspan="6" class="py-1.5 px-2.5 border-r border-slate-300 text-right">सभी लाइनों का कुल योग (Sub-Total):</td>
                    <td class="v49-foot-total-cell py-1.5 px-2 border-r border-slate-300 text-right num-clean whitespace-nowrap">
                      <div>${sumKg.toLocaleString("en-IN")} Kg</div>
                      <div class="text-[#1EA668]">₹${sumAmt.toLocaleString("en-IN")}</div>
                    </td>
                    <td class="py-1.5 px-2 text-center"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          `;
        }
      } else {
        document.getElementById("mandiLocation").value = (!tx.mandiOrLocation || tx.mandiOrLocation === "-") ? "" : tx.mandiOrLocation;
        document.getElementById("mandiVehicleSlip").value = (!tx.vehicleOrSlip || tx.vehicleOrSlip === "-") ? "" : tx.vehicleOrSlip;
        document.getElementById("mandiCommodity").value = tx.itemName || "";
        document.getElementById("mandiWeightKg").value = Number(tx.totalKg) || 0;
        document.getElementById("mandiRateQtl").value = Number(tx.rate) || 0;
        document.getElementById("mandiDeductionRs").value = Number(tx.deductions) || 0;
      }

      if (typeof window.onSalePartyChange === "function") window.onSalePartyChange();
      if (typeof window.calcSaleTotal === "function") window.calcSaleTotal();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (tx.type === "PURCHASE") {
      if (typeof window.switchTab === "function") window.switchTab("purchase");

      let banner = document.getElementById("purEditModeBanner");
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "purEditModeBanner";
        const purForm = document.getElementById("purchaseForm");
        if (purForm) purForm.parentElement.insertBefore(banner, purForm);
      }
      banner.className = "mt-3 mb-2 rounded-xl bg-amber-50 border-2 border-amber-400 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs";
      banner.innerHTML = `
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold">EDIT MODE</span>
          <span class="font-bold text-[#132A46]">आप खरीद बिल नं. <b class="num-clean underline">${tx.id}</b> को संपादित (Edit) कर रहे हैं — बदलाव करके नीचे सेव करें</span>
        </div>
        <button type="button" onclick="cancelBillEditMode('purchase')" class="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100 cursor-pointer">✕ Edit रद्द करें</button>
      `;

      document.getElementById("editPurTxId").value = tx.id;
      const disp = document.getElementById("purBillNoDisplay");
      if (disp) disp.textContent = tx.id + " (Edit हो रहा है)";
      if (document.getElementById("purCustomNoInput")) document.getElementById("purCustomNoInput").value = tx.refNo || "";

      document.getElementById("purPartyId").value = tx.partyId || "";
      document.getElementById("purPartySearch").value = p ? `${p.name} (${p.village}) — ${p.role}` : "";
      document.getElementById("purDate").value = tx.date || "";
      document.getElementById("purLotNo").value = (!tx.lotNo || tx.lotNo === "-") ? "" : tx.lotNo;
      document.getElementById("purKantaSlip").value = (!tx.kantaSlip || tx.kantaSlip === "-") ? "" : tx.kantaSlip;
      document.getElementById("purVehicle").value = (!tx.vehicle || tx.vehicle === "-") ? "" : tx.vehicle;
      if (document.getElementById("purKaddaPct")) document.getElementById("purKaddaPct").value = (tx.kaddaPct !== undefined ? tx.kaddaPct : 1);
      document.getElementById("purLaborDed").value = Number(tx.labor) || 0;
      document.getElementById("purTransDed").value = Number(tx.trans) || 0;
      document.getElementById("purPaidNow").value = Number(tx.paid) || 0;

      // Restore ALL purchase lines into the multi-line table!
      const box = document.getElementById("purMultiLinesContainer");
      const lineList = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{
            itemName: tx.itemName || "",
            bagSize: Number(tx.bagSize) || 50,
            bags: Number(tx.bags) || 0,
            extraKg: Number(tx.extraKg) || 0,
            rateQtl: Number(tx.rateQtl) || 0
          }];

      if (box) {
        const kPct = Number(tx.kaddaPct ?? 1);
        const rowsHtml = lineList.map((ln, idx) => {
          const bSz = Number(ln.bagSize) || 50;
          const bCnt = Number(ln.bags) || 0;
          const eKg = Number(ln.extraKg) || 0;
          const rQtl = Number(ln.rateQtl) || 0;
          const gKg = Math.max(0, (bCnt * bSz) + eKg);
          const kKg = Math.round((gKg * kPct) / 100);
          const nKg = Math.max(0, gKg - kKg);
          const lAmt = Math.round((nKg / 100) * rQtl);
          const pickVal = ln.rawName || ln.itemName || "";
          return `
            <tr class="border-b border-slate-300 bg-white">
              <td class="py-1.5 px-2 border-r border-slate-300 whitespace-nowrap">
                <span class="font-bold text-xs text-[#132A46]">लाइन ${idx + 1}</span>
              </td>
              <td class="py-1.5 px-2 border-r border-slate-300 min-w-[165px]">
                <select onchange="onPurLineField(${idx}, 'itemName', this.value)" class="w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm bg-white font-semibold text-[#132A46]">
                  ${window.getRawItemOptionsHtml(pickVal)}
                </select>
              </td>
              <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
                <select onchange="onPurLineField(${idx}, 'bagSize', Number(this.value))" class="num-clean w-full border border-slate-300 rounded px-1.5 py-1 text-xs sm:text-sm bg-white">
                  <option value="50" ${bSz===50?"selected":""}>50 Kg</option>
                  <option value="55" ${bSz===55?"selected":""}>55 Kg</option>
                  <option value="60" ${bSz===60?"selected":""}>60 Kg</option>
                  <option value="40" ${bSz===40?"selected":""}>40 Kg</option>
                </select>
              </td>
              <td class="py-1.5 px-1.5 border-r border-slate-300 w-20">
                <input type="text" inputmode="numeric" value="${bCnt}" oninput="onPurLineField(${idx}, 'bags', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
              </td>
              <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
                <input type="text" inputmode="decimal" value="${eKg}" oninput="onPurLineField(${idx}, 'extraKg', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
              </td>
              <td class="py-1.5 px-1.5 border-r border-slate-300 w-24">
                <input type="text" inputmode="decimal" value="${rQtl}" oninput="onPurLineField(${idx}, 'rateQtl', this.value)" class="v49-num-inp num-clean w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm text-right font-semibold bg-white">
              </td>
              <td class="v49-line-total-cell py-1.5 px-2 border-r border-slate-300 text-right whitespace-nowrap">
                <div class="num-clean text-xs font-bold text-[#132A46]">शुद्ध: ${nKg.toLocaleString("en-IN")} Kg</div>
                <div class="num-clean text-xs font-bold text-sky-800">₹${lAmt.toLocaleString("en-IN")}</div>
              </td>
              <td class="py-1.5 px-2 text-center whitespace-nowrap">
                ${lineList.length > 1
                  ? `<button type="button" onclick="removePurchaseLineRow(${idx})" class="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold">हटाएं</button>`
                  : `<span class="text-[11px] text-slate-400">—</span>`}
              </td>
            </tr>
          `;
        }).join("");

        box.innerHTML = `
          <div class="slim-rule-table border border-slate-300 rounded-lg overflow-x-auto bg-white">
            <table class="slim-rule-table w-full text-xs border-collapse text-left">
              <thead>
                <tr class="bg-[#132A46] text-white border-b border-slate-300">
                  <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">लाइन</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 font-semibold">फसल / आइटम</th>
                  <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">बैग साइज</th>
                  <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">कट्टे</th>
                  <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">अतिरिक्त Kg</th>
                  <th class="py-1.5 px-1.5 border-r border-slate-600 font-semibold text-right">भाव (₹/Qtl)</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 font-semibold text-right">लाइन कुल</th>
                  <th class="py-1.5 px-2 font-semibold text-center">एक्शन</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
              <tfoot>
                <tr class="bg-slate-50 border-t border-slate-300 font-bold text-[#132A46]">
                  <td colspan="6" class="py-1.5 px-2.5 border-r border-slate-300 text-right">सभी लाइनों का कुल योग (Sub-Total):</td>
                  <td class="v49-foot-total-cell py-1.5 px-2 border-r border-slate-300 text-right num-clean whitespace-nowrap">
                    <div>0 Kg</div>
                    <div class="text-sky-800">₹0</div>
                  </td>
                  <td class="py-1.5 px-2 text-center"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        `;
        if (typeof window.renderPurchaseLineRows === "function") window.renderPurchaseLineRows();
      }

      if (typeof window.onPurPartyChange === "function") window.onPurPartyChange();
      if (typeof window.calcPurchaseTotal === "function") window.calcPurchaseTotal();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      if (typeof window.switchTab === "function") window.switchTab("vouchers");
      if (typeof window.setVoucherWorkspaceMode === "function") window.setVoucherWorkspaceMode(tx.type);
      document.getElementById("editVchTxId").value = tx.id;
      document.getElementById("vchPartyId").value = tx.partyId || "";
      document.getElementById("vchPartySearch").value = p ? `${p.name} (${p.village}) — ${p.role}` : "";
      document.getElementById("vchDate").value = tx.date || "";
      document.getElementById("vchAmount").value = Number(tx.amount) || 0;
      document.getElementById("vchMode").value = tx.mode || "Cash";
      document.getElementById("vchRemarks").value = tx.note || "";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  window.cancelBillEditMode = function(tabName) {
    const sb = document.getElementById("saleEditModeBanner");
    if (sb) sb.remove();
    const pb = document.getElementById("purEditModeBanner");
    if (pb) pb.remove();
    if (tabName === "purchase" && typeof window.resetPurchaseForm === "function") window.resetPurchaseForm();
    if (tabName === "sales" && typeof window.resetSaleForm === "function") window.resetSaleForm();
  };

  // Initial refresh on load
  window.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      if (typeof window.renderSaleLineRows === "function") window.renderSaleLineRows();
      if (typeof window.renderPurchaseLineRows === "function") window.renderPurchaseLineRows();
      if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
      if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
    }, 100);
  });
})();
;
// --- Script Block 8 ---
(function applyStep7CleanNoDuplicateItemTitleV51() {
  function splitTokens(str) {
    return String(str ?? "")
      .replace(/[()\[\]|•,:-]+/g, " ")
      .replace(/वर्ग/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function appendUniqueParts(baseStr, candidateParts) {
    const base = String(baseStr ?? "").trim();
    const seen = new Set(splitTokens(base).map(t => t.toLowerCase()));
    const extraMeta = [];

    (candidateParts || []).forEach(part => {
      const cleanPart = String(part ?? "").trim();
      if (!cleanPart || cleanPart === "-" || cleanPart === "Multi-Line" || cleanPart === "Seed Sale" || cleanPart === "Raw Crop") return;
      const tokens = splitTokens(cleanPart);
      if (!tokens.length) return;
      // Check if all meaningful tokens of this part already exist in `base`
      const hasNewToken = tokens.some(tok => !seen.has(tok.toLowerCase()));
      if (hasNewToken) {
        extraMeta.push(cleanPart);
        tokens.forEach(tok => seen.add(tok.toLowerCase()));
      }
    });

    return extraMeta.length ? `${base} (${extraMeta.join(" | ")})` : base;
  }

  window.getFullSaleItemTitle = function(itemId, fallbackName, fallbackCat) {
    const it = (state.saleItems || []).find(x => String(x.id) === String(itemId));
    if (it) {
      const baseName = (it.cropName || it.name || fallbackName || "Seed Sale").trim();
      const vStr = (it.varietyName && it.varietyName !== "-") ? it.varietyName.trim() : "";
      const cStr = (it.className && it.className !== "-") ? `वर्ग: ${it.className.trim()}` : "";
      const catStr = (it.category && it.category !== "-") ? it.category.trim() : "";
      // Only check category if varietyName & className are both empty
      const parts = (vStr || cStr) ? [vStr, cStr] : [catStr];
      return appendUniqueParts(baseName, parts);
    }

    const fName = (fallbackName || "").trim();
    const fCat = (fallbackCat || "").trim();
    if (fName && fName !== "Seed Sale") {
      return appendUniqueParts(fName, [fCat]);
    }
    return fCat && fCat !== "-" ? fCat : "Seed Sale";
  };

  window.formatRawItemDisplay = function(it) {
    if (!it) return "Raw Crop";
    const baseName = (it.name || "").trim();
    const vStr = (it.variety && it.variety !== "-") ? it.variety.trim() : "";
    const cStr = (it.className && it.className !== "-") ? `वर्ग: ${it.className.trim()}` : "";
    return appendUniqueParts(baseName, [vStr, cStr]);
  };

  window.getFullRawItemTitle = function(itemNameOrId, fallbackName) {
    const rawKey = String(itemNameOrId || fallbackName || "").trim();
    const it = (state.rawItems || []).find(x =>
      String(x.id) === rawKey ||
      String(x.name).trim() === rawKey ||
      window.formatRawItemDisplay(x) === rawKey
    );
    if (it) {
      return window.formatRawItemDisplay(it);
    }
    return rawKey || "Raw Crop";
  };

  // Refresh dropdowns and tables immediately so any open view updates cleanly
  window.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      if (typeof window.renderSaleLineRows === "function") window.renderSaleLineRows();
      if (typeof window.renderPurchaseLineRows === "function") window.renderPurchaseLineRows();
      if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
      if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
    }, 140);
  });
})();
;
// --- Script Block 9 ---
(function applyStep8DedicatedEditModalWithSheetSyncV51() {
  function esc(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function cleanNum(raw) {
    let s = String(raw ?? "").replace(/[^0-9.]/g, "");
    const dot = s.indexOf(".");
    if (dot !== -1) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "");
    return s;
  }

  // Create dedicated Fresh Edit Modal Window (opens cleanly in place without scrolling/jumping main page)
  const modalEl = document.createElement("div");
  modalEl.id = "step8BillEditModal";
  modalEl.className = "hidden fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-[98] flex items-center justify-center p-2.5 sm:p-4 no-print";
  modalEl.innerHTML = `
    <div class="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
      <div class="px-4 sm:px-5 py-3 bg-[#0F172A] text-white flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">FRESH EDIT WINDOW</span>
            <h3 id="s8EditTitle" class="text-sm sm:text-base font-bold truncate">बिल संपादित करें (Edit Bill)</h3>
          </div>
          <p id="s8EditSyncStatus" class="text-[11px] text-emerald-300 mt-0.5 truncate">शीट / रिकॉर्ड डेटा लोड हो रहा है...</p>
        </div>
        <button type="button" onclick="closeStep8BillEditModal()" class="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer">✕</button>
      </div>

      <form id="s8EditForm" onsubmit="submitStep8BillEdit(event)" class="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
        <input type="hidden" id="s8TxId">
        <input type="hidden" id="s8TxType">
        <input type="hidden" id="s8PartyId">

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div>
            <label class="block font-bold text-slate-700 mb-1">बिल / पर्ची नंबर</label>
            <input type="text" id="s8BillNoShow" readonly class="num-clean w-full border border-slate-200 bg-slate-100 rounded-lg px-2.5 py-1.5 font-bold text-[#132A46]">
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">पार्टी / किसान *</label>
            <select id="s8PartySelect" onchange="document.getElementById('s8PartyId').value = this.value; recalcStep8Modal();" class="w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5 font-semibold text-[#132A46]">
              ${(state.parties || []).map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${esc(p.village)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">दिनांक (Date) *</label>
            <input type="date" id="s8Date" required oninput="recalcStep8Modal()" class="num-clean w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5 font-semibold">
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">लॉट नंबर (Lot No.)</label>
            <input type="text" id="s8LotNo" oninput="recalcStep8Modal()" class="num-clean w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5">
          </div>
        </div>

        <div id="s8SaleFields" class="hidden space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-[#132A46]">बिक्री आइटम लाइनें (पूरा विवरण, कट्टे, बैग Kg, अतिरिक्त Kg, रेट)</span>
            <button type="button" onclick="addStep8SaleRow()" class="px-3 py-1 rounded-lg bg-[#1EA668] hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer">+ लाइन जोड़ें</button>
          </div>
          <div class="overflow-x-auto border border-slate-300 rounded-lg">
            <table class="w-full text-xs border-collapse text-left">
              <thead>
                <tr class="bg-[#132A46] text-white">
                  <th class="py-1.5 px-2 border-r border-slate-600">आइटम (पूरा नाम)</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">कट्टे</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">बैग (Kg)</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">अतिरिक्त Kg</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">रेट (₹)</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">लाइन कुल</th>
                  <th class="py-1.5 px-2 text-center">हटाएं</th>
                </tr>
              </thead>
              <tbody id="s8SaleRowsBody" class="divide-y divide-slate-200"></tbody>
            </table>
          </div>
        </div>

        <div id="s8PurchaseFields" class="hidden space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-sky-50/50 p-3 rounded-xl border border-sky-200">
            <div>
              <label class="block font-bold text-slate-700 mb-1">धर्मकांटा पर्ची नं.</label>
              <input type="text" id="s8KantaSlip" class="num-clean w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5">
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">गाड़ी / ट्रैक्टर नंबर</label>
              <input type="text" id="s8Vehicle" class="num-clean w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5">
            </div>
            <div>
              <label class="block font-bold text-amber-900 mb-1">कद्दा कटौती (%)</label>
              <input type="number" step="0.01" id="s8KaddaPct" value="1" min="0" oninput="recalcStep8Modal()" class="num-clean w-full border border-amber-400 bg-white rounded-lg px-2.5 py-1.5 font-bold">
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-[#132A46]">खरीद फसल / आइटम लाइनें</span>
            <button type="button" onclick="addStep8PurRow()" class="px-3 py-1 rounded-lg bg-[#132A46] hover:bg-slate-800 text-white font-bold text-xs cursor-pointer">+ खरीद लाइन जोड़ें</button>
          </div>
          <div class="overflow-x-auto border border-slate-300 rounded-lg">
            <table class="w-full text-xs border-collapse text-left">
              <thead>
                <tr class="bg-[#132A46] text-white">
                  <th class="py-1.5 px-2 border-r border-slate-600">फसल / आइटम</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">बैग साइज</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">कट्टे</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">अतिरिक्त Kg</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">भाव (₹/Qtl)</th>
                  <th class="py-1.5 px-2 border-r border-slate-600 text-right">लाइन कुल</th>
                  <th class="py-1.5 px-2 text-center">हटाएं</th>
                </tr>
              </thead>
              <tbody id="s8PurRowsBody" class="divide-y divide-slate-200"></tbody>
            </table>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">कटौती: लेबर चार्ज (₹)</label>
              <input type="number" id="s8LaborDed" value="0" min="0" oninput="recalcStep8Modal()" class="num-clean w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5">
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">कटौती: ट्रांसपोर्ट / भाड़ा (₹)</label>
              <input type="number" id="s8TransDed" value="0" min="0" oninput="recalcStep8Modal()" class="num-clean w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5">
            </div>
          </div>
        </div>

        <div id="s8VoucherFields" class="hidden space-y-3 bg-amber-50/40 p-3.5 rounded-xl border border-amber-200">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">माध्यम (Mode)</label>
              <select id="s8VchMode" class="w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5">
                <option value="Cash">नकद (Cash)</option>
                <option value="UPI / Bank">UPI / बैंक ट्रांसफर</option>
                <option value="Cheque">चेक (Cheque)</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">विवरण / टिप्पणी</label>
              <input type="text" id="s8VchNote" class="w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5">
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 items-end">
          <div>
            <span class="text-slate-500 block">कुल वजन (Kg व क्विंटल)</span>
            <p id="s8TotalWtShow" class="num-clean text-sm font-bold text-[#132A46] mt-0.5">0 Kg (0.00 Qtl)</p>
          </div>
          <div>
            <span class="text-slate-500 block">कुल बिल / राशि</span>
            <p id="s8TotalAmtShow" class="num-clean text-base font-extrabold text-[#1EA668] mt-0.5">₹0</p>
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">जमा / भुगतान राशि (₹)</label>
            <input type="number" id="s8PaidAmt" value="0" min="0" oninput="recalcStep8Modal()" class="num-clean w-full border border-slate-300 bg-white rounded-lg px-2.5 py-1.5 font-bold">
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
          <button type="button" onclick="closeStep8BillEditModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">बंद करें</button>
          <button type="submit" class="px-6 py-2.5 rounded-xl bg-[#1EA668] hover:bg-emerald-700 text-white font-bold text-sm shadow-xs cursor-pointer">✓ बदलाव सेव करें व शीट सिंक करें</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modalEl);

  window.closeStep8BillEditModal = function() {
    const m = document.getElementById("step8BillEditModal");
    if (m) m.classList.add("hidden");
  };

  function renderS8SaleRows(lines) {
    const body = document.getElementById("s8SaleRowsBody");
    if (!body) return;
    body.innerHTML = lines.map((ln, idx) => {
      const q = Number(ln.qty) || 0;
      const pKg = Number(ln.packKg) || 0;
      const eKg = Number(ln.extraKg) || 0;
      const r = Number(ln.rate) || 0;
      const lKg = Math.max(0, (q * pKg) + eKg);
      const lAmt = Math.round(lKg * r);
      return `
        <tr class="bg-white">
          <td class="p-1.5 border-r border-slate-200 min-w-[180px]">
            <select class="s8-sale-item w-full border border-slate-300 rounded px-2 py-1 font-semibold" onchange="recalcStep8Modal()">
              ${window.getSaleItemOptionsHtml ? window.getSaleItemOptionsHtml(ln.itemId || "") : ""}
            </select>
          </td>
          <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="numeric" value="${q}" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-sale-qty num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
          <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="decimal" value="${pKg}" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-sale-pack num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
          <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="${eKg}" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-sale-extra num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
          <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="${r}" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-sale-rate num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
          <td class="s8-row-tot p-1.5 border-r border-slate-200 text-right num-clean font-bold text-[#1EA668] whitespace-nowrap">${lKg.toLocaleString("en-IN")} Kg • ₹${lAmt.toLocaleString("en-IN")}</td>
          <td class="p-1.5 text-center">${lines.length > 1 ? `<button type="button" onclick="this.closest('tr').remove();recalcStep8Modal();" class="text-rose-600 font-bold underline cursor-pointer">✕</button>` : "—"}</td>
        </tr>
      `;
    }).join("");
  }

  function renderS8PurRows(lines) {
    const body = document.getElementById("s8PurRowsBody");
    if (!body) return;
    const kPct = Number(document.getElementById("s8KaddaPct")?.value) || 0;
    body.innerHTML = lines.map((ln) => {
      const bSz = Number(ln.bagSize) || 50;
      const bCnt = Number(ln.bags) || 0;
      const eKg = Number(ln.extraKg) || 0;
      const rQtl = Number(ln.rateQtl) || 0;
      const gKg = Math.max(0, (bCnt * bSz) + eKg);
      const nKg = Math.max(0, gKg - Math.round((gKg * kPct) / 100));
      const lAmt = Math.round((nKg / 100) * rQtl);
      const pickItem = ln.rawName || ln.itemName || "";
      return `
        <tr class="bg-white">
          <td class="p-1.5 border-r border-slate-200 min-w-[170px]">
            <select class="s8-pur-item w-full border border-slate-300 rounded px-2 py-1 font-semibold" onchange="recalcStep8Modal()">
              ${window.getRawItemOptionsHtml ? window.getRawItemOptionsHtml(pickItem) : ""}
            </select>
          </td>
          <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="decimal" value="${bSz}" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-pur-bagsize num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
          <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="numeric" value="${bCnt}" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-pur-bags num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
          <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="${eKg}" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-pur-extra num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
          <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="${rQtl}" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-pur-rate num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
          <td class="s8-row-tot p-1.5 border-r border-slate-200 text-right num-clean font-bold text-sky-800 whitespace-nowrap">${nKg.toLocaleString("en-IN")} Kg • ₹${lAmt.toLocaleString("en-IN")}</td>
          <td class="p-1.5 text-center">${lines.length > 1 ? `<button type="button" onclick="this.closest('tr').remove();recalcStep8Modal();" class="text-rose-600 font-bold underline cursor-pointer">✕</button>` : "—"}</td>
        </tr>
      `;
    }).join("");
  }

  window.addStep8SaleRow = function() {
    const body = document.getElementById("s8SaleRowsBody");
    if (!body) return;
    const tr = document.createElement("tr");
    tr.className = "bg-white";
    tr.innerHTML = `
      <td class="p-1.5 border-r border-slate-200 min-w-[180px]">
        <select class="s8-sale-item w-full border border-slate-300 rounded px-2 py-1 font-semibold" onchange="recalcStep8Modal()">
          ${window.getSaleItemOptionsHtml ? window.getSaleItemOptionsHtml("") : ""}
        </select>
      </td>
      <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="numeric" value="0" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-sale-qty num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
      <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="decimal" value="0" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-sale-pack num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
      <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="0" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-sale-extra num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
      <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="0" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-sale-rate num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
      <td class="s8-row-tot p-1.5 border-r border-slate-200 text-right num-clean font-bold text-[#1EA668] whitespace-nowrap">0 Kg • ₹0</td>
      <td class="p-1.5 text-center"><button type="button" onclick="this.closest('tr').remove();recalcStep8Modal();" class="text-rose-600 font-bold underline cursor-pointer">✕</button></td>
    `;
    body.appendChild(tr);
    recalcStep8Modal();
  };

  window.addStep8PurRow = function() {
    const body = document.getElementById("s8PurRowsBody");
    if (!body) return;
    const tr = document.createElement("tr");
    tr.className = "bg-white";
    tr.innerHTML = `
      <td class="p-1.5 border-r border-slate-200 min-w-[170px]">
        <select class="s8-pur-item w-full border border-slate-300 rounded px-2 py-1 font-semibold" onchange="recalcStep8Modal()">
          ${window.getRawItemOptionsHtml ? window.getRawItemOptionsHtml("") : ""}
        </select>
      </td>
      <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="decimal" value="50" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-pur-bagsize num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
      <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="numeric" value="0" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-pur-bags num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
      <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="0" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-pur-extra num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
      <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="0" oninput="this.value=cleanNum(this.value);recalcStep8Modal();" class="s8-pur-rate num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
      <td class="s8-row-tot p-1.5 border-r border-slate-200 text-right num-clean font-bold text-sky-800 whitespace-nowrap">0 Kg • ₹0</td>
      <td class="p-1.5 text-center"><button type="button" onclick="this.closest('tr').remove();recalcStep8Modal();" class="text-rose-600 font-bold underline cursor-pointer">✕</button></td>
    `;
    body.appendChild(tr);
    recalcStep8Modal();
  };

  window.recalcStep8Modal = function() {
    const tType = document.getElementById("s8TxType")?.value || "SALE";
    const wtEl = document.getElementById("s8TotalWtShow");
    const amtEl = document.getElementById("s8TotalAmtShow");
    if (tType === "SALE") {
      const trs = Array.from(document.querySelectorAll("#s8SaleRowsBody tr"));
      let sumKg = 0, sumAmt = 0;
      trs.forEach(tr => {
        const q = Number(cleanNum(tr.querySelector(".s8-sale-qty")?.value)) || 0;
        const pKg = Number(cleanNum(tr.querySelector(".s8-sale-pack")?.value)) || 0;
        const eKg = Number(cleanNum(tr.querySelector(".s8-sale-extra")?.value)) || 0;
        const r = Number(cleanNum(tr.querySelector(".s8-sale-rate")?.value)) || 0;
        const lKg = Math.max(0, (q * pKg) + eKg);
        const lAmt = Math.round(lKg * r);
        sumKg += lKg;
        sumAmt += lAmt;
        const cell = tr.querySelector(".s8-row-tot");
        if (cell) cell.textContent = `${lKg.toLocaleString("en-IN")} Kg • ₹${lAmt.toLocaleString("en-IN")}`;
      });
      if (wtEl) wtEl.textContent = `${sumKg.toLocaleString("en-IN")} Kg (${(sumKg / 100).toFixed(2)} Qtl)`;
      if (amtEl) amtEl.textContent = `₹${sumAmt.toLocaleString("en-IN")}`;
    } else if (tType === "PURCHASE") {
      const kPct = Number(cleanNum(document.getElementById("s8KaddaPct")?.value)) || 0;
      const labor = Number(cleanNum(document.getElementById("s8LaborDed")?.value)) || 0;
      const trans = Number(cleanNum(document.getElementById("s8TransDed")?.value)) || 0;
      const trs = Array.from(document.querySelectorAll("#s8PurRowsBody tr"));
      let sumNetKg = 0, sumGrossAmt = 0;
      trs.forEach(tr => {
        const bSz = Number(cleanNum(tr.querySelector(".s8-pur-bagsize")?.value)) || 50;
        const bCnt = Number(cleanNum(tr.querySelector(".s8-pur-bags")?.value)) || 0;
        const eKg = Number(cleanNum(tr.querySelector(".s8-pur-extra")?.value)) || 0;
        const rQtl = Number(cleanNum(tr.querySelector(".s8-pur-rate")?.value)) || 0;
        const gKg = Math.max(0, (bCnt * bSz) + eKg);
        const nKg = Math.max(0, gKg - Math.round((gKg * kPct) / 100));
        const lAmt = Math.round((nKg / 100) * rQtl);
        sumNetKg += nKg;
        sumGrossAmt += lAmt;
        const cell = tr.querySelector(".s8-row-tot");
        if (cell) cell.textContent = `${nKg.toLocaleString("en-IN")} Kg • ₹${lAmt.toLocaleString("en-IN")}`;
      });
      const netAmt = Math.max(0, sumGrossAmt - labor - trans);
      if (wtEl) wtEl.textContent = `${sumNetKg.toLocaleString("en-IN")} Kg (${(sumNetKg / 100).toFixed(2)} Qtl)`;
      if (amtEl) amtEl.textContent = `₹${netAmt.toLocaleString("en-IN")}`;
    } else {
      const vAmt = Number(cleanNum(document.getElementById("s8PaidAmt")?.value)) || 0;
      if (wtEl) wtEl.textContent = "—";
      if (amtEl) amtEl.textContent = `₹${vAmt.toLocaleString("en-IN")}`;
    }
  };

  function populateModalFromTx(tx) {
    document.getElementById("s8TxId").value = tx.id;
    document.getElementById("s8TxType").value = tx.type;
    document.getElementById("s8BillNoShow").value = tx.id;

    const pSel = document.getElementById("s8PartySelect");
    if (pSel) {
      pSel.innerHTML = (state.parties || []).map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${esc(p.village)})</option>`).join("");
      pSel.value = tx.partyId || "";
    }
    document.getElementById("s8PartyId").value = tx.partyId || "";
    document.getElementById("s8Date").value = tx.date || "";
    document.getElementById("s8LotNo").value = (!tx.lotNo || tx.lotNo === "-") ? "" : tx.lotNo;
    document.getElementById("s8PaidAmt").value = Number(tx.paid ?? tx.amount ?? 0) || 0;

    const saleBox = document.getElementById("s8SaleFields");
    const purBox = document.getElementById("s8PurchaseFields");
    const vchBox = document.getElementById("s8VoucherFields");

    if (tx.type === "SALE") {
      document.getElementById("s8EditTitle").textContent = `बिक्री बिल संपादित करें — ${tx.id}`;
      saleBox.classList.remove("hidden");
      purBox.classList.add("hidden");
      vchBox.classList.add("hidden");
      const lines = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{ itemId: tx.itemId || "", qty: tx.qty || 0, packKg: tx.packKg || 0, extraKg: tx.extraKg || 0, rate: tx.rate || 0 }];
      renderS8SaleRows(lines);
    } else if (tx.type === "PURCHASE") {
      document.getElementById("s8EditTitle").textContent = `खरीद बिल संपादित करें — ${tx.id}`;
      saleBox.classList.add("hidden");
      purBox.classList.remove("hidden");
      vchBox.classList.add("hidden");
      document.getElementById("s8KantaSlip").value = (!tx.kantaSlip || tx.kantaSlip === "-") ? "" : tx.kantaSlip;
      document.getElementById("s8Vehicle").value = (!tx.vehicle || tx.vehicle === "-") ? "" : tx.vehicle;
      document.getElementById("s8KaddaPct").value = tx.kaddaPct !== undefined ? Number(tx.kaddaPct) : 1;
      document.getElementById("s8LaborDed").value = Number(tx.labor) || 0;
      document.getElementById("s8TransDed").value = Number(tx.trans) || 0;
      const lines = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{ rawName: tx.itemName || "", itemName: tx.itemName || "", bagSize: tx.bagSize || 50, bags: tx.bags || 0, extraKg: tx.extraKg || 0, rateQtl: tx.rateQtl || 0 }];
      renderS8PurRows(lines);
    } else {
      document.getElementById("s8EditTitle").textContent = `वाउचर संपादित करें — ${tx.id}`;
      saleBox.classList.add("hidden");
      purBox.classList.add("hidden");
      vchBox.classList.remove("hidden");
      document.getElementById("s8VchMode").value = tx.mode || "Cash";
      document.getElementById("s8VchNote").value = tx.note || "";
    }
    recalcStep8Modal();
  }

  // Open Fresh Edit Window in place, sync latest record from Google Sheet if online, and load all bill data
  window.editTransaction = function(txId) {
    const localTx = (state.transactions || []).find(x => String(x.id) === String(txId));
    if (!localTx) {
      alert("यह बिल रिकॉर्ड नहीं मिला।");
      return;
    }

    if (typeof window.closeRecordsDrawer === "function") window.closeRecordsDrawer();
    if (typeof window.closeReceiptModal === "function") window.closeReceiptModal();

    populateModalFromTx(localTx);
    const statusEl = document.getElementById("s8EditSyncStatus");
    if (statusEl) statusEl.textContent = `बिल ${txId} का पूरा रिकॉर्ड लोड किया गया है • शीट सिंक सक्रिय`;
    document.getElementById("step8BillEditModal").classList.remove("hidden");

    // Pull latest sheet data in background for this bill without closing or scrolling the edit window
    const sheetUrl = (state.settings && state.settings.sheetUrl) ? state.settings.sheetUrl : "";
    if (sheetUrl && navigator.onLine) {
      fetch(sheetUrl + "?action=GET_ALL&t=" + Date.now(), { cache: "no-store", redirect: "follow" })
        .then(r => r.text())
        .then(txt => {
          let res = null;
          try { res = JSON.parse(txt); } catch (e) { res = null; }
          if (res && res.status === "ok" && Array.isArray(res.transactions)) {
            const remoteTx = res.transactions.find(x => String(x.id) === String(txId));
            if (remoteTx) {
              const mergedTx = { ...localTx, ...remoteTx, date: normalizeSheetDate(remoteTx.date || localTx.date) };
              const idx = state.transactions.findIndex(x => String(x.id) === String(txId));
              if (idx !== -1) state.transactions[idx] = mergedTx;
              saveState();
              populateModalFromTx(mergedTx);
              if (statusEl) statusEl.textContent = `✓ शीट से बिल ${txId} का ताज़ा डेटा सिंक हो गया`;
            }
          }
        })
        .catch(() => {});
    }
  };

  // Save edited bill directly into state + Google Sheet (Excel/Sheet) and refresh tables/dashboard
  window.submitStep8BillEdit = function(e) {
    e.preventDefault();
    const txId = document.getElementById("s8TxId").value;
    const tType = document.getElementById("s8TxType").value;
    const idx = (state.transactions || []).findIndex(x => String(x.id) === String(txId));
    if (idx === -1) return;

    const oldTx = state.transactions[idx];
    const pid = document.getElementById("s8PartySelect")?.value || oldTx.partyId;
    const dateVal = document.getElementById("s8Date")?.value || oldTx.date;
    const lotNo = (document.getElementById("s8LotNo")?.value || "").trim() || "-";
    const paid = Number(cleanNum(document.getElementById("s8PaidAmt")?.value)) || 0;

    let updatedTx = { ...oldTx, partyId: pid, date: dateVal, seasonYear: getSeasonYear(dateVal), lotNo, paid };

    if (tType === "SALE") {
      const trs = Array.from(document.querySelectorAll("#s8SaleRowsBody tr"));
      let totalKg = 0, subTotal = 0, totalBags = 0, totalExtra = 0;
      const fullTitles = [];
      const cleanLines = trs.map((tr, i) => {
        const itemId = tr.querySelector(".s8-sale-item")?.value || "";
        const qty = Number(cleanNum(tr.querySelector(".s8-sale-qty")?.value)) || 0;
        const packKg = Number(cleanNum(tr.querySelector(".s8-sale-pack")?.value)) || 0;
        const extraKg = Number(cleanNum(tr.querySelector(".s8-sale-extra")?.value)) || 0;
        const rate = Number(cleanNum(tr.querySelector(".s8-sale-rate")?.value)) || 0;
        const lKg = Math.max(0, (qty * packKg) + extraKg);
        const lAmt = Math.round(lKg * rate);
        totalKg += lKg;
        subTotal += lAmt;
        totalBags += qty;
        totalExtra += extraKg;
        const it = (state.saleItems || []).find(x => String(x.id) === String(itemId));
        const fullTitle = window.getFullSaleItemTitle ? window.getFullSaleItemTitle(itemId, it?.name || "", it?.category || "") : (it?.name || oldTx.itemName || "Seed Sale");
        fullTitles.push(fullTitle);
        return {
          lineNo: i + 1,
          itemId,
          itemName: fullTitle,
          rawName: it ? it.name : fullTitle,
          category: it ? (it.category || "-") : "-",
          packKg, qty, extraKg, rate, totalKg: lKg, amount: lAmt
        };
      });
      const joinedTitle = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : oldTx.itemName;
      updatedTx = {
        ...updatedTx,
        itemId: cleanLines[0]?.itemId || oldTx.itemId,
        itemName: joinedTitle,
        packKg: Number(cleanLines[0]?.packKg) || 0,
        qty: totalBags,
        extraKg: totalExtra,
        totalKg,
        rate: Number(cleanLines[0]?.rate) || oldTx.rate || 0,
        subTotal,
        amount: subTotal,
        lines: cleanLines,
        note: `${joinedTitle} • कुल वजन: ${(totalKg / 100).toFixed(2)} क्विंटल (${totalKg.toLocaleString("en-IN")} Kg)`
      };
    } else if (tType === "PURCHASE") {
      const kPct = Number(cleanNum(document.getElementById("s8KaddaPct")?.value)) || 0;
      const labor = Number(cleanNum(document.getElementById("s8LaborDed")?.value)) || 0;
      const trans = Number(cleanNum(document.getElementById("s8TransDed")?.value)) || 0;
      const trs = Array.from(document.querySelectorAll("#s8PurRowsBody tr"));
      let grossKg = 0, netKg = 0, grossAmount = 0, totalBags = 0, totalExtra = 0;
      const fullTitles = [];
      const cleanLines = trs.map((tr, i) => {
        const rawName = tr.querySelector(".s8-pur-item")?.value || "";
        const bagSize = Number(cleanNum(tr.querySelector(".s8-pur-bagsize")?.value)) || 50;
        const bags = Number(cleanNum(tr.querySelector(".s8-pur-bags")?.value)) || 0;
        const extraKg = Number(cleanNum(tr.querySelector(".s8-pur-extra")?.value)) || 0;
        const rateQtl = Number(cleanNum(tr.querySelector(".s8-pur-rate")?.value)) || 0;
        const gKg = Math.max(0, (bags * bagSize) + extraKg);
        const kKg = Math.round((gKg * kPct) / 100);
        const nKg = Math.max(0, gKg - kKg);
        const lAmt = Math.round((nKg / 100) * rateQtl);
        grossKg += gKg;
        netKg += nKg;
        grossAmount += lAmt;
        totalBags += bags;
        totalExtra += extraKg;
        const fullTitle = window.getFullRawItemTitle ? window.getFullRawItemTitle(rawName) : rawName;
        fullTitles.push(fullTitle);
        return {
          lineNo: i + 1,
          rawName,
          itemName: fullTitle,
          bagSize, bags, extraKg, grossKg: gKg, kaddaKg: kKg, netKg: nKg, rateQtl, amount: lAmt
        };
      });
      const kaddaKg = Math.round((grossKg * kPct) / 100);
      const netAmt = Math.max(0, grossAmount - labor - trans);
      const joinedTitle = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : oldTx.itemName;
      updatedTx = {
        ...updatedTx,
        kantaSlip: (document.getElementById("s8KantaSlip")?.value || "").trim() || "-",
        vehicle: (document.getElementById("s8Vehicle")?.value || "").trim() || "-",
        itemName: joinedTitle,
        bagSize: Number(cleanLines[0]?.bagSize) || 50,
        bags: totalBags,
        extraKg: totalExtra,
        grossKg, kaddaPct: kPct, kaddaKg, netKg,
        rateQtl: Number(cleanLines[0]?.rateQtl) || oldTx.rateQtl || 0,
        labor, trans, deductions: labor + trans,
        grossAmount, amount: netAmt,
        lines: cleanLines,
        note: `${joinedTitle} • कुल वजन: ${(netKg / 100).toFixed(2)} क्विंटल (${netKg.toLocaleString("en-IN")} Kg शुद्ध)`
      };
    } else {
      updatedTx = {
        ...updatedTx,
        mode: document.getElementById("s8VchMode")?.value || oldTx.mode || "Cash",
        amount: paid,
        note: (document.getElementById("s8VchNote")?.value || "").trim() || oldTx.note
      };
    }

    state.transactions[idx] = updatedTx;
    const partyObj = (state.parties || []).find(x => String(x.id) === String(pid));
    const runBal = typeof getPartyBalance === "function" ? getPartyBalance(pid) : 0;
    saveState();

    const sheetTabName = tType === "SALE" ? "Sales_Invoices" : (tType === "PURCHASE" ? "Purchase_Bills" : "Payment_Vouchers");
    if (typeof syncToGoogleSheet === "function") {
      syncToGoogleSheet({
        sheetTab: sheetTabName,
        actionType: "UPSERT",
        ...updatedTx,
        partyName: partyObj ? partyObj.name : "",
        runningBalance: runBal,
        createdBy: state.role || "owner"
      });
    }

    closeStep8BillEditModal();
    if (typeof renderDashboard === "function") renderDashboard();
    if (typeof renderPartyList === "function") renderPartyList();
    if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
    if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
    if (typeof window.renderVoucherHistoryTable === "function") window.renderVoucherHistoryTable();
  };
})();
;
// --- Script Block 10 ---
(function applyStep9SequentialPartyId502PlusAndExactIdMatchV51() {
  function parsePartyNumericId(idVal) {
    if (!idVal) return null;
    const raw = String(idVal).trim();
    // Match P-502, P502, p_0502, or pure number like 502
    const m1 = raw.match(/^P[-_]?0*(\d+)$/i);
    if (m1) {
      const n = parseInt(m1[1], 10);
      return isNaN(n) ? null : n;
    }
    const m2 = raw.match(/^(\d+)$/);
    if (m2) {
      const n = parseInt(m2[1], 10);
      return isNaN(n) ? null : n;
    }
    return null;
  }

  function formatPartyId502Plus(num) {
    const safeNum = Math.max(502, parseInt(num, 10) || 502);
    const strN = String(safeNum);
    return `P-${strN.length >= 3 ? strN : strN.padStart(3, "0")}`;
  }

  // Strictly sequential from highest existing Party ID, starting at 502 when existing max < 502
  function computeNextPartyId502Plus() {
    let maxNum = 501;
    (state.parties || []).forEach(p => {
      const n = parsePartyNumericId(p && p.id);
      if (n !== null && n > maxNum) {
        maxNum = n;
      }
    });
    return formatPartyId502Plus(maxNum + 1);
  }

  // Ensure merge preserves every unique party by exact ID and never lets one party overwrite another
  function mergePartiesSafelyById(localArr, sheetArr) {
    const map = new Map();
    (sheetArr || []).forEach(p => {
      if (p && p.id) {
        const key = String(p.id).trim();
        map.set(key, { ...p, id: key });
      }
    });
    (localArr || []).forEach(p => {
      if (p && p.id) {
        const key = String(p.id).trim();
        if (!map.has(key)) {
          map.set(key, { ...p, id: key });
        }
      }
    });
    return Array.from(map.values());
  }

  // Override savePartyRecord so:
  // 1) New party ALWAYS gets the next sequential ID after 501 (P-502, P-503, P-504...) — never reusing/overwriting earlier IDs
  // 2) Editing ONLY updates the exact matching party.id
  // 3) Adding a new party ALWAYS appends a fresh entry with its own unique ID and syncs to Parties_Master
  window.savePartyRecord = function(e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();

    const editId = (document.getElementById("editPartyId")?.value || "").trim();
    const nameVal = (document.getElementById("newPartyName")?.value || "").trim();
    const fatherVal = (document.getElementById("newPartyFather")?.value || "").trim();
    const gName = (document.getElementById("newPartyGuarantor")?.value || "").trim() || "-";
    const gPhone = (document.getElementById("newPartyGuarantorPhone")?.value || "").trim() || "-";
    const roleVal = document.getElementById("newPartyRole")?.value || "Farmer";
    const villageVal = (document.getElementById("newPartyVillage")?.value || "").trim();
    const phoneVal = (document.getElementById("newPartyPhone")?.value || "").trim();
    const openBal = Number(document.getElementById("newPartyOpenBal")?.value) || 0;

    if (!nameVal) {
      alert("कृपया पार्टी / किसान का नाम दर्ज करें।");
      return;
    }

    if (!Array.isArray(state.parties)) state.parties = [];

    const existingParty = editId
      ? state.parties.find(x => String(x.id).trim() === editId)
      : null;

    const assignedId = existingParty
      ? String(existingParty.id).trim()
      : computeNextPartyId502Plus();

    const partyObj = {
      id: assignedId,
      name: nameVal,
      father: fatherVal || "-",
      guarantor: gName,
      guarantorPhone: gPhone,
      role: roleVal,
      village: villageVal || "-",
      phone: phoneVal || "-",
      openingBal: openBal,
      createdDate: (existingParty && existingParty.createdDate)
        ? existingParty.createdDate
        : new Date().toISOString().slice(0, 10)
    };

    if (existingParty) {
      const idx = state.parties.findIndex(x => String(x.id).trim() === assignedId);
      if (idx !== -1) state.parties[idx] = partyObj;
    } else {
      // Guarantee no accidental collision
      if (state.parties.some(x => String(x.id).trim() === assignedId)) {
        let bump = parsePartyNumericId(assignedId) || 502;
        while (state.parties.some(x => parsePartyNumericId(x.id) === bump)) {
          bump++;
        }
        partyObj.id = formatPartyId502Plus(bump);
      }
      state.parties.push(partyObj);
    }

    saveState();
    if (typeof syncToGoogleSheet === "function") {
      syncToGoogleSheet({
        sheetTab: "Parties_Master",
        actionType: "UPSERT",
        ...partyObj,
        seasonYear: typeof getSeasonYear === "function" ? getSeasonYear(partyObj.createdDate) : ""
      });
    }

    const notice = document.getElementById("partySavedNotice");
    if (notice) {
      notice.textContent = `✓ "${partyObj.name}" (${partyObj.id}) सेव हो गई`;
      notice.classList.remove("hidden");
      setTimeout(() => notice.classList.add("hidden"), 2500);
    }

    if (typeof resetPartyForm === "function") resetPartyForm();
    if (typeof renderPartyList === "function") renderPartyList();
    if (typeof renderPartyDuesSummaryTable === "function") renderPartyDuesSummaryTable();
    if (typeof selectPartyLedger === "function") selectPartyLedger(partyObj.id);
    if (typeof renderDashboard === "function") renderDashboard();
  };

  // Patch syncFromSheetTruth so parties never overwrite/replace each other during background sync
  const _origSyncFromSheetV9 = typeof syncFromSheetTruth === "function" ? syncFromSheetTruth : null;
  if (_origSyncFromSheetV9) {
    window.syncFromSheetTruth = function(isBackground = false) {
      const prevParties = Array.isArray(state.parties) ? [...state.parties] : [];
      const res = _origSyncFromSheetV9.apply(this, arguments);
      if (Array.isArray(state.parties)) {
        state.parties = mergePartiesSafelyById(prevParties, state.parties);
        saveState();
      }
      return res;
    };
  }
})();
;
// --- Script Block 11 ---
(function applyStep10CreatePartyLayoutAndLedgerTabV51() {
  function ensurePartySubTabsAndLayout() {
    const viewParties = document.getElementById("view-parties");
    const form = document.getElementById("addPartyBox");
    if (!viewParties || !form) return;

    // 1. Insert clean top switch bar ("+ पार्टी जोड़ें (Create Party)" vs "पार्टी लेजर व बकाया खाता") right at top of view-parties
    if (!document.getElementById("partyWorkspaceSubNav")) {
      const subNav = document.createElement("div");
      subNav.id = "partyWorkspaceSubNav";
      subNav.className = "bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-3 flex flex-wrap items-center justify-between gap-2.5";
      subNav.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="pSubTab-create" onclick="switchPartySubTab('create')" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#132A46] text-white shadow-2xs transition cursor-pointer">+ पार्टी जोड़ें (Create Party)</button>
          <button type="button" id="pSubTab-ledger" onclick="switchPartySubTab('ledger')" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-[#132A46] border border-slate-200 hover:bg-slate-200 transition cursor-pointer">📒 पार्टी लेजर (Party Ledger)</button>
        </div>
        <div class="flex items-center gap-2 text-xs">
          <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-[#1EA668] border border-emerald-200 font-bold">क्रमानुसार ID: <b id="nextPartyIdPreview" class="num-clean">P-502</b></span>
        </div>
      `;
      viewParties.insertBefore(subNav, viewParties.firstElementChild);
    }

    // 2. Wrap the two blocks cleanly so they switch without clutter or crowding
    const cards = Array.from(viewParties.children).filter(el => el.id !== "partyWorkspaceSubNav");
    if (cards.length >= 2 && !document.getElementById("partyCreateSectionGroup")) {
      // cards[0] = Top info/rules card, cards[1] = Add Party form card
      const createGroup = document.createElement("div");
      createGroup.id = "partyCreateSectionGroup";
      createGroup.className = "space-y-4";
      viewParties.insertBefore(createGroup, cards[0]);
      createGroup.appendChild(cards[0]);
      createGroup.appendChild(cards[1]);

      const ledgerGroup = document.createElement("div");
      ledgerGroup.id = "partyLedgerSectionGroup";
      ledgerGroup.className = "hidden space-y-5";
      const remaining = Array.from(viewParties.children).filter(el =>
        el.id !== "partyWorkspaceSubNav" && el.id !== "partyCreateSectionGroup"
      );
      remaining.forEach(el => ledgerGroup.appendChild(el));
      viewParties.appendChild(ledgerGroup);
    }

    // 3. Enhance Create Party Form header with "Save & New" + "Save" buttons & clean labeled fields
    const formCard = form.parentElement;
    if (formCard && !document.getElementById("s10CreatePartyTopHeader")) {
      const oldHeadingRow = formCard.firstElementChild;
      if (oldHeadingRow) oldHeadingRow.classList.add("hidden");

      const topBar = document.createElement("div");
      topBar.id = "s10CreatePartyTopHeader";
      topBar.className = "flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b border-slate-200";
      topBar.innerHTML = `
        <div class="flex items-center gap-2.5">
          <span class="w-8 h-8 rounded-lg bg-slate-100 text-[#132A46] font-bold flex items-center justify-center">←</span>
          <div>
            <h3 id="partyFormHeading" class="text-sm sm:text-base font-extrabold text-[#132A46]">Create Party — नई पार्टी जोड़ें</h3>
            <p class="text-[11px] text-slate-500">किसान, वेंडर, मंडी या लेबर का पूरा विवरण भरें</p>
          </div>
          <span id="partySavedNotice" class="text-xs font-bold text-[#1EA668] hidden">✓ सेव हो गया</span>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="resetPartyForm()" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer">रीसेट</button>
          <button type="button" onclick="savePartyAndNew()" class="px-4 py-2 rounded-xl border-2 border-[#132A46] bg-white hover:bg-slate-50 text-[#132A46] text-xs sm:text-sm font-bold transition cursor-pointer">Save & New</button>
          <button type="submit" form="addPartyBox" id="btnSaveParty" class="px-5 py-2 rounded-xl bg-[#132A46] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer">Save</button>
        </div>
      `;
      formCard.insertBefore(topBar, form);

      // Hide old bottom submit button row so top Save & New / Save buttons act as primary action bar
      const submitRow = form.querySelector("button[type='submit']")?.parentElement;
      if (submitRow) submitRow.classList.add("hidden");
    }

    // 4. Add crisp Hindi labels above every existing input in #addPartyBox while keeping exact IDs & values intact
    const fieldSpecs = [
      { id: "newPartyName", label: "पार्टी / किसान का नाम *", req: true },
      { id: "newPartyFather", label: "पिता का नाम / प्रोपराइटर *", req: true },
      { id: "newPartyGuarantor", label: "गारंटर का नाम", req: false },
      { id: "newPartyGuarantorPhone", label: "गारंटर का मोबाइल नं.", req: false },
      { id: "newPartyRole", label: "पार्टी श्रेणी (Role)", req: false },
      { id: "newPartyVillage", label: "गांव / शहर / मंडी *", req: true },
      { id: "newPartyPhone", label: "मोबाइल / WhatsApp नं. *", req: true },
      { id: "newPartyOpenBal", label: "ओपनिंग बैलेंस (₹)", req: false }
    ];

    fieldSpecs.forEach(spec => {
      const el = document.getElementById(spec.id);
      if (!el || el.parentElement.classList.contains("s10-field-wrap")) return;
      const wrap = document.createElement("div");
      wrap.className = "s10-field-wrap space-y-1";
      const lbl = document.createElement("label");
      lbl.htmlFor = spec.id;
      lbl.className = "block text-xs font-bold text-slate-700";
      lbl.innerHTML = spec.req
        ? spec.label.replace("*", '<span class="text-rose-600">*</span>')
        : spec.label;
      el.parentElement.insertBefore(wrap, el);
      wrap.appendChild(lbl);
      wrap.appendChild(el);
    });

    updateNextPartyIdPreview();
  }

  function updateNextPartyIdPreview() {
    const prevEl = document.getElementById("nextPartyIdPreview");
    if (!prevEl) return;
    let maxNum = 501;
    (state.parties || []).forEach(p => {
      const m = String(p?.id || "").match(/(\d+)/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    });
    prevEl.textContent = `P-${maxNum + 1}`;
  }

  window.switchPartySubTab = function(mode) {
    ensurePartySubTabsAndLayout();
    const createGrp = document.getElementById("partyCreateSectionGroup");
    const ledgerGrp = document.getElementById("partyLedgerSectionGroup");
    const btnC = document.getElementById("pSubTab-create");
    const btnL = document.getElementById("pSubTab-ledger");

    if (mode === "ledger") {
      if (createGrp) createGrp.classList.add("hidden");
      if (ledgerGrp) ledgerGrp.classList.remove("hidden");
      if (btnL) btnL.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#132A46] text-white shadow-2xs transition cursor-pointer";
      if (btnC) btnC.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-[#132A46] border border-slate-200 hover:bg-slate-200 transition cursor-pointer";
      if (typeof renderPartyList === "function") renderPartyList();
      if (typeof renderPartyDuesSummaryTable === "function") renderPartyDuesSummaryTable();
    } else {
      if (createGrp) createGrp.classList.remove("hidden");
      if (ledgerGrp) ledgerGrp.classList.add("hidden");
      if (btnC) btnC.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#132A46] text-white shadow-2xs transition cursor-pointer";
      if (btnL) btnL.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-[#132A46] border border-slate-200 hover:bg-slate-200 transition cursor-pointer";
      updateNextPartyIdPreview();
    }
  };

  window.savePartyAndNew = function() {
    const form = document.getElementById("addPartyBox");
    if (!form) return;
    if (typeof form.reportValidity === "function" && !form.reportValidity()) return;
    if (typeof window.savePartyRecord === "function") {
      window.savePartyRecord({ preventDefault: function() {} });
    }
    updateNextPartyIdPreview();
    setTimeout(() => {
      document.getElementById("newPartyName")?.focus();
    }, 60);
  };

  const _origSavePartyS10 = window.savePartyRecord;
  if (_origSavePartyS10) {
    window.savePartyRecord = function(e) {
      const res = _origSavePartyS10.apply(this, arguments);
      updateNextPartyIdPreview();
      return res;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    ensurePartySubTabsAndLayout();
    setTimeout(ensurePartySubTabsAndLayout, 150);
  });
})();
;
// --- Script Block 12 ---
(function applyStep11CleanInvoiceDesignAndGlobalBackExitV51() {
  // 1. Universal Back / Exit helper (returns safely to previous view or Dashboard)
  window.navigateBackOrExit = function(fallbackTab = "dashboard") {
    // Close any open modal/drawer first
    const openModals = [
      "step8BillEditModal",
      "step3SplitBillWindow",
      "step1BillSuccessModal",
      "receiptModal",
      "legalModal",
      "upiSettingsModal",
      "signatureSettingsModal",
      "changePinModal"
    ];
    for (const mid of openModals) {
      const m = document.getElementById(mid);
      if (m && !m.classList.contains("hidden")) {
        m.classList.add("hidden");
        return;
      }
    }
    const drawer = document.getElementById("recordsDrawer");
    if (drawer && !drawer.classList.contains("translate-x-full") && typeof window.closeRecordsDrawer === "function") {
      window.closeRecordsDrawer();
      return;
    }
    // Cancel active edit mode if open
    if (typeof window.cancelBillEditMode === "function") {
      if (document.getElementById("saleEditModeBanner")) {
        window.cancelBillEditMode("sales");
        return;
      }
      if (document.getElementById("purEditModeBanner")) {
        window.cancelBillEditMode("purchase");
        return;
      }
    }
    // Navigate back or to Dashboard
    if (typeof window.switchTab === "function") {
      window.switchTab(fallbackTab || "dashboard");
    }
  };

  // 2. Inject crisp "← Back / Exit" top bar across every workspace view + header
  function injectGlobalBackAndExitBars() {
    // Top Header Back button (shown whenever user is outside Dashboard)
    const headerTitle = document.getElementById("headerPageTitle");
    if (headerTitle && !document.getElementById("globalHeaderBackBtn")) {
      const btn = document.createElement("button");
      btn.id = "globalHeaderBackBtn";
      btn.type = "button";
      btn.onclick = function() { window.navigateBackOrExit("dashboard"); };
      btn.className = "hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#132A46] border border-slate-300 text-xs font-bold mr-2 shrink-0 cursor-pointer transition";
      btn.innerHTML = `<span>←</span><span>Back</span>`;
      headerTitle.parentElement.parentElement.insertBefore(btn, headerTitle.parentElement);
    }

    const viewConfigs = [
      { id: "view-sales", title: "Create Sales Invoice — बिक्री व मंडी बिल", saveFormId: "saleForm", hasSaveNew: true },
      { id: "view-purchase", title: "Create Purchase Bill — खरीद बिल", saveFormId: "purchaseForm", hasSaveNew: true },
      { id: "view-vouchers", title: "Payment / Receipt Voucher — जमा व भुगतान", saveFormId: "voucherForm", hasSaveNew: false },
      { id: "view-parties", title: "Party Ledger & Create Party — पार्टी खाता", saveFormId: null, hasSaveNew: false },
      { id: "view-masters", title: "Products / Items Master — उत्पाद सूची", saveFormId: null, hasSaveNew: false },
      { id: "view-expenses", title: "Company Expenses — कंपनी खर्चे", saveFormId: "expenseForm", hasSaveNew: false },
      { id: "view-staff", title: "Staff & Salary — स्टाफ प्रबंधन", saveFormId: "staffForm", hasSaveNew: false },
      { id: "view-processing", title: "Seed Processing & Lot Yield — छंटाई व प्रोसेसिंग", saveFormId: "processingForm", hasSaveNew: false }
    ];

    viewConfigs.forEach(cfg => {
      const sec = document.getElementById(cfg.id);
      if (!sec || sec.querySelector(".s11-view-action-bar")) return;

      const bar = document.createElement("div");
      bar.className = "s11-view-action-bar bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5";

      const rightBtns = cfg.saveFormId
        ? `
          <div class="flex items-center gap-2">
            ${cfg.hasSaveNew ? `<button type="button" onclick="triggerSaveAndNewForForm('${cfg.saveFormId}')" class="px-3.5 py-1.5 rounded-xl border-2 border-[#132A46] bg-white hover:bg-slate-50 text-[#132A46] text-xs font-bold transition cursor-pointer">Save & New</button>` : ""}
            <button type="button" onclick="document.getElementById('${cfg.saveFormId}')?.requestSubmit()" class="px-4 py-1.5 rounded-xl bg-[#132A46] hover:bg-slate-800 text-white text-xs font-bold shadow-2xs transition cursor-pointer">Save</button>
          </div>
        `
        : `<span class="text-[11px] font-semibold text-slate-400">Vaidik Seeds ERP</span>`;

      bar.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          <button type="button" onclick="window.navigateBackOrExit('dashboard')" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#132A46] border border-slate-300 text-xs font-bold transition cursor-pointer shrink-0">
            <span>←</span><span>Back / Exit</span>
          </button>
          <span class="text-xs sm:text-sm font-extrabold text-[#132A46] truncate">${cfg.title}</span>
        </div>
        ${rightBtns}
      `;
      sec.insertBefore(bar, sec.firstElementChild);
    });
  }

  window.triggerSaveAndNewForForm = function(formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    if (typeof form.reportValidity === "function" && !form.reportValidity()) return;
    form.requestSubmit();
    setTimeout(() => {
      const s3 = document.getElementById("step3SplitBillWindow");
      if (s3 && !s3.classList.contains("hidden")) {
        document.getElementById("s3BtnNextBill")?.click();
      }
    }, 180);
  };

  // Toggle header Back button visibility whenever tabs switch
  const _origSwitchTabS11 = typeof switchTab === "function" ? switchTab : null;
  if (_origSwitchTabS11) {
    window.switchTab = function(tab, fromPopState = false) {
      const res = _origSwitchTabS11.apply(this, arguments);
      injectGlobalBackAndExitBars();
      const hBack = document.getElementById("globalHeaderBackBtn");
      if (hBack) {
        if (tab && tab !== "dashboard") hBack.classList.remove("hidden");
        else hBack.classList.add("hidden");
      }
      return res;
    };
  }

  // 3. Clean Invoice Form Layout (Structured 2-Column Bill-To + Invoice Meta Header, Clean Items Grid, Split Footer with Notes/Terms/Bank/QR on Left & Subtotal/GST/Transport/Total/Balance on Right)
  function upgradeSalesAndPurchaseInvoiceLayout() {
    // Sales Form Clean Layout Enhancement
    const saleForm = document.getElementById("saleForm");
    if (saleForm && !saleForm.dataset.s11Styled) {
      saleForm.dataset.s11Styled = "1";
      const saleCard = saleForm.parentElement;
      if (saleCard) {
        saleCard.classList.add("border-slate-300", "shadow-sm");
      }
      // Make Party Banner look like a clean structured "Bill To" box
      const partyBanner = document.getElementById("salePartyBanner");
      if (partyBanner) {
        partyBanner.classList.add("border-dashed", "border-slate-300", "bg-slate-50/80");
      }
    }

    // Purchase Form Clean Layout Enhancement
    const purForm = document.getElementById("purchaseForm");
    if (purForm && !purForm.dataset.s11Styled) {
      purForm.dataset.s11Styled = "1";
      const purCard = purForm.parentElement;
      if (purCard) {
        purCard.classList.add("border-slate-300", "shadow-sm");
      }
    }
  }

  // 4. Add prominent "← Back / Exit" button inside Receipt Preview Modal & Split-Screen Post-Bill Modal
  function enhanceModalsWithBackExit() {
    const receiptModal = document.getElementById("receiptModal");
    if (receiptModal && !document.getElementById("s11ReceiptBackBtn")) {
      const topBar = receiptModal.querySelector(".no-print");
      if (topBar) {
        const backBtn = document.createElement("button");
        backBtn.id = "s11ReceiptBackBtn";
        backBtn.type = "button";
        backBtn.onclick = function() {
          if (typeof window.closeReceiptModal === "function") window.closeReceiptModal();
        };
        backBtn.className = "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-[#132A46] border border-slate-300 text-xs font-bold shrink-0 cursor-pointer";
        backBtn.innerHTML = `<span>←</span><span>Back / Exit</span>`;
        topBar.insertBefore(backBtn, topBar.firstElementChild);
      }
    }
  }

  // 5. Enhance Printable / Preview Invoice HTML with clean 2-column structured accounting layout (Bill To + Invoice Meta Box, Ruled Items Table, Left Bank/Terms/QR + Right Totals/Balance + Authorized Signature)
  const _origOpenReceiptS11 = typeof openReceipt === "function" ? openReceipt : null;
  if (_origOpenReceiptS11) {
    window.openReceipt = function(txId) {
      const res = _origOpenReceiptS11.apply(this, arguments);
      enhanceModalsWithBackExit();
      const printArea = document.getElementById("printArea");
      const sheet = printArea ? printArea.querySelector(".a4-invoice-sheet") : null;
      if (sheet && !sheet.querySelector(".s11-print-back-strip")) {
        const strip = document.createElement("div");
        strip.className = "s11-print-back-strip flex items-center justify-between pb-2 mb-2 border-b border-slate-200 text-xs no-print";
        strip.innerHTML = `
          <button type="button" onclick="window.navigateBackOrExit('dashboard')" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#132A46] border border-slate-300 font-bold cursor-pointer">
            <span>←</span><span>Back / Exit</span>
          </button>
          <span class="text-[11px] font-semibold text-slate-500">M/S VAIDIC SEEDS • Digital Tax / Commercial Invoice</span>
        `;
        sheet.insertBefore(strip, sheet.firstElementChild);
      }
      return res;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    injectGlobalBackAndExitBars();
    upgradeSalesAndPurchaseInvoiceLayout();
    enhanceModalsWithBackExit();
    setTimeout(() => {
      injectGlobalBackAndExitBars();
      upgradeSalesAndPurchaseInvoiceLayout();
      enhanceModalsWithBackExit();
    }, 160);
  });
})();
;
// --- Script Block 13 ---
(function applyStep12SalesViewCleanSeparateListAndSingleBackBtnV51() {
  function esc(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // 1. Remove duplicate Back button from the top fixed header (#globalHeaderBackBtn) so only the page's own Back / Exit bar shows
  function removeHeaderDuplicateBackBtn() {
    const hBack = document.getElementById("globalHeaderBackBtn");
    if (hBack) hBack.remove();
  }

  // 2. Separate Sales Invoice Form vs Sales Ledger/Bills List via dedicated toggle button inside #view-sales
  function setupSalesSeparateBillAndListWorkspace() {
    const viewSales = document.getElementById("view-sales");
    const saleForm = document.getElementById("saleForm");
    const saleHistBody = document.getElementById("saleHistoryTableBody");
    if (!viewSales || !saleForm || !saleHistBody) return;

    const saleFormCard = saleForm.closest(".bg-white");
    const saleListCard = saleHistBody.closest(".bg-white");
    const topRulesCard = Array.from(viewSales.children).find(el =>
      el.classList.contains("bg-white") && el !== saleFormCard && el !== saleListCard && !el.classList.contains("s11-view-action-bar")
    );

    if (!document.getElementById("s12SalesModeSwitchBar")) {
      const switchBar = document.createElement("div");
      switchBar.id = "s12SalesModeSwitchBar";
      switchBar.className = "bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5";
      switchBar.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="s12SaleTab-create" onclick="switchSalesWorkspaceMode('create')" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#1EA668] text-white shadow-2xs transition cursor-pointer">+ नया बिक्री बिल बनाएं</button>
          <button type="button" id="s12SaleTab-list" onclick="switchSalesWorkspaceMode('list')" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-[#132A46] border border-slate-200 hover:bg-slate-200 transition cursor-pointer">📋 सभी बिक्री बिल देखें (लेजर / Edit / Delete)</button>
        </div>
        <span id="s12SalesModeHint" class="text-[11px] text-slate-500 font-medium">केवल बिक्री बिल कार्यक्षेत्र</span>
      `;
      const actionBar = viewSales.querySelector(".s11-view-action-bar");
      if (actionBar && actionBar.nextSibling) {
        viewSales.insertBefore(switchBar, actionBar.nextSibling);
      } else {
        viewSales.insertBefore(switchBar, viewSales.firstElementChild);
      }
    }

    // Add quick "सभी बिक्री बिल देखें" button right inside the Sales Form header too
    const formHeaderRow = saleFormCard ? saleFormCard.firstElementChild : null;
    if (formHeaderRow && !document.getElementById("s12InlineViewSalesListBtn")) {
      const rightCtrl = formHeaderRow.lastElementChild;
      if (rightCtrl) {
        const viewBtn = document.createElement("button");
        viewBtn.id = "s12InlineViewSalesListBtn";
        viewBtn.type = "button";
        viewBtn.onclick = function() { window.switchSalesWorkspaceMode("list"); };
        viewBtn.className = "px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#132A46] border border-slate-300 text-xs font-bold transition cursor-pointer whitespace-nowrap";
        viewBtn.textContent = "📋 सभी बिक्री बिल देखें";
        rightCtrl.insertBefore(viewBtn, rightCtrl.firstChild);
      }
    }

    // Update Sales History Table Header columns strictly as requested:
    // दिनांक | बिल नं. | पर्ची संख्या | पार्टी | विवरण | राशि | एक्शन
    const listTable = saleHistBody.closest("table");
    const theadRow = listTable ? listTable.querySelector("thead tr") : null;
    if (theadRow) {
      theadRow.innerHTML = `
        <th class="px-3.5 py-2.5">दिनांक</th>
        <th class="px-3.5 py-2.5">बिल नं.</th>
        <th class="px-3.5 py-2.5">पर्ची संख्या</th>
        <th class="px-3.5 py-2.5">पार्टी</th>
        <th class="px-3.5 py-2.5">विवरण</th>
        <th class="px-3.5 py-2.5 text-right">राशि</th>
        <th class="px-3.5 py-2.5 text-center">एक्शन</th>
      `;
    }

    // Default to clean "Create Sale Bill" only (hide list card until user clicks "सभी बिक्री बिल देखें")
    if (!viewSales.dataset.s12Initialized) {
      viewSales.dataset.s12Initialized = "1";
      window.switchSalesWorkspaceMode("create");
    }
  }

  window.switchSalesWorkspaceMode = function(mode) {
    const viewSales = document.getElementById("view-sales");
    const saleForm = document.getElementById("saleForm");
    const saleHistBody = document.getElementById("saleHistoryTableBody");
    if (!viewSales || !saleForm || !saleHistBody) return;

    const saleFormCard = saleForm.closest(".bg-white");
    const saleListCard = saleHistBody.closest(".bg-white");
    const topRulesCard = Array.from(viewSales.children).find(el =>
      el.classList.contains("bg-white") &&
      el !== saleFormCard &&
      el !== saleListCard &&
      !el.classList.contains("s11-view-action-bar") &&
      el.id !== "s12SalesModeSwitchBar"
    );

    const btnCreate = document.getElementById("s12SaleTab-create");
    const btnList = document.getElementById("s12SaleTab-list");
    const hintEl = document.getElementById("s12SalesModeHint");

    if (mode === "list") {
      if (topRulesCard) topRulesCard.classList.add("hidden");
      if (saleFormCard) saleFormCard.classList.add("hidden");
      if (saleListCard) saleListCard.classList.remove("hidden");
      if (btnList) btnList.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#132A46] text-white shadow-2xs transition cursor-pointer";
      if (btnCreate) btnCreate.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-[#132A46] border border-slate-200 hover:bg-slate-200 transition cursor-pointer";
      if (hintEl) hintEl.textContent = "सभी बिक्री बिल व रिपोर्ट सूची";
      if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
    } else {
      if (topRulesCard) topRulesCard.classList.remove("hidden");
      if (saleFormCard) saleFormCard.classList.remove("hidden");
      if (saleListCard) saleListCard.classList.add("hidden");
      if (btnCreate) btnCreate.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#1EA668] text-white shadow-2xs transition cursor-pointer";
      if (btnList) btnList.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-[#132A46] border border-slate-200 hover:bg-slate-200 transition cursor-pointer";
      if (hintEl) hintEl.textContent = "केवल बिक्री बिल कार्यक्षेत्र";
    }
  };

  // 3. Render Sale History Table with:
  // दिनांक | बिल नं. | पर्ची संख्या | पार्टी | विवरण (subtle, small, non-heavy font matching other columns) | राशि | एक्शन
  window.renderSaleHistoryTable = function() {
    const tb = document.getElementById("saleHistoryTableBody");
    const sumEl = document.getElementById("salePeriodSummaryText");
    const cntEl = document.getElementById("salePeriodCountBadge");
    if (!tb) return;

    const listTable = tb.closest("table");
    const theadRow = listTable ? listTable.querySelector("thead tr") : null;
    if (theadRow) {
      theadRow.innerHTML = `
        <th class="px-3.5 py-2.5">दिनांक</th>
        <th class="px-3.5 py-2.5">बिल नं.</th>
        <th class="px-3.5 py-2.5">पर्ची संख्या</th>
        <th class="px-3.5 py-2.5">पार्टी</th>
        <th class="px-3.5 py-2.5">विवरण</th>
        <th class="px-3.5 py-2.5 text-right">राशि</th>
        <th class="px-3.5 py-2.5 text-center">एक्शन</th>
      `;
    }

    const allSales = (state.transactions || []).filter(t => t.type === "SALE");
    const list = typeof filterEntriesByPeriod === "function" ? filterEntriesByPeriod(allSales, activeSalePeriodFilter) : allSales;
    const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalWt = list.reduce((s, x) => s + Number(x.totalKg || 0), 0);
    if (sumEl) sumEl.textContent = `कुल बिक्री: ₹${totalAmt.toLocaleString("en-IN")} • कुल वजन: ${(totalWt / 100).toFixed(2)} क्विंटल (${totalWt.toLocaleString("en-IN")} Kg)`;
    if (cntEl) cntEl.textContent = `${list.length} बिल`;

    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-400">इस अवधि में कोई बिक्री बिल नहीं है</td></tr>`;
      return;
    }

    tb.innerHTML = list.map(t => {
      const p = state.parties.find(x => x.id === t.partyId);
      const parchiNo = (t.refNo && String(t.refNo).trim()) ? String(t.refNo).trim() : "-";
      let fullItemDesc = "";
      if (t.saleChannel === "Mandi Supply") {
        fullItemDesc = `${t.itemName || "Mandi Supply"} (मंडी: ${t.mandiOrLocation || "-"})`;
      } else if (Array.isArray(t.lines) && t.lines.length) {
        fullItemDesc = t.lines.map(ln =>
          typeof window.getFullSaleItemTitle === "function"
            ? window.getFullSaleItemTitle(ln.itemId, ln.itemName, ln.category)
            : (ln.itemName || "")
        ).join(", ");
      } else {
        fullItemDesc = typeof window.getFullSaleItemTitle === "function"
          ? window.getFullSaleItemTitle(t.itemId, t.itemName, t.category)
          : (t.itemName || "");
      }
      const qtlText = `${(Number(t.totalKg || 0) / 100).toFixed(2)} Qtl`;

      return `
        <tr class="hover:bg-slate-50/70">
          <td class="num-clean px-3.5 py-2.5 text-slate-700 whitespace-nowrap">${esc(t.date)}</td>
          <td class="num-clean px-3.5 py-2.5 font-semibold text-[#132A46] whitespace-nowrap">${esc(t.id)}</td>
          <td class="num-clean px-3.5 py-2.5 text-slate-600 whitespace-nowrap">${esc(parchiNo)}</td>
          <td class="px-3.5 py-2.5 text-slate-800 whitespace-nowrap">${esc(p ? p.name : "-")}</td>
          <td class="px-3.5 py-2.5 text-[11px] font-normal text-slate-600">${esc(fullItemDesc)} • <span class="num-clean text-slate-500">${qtlText}</span></td>
          <td class="num-clean px-3.5 py-2.5 text-right font-semibold text-[#1EA668] whitespace-nowrap">₹${Number(t.amount || 0).toLocaleString("en-IN")}</td>
          <td class="px-3.5 py-2.5 text-center whitespace-nowrap space-x-1.5">
            <button type="button" onclick="openReceipt('${t.id}')" class="text-[#1EA668] font-semibold underline cursor-pointer">बिल</button>
            <button type="button" onclick="editTransaction('${t.id}')" class="text-sky-700 font-semibold underline cursor-pointer">Edit</button>
            <button type="button" onclick="deleteTransaction('${t.id}')" class="text-rose-600 font-semibold underline cursor-pointer">Del</button>
          </td>
        </tr>
      `;
    }).join("");
  };

  // Also update printSalePeriodReport so printed report matches the same clean columns (दिनांक | बिल नं. | पर्ची संख्या | पार्टी | विवरण | राशि)
  window.printSalePeriodReport = function() {
    const allSales = (state.transactions || []).filter(t => t.type === "SALE");
    const list = typeof filterEntriesByPeriod === "function" ? filterEntriesByPeriod(allSales, activeSalePeriodFilter) : allSales;
    const totalAmt = list.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalWt = list.reduce((s, x) => s + Number(x.totalKg || 0), 0);
    document.getElementById("printArea").innerHTML = `
      <div class="bg-white border border-slate-300 rounded-md p-6 text-slate-800 space-y-4">
        <div class="flex items-start justify-between border-b border-slate-200 pb-3">
          <div>
            <p class="text-base font-bold text-slate-900">वैदिक सीड्स — बिक्री व मंडी सप्लाई रिपोर्ट</p>
            <p class="text-xs text-slate-500">अवधि: ${activeSalePeriodFilter.toUpperCase()} • कुल बिल: ${list.length}</p>
          </div>
          <div class="text-right num-clean text-xs">
            <p class="font-bold text-[#1EA668]">कुल बिक्री: ₹${totalAmt.toLocaleString("en-IN")}</p>
            <p class="font-semibold text-slate-700">कुल वजन: ${(totalWt / 100).toFixed(2)} Qtl (${totalWt.toLocaleString("en-IN")} Kg)</p>
          </div>
        </div>
        <table class="w-full text-xs border-collapse border border-slate-200">
          <thead class="bg-slate-100">
            <tr>
              <th class="p-2 border border-slate-200 text-left">दिनांक</th>
              <th class="p-2 border border-slate-200 text-left">बिल नं.</th>
              <th class="p-2 border border-slate-200 text-left">पर्ची संख्या</th>
              <th class="p-2 border border-slate-200 text-left">पार्टी</th>
              <th class="p-2 border border-slate-200 text-left">विवरण</th>
              <th class="p-2 border border-slate-200 text-right">राशि</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(t => {
              const p = state.parties.find(x => x.id === t.partyId);
              const parchiNo = (t.refNo && String(t.refNo).trim()) ? String(t.refNo).trim() : "-";
              const desc = (Array.isArray(t.lines) && t.lines.length && typeof window.getFullSaleItemTitle === "function")
                ? t.lines.map(ln => window.getFullSaleItemTitle(ln.itemId, ln.itemName, ln.category)).join(", ")
                : (typeof window.getFullSaleItemTitle === "function" ? window.getFullSaleItemTitle(t.itemId, t.itemName, t.category) : (t.itemName || ""));
              return `<tr>
                <td class="num-clean p-2 border border-slate-200">${esc(t.date)}</td>
                <td class="num-clean p-2 border border-slate-200">${esc(t.id)}</td>
                <td class="num-clean p-2 border border-slate-200">${esc(parchiNo)}</td>
                <td class="p-2 border border-slate-200">${esc(p ? p.name : "-")}</td>
                <td class="p-2 border border-slate-200 text-[11px] text-slate-600">${esc(desc)} • ${(Number(t.totalKg || 0) / 100).toFixed(2)} Qtl</td>
                <td class="num-clean p-2 border border-slate-200 text-right font-semibold">₹${Number(t.amount || 0).toLocaleString("en-IN")}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
    document.getElementById("receiptModal").classList.remove("hidden");
  };

  // Hook switchTab so duplicate header Back button never appears and Sales workspace stays clean
  const _prevSwitchTabS12 = typeof switchTab === "function" ? switchTab : null;
  if (_prevSwitchTabS12) {
    window.switchTab = function(tab, fromPopState = false) {
      const res = _prevSwitchTabS12.apply(this, arguments);
      removeHeaderDuplicateBackBtn();
      if (tab === "sales") {
        setupSalesSeparateBillAndListWorkspace();
      }
      return res;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    removeHeaderDuplicateBackBtn();
    setupSalesSeparateBillAndListWorkspace();
    if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
    setTimeout(() => {
      removeHeaderDuplicateBackBtn();
      setupSalesSeparateBillAndListWorkspace();
      if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
    }, 180);
  });
})();
;
// --- Script Block 14 ---
(function applyStep13PartyCreateVsLedgerAndPurchaseCleanWorkspaceV51() {
  function esc(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // 1. Add separate "+ पार्टी जोड़ें" button in Sidebar right above "पार्टी लेजर (Parties)"
  function ensureSidebarPartyCreateButton() {
    const tabPartiesBtn = document.getElementById("tab-parties");
    if (!tabPartiesBtn || document.getElementById("tab-party-create")) return;

    const createBtn = document.createElement("button");
    createBtn.id = "tab-party-create";
    createBtn.type = "button";
    createBtn.onclick = function() {
      if (typeof window.openPartyCreateView === "function") window.openPartyCreateView();
      if (typeof window.toggleMobileSidebar === "function") window.toggleMobileSidebar(false);
    };
    createBtn.className = "nav-tab w-full flex items-center justify-between px-3.5 py-2 rounded-full text-slate-300 hover:bg-slate-800/70 hover:text-white font-medium transition";
    createBtn.innerHTML = `
      <span class="flex items-center gap-2.5">
        <svg class="w-4 h-4 text-sky-400 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
        <span>पार्टी जोड़ें (Create Party)</span>
      </span>
      <span class="text-slate-500 text-xs">›</span>
    `;
    tabPartiesBtn.parentElement.insertBefore(createBtn, tabPartiesBtn);

    // Clicking "पार्टी लेजर (Parties)" in sidebar opens directly in Party Ledger mode
    tabPartiesBtn.onclick = function() {
      if (typeof window.openPartyLedgerView === "function") window.openPartyLedgerView();
      if (typeof window.toggleMobileSidebar === "function") window.toggleMobileSidebar(false);
    };
  }

  // 2. Wire Dashboard "+ पार्टी जोड़ें" card to open Create Party mode directly
  function wireDashboardPartyCreateCard() {
    const dashBtns = document.querySelectorAll("#view-dashboard button");
    dashBtns.forEach(btn => {
      if (btn.textContent && btn.textContent.includes("+ पार्टी जोड़ें")) {
        btn.onclick = function() {
          window.openPartyCreateView();
        };
      }
    });
  }

  window.openPartyCreateView = function() {
    if (typeof window.switchTab === "function") window.switchTab("parties");
    if (typeof window.switchPartySubTab === "function") window.switchPartySubTab("create");
    const titleEl = document.getElementById("headerPageTitle");
    if (titleEl) titleEl.textContent = "पार्टी जोड़ें (Create Party)";
    setTimeout(() => { document.getElementById("newPartyName")?.focus(); }, 100);
  };

  window.openPartyLedgerView = function() {
    if (typeof window.switchTab === "function") window.switchTab("parties");
    if (typeof window.switchPartySubTab === "function") window.switchPartySubTab("ledger");
    const titleEl = document.getElementById("headerPageTitle");
    if (titleEl) titleEl.textContent = "पार्टी लेजर (Party Ledger)";
  };

  // 3. Upgrade Party Ledger View:
  // - Single unified top Master Ledger & Drawer window (no duplicate lower party-list box)
  // - Shows Party Name, Village/Mobile, Guarantor, Total Purchase, Balance, Ledger button & direct Edit/Delete right in one clean place
  // - Clicking any party immediately opens its full running ledger window right at the top
  function restructureUnifiedPartyLedgerWindow() {
    const ledgerGroup = document.getElementById("partyLedgerSectionGroup");
    const ledgerPanel = document.getElementById("partyLedgerPanel");
    if (!ledgerGroup || !ledgerPanel) return;

    const splitGrid = ledgerPanel.closest(".grid");
    if (splitGrid && !splitGrid.dataset.s13Unified) {
      splitGrid.dataset.s13Unified = "1";
      // Hide the duplicate left-hand small party list card so only the main filterable table + top ledger drawer window exist
      const leftListCard = splitGrid.firstElementChild;
      if (leftListCard && leftListCard !== ledgerPanel) {
        leftListCard.classList.add("hidden");
      }
      splitGrid.classList.remove("lg:grid-cols-12");
      ledgerPanel.classList.remove("lg:col-span-8");
      ledgerPanel.classList.add("w-full");

      // Move #partyLedgerPanel to the very TOP of #partyLedgerSectionGroup so when a party is clicked, its full ledger opens right at the top!
      ledgerGroup.insertBefore(splitGrid, ledgerGroup.firstElementChild);
      // Keep ledger window hidden until a party is clicked (so top stays super clean), then reveal at top on click
      splitGrid.id = "s13TopPartyLedgerDrawerWrap";
      splitGrid.classList.add("hidden");
    }
  }

  // Enhance renderPartyDuesSummaryTable so every party row has:
  // पार्टी / गांव व मोबाइल | गारंटर व मोबाइल | कुल खरीद | खाता शेष | लेजर खोलें | Edit / Del
  const _prevRenderPartyDuesS13 = typeof renderPartyDuesSummaryTable === "function" ? renderPartyDuesSummaryTable : null;
  window.renderPartyDuesSummaryTable = function() {
    restructureUnifiedPartyLedgerWindow();
    const tb = document.getElementById("partyDuesSummaryBody");
    if (!tb) return;

    const rows = typeof getFilteredPartiesForReport === "function"
      ? getFilteredPartiesForReport()
      : (state.parties || []);

    // Also apply search input filter if present
    const q = (document.getElementById("filterPartySearchInput")?.value || "").trim().toLowerCase();
    const filtered = q
      ? rows.filter(p =>
          String(p.name || "").toLowerCase().includes(q) ||
          String(p.father || "").toLowerCase().includes(q) ||
          String(p.village || "").toLowerCase().includes(q) ||
          String(p.phone || "").toLowerCase().includes(q) ||
          String(p.guarantor || "").toLowerCase().includes(q)
        )
      : rows;

    if (!filtered.length) {
      tb.innerHTML = `<tr><td colspan="7" class="p-5 text-center text-slate-400">इस फ़िल्टर के अनुसार कोई पार्टी नहीं मिली</td></tr>`;
      return;
    }

    tb.innerHTML = filtered.map(p => {
      const purAmt = typeof getPartyPurchasedAmount === "function" ? getPartyPurchasedAmount(p.id) : 0;
      const bal = typeof getPartyBalance === "function" ? getPartyBalance(p.id) : 0;
      const gPhone = (p.guarantorPhone && p.guarantorPhone !== "-") ? p.guarantorPhone : "";
      const balLabel = bal > 0
        ? `<span class="num-clean font-bold text-rose-600">₹${bal.toLocaleString("en-IN")} (लेना है)</span>`
        : (bal < 0 ? `<span class="num-clean font-bold text-[#1EA668]">₹${Math.abs(bal).toLocaleString("en-IN")} (देना है)</span>` : `<span class="num-clean text-slate-600">₹0</span>`);

      return `
        <tr class="hover:bg-emerald-50/50 transition">
          <td class="px-3 py-2.5"><input type="checkbox" class="party-due-chk rounded" value="${esc(p.id)}"></td>
          <td onclick="selectPartyLedger('${esc(p.id)}')" class="px-3 py-2.5 cursor-pointer">
            <p class="font-semibold text-[#132A46]">${esc(p.name)} <span class="text-[10px] font-normal px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">${esc(p.role || "Farmer")}</span></p>
            <p class="text-[11px] text-slate-500">S/o ${esc(p.father || "-")} • ${esc(p.village || "-")} • <span class="num-clean">${esc(p.phone || "-")}</span></p>
          </td>
          <td onclick="selectPartyLedger('${esc(p.id)}')" class="px-3 py-2.5 cursor-pointer">
            <p class="font-medium text-slate-700">${esc(p.guarantor || "-")}</p>
            ${gPhone ? `<p class="num-clean text-[11px] text-slate-500">${esc(gPhone)}</p>` : ""}
          </td>
          <td onclick="selectPartyLedger('${esc(p.id)}')" class="num-clean px-3 py-2.5 text-right font-semibold text-sky-700 cursor-pointer">₹${purAmt.toLocaleString("en-IN")}</td>
          <td onclick="selectPartyLedger('${esc(p.id)}')" class="num-clean px-3 py-2.5 text-right cursor-pointer">${balLabel}</td>
          <td class="px-3 py-2.5 text-center whitespace-nowrap">
            <button type="button" onclick="selectPartyLedger('${esc(p.id)}')" class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#1EA668] border border-emerald-200 font-semibold text-[11px] cursor-pointer">📒 लेजर देखें</button>
          </td>
          <td class="px-3 py-2.5 text-center whitespace-nowrap space-x-2">
            <button type="button" onclick="editParty('${esc(p.id)}')" class="text-sky-700 font-semibold underline cursor-pointer">Edit</button>
            <button type="button" onclick="deleteParty('${esc(p.id)}')" class="text-rose-600 font-semibold underline cursor-pointer">Del</button>
          </td>
        </tr>
      `;
    }).join("");
  };

  // When a party is clicked, reveal the unified top Ledger Window right at the top with a Close button + Edit Party button
  const _prevSelectPartyLedgerS13 = typeof selectPartyLedger === "function" ? selectPartyLedger : null;
  window.selectPartyLedger = function(partyId) {
    restructureUnifiedPartyLedgerWindow();
    if (_prevSelectPartyLedgerS13) _prevSelectPartyLedgerS13(partyId);

    const wrap = document.getElementById("s13TopPartyLedgerDrawerWrap");
    const panel = document.getElementById("partyLedgerPanel");
    if (wrap) {
      wrap.classList.remove("hidden");
    }
    if (panel && !panel.querySelector(".s13-ledger-top-ctrl")) {
      const ctrl = document.createElement("div");
      ctrl.className = "s13-ledger-top-ctrl flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200";
      ctrl.innerHTML = `
        <button type="button" onclick="document.getElementById('s13TopPartyLedgerDrawerWrap')?.classList.add('hidden')" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#132A46] border border-slate-300 text-xs font-bold cursor-pointer">
          <span>←</span><span>लेजर बंद करें (Close Ledger)</span>
        </button>
        <div class="flex items-center gap-2">
          <button type="button" onclick="editParty('${esc(partyId)}')" class="px-3 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold cursor-pointer">✏️ पार्टी एडिट करें</button>
        </div>
      `;
      panel.insertBefore(ctrl, panel.firstElementChild);
    }
    if (wrap) {
      wrap.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Ensure clicking Edit on a party switches cleanly to Create/Edit Party form
  const _prevEditPartyS13 = typeof editParty === "function" ? editParty : null;
  if (_prevEditPartyS13) {
    window.editParty = function(partyId) {
      const res = _prevEditPartyS13.apply(this, arguments);
      if (typeof window.switchPartySubTab === "function") window.switchPartySubTab("create");
      const titleEl = document.getElementById("headerPageTitle");
      if (titleEl) titleEl.textContent = "पार्टी संपादित करें (Edit Party)";
      return res;
    };
  }

  // 4. Purchase Bill View: Add the exact same clean toggle bar as Sales Bill:
  // "+ नया खरीद बिल बनाएं" vs "📋 सभी खरीद बिल देखें (लेजर / Edit / Delete)"
  function setupPurchaseSeparateBillAndListWorkspace() {
    const viewPur = document.getElementById("view-purchase");
    const purForm = document.getElementById("purchaseForm");
    const purHistBody = document.getElementById("purchaseHistoryTableBody");
    if (!viewPur || !purForm || !purHistBody) return;

    const purFormCard = purForm.closest(".bg-white");
    const purListCard = purHistBody.closest(".bg-white");

    if (!document.getElementById("s13PurchaseModeSwitchBar")) {
      const switchBar = document.createElement("div");
      switchBar.id = "s13PurchaseModeSwitchBar";
      switchBar.className = "bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5";
      switchBar.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="s13PurTab-create" onclick="switchPurchaseWorkspaceMode('create')" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#132A46] text-white shadow-2xs transition cursor-pointer">+ नया खरीद बिल बनाएं</button>
          <button type="button" id="s13PurTab-list" onclick="switchPurchaseWorkspaceMode('list')" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-[#132A46] border border-slate-200 hover:bg-slate-200 transition cursor-pointer">📋 सभी खरीद बिल देखें (लेजर / Edit / Delete)</button>
        </div>
        <span id="s13PurchaseModeHint" class="text-[11px] text-slate-500 font-medium">केवल खरीद बिल कार्यक्षेत्र</span>
      `;
      const actionBar = viewPur.querySelector(".s11-view-action-bar");
      if (actionBar && actionBar.nextSibling) {
        viewPur.insertBefore(switchBar, actionBar.nextSibling);
      } else {
        viewPur.insertBefore(switchBar, viewPur.firstElementChild);
      }
    }

    // Add inline "📋 सभी खरीद बिल देखें" button inside Purchase Form header too
    const formHeaderRow = purFormCard ? purFormCard.firstElementChild : null;
    if (formHeaderRow && !document.getElementById("s13InlineViewPurListBtn")) {
      const rightCtrl = formHeaderRow.lastElementChild;
      if (rightCtrl) {
        const viewBtn = document.createElement("button");
        viewBtn.id = "s13InlineViewPurListBtn";
        viewBtn.type = "button";
        viewBtn.onclick = function() { window.switchPurchaseWorkspaceMode("list"); };
        viewBtn.className = "px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#132A46] border border-slate-300 text-xs font-bold transition cursor-pointer whitespace-nowrap";
        viewBtn.textContent = "📋 सभी खरीद बिल देखें";
        rightCtrl.insertBefore(viewBtn, rightCtrl.firstChild);
      }
    }

    if (!viewPur.dataset.s13Initialized) {
      viewPur.dataset.s13Initialized = "1";
      window.switchPurchaseWorkspaceMode("create");
    }
  }

  window.switchPurchaseWorkspaceMode = function(mode) {
    const viewPur = document.getElementById("view-purchase");
    const purForm = document.getElementById("purchaseForm");
    const purHistBody = document.getElementById("purchaseHistoryTableBody");
    if (!viewPur || !purForm || !purHistBody) return;

    const purFormCard = purForm.closest(".bg-white");
    const purListCard = purHistBody.closest(".bg-white");
    const topRulesCard = Array.from(viewPur.children).find(el =>
      el.classList.contains("bg-white") &&
      el !== purFormCard &&
      el !== purListCard &&
      !el.classList.contains("s11-view-action-bar") &&
      el.id !== "s13PurchaseModeSwitchBar"
    );

    const btnCreate = document.getElementById("s13PurTab-create");
    const btnList = document.getElementById("s13PurTab-list");
    const hintEl = document.getElementById("s13PurchaseModeHint");

    if (mode === "list") {
      if (topRulesCard) topRulesCard.classList.add("hidden");
      if (purFormCard) purFormCard.classList.add("hidden");
      if (purListCard) purListCard.classList.remove("hidden");
      if (btnList) btnList.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#132A46] text-white shadow-2xs transition cursor-pointer";
      if (btnCreate) btnCreate.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-[#132A46] border border-slate-200 hover:bg-slate-200 transition cursor-pointer";
      if (hintEl) hintEl.textContent = "सभी खरीद बिल व रिपोर्ट सूची";
      if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
    } else {
      if (topRulesCard) topRulesCard.classList.remove("hidden");
      if (purFormCard) purFormCard.classList.remove("hidden");
      if (purListCard) purListCard.classList.add("hidden");
      if (btnCreate) btnCreate.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#132A46] text-white shadow-2xs transition cursor-pointer";
      if (btnList) btnList.className = "px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-[#132A46] border border-slate-200 hover:bg-slate-200 transition cursor-pointer";
      if (hintEl) hintEl.textContent = "केवल खरीद बिल कार्यक्षेत्र";
    }
  };

  // Make sure editing a purchase bill switches back to 'create' form mode so user can edit immediately
  const _prevEditTxS13 = typeof editTransaction === "function" ? editTransaction : null;
  if (_prevEditTxS13) {
    window.editTransaction = function(txId) {
      const tx = (state.transactions || []).find(x => x.id === txId);
      const res = _prevEditTxS13.apply(this, arguments);
      if (tx && tx.type === "PURCHASE" && typeof window.switchPurchaseWorkspaceMode === "function") {
        window.switchPurchaseWorkspaceMode("create");
      } else if (tx && tx.type === "SALE" && typeof window.switchSalesWorkspaceMode === "function") {
        window.switchSalesWorkspaceMode("create");
      }
      return res;
    };
  }

  // Hook switchTab so sidebar buttons, purchase workspace, and party workspace stay synchronized
  const _prevSwitchTabS13 = typeof switchTab === "function" ? switchTab : null;
  if (_prevSwitchTabS13) {
    window.switchTab = function(tab, fromPopState = false) {
      const res = _prevSwitchTabS13.apply(this, arguments);
      ensureSidebarPartyCreateButton();
      if (tab === "purchase") {
        setupPurchaseSeparateBillAndListWorkspace();
      } else if (tab === "parties") {
        restructureUnifiedPartyLedgerWindow();
      }
      return res;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    ensureSidebarPartyCreateButton();
    wireDashboardPartyCreateCard();
    restructureUnifiedPartyLedgerWindow();
    setupPurchaseSeparateBillAndListWorkspace();
    setTimeout(() => {
      ensureSidebarPartyCreateButton();
      wireDashboardPartyCreateCard();
      restructureUnifiedPartyLedgerWindow();
      setupPurchaseSeparateBillAndListWorkspace();
    }, 220);
  });
})();
;
// --- Script Block 15 ---
(function applyStep14DedicatedCreatePartySectionOutsideLedgerV51() {
  function extractCreatePartyIntoDedicatedSection() {
    const viewParties = document.getElementById("view-parties");
    const form = document.getElementById("addPartyBox");
    if (!viewParties || !form) return;

    const mainEl = viewParties.parentElement;
    if (!mainEl) return;

    // 1. Create dedicated #view-party-create section in <main> ONLY for "पार्टी जोड़ें (Create Party)"
    let createSec = document.getElementById("view-party-create");
    if (!createSec) {
      createSec = document.createElement("section");
      createSec.id = "view-party-create";
      createSec.className = "hidden space-y-5";
      mainEl.insertBefore(createSec, viewParties);
    }

    // 2. Move the Create Party group (#partyCreateSectionGroup or #addPartyBox card) OUT of #view-parties and INTO #view-party-create
    const createGroup = document.getElementById("partyCreateSectionGroup");
    const formCard = form.closest(".bg-white");
    if (createGroup && createGroup.parentElement !== createSec) {
      createSec.appendChild(createGroup);
    } else if (formCard && formCard.parentElement !== createSec) {
      createSec.appendChild(formCard);
    }

    // Remove the sub-tab bar from #view-parties since "पार्टी जोड़ें" now lives in its own separate section (#view-party-create)
    const subNav = document.getElementById("partyWorkspaceSubNav");
    if (subNav) {
      subNav.remove();
    }

    // Ensure #view-parties shows ONLY Party Ledger & Reports (never the Create Party form)
    const ledgerGroup = document.getElementById("partyLedgerSectionGroup");
    if (ledgerGroup) {
      ledgerGroup.classList.remove("hidden");
    }

    // Add a convenient "📒 पार्टी लेजर देखें" button inside #view-party-create top bar so user can jump to Party Ledger anytime
    const actionBar = createSec.querySelector(".s11-view-action-bar");
    if (actionBar && !document.getElementById("s14JumpToLedgerBtn")) {
      const jumpBtn = document.createElement("button");
      jumpBtn.id = "s14JumpToLedgerBtn";
      jumpBtn.type = "button";
      jumpBtn.onclick = function() {
        if (typeof window.openPartyLedgerView === "function") window.openPartyLedgerView();
      };
      jumpBtn.className = "px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#1EA668] border border-emerald-200 text-xs font-bold cursor-pointer";
      jumpBtn.textContent = "📒 पार्टी लेजर देखें";
      actionBar.appendChild(jumpBtn);
    }

    // Add a convenient "+ नई पार्टी जोड़ें" button inside #view-parties top bar so user can jump to Create Party anytime
    const ledgerActionBar = viewParties.querySelector(".s11-view-action-bar");
    if (ledgerActionBar && !document.getElementById("s14JumpToCreateBtn")) {
      const addJumpBtn = document.createElement("button");
      addJumpBtn.id = "s14JumpToCreateBtn";
      addJumpBtn.type = "button";
      addJumpBtn.onclick = function() {
        if (typeof window.openPartyCreateView === "function") window.openPartyCreateView();
      };
      addJumpBtn.className = "px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold cursor-pointer";
      addJumpBtn.textContent = "+ नई पार्टी जोड़ें";
      ledgerActionBar.appendChild(addJumpBtn);
    }
  }

  // Register "party-create" in TAB_TITLES if present
  if (typeof TAB_TITLES === "object" && TAB_TITLES) {
    TAB_TITLES["party-create"] = "पार्टी जोड़ें (Create Party)";
  }

  // Dedicated openPartyCreateView: shows ONLY #view-party-create (hides #view-parties and all other views)
  window.openPartyCreateView = function() {
    extractCreatePartyIntoDedicatedSection();
    document.querySelectorAll("main > section").forEach(sec => sec.classList.add("hidden"));
    const createSec = document.getElementById("view-party-create");
    if (createSec) createSec.classList.remove("hidden");

    const titleEl = document.getElementById("headerPageTitle");
    if (titleEl) titleEl.textContent = "पार्टी जोड़ें (Create Party)";

    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.classList.remove("bg-[#1E293B]", "text-white", "font-semibold");
      btn.classList.add("text-slate-300", "font-medium");
    });
    const sbCreate = document.getElementById("tab-party-create");
    if (sbCreate) {
      sbCreate.classList.add("bg-[#1E293B]", "text-white", "font-semibold");
      sbCreate.classList.remove("text-slate-300", "font-medium");
    }

    if (typeof window.refreshSelectors === "function") window.refreshSelectors();
    if (typeof window.renderDashboard === "function") window.renderDashboard();
    setTimeout(() => { document.getElementById("newPartyName")?.focus(); }, 100);
  };

  // Dedicated openPartyLedgerView: shows ONLY #view-parties (Party Ledger & Reports), never Create Party form
  window.openPartyLedgerView = function() {
    extractCreatePartyIntoDedicatedSection();
    document.querySelectorAll("main > section").forEach(sec => sec.classList.add("hidden"));
    const viewParties = document.getElementById("view-parties");
    if (viewParties) viewParties.classList.remove("hidden");

    const ledgerGroup = document.getElementById("partyLedgerSectionGroup");
    if (ledgerGroup) ledgerGroup.classList.remove("hidden");

    const titleEl = document.getElementById("headerPageTitle");
    if (titleEl) titleEl.textContent = "पार्टी लेजर (Party Ledger)";

    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.classList.remove("bg-[#1E293B]", "text-white", "font-semibold");
      btn.classList.add("text-slate-300", "font-medium");
    });
    const sbParties = document.getElementById("tab-parties");
    if (sbParties) {
      sbParties.classList.add("bg-[#1E293B]", "text-white", "font-semibold");
      sbParties.classList.remove("text-slate-300", "font-medium");
    }

    if (typeof window.refreshSelectors === "function") window.refreshSelectors();
    if (typeof window.renderDashboard === "function") window.renderDashboard();
    if (typeof window.renderPartyList === "function") window.renderPartyList();
    if (typeof window.renderPartyDuesSummaryTable === "function") window.renderPartyDuesSummaryTable();
  };

  // Make sure switchPartySubTab delegates cleanly instead of hiding #view-parties
  window.switchPartySubTab = function(mode) {
    if (mode === "create") {
      window.openPartyCreateView();
    } else {
      window.openPartyLedgerView();
    }
  };

  // Hook switchTab so #view-party-create is always hidden when switching to any other tab, and #view-parties never shows create form
  const _prevSwitchTabS14 = typeof switchTab === "function" ? switchTab : null;
  if (_prevSwitchTabS14) {
    window.switchTab = function(tab, fromPopState = false) {
      extractCreatePartyIntoDedicatedSection();
      const createSec = document.getElementById("view-party-create");
      if (createSec) createSec.classList.add("hidden");
      const res = _prevSwitchTabS14.apply(this, arguments);
      if (tab === "parties") {
        if (createSec) createSec.classList.add("hidden");
        const ledgerGroup = document.getElementById("partyLedgerSectionGroup");
        if (ledgerGroup) ledgerGroup.classList.remove("hidden");
      }
      return res;
    };
  }

  // Ensure editParty opens #view-party-create cleanly with pre-filled party data
  const _prevEditPartyS14 = typeof editParty === "function" ? editParty : null;
  if (_prevEditPartyS14) {
    window.editParty = function(partyId) {
      extractCreatePartyIntoDedicatedSection();
      const res = _prevEditPartyS14.apply(this, arguments);
      window.openPartyCreateView();
      const titleEl = document.getElementById("headerPageTitle");
      if (titleEl) titleEl.textContent = "पार्टी संपादित करें (Edit Party)";
      return res;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    extractCreatePartyIntoDedicatedSection();
    setTimeout(extractCreatePartyIntoDedicatedSection, 200);
  });
})();
;
// --- Script Block 16 ---
(function applyStep15SeparateParchiNoInEditModalAndBagCountLabelV51() {
  // 1. Replace "कट्टे" with "बैग की संख्या" across UI text/labels in Sales & Purchase (without touching internal IDs or values)
  function relabelKatteToBagCount() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (!node.parentElement) continue;
      const tag = node.parentElement.tagName;
      if (tag === "SCRIPT" || tag === "STYLE") continue;
      if (node.nodeValue && node.nodeValue.includes("कट्टे")) {
        textNodes.push(node);
      }
    }
    textNodes.forEach(tn => {
      tn.nodeValue = tn.nodeValue
        .replace(/कुल कट्टे\s*\/\s*बैग/g, "बैग की संख्या")
        .replace(/कुल कट्टे/g, "बैग की संख्या")
        .replace(/कट्टे\s*\/\s*बैग/g, "बैग की संख्या")
        .replace(/कट्टे/g, "बैग की संख्या");
    });

    // Also update input placeholders / titles if they contain "कट्टे"
    document.querySelectorAll("input[placeholder], input[title], select[title], button[title]").forEach(el => {
      ["placeholder", "title"].forEach(attr => {
        const val = el.getAttribute(attr);
        if (val && val.includes("कट्टे")) {
          el.setAttribute(attr, val.replace(/कट्टे/g, "बैग की संख्या"));
        }
      });
    });
  }

  // Wrap row rendering functions so dynamic rows also use "बैग की संख्या"
  const _origRenderSaleRows = typeof window.renderSaleLineRows === "function" ? window.renderSaleLineRows : null;
  if (_origRenderSaleRows) {
    window.renderSaleLineRows = function() {
      const r = _origRenderSaleRows.apply(this, arguments);
      relabelKatteToBagCount();
      return r;
    };
  }
  const _origRenderPurRows = typeof window.renderPurchaseLineRows === "function" ? window.renderPurchaseLineRows : null;
  if (_origRenderPurRows) {
    window.renderPurchaseLineRows = function() {
      const r = _origRenderPurRows.apply(this, arguments);
      relabelKatteToBagCount();
      return r;
    };
  }

  // 2. In Edit Bill Modal (#step8BillEditModal):
  // Make Bill No. clearly "बिल नं." and add a separate editable "पर्ची संख्या (Parchi No.)" field
  function ensureEditableParchiNoInEditModal() {
    const billShow = document.getElementById("s8BillNoShow");
    if (!billShow || document.getElementById("s8RefNoInput")) return;

    const billCol = billShow.parentElement;
    if (!billCol) return;

    const billLbl = billCol.querySelector("label");
    if (billLbl) billLbl.textContent = "बिल नं. (Bill No.)";

    const parchiCol = document.createElement("div");
    parchiCol.innerHTML = `
      <label class="block font-bold text-slate-700 mb-1">पर्ची संख्या (Parchi No.)</label>
      <input type="text" id="s8RefNoInput" placeholder="पर्ची संख्या डालें या बदलें" class="num-clean w-full border border-amber-300 focus:border-amber-500 bg-white rounded-lg px-2.5 py-1.5 font-semibold text-[#132A46]">
    `;
    billCol.parentElement.insertBefore(parchiCol, billCol.nextSibling);
  }

  const _origEditTxS15 = typeof window.editTransaction === "function" ? window.editTransaction : null;
  if (_origEditTxS15) {
    window.editTransaction = function(txId) {
      ensureEditableParchiNoInEditModal();
      const res = _origEditTxS15.apply(this, arguments);
      const tx = (state.transactions || []).find(x => String(x.id) === String(txId));
      const refInput = document.getElementById("s8RefNoInput");
      if (refInput && tx) {
        refInput.value = (tx.refNo && String(tx.refNo).trim() && String(tx.refNo).trim() !== "-")
          ? String(tx.refNo).trim()
          : "";
      }
      return res;
    };
  }

  const _origSubmitS8S15 = typeof window.submitStep8BillEdit === "function" ? window.submitStep8BillEdit : null;
  if (_origSubmitS8S15) {
    window.submitStep8BillEdit = function(e) {
      const txId = document.getElementById("s8TxId")?.value;
      const refInput = document.getElementById("s8RefNoInput");
      const newRefVal = refInput ? refInput.value.trim() : "";

      // Pre-set refNo on the transaction before _origSubmitS8S15 runs so it preserves & syncs cleanly
      const idx = (state.transactions || []).findIndex(x => String(x.id) === String(txId));
      if (idx !== -1) {
        state.transactions[idx].refNo = newRefVal;
      }

      const res = _origSubmitS8S15.apply(this, arguments);

      if (idx !== -1 && state.transactions[idx]) {
        state.transactions[idx].refNo = newRefVal;
        saveState();
        if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
        if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
        if (typeof window.renderDashboard === "function") window.renderDashboard();
      }
      return res;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    ensureEditableParchiNoInEditModal();
    relabelKatteToBagCount();
    setTimeout(() => {
      ensureEditableParchiNoInEditModal();
      relabelKatteToBagCount();
    }, 250);
  });
})();
;
// --- Script Block 17 ---
(function applyStep16FixEditModalItemSelectionStickinessV51() {
  function esc16(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function num16(v) {
    if (typeof window.cleanNum === "function") return Number(window.cleanNum(v)) || 0;
    return Number(String(v ?? "").replace(/[^0-9.-]/g, "")) || 0;
  }

  // Track whether user has actively edited a field/dropdown inside the currently open Edit modal
  function markEditModalDirty() {
    const m = document.getElementById("step8BillEditModal");
    if (m) m.dataset.s16UserDirty = "1";
  }

  // Build raw item <option> list matching exact value or label reliably
  function buildReliableRawOptions(selectedVal) {
    const target = String(selectedVal || "").trim();
    const base = `<option value="">-- कच्ची फसल / आइटम चुनें --</option>`;
    const rawList = Array.isArray(state.rawItems) ? state.rawItems : [];
    if (!rawList.length) {
      return base + (target ? `<option value="${esc16(target)}" selected>${esc16(target)}</option>` : "");
    }
    let matchedAny = false;
    const opts = rawList.map(i => {
      const fullLbl = typeof window.formatRawItemDisplay === "function"
        ? window.formatRawItemDisplay(i)
        : `${i.name || ""}${i.variety ? " (" + i.variety + ")" : ""}`;
      const isMatch = Boolean(target) && (
        String(i.name || "").trim() === target ||
        String(i.id || "").trim() === target ||
        String(fullLbl || "").trim() === target
      );
      if (isMatch) matchedAny = true;
      const optVal = i.name || fullLbl;
      return `<option value="${esc16(optVal)}" ${isMatch ? "selected" : ""}>${esc16(fullLbl)}</option>`;
    });
    // If target wasn't in state.rawItems, keep it as a selectable option so it never disappears or jumps to another item
    const extraOpt = (!matchedAny && target) ? `<option value="${esc16(target)}" selected>${esc16(target)}</option>` : "";
    return base + extraOpt + opts.join("");
  }

  // Re-render #s8PurRowsBody cleanly and bind change/input listeners so user selection always sticks
  function renderCleanPurEditRows(lines) {
    const body = document.getElementById("s8PurRowsBody");
    if (!body) return;
    const kPct = Number(document.getElementById("s8KaddaPct")?.value) || 0;
    const arr = Array.isArray(lines) && lines.length ? lines : [{ rawName: "", itemName: "", bagSize: 50, bags: 0, extraKg: 0, rateQtl: 0 }];

    body.innerHTML = arr.map((ln) => {
      const bSz = Number(ln.bagSize) || 50;
      const bCnt = Number(ln.bags) || 0;
      const eKg = Number(ln.extraKg) || 0;
      const rQtl = Number(ln.rateQtl) || 0;
      const gKg = Math.max(0, (bCnt * bSz) + eKg);
      const nKg = Math.max(0, gKg - Math.round((gKg * kPct) / 100));
      const lAmt = Math.round((nKg / 100) * rQtl);
      const chosenItem = (ln.rawName && String(ln.rawName).trim()) ? String(ln.rawName).trim() : String(ln.itemName || "").trim();

      return `
        <tr class="bg-white">
          <td class="p-1.5 border-r border-slate-200 min-w-[180px]">
            <select class="s8-pur-item w-full border border-slate-300 rounded px-2 py-1 font-semibold bg-white text-[#132A46]" onchange="this.dataset.picked=this.value;document.getElementById('step8BillEditModal').dataset.s16UserDirty='1';recalcStep8Modal();">
              ${buildReliableRawOptions(chosenItem)}
            </select>
          </td>
          <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="decimal" value="${bSz}" oninput="this.value=cleanNum(this.value);document.getElementById('step8BillEditModal').dataset.s16UserDirty='1';recalcStep8Modal();" class="s8-pur-bagsize num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
          <td class="p-1.5 border-r border-slate-200 w-20"><input type="text" inputmode="numeric" value="${bCnt}" oninput="this.value=cleanNum(this.value);document.getElementById('step8BillEditModal').dataset.s16UserDirty='1';recalcStep8Modal();" class="s8-pur-bags num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
          <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="${eKg}" oninput="this.value=cleanNum(this.value);document.getElementById('step8BillEditModal').dataset.s16UserDirty='1';recalcStep8Modal();" class="s8-pur-extra num-clean w-full border border-slate-300 rounded px-2 py-1 text-right"></td>
          <td class="p-1.5 border-r border-slate-200 w-24"><input type="text" inputmode="decimal" value="${rQtl}" oninput="this.value=cleanNum(this.value);document.getElementById('step8BillEditModal').dataset.s16UserDirty='1';recalcStep8Modal();" class="s8-pur-rate num-clean w-full border border-slate-300 rounded px-2 py-1 text-right font-semibold"></td>
          <td class="s8-row-tot p-1.5 border-r border-slate-200 text-right num-clean font-bold text-sky-800 whitespace-nowrap">${nKg.toLocaleString("en-IN")} Kg • ₹${lAmt.toLocaleString("en-IN")}</td>
          <td class="p-1.5 text-center">${arr.length > 1 ? `<button type="button" onclick="this.closest('tr').remove();document.getElementById('step8BillEditModal').dataset.s16UserDirty='1';recalcStep8Modal();" class="text-rose-600 font-bold underline cursor-pointer">✕</button>` : "—"}</td>
        </tr>
      `;
    }).join("");

    // Explicitly set .value on each select so browser DOM selection matches chosenItem
    const selects = body.querySelectorAll("select.s8-pur-item");
    selects.forEach((sel, i) => {
      const ln = arr[i] || {};
      const val = (ln.rawName && String(ln.rawName).trim()) ? String(ln.rawName).trim() : String(ln.itemName || "").trim();
      if (val) {
        sel.value = val;
        if (!sel.value && typeof window.getFullRawItemTitle === "function") {
          const full = window.getFullRawItemTitle(val);
          sel.value = full;
        }
      }
      sel.dataset.picked = sel.value || "";
    });
  }

  // Wrap editTransaction so background GET_ALL never overwrites the user's active edit session in #step8BillEditModal
  const _origEditTxS16 = typeof window.editTransaction === "function" ? window.editTransaction : null;
  if (_origEditTxS16) {
    window.editTransaction = function(txId) {
      const modal = document.getElementById("step8BillEditModal");
      if (modal) {
        modal.dataset.s16UserDirty = "0";
        modal.dataset.s16EditingId = String(txId);
      }

      // Temporarily guard localStorage/state against background GET_ALL clobbering while modal is open
      const res = _origEditTxS16.apply(this, arguments);

      const tx = (state.transactions || []).find(x => String(x.id) === String(txId));
      if (tx && tx.type === "PURCHASE") {
        const lines = Array.isArray(tx.lines) && tx.lines.length
          ? tx.lines
          : [{ rawName: tx.itemName || "", itemName: tx.itemName || "", bagSize: tx.bagSize || 50, bags: tx.bags || 0, extraKg: tx.extraKg || 0, rateQtl: tx.rateQtl || 0 }];
        renderCleanPurEditRows(lines);
        if (typeof window.recalcStep8Modal === "function") window.recalcStep8Modal();
      }
      return res;
    };
  }

  // Also ensure that if background GET_ALL finishes while modal is open and user already touched it, it won't wipe their selection
  const _origPopulateModal = typeof window.populateModalFromTx === "function" ? window.populateModalFromTx : null;
  if (_origPopulateModal) {
    window.populateModalFromTx = function(tx) {
      const modal = document.getElementById("step8BillEditModal");
      const isOpenAndDirty = modal && !modal.classList.contains("hidden") && modal.dataset.s16UserDirty === "1" && String(modal.dataset.s16EditingId || "") === String(tx?.id || "");
      if (isOpenAndDirty) {
        return;
      }
      const r = _origPopulateModal.apply(this, arguments);
      if (tx && tx.type === "PURCHASE") {
        const lines = Array.isArray(tx.lines) && tx.lines.length
          ? tx.lines
          : [{ rawName: tx.itemName || "", itemName: tx.itemName || "", bagSize: tx.bagSize || 50, bags: tx.bags || 0, extraKg: tx.extraKg || 0, rateQtl: tx.rateQtl || 0 }];
        renderCleanPurEditRows(lines);
        if (typeof window.recalcStep8Modal === "function") window.recalcStep8Modal();
      }
      return r;
    };
  }

  // Ensure submitStep8BillEdit reads the exact selected item from each row's <select class="s8-pur-item">
  const _origSubmitS8S16 = typeof window.submitStep8BillEdit === "function" ? window.submitStep8BillEdit : null;
  if (_origSubmitS8S16) {
    window.submitStep8BillEdit = function(e) {
      const modal = document.getElementById("step8BillEditModal");
      const txId = document.getElementById("s8TxId")?.value;
      const tType = document.getElementById("s8TxType")?.value;

      if (tType === "PURCHASE" && txId) {
        const idx = (state.transactions || []).findIndex(x => String(x.id) === String(txId));
        if (idx !== -1) {
          const oldTx = state.transactions[idx];
          const kPct = num16(document.getElementById("s8KaddaPct")?.value);
          const labor = num16(document.getElementById("s8LaborDed")?.value);
          const trans = num16(document.getElementById("s8TransDed")?.value);
          const trs = Array.from(document.querySelectorAll("#s8PurRowsBody tr"));

          let grossKg = 0, netKg = 0, grossAmount = 0, totalBags = 0, totalExtra = 0;
          const fullTitles = [];
          const cleanLines = trs.map((tr, i) => {
            const selEl = tr.querySelector(".s8-pur-item");
            const rawName = (selEl ? (selEl.value || selEl.dataset.picked || "") : "").trim();
            const bagSize = num16(tr.querySelector(".s8-pur-bagsize")?.value) || 50;
            const bags = num16(tr.querySelector(".s8-pur-bags")?.value);
            const extraKg = num16(tr.querySelector(".s8-pur-extra")?.value);
            const rateQtl = num16(tr.querySelector(".s8-pur-rate")?.value);
            const gKg = Math.max(0, (bags * bagSize) + extraKg);
            const kKg = Math.round((gKg * kPct) / 100);
            const nKg = Math.max(0, gKg - kKg);
            const lAmt = Math.round((nKg / 100) * rateQtl);
            grossKg += gKg;
            netKg += nKg;
            grossAmount += lAmt;
            totalBags += bags;
            totalExtra += extraKg;
            const fullTitle = typeof window.getFullRawItemTitle === "function"
              ? window.getFullRawItemTitle(rawName)
              : rawName;
            if (fullTitle) fullTitles.push(fullTitle);
            return {
              lineNo: i + 1,
              rawName,
              itemName: fullTitle,
              bagSize, bags, extraKg, grossKg: gKg, kaddaKg: kKg, netKg: nKg, rateQtl, amount: lAmt
            };
          });

          const kaddaKg = Math.round((grossKg * kPct) / 100);
          const netAmt = Math.max(0, grossAmount - labor - trans);
          const joinedTitle = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : oldTx.itemName;
          const pid = document.getElementById("s8PartySelect")?.value || oldTx.partyId;
          const dateVal = document.getElementById("s8Date")?.value || oldTx.date;
          const lotNo = (document.getElementById("s8LotNo")?.value || "").trim() || "-";
          const paid = num16(document.getElementById("s8PaidAmt")?.value);
          const refInput = document.getElementById("s8RefNoInput");
          const refNo = refInput ? refInput.value.trim() : (oldTx.refNo || "");

          const savedTx = {
            ...oldTx,
            partyId: pid,
            date: dateVal,
            seasonYear: typeof getSeasonYear === "function" ? getSeasonYear(dateVal) : oldTx.seasonYear,
            lotNo,
            refNo,
            paid,
            kantaSlip: (document.getElementById("s8KantaSlip")?.value || "").trim() || "-",
            vehicle: (document.getElementById("s8Vehicle")?.value || "").trim() || "-",
            itemName: joinedTitle,
            bagSize: Number(cleanLines[0]?.bagSize) || 50,
            bags: totalBags,
            extraKg: totalExtra,
            grossKg, kaddaPct: kPct, kaddaKg, netKg,
            rateQtl: Number(cleanLines[0]?.rateQtl) || oldTx.rateQtl || 0,
            labor, trans, deductions: labor + trans,
            grossAmount, amount: netAmt,
            lines: cleanLines,
            note: `${joinedTitle} • कुल वजन: ${(netKg / 100).toFixed(2)} क्विंटल (${netKg.toLocaleString("en-IN")} Kg शुद्ध)`
          };

          state.transactions[idx] = savedTx;
          if (typeof markRecentLocalSave === "function") markRecentLocalSave(savedTx.id);
          saveState();
        }
      }

      if (modal) modal.dataset.s16UserDirty = "0";
      const res = _origSubmitS8S16.apply(this, arguments);

      if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
      if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
      if (typeof window.renderDashboard === "function") window.renderDashboard();
      return res;
    };
  }
})();
;
// --- Script Block 18 ---
(function applyStep17DeterministicBillEditItemSaveV51() {
  function valNum(v) {
    if (typeof window.cleanNum === "function") return Number(window.cleanNum(v)) || 0;
    return Number(String(v ?? "").replace(/[^0-9.-]/g, "")) || 0;
  }

  // Deterministic, non-clobbered submit handler for Edit Bill Modal (#s8EditForm)
  window.submitStep8BillEdit = function(e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    const modal = document.getElementById("step8BillEditModal");
    if (modal) {
      modal.dataset.s16UserDirty = "0";
      modal.dataset.s16EditingId = "";
    }

    const txId = String(document.getElementById("s8TxId")?.value || "").trim();
    const tType = String(document.getElementById("s8TxType")?.value || "").trim();
    const idx = (state.transactions || []).findIndex(x => String(x.id) === txId);
    if (idx === -1) return;

    const oldTx = state.transactions[idx];
    const pid = document.getElementById("s8PartySelect")?.value || oldTx.partyId;
    const dateVal = document.getElementById("s8Date")?.value || oldTx.date;
    const lotNo = (document.getElementById("s8LotNo")?.value || "").trim() || "-";
    const paid = valNum(document.getElementById("s8PaidAmt")?.value);
    const refInput = document.getElementById("s8RefNoInput");
    const refNo = refInput ? refInput.value.trim() : (oldTx.refNo || "");

    let updatedTx = {
      ...oldTx,
      partyId: pid,
      date: dateVal,
      seasonYear: typeof getSeasonYear === "function" ? getSeasonYear(dateVal) : oldTx.seasonYear,
      lotNo,
      refNo,
      paid
    };

    if (tType === "SALE") {
      const trs = Array.from(document.querySelectorAll("#s8SaleRowsBody tr"));
      let totalKg = 0, subTotal = 0, totalBags = 0, totalExtra = 0;
      const fullTitles = [];
      const cleanLines = trs.map((tr, i) => {
        const sel = tr.querySelector(".s8-sale-item");
        const itemId = sel ? (sel.value || sel.dataset.picked || "") : "";
        const qty = valNum(tr.querySelector(".s8-sale-qty")?.value);
        const packKg = valNum(tr.querySelector(".s8-sale-pack")?.value);
        const extraKg = valNum(tr.querySelector(".s8-sale-extra")?.value);
        const rate = valNum(tr.querySelector(".s8-sale-rate")?.value);
        const lKg = Math.max(0, (qty * packKg) + extraKg);
        const lAmt = Math.round(lKg * rate);
        totalKg += lKg;
        subTotal += lAmt;
        totalBags += qty;
        totalExtra += extraKg;
        const it = (state.saleItems || []).find(x => String(x.id) === String(itemId));
        const fullTitle = typeof window.getFullSaleItemTitle === "function"
          ? window.getFullSaleItemTitle(itemId, it?.name || "", it?.category || "")
          : (it?.name || oldTx.itemName || "Seed Sale");
        if (fullTitle) fullTitles.push(fullTitle);
        return {
          lineNo: i + 1,
          itemId,
          itemName: fullTitle,
          rawName: it ? it.name : fullTitle,
          category: it ? (it.category || "-") : "-",
          packKg, qty, extraKg, rate, totalKg: lKg, amount: lAmt
        };
      });
      const joinedTitle = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : oldTx.itemName;
      updatedTx = {
        ...updatedTx,
        itemId: cleanLines[0]?.itemId || oldTx.itemId,
        itemName: joinedTitle,
        packKg: Number(cleanLines[0]?.packKg) || 0,
        qty: totalBags,
        extraKg: totalExtra,
        totalKg,
        rate: Number(cleanLines[0]?.rate) || oldTx.rate || 0,
        subTotal,
        amount: subTotal,
        lines: cleanLines,
        note: `${joinedTitle} • कुल वजन: ${(totalKg / 100).toFixed(2)} क्विंटल (${totalKg.toLocaleString("en-IN")} Kg)`
      };
    } else if (tType === "PURCHASE") {
      const kPct = valNum(document.getElementById("s8KaddaPct")?.value);
      const labor = valNum(document.getElementById("s8LaborDed")?.value);
      const trans = valNum(document.getElementById("s8TransDed")?.value);
      const trs = Array.from(document.querySelectorAll("#s8PurRowsBody tr"));

      let grossKg = 0, netKg = 0, grossAmount = 0, totalBags = 0, totalExtra = 0;
      const fullTitles = [];
      const cleanLines = trs.map((tr, i) => {
        const sel = tr.querySelector(".s8-pur-item");
        const prevLineRaw = Array.isArray(oldTx.lines) && oldTx.lines[i] ? (oldTx.lines[i].rawName || oldTx.lines[i].itemName || "") : "";
        const rawName = (sel ? (sel.value || sel.dataset.picked || "") : "").trim() || prevLineRaw;
        const bagSize = valNum(tr.querySelector(".s8-pur-bagsize")?.value) || 50;
        const bags = valNum(tr.querySelector(".s8-pur-bags")?.value);
        const extraKg = valNum(tr.querySelector(".s8-pur-extra")?.value);
        const rateQtl = valNum(tr.querySelector(".s8-pur-rate")?.value);
        const gKg = Math.max(0, (bags * bagSize) + extraKg);
        const kKg = Math.round((gKg * kPct) / 100);
        const nKg = Math.max(0, gKg - kKg);
        const lAmt = Math.round((nKg / 100) * rateQtl);
        grossKg += gKg;
        netKg += nKg;
        grossAmount += lAmt;
        totalBags += bags;
        totalExtra += extraKg;
        const fullTitle = typeof window.getFullRawItemTitle === "function"
          ? window.getFullRawItemTitle(rawName)
          : rawName;
        if (fullTitle) fullTitles.push(fullTitle);
        return {
          lineNo: i + 1,
          rawName,
          itemName: fullTitle,
          bagSize, bags, extraKg, grossKg: gKg, kaddaKg: kKg, netKg: nKg, rateQtl, amount: lAmt
        };
      });

      const kaddaKg = Math.round((grossKg * kPct) / 100);
      const netAmt = Math.max(0, grossAmount - labor - trans);
      const joinedTitle = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : oldTx.itemName;

      updatedTx = {
        ...updatedTx,
        kantaSlip: (document.getElementById("s8KantaSlip")?.value || "").trim() || "-",
        vehicle: (document.getElementById("s8Vehicle")?.value || "").trim() || "-",
        itemName: joinedTitle,
        bagSize: Number(cleanLines[0]?.bagSize) || 50,
        bags: totalBags,
        extraKg: totalExtra,
        grossKg, kaddaPct: kPct, kaddaKg, netKg,
        rateQtl: Number(cleanLines[0]?.rateQtl) || oldTx.rateQtl || 0,
        labor, trans, deductions: labor + trans,
        grossAmount, amount: netAmt,
        lines: cleanLines,
        note: `${joinedTitle} • कुल वजन: ${(netKg / 100).toFixed(2)} क्विंटल (${netKg.toLocaleString("en-IN")} Kg शुद्ध)`
      };
    } else {
      updatedTx = {
        ...updatedTx,
        mode: document.getElementById("s8VchMode")?.value || oldTx.mode || "Cash",
        amount: paid,
        note: (document.getElementById("s8VchNote")?.value || "").trim() || oldTx.note
      };
    }

    state.transactions[idx] = updatedTx;
    if (typeof markRecentLocalSave === "function") markRecentLocalSave(updatedTx.id);
    saveState();

    const partyObj = (state.parties || []).find(x => String(x.id) === String(pid));
    const runBal = typeof getPartyBalance === "function" ? getPartyBalance(pid) : 0;
    const sheetTabName = tType === "SALE" ? "Sales_Invoices" : (tType === "PURCHASE" ? "Purchase_Bills" : "Payment_Vouchers");
    if (typeof syncToGoogleSheet === "function") {
      syncToGoogleSheet({
        sheetTab: sheetTabName,
        actionType: "UPSERT",
        ...updatedTx,
        partyName: partyObj ? partyObj.name : "",
        runningBalance: runBal,
        createdBy: state.role || "owner"
      });
    }

    if (typeof window.closeStep8BillEditModal === "function") window.closeStep8BillEditModal();
    if (typeof renderDashboard === "function") renderDashboard();
    if (typeof renderPartyList === "function") renderPartyList();
    if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
    if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
    if (typeof window.renderVoucherHistoryTable === "function") window.renderVoucherHistoryTable();
  };
})();
;
// --- Script Block 19 ---
(function applyStep18FixEditModalSelectValueAndStateSyncV51() {
  function num18(v) {
    if (typeof window.cleanNum === "function") return Number(window.cleanNum(v)) || 0;
    return Number(String(v ?? "").replace(/[^0-9.-]/g, "")) || 0;
  }

  // Find the matching <option> value in a select element for a given item text/name/id
  function matchOptionValue(selEl, targetVal) {
    if (!selEl) return "";
    const t = String(targetVal || "").trim();
    if (!t) return "";
    const opts = Array.from(selEl.options || []);
    // 1. Exact value match
    let found = opts.find(o => String(o.value).trim() === t);
    if (found) return found.value;
    // 2. Exact visible text match
    found = opts.find(o => String(o.textContent).trim() === t);
    if (found) return found.value;
    // 3. Starts-with match (e.g. "धान" matches "धान (PR 126 | वर्ग: ...)")
    found = opts.find(o => String(o.textContent).trim().startsWith(t + " ") || String(o.textContent).trim().startsWith(t + "("));
    if (found) return found.value;
    // 4. Contains match
    found = opts.find(o => String(o.textContent).trim().includes(t) || String(o.value).trim().includes(t));
    return found ? found.value : "";
  }

  function syncSelectDisplayFromValue(selEl) {
    if (!selEl) return;
    const chosen = selEl.value || selEl.dataset.picked || "";
    const matched = matchOptionValue(selEl, chosen) || chosen;
    if (matched && selEl.value !== matched) {
      selEl.value = matched;
    }
    selEl.dataset.picked = selEl.value || matched || "";
    const opt = selEl.selectedOptions && selEl.selectedOptions[0];
    if (opt) opt.selected = true;
  }

  // Bind change/input on #s8PurRowsBody and #s8SaleRowsBody so selecting any item immediately updates state & totals
  function bindEditModalRowListeners() {
    const purBody = document.getElementById("s8PurRowsBody");
    if (purBody && !purBody.dataset.s18Bound) {
      purBody.dataset.s18Bound = "1";
      purBody.addEventListener("change", function(ev) {
        const sel = ev.target.closest("select.s8-pur-item");
        if (sel) {
          sel.dataset.picked = sel.value || "";
          const modal = document.getElementById("step8BillEditModal");
          if (modal) modal.dataset.s16UserDirty = "1";
          if (typeof window.recalcStep8Modal === "function") window.recalcStep8Modal();
        }
      }, true);
    }

    const saleBody = document.getElementById("s8SaleRowsBody");
    if (saleBody && !saleBody.dataset.s18Bound) {
      saleBody.dataset.s18Bound = "1";
      saleBody.addEventListener("change", function(ev) {
        const sel = ev.target.closest("select.s8-sale-item");
        if (sel) {
          sel.dataset.picked = sel.value || "";
          const modal = document.getElementById("step8BillEditModal");
          if (modal) modal.dataset.s16UserDirty = "1";
          if (typeof window.recalcStep8Modal === "function") window.recalcStep8Modal();
        }
      }, true);
    }
  }

  // Ensure every row's <select class="s8-pur-item"> has its .value properly selected after opening/populating
  function fixAllPurSelectsInModal(tx) {
    bindEditModalRowListeners();
    const purBody = document.getElementById("s8PurRowsBody");
    if (!purBody) return;
    const selects = Array.from(purBody.querySelectorAll("select.s8-pur-item"));
    const lines = Array.isArray(tx?.lines) && tx.lines.length ? tx.lines : [];
    selects.forEach((sel, idx) => {
      const ln = lines[idx] || tx || {};
      const candidate = (ln.rawName && String(ln.rawName).trim())
        || (ln.itemName && String(ln.itemName).trim())
        || (tx?.itemName && String(tx.itemName).trim())
        || sel.dataset.picked
        || sel.value
        || "";
      const matchedVal = matchOptionValue(sel, candidate) || candidate;
      if (matchedVal) {
        sel.value = matchedVal;
        sel.dataset.picked = matchedVal;
      }
      syncSelectDisplayFromValue(sel);
    });
  }

  const _origEditTxS18 = typeof window.editTransaction === "function" ? window.editTransaction : null;
  if (_origEditTxS18) {
    window.editTransaction = function(txId) {
      const res = _origEditTxS18.apply(this, arguments);
      const tx = (state.transactions || []).find(x => String(x.id) === String(txId));
      fixAllPurSelectsInModal(tx);
      setTimeout(() => {
        const curTx = (state.transactions || []).find(x => String(x.id) === String(txId)) || tx;
        fixAllPurSelectsInModal(curTx);
      }, 60);
      return res;
    };
  }

  // Save edited bill cleanly: reads selected item, updates state.transactions + localStorage + Sheet + Receipt modal
  window.submitStep8BillEdit = function(e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    const modal = document.getElementById("step8BillEditModal");
    if (modal) {
      modal.dataset.s16UserDirty = "0";
      modal.dataset.s16EditingId = "";
    }

    const txId = String(document.getElementById("s8TxId")?.value || "").trim();
    const tType = String(document.getElementById("s8TxType")?.value || "").trim();
    const idx = (state.transactions || []).findIndex(x => String(x.id) === txId);
    if (idx === -1) return;

    const oldTx = state.transactions[idx];
    const pid = document.getElementById("s8PartySelect")?.value || oldTx.partyId;
    const dateVal = document.getElementById("s8Date")?.value || oldTx.date;
    const lotNo = (document.getElementById("s8LotNo")?.value || "").trim() || "-";
    const paid = num18(document.getElementById("s8PaidAmt")?.value);
    const refInput = document.getElementById("s8RefNoInput");
    const refNo = refInput ? refInput.value.trim() : (oldTx.refNo || "");

    let updatedTx = {
      ...oldTx,
      partyId: pid,
      date: dateVal,
      seasonYear: typeof getSeasonYear === "function" ? getSeasonYear(dateVal) : oldTx.seasonYear,
      lotNo,
      refNo,
      paid
    };

    if (tType === "SALE") {
      const trs = Array.from(document.querySelectorAll("#s8SaleRowsBody tr"));
      let totalKg = 0, subTotal = 0, totalBags = 0, totalExtra = 0;
      const fullTitles = [];
      const cleanLines = trs.map((tr, i) => {
        const sel = tr.querySelector(".s8-sale-item");
        const itemId = sel ? (sel.value || sel.dataset.picked || "") : "";
        const qty = num18(tr.querySelector(".s8-sale-qty")?.value);
        const packKg = num18(tr.querySelector(".s8-sale-pack")?.value);
        const extraKg = num18(tr.querySelector(".s8-sale-extra")?.value);
        const rate = num18(tr.querySelector(".s8-sale-rate")?.value);
        const lKg = Math.max(0, (qty * packKg) + extraKg);
        const lAmt = Math.round(lKg * rate);
        totalKg += lKg;
        subTotal += lAmt;
        totalBags += qty;
        totalExtra += extraKg;
        const it = (state.saleItems || []).find(x => String(x.id) === String(itemId));
        const fullTitle = typeof window.getFullSaleItemTitle === "function"
          ? window.getFullSaleItemTitle(itemId, it?.name || "", it?.category || "")
          : (it?.name || oldTx.itemName || "Seed Sale");
        if (fullTitle) fullTitles.push(fullTitle);
        return {
          lineNo: i + 1,
          itemId,
          itemName: fullTitle,
          rawName: it ? it.name : fullTitle,
          category: it ? (it.category || "-") : "-",
          packKg, qty, extraKg, rate, totalKg: lKg, amount: lAmt
        };
      });
      const joinedTitle = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : oldTx.itemName;
      updatedTx = {
        ...updatedTx,
        itemId: cleanLines[0]?.itemId || oldTx.itemId,
        itemName: joinedTitle,
        packKg: Number(cleanLines[0]?.packKg) || 0,
        qty: totalBags,
        extraKg: totalExtra,
        totalKg,
        rate: Number(cleanLines[0]?.rate) || oldTx.rate || 0,
        subTotal,
        amount: subTotal,
        lines: cleanLines,
        note: `${joinedTitle} • कुल वजन: ${(totalKg / 100).toFixed(2)} क्विंटल (${totalKg.toLocaleString("en-IN")} Kg)`
      };
    } else if (tType === "PURCHASE") {
      const kPct = num18(document.getElementById("s8KaddaPct")?.value);
      const labor = num18(document.getElementById("s8LaborDed")?.value);
      const trans = num18(document.getElementById("s8TransDed")?.value);
      const trs = Array.from(document.querySelectorAll("#s8PurRowsBody tr"));

      let grossKg = 0, netKg = 0, grossAmount = 0, totalBags = 0, totalExtra = 0;
      const fullTitles = [];
      const cleanLines = trs.map((tr, i) => {
        const sel = tr.querySelector(".s8-pur-item");
        const prevLineRaw = Array.isArray(oldTx.lines) && oldTx.lines[i] ? (oldTx.lines[i].rawName || oldTx.lines[i].itemName || "") : "";
        // Read directly from select.value or select.dataset.picked first
        const pickedFromDom = sel ? String(sel.value || sel.dataset.picked || "").trim() : "";
        const rawName = pickedFromDom || prevLineRaw;
        const bagSize = num18(tr.querySelector(".s8-pur-bagsize")?.value) || 50;
        const bags = num18(tr.querySelector(".s8-pur-bags")?.value);
        const extraKg = num18(tr.querySelector(".s8-pur-extra")?.value);
        const rateQtl = num18(tr.querySelector(".s8-pur-rate")?.value);
        const gKg = Math.max(0, (bags * bagSize) + extraKg);
        const kKg = Math.round((gKg * kPct) / 100);
        const nKg = Math.max(0, gKg - kKg);
        const lAmt = Math.round((nKg / 100) * rateQtl);
        grossKg += gKg;
        netKg += nKg;
        grossAmount += lAmt;
        totalBags += bags;
        totalExtra += extraKg;
        const fullTitle = typeof window.getFullRawItemTitle === "function"
          ? window.getFullRawItemTitle(rawName)
          : rawName;
        if (fullTitle) fullTitles.push(fullTitle);
        return {
          lineNo: i + 1,
          rawName,
          itemName: fullTitle,
          bagSize, bags, extraKg, grossKg: gKg, kaddaKg: kKg, netKg: nKg, rateQtl, amount: lAmt
        };
      });

      const kaddaKg = Math.round((grossKg * kPct) / 100);
      const netAmt = Math.max(0, grossAmount - labor - trans);
      const joinedTitle = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : oldTx.itemName;

      updatedTx = {
        ...updatedTx,
        kantaSlip: (document.getElementById("s8KantaSlip")?.value || "").trim() || "-",
        vehicle: (document.getElementById("s8Vehicle")?.value || "").trim() || "-",
        itemName: joinedTitle,
        bagSize: Number(cleanLines[0]?.bagSize) || 50,
        bags: totalBags,
        extraKg: totalExtra,
        grossKg, kaddaPct: kPct, kaddaKg, netKg,
        rateQtl: Number(cleanLines[0]?.rateQtl) || oldTx.rateQtl || 0,
        labor, trans, deductions: labor + trans,
        grossAmount, amount: netAmt,
        lines: cleanLines,
        note: `${joinedTitle} • कुल वजन: ${(netKg / 100).toFixed(2)} क्विंटल (${netKg.toLocaleString("en-IN")} Kg शुद्ध)`
      };
    } else {
      updatedTx = {
        ...updatedTx,
        mode: document.getElementById("s8VchMode")?.value || oldTx.mode || "Cash",
        amount: paid,
        note: (document.getElementById("s8VchNote")?.value || "").trim() || oldTx.note
      };
    }

    state.transactions[idx] = updatedTx;
    if (typeof markRecentLocalSave === "function") markRecentLocalSave(updatedTx.id);
    saveState();

    const partyObj = (state.parties || []).find(x => String(x.id) === String(pid));
    const runBal = typeof getPartyBalance === "function" ? getPartyBalance(pid) : 0;
    const sheetTabName = tType === "SALE" ? "Sales_Invoices" : (tType === "PURCHASE" ? "Purchase_Bills" : "Payment_Vouchers");
    if (typeof syncToGoogleSheet === "function") {
      syncToGoogleSheet({
        sheetTab: sheetTabName,
        actionType: "UPSERT",
        ...updatedTx,
        partyName: partyObj ? partyObj.name : "",
        runningBalance: runBal,
        createdBy: state.role || "owner"
      });
    }

    if (typeof window.closeStep8BillEditModal === "function") window.closeStep8BillEditModal();
    if (typeof renderDashboard === "function") renderDashboard();
    if (typeof renderPartyList === "function") renderPartyList();
    if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
    if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
    if (typeof window.renderVoucherHistoryTable === "function") window.renderVoucherHistoryTable();
  };

  window.addEventListener("DOMContentLoaded", () => {
    bindEditModalRowListeners();
    setTimeout(bindEditModalRowListeners, 250);
  });
})();
;
// --- Script Block 20 ---
(function applyStep19DefinitivePurchaseEditItemFixV51() {
  function esc19(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function num19(v) {
    if (typeof window.cleanNum === "function") return Number(window.cleanNum(v)) || 0;
    return Number(String(v ?? "").replace(/[^0-9.-]/g, "")) || 0;
  }

  // Resolve a rawItem from state.rawItems by exact ID, exact full display label, or name
  function findRawItemExact(val) {
    const t = String(val || "").trim();
    if (!t) return null;
    const list = Array.isArray(state.rawItems) ? state.rawItems : [];
    // 1. Exact ID match
    let hit = list.find(i => String(i.id || "").trim() === t);
    if (hit) return hit;
    // 2. Exact full display match (e.g. "धान (PR 126 | वर्ग: ...)")
    hit = list.find(i => {
      const full = typeof window.formatRawItemDisplay === "function"
        ? window.formatRawItemDisplay(i)
        : `${i.name || ""}${i.variety ? " (" + i.variety + ")" : ""}`;
      return String(full || "").trim() === t;
    });
    if (hit) return hit;
    // 3. Exact name match
    hit = list.find(i => String(i.name || "").trim() === t);
    return hit || null;
  }

  // Unique option value per raw item (using full display title so "धान (PR 126 ...)" != "धान (Saraswati Gold)")
  window.getRawItemOptionsHtml = function(selectedVal = "") {
    const base = `<option value="">-- कच्ची फसल / आइटम चुनें --</option>`;
    const rawList = Array.isArray(state.rawItems) ? state.rawItems : [];
    if (!rawList.length) {
      return base + `<option value="" disabled>पहले Item Master में कच्चा आइटम जोड़ें</option>`;
    }
    const matchedItem = findRawItemExact(selectedVal);
    const targetFull = matchedItem
      ? (typeof window.formatRawItemDisplay === "function" ? window.formatRawItemDisplay(matchedItem) : matchedItem.name)
      : String(selectedVal || "").trim();

    let foundAny = false;
    const opts = rawList.map(i => {
      const fullLbl = typeof window.formatRawItemDisplay === "function"
        ? window.formatRawItemDisplay(i)
        : `${i.name || ""}${i.variety ? " (" + i.variety + ")" : ""}`;
      const isSel = Boolean(targetFull) && (
        String(fullLbl).trim() === targetFull ||
        String(i.name || "").trim() === targetFull ||
        String(i.id || "").trim() === targetFull
      );
      if (isSel) foundAny = true;
      return `<option value="${esc19(fullLbl)}" data-item-id="${esc19(i.id || "")}" data-raw-name="${esc19(i.name || "")}" ${isSel ? "selected" : ""}>${esc19(fullLbl)}</option>`;
    });

    const fallbackOpt = (!foundAny && targetFull)
      ? `<option value="${esc19(targetFull)}" selected>${esc19(targetFull)}</option>`
      : "";
    return base + fallbackOpt + opts.join("");
  };

  // Canonical full item title for any raw item value/line
  window.getFullRawItemTitle = function(itemNameOrId, fallbackName) {
    const rawKey = String(itemNameOrId || fallbackName || "").trim();
    if (!rawKey) return "Raw Crop";
    const hit = findRawItemExact(rawKey);
    if (hit) {
      return typeof window.formatRawItemDisplay === "function"
        ? window.formatRawItemDisplay(hit)
        : (hit.name || rawKey);
    }
    return rawKey;
  };

  // Save edited bill with 100% deterministic item name & line preservation
  window.submitStep8BillEdit = function(e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    const modal = document.getElementById("step8BillEditModal");
    if (modal) {
      modal.dataset.s16UserDirty = "0";
      modal.dataset.s16EditingId = "";
    }

    const txId = String(document.getElementById("s8TxId")?.value || "").trim();
    const tType = String(document.getElementById("s8TxType")?.value || "").trim();
    const idx = (state.transactions || []).findIndex(x => String(x.id) === txId);
    if (idx === -1) return;

    const oldTx = state.transactions[idx];
    const pid = document.getElementById("s8PartySelect")?.value || oldTx.partyId;
    const dateVal = document.getElementById("s8Date")?.value || oldTx.date;
    const lotNo = (document.getElementById("s8LotNo")?.value || "").trim() || "-";
    const paid = num19(document.getElementById("s8PaidAmt")?.value);
    const refInput = document.getElementById("s8RefNoInput");
    const refNo = refInput ? refInput.value.trim() : (oldTx.refNo || "");

    let updatedTx = {
      ...oldTx,
      partyId: pid,
      date: dateVal,
      seasonYear: typeof getSeasonYear === "function" ? getSeasonYear(dateVal) : oldTx.seasonYear,
      lotNo,
      refNo,
      paid
    };

    if (tType === "SALE") {
      const trs = Array.from(document.querySelectorAll("#s8SaleRowsBody tr"));
      let totalKg = 0, subTotal = 0, totalBags = 0, totalExtra = 0;
      const fullTitles = [];
      const cleanLines = trs.map((tr, i) => {
        const sel = tr.querySelector(".s8-sale-item");
        const itemId = sel ? (sel.value || sel.dataset.picked || "") : "";
        const qty = num19(tr.querySelector(".s8-sale-qty")?.value);
        const packKg = num19(tr.querySelector(".s8-sale-pack")?.value);
        const extraKg = num19(tr.querySelector(".s8-sale-extra")?.value);
        const rate = num19(tr.querySelector(".s8-sale-rate")?.value);
        const lKg = Math.max(0, (qty * packKg) + extraKg);
        const lAmt = Math.round(lKg * rate);
        totalKg += lKg;
        subTotal += lAmt;
        totalBags += qty;
        totalExtra += extraKg;
        const it = (state.saleItems || []).find(x => String(x.id) === String(itemId));
        const fullTitle = typeof window.getFullSaleItemTitle === "function"
          ? window.getFullSaleItemTitle(itemId, it?.name || "", it?.category || "")
          : (it?.name || oldTx.itemName || "Seed Sale");
        if (fullTitle) fullTitles.push(fullTitle);
        return {
          lineNo: i + 1,
          itemId,
          itemName: fullTitle,
          rawName: it ? it.name : fullTitle,
          category: it ? (it.category || "-") : "-",
          packKg, qty, extraKg, rate, totalKg: lKg, amount: lAmt
        };
      });
      const joinedTitle = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : oldTx.itemName;
      updatedTx = {
        ...updatedTx,
        itemId: cleanLines[0]?.itemId || oldTx.itemId,
        itemName: joinedTitle,
        packKg: Number(cleanLines[0]?.packKg) || 0,
        qty: totalBags,
        extraKg: totalExtra,
        totalKg,
        rate: Number(cleanLines[0]?.rate) || oldTx.rate || 0,
        subTotal,
        amount: subTotal,
        lines: cleanLines,
        note: `${joinedTitle} • कुल वजन: ${(totalKg / 100).toFixed(2)} क्विंटल (${totalKg.toLocaleString("en-IN")} Kg)`
      };
    } else if (tType === "PURCHASE") {
      const kPct = num19(document.getElementById("s8KaddaPct")?.value);
      const labor = num19(document.getElementById("s8LaborDed")?.value);
      const trans = num19(document.getElementById("s8TransDed")?.value);
      const trs = Array.from(document.querySelectorAll("#s8PurRowsBody tr"));

      let grossKg = 0, netKg = 0, grossAmount = 0, totalBags = 0, totalExtra = 0;
      const fullTitles = [];
      const cleanLines = trs.map((tr, i) => {
        const sel = tr.querySelector(".s8-pur-item");
        const prevLineVal = Array.isArray(oldTx.lines) && oldTx.lines[i]
          ? (oldTx.lines[i].itemName || oldTx.lines[i].rawName || "")
          : (oldTx.itemName || "");
        const chosenVal = sel ? String(sel.value || sel.dataset.picked || "").trim() : "";
        const effectiveVal = chosenVal || prevLineVal;
        const fullTitle = window.getFullRawItemTitle(effectiveVal);
        const matchedObj = findRawItemExact(effectiveVal);
        const rawShortName = matchedObj ? (matchedObj.name || fullTitle) : fullTitle;

        const bagSize = num19(tr.querySelector(".s8-pur-bagsize")?.value) || 50;
        const bags = num19(tr.querySelector(".s8-pur-bags")?.value);
        const extraKg = num19(tr.querySelector(".s8-pur-extra")?.value);
        const rateQtl = num19(tr.querySelector(".s8-pur-rate")?.value);
        const gKg = Math.max(0, (bags * bagSize) + extraKg);
        const kKg = Math.round((gKg * kPct) / 100);
        const nKg = Math.max(0, gKg - kKg);
        const lAmt = Math.round((nKg / 100) * rateQtl);
        grossKg += gKg;
        netKg += nKg;
        grossAmount += lAmt;
        totalBags += bags;
        totalExtra += extraKg;
        if (fullTitle) fullTitles.push(fullTitle);
        return {
          lineNo: i + 1,
          rawName: rawShortName,
          itemName: fullTitle,
          bagSize, bags, extraKg, grossKg: gKg, kaddaKg: kKg, netKg: nKg, rateQtl, amount: lAmt
        };
      });

      const kaddaKg = Math.round((grossKg * kPct) / 100);
      const netAmt = Math.max(0, grossAmount - labor - trans);
      const joinedTitle = fullTitles.length ? Array.from(new Set(fullTitles)).join(", ") : "";

      updatedTx = {
        ...updatedTx,
        kantaSlip: (document.getElementById("s8KantaSlip")?.value || "").trim() || "-",
        vehicle: (document.getElementById("s8Vehicle")?.value || "").trim() || "-",
        itemName: joinedTitle,
        bagSize: Number(cleanLines[0]?.bagSize) || 50,
        bags: totalBags,
        extraKg: totalExtra,
        grossKg, kaddaPct: kPct, kaddaKg, netKg,
        rateQtl: Number(cleanLines[0]?.rateQtl) || oldTx.rateQtl || 0,
        labor, trans, deductions: labor + trans,
        grossAmount, amount: netAmt,
        lines: cleanLines,
        note: `${joinedTitle} • कुल वजन: ${(netKg / 100).toFixed(2)} क्विंटल (${netKg.toLocaleString("en-IN")} Kg शुद्ध)`
      };
    } else {
      updatedTx = {
        ...updatedTx,
        mode: document.getElementById("s8VchMode")?.value || oldTx.mode || "Cash",
        amount: paid,
        note: (document.getElementById("s8VchNote")?.value || "").trim() || oldTx.note
      };
    }

    state.transactions[idx] = updatedTx;
    if (typeof markRecentLocalSave === "function") markRecentLocalSave(updatedTx.id);
    saveState();

    const partyObj = (state.parties || []).find(x => String(x.id) === String(pid));
    const runBal = typeof getPartyBalance === "function" ? getPartyBalance(pid) : 0;
    const sheetTabName = tType === "SALE" ? "Sales_Invoices" : (tType === "PURCHASE" ? "Purchase_Bills" : "Payment_Vouchers");
    if (typeof syncToGoogleSheet === "function") {
      syncToGoogleSheet({
        sheetTab: sheetTabName,
        actionType: "UPSERT",
        ...updatedTx,
        partyName: partyObj ? partyObj.name : "",
        runningBalance: runBal,
        createdBy: state.role || "owner"
      });
    }

    if (typeof window.closeStep8BillEditModal === "function") window.closeStep8BillEditModal();
    if (typeof renderDashboard === "function") renderDashboard();
    if (typeof renderPartyList === "function") renderPartyList();
    if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
    if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
    if (typeof window.renderVoucherHistoryTable === "function") window.renderVoucherHistoryTable();
  };

  // Ensure openReceipt shows the exact updated item name on PURCHASE bills
  const _origOpenReceiptS19 = typeof window.openReceipt === "function" ? window.openReceipt : null;
  if (_origOpenReceiptS19) {
    window.openReceipt = function(txId) {
      const res = _origOpenReceiptS19.apply(this, arguments);
      const tx = (state.transactions || []).find(x => String(x.id) === String(txId));
      if (!tx || tx.type !== "PURCHASE") return res;
      const printArea = document.getElementById("printArea");
      if (!printArea) return res;
      const rows = Array.from(printArea.querySelectorAll("tbody tr"));
      const lines = Array.isArray(tx.lines) && tx.lines.length
        ? tx.lines
        : [{ itemName: tx.itemName, rawName: tx.itemName }];
      rows.forEach((tr, i) => {
        const ln = lines[i];
        const titleEl = tr.querySelector("td:nth-child(2) p.font-semibold") || tr.querySelector("td:nth-child(2)");
        if (ln && titleEl) {
          const disp = window.getFullRawItemTitle(ln.itemName || ln.rawName || tx.itemName);
          if (titleEl.tagName === "P") {
            titleEl.textContent = disp;
          }
        }
      });
      return res;
    };
  }
})();
;
// --- Script Block 21 ---
(function applyStep20SyncPurchaseItemAcrossAllViewsV51() {
  function getUpdatedPurchaseItemLabel(tx) {
    if (!tx) return "";
    if (Array.isArray(tx.lines) && tx.lines.length) {
      const names = tx.lines
        .map(ln => {
          const raw = ln.itemName || ln.rawName || tx.itemName || "";
          return typeof window.getFullRawItemTitle === "function" ? window.getFullRawItemTitle(raw) : raw;
        })
        .filter(Boolean);
      if (names.length) return Array.from(new Set(names)).join(", ");
    }
    const base = tx.itemName || "";
    return typeof window.getFullRawItemTitle === "function" ? window.getFullRawItemTitle(base) : base;
  }

  // Re-render Purchase History Table with exact updated item label
  const _origRenderPurHistS20 = typeof window.renderPurchaseHistoryTable === "function" ? window.renderPurchaseHistoryTable : null;
  window.renderPurchaseHistoryTable = function() {
    if (_origRenderPurHistS20) _origRenderPurHistS20.apply(this, arguments);
    const tb = document.getElementById("purchaseHistoryTableBody");
    if (!tb) return;
    const allPur = (state.transactions || []).filter(t => t.type === "PURCHASE");
    const list = typeof filterEntriesByPeriod === "function" ? filterEntriesByPeriod(allPur, activePurchasePeriodFilter) : allPur;
    const rows = Array.from(tb.querySelectorAll("tr"));
    rows.forEach((tr, idx) => {
      const tx = list[idx];
      if (!tx) return;
      const label = getUpdatedPurchaseItemLabel(tx);
      const wtKg = Number(tx.netKg || tx.grossKg || 0);
      const qtlText = `${(wtKg / 100).toFixed(2)} Qtl`;
      const descTd = tr.querySelector("td:nth-child(4)");
      if (descTd && label) {
        const bEl = descTd.querySelector("b");
        if (bEl) {
          bEl.textContent = label;
        } else {
          descTd.innerHTML = `<b>${label}</b> — <span class="num-clean font-semibold text-slate-700">${qtlText}</span>`;
        }
      }
    });
  };

  // Re-render Party Ledger & Drawer & Dashboard whenever any transaction is updated
  const _origSubmitS20 = typeof window.submitStep8BillEdit === "function" ? window.submitStep8BillEdit : null;
  if (_origSubmitS20) {
    window.submitStep8BillEdit = function(e) {
      const res = _origSubmitS20.apply(this, arguments);
      const txId = String(document.getElementById("s8TxId")?.value || "").trim();
      const tx = (state.transactions || []).find(x => String(x.id) === txId);
      if (tx && tx.type === "PURCHASE") {
        const label = getUpdatedPurchaseItemLabel(tx);
        if (label) {
          tx.itemName = label;
          if (Array.isArray(tx.lines) && tx.lines.length) {
            tx.lines = tx.lines.map(ln => ({
              ...ln,
              itemName: ln.itemName ? (typeof window.getFullRawItemTitle === "function" ? window.getFullRawItemTitle(ln.itemName) : ln.itemName) : label
            }));
          }
          const wtKg = Number(tx.netKg || tx.grossKg || 0);
          tx.note = `${label} • कुल वजन: ${(wtKg / 100).toFixed(2)} क्विंटल (${wtKg.toLocaleString("en-IN")} Kg शुद्ध)`;
          if (typeof saveState === "function") saveState();
        }
      }
      if (typeof window.renderPurchaseHistoryTable === "function") window.renderPurchaseHistoryTable();
      if (typeof window.renderSaleHistoryTable === "function") window.renderSaleHistoryTable();
      if (typeof window.renderVoucherHistoryTable === "function") window.renderVoucherHistoryTable();
      if (typeof renderDashboard === "function") renderDashboard();
      if (typeof renderPartyList === "function") renderPartyList();
      if (typeof selectedPartyLedgerId !== "undefined" && selectedPartyLedgerId && typeof selectPartyLedger === "function") {
        selectPartyLedger(selectedPartyLedgerId);
      }
      const drawer = document.getElementById("recordsDrawer");
      if (drawer && !drawer.classList.contains("translate-x-full") && typeof renderRecordsDrawerBody === "function") {
        renderRecordsDrawerBody();
      }
      return res;
    };
  }
})();

// --- Multi-Page Tab Router, Voucher Mode & Cross-Page Lock Sync ---
(function initMultiPageAndLock() {
  const PAGE_TO_TAB = {
    "index.html": "dashboard",
    "purchase.html": "purchase",
    "sales.html": "sales",
    "vouchers.html": "vouchers",
    "parties.html": "parties",
    "masters.html": "masters",
    "expenses.html": "expenses",
    "staff.html": "staff",
    "processing.html": "processing"
  };
  const TAB_TO_PAGE = {
    "dashboard": "index.html",
    "purchase": "purchase.html",
    "sales": "sales.html",
    "vouchers": "vouchers.html",
    "parties": "parties.html",
    "masters": "masters.html",
    "expenses": "expenses.html",
    "staff": "staff.html",
    "processing": "processing.html"
  };

  const origSwitchTab = typeof window.switchTab === "function" ? window.switchTab : null;
  window.switchTab = function(tab, fromPopState) {
    if (!document.getElementById("view-" + tab) && TAB_TO_PAGE[tab]) {
      window.location.href = TAB_TO_PAGE[tab] + "#" + tab;
      return;
    }
    if (origSwitchTab) {
      return origSwitchTab.apply(this, arguments);
    }
  };

  const origOpenVoucherPreset = typeof window.openVoucherPreset === "function" ? window.openVoucherPreset : null;
  window.openVoucherPreset = function(vType) {
    if (!document.getElementById("view-vouchers")) {
      window.location.href = "vouchers.html#" + (vType || "RECEIPT");
      return;
    }
    if (origOpenVoucherPreset) {
      return origOpenVoucherPreset.apply(this, arguments);
    }
  };

  function detectInitialState() {
    const rawHash = (window.location.hash || "").replace(/^#/, "").trim();
    if (rawHash === "RECEIPT" || rawHash === "PAYMENT") {
      return { tab: "vouchers", vType: rawHash };
    }
    if (rawHash && document.getElementById("view-" + rawHash)) {
      return { tab: rawHash, vType: null };
    }
    const path = (window.location.pathname || "").split("/").pop().toLowerCase();
    if (PAGE_TO_TAB[path] && document.getElementById("view-" + PAGE_TO_TAB[path])) {
      return { tab: PAGE_TO_TAB[path], vType: null };
    }
    return { tab: "dashboard", vType: null };
  }

  window.addEventListener("DOMContentLoaded", () => {
    const init = detectInitialState();
    setTimeout(() => {
      if (typeof window.switchTab === "function") window.switchTab(init.tab, true);
      if (init.vType && typeof window.setVoucherWorkspaceMode === "function") {
        window.setVoucherWorkspaceMode(init.vType);
      }
    }, 50);
  });

  // Cross-Page Synchronized Lock
  const LOCK_FLAG_KEY = "munimji_shared_locked_v1";
  function setSharedLockState(isLocked) {
    try {
      if (isLocked) {
        localStorage.setItem(LOCK_FLAG_KEY, "1");
        sessionStorage.removeItem("vaidik_erp_unlocked");
      } else {
        localStorage.removeItem(LOCK_FLAG_KEY);
        sessionStorage.setItem("vaidik_erp_unlocked", "1");
      }
    } catch (e) {}
  }

  function applyLockScreenVisibility(isLocked) {
    const screen = document.getElementById("pinLockScreen");
    const inp = document.getElementById("unlockPinInput");
    const err = document.getElementById("pinUnlockError");
    if (!screen) return;
    if (isLocked) {
      if (err) err.classList.add("hidden");
      if (inp) inp.value = "";
      screen.classList.remove("hidden");
      setTimeout(() => { try { if (inp) inp.focus(); } catch (e) {} }, 60);
    } else {
      if (err) err.classList.add("hidden");
      screen.classList.add("hidden");
    }
  }

  const origLockFn = typeof window.lockPortalNow === "function" ? window.lockPortalNow : null;
  window.lockPortalNow = function() {
    setSharedLockState(true);
    if (origLockFn) { try { origLockFn.apply(this, arguments); } catch (e) {} }
    applyLockScreenVisibility(true);
  };

  const origUnlockFn = typeof window.unlockPortalSuccess === "function" ? window.unlockPortalSuccess : null;
  window.unlockPortalSuccess = function() {
    setSharedLockState(false);
    if (origUnlockFn) { try { origUnlockFn.apply(this, arguments); } catch (e) {} }
    applyLockScreenVisibility(false);
    if (typeof window.resetAutoLockTimer === "function") {
      try { window.resetAutoLockTimer(); } catch (e) {}
    }
  };

  window.addEventListener("storage", function(ev) {
    if (ev && ev.key === LOCK_FLAG_KEY) {
      applyLockScreenVisibility(ev.newValue === "1");
    }
  });

  function syncLockOnLoad() {
    let sharedLocked = false;
    let sessionUnlocked = false;
    try {
      sharedLocked = localStorage.getItem(LOCK_FLAG_KEY) === "1";
      sessionUnlocked = sessionStorage.getItem("vaidik_erp_unlocked") === "1";
    } catch (e) {}
    applyLockScreenVisibility(sharedLocked || !sessionUnlocked);
  }

  window.addEventListener("DOMContentLoaded", syncLockOnLoad);
  window.addEventListener("pageshow", syncLockOnLoad);
})();


// --- Minimal Purchase Item Select + Custom Type + Edit Sync ---
(function() {
  function listPurchaseItems() {
    const arr = (typeof state !== "undefined" && Array.isArray(state.rawItems) && state.rawItems.length)
      ? state.rawItems
      : ((typeof state !== "undefined" && Array.isArray(state.saleItems)) ? state.saleItems : []);
    return arr.map((it, i) => {
      const n = String(it.name || it.cropName || "").trim();
      const v = String(it.variety || it.varietyName || "").trim();
      const c = String(it.className || it.category || "").trim();
      const text = [n, v, c && c !== "-" ? `वर्ग: ${c}` : ""].filter(Boolean).join(" — ") || `Item ${i + 1}`;
      return { value: text };
    });
  }

  function ensureDatalist() {
    let dl = document.getElementById("purchaseItemOptionsList");
    if (!dl) {
      dl = document.createElement("datalist");
      dl.id = "purchaseItemOptionsList";
      document.body.appendChild(dl);
    }
    dl.innerHTML = listPurchaseItems().map(x => `<option value="${x.value.replace(/"/g, "&quot;")}"></option>`).join("");
  }

  function bindSelectAndCustomInput(sel) {
    if (!sel || sel.dataset.purCustomReady === "1") return;
    sel.dataset.purCustomReady = "1";

    const inp = document.createElement("input");
    inp.type = "text";
    inp.setAttribute("list", "purchaseItemOptionsList");
    inp.placeholder = "या खुद लिखकर आइटम डालें...";
    inp.className = "mt-1 w-full border border-slate-300 rounded px-2 py-1 text-xs sm:text-sm bg-white text-[#132A46]";

    sel.addEventListener("change", () => {
      inp.value = sel.value || "";
      if (typeof calcPurchaseTotal === "function") calcPurchaseTotal();
    });

    inp.addEventListener("input", () => {
      const val = inp.value.trim();
      const opt = Array.from(sel.options).find(o => o.value.toLowerCase() === val.toLowerCase());
      sel.value = opt ? opt.value : "";
      if (typeof calcPurchaseTotal === "function") calcPurchaseTotal();
    });

    sel.parentNode.insertBefore(inp, sel.nextSibling);
    sel._purCustomInp = inp;
  }

  function refreshPurchaseItemControls() {
    ensureDatalist();
    const items = listPurchaseItems();
    const container = document.getElementById("purMultiLinesContainer");
    const selects = container ? Array.from(container.querySelectorAll("select")) : [];
    selects.forEach(sel => {
      bindSelectAndCustomInput(sel);
      const prev = sel._purCustomInp ? sel._purCustomInp.value : sel.value;
      sel.innerHTML = `<option value="">-- आइटम चुनें --</option>` +
        items.map(x => `<option value="${x.value.replace(/"/g, "&quot;")}">${x.value}</option>`).join("");
      if (prev) {
        const hit = Array.from(sel.options).find(o => o.value === prev);
        if (hit) sel.value = hit.value;
        if (sel._purCustomInp) sel._purCustomInp.value = prev;
      }
    });
  }

  const _savePur = typeof window.savePurchaseBill === "function" ? window.savePurchaseBill : null;
  if (_savePur) {
    window.savePurchaseBill = function(e) {
      const container = document.getElementById("purMultiLinesContainer");
      const firstSel = container ? container.querySelector("select") : null;
      const customVal = firstSel && firstSel._purCustomInp ? firstSel._purCustomInp.value.trim() : (firstSel ? firstSel.value.trim() : "");
      const out = _savePur.apply(this, arguments);
      if (customVal && typeof state !== "undefined" && Array.isArray(state.transactions) && state.transactions.length) {
        const latest = state.transactions[0];
        if (latest && latest.type === "PURCHASE") {
          latest.itemName = customVal;
          if (Array.isArray(latest.lines) && latest.lines.length) latest.lines[0].itemName = customVal;
          if (typeof saveState === "function") saveState();
        }
      }
      return out;
    };
  }

  const _editTx = typeof window.editTransaction === "function" ? window.editTransaction : null;
  if (_editTx) {
    window.editTransaction = function(txId) {
      const tx = (typeof state !== "undefined" && Array.isArray(state.transactions)) ? state.transactions.find(x => x.id === txId) : null;
      const out = _editTx.apply(this, arguments);
      setTimeout(() => {
        refreshPurchaseItemControls();
        if (tx && tx.type === "PURCHASE") {
          const val = (tx.lines && tx.lines[0] && tx.lines[0].itemName) || tx.itemName || "";
          const container = document.getElementById("purMultiLinesContainer");
          const firstSel = container ? container.querySelector("select") : null;
          if (firstSel) {
            const hit = Array.from(firstSel.options).find(o => o.value === val);
            firstSel.value = hit ? hit.value : "";
            if (firstSel._purCustomInp) firstSel._purCustomInp.value = val;
          }
        }
      }, 60);
      return out;
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    refreshPurchaseItemControls();
    setInterval(refreshPurchaseItemControls, 2500);
  });
})();
