// ============================================================
// Dashboard Logic — Jago EYD Reviewer
// ============================================================

const currentUser = requireAuth();
if (currentUser) {
  document.getElementById('welcomeText').textContent = `👋 ${currentUser.name}`;
}

// Data submodul dari Edunex
// Catatan: 'Evaluasi Keseluruhan' (Tes awal/akhir overall) disembunyikan sementara
// karena evaluasi tersebut dilakukan melalui ujian tertulis di kelas (bukan via aplikasi).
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

let globalQbData = {};

async function loadDashboard() {
  try {
    // Load semua dokumen question_bank sekaligus
    const [qbSnapshot, rsSnapshot] = await Promise.all([
      db.collection('question_bank').get(),
      db.collection('review_soal').get()
    ]);

    // Buat lookup: { submoduleId: { soal: [...] } }
    const qbData = {};
    qbSnapshot.forEach(doc => { qbData[doc.id] = doc.data(); });
    
    // Simpan ke variabel global untuk fitur pencarian
    globalQbData = qbData;

    // Buat lookup: { questionId: { status, notes } }
    const reviewData = {};
    rsSnapshot.forEach(doc => { reviewData[doc.id] = doc.data(); });

    const container = document.getElementById('submoduleContainer');
    container.innerHTML = '';

    let totalSubmodules = 0;
    let totalQuestions = 0;
    let totalApproved = 0;

    for (const [bagianName, submodules] of Object.entries(SUBMODULE_MAP)) {
      const section = document.createElement('div');
      const gridId = `grid-${bagianName.replace(/[^a-zA-Z0-9]/g, '_')}`;

      section.innerHTML = `
        <div class="section-header">
          <h2 class="section-title">${bagianName}</h2>
          <span class="section-badge">${submodules.length} submodul</span>
        </div>
        <div class="submodule-grid" id="${gridId}"></div>
      `;
      container.appendChild(section);

      const grid = document.getElementById(gridId);

      for (const sub of submodules) {
        const soal = qbData[sub.id]?.soal || [];
        const total = soal.length;

        let approved = 0, revision = 0, pending = 0;
        soal.forEach(q => {
          const status = reviewData[q.id]?.status;
          if (status === 'approved') approved++;
          else if (status === 'needs_revision') revision++;
          else pending++;
        });

        const pct = total > 0 ? Math.round((approved / total) * 100) : 0;

        if (total > 0) {
          totalSubmodules++;
          totalQuestions += total;
          totalApproved += approved;
        }

        const chipsHTML = [
          pending > 0 ? `<span class="chip chip-pending">${pending} Pending</span>` : '',
          revision > 0 ? `<span class="chip chip-revision">${revision} Perlu Revisi</span>` : '',
          approved > 0 ? `<span class="chip chip-approved">${approved} Disetujui</span>` : '',
        ].join('');

        const card = document.createElement('div');
        card.className = 'submodule-card';
        card.innerHTML = `
          <div class="submodule-id">ID: ${sub.id}</div>
          <div class="submodule-name">${sub.name}</div>
          <div class="submodule-meta">
            <div class="meta-item">Total soal: <span class="meta-value">${total}</span></div>
            <div class="meta-item">Selesai: <span class="meta-value" style="color:var(--success)">${pct}%</span></div>
          </div>
          <div class="progress-bar-wrap">
            <div class="progress-bar-fill" style="width:${pct}%"></div>
          </div>
          <div class="submodule-chips">${total > 0 ? chipsHTML : '<span class="chip chip-pending">0 Soal</span>'}</div>
          <button
            class="btn-review-now"
            style="${total === 0 ? 'background: linear-gradient(135deg, #4F46E5, #6366F1); box-shadow: 0 4px 12px rgba(79,70,229,0.25);' : ''}"
            onclick="window.location.href='/review.html?submodule=${sub.id}'"
          >
            ${total === 0 ? '➕ Tambah Soal Baru' : '▶ Review Sekarang'}
          </button>
        `;
        grid.appendChild(card);
      }
    }

    document.getElementById('statSubmodules').textContent = totalSubmodules;
    document.getElementById('statTotal').textContent = totalQuestions;
    document.getElementById('statApproved').textContent = totalApproved;

  } catch (error) {
    console.error('Error loading dashboard:', error);
    alert('Terjadi kesalahan saat memuat dashboard.');
  } finally {
    document.getElementById('loadingOverlay').style.display = 'none';
  }
}

