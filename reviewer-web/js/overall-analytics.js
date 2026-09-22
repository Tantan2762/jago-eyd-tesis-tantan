const currentUser = requireAuth();
if (currentUser) {
  const welcomeEl = document.getElementById('welcomeText');
  if (welcomeEl) welcomeEl.textContent = `👋 ${currentUser.name}`;
}

const SUBMODULE_MAP = {
  'Bagian 1: Ejaan': [
    { id: '74130', name: 'Pemakaian Huruf Kapital dan Huruf Miring' },
    { id: '74131', name: 'Penulisan Kata' },
    { id: '74132', name: 'Penulisan Unsur Serapan (Baku & Tidak Baku)' },
    { id: '74133', name: 'Pemakaian Tanda Baca' },
  ],
  'Bagian 2: Tata Kata': [
    { id: '74134', name: 'Pembentukan Kata' },
    { id: '74135', name: 'Pemakaian Pembentukan Kata dalam Kalimat' },
  ],
  'Bagian 3: Tata Kalimat': [
    { id: '74136', name: 'Kalimat yang Terpengaruh Struktur Bahasa Asing' },
    { id: '74137', name: 'Kalimat yang Terpengaruh Struktur Bahasa Daerah' },
    { id: '74138', name: 'Kalimat Taksa atau Ambigu (Bermakna Ganda)' },
    { id: '74139', name: 'Kalimat Rancu (Kacau)' },
    { id: '74140', name: 'Kalimat Nirlengkap' },
    { id: '74141', name: 'Kalimat Nirlogis' },
    { id: '74142', name: 'Kalimat Mubazir' },
    { id: '74143', name: 'Kalimat Paralel' },
    { id: '74144', name: 'Kalimat Terukur (Kuantitatif-Kualitatif)' },
  ],
  'Evaluasi per Bagian (Tes Awal & Tes Akhir Modul)': [
    { id: '74552', name: 'Bagian 1: Tes awal Ejaan' },
    { id: '74553', name: 'Bagian 1: Tes akhir Ejaan' },
    { id: '166630', name: 'Bagian 2: Tes awal Tata Kata' },
    { id: '166631', name: 'Bagian 2: Tes akhir Tata Kata' },
    { id: '166628', name: 'Bagian 3: Tes awal Tata Kalimat' },
    { id: '166629', name: 'Bagian 3: Tes akhir Tata Kalimat' },
  ]
};

