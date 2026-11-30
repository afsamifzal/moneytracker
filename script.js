// ==========================================
// 1. KONFIGURASI SUPABASE & KEAMANAN PIN
// ==========================================
const SUPABASE_URL = 'https://qfskyzccthayeijwgpwy.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ZZKinN9nq-Z_c7DXCylmAg_gX1SNJ8A';
const OWNER_EMAIL = 'afzaonline@gmail.com';
const IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 menit tanpa aktivitas

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// ==========================================
// 2. REFERENSI ELEMEN DOM
// ==========================================
const totalBalanceEl = document.getElementById('total-balance');
const bcaBalanceEl = document.getElementById('bca-balance');
const jagoBalanceEl = document.getElementById('jago-balance');
const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');
const initialBalanceDisplayEl = document.getElementById('initial-balance-display');
const badgeBalanceEl = document.getElementById('badge-balance');
const badgeExpenseEl = document.getElementById('badge-expense');
const badgeIncomeEl = document.getElementById('badge-income');

const btnThemeToggle = document.getElementById('btn-theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const btnLockNow = document.getElementById('btn-lock-now');
const btnSetSaldo = document.getElementById('btn-set-saldo');

const transactionForm = document.getElementById('transaction-form');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description');
const dateInput = document.getElementById('date');
const inputDateTrigger = document.getElementById('input-date-trigger');
const inputDateLabel = document.getElementById('input-date-label');
const btnSubmit = document.getElementById('btn-submit');
const accountSelectorGroup = document.getElementById('account-selector-group');
const transferDirectionGroup = document.getElementById('transfer-direction-group');

const transactionList = document.getElementById('transaction-list');
const dateStrip = document.getElementById('date-strip');
const historyMonthLabel = document.getElementById('history-month-label');
const historyPrevMonthBtn = document.getElementById('history-prev-month');
const historyNextMonthBtn = document.getElementById('history-next-month');
const historyMonthBtn = document.getElementById('history-month-btn');
const searchInput = document.getElementById('search-input');
const btnShowAll = document.getElementById('btn-show-all');
const btnReset = document.getElementById('btn-reset');
const btnExportExcel = document.getElementById('btn-export-excel');
const btnExportExcelSide = document.getElementById('btn-export-excel-side');

// PIN Lock Screen
const pinOverlay = document.getElementById('pin-lock-screen');
const pinDots = document.querySelectorAll('#pin-dots span');
const pinDotsContainer = document.getElementById('pin-dots');
const pinErrorMsg = document.getElementById('pin-error-msg');
const pinSubtitle = document.getElementById('pin-subtitle');

// Bottom Sheet Calendar
const calendarModal = document.getElementById('calendar-modal');
const calMonthYear = document.getElementById('cal-month-year');
const calendarGrid = document.getElementById('calendar-grid');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');
const closeCalendarBtn = document.getElementById('close-calendar');

// Bottom Sheet Set Saldo Awal (BCA & Jago)
const saldoModal = document.getElementById('saldo-modal');
const saldoForm = document.getElementById('saldo-form');
const saldoBcaInput = document.getElementById('saldo-bca-input');
const saldoJagoInput = document.getElementById('saldo-jago-input');
const closeSaldoModalBtn = document.getElementById('close-saldo-modal');
const btnSaveSaldo = document.getElementById('btn-save-saldo');

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// ==========================================
// 3. HELPER TANGGAL & FORMAT ANGKA
// ==========================================
function toDateString(dateObj) {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseDateString(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatTanggalIndo(str) {
  const d = parseDateString(str);
  return `${NAMA_HARI[d.getDay()]}, ${d.getDate()} ${NAMA_BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

function formatTanggalSingkat(str) {
  const d = parseDateString(str);
  return `${d.getDate()} ${NAMA_BULAN[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

function generateUniqueId() {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

function formatRibuan(angka) {
  return angka.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatRupiah(angka) {
  const isNegative = angka < 0;
  const formatted = formatRibuan(Math.abs(angka));
  return isNegative ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

function parseRupiahToNumber(str) {
  const cleanNumber = String(str).replace(/[^0-9]/g, '');
  return Number(cleanNumber) || 0;
}

// ==========================================
// 4. STATE APLIKASI
// ==========================================
const todayStr = toDateString(new Date());
let selectedInputDate = todayStr;
let selectedFilterDate = todayStr;
let selectedBankFilter = 'ALL'; // 'ALL' | 'BCA' | 'Jago'
let isShowAll = false;
let searchQuery = '';
let calendarViewDate = new Date();
let calendarMode = 'input';

let initialBalanceBCA = 0;
let initialBalanceJago = 0;
let transactions = [];
let realtimeChannel = null;

// ==========================================
// 5. LIGHT / DARK MODE THEME
// ==========================================
function initTheme() {
  const savedTheme = localStorage.getItem('uhbishin_theme') || 'dark';
  if (savedTheme === 'light') {
    document.body.classList.add('light-mode');
    if (themeIcon) themeIcon.textContent = '🌙';
  } else {
    document.body.classList.remove('light-mode');
    if (themeIcon) themeIcon.textContent = '☀️';
  }
}

if (btnThemeToggle) {
  btnThemeToggle.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light-mode');
    localStorage.setItem('uhbishin_theme', isLight ? 'light' : 'dark');
    if (themeIcon) themeIcon.textContent = isLight ? '🌙' : '☀️';
  });
}

// ==========================================
// 6. SISTEM PIN 6 DIGIT & AUTO-LOCK 5 MENIT
// ==========================================
let currentPin = '';
let isCheckingPin = false;
let idleTimer = null;
let lastActiveTime = Date.now();

function updatePinDots() {
  pinDots.forEach((dot, idx) => {
    dot.classList.toggle('filled', idx < currentPin.length);
  });
}

async function lockApp(reason = 'Masukkan 6 digit PIN untuk membuka akses') {
  clearTimeout(idleTimer);
  currentPin = '';
  updatePinDots();
  if (pinDotsContainer) pinDotsContainer.classList.remove('error');
  if (pinErrorMsg) pinErrorMsg.textContent = '';
  if (pinSubtitle) pinSubtitle.textContent = reason;
  if (pinOverlay) pinOverlay.classList.remove('unlocked');

  initialBalanceBCA = 0;
  initialBalanceJago = 0;
  transactions = [];
  if (realtimeChannel) {
    db.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }

  await db.auth.signOut();
}

function resetIdleTimer() {
  if (!pinOverlay || !pinOverlay.classList.contains('unlocked')) return;
  lastActiveTime = Date.now();
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    lockApp('Sesi berakhir (5 menit tanpa aktivitas). Masukkan PIN:');
  }, IDLE_TIMEOUT_MS);
}

async function verifyPinWithSupabase(pin) {
  if (isCheckingPin) return;
  isCheckingPin = true;
  if (pinSubtitle) pinSubtitle.textContent = 'Memverifikasi PIN...';

  const { data, error } = await db.auth.signInWithPassword({
    email: OWNER_EMAIL,
    password: pin
  });

  isCheckingPin = false;

  if (error || !data.session) {
    if (pinDotsContainer) pinDotsContainer.classList.add('error');
    if (pinErrorMsg) pinErrorMsg.textContent = 'PIN salah! Coba lagi.';
    if (pinSubtitle) pinSubtitle.textContent = 'Masukkan 6 digit PIN untuk membuka akses';
    setTimeout(() => {
      currentPin = '';
      updatePinDots();
      if (pinDotsContainer) pinDotsContainer.classList.remove('error');
    }, 500);
    return;
  }

  if (pinErrorMsg) pinErrorMsg.textContent = '';
  if (pinOverlay) pinOverlay.classList.add('unlocked');
  currentPin = '';
  updatePinDots();
  resetIdleTimer();

  await loadCloudData();
  startRealtimeSync();
}

function handlePinInput(digit) {
  if (isCheckingPin || currentPin.length >= 6) return;
  if (pinErrorMsg) pinErrorMsg.textContent = '';
  currentPin += digit;
  updatePinDots();

  if (currentPin.length === 6) {
    verifyPinWithSupabase(currentPin);
  }
}

document.querySelectorAll('.pin-key[data-num]').forEach((btn) => {
  btn.addEventListener('click', () => handlePinInput(btn.dataset.num));
});

const pinClearBtn = document.getElementById('pin-clear');
if (pinClearBtn) {
  pinClearBtn.addEventListener('click', () => {
    if (isCheckingPin) return;
    currentPin = '';
    updatePinDots();
    if (pinErrorMsg) pinErrorMsg.textContent = '';
  });
}

const pinBackspaceBtn = document.getElementById('pin-backspace');
if (pinBackspaceBtn) {
  pinBackspaceBtn.addEventListener('click', () => {
    if (isCheckingPin) return;
    currentPin = currentPin.slice(0, -1);
    updatePinDots();
  });
}

document.addEventListener('keydown', (e) => {
  if (pinOverlay && !pinOverlay.classList.contains('unlocked')) {
    if (/^[0-9]$/.test(e.key)) {
      handlePinInput(e.key);
    } else if (e.key === 'Backspace') {
      currentPin = currentPin.slice(0, -1);
      updatePinDots();
    } else if (e.key === 'Escape') {
      currentPin = '';
      updatePinDots();
    }
  }
});

['click', 'touchstart', 'keydown', 'scroll'].forEach((evt) => {
  document.addEventListener(evt, resetIdleTimer, { passive: true });
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && pinOverlay && pinOverlay.classList.contains('unlocked')) {
    if (Date.now() - lastActiveTime >= IDLE_TIMEOUT_MS) {
      lockApp('Sesi berakhir setelah layar terkunci > 5 menit.');
    } else {
      resetIdleTimer();
    }
  }
});

if (btnLockNow) {
  btnLockNow.addEventListener('click', () => {
    lockApp('Aplikasi dikunci manual. Masukkan PIN:');
  });
}

// ==========================================
// 7. SUPABASE CLOUD SYNC
// ==========================================
async function loadCloudData() {
  try {
    const { data: settingData, error: settingErr } = await db
      .from('settings')
      .select('initial_balance, initial_balance_jago')
      .eq('id', 1)
      .single();

    if (!settingErr && settingData) {
      initialBalanceBCA = Number(settingData.initial_balance) || 0;
      initialBalanceJago = Number(settingData.initial_balance_jago) || 0;
    }

    const { data: trxData, error: trxErr } = await db
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: true });

    if (!trxErr && trxData) {
      transactions = trxData.map((item) => ({
        id: item.id,
        type: item.type,
        account: item.account || 'BCA',
        amount: Number(item.amount),
        description: item.description,
        date: item.date
      }));
    }

    updateUI();
  } catch (err) {
    console.error('Gagal load data Supabase:', err);
    if (totalBalanceEl) totalBalanceEl.textContent = 'Error Koneksi';
  }
}

function startRealtimeSync() {
  if (realtimeChannel) return;
  realtimeChannel = db.channel('public-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
      loadCloudData();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => {
      loadCloudData();
    })
    .subscribe();
}

// ==========================================
// 8. FORM INPUT & SWITCH TIPE / TRANSFER
// ==========================================
document.querySelectorAll('input[name="type"]').forEach((radio) => {
  radio.addEventListener('change', (e) => {
    const isTransfer = e.target.value === 'transfer';
    accountSelectorGroup.style.display = isTransfer ? 'none' : 'block';
    transferDirectionGroup.style.display = isTransfer ? 'block' : 'none';
    descriptionInput.placeholder = isTransfer
      ? 'Contoh: Pindah dana jajan, Topup Jago...'
      : 'Contoh: Kopi Kenangan, Gaji, Bensin...';
  });
});

amountInput.addEventListener('input', (e) => {
  const rawValue = e.target.value.replace(/[^0-9]/g, '');
  e.target.value = rawValue === '' ? '' : formatRibuan(Number(rawValue));
});

function updateInputDateDisplay() {
  dateInput.value = selectedInputDate;
  inputDateLabel.textContent = selectedInputDate === todayStr
    ? `Hari ini (${formatTanggalSingkat(selectedInputDate)})`
    : formatTanggalIndo(selectedInputDate);
}

transactionForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const type = document.querySelector('input[name="type"]:checked').value;
  const amount = parseRupiahToNumber(amountInput.value);
  const description = descriptionInput.value.trim();
  const date = selectedInputDate;

  const account = type === 'transfer'
    ? document.querySelector('input[name="transfer_dir"]:checked').value
    : document.querySelector('input[name="account"]:checked').value;

  if (amount <= 0 || !description || !date) return;

  const newTransaction = {
    id: generateUniqueId(),
    type,
    account,
    amount,
    description,
    date
  };

  btnSubmit.disabled = true;
  btnSubmit.textContent = 'Menyimpan...';

  const { error } = await db.from('transactions').insert([newTransaction]);

  btnSubmit.disabled = false;
  btnSubmit.textContent = 'Simpan Transaksi';

  if (error) {
    alert('Gagal menyimpan transaksi: ' + error.message);
    return;
  }

  transactions.push(newTransaction);
  if (!isShowAll) {
    selectedFilterDate = date;
  }

  updateUI();
  amountInput.value = '';
  descriptionInput.value = '';
});

