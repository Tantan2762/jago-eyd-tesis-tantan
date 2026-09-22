// ============================================================
// Review Logic — Jago EYD Reviewer
// Mendukung C1 (Pilihan Ganda) dan C2 (Benar/Salah)
// ============================================================

const currentUser = requireAuth();
if (currentUser) document.getElementById('welcomeText').textContent = `👋 ${currentUser.name}`;

// STATE
const params = new URLSearchParams(window.location.search);
const submoduleId = params.get('submodule');
let soalArray = [];
let reviewData = {};
let selectedQuestion = null;
let selectedIndex = -1;
let isEditMode = false;
let currentStatusFilter = 'all';
let currentBloomFilter = 'all';
// Nama submodul dari ID
const READ_ONLY_IDS = ['166624', '166627', '166657', '74552', '74553', '166630', '166631', '166628', '166629'];
const isReadOnlyView = READ_ONLY_IDS.includes(submoduleId);

const SUBMODULE_NAMES = {
  '166624': 'Tes awal Keseluruhan',
  '166627': 'Tes pertengahan',
  '166657': 'Tes akhir Keseluruhan',
  '74552': 'Bagian 1: Tes awal Ejaan',
  '74553': 'Bagian 1: Tes akhir Ejaan',
  '166630': 'Bagian 2: Tes awal Tata Kata',
  '166631': 'Bagian 2: Tes akhir Tata Kata',
  '166628': 'Bagian 3: Tes awal Tata Kalimat',
  '166629': 'Bagian 3: Tes akhir Tata Kalimat',
  '74130': 'Pemakaian Huruf Kapital dan Huruf Miring',
  '74131': 'Penulisan Kata',
  '74132': 'Penulisan Unsur Serapan',
  '74133': 'Pemakaian Tanda Baca',
  '74134': 'Pembentukan Kata',
  '74135': 'Pemakaian Pembentukan Kata dalam Kalimat',
  '74136': 'Kalimat Terpengaruh Struktur Bahasa Asing',
  '74137': 'Kalimat Terpengaruh Struktur Bahasa Daerah',
  '74138': 'Kalimat Taksa atau Ambigu',
  '74139': 'Kalimat Rancu (Kacau)',
  '74140': 'Kalimat Nirlengkap',
  '74141': 'Kalimat Nirlogis',
  '74142': 'Kalimat Mubazir',
  '74143': 'Kalimat Paralel',
  '74144': 'Kalimat Terukur',
};

// Inisial kode submodul untuk penomoran ID soal otomatis
const SUBMODULE_PREFIX_MAP = {
  '166624': 'pre_all',
  '166627': 'mid',
  '166657': 'post_all',
  '74552': 'pre_b1',
  '74553': 'post_b1',
  '166630': 'pre_b2',
  '166631': 'post_b2',
  '166628': 'pre_b3',
  '166629': 'post_b3',
  '74130': 'phkm', // Pemakaian Huruf Kapital dan Huruf Miring
  '74131': 'pk',   // Penulisan Kata
  '74132': 'pus',  // Penulisan Unsur Serapan
  '74133': 'ptb',  // Pemakaian Tanda Baca
  '74134': 'pbk',  // Pembentukan Kata
  '74135': 'ppkk', // Pemakaian Pembentukan Kata dalam Kalimat
  '74136': 'ksba', // Kalimat Terpengaruh Struktur Bahasa Asing
  '74137': 'ksbd', // Kalimat Terpengaruh Struktur Bahasa Daerah
  '74138': 'kta',  // Kalimat Taksa atau Ambigu
  '74139': 'krk',  // Kalimat Rancu (Kacau)
  '74140': 'kne',  // Kalimat Nirlengkap
  '74141': 'kno',  // Kalimat Nirlogis
  '74142': 'km',   // Kalimat Mubazir
  '74143': 'kp',   // Kalimat Paralel
  '74144': 'kt',   // Kalimat Terukur
};

