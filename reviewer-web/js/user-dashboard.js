const currentUser = requireAuth();
if (currentUser) {
  const welcomeEl = document.getElementById('welcomeText');
  if (welcomeEl) welcomeEl.textContent = `👋 ${currentUser.name}`;

  document.addEventListener('DOMContentLoaded', () => {
    fetchAllUsers();
  });
}

// Global scope user data
let allUsersMap = {};

async function fetchAllUsers() {
  try {
    const snap = await db.collection('user').get();
    const datalist = document.getElementById('userDatalist');
    
    snap.forEach(doc => {
      const d = doc.data();
      const email = d.email || 'Tanpa Email';
      
      const name = d.name || d.username || 'Anonim';
      const val = `${name} (${email})`;
      
      const option = document.createElement('option');
      option.value = val;
      option.setAttribute('data-id', doc.id);
      datalist.appendChild(option);
      
      allUsersMap[doc.id] = d; // Simpan cache data user
    });
    
    const searchInput = document.getElementById('userSearchInput');
    searchInput.placeholder = "Ketik nama atau email siswa...";
    searchInput.disabled = false;
  } catch (err) {
    console.error("Gagal load users", err);
    const searchInput = document.getElementById('userSearchInput');
    searchInput.placeholder = "Gagal memuat daftar siswa.";
  }
}

function handleUserSelection() {
  const val = document.getElementById('userSearchInput').value;
  const options = document.querySelectorAll('#userDatalist option');
  let foundId = '';
  
  for (let opt of options) {
    if (opt.value === val) {
      foundId = opt.getAttribute('data-id');
      break;
    }
  }
  
  document.getElementById('userIdInput').value = foundId;
}

let radarInstance = null;
let pieInstance = null;

const SUBMODUL_LIST = {
  '74130': '1.1 Huruf',
  '74131': '1.2 Kata',
  '74132': '1.3 Serapan',
  '74133': '1.4 Tanda Baca',
  '74134': '2.1 Btk Kata',
  '74135': '2.2 Pmk Kata'
};

const formatWaktu = (totalSeconds) => {
  if (!totalSeconds || totalSeconds <= 0) return "0 Menit";
  const jam = Math.floor(totalSeconds / 3600);
  const sisa = totalSeconds % 3600;
  const menit = Math.floor(sisa / 60);
  
  let str = [];
  if (jam > 0) str.push(`${jam} Jam`);
  if (menit > 0) str.push(`${menit} Menit`);
  if (str.length === 0) return "< 1 Menit";
  return str.join(" ");
};

function hitungNGain(pre, post) {
  if (pre === undefined || post === undefined) return { skor: '-', kategori: '-' };
  if (pre === 100 && post === 100) return { skor: '1.00', kategori: 'Tinggi', class: 'ngain-tinggi' };
  
  const g = (post - pre) / (100 - pre);
  
  let kat = 'Rendah';
  let cls = 'ngain-rendah';
  if (g >= 0.7) { kat = 'Tinggi'; cls = 'ngain-tinggi'; }
  else if (g >= 0.3) { kat = 'Sedang'; cls = 'ngain-sedang'; }

  return { skor: g.toFixed(2), kategori: kat, class: cls };
}