// ============================================================
// GLOBAL SEARCH LOGIC
// ============================================================
function initGlobalSearch() {
  const searchInput = document.getElementById('globalSearchInput');
  const searchBtn = document.getElementById('btnGlobalSearch');
  const resultsContainer = document.getElementById('globalSearchResults');

  function performSearch() {
    const keyword = searchInput.value.toLowerCase().trim();
    if (!keyword) {
      resultsContainer.style.display = 'none';
      return;
    }

    let resultsHTML = '';
    let matchCount = 0;

    for (const [submoduleId, data] of Object.entries(globalQbData)) {
      if (!data.soal || !Array.isArray(data.soal)) continue;

      let submoduleName = 'Submodul Tidak Diketahui';
      for (const group in SUBMODULE_MAP) {
        const found = SUBMODULE_MAP[group].find(s => s.id === submoduleId);
        if (found) submoduleName = found.name;
      }

      data.soal.forEach((q, idx) => {
        const content = q.content || {};
        
        const qText = (content.question || '').toLowerCase();
        const sentenceText = (content.sentence || '').toLowerCase();
        const instructionText = (content.instruction || '').toLowerCase();
        const tokensText = Array.isArray(content.tokens) ? content.tokens.join(' ').toLowerCase() : '';
        
        let answersText = '';
        if (Array.isArray(content.answers)) {
          answersText = content.answers.join(' ').toLowerCase();
        }

        const fullText = `${qText} ${sentenceText} ${instructionText} ${answersText} ${tokensText}`;

        if (fullText.includes(keyword)) {
          matchCount++;
          
          // Highlight matched word (simple highlight)
          const regex = new RegExp(`(${keyword})`, 'gi');
          const highlightText = (text) => (text || '').replace(regex, '<mark>$1</mark>');

          const displayQuestion = content.question || content.sentence || content.instruction || '[Tidak ada teks pertanyaan]';
          const displayAnswers = Array.isArray(content.answers) ? content.answers.join(' | ') : (content.correct ? `Kunci: ${content.correct}` : '');

          resultsHTML += `
            <div style="background: white; border: 1px solid #EBEBEB; padding: 16px; border-radius: 8px; margin-bottom: 12px; display: flex; flex-direction: column; gap: 8px;">
              <div style="font-size: 12px; color: var(--primary); font-weight: 600;">[ID: ${submoduleId}] ${submoduleName} &rarr; Soal ke-${idx + 1}</div>
              <div style="font-size: 14px; color: var(--text);"><strong>Teks:</strong> ${highlightText(displayQuestion)}</div>
              ${displayAnswers ? `<div style="font-size: 13px; color: var(--text-muted);"><strong>Pilihan/Kunci:</strong> ${highlightText(displayAnswers)}</div>` : ''}
              <div style="margin-top: 8px;">
                <a href="/review.html?submodule=${submoduleId}&q=${idx}" style="display: inline-block; background: var(--primary-light); color: var(--primary); padding: 6px 12px; border-radius: 4px; text-decoration: none; font-size: 12px; font-weight: 600;">Lihat di Modul Ini</a>
              </div>
            </div>
          `;
        }
      });
    }

    if (matchCount === 0) {
      resultsContainer.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--text-muted);">Tidak ada soal yang mengandung kata "<strong>${keyword}</strong>".</div>`;
    } else {
      resultsContainer.innerHTML = `<div style="margin-bottom: 12px; font-size: 14px; font-weight: 600;">Ditemukan ${matchCount} soal:</div>` + resultsHTML;
    }
    
    resultsContainer.style.display = 'block';
  }

  if (searchBtn) searchBtn.addEventListener('click', performSearch);
  if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') performSearch();
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadDashboard();
  initGlobalSearch();
});

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3500);
}