// ============================================================
// INIT
// ============================================================
async function init() {
  if (!submoduleId) { window.location.href = '/dashboard.html'; return; }

  const name = SUBMODULE_NAMES[submoduleId] || `Submodul ${submoduleId}`;
  document.getElementById('headerSubmoduleName').textContent = name;
  document.getElementById('headerSubmoduleId').textContent = `ID: ${submoduleId}`;
  document.title = `${name} — Jago EYD Reviewer`;

  if (isReadOnlyView) {
    const addBtn = document.getElementById('btnOpenAddModal');
    if (addBtn) addBtn.style.display = 'none';
  }

  try {
    await Promise.all([loadQuestions(), loadReviewStatus()]);
    
    // Set selected question based on URL param 'q' (idx)
    const qIndexParam = params.get('q');
    if (qIndexParam !== null) {
      const idx = parseInt(qIndexParam, 10);
      if (!isNaN(idx) && soalArray[idx]) {
        selectedQuestion = soalArray[idx];
        selectedIndex = idx;
      }
    }

    renderQuestionList();

    // Scroll to the selected question in the list after initial render
    setTimeout(() => {
      const activeItem = document.querySelector('.question-item.active');
      if (activeItem) {
        activeItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);

  } catch (e) {
    console.error('[Review] Init error:', e);
    showToast('Gagal memuat soal. Periksa koneksi internet.', 'error');
  } finally {
    hideLoading();
  }
}

async function loadQuestions() {
  const doc = await db.collection('question_bank').doc(submoduleId).get();
  soalArray = doc.exists ? (doc.data().soal || []) : [];
}

async function loadReviewStatus() {
  // Cara 1: query by submodule_id (perlu Firestore index)
  // Cara 2: load berdasarkan ID soal — lebih sederhana
  const snapshot = await db.collection('review_soal')
    .where('submodule_id', '==', submoduleId)
    .get();
  snapshot.forEach(doc => { reviewData[doc.id] = doc.data(); });
}

// ============================================================
// RENDER QUESTION LIST
// ============================================================
function renderQuestionList() {
  const list = document.getElementById('questionList');

  // Urutkan soal secara ketat berdasarkan Level Bloom (C1 -> C2 -> C3 -> C4 -> C5 -> C6) lalu berdasarkan ID
  const sortedSoal = [...soalArray].sort((a, b) => {
    const bA = getBloomLevel(a);
    const bB = getBloomLevel(b);
    if (bA !== bB) return bA - bB;
    return (a.id || '').localeCompare(b.id || '', undefined, { numeric: true, sensitivity: 'base' });
  });

  const filtered = sortedSoal.filter(q => {
    // Filter status review
    const status = reviewData[q.id]?.status || 'pending';
    const statusMatch = currentStatusFilter === 'all' || status === currentStatusFilter;

    // Filter level bloom (C1-C6)
    const bloom = String(getBloomLevel(q));
    const bloomMatch = currentBloomFilter === 'all' || bloom === String(currentBloomFilter);

    return statusMatch && bloomMatch;
  });

  document.getElementById('questionCount').textContent =
    `${filtered.length} dari ${soalArray.length} Soal`;

  if (filtered.length === 0) {
    if (soalArray.length === 0) {
      list.innerHTML = `
        <div class="no-data" style="padding:28px 16px;text-align:center;line-height:1.6;">
          <div style="font-size:32px;margin-bottom:8px;">📭</div>
          <div style="font-weight:700;color:var(--text);margin-bottom:4px;">Submodul Masih Kosong</div>
          <div style="font-size:12px;color:var(--text-muted);">Belum ada soal pada submodul ini. Gunakan tombol di atas untuk menambah soal baru.</div>
        </div>
      `;
    } else {
      list.innerHTML = '<div class="no-data" style="padding:24px;text-align:center;color:var(--text-muted);">Tidak ada soal dengan filter ini.</div>';
    }
    selectedQuestion = null;
    renderPreview();
    return;
  }

  // Jika belum ada yang terpilih, pilih soal pertama
  if (!selectedQuestion && filtered.length > 0) {
    selectedQuestion = filtered[0];
    selectedIndex = soalArray.indexOf(filtered[0]);
  }

  list.innerHTML = '';
  filtered.forEach(q => {
    const status = reviewData[q.id]?.status || 'pending';
    const bloom = getBloomLevel(q);
    const preview = (q.content?.question || q.content?.sentence || q.content?.instruction || q.id || '').substring(0, 80);

    const item = document.createElement('div');
    item.className = `question-item ${selectedQuestion?.id === q.id ? 'active' : ''}`;
    item.dataset.questionId = q.id;
    item.innerHTML = `
      <div class="question-item-header">
        <span class="bloom-chip bloom-c${bloom}">C${bloom}</span>
        <span style="font-size:11px;color:var(--text-muted);font-weight:500;">${getTypeLabel(q.type)}</span>
        <span class="status-dot ${status}" title="${statusLabel(status)}"></span>
      </div>
      <div class="question-item-id">${q.id}</div>
      <div class="question-item-preview">${preview}</div>
    `;
    item.addEventListener('click', () => selectQuestion(q, soalArray.indexOf(q)));
    list.appendChild(item);
  });

  renderPreview();
}

// ============================================================
// TYPE & MECHANIC HELPERS
// ============================================================
function getBloomLevel(q) {
  if (q.bloom_level) return Number(q.bloom_level);
  if (q.id && q.id.includes('_c')) {
    const match = q.id.match(/_c([1-6])/i);
    if (match) return Number(match[1]);
  }
  const mechanic = getQuestionMechanic(q);
  if (mechanic === 'true_false') return 1;
  if (mechanic === 'multiple_choices') return 2;
  if (mechanic === 'fill_blank') return 3;
  if (mechanic === 'highlight_error') return 4;
  if (mechanic === 'choose_best') return 5;
  if (mechanic === 'construct_tokens') return 6;
  return 1;
}

function getDifficultyByBloom(bloom) {
  if (bloom === 1 || bloom === 2) return 'mudah';
  if (bloom === 3 || bloom === 4) return 'sedang';
  if (bloom === 5 || bloom === 6) return 'sulit';
  return 'sedang';
}

function getQuestionMechanic(q) {
  const t = String(q.type || '').toLowerCase();
  if (t === 'true_false' || t === 'quiz-tf' || t === 'tf') return 'true_false';
  if (t === 'fill_in_blank' || t === 'fill_blank') return 'fill_blank';
  if (t === 'highlight_error') return 'highlight_error';
  if (t === 'choose_best_version' || t === 'choose_best') return 'choose_best';
  if (t === 'construct_from_tokens' || t === 'construct_tokens') return 'construct_tokens';
  if (t === 'quiz-mc' || t === 'multiple_choices' || t === 'multiple_choice_4' || t === 'quiz_mc') return 'multiple_choices';

  // Fallback dari ID soal jika ada format _c1.._c6
  if (q.id && q.id.includes('_c')) {
    const match = q.id.match(/_c([1-6])/i);
    if (match) {
      const cNum = Number(match[1]);
      if (cNum === 1) return 'true_false';
      if (cNum === 2) return 'multiple_choices';
      if (cNum === 3) return 'fill_blank';
      if (cNum === 4) return 'highlight_error';
      if (cNum === 5) return 'choose_best';
      if (cNum === 6) return 'construct_tokens';
    }
  }

  // Fallback heuristik berdasarkan struktur data
  if (Array.isArray(q.content?.word_pool) && q.content.word_pool.length > 0) return 'construct_tokens';
  if (Array.isArray(q.content?.tokens) && q.content.tokens.length > 0) return 'highlight_error';
  if (q.content?.sentence && (q.content.sentence.includes('[BLANK]') || q.content.sentence.includes('___'))) return 'fill_blank';
  if (String(q.content?.correct || '').toUpperCase() === 'BENAR' || String(q.content?.correct || '').toUpperCase() === 'SALAH') return 'true_false';
  if (Array.isArray(q.content?.answers) && q.content.answers.length === 2) return 'true_false';
  return 'multiple_choices';
}

function getTypeTitle(q) {
  const bloom = getBloomLevel(q);
  const map = {
    1: 'C1 — Mengidentifikasi (Benar-Salah)',
    2: 'C2 — Membedakan (Pilihan Ganda)',
    3: 'C3 — Menentukan (Lengkapi Bagian Rumpang)',
    4: 'C4 — Mendeteksi (Temukan Kesalahan Ejaan)',
    5: 'C5 — Menilai (Pilih Kalimat Terbaik)',
    6: 'C6 — Mengkombinasikan (Susun Potongan Kata)',
  };
  return map[bloom] || 'Kuis';
}

function getTypeLabel(type) {
  const map = {
    'true_false': 'B/S',
    'quiz-tf': 'B/S',
    'tf': 'B/S',
    'multiple_choices': 'PG',
    'multiple_choice_4': 'PG',
    'quiz-mc': 'PG',
    'quiz_mc': 'PG',
    'fill_in_blank': 'Isi',
    'fill_blank': 'Isi',
    'highlight_error': 'HL',
    'choose_best_version': 'CB',
    'choose_best': 'CB',
    'construct_from_tokens': 'CT',
    'construct_tokens': 'CT',
  };
  return map[type] || type || '—';
}

function statusLabel(s) {
  return s === 'approved' ? 'Disetujui' : s === 'needs_revision' ? 'Perlu Revisi' : 'Belum direview';
}

// ============================================================
// SELECT QUESTION → RENDER PREVIEW
// ============================================================
function selectQuestion(q, index) {
  selectedQuestion = q;
  selectedIndex = index;
  isEditMode = false;

  // Update active in list
  document.querySelectorAll('.question-item').forEach(el => {
    el.classList.toggle('active', el.dataset.questionId === q.id);
  });

  renderPreview();
}

// ============================================================
// RENDER PREVIEW (main)
// ============================================================
function renderPreview() {
  const panel = document.getElementById('previewPanel');
  if (!selectedQuestion) {
    panel.innerHTML = `
      <div class="empty-state" style="padding:60px 24px;text-align:center;">
        <div class="empty-icon" style="font-size:48px;margin-bottom:12px;">${soalArray.length === 0 ? '📝' : '👈'}</div>
        <div class="empty-title" style="font-size:18px;font-weight:700;margin-bottom:8px;">${soalArray.length === 0 ? 'Belum Ada Soal di Submodul Ini' : 'Pilih Soal untuk Direview'}</div>
        <div class="empty-desc" style="color:var(--text-muted);max-width:420px;margin:0 auto;line-height:1.5;">${soalArray.length === 0 ? 'Submodul ini belum memiliki bank soal. Silakan gunakan tombol <b>"➕ Tambah Soal Baru"</b> di panel kiri untuk membuat soal baru.' : 'Klik salah satu soal di daftar sebelah kiri untuk melihat preview atau mengedit konten.'}</div>
      </div>
    `;
    return;
  }

  const q = selectedQuestion;
  const status = reviewData[q.id]?.status || 'pending';
  const notes = reviewData[q.id]?.notes || '';
  const bloom = getBloomLevel(q);
  const mechanic = getQuestionMechanic(q);
  const typeTitle = getTypeTitle(q);

  const statusHTML = `
    <div class="review-status-display ${status}">
      ${status === 'approved' ? '✅ Disetujui' : status === 'needs_revision' ? '🔄 Perlu Revisi' : '⏳ Belum Direview'}
      ${reviewData[q.id]?.reviewed_by ? ` · oleh ${reviewData[q.id].reviewed_by}` : ''}
    </div>
  `;

  const toolbarHTML = isReadOnlyView ? `
    <div class="review-toolbar" style="background:#fffbeb;border:1px solid #fcd34d;">
      <span class="question-id-label">${q.id}</span>
      <span style="color:#d97706;font-size:13px;font-weight:600;display:flex;align-items:center;gap:6px;">
        🔒 READ-ONLY (Dokumen Hasil Generate)
      </span>
    </div>
  ` : `
    <div class="review-toolbar">
      <span class="question-id-label">${q.id}</span>
      <button class="btn btn-edit" id="btnEditMode">
        ${isEditMode ? '👁 Mode Lihat' : '✏️ Edit Mode'}
      </button>
      ${isEditMode ? `
        <button class="btn btn-save" id="btnSaveQ">💾 Simpan</button>
        <button class="btn btn-cancel" id="btnCancelEdit">✗ Batal</button>
      ` : `
        <button class="btn btn-approve" id="btnApprove">✅ Setujui</button>
        <button class="btn btn-revise" id="btnRevise">🔄 Perlu Revisi</button>
        <button class="btn btn-delete" id="btnDeleteQ">🗑️ Hapus</button>
      `}
    </div>
  `;

  let cardContentHTML = '';
  if (mechanic === 'true_false' || bloom === 1) cardContentHTML = renderC1(q);
  else if (mechanic === 'multiple_choices' || bloom === 2) cardContentHTML = renderC2(q);
  else if (mechanic === 'fill_blank' || bloom === 3) cardContentHTML = renderC3(q);
  else if (mechanic === 'highlight_error' || bloom === 4) cardContentHTML = renderC4(q);
  else if (mechanic === 'choose_best' || bloom === 5) cardContentHTML = renderC5(q);
  else if (mechanic === 'construct_tokens' || bloom === 6) cardContentHTML = renderC6(q);
  else cardContentHTML = renderC1(q);

  const gameCardHTML = `
    <div class="game-card ${isEditMode ? 'edit-mode' : ''}">
      <div class="game-card-header">
        <span class="bloom-badge-large bloom-c${bloom}">C${bloom}</span>
        <span class="type-badge">${typeTitle}</span>
      </div>
      <div class="game-card-body" id="gameCardBody">
        ${cardContentHTML}
      </div>
    </div>
  `;

  const notesHTML = `
    <div class="review-notes-section">
      <div class="review-notes-title">📝 Catatan Reviewer</div>
      <textarea
        class="review-notes-input"
        id="reviewNotes"
        placeholder="Tulis catatan review di sini (opsional)..."
      >${notes}</textarea>
    </div>
  `;

  const editHintHTML = isEditMode ? `
    <p style="font-size:12px;color:var(--primary);text-align:center;margin-bottom:12px;font-style:italic;">
      ✏️ Klik pada teks bertanda putus-putus untuk mengubah isinya. Klik "Simpan" saat selesai.
    </p>
  ` : '';

  panel.innerHTML = `
    <div class="game-card-wrapper">
      ${toolbarHTML}
      ${statusHTML}
      ${editHintHTML}
      ${gameCardHTML}
      ${notesHTML}
      <footer class="app-footer" style="padding:28px 0 12px;">
        <p>© 2026 Jago EYD · <span class="app-footer-version">v1.3.0</span></p>
      </footer>
    </div>
  `;

  // Pasang event listeners
  document.getElementById('btnEditMode')?.addEventListener('click', toggleEditMode);
  document.getElementById('btnSaveQ')?.addEventListener('click', saveQuestion);
  document.getElementById('btnCancelEdit')?.addEventListener('click', () => { isEditMode = false; renderPreview(); });
  document.getElementById('btnApprove')?.addEventListener('click', () => saveReviewStatus('approved'));
  document.getElementById('btnRevise')?.addEventListener('click', () => saveReviewStatus('needs_revision'));
  document.getElementById('btnDeleteQ')?.addEventListener('click', promptDeleteQuestion);

  // Event khusus C1 edit: pindahkan badge '✓ Kunci' & highlight saat radio pilihan A / B diklik
  if (mechanic === 'true_false' && isEditMode) {
    document.querySelectorAll('input[name="tf_correct"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        const val = e.target.value; // '0' atau '1'
        const cardA = document.querySelector('.option-card.opt-a');
        const cardB = document.querySelector('.option-card.opt-b');
        
        // Hapus marker kunci lama
        document.querySelectorAll('.option-card .correct-marker').forEach(m => m.remove());
        if (cardA) cardA.classList.remove('correct-answer');
        if (cardB) cardB.classList.remove('correct-answer');

        const activeCard = val === '0' ? cardA : cardB;
        if (activeCard) {
          activeCard.classList.add('correct-answer');
          const marker = document.createElement('span');
          marker.className = 'correct-marker';
          marker.innerText = '✓ Kunci';
          activeCard.appendChild(marker);
        }
      });
    });
  }

  // Event khusus C4 edit: klik kata untuk pilih kata salah
  if (mechanic === 'highlight_error' && isEditMode) {
    document.querySelectorAll('.sentence-word[data-token-idx]').forEach(box => {
      box.addEventListener('click', () => {
        const idx = Number(box.dataset.tokenIdx);
        const inputIdx = document.getElementById('c4_correct_idx');
        if (inputIdx) inputIdx.value = idx;
        document.querySelectorAll('.sentence-word[data-token-idx]').forEach(b => b.classList.remove('is-error-token'));
        box.classList.add('is-error-token');
      });
    });
  }
}