async function loadAnalytics() {
  try {
    document.getElementById('loadingOverlay').style.display = 'flex';
    
    // Hardcode filter ke Agustus 2026
    const filterDateObj = new Date("2026-08-01T00:00:00");

    // Fetch users & bkt_history concurrently
    const [userSnap, bktSnap] = await Promise.all([
      db.collection('user').get(),
      db.collection('bkt_history').get()
    ]);
    
    let totalRegisteredFiltered = 0;
    const validUserIds = new Set(); // Simpan ID user yang valid (mulai Agustus)

    const activityCount = {};
    for (const group in SUBMODULE_MAP) {
      SUBMODULE_MAP[group].forEach(sub => {
        activityCount[sub.id] = new Set(); // gunakan Set untuk menghitung user unik
      });
    }

    let activeUsersCount = new Set();

    userSnap.forEach(doc => {
      const uData = doc.data();
      let userDate = null;
      if (uData.join_jagoeyd) {
        userDate = uData.join_jagoeyd.toDate ? uData.join_jagoeyd.toDate() : new Date(uData.join_jagoeyd);
      } else if (uData.createdAt && uData.createdAt.toDate) {
        userDate = uData.createdAt.toDate();
      } else if (uData.created_at) {
        userDate = new Date(uData.created_at);
      }

      if (userDate && userDate >= filterDateObj) {
        totalRegisteredFiltered++;
        validUserIds.add(doc.id);
        
        // --- Cek Evaluasi per Bagian dari doc user ---
        // Tes Awal
        if (uData.pretest_bagian) {
          Object.keys(uData.pretest_bagian).forEach(testId => {
            if (activityCount[testId]) {
              activityCount[testId].add(doc.id);
              activeUsersCount.add(doc.id);
            }
          });
        }
        // Tes Akhir
        if (uData.posttest_bagian) {
          Object.keys(uData.posttest_bagian).forEach(testId => {
            if (activityCount[testId]) {
              activityCount[testId].add(doc.id);
              activeUsersCount.add(doc.id);
            }
          });
        }
      }
    });

    document.getElementById('valTotalUsers').textContent = totalRegisteredFiltered;

    // Iterasi dokumen bkt_history dari Firestore
    bktSnap.forEach(doc => {
      const d = doc.data();
      const uid = d.user_id;
      
      if (!uid || !validUserIds.has(uid)) return; // Skip jika tidak ada user_id atau user lama

      const subId = d.submodule_id;
      
      if (subId) {
        activeUsersCount.add(uid);
        
        // Jika subId cocok dengan salah satu aktivitas kita, tambahkan uid ke Set aktivitas tersebut
        if (activityCount[subId]) {
          activityCount[subId].add(uid);
        } else {
          // BKT History untuk Evaluasi Keseluruhan atau pretest mungkin punya ID berbeda?
          // Kita cari manual berdasarkan ID di SUBMODULE_MAP
          for (const group in SUBMODULE_MAP) {
            SUBMODULE_MAP[group].forEach(sub => {
              if (subId.includes(sub.id)) {
                activityCount[sub.id].add(uid);
              }
            });
          }
        }
      }
    });

    const activeUserEl = document.getElementById('valActiveUsers');
    if (activeUserEl) {
      activeUserEl.textContent = activeUsersCount.size;
      activeUserEl.parentElement.style.display = 'block'; // Unhide box
    }

    // --- RENDER KE TABEL HTML ---
    const tbody = document.getElementById('activityTableBody');
    if (tbody) {
      tbody.innerHTML = '';
      for (const group in SUBMODULE_MAP) {
        SUBMODULE_MAP[group].forEach((sub, index) => {
          const count = activityCount[sub.id].size;
          const pct = totalRegisteredFiltered > 0 ? Math.round((count / totalRegisteredFiltered) * 100) : 0;
          
          const tr = document.createElement('tr');
          const bg = (index % 2 === 0) ? '#FFFFFF' : '#FAFAFA';
          tr.style.backgroundColor = bg;
          
          tr.innerHTML = `
            <td style="font-weight: 500; color: #4F46E5;">${index === 0 ? group : ''}</td>
            <td>
              <div style="font-weight: 600; color: var(--text);">${sub.name}</div>
              <div style="font-size: 11px; color: var(--text-muted); font-family: monospace;">ID: ${sub.id}</div>
            </td>
            <td style="text-align: right; font-weight: 600;">
              ${count} <span style="font-weight: normal; color: var(--text-muted); font-size: 12px;">dari ${totalRegisteredFiltered}</span>
            </td>
            <td style="text-align: right;">
              <div style="display: flex; align-items: center; justify-content: flex-end; gap: 8px;">
                <div style="width: 60px; height: 6px; background: #EBEBEB; border-radius: 3px; overflow: hidden;">
                  <div style="height: 100%; background: ${pct > 75 ? '#10B981' : pct > 40 ? '#F59E0B' : '#EF4444'}; width: ${pct}%;"></div>
                </div>
                <span style="font-weight: 700; width: 40px; color: ${pct > 75 ? '#10B981' : pct > 40 ? '#F59E0B' : '#EF4444'};">${pct}%</span>
              </div>
            </td>
          `;
          tbody.appendChild(tr);
        });
      }
    }

  } catch (error) {
    console.error('Error loading analytics:', error);
    alert('Gagal memuat data analitik.');
  } finally {
    document.getElementById('loadingOverlay').style.display = 'none';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadAnalytics();
});