// ==========================================
// 9. MODAL SET SALDO AWAL (BCA & JAGO)
// ==========================================
if (btnSetSaldo && saldoModal) {
  btnSetSaldo.addEventListener('click', () => {
    saldoBcaInput.value = initialBalanceBCA > 0 ? formatRibuan(initialBalanceBCA) : '';
    saldoJagoInput.value = initialBalanceJago > 0 ? formatRibuan(initialBalanceJago) : '';
    saldoModal.classList.add('open');
    setTimeout(() => saldoBcaInput.focus(), 100);
  });
}

if (closeSaldoModalBtn && saldoModal) {
  closeSaldoModalBtn.addEventListener('click', () => {
    saldoModal.classList.remove('open');
  });
}

if (saldoModal) {
  saldoModal.addEventListener('click', (e) => {
    if (e.target === saldoModal) saldoModal.classList.remove('open');
  });
}

[saldoBcaInput, saldoJagoInput].forEach((inp) => {
  if (!inp) return;
  inp.addEventListener('input', (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    e.target.value = raw === '' ? '' : formatRibuan(Number(raw));
  });
});

if (saldoForm) {
  saldoForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newBca = parseRupiahToNumber(saldoBcaInput.value);
    const newJago = parseRupiahToNumber(saldoJagoInput.value);

    btnSaveSaldo.disabled = true;
    btnSaveSaldo.textContent = 'Menyimpan...';

    const { error } = await db
      .from('settings')
      .upsert({
        id: 1,
        initial_balance: newBca,
        initial_balance_jago: newJago
      });

    btnSaveSaldo.disabled = false;
    btnSaveSaldo.textContent = 'Simpan Saldo';

    if (error) {
      alert('Gagal menyimpan saldo: ' + error.message);
      return;
    }

    initialBalanceBCA = newBca;
    initialBalanceJago = newJago;
    saldoModal.classList.remove('open');
    updateUI();
  });
}

