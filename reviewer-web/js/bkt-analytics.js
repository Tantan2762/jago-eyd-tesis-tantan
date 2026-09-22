const currentUser = requireAuth();
if (currentUser) {
  const welcomeEl = document.getElementById('welcomeText');
  if (welcomeEl) welcomeEl.textContent = `👋 ${currentUser.name}`;

  document.addEventListener('DOMContentLoaded', () => {
    loadGlobalBKT();
  });
}

let globalChartInstance = null;
let individualChartInstance = null;

// Mengelompokkan ID submodul dengan nama yang mudah dibaca (Sesuai Edunex Activity ID)
const SUBMODULE_NAMES = {
  '74130': '1.1 Pemakaian Huruf (Kapital & Miring)',
  '74131': '1.2 Penulisan Kata',
  '74132': '1.3 Unsur Serapan',
  '74133': '1.4 Tanda Baca',
  '74134': '2.1 Pembentukan Kata',
  '74135': '2.2 Pemakaian Kata dalam Kalimat'
};

async function loadGlobalBKT() {
  const loadingOverlay = document.getElementById('loadingOverlay');
  loadingOverlay.style.display = 'flex';

  const CACHE_KEY = 'bkt_history_cache_v2';
  const CACHE_TIME_KEY = 'bkt_history_time_v2';
  const CACHE_DURATION = 12 * 60 * 60 * 1000; // 12 jam
  const now = Date.now();
  const cachedTime = localStorage.getItem(CACHE_TIME_KEY);

  let rawLogs = [];

  const TEST_EMAILS = [
    'jagoeydtesting@gmail.com',
    'eydeydeyd@gmail.com',
    'putri.atina@gmail.com',
    '33222314@std.stei.itb.ac.id',
    'moreatina23@gmail.com'
  ];

  try {
    let excludedUids = [];
    try {
      const snap = await db.collection('user').where('email', 'in', TEST_EMAILS).get();
      snap.forEach(doc => excludedUids.push(doc.id));
      console.log("[BKT] Excluded UIDs:", excludedUids);
    } catch (e) {
      console.warn("Gagal fetch excluded UIDs:", e);
    }

    if (cachedTime && (now - parseInt(cachedTime)) < CACHE_DURATION) {
      const allCached = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
      rawLogs = allCached.filter(log => !excludedUids.includes(log.user_id));
    } else {
      // Ambil data BKT History (limit 5000 untuk mencegah query terlalu berat)
      const snapshot = await db.collection('bkt_history')
        .orderBy('timestamp', 'asc')
        .limit(5000)
        .get();

      const allLogsToCache = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        if (d.bkt && d.bkt.PL !== undefined) {
          allLogsToCache.push({
            user_id: d.user_id,
            submodule_id: d.submodule_id,
            timestamp_ms: d.timestamp_unix || (d.timestamp && d.timestamp.toMillis ? d.timestamp.toMillis() : 0),
            PL: parseFloat(d.bkt.PL)
          });
        }
      });

      rawLogs = allLogsToCache.filter(log => !excludedUids.includes(log.user_id));
      localStorage.setItem(CACHE_KEY, JSON.stringify(rawLogs));
      localStorage.setItem(CACHE_TIME_KEY, now.toString());
    }

    processGlobalData(rawLogs);

  } catch (err) {
    console.error("Gagal memuat BKT history:", err);
  } finally {
    loadingOverlay.style.display = 'none';
  }
}

function processGlobalData(rawLogs) {
  // 1. Kelompokkan berdasarkan submodule -> user_id -> array of PL (sudah urut waktu karena query asc)
  const grouped = {};
  
  rawLogs.forEach(log => {
    const sub = String(log.submodule_id || 'unknown');
    const uid = String(log.user_id || 'unknown');
    
    if (!grouped[sub]) grouped[sub] = {};
    if (!grouped[sub][uid]) grouped[sub][uid] = [];
    
    grouped[sub][uid].push(log.PL);
  });

  // 2. Hitung rata-rata PL pada percobaan ke-N untuk setiap submodule
  const datasets = [];
  const colors = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0', '#F44336'];
  let colorIdx = 0;
  
  let maxAttemptsAcrossAll = 0;

  for (const sub of Object.keys(grouped)) {
    if (sub === 'unknown' || !SUBMODULE_NAMES[sub]) continue;

    const users = grouped[sub];
    const attemptSums = []; // attemptSums[0] = { sum: 0, count: 0 }
    
    for (const uid of Object.keys(users)) {
      const userAttempts = users[uid];
      userAttempts.forEach((pl, idx) => {
        if (!attemptSums[idx]) attemptSums[idx] = { sum: 0, count: 0 };
        attemptSums[idx].sum += pl;
        attemptSums[idx].count += 1;
      });
    }

    const averages = attemptSums.map(a => a.sum / a.count);
    if (averages.length > maxAttemptsAcrossAll) maxAttemptsAcrossAll = averages.length;

    // Hanya render jika ada cukup data
    if (averages.length > 0) {
      datasets.push({
        label: SUBMODULE_NAMES[sub] || sub,
        data: averages,
        borderColor: colors[colorIdx % colors.length],
        backgroundColor: colors[colorIdx % colors.length] + '33', // transparan
        borderWidth: 2,
        tension: 0.3,
        fill: false
      });
      colorIdx++;
    }
  }

  // Generate label X-axis (Percobaan 1, 2, 3...)
  const labels = Array.from({ length: maxAttemptsAcrossAll }, (_, i) => `Percobaan ${i + 1}`);

  document.getElementById('globalStats').textContent = `${rawLogs.length} data diproses`;

  // Render chart
  const ctx = document.getElementById('globalBKTChart').getContext('2d');
  if (globalChartInstance) globalChartInstance.destroy();

  globalChartInstance = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { 
          min: 0, max: 1, 
          title: { display: true, text: 'Rata-rata P(L)' }
        },
        x: { 
          title: { display: true, text: 'Jumlah Percobaan Soal (N-th Attempt)' }
        }
      },
      plugins: {
        legend: { position: 'top' },
        tooltip: {
          callbacks: {
            label: (context) => `${context.dataset.label}: ${context.raw.toFixed(3)}`
          }
        }
      }
    }
  });
}