// ============================================================
// RENDER C1 — Mengidentifikasi (Benar-Salah)
// ============================================================
function renderC1(q) {
  const content = q.content || {};
  const answers = (Array.isArray(content.answers) && content.answers.length >= 2)
    ? content.answers
    : ['Benar', 'Salah'];

  const optA = answers[0] || 'Benar';
  const optB = answers[1] || 'Salah';
  const correct = content.correct || optA;

  const isA = String(optA).trim().toLowerCase() === String(correct).trim().toLowerCase() ||
              ((String(correct).toUpperCase() === 'BENAR' || String(correct).toUpperCase() === 'TRUE') && (String(optA).toUpperCase() === 'BENAR' || String(optA).toUpperCase() === 'TRUE'));

  return `
    ${renderFieldGroup('Instruksi', content.instruction || 'Identifikasi penulisan yang benar!', 'instruction', 'instruction-text')}
    ${content.sentence ? renderFieldGroup('Kalimat/Wacana', content.sentence, 'sentence') : ''}
    ${renderFieldGroup('Pertanyaan / Pernyataan', content.question || '—', 'question', 'question-text')}

    <div class="field-group">
      <div class="field-label">Pilihan Jawaban (2 Pilihan)</div>
      <div class="options-container">
        <div class="option-card opt-a ${isA ? 'correct-answer' : ''}">
          <div class="option-letter">A</div>
          <span
            class="option-text-field"
            data-field="answers.0"
            ${isEditMode ? 'contenteditable="true"' : ''}
          >${escHtml(optA)}</span>
          ${isA ? '<span class="correct-marker">✓ Kunci</span>' : ''}
        </div>
        <div class="option-card opt-b ${!isA ? 'correct-answer' : ''}">
          <div class="option-letter">B</div>
          <span
            class="option-text-field"
            data-field="answers.1"
            ${isEditMode ? 'contenteditable="true"' : ''}
          >${escHtml(optB)}</span>
          ${!isA ? '<span class="correct-marker">✓ Kunci</span>' : ''}
        </div>
      </div>
    </div>

    ${isEditMode ? `
      <div class="field-group">
        <div class="field-label">Kunci Jawaban yang Benar</div>
        <div class="tf-correct-group">
          <label class="tf-radio-label">
            <input type="radio" name="tf_correct" value="0" ${isA ? 'checked' : ''}> Pilihan A
          </label>
          <label class="tf-radio-label">
            <input type="radio" name="tf_correct" value="1" ${!isA ? 'checked' : ''}> Pilihan B
          </label>
        </div>
      </div>
    ` : `
      <div class="field-group">
        <div class="field-label">Kunci Jawaban</div>
        <div class="correct-answer-field">✓ ${escHtml(correct)}</div>
      </div>
    `}

    <div class="divider"></div>
    ${renderFeedback(content)}
    ${renderFieldGroup('Pembahasan / Hint', content.explanation || content.hint || '—', 'explanation')}
  `;
}

// ============================================================
// RENDER C2 — Membedakan (Pilihan Ganda)
// ============================================================
function renderC2(q) {
  const content = q.content || {};
  const answers = content.answers || [];
  const correct = content.correct || '';
  const optClass = ['opt-a', 'opt-b', 'opt-c', 'opt-d'];
  const optLetter = ['A', 'B', 'C', 'D'];

  const optionsHTML = answers.slice(0, 4).map((ans, i) => {
    const isCorrect = String(ans).trim() === String(correct).trim();
    return `
      <div class="option-card ${optClass[i]} ${isCorrect ? 'correct-answer' : ''}">
        <div class="option-letter">${optLetter[i]}</div>
        <span
          class="option-text-field"
          data-field="answers.${i}"
          ${isEditMode ? 'contenteditable="true"' : ''}
        >${escHtml(ans)}</span>
        ${isCorrect ? '<span class="correct-marker">✓ Kunci</span>' : ''}
      </div>
    `;
  }).join('');

  return `
    ${renderFieldGroup('Instruksi', content.instruction || 'Bedakan penulisan yang benar!', 'instruction', 'instruction-text')}
    ${content.sentence ? renderFieldGroup('Kalimat/Wacana', content.sentence, 'sentence') : ''}
    ${renderFieldGroup('Pertanyaan', content.question || '—', 'question', 'question-text')}

    <div class="field-group">
      <div class="field-label">Pilihan Jawaban</div>
      <div class="options-container">${optionsHTML}</div>
    </div>

    ${isEditMode ? renderFieldGroup('Kunci Jawaban (tulis persis sama dengan salah satu pilihan)', correct, 'correct') : `
      <div class="field-group">
        <div class="field-label">Kunci Jawaban</div>
        <div class="correct-answer-field">✓ ${escHtml(correct)}</div>
      </div>
    `}

    <div class="divider"></div>
    ${renderFeedback(content)}
    ${renderFieldGroup('Pembahasan / Hint', content.explanation || content.hint || '—', 'explanation')}
  `;
}