// ==========================================
// 10. DATE STRIP, KALENDER & NAVIGASI BULAN
// ==========================================
function shiftFilterMonth(offset) {
  const current = parseDateString(selectedFilterDate);
  const targetYear = current.getFullYear();
  const targetMonth = current.getMonth() + offset;
  const maxDaysInTarget = new Date(targetYear, targetMonth + 1, 0).getDate();
  const safeDay = Math.min(current.getDate(), maxDaysInTarget);

  selectedFilterDate = toDateString(new Date(targetYear, targetMonth, safeDay));
  isShowAll = false;
  btnShowAll.classList.remove('active');
  updateUI(offset > 0 ? 'next' : 'prev');
}

historyPrevMonthBtn.addEventListener('click', () => shiftFilterMonth(-1));
historyNextMonthBtn.addEventListener('click', () => shiftFilterMonth(1));

historyMonthBtn.addEventListener('click', () => {
  calendarMode = 'filter';
  calendarViewDate = parseDateString(selectedFilterDate);
  renderCalendarModal();
  calendarModal.classList.add('open');
});

function renderDateStrip() {
  const refDate = parseDateString(selectedFilterDate);
  const year = refDate.getFullYear();
  const month = refDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  historyMonthLabel.textContent = `${NAMA_BULAN[month]} ${year}`;
  dateStrip.innerHTML = '';

  const datesWithTrx = new Set(transactions.map((t) => t.date));

  for (let day = 1; day <= daysInMonth; day++) {
    const dObj = new Date(year, month, day);
    const dStr = toDateString(dObj);

    const pill = document.createElement('div');
    pill.className = 'date-pill';
    if (!isShowAll && dStr === selectedFilterDate) pill.classList.add('active');
    if (datesWithTrx.has(dStr)) pill.classList.add('has-trx');

    pill.innerHTML = `
      <span class="day-name">${NAMA_HARI[dObj.getDay()]}</span>
      <span class="day-num">${day}</span>
      <span class="dot-indicator"></span>
    `;

    pill.addEventListener('click', () => {
      const direction = dStr > selectedFilterDate ? 'next' : 'prev';
      isShowAll = false;
      btnShowAll.classList.remove('active');
      selectedFilterDate = dStr;
      updateUI(direction);
    });

    dateStrip.appendChild(pill);
  }

  setTimeout(() => {
    const activePill = dateStrip.querySelector('.date-pill.active');
    if (activePill) {
      activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, 50);
}

function renderCalendarModal() {
  const year = calendarViewDate.getFullYear();
  const month = calendarViewDate.getMonth();
  calMonthYear.textContent = `${NAMA_BULAN[month]} ${year}`;

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const activeTargetDate = calendarMode === 'input' ? selectedInputDate : selectedFilterDate;
  const datesWithTrx = new Set(transactions.map((t) => t.date));

  calendarGrid.innerHTML = '';

  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'cal-day empty';
    calendarGrid.appendChild(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = toDateString(new Date(year, month, day));
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    cell.textContent = day;

    if (dStr === todayStr) cell.classList.add('today');
    if (dStr === activeTargetDate) cell.classList.add('selected');
    if (datesWithTrx.has(dStr)) cell.classList.add('has-trx');

    cell.addEventListener('click', () => {
      if (calendarMode === 'input') {
        selectedInputDate = dStr;
        updateInputDateDisplay();
      } else {
        selectedFilterDate = dStr;
        isShowAll = false;
        btnShowAll.classList.remove('active');
        updateUI();
      }
      renderCalendarModal();
    });

    calendarGrid.appendChild(cell);
  }
}

inputDateTrigger.addEventListener('click', () => {
  calendarMode = 'input';
  calendarViewDate = parseDateString(selectedInputDate);
  renderCalendarModal();
  calendarModal.classList.add('open');
});

closeCalendarBtn.addEventListener('click', () => {
  calendarModal.classList.remove('open');
});

calendarModal.addEventListener('click', (e) => {
  if (e.target === calendarModal) calendarModal.classList.remove('open');
});

prevMonthBtn.addEventListener('click', () => {
  calendarViewDate.setMonth(calendarViewDate.getMonth() - 1);
  renderCalendarModal();
});

nextMonthBtn.addEventListener('click', () => {
  calendarViewDate.setMonth(calendarViewDate.getMonth() + 1);
  renderCalendarModal();
});

// ==========================================
// 11. SEARCH, FILTER BANK & RENDER TABEL
// ==========================================
document.querySelectorAll('.bank-filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.bank-filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedBankFilter = btn.dataset.bank;
    updateUI();
  });
});

