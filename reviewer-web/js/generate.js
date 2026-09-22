// ============================================================
// Generator Tes Awal & Tes Akhir per Modul — Jago EYD Reviewer
// ============================================================
// Memilih 1 soal per level kesulitan (C1/C2, C3/C4, C5/C6) per submodul
// dan menyimpannya ke question_bank/{pretestId} / question_bank/{posttestId}
// ============================================================

const currentUser = requireAuth();
if (currentUser) document.getElementById('welcomeText').textContent = `👋 ${currentUser.name}`;

// ============================================================
// KONFIGURASI BAGIAN & SUBMODUL
// ============================================================
const BAGIAN_CONFIG = {
  b1: {
    label: 'Bagian 1: Ejaan',
    pretestId: '74552',
    posttestId: '74553',
    // Modul 1: 4 submodul x 5 soal = 20 soal
    target: { mudah: 1, sedang: 2, sulit: 2 },
    submodules: [
      { id: '74130', name: 'Pemakaian Huruf Kapital dan Huruf Miring' },
      { id: '74131', name: 'Penulisan Kata' },
      { id: '74132', name: 'Penulisan Unsur Serapan (Baku & Tidak Baku)' },
      { id: '74133', name: 'Pemakaian Tanda Baca' },
    ],
  },
  b2: {
    label: 'Bagian 2: Tata Kata',
    pretestId: '166630',
    posttestId: '166631',
    // Modul 2: 2 submodul x 10 soal = 20 soal
    target: { mudah: 3, sedang: 4, sulit: 3 },
    submodules: [
      { id: '74134', name: 'Pembentukan Kata' },
      { id: '74135', name: 'Pemakaian Pembentukan Kata dalam Kalimat' },
    ],
  },
  b3: {
    label: 'Bagian 3: Tata Kalimat',
    pretestId: '166628',
    posttestId: '166629',
    // Modul 3: 9 submodul x 3 soal = 27 soal
    target: { mudah: 1, sedang: 1, sulit: 1 },
    submodules: [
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
  },
};

// Kelompok level Bloom berdasarkan kesulitan
const BLOOM_GROUPS = {
  mudah:  [1, 2], // C1, C2
  sedang: [3, 4], // C3, C4
  sulit:  [5, 6], // C5, C6
};

// State: soal per submodul & review status
const bankData   = {};  // { submoduleId: [soal] }
const reviewData = {};  // { questionId: { status, ... } }

// ============================================================
// HELPER: Ambil level Bloom dari soal
// ============================================================
function getBloomLevel(q) {
  if (q.bloom_level) return Number(q.bloom_level);
  if (q.id && q.id.includes('_c')) {
    const match = q.id.match(/_c([1-6])/i);
    if (match) return Number(match[1]);
  }
  // Fallback berdasarkan tipe
  const t = String(q.type || '').toLowerCase();
  if (t.includes('true_false') || t === 'quiz-tf') return 1;
  if (t.includes('multiple_choice') || t === 'quiz-mc') return 2;
  if (t.includes('fill')) return 3;
  if (t.includes('highlight')) return 4;
  if (t.includes('choose_best')) return 5;
  if (t.includes('construct')) return 6;
  return 2;
}

// ============================================================
// HELPER: Pilih N soal secara acak (prioritaskan approved)
// ============================================================
function pickRandomMultiple(soalArr, count) {
  if (soalArr.length <= count) return [...soalArr];

  // Acak seluruh isi array
  const pool = [...soalArr];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Pisahkan approved dan lainnya agar approved selalu diprioritaskan
  const shuffApproved = [];
  const shuffOthers = [];
  pool.forEach(q => {
    if (reviewData[q.id]?.status === 'approved') shuffApproved.push(q);
    else shuffOthers.push(q);
  });

  const combined = [...shuffApproved, ...shuffOthers];
  return combined.slice(0, count);
}

// ============================================================
// LOG
// ============================================================
const logEl = document.getElementById('genLog');
function log(msg, type = 'info') {
  logEl.classList.add('visible');
  const cls = type === 'ok' ? 'log-ok' : type === 'warn' ? 'log-warn' : type === 'err' ? 'log-err' : 'log-info';
  logEl.innerHTML += `<span class="${cls}">${msg}</span>\n`;
  logEl.scrollTop = logEl.scrollHeight;
}

// ============================================================
// TOAST
// ============================================================
function showToast(msg, type = 'info') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  setTimeout(() => t.classList.remove('show'), 3500);
}