// ============================================================
// RENDER C3 — Lengkapi Kalimat (Isian Rumpang)
// ============================================================
function renderC3(q) {
  const content = q.content || {};
  const answers = content.answers || [];
  const correct = content.correct || '';
  const optClass = ['opt-a', 'opt-b', 'opt-c', 'opt-d'];
  const optLetter = ['A', 'B', 'C', 'D'];

  const sentenceRaw = content.sentence || content.question || '';
  const sentenceDisplay = sentenceRaw.replace(/\[BLANK\]|\[blank\]|___+/gi, '<span class="blank-pill">...</span>');
  const isQuestionDuplicate = content.question && (content.question.trim() === sentenceRaw.trim());

  const optionsHTML = answers.slice(0, 4).map((ans, i) => {
    const isCorrect = String(ans).trim() === String(correct).trim();
    return `
      <div class="option-card ${optClass[i]} ${isCorrect ? 'correct-answer' : ''}">
        <div class="option-letter">${optLetter[i]}</div>
        <span
          class="option-text-field"
          data-field="answers.${i}"
          ${isEditMode ? 'contenteditable="true"' : ''}
        >${escHtml(ans)}</span>
        ${isCorrect ? '<span class="correct-marker">✓ Kunci</span>' : ''}
      </div>
    `;
  }).join('');

  return `
    ${renderFieldGroup('Instruksi', content.instruction || '—', 'instruction', 'instruction-text')}
    
    <div class="field-group">
      <div class="field-label">Kalimat Rumpang</div>
      ${isEditMode ? `
        <div class="field-value" data-field="sentence" contenteditable="true">${escHtml(sentenceRaw)}</div>
        <div class="edit-hint">Gunakan tanda '[BLANK]' untuk bagian yang kosong.</div>
      ` : `
        <div class="blank-sentence-display">${sentenceDisplay}</div>
      `}
    </div>

    ${!isQuestionDuplicate && content.question ? renderFieldGroup('Pertanyaan / Panduan', content.question, 'question', 'question-text') : ''}

    <div class="field-group">
      <div class="field-label">Pilihan Kata Pengisi</div>
      <div class="options-container">${optionsHTML}</div>
    </div>

    ${isEditMode ? renderFieldGroup('Kunci Jawaban (kata pengisi yang benar)', correct, 'correct') : `
      <div class="field-group">
        <div class="field-label">Kunci Jawaban</div>
        <div class="correct-answer-field">✓ ${escHtml(correct)}</div>
      </div>
    `}

    <div class="divider"></div>
    ${renderFeedback(content)}
    ${renderFieldGroup('Pembahasan / Hint', content.explanation || content.hint || '—', 'explanation')}
  `;
}

// ============================================================
// RENDER C4 — Temukan Kesalahan (Highlight Error)
// ============================================================
function renderC4(q) {
  const content = q.content || {};
  const tokens = content.tokens || (content.sentence ? content.sentence.split(/\s+/) : []);
  const correctIdx = typeof content.correct_token_index === 'number' ? content.correct_token_index : -1;
  const correctWord = content.correct || (correctIdx >= 0 && tokens[correctIdx] ? tokens[correctIdx] : '—');

  const wordsHTML = tokens.map((tok, i) => {
    const isError = i === correctIdx;
    return `
      <span class="sentence-word ${isError ? 'is-error-token' : ''}" data-token-idx="${i}">
        <span>${escHtml(tok)}</span>
        ${isError ? '<span class="token-error-badge">🚨 Kata Salah</span>' : ''}
      </span>
    `;
  }).join('');

  return `
    ${renderFieldGroup('Instruksi', content.instruction || '—', 'instruction', 'instruction-text')}
    ${renderFieldGroup('Pertanyaan', content.question || '—', 'question', 'question-text')}

    <div class="field-group">
      <div class="field-label">Kalimat Soal (Pemain menyentuh salah satu kata untuk menandai kesalahan)</div>
      <div class="sentence-flow-card">${wordsHTML || '<div class="no-data">Tidak ada kata di dalam kalimat</div>'}</div>
      ${isEditMode ? '<div class="edit-hint">💡 Klik salah satu kata pada kalimat di atas untuk memindahkan penanda kata yang salah (kunci jawaban).</div>' : ''}
    </div>

    ${isEditMode ? `
      <input type="hidden" id="c4_correct_idx" value="${correctIdx}">
      ${renderFieldGroup('Daftar Kata Lengkap (pisahkan dengan spasi)', tokens.join(' '), 'c4_tokens_raw')}
      ${renderFieldGroup('Kata yang Salah Eja (Kunci)', correctWord, 'correct')}
    ` : `
      <div class="field-group">
        <div class="field-label">Kata yang Salah (Kunci Jawaban)</div>
        <div class="correct-answer-field" style="background:#FEF08A;color:#854D0E;border-color:#EAB308;">
          🚨 Kata #${correctIdx >= 0 ? correctIdx + 1 : '—'}: "${escHtml(correctWord)}"
        </div>
      </div>
    `}

    <div class="divider"></div>
    ${renderFeedback(content)}
    ${renderFieldGroup('Pembahasan & Perbaikan Ejaan', content.explanation || content.hint || '—', 'explanation')}
  `;
}

// ============================================================
// RENDER C5 — Pilih Versi Terbaik
// ============================================================
function renderC5(q) {
  const content = q.content || {};
  const answers = content.answers || [];
  const correct = content.correct || '';
  const optClass = ['opt-a', 'opt-b', 'opt-c', 'opt-d'];
  const optLetter = ['A', 'B', 'C', 'D'];

  const optionsHTML = answers.map((ans, i) => {
    const isCorrect = ans.trim() === correct.trim();
    return `
      <div class="option-card ${optClass[i % 4]} ${isCorrect ? 'correct-answer' : ''}" style="min-height:56px;">
        <div class="option-letter">${optLetter[i] || (i + 1)}</div>
        <span
          class="option-text-field"
          data-field="answers.${i}"
          ${isEditMode ? 'contenteditable="true"' : ''}
          style="font-size:14px;line-height:1.5;"
        >${escHtml(ans)}</span>
        ${isCorrect ? '<span class="correct-marker">✓ Kalimat Terbaik</span>' : ''}
      </div>
    `;
  }).join('');

  return `
    ${renderFieldGroup('Instruksi', content.instruction || '—', 'instruction', 'instruction-text')}
    ${renderFieldGroup('Pertanyaan', content.question || '—', 'question', 'question-text')}

    <div class="field-group">
      <div class="field-label">Opsi Alternatif Kalimat</div>
      <div class="options-container">${optionsHTML}</div>
    </div>

    ${isEditMode ? renderFieldGroup('Versi Kalimat Terbaik (Kunci Jawaban)', correct, 'correct') : `
      <div class="field-group">
        <div class="field-label">Versi Kalimat Terbaik</div>
        <div class="correct-answer-field">✓ ${escHtml(correct)}</div>
      </div>
    `}

    <div class="divider"></div>
    ${renderFeedback(content)}
    ${renderFieldGroup('Pembahasan Ejaan', content.explanation || content.hint || '—', 'explanation')}
  `;
}