if (searchInput) {
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    updateUI();
  });
}

btnShowAll.addEventListener('click', () => {
  isShowAll = !isShowAll;
  btnShowAll.classList.toggle('active', isShowAll);
  updateUI();
});

function getDisplayedTransactions() {
  const indexedTransactions = transactions.map((trx, idx) => ({ ...trx, _order: idx }));
  const sortedTransactions = indexedTransactions.sort((a, b) => {
    const dateDiff = parseDateString(a.date) - parseDateString(b.date);
    if (dateDiff !== 0) return dateDiff;
    return a._order - b._order;
  });

  let filtered = isShowAll || searchQuery !== ''
    ? sortedTransactions
    : sortedTransactions.filter((trx) => trx.date === selectedFilterDate);

  if (selectedBankFilter !== 'ALL') {
    filtered = filtered.filter((trx) => trx.account.includes(selectedBankFilter));
  }

  if (searchQuery !== '') {
    filtered = filtered.filter((trx) =>
      trx.description.toLowerCase().includes(searchQuery) ||
      trx.account.toLowerCase().includes(searchQuery) ||
      formatTanggalIndo(trx.date).toLowerCase().includes(searchQuery)
    );
  }

  return filtered;
}

function updateUI(slideDirection = '') {
  let totalIncome = 0;
  let totalExpense = 0;
  let bcaBalance = initialBalanceBCA;
  let jagoBalance = initialBalanceJago;

  transactions.forEach((trx) => {
    if (trx.type === 'income') {
      totalIncome += trx.amount;
      if (trx.account === 'Jago') jagoBalance += trx.amount;
      else bcaBalance += trx.amount;
    } else if (trx.type === 'expense') {
      totalExpense += trx.amount;
      if (trx.account === 'Jago') jagoBalance -= trx.amount;
      else bcaBalance -= trx.amount;
    } else if (trx.type === 'transfer') {
      if (trx.account === 'BCA->Jago') {
        bcaBalance -= trx.amount;
        jagoBalance += trx.amount;
      } else if (trx.account === 'Jago->BCA') {
        jagoBalance -= trx.amount;
        bcaBalance += trx.amount;
      }
    }
  });

  const totalInitial = initialBalanceBCA + initialBalanceJago;
  const currentBalance = bcaBalance + jagoBalance;
  const baseTotal = totalInitial + totalIncome;

  totalBalanceEl.textContent = formatRupiah(currentBalance);
  if (bcaBalanceEl) bcaBalanceEl.textContent = formatRupiah(bcaBalance);
  if (jagoBalanceEl) jagoBalanceEl.textContent = formatRupiah(jagoBalance);
  totalIncomeEl.textContent = formatRupiah(totalIncome);
  totalExpenseEl.textContent = formatRupiah(totalExpense);
  if (initialBalanceDisplayEl) {
    initialBalanceDisplayEl.textContent = formatRupiah(totalInitial);
  }

  if (badgeBalanceEl) {
    const remainPct = baseTotal > 0 ? Math.round((currentBalance / baseTotal) * 100) : 100;
    badgeBalanceEl.textContent = `${remainPct}%`;
    badgeBalanceEl.className = `trend-badge ${currentBalance >= 0 ? 'positive' : 'negative'}`;
  }

  if (badgeExpenseEl) {
    const expPct = baseTotal > 0 ? Math.round((totalExpense / baseTotal) * 100) : 0;
    badgeExpenseEl.textContent = `-${expPct}%`;
  }

  if (badgeIncomeEl) {
    const incPct = totalInitial > 0 ? Math.round((totalIncome / totalInitial) * 100) : (totalIncome > 0 ? 100 : 0);
    badgeIncomeEl.textContent = `+${incPct}%`;
  }

  renderDateStrip();

  const visibleTransactions = getDisplayedTransactions();
  transactionList.classList.remove('slide-next', 'slide-prev');
  if (slideDirection === 'next') {
    void transactionList.offsetWidth;
    transactionList.classList.add('slide-next');
  } else if (slideDirection === 'prev') {
    void transactionList.offsetWidth;
    transactionList.classList.add('slide-prev');
  }

  transactionList.innerHTML = '';

  if (visibleTransactions.length === 0) {
    const emptyMsg = document.createElement('li');
    emptyMsg.className = 'empty-state';
    if (searchQuery !== '') {
      emptyMsg.textContent = `Tidak ditemukan transaksi dengan kata kunci "${searchQuery}".`;
    } else if (isShowAll) {
      emptyMsg.textContent = 'Belum ada catatan transaksi sama sekali.';
    } else {
      emptyMsg.textContent = `Tidak ada transaksi pada ${formatTanggalIndo(selectedFilterDate)}.`;
    }
    transactionList.appendChild(emptyMsg);
    return;
  }

  visibleTransactions.forEach((trx) => {
    const li = document.createElement('li');
    li.className = 'transaction-item';

    const isIncome = trx.type === 'income';
    const isTransfer = trx.type === 'transfer';

    const sign = isTransfer ? '↔' : (isIncome ? '+' : '-');
    const amountClass = isTransfer ? 'amount-transfer' : (isIncome ? 'amount-plus' : 'amount-minus');
    const pillClass = isTransfer ? 'transfer' : (isIncome ? 'credit' : 'debit');
    const pillText = isTransfer ? 'Transfer' : (isIncome ? 'Income' : 'Expense');

    const bankBadgeClass = isTransfer ? 'transfer' : (trx.account === 'Jago' ? 'jago' : 'bca');
    const bankLabel = trx.account.replace('->', ' → ');

    li.innerHTML = `
      <span class="col-date">${formatTanggalSingkat(trx.date)}</span>
      <span class="col-desc">${trx.description}</span>
      <span class="col-type">
        <span class="bank-badge ${bankBadgeClass}">${bankLabel}</span>
        <span class="type-pill ${pillClass}">${pillText}</span>
      </span>
      <span class="col-amount ${amountClass}">${sign} ${formatRupiah(trx.amount)}</span>
      <span class="col-action">
        <button type="button" class="delete-btn" onclick="deleteTransaction('${trx.id}')" title="Hapus">✕</button>
      </span>
    `;

    transactionList.appendChild(li);
  });
}