// ============================================================
// LOAD: Ambil semua soal dari Firebase dan tampilkan status
// ============================================================
async function loadAll() {
  log('🔄 Memuat data bank soal dari Firebase...', 'info');

  // Ambil semua data question_bank & review_soal sekaligus
  const allSubIds = Object.values(BAGIAN_CONFIG).flatMap(b => b.submodules.map(s => s.id));

  try {
    const [qbSnap, rvSnap] = await Promise.all([
      db.collection('question_bank').get(),
      db.collection('review_soal').get(),
    ]);

    qbSnap.forEach(doc => { bankData[doc.id] = doc.data().soal || []; });
    rvSnap.forEach(doc => { reviewData[doc.id] = doc.data(); });

    log(`✅ Data dimuat: ${qbSnap.size} dokumen question_bank, ${rvSnap.size} review.`, 'ok');
  } catch (e) {
    log(`❌ Gagal memuat data: ${e.message}`, 'err');
    showToast('Gagal memuat data Firebase.', 'error');
    document.getElementById('loadingOverlay').style.display = 'none';
    return;
  }

  // Render status per bagian
  for (const [bagianKey, bagian] of Object.entries(BAGIAN_CONFIG)) {
    renderBagianStatus(bagianKey, bagian);
  }

  document.getElementById('loadingOverlay').style.display = 'none';
  log('✅ Status ditampilkan. Klik tombol Generate untuk membuat dokumen tes.', 'ok');
}

// ============================================================
// RENDER: Status ketersediaan soal per submodul
// ============================================================
function renderBagianStatus(bagianKey, bagian) {
  const rowsEl  = document.getElementById(`rows-${bagianKey}`);
  const metaEl  = document.getElementById(`meta-${bagianKey}`);
  const totalEl = document.getElementById(`total-${bagianKey}`);
  const btnPre  = document.getElementById(`btn-pre-${bagianKey}`);
  const btnPost = document.getElementById(`btn-post-${bagianKey}`);

  const target = bagian.target || { mudah: 1, sedang: 1, sulit: 1 };
  const targetTotal = target.mudah + target.sedang + target.sulit;
  const overallTargetTotal = targetTotal * bagian.submodules.length;

  let totalSelected = 0;
  let hasWarning = false;
  let hasEmpty   = false;
  rowsEl.innerHTML = '';

  for (const sub of bagian.submodules) {
    const soal = bankData[sub.id] || [];
    const byGroup = groupByBloom(soal);

    const mudahCount  = byGroup.mudah.length;
    const sedangCount = byGroup.sedang.length;
    const sulitCount  = byGroup.sulit.length;

    const availMudah = Math.min(mudahCount, target.mudah);
    const availSedang = Math.min(sedangCount, target.sedang);
    const availSulit = Math.min(sulitCount, target.sulit);

    const available = availMudah + availSedang + availSulit;
    totalSelected += available;

    if (soal.length === 0) hasEmpty = true;
    if (available < targetTotal) hasWarning = true;

    const chip = (count, label) => {
      const tCount = target[label];
      if (tCount === 0) return `<span class="chip-load">-</span>`;
      if (count === 0) return `<span class="chip-miss">0/${tCount}</span>`;
      const isMet = count >= tCount;
      const approved = soal.filter(q => reviewData[q.id]?.status === 'approved' && BLOOM_GROUPS[label].includes(getBloomLevel(q))).length;
      return `<span class="${isMet ? 'chip-ok' : 'chip-warn'}">${count}/${tCount}${approved > 0 && isMet ? '' : (isMet ? ' ⚠' : '')}</span>`;
    };

    rowsEl.innerHTML += `
      <div class="sub-row">
        <div>
          <div class="sub-name">${sub.name}</div>
          <div class="sub-id">ID: ${sub.id} — ${soal.length} stok</div>
        </div>
        <div class="status-cell">${chip(mudahCount, 'mudah')}</div>
        <div class="status-cell">${chip(sedangCount, 'sedang')}</div>
        <div class="status-cell">${chip(sulitCount, 'sulit')}</div>
        <div class="status-cell"><strong>${available}/${targetTotal}</strong></div>
      </div>
    `;
  }

  totalEl.textContent = `${totalSelected} dari ${overallTargetTotal} soal siap`;

  const minOk = totalSelected === overallTargetTotal; // Harus 100% lengkap
  if (hasEmpty) {
    metaEl.textContent = '⚠️ Ada submodul yang masih kosong — tambahkan soal dahulu';
    metaEl.style.color = 'var(--danger, #ef4444)';
  } else if (hasWarning) {
    metaEl.textContent = '⚠️ Beberapa submodul kekurangan stok soal di level tertentu';
    metaEl.style.color = '#d97706';
  } else {
    metaEl.textContent = `✅ Semua submodul siap — ${totalSelected} soal akan di-generate`;
    metaEl.style.color = '#059669';
  }

  // Aktifkan tombol generate jika stok soal memenuhi kuota 100%
  if (minOk) {
    btnPre.disabled  = false;
    btnPost.disabled = false;
  }
}