// ============================================================
// RENDER C6 — Susun Kalimat Baku (Construct Tokens)
// ============================================================
function renderC6(q) {
  const content = q.content || {};
  const wordPool = content.word_pool || [];
  const correct = content.correct || '';

  const poolChipsHTML = wordPool.map((word, i) => `
    <div class="pool-chip">
      <span class="pool-chip-index">${i + 1}</span>
      <span>${escHtml(word)}</span>
    </div>
  `).join('');

  // Adaptif: Gunakan | jika ada koma di dalam kata, jika tidak biarkan pakai koma agar nyaman.
  const hasCommaInsideWord = wordPool.some(w => w.includes(','));
  const joinChar = hasCommaInsideWord ? ' | ' : ', ';
  const labelHint = hasCommaInsideWord 
    ? 'Ubah Keping Kata (pisahkan HANYA dengan garis lurus | )' 
    : 'Ubah Keping Kata (pisahkan dengan koma. ATAU gunakan garis lurus | jika ingin menempelkan koma pada kata)';

  return `
    ${renderFieldGroup('Instruksi', content.instruction || '—', 'instruction', 'instruction-text')}
    ${renderFieldGroup('Pertanyaan / Perintah', content.question || '—', 'question', 'question-text')}

    <div class="field-group">
      <div class="field-label">Kepingan Kata Acak (Word Pool)</div>
      <div class="word-pool-container">${poolChipsHTML || '<div class="no-data">Tidak ada kepingan kata</div>'}</div>
      ${isEditMode ? renderFieldGroup(labelHint, wordPool.join(joinChar), 'c6_word_pool_raw') : ''}
    </div>

    ${isEditMode ? renderFieldGroup('Target Susunan Kalimat Baku (Kunci Jawaban)', correct, 'correct') : `
      <div class="field-group">
        <div class="field-label">Target Susunan Kalimat Baku (Kunci Jawaban)</div>
        <div class="correct-answer-field">✓ ${escHtml(correct)}</div>
      </div>
    `}

    <div class="divider"></div>
    ${renderFeedback(content)}
    ${renderFieldGroup('Pembahasan & Kaidah', content.explanation || content.hint || '—', 'explanation')}
  `;
}

// ============================================================
// HELPERS: Render field dan feedback
// ============================================================
function renderFieldGroup(label, value, fieldKey, extraClass = '') {
  return `
    <div class="field-group">
      <div class="field-label">${label}</div>
      <div
        class="field-value ${extraClass}"
        data-field="${fieldKey}"
        ${isEditMode ? 'contenteditable="true"' : ''}
      >${escHtml(value)}</div>
    </div>
  `;
}