async function loadUserProfile() {
  let uid = document.getElementById('userIdInput').value.trim();
  const searchVal = document.getElementById('userSearchInput').value.trim().toLowerCase();

  // Fallback: Jika user mengetik manual dan tidak memilih dari dropdown
  if (!uid && searchVal) {
    for (const [id, user] of Object.entries(allUsersMap)) {
      const email = (user.email || '').toLowerCase();
      const name = (user.name || user.username || '').toLowerCase();
      const optionValue = `${name} (${email})`;
      
      if (optionValue.includes(searchVal) || email === searchVal) {
        uid = id;
        document.getElementById('userSearchInput').value = optionValue; // auto-complete visualnya
        break;
      }
    }
  }

  if (!uid) {
    alert("Siswa tidak ditemukan. Pastikan Anda memilih dari daftar atau mengetik email dengan benar.");
    return;
  }

  const loading = document.getElementById('loadingOverlay');
  loading.style.display = 'flex';

  try {
    // 1. Fetch user data
    const userDoc = await db.collection('user').doc(uid).get();
    if (!userDoc.exists) {
      alert("User ID tidak ditemukan di database.");
      loading.style.display = 'none';
      return;
    }
    const userData = userDoc.data();

    // Fill Header
    document.getElementById('emptyState').style.display = 'none';
    document.getElementById('profileContent').style.display = 'block';
    
    document.getElementById('profName').textContent = userData.name || userData.username || 'Anonim';
    document.getElementById('profEmail').textContent = userData.email || '-';
    document.getElementById('profId').textContent = uid;
    document.getElementById('profTime').textContent = formatWaktu(userData.total_waktu_bermain);
    
    const avatarChar = (userData.name || userData.username || 'U').charAt(0).toUpperCase();
    document.getElementById('profAvatar').textContent = avatarChar;

    // 2. Fetch Latest BKT (Radar Chart)
    const latestPL = {
      '74130': 0, '74131': 0, '74132': 0, '74133': 0, '74134': 0, '74135': 0
    };
    
    const bktSnap = await db.collection('bkt_history').where('user_id', '==', uid).get();
    
    // Kelompokkan bkt_history berdasarkan submodul dan ambil yang timestamp-nya paling besar (terakhir)
    const bktMap = {};
    bktSnap.forEach(doc => {
      const d = doc.data();
      const subId = d.submodule_id;
      if (SUBMODUL_LIST[subId]) {
        const time = d.timestamp_unix || 0;
        if (!bktMap[subId] || bktMap[subId].time < time) {
          bktMap[subId] = { time, pl: parseFloat(d.bkt?.PL || 0) };
        }
      }
    });

    for (const [sId, sName] of Object.entries(SUBMODUL_LIST)) {
      if (bktMap[sId]) latestPL[sId] = bktMap[sId].pl;
    }

    renderRadarChart(latestPL);

    // 3. Menghitung Flow Zone (dari bkt_history sebagai sumber kebenaran)
    const bktHistorySnap = await db.collection('bkt_history').where('user_id', '==', uid).get();
    let zones = { In_Flow_Zone: 0, Bored_Zone: 0, Anxiety_Zone: 0 };
    
    bktHistorySnap.forEach(doc => {
      const data = doc.data();
      if (!data.bkt || typeof data.bkt.PL === 'undefined') return;
      
      const pl = parseFloat(data.bkt.PL);
      let masteryLevel = 'High_M';
      if (pl < 0.4) masteryLevel = 'Low_M';
      else if (pl < 0.7) masteryLevel = 'Medium_M';
      
      const diffRaw = data.difficulty || 'sedang';
      const diffMap = { mudah: 'Easy_D', sedang: 'Normal_D', sukar: 'Hard_D' };
      const diffLevel = diffMap[diffRaw.toLowerCase()] || 'Normal_D';
      
      const mLevels = ['Low_M', 'Medium_M', 'High_M'];
      const dLevels = ['Easy_D', 'Normal_D', 'Hard_D'];
      const mIdx = mLevels.indexOf(masteryLevel);
      const dIdx = dLevels.indexOf(diffLevel);
      const gap = dIdx - mIdx;
      
      let fz = 'In_Flow_Zone';
      if (gap >= 1) fz = 'Anxiety_Zone';
      if (gap <= -1) fz = 'Bored_Zone';
      
      zones[fz]++;
    });
    renderDDAPieChart(zones);

    // 4. Fill N-Gain Table
    const tbody = document.getElementById('ngainTableBody');
    tbody.innerHTML = '';

    const pre_overall = userData.pretest_overall?.skor;
    const post_overall = userData.posttest_overall?.skor;
    const pre_bagian = userData.pretest_bagian || {};
    const post_bagian = userData.posttest_bagian || {};

    const evaluatedRows = [];
    
    // Overall
    evaluatedRows.push({
      label: 'Evaluasi Keseluruhan (Keseluruhan Modul)',
      pre: pre_overall,
      post: post_overall
    });

    // Mapping ID soal dari Edunex ke label agar rapi
    const BAGIAN_LABELS = {
      '166624': 'Bagian 1: Ejaan', // ID Pretest
      '166625': 'Bagian 1: Ejaan', // ID Posttest (Contoh)
      '166628': 'Bagian 2: Tata Kata',
      '166629': 'Bagian 3: Tata Kalimat',
      '74552': 'Bagian 1: Ejaan',
      '74553': 'Bagian 1: Ejaan',
      '166630': 'Bagian 2: Tata Kata',
      '166631': 'Bagian 2: Tata Kata'
    };

    // Cari semua kunci unik dari pretest dan posttest bagian
    const allBagianKeys = new Set([...Object.keys(pre_bagian), ...Object.keys(post_bagian)]);
    
    // Kelompokkan pre/post berdasarkan Bagian-nya (karena pre/post punya ID soal beda tapi label sama)
    const groupedBagian = {};

    allBagianKeys.forEach(key => {
      const label = BAGIAN_LABELS[key] || `Modul Bagian (${key})`;
      if (!groupedBagian[label]) groupedBagian[label] = { pre: undefined, post: undefined };
      
      if (pre_bagian[key]) groupedBagian[label].pre = pre_bagian[key].skor;
      if (post_bagian[key]) groupedBagian[label].post = post_bagian[key].skor;
    });

    for (const [label, scores] of Object.entries(groupedBagian)) {
      evaluatedRows.push({
        label: label,
        pre: scores.pre,
        post: scores.post
      });
    }

    let html = '';
    for (const row of evaluatedRows) {
      const preText = row.pre !== undefined ? row.pre : '-';
      const postText = row.post !== undefined ? row.post : '-';
      let ngain = { skor: '-', kategori: '-', class: '' };
      
      if (row.pre !== undefined && row.post !== undefined) {
        ngain = hitungNGain(row.pre, row.post);
      }

      html += `
        <tr>
          <td style="font-weight:600;">${row.label}</td>
          <td>${preText}</td>
          <td>${postText}</td>
          <td style="font-weight:bold;">${ngain.skor}</td>
          <td>
            ${ngain.kategori !== '-' ? `<span class="ngain-badge ${ngain.class}">${ngain.kategori}</span>` : '-'}
          </td>
        </tr>
      `;
    }
    
    // Jika masih kosong sama sekali (tidak ada row), berikan pesan
    if (html === '') {
      html = `<tr><td colspan="5" style="text-align:center; padding: 20px;">Siswa ini belum pernah mengerjakan Tes Awal maupun Tes Akhir.</td></tr>`;
    }
    
    tbody.innerHTML = html;

  } catch (err) {
    console.error(err);
    alert("Terjadi kesalahan saat memuat data.");
  } finally {
    loading.style.display = 'none';
  }
}