async function searchIndividualBKT() {
  const subId = document.getElementById('submoduleSelect').value;
  const CACHE_KEY = 'bkt_history_cache_v2';
  
  const loadingOverlay = document.getElementById('loadingOverlay');
  loadingOverlay.style.display = 'flex';

  setTimeout(() => {
    try {
      const rawLogs = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
      
      if (rawLogs.length === 0) {
        alert("Data BKT kosong. Coba muat ulang halaman.");
        loadingOverlay.style.display = 'none';
        return;
      }

      // Kelompokkan log berdasarkan user_id hanya untuk submodul yang dipilih
      const userLogs = {};
      rawLogs.forEach(log => {
        if (String(log.submodule_id) === String(subId)) {
          const uid = String(log.user_id || 'unknown');
          if (!userLogs[uid]) userLogs[uid] = [];
          userLogs[uid].push(log.PL);
        }
      });

      loadingOverlay.style.display = 'none';

      if (Object.keys(userLogs).length === 0) {
        document.getElementById('individualChartContainer').style.display = 'none';
        document.getElementById('individualEmptyState').style.display = 'block';
        document.getElementById('individualEmptyState').textContent = `Tidak ada data siswa sama sekali untuk modul ${SUBMODULE_NAMES[subId] || subId}.`;
        return;
      }

      renderIndividualChartAll(userLogs, SUBMODULE_NAMES[subId] || subId);

    } catch (err) {
      console.error("Gagal memuat BKT Individual:", err);
      loadingOverlay.style.display = 'none';
      alert("Gagal memuat data. Periksa konsol.");
    }
  }, 100);
}

function getRandomColor(index) {
  const colors = [
    '#E91E63', '#9C27B0', '#673AB7', '#3F51B5', '#2196F3', 
    '#03A9F4', '#00BCD4', '#009688', '#4CAF50', '#8BC34A', 
    '#CDDC39', '#FFEB3B', '#FFC107', '#FF9800', '#FF5722'
  ];
  return colors[index % colors.length];
}

function renderIndividualChartAll(userLogs, subName) {
  document.getElementById('individualEmptyState').style.display = 'none';
  document.getElementById('individualChartContainer').style.display = 'block';
  document.getElementById('individualChartTitle').textContent = `Kurva Belajar BKT: Seluruh Siswa (${subName})`;

  // Cari panjang attempt maksimum dari seluruh user agar x-axis merata
  let maxLen = 0;
  const datasets = [];
  
  let colorIdx = 0;
  for (const [uid, pls] of Object.entries(userLogs)) {
    if (pls.length > maxLen) maxLen = pls.length;
    
    datasets.push({
      label: `Siswa: ${uid.substring(0,6)}`,
      data: pls,
      borderColor: getRandomColor(colorIdx),
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      tension: 0.2,
      fill: false,
      pointRadius: 2
    });
    colorIdx++;
  }

  const labels = Array.from({ length: maxLen }, (_, i) => `Soal ${i + 1}`);

  const ctx = document.getElementById('individualBKTChart').getContext('2d');
  if (individualChartInstance) individualChartInstance.destroy();

  individualChartInstance = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { 
          min: 0, max: 1, 
          title: { display: true, text: 'Nilai P(L)' }
        },
        x: { 
          title: { display: true, text: 'Urutan Pengerjaan Soal (Semakin ke kanan, semakin banyak soal dikerjakan)' }
        }
      },
      plugins: {
        legend: { 
          position: 'right',
          labels: { boxWidth: 12, font: { size: 10 } }
        }
      }
    }
  });
}