function renderFeedback(content) {
  const fb = (content && typeof content.feedback === 'object' && content.feedback !== null) ? content.feedback : {};

  const fbCorrect = fb.correct || content.feedback_correct || content.feedbackCorrect || '';
  const fbLv1 = fb.incorrect_lvl1 || fb.lv1 || content.feedback_lv1 || content.feedback_lvl1 || content.feedbackLv1 || '';
  const fbLv2 = fb.incorrect_lvl2 || fb.lv2 || content.feedback_lv2 || content.feedback_lvl2 || content.feedbackLv2 || '';
  const fbLv3 = fb.incorrect_lvl3 || fb.lv3 || content.feedback_lv3 || content.feedback_lvl3 || content.feedbackLv3 || '';

  const items = [
    { badge: 'correct', label: 'Feedback Benar', field: 'feedback.correct', value: fbCorrect || '—' },
    { badge: 'lv1', label: 'Feedback Salah (Percobaan 1)', field: 'feedback.incorrect_lvl1', value: fbLv1 || '—' },
    { badge: 'lv2', label: 'Feedback Salah (Percobaan 2)', field: 'feedback.incorrect_lvl2', value: fbLv2 || '—' },
    { badge: 'lv3', label: 'Feedback Salah (Percobaan 3)', field: 'feedback.incorrect_lvl3', value: fbLv3 || '—' },
  ];

  return `
    <div class="feedback-section">
      <div class="feedback-title">Feedback</div>
      ${items.map(item => `
        <div class="feedback-item">
          <span class="feedback-badge ${item.badge}">${item.label}</span>
          <div
            class="field-value"
            style="margin-bottom:0;flex:1;"
            data-field="${item.field}"
            ${isEditMode ? 'contenteditable="true"' : ''}
          >${escHtml(item.value)}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ============================================================
// EDIT MODE TOGGLE
// ============================================================
function toggleEditMode() {
  isEditMode = !isEditMode;
  renderPreview();
}

// ============================================================
// SAVE QUESTION → Firestore
// ============================================================
async function saveQuestion() {
  try {
    showLoading();
    const body = document.getElementById('gameCardBody');
    const updatedContent = JSON.parse(JSON.stringify(selectedQuestion.content || {}));
    const mechanic = getQuestionMechanic(selectedQuestion);

    // Kumpulkan semua field yang diedit
    body.querySelectorAll('[data-field][contenteditable="true"]').forEach(el => {
      const field = el.dataset.field;
      const value = el.innerText.trim();

      if (field.startsWith('answers.')) {
        const idx = parseInt(field.split('.')[1]);
        if (!Array.isArray(updatedContent.answers)) updatedContent.answers = [];
        updatedContent.answers[idx] = value;
      } else if (field.startsWith('feedback.')) {
        const key = field.split('.')[1];
        if (!updatedContent.feedback || typeof updatedContent.feedback !== 'object') {
          updatedContent.feedback = {};
        }
        const cleanVal = value === '—' ? '' : value;
        updatedContent.feedback[key] = cleanVal;
        if (key === 'correct') {
          updatedContent.feedback_correct = cleanVal;
        } else if (key === 'incorrect_lvl1') {
          updatedContent.feedback_lv1 = cleanVal;
        } else if (key === 'incorrect_lvl2') {
          updatedContent.feedback_lv2 = cleanVal;
        } else if (key === 'incorrect_lvl3') {
          updatedContent.feedback_lv3 = cleanVal;
        }
      } else if (field === 'c4_tokens_raw') {
        updatedContent.tokens = value.split(/\s+/).filter(Boolean);
      } else if (field === 'c6_word_pool_raw') {
        // Cek adaptif: Jika user mengetikkan |, potong dengan |. Jika tidak, potong dengan koma seperti biasa.
        if (value.includes('|')) {
          updatedContent.word_pool = value.split(/\|+/).map(s => s.trim()).filter(Boolean);
        } else {
          updatedContent.word_pool = value.split(/[,]+/).map(s => s.trim()).filter(Boolean);
        }
      } else {
        updatedContent[field] = value === '—' ? '' : value;
        // Salin correct ke correct_sentence khusus untuk C6 agar sinkron dengan aplikasi mobile
        if (field === 'correct' && mechanic === 'construct_tokens') {
          updatedContent.correct_sentence = value === '—' ? '' : value;
        }
      }
    });

    // Khusus True/False (C1 2 pilihan): ambil nilai radio kunci jawaban
    if (mechanic === 'true_false') {
      const tfRadio = body.querySelector('input[name="tf_correct"]:checked');
      if (tfRadio) {
        if (!Array.isArray(updatedContent.answers) || updatedContent.answers.length < 2) {
          updatedContent.answers = ['Benar', 'Salah'];
        }
        const val = tfRadio.value;
        if (val === '1' || val === 'SALAH') {
          updatedContent.correct = updatedContent.answers[1] || 'Salah';
        } else {
          updatedContent.correct = updatedContent.answers[0] || 'Benar';
        }
      }
    }

    // Khusus Highlight Error: ambil correct_token_index
    if (mechanic === 'highlight_error') {
      const c4IdxInput = document.getElementById('c4_correct_idx');
      if (c4IdxInput && c4IdxInput.value !== '') {
        const idx = Number(c4IdxInput.value);
        if (idx >= 0) {
          updatedContent.correct_token_index = idx;
          if (Array.isArray(updatedContent.tokens) && updatedContent.tokens[idx]) {
            updatedContent.correct = updatedContent.tokens[idx];
          }
        }
      }
    }

    // Update soal di array lokal
    const updatedQuestion = { ...selectedQuestion, content: updatedContent };
    soalArray[selectedIndex] = updatedQuestion;
    selectedQuestion = updatedQuestion;

    // Simpan ke Firestore
    await db.collection('question_bank').doc(submoduleId).set({
      soal: soalArray,
      submodule_id: submoduleId,
      updated_at: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    isEditMode = false;
    renderPreview();
    renderQuestionList();
    showToast('✅ Perubahan berhasil disimpan ke Firestore!', 'success');

  } catch (e) {
    console.error('[Review] Save question error:', e);
    showToast('❌ Gagal menyimpan. Pastikan Firestore rules sudah diupdate.', 'error');
  } finally {
    hideLoading();
  }
}

// ============================================================
// SAVE REVIEW STATUS → review_soal collection
// ============================================================
async function saveReviewStatus(status) {
  try {
    const notes = document.getElementById('reviewNotes')?.value?.trim() || '';

    await db.collection('review_soal').doc(selectedQuestion.id).set({
      status,
      submodule_id: submoduleId,
      reviewed_by: currentUser.username,
      reviewed_at: firebase.firestore.FieldValue.serverTimestamp(),
      notes,
    }, { merge: true });

    reviewData[selectedQuestion.id] = {
      status,
      submodule_id: submoduleId,
      reviewed_by: currentUser.username,
      notes,
    };

    renderPreview();
    renderQuestionList();
    showToast(
      status === 'approved' ? '✅ Soal disetujui!' : '🔄 Ditandai Perlu Revisi!',
      status === 'approved' ? 'success' : 'info'
    );
  } catch (e) {
    console.error('[Review] Save status error:', e);
    showToast('❌ Gagal menyimpan status review.', 'error');
  }
}

// ============================================================
// DELETE QUESTION LOGIC
// ============================================================
function promptDeleteQuestion() {
  if (!selectedQuestion) return;
  const modal = document.getElementById('deleteConfirmModal');
  const title = document.getElementById('deleteConfirmTitle');
  const desc = document.getElementById('deleteConfirmDesc');

  title.textContent = `Hapus Soal "${selectedQuestion.id}"?`;
  desc.textContent = `Apakah Anda yakin ingin menghapus soal ini dari submodul ${submoduleId}? Soal akan dihapus permanen dari database Firestore.`;

  modal.classList.add('show');
}

async function deleteQuestion() {
  if (!selectedQuestion) return;
  const qId = selectedQuestion.id;

  try {
    showLoading();

    // Hapus dari array lokal
    soalArray = soalArray.filter(q => q.id !== qId);

    // Simpan array terbaru ke Firestore question_bank
    await db.collection('question_bank').doc(submoduleId).set({
      soal: soalArray,
      submodule_id: submoduleId,
      updated_at: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    // Hapus data review terkait jika ada
    try {
      await db.collection('review_soal').doc(qId).delete();
    } catch (e) {
      console.warn('[Review] Delete review doc warning:', e);
    }
    delete reviewData[qId];

    // Tutup modal konfirmasi
    document.getElementById('deleteConfirmModal').classList.remove('show');

    // Pilih soal tetangga
    if (soalArray.length > 0) {
      const nextIdx = Math.min(selectedIndex, soalArray.length - 1);
      selectedQuestion = soalArray[nextIdx];
      selectedIndex = nextIdx;
    } else {
      selectedQuestion = null;
      selectedIndex = -1;
    }

    renderQuestionList();
    renderPreview();
    showToast(`🗑️ Soal "${qId}" berhasil dihapus dari database!`, 'success');

  } catch (e) {
    console.error('[Review] Delete question error:', e);
    showToast('❌ Gagal menghapus soal. Pastikan koneksi dan hak akses Firestore aktif.', 'error');
  } finally {
    hideLoading();
  }
}

// Pasang listener modal hapus
document.getElementById('btnCancelDelete')?.addEventListener('click', () => {
  document.getElementById('deleteConfirmModal').classList.remove('show');
});
document.getElementById('btnConfirmDelete')?.addEventListener('click', deleteQuestion);

// ============================================================
// ADD NEW QUESTION MODAL LOGIC
// ============================================================
function setupAddQuestionModal() {
  const modal = document.getElementById('addQuestionModal');
  const btnOpen = document.getElementById('btnOpenAddModal');
  const btnClose = document.getElementById('btnCloseAddModal');
  const btnCancel = document.getElementById('btnCancelAdd');
  const btnSubmit = document.getElementById('btnSubmitAdd');
  const bloomSelect = document.getElementById('addBloomType');

  if (btnOpen) {
    btnOpen.addEventListener('click', () => {
      resetAddForm();
      modal.classList.add('show');
    });
  }

  if (btnClose) btnClose.addEventListener('click', () => modal.classList.remove('show'));
  if (btnCancel) btnCancel.addEventListener('click', () => modal.classList.remove('show'));

  if (bloomSelect) {
    bloomSelect.addEventListener('change', () => {
      onBloomTypeChange();
    });
  }

  if (btnSubmit) {
    btnSubmit.addEventListener('click', submitNewQuestion);
  }
}

function suggestNewSoalId(bloomLevel) {
  const prefix = SUBMODULE_PREFIX_MAP[submoduleId] || `sm${(submoduleId || '').slice(-2)}`;

  // Cari nomor urut terbesar dari soal yang sudah ada dengan bloom level ini
  let maxNum = 0;
  soalArray.forEach(q => {
    if (getBloomLevel(q) === bloomLevel) {
      const match = (q.id || '').match(/_(\d+)_c/i);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
  });

  const count = soalArray.filter(q => getBloomLevel(q) === bloomLevel).length;
  const nextNum = Math.max(maxNum, count) + 1;
  return `${prefix}_${nextNum}_c${bloomLevel}`;
}

function getDefaultInstruction(bloom, mechanic) {
  const map = {
    1: 'Identifikasi penulisan yang benar!',
    2: 'Bedakan penulisan yang benar!',
    3: 'Tentukan kata yang tepat!',
    4: 'Deteksi kata yang salah!',
    5: 'Nilai kalimat yang tepat!',
    6: 'Kombinasikan potongan kata!',
  };
  return map[bloom] || 'Kerjakan soal berikut dengan teliti!';
}

function resetAddForm() {
  const bloomSelect = document.getElementById('addBloomType');
  bloomSelect.value = 'true_false:1';
  document.getElementById('addExplanation').value = '';
  document.getElementById('addFeedbackCorrect').value = 'Jawaban Anda Benar!';
  document.getElementById('addFeedbackLv1').value = '';
  document.getElementById('addFeedbackLv2').value = '';
  document.getElementById('addFeedbackLv3').value = '';

  onBloomTypeChange();
}

function onBloomTypeChange() {
  const [type, bloomStr] = document.getElementById('addBloomType').value.split(':');
  const bloom = Number(bloomStr);
  const difficulty = getDifficultyByBloom(bloom);

  const diffLabel = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
  const diffDisplay = document.getElementById('addDifficultyDisplay');
  const diffInput = document.getElementById('addDifficulty');
  if (diffDisplay) diffDisplay.value = diffLabel;
  if (diffInput) diffInput.value = difficulty;

  document.getElementById('addSoalId').value = suggestNewSoalId(bloom);
  document.getElementById('addInstruction').value = getDefaultInstruction(bloom, type);

  renderAddDynamicFields(type);
}

function renderAddDynamicFields(type) {
  const container = document.getElementById('addDynamicFields');

  if (type === 'quiz-mc') {
    container.innerHTML = `
      <div class="modal-form-group">
        <label class="modal-label">Teks Pertanyaan / Soal</label>
        <textarea id="addField_question" class="modal-textarea" placeholder="Tuliskan pertanyaan pilihan ganda di sini..."></textarea>
      </div>
      <div class="modal-grid-2">
        <div class="modal-form-group"><label class="modal-label">Pilihan (A)</label><input type="text" id="addField_opt0" class="modal-input" placeholder="Opsi A"></div>
        <div class="modal-form-group"><label class="modal-label">Pilihan (B)</label><input type="text" id="addField_opt1" class="modal-input" placeholder="Opsi B"></div>
        <div class="modal-form-group"><label class="modal-label">Pilihan (C)</label><input type="text" id="addField_opt2" class="modal-input" placeholder="Opsi C"></div>
        <div class="modal-form-group"><label class="modal-label">Pilihan (D)</label><input type="text" id="addField_opt3" class="modal-input" placeholder="Opsi D"></div>
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Kunci Jawaban yang Benar</label>
        <select id="addField_correctOpt" class="modal-select">
          <option value="0">Pilihan (A)</option>
          <option value="1">Pilihan (B)</option>
          <option value="2">Pilihan (C)</option>
          <option value="3">Pilihan (D)</option>
        </select>
      </div>
    `;
  } else if (type === 'true_false') {
    container.innerHTML = `
      <div class="modal-form-group">
        <label class="modal-label">Teks Pertanyaan / Pernyataan Soal</label>
        <textarea id="addField_question" class="modal-textarea" placeholder="contoh: Bagaimana penulisan kata depan di yang tepat?"></textarea>
      </div>
      <div class="modal-grid-2">
        <div class="modal-form-group">
          <label class="modal-label">Pilihan A <span style="color:var(--text-muted);font-weight:400;">(default: Benar)</span></label>
          <input type="text" id="addField_tf_opt0" class="modal-input" value="Benar" placeholder="contoh: Dipisahkan dari kata yang mengikutinya">
        </div>
        <div class="modal-form-group">
          <label class="modal-label">Pilihan B <span style="color:var(--text-muted);font-weight:400;">(default: Salah)</span></label>
          <input type="text" id="addField_tf_opt1" class="modal-input" value="Salah" placeholder="contoh: Disatukan dari kata yang mengikutinya">
        </div>
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Kunci Jawaban yang Benar</label>
        <select id="addField_tf_correctOpt" class="modal-select">
          <option value="0">Pilihan A</option>
          <option value="1">Pilihan B</option>
        </select>
      </div>
    `;
  } else if (type === 'fill_blank') {
    container.innerHTML = `
      <div class="modal-form-group">
        <label class="modal-label">Kalimat Rumpang (Wajib sertakan [BLANK] untuk bagian yang kosong)</label>
        <textarea id="addField_sentence" class="modal-textarea" placeholder="contoh: Ibu membeli obat di [BLANK] kemarin sore."></textarea>
      </div>
      <div class="modal-grid-2">
        <div class="modal-form-group"><label class="modal-label">Pilihan (A)</label><input type="text" id="addField_opt0" class="modal-input" placeholder="Opsi A (misal: apotek)"></div>
        <div class="modal-form-group"><label class="modal-label">Pilihan (B)</label><input type="text" id="addField_opt1" class="modal-input" placeholder="Opsi B (misal: apotik)"></div>
        <div class="modal-form-group"><label class="modal-label">Pilihan (C)</label><input type="text" id="addField_opt2" class="modal-input" placeholder="Opsi C (misal: apoteker)"></div>
        <div class="modal-form-group"><label class="modal-label">Pilihan (D)</label><input type="text" id="addField_opt3" class="modal-input" placeholder="Opsi D (misal: optik)"></div>
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Kunci Jawaban</label>
        <select id="addField_correctOpt" class="modal-select">
          <option value="0">Pilihan (A)</option>
          <option value="1">Pilihan (B)</option>
          <option value="2">Pilihan (C)</option>
          <option value="3">Pilihan (D)</option>
        </select>
      </div>
    `;
  } else if (type === 'highlight_error') {
    container.innerHTML = `
      <div class="modal-form-group">
        <label class="modal-label">Pertanyaan / Pengantar</label>
        <input type="text" id="addField_question" class="modal-input" value="Temukan kata yang penulisan ejaannya salah pada kalimat berikut:">
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Kalimat Utuh Soal (akan otomatis dipecah menjadi kata-kata)</label>
        <textarea id="addField_sentence" class="modal-textarea" placeholder="contoh: Mereka sedang mengantri di depan apotek."></textarea>
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Kata yang Salah Eja (Kunci Jawaban)</label>
        <input type="text" id="addField_correctWord" class="modal-input" placeholder="contoh: mengantri">
        <div class="modal-hint">Pastikan kata ini persis sama dengan salah satu kata di dalam kalimat di atas.</div>
      </div>
    `;
  } else if (type === 'choose_best') {
    container.innerHTML = `
      <div class="modal-form-group">
        <label class="modal-label">Pertanyaan / Pengantar</label>
        <input type="text" id="addField_question" class="modal-input" value="Pilihlah versi perbaikan kalimat yang paling efektif dan baku:">
      </div>
      <div class="modal-form-group"><label class="modal-label">Versi Kalimat (A)</label><textarea id="addField_opt0" class="modal-textarea" placeholder="Tuliskan variasi kalimat A..."></textarea></div>
      <div class="modal-form-group"><label class="modal-label">Versi Kalimat (B)</label><textarea id="addField_opt1" class="modal-textarea" placeholder="Tuliskan variasi kalimat B..."></textarea></div>
      <div class="modal-form-group"><label class="modal-label">Versi Kalimat (C)</label><textarea id="addField_opt2" class="modal-textarea" placeholder="Tuliskan variasi kalimat C..."></textarea></div>
      <div class="modal-form-group"><label class="modal-label">Versi Kalimat (D)</label><textarea id="addField_opt3" class="modal-textarea" placeholder="Tuliskan variasi kalimat D..."></textarea></div>
      <div class="modal-form-group">
        <label class="modal-label">Kunci Jawaban (Versi Terbaik)</label>
        <select id="addField_correctOpt" class="modal-select">
          <option value="0">Versi Kalimat (A)</option>
          <option value="1">Versi Kalimat (B)</option>
          <option value="2">Versi Kalimat (C)</option>
          <option value="3">Versi Kalimat (D)</option>
        </select>
      </div>
    `;
  } else if (type === 'construct_tokens') {
    container.innerHTML = `
      <div class="modal-form-group">
        <label class="modal-label">Pertanyaan / Pengantar</label>
        <input type="text" id="addField_question" class="modal-input" value="Susunlah kepingan kata berikut menjadi kalimat baku yang tepat:">
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Kepingan Kata Acak (Word Pool — pisahkan dengan koma)</label>
        <input type="text" id="addField_wordPool" class="modal-input" placeholder="contoh: ke, apotek, ibu, pergi, membeli, obat">
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Target Kalimat Baku (Kunci Jawaban)</label>
        <textarea id="addField_correctSentence" class="modal-textarea" placeholder="contoh: Ibu pergi ke apotek membeli obat."></textarea>
      </div>
    `;
  }
}

async function submitNewQuestion() {
  try {
    const [type, bloomStr] = document.getElementById('addBloomType').value.split(':');
    const bloom = Number(bloomStr);
    const difficulty = document.getElementById('addDifficulty')?.value || getDifficultyByBloom(bloom);
    let soalId = document.getElementById('addSoalId').value.trim() || suggestNewSoalId(bloom);
    const instruction = document.getElementById('addInstruction').value.trim() || getDefaultInstruction(bloom, type);
    const explanation = document.getElementById('addExplanation').value.trim();
    const fbCorrect = document.getElementById('addFeedbackCorrect').value.trim();
    const fbLv1 = document.getElementById('addFeedbackLv1').value.trim();
    const fbLv2 = document.getElementById('addFeedbackLv2').value.trim();
    const fbLv3 = document.getElementById('addFeedbackLv3').value.trim();

    // Kumpulkan seluruh field yang belum diisi
    const missingFields = [];

    if (!soalId) missingFields.push('ID Soal');
    if (!instruction) missingFields.push('Instruksi Pengerjaan');
    if (!explanation) missingFields.push('Petunjuk (hint)');
    if (!fbCorrect) missingFields.push('Feedback Benar');
    if (!fbLv1) missingFields.push('Feedback Salah Level 1 (Petunjuk Awal)');
    if (!fbLv2) missingFields.push('Feedback Salah Level 2 (Petunjuk Lanjutan)');
    if (!fbLv3) missingFields.push('Feedback Salah Level 3 (Kunci Jawaban & Kaidah)');

    // Cek duplikasi ID
    if (soalArray.some(q => q.id === soalId)) {
      alert(`⚠️ ID soal "${soalId}" sudah digunakan dalam submodul ini. Sistem akan meregenerasi ID baru.`);
      document.getElementById('addSoalId').value = suggestNewSoalId(bloom);
      return;
    }

    const content = {
      instruction,
      explanation,
      hint: explanation, // kompatibilitas untuk quiz engine / schema
      feedback: {
        correct: fbCorrect,
        incorrect_lvl1: fbLv1,
        incorrect_lvl2: fbLv2,
        incorrect_lvl3: fbLv3,
        hint: explanation
      },
      feedback_correct: fbCorrect,
      feedback_lv1: fbLv1,
      feedback_lv2: fbLv2,
      feedback_lv3: fbLv3,
    };

    if (type === 'quiz-mc') {
      const qText = document.getElementById('addField_question')?.value?.trim() || '';
      const optA = document.getElementById('addField_opt0')?.value?.trim() || '';
      const optB = document.getElementById('addField_opt1')?.value?.trim() || '';
      const optC = document.getElementById('addField_opt2')?.value?.trim() || '';
      const optD = document.getElementById('addField_opt3')?.value?.trim() || '';
      const correctIdx = parseInt(document.getElementById('addField_correctOpt')?.value || '0');

      if (!qText) missingFields.push('Teks Pertanyaan / Soal');
      if (!optA) missingFields.push('Pilihan (A)');
      if (!optB) missingFields.push('Pilihan (B)');
      if (!optC) missingFields.push('Pilihan (C)');
      if (!optD) missingFields.push('Pilihan (D)');

      const answers = [optA, optB, optC, optD].filter(Boolean);
      content.question = qText;
      content.answers = answers;
      content.correct = answers[correctIdx] || answers[0] || '';

    } else if (type === 'true_false') {
      const qText = document.getElementById('addField_question')?.value?.trim() || '';
      const optA = document.getElementById('addField_tf_opt0')?.value?.trim() || 'Benar';
      const optB = document.getElementById('addField_tf_opt1')?.value?.trim() || 'Salah';
      const correctIdx = document.getElementById('addField_tf_correctOpt')?.value || '0';

      if (!qText) missingFields.push('Teks Pertanyaan / Pernyataan Soal');
      if (!optA) missingFields.push('Pilihan (A)');
      if (!optB) missingFields.push('Pilihan (B)');

      content.question = qText;
      content.answers = [optA, optB];
      content.correct = correctIdx === '1' ? optB : optA;

    } else if (type === 'fill_blank') {
      const qText = 'Lengkapilah bagian rumpang berikut:';
      const sentenceText = document.getElementById('addField_sentence')?.value?.trim() || '';
      const optA = document.getElementById('addField_opt0')?.value?.trim() || '';
      const optB = document.getElementById('addField_opt1')?.value?.trim() || '';
      const optC = document.getElementById('addField_opt2')?.value?.trim() || '';
      const optD = document.getElementById('addField_opt3')?.value?.trim() || '';
      const correctIdx = parseInt(document.getElementById('addField_correctOpt')?.value || '0');

      if (!sentenceText) {
        missingFields.push('Kalimat Rumpang');
      } else if (!sentenceText.includes('[BLANK]')) {
        missingFields.push('Kalimat Rumpang (Wajib sertakan token "[BLANK]")');
      }
      if (!optA) missingFields.push('Pilihan (A)');
      if (!optB) missingFields.push('Pilihan (B)');
      if (!optC) missingFields.push('Pilihan (C)');
      if (!optD) missingFields.push('Pilihan (D)');

      const answers = [optA, optB, optC, optD].filter(Boolean);
      content.sentence = sentenceText;
      content.question = qText;
      content.answers = answers;
      content.correct = answers[correctIdx] || answers[0] || '';

    } else if (type === 'highlight_error') {
      const qText = document.getElementById('addField_question')?.value?.trim() || 'Temukan kata yang penulisan ejaannya salah:';
      const sentence = document.getElementById('addField_sentence')?.value?.trim() || '';
      const correctWord = document.getElementById('addField_correctWord')?.value?.trim() || '';

      if (!qText) missingFields.push('Pertanyaan / Pengantar');
      if (!sentence) missingFields.push('Kalimat Utuh Soal');
      if (!correctWord) missingFields.push('Kata yang Salah Eja (Kunci Jawaban)');

      if (sentence && correctWord) {
        const tokens = sentence.split(/\s+/).filter(Boolean);
        const correctIdx = tokens.findIndex(t => t.toLowerCase().replace(/[.,!?;:()"]/g, '') === correctWord.toLowerCase().replace(/[.,!?;:()"]/g, ''));
        if (correctIdx === -1) {
          missingFields.push(`Kata Kunci "${correctWord}" tidak ditemukan di dalam Kalimat Utuh Soal`);
        }

        content.question = qText;
        content.sentence = sentence;
        content.tokens = tokens;
        content.correct = correctWord;
        content.correct_token_index = correctIdx >= 0 ? correctIdx : 0;
      }

    } else if (type === 'choose_best') {
      const qText = document.getElementById('addField_question')?.value?.trim() || 'Pilihlah versi perbaikan kalimat yang paling efektif dan baku:';
      const optA = document.getElementById('addField_opt0')?.value?.trim() || '';
      const optB = document.getElementById('addField_opt1')?.value?.trim() || '';
      const optC = document.getElementById('addField_opt2')?.value?.trim() || '';
      const optD = document.getElementById('addField_opt3')?.value?.trim() || '';
      const correctIdx = parseInt(document.getElementById('addField_correctOpt')?.value || '0');

      if (!qText) missingFields.push('Pertanyaan / Pengantar');
      if (!optA) missingFields.push('Versi Kalimat (A)');
      if (!optB) missingFields.push('Versi Kalimat (B)');
      if (!optC) missingFields.push('Versi Kalimat (C)');
      if (!optD) missingFields.push('Versi Kalimat (D)');

      const answers = [optA, optB, optC, optD].filter(Boolean);
      content.question = qText;
      content.answers = answers;
      content.correct = answers[correctIdx] || answers[0] || '';

    } else if (type === 'construct_tokens') {
      const qText = document.getElementById('addField_question')?.value?.trim() || 'Susunlah kepingan kata berikut:';
      const poolRaw = document.getElementById('addField_wordPool')?.value?.trim() || '';
      const targetSent = document.getElementById('addField_correctSentence')?.value?.trim() || '';

      if (!qText) missingFields.push('Pertanyaan / Pengantar');
      if (!poolRaw) missingFields.push('Kepingan Kata Acak (Word Pool)');
      if (!targetSent) missingFields.push('Target Kalimat Baku (Kunci Jawaban)');

      content.question = qText;
      content.word_pool = poolRaw.split(/[,]+/).map(s => s.trim()).filter(Boolean);
      content.correct = targetSent;
      content.sentence = targetSent;
    }

    // Jika ada field yang belum diisi, tampilkan alert dan batalkan simpan
    if (missingFields.length > 0) {
      alert(`⚠️ Mohon lengkapi seluruh field berikut sebelum menyimpan:\n\n• ` + missingFields.join('\n• '));
      return;
    }

    const newQuestion = {
      id: soalId,
      type: type,
      bloom_level: bloom,
      difficulty: difficulty,
      content: content,
    };

    showLoading();

    // Tambah ke array
    soalArray.push(newQuestion);

    // Simpan ke Firestore question_bank (set with merge agar membuat doc baru jika belum ada)
    await db.collection('question_bank').doc(submoduleId).set({
      soal: soalArray,
      submodule_id: submoduleId,
      updated_at: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    // Tutup modal
    document.getElementById('addQuestionModal').classList.remove('show');

    // Pilih soal yang baru dibuat
    selectedIndex = soalArray.length - 1;
    selectedQuestion = newQuestion;

    renderQuestionList();
    renderPreview();
    showToast(`✨ Soal baru "${soalId}" berhasil ditambahkan!`, 'success');

  } catch (e) {
    console.error('[Review] Add question error:', e);
    showToast('❌ Gagal menambahkan soal ke Firestore.', 'error');
  } finally {
    hideLoading();
  }
}

// ============================================================
// FILTER TABS (Bloom C1-C6 & Status)
// ============================================================
document.querySelectorAll('.bloom-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    currentBloomFilter = tab.dataset.bloom;
    document.querySelectorAll('.bloom-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    renderQuestionList();
  });
});

document.querySelectorAll('.status-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    currentStatusFilter = tab.dataset.status;
    document.querySelectorAll('.status-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    renderQuestionList();
  });
});

// ============================================================
// UTILS
// ============================================================
function showLoading() { document.getElementById('loadingOverlay').style.display = 'flex'; }
function hideLoading() { document.getElementById('loadingOverlay').style.display = 'none'; }

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3500);
}

// ============================================================
// START
// ============================================================
setupAddQuestionModal();
init();