function renderRadarChart(latestPL) {
  const ctx = document.getElementById('radarChart').getContext('2d');
  if (radarInstance) radarInstance.destroy();

  const labels = Object.values(SUBMODUL_LIST);
  const data = Object.keys(SUBMODUL_LIST).map(k => latestPL[k]);

  radarInstance = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Penguasaan P(L)',
        data: data,
        backgroundColor: 'rgba(99, 102, 241, 0.2)',
        borderColor: '#4F46E5',
        pointBackgroundColor: '#4F46E5',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          min: 0,
          max: 1,
          ticks: { stepSize: 0.2 }
        }
      }
    }
  });
}

function renderDDAPieChart(zones) {
  const ctx = document.getElementById('ddaPieChart').getContext('2d');
  if (pieInstance) pieInstance.destroy();

  const data = [zones.In_Flow_Zone, zones.Bored_Zone, zones.Anxiety_Zone];
  const total = data.reduce((a, b) => a + b, 0);

  if (total === 0) {
    // Tampilkan state kosong
    pieInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Belum Ada Aktivitas'],
        datasets: [{ data: [1], backgroundColor: ['#eee'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { tooltip: { enabled: false } } }
    });
    return;
  }

  pieInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['In Flow (Optimal)', 'Boredom (Bosan)', 'Anxiety (Cemas)'],
      datasets: [{
        data: data,
        backgroundColor: ['#4CAF50', '#9E9E9E', '#F44336'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: function(context) {
              const val = context.raw;
              const pct = ((val / total) * 100).toFixed(1);
              return ` ${context.label}: ${val} kali (${pct}%)`;
            }
          }
        }
      }
    }
  });
}