// ============================================================
// HELPER: Kelompokkan soal per level kesulitan
// ============================================================
function groupByBloom(soalArr) {
  const groups = { mudah: [], sedang: [], sulit: [] };
  soalArr.forEach(q => {
    const lvl = getBloomLevel(q);
    if (BLOOM_GROUPS.mudah.includes(lvl))  groups.mudah.push(q);
    if (BLOOM_GROUPS.sedang.includes(lvl)) groups.sedang.push(q);
    if (BLOOM_GROUPS.sulit.includes(lvl))  groups.sulit.push(q);
  });
  return groups;
}

// ============================================================
// GENERATE: Pilih soal dan simpan ke Firebase
// ============================================================
async function generateTest(bagianKey, testType) {
  const bagian  = BAGIAN_CONFIG[bagianKey];
  const targetId = testType === 'pre' ? bagian.pretestId : bagian.posttestId;
  const label   = testType === 'pre' ? 'Tes awal' : 'Tes akhir';
  const btnId   = `btn-${testType === 'pre' ? 'pre' : 'post'}-${bagianKey}`;

  // Cek apakah tes sudah ada sebelumnya
  try {
    const existingDoc = await db.collection('question_bank').doc(targetId).get();
    if (existingDoc.exists && existingDoc.data()?.soal?.length > 0) {
      const isConfirmed = confirm(`Peringatan: Dokumen ${label} untuk ${bagian.label} sudah pernah di-generate sebelumnya.\n\nMe-re-generate tes ini akan mengganti soal-soalnya dan dapat memengaruhi data evaluasi pengguna yang sudah atau sedang mengerjakannya.\n\nApakah Anda yakin ingin melanjutkan?`);
      if (!isConfirmed) {
        log(`⛔ Generate dibatalkan oleh pengguna (soal sudah ada).`, 'warn');
        return;
      }
    }
  } catch (err) {
    console.error('Error mengecek eksistensi dokumen:', err);
  }

  document.getElementById(btnId).disabled = true;
  document.getElementById(btnId).textContent = '⏳ Memproses...';

  log(`\n🚀 Memulai generate ${label} untuk ${bagian.label}...`, 'info');
  log(`   Target dokumen: question_bank/${targetId}`, 'info');

  const target = bagian.target || { mudah: 1, sedang: 1, sulit: 1 };
  const targetTotal = target.mudah + target.sedang + target.sulit;
  const overallTargetTotal = targetTotal * bagian.submodules.length;

  const selectedSoal = [];
  const report = [];

  for (const sub of bagian.submodules) {
    const soal = bankData[sub.id] || [];
    const groups = groupByBloom(soal);
    const subReport = { name: sub.name, id: sub.id, picked: [], missing: [] };

    // Iterasi berurutan: mudah -> sedang -> sulit
    const difficulties = ['mudah', 'sedang', 'sulit'];

    for (const groupName of difficulties) {
      const group = groups[groupName];
      const count = target[groupName];

      if (count === 0) continue; // Skip jika tidak butuh soal di level ini

      if (group.length >= count) {
        const pickedArr = pickRandomMultiple(group, count);
        pickedArr.forEach(picked => {
          const enriched = {
            ...picked,
            activity_id: sub.id,
            submodule_name: sub.name,
            difficulty: groupName,
          };
          selectedSoal.push(enriched);
          subReport.picked.push(`C${getBloomLevel(picked)} (${groupName}): ${picked.id}`);
          log(`  ✅ [${sub.id}] ${groupName}: dipilih ${picked.id} (C${getBloomLevel(picked)})`, 'ok');
        });
      } else {
        subReport.missing.push(`${groupName} (butuh ${count}, ada ${group.length})`);
        log(`  ⚠️  [${sub.id}] ${groupName}: STOK KURANG!`, 'warn');
      }
    }
    report.push(subReport);
  }

  log(`\n📊 Total soal terpilih: ${selectedSoal.length} / ${overallTargetTotal}`, 'info');

  if (selectedSoal.length < overallTargetTotal) {
    log(`❌ Gagal: Soal kurang dari target (${overallTargetTotal}). Tambahkan soal ke submodul yang kosong.`, 'err');
    showToast(`Stok soal tidak mencukupi untuk memenuhi target konfigurasi.`, 'error');
    document.getElementById(btnId).disabled = false;
    document.getElementById(btnId).textContent = testType === 'pre' ? '▶ Generate Tes Awal' : '▶ Generate Tes Akhir';
    return;
  }

  // Simpan ke Firebase
  try {
    log(`\n💾 Menyimpan ke question_bank/${targetId}...`, 'info');
    
    const metaPayload = {
      generated_at: new Date().toISOString(),
      generated_by: currentUser?.name || 'reviewer',
      generated_by_email: currentUser?.email || '',
      bagian: bagian.label,
      type: testType === 'pre' ? 'tes_awal_bagian' : 'tes_akhir_bagian',
      total_soal: selectedSoal.length,
      submodules: bagian.submodules.map(s => s.id),
    };

    // 1. Simpan ke dokumen target beserta datanya
    await db.collection('question_bank').doc(targetId).set({
      soal: selectedSoal,
      ...metaPayload
    });

    // 2. Simpan jejak histori ke dokumen _metadata
    await db.collection('question_bank').doc('_metadata').set({
      [targetId]: metaPayload
    }, { merge: true });

    log(`✅ Berhasil disimpan! Dokumen: question_bank/${targetId}`, 'ok');
    log(`   Total: ${selectedSoal.length} soal dari ${bagian.submodules.length} submodul.`, 'ok');

    // Laporan soal yang hilang
    const missingSubmodules = report.filter(r => r.missing.length > 0);
    if (missingSubmodules.length > 0) {
      log(`\n⚠️  Submodul dengan soal kurang (perlu ditambahkan):`, 'warn');
      missingSubmodules.forEach(r => {
        log(`   • ${r.name} (${r.id}): kurang level ${r.missing.join(', ')}`, 'warn');
      });
    }

    showToast(`${label} ${bagian.label} berhasil disimpan! (${selectedSoal.length} soal)`, 'success');
  } catch (e) {
    log(`❌ Gagal menyimpan: ${e.message}`, 'err');
    showToast('Gagal menyimpan ke Firebase.', 'error');
  }

  document.getElementById(btnId).disabled = false;
  document.getElementById(btnId).textContent = testType === 'pre' ? '▶ Generate Ulang Tes Awal' : '▶ Generate Ulang Tes Akhir';
}

// ============================================================
// INIT
// ============================================================
loadAll();