// ==========================================
// 12. HAPUS, RESET & EXPORT EXCEL
// ==========================================
async function deleteTransaction(id) {
  const { error } = await db.from('transactions').delete().eq('id', String(id));
  if (error) {
    alert('Gagal menghapus: ' + error.message);
    return;
  }
  transactions = transactions.filter((trx) => String(trx.id) !== String(id));
  updateUI();
}

btnReset.addEventListener('click', async () => {
  if (confirm('Yakin mau hapus semua saldo BCA & Jago beserta riwayat transaksi di semua perangkat?')) {
    await db.from('transactions').delete().neq('id', '0');
    await db.from('settings').upsert({ id: 1, initial_balance: 0, initial_balance_jago: 0 });
    initialBalanceBCA = 0;
    initialBalanceJago = 0;
    transactions = [];
    updateUI();
  }
});

function exportToExcel() {
  const dataToExport = getDisplayedTransactions();

  if (dataToExport.length === 0) {
    alert('Belum ada data transaksi untuk di-export ke Excel!');
    return;
  }

  let tableRows = '';
  dataToExport.forEach((trx) => {
    const isIncome = trx.type === 'income';
    const isTransfer = trx.type === 'transfer';
    const sign = isTransfer ? '↔' : (isIncome ? '+' : '-');
    const nominalText = `${sign} ${formatRupiah(trx.amount)}`;
    const textColor = isTransfer ? '#7c3aed' : (isIncome ? '#16a34a' : '#dc2626');
    const tipeLabel = isTransfer ? 'Transfer' : (isIncome ? 'Income' : 'Expense');

    tableRows += `
      <tr>
        <td style="border: 1px solid #000000; padding: 6px 10px;">${formatTanggalIndo(trx.date)}</td>
        <td style="border: 1px solid #000000; padding: 6px 10px;">${trx.account.replace('->', ' -> ')}</td>
        <td style="border: 1px solid #000000; padding: 6px 10px;">${trx.description}</td>
        <td style="border: 1px solid #000000; padding: 6px 10px;">${tipeLabel}</td>
        <td style="border: 1px solid #000000; padding: 6px 10px; color: ${textColor}; font-weight: bold;">${nominalText}</td>
      </tr>
    `;
  });

  const excelTemplate = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="UTF-8"></head>
    <body>
      <table style="border-collapse: collapse; font-family: Arial, sans-serif; font-size: 12pt;">
        <thead>
          <tr>
            <th style="border: 1px solid #000000; background-color: #16161b; color: #ffffff; padding: 8px 12px;">Tanggal</th>
            <th style="border: 1px solid #000000; background-color: #16161b; color: #ffffff; padding: 8px 12px;">Rekening</th>
            <th style="border: 1px solid #000000; background-color: #16161b; color: #ffffff; padding: 8px 12px;">Keterangan</th>
            <th style="border: 1px solid #000000; background-color: #16161b; color: #ffffff; padding: 8px 12px;">Tipe</th>
            <th style="border: 1px solid #000000; background-color: #16161b; color: #ffffff; padding: 8px 12px;">Nominal</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob([excelTemplate], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = isShowAll
    ? `UhBishin_Semua_Transaksi_${todayStr}.xls`
    : `UhBishin_Transaksi_${selectedFilterDate}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

if (btnExportExcel) btnExportExcel.addEventListener('click', exportToExcel);
if (btnExportExcelSide) btnExportExcelSide.addEventListener('click', exportToExcel);

// ==========================================
// 13. INISIALISASI AWAL
// ==========================================
initTheme();
updateInputDateDisplay();
lockApp();
