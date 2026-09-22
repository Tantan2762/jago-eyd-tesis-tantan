'use strict';

// ============================================================
// inference.js — Logic DDA untuk mendapatkan rekomendasi
// Dipanggil oleh Cloud Function getDDARecommendation
// ============================================================

const { MASTERY_LEVELS, DIFFICULTY_LEVELS, DIFFICULTY_MAP } = require('./states');

function getMasteryLevel(pl) {
  if (pl < 0.4) return 'Low_M';
  if (pl < 0.7) return 'Medium_M';
  return 'High_M';
}

// Flow deterministik (untuk inference — bukan training)
function getFlowZone(masteryLevel, difficultyLevel) {
  const mIdx = MASTERY_LEVELS.indexOf(masteryLevel);
  const dIdx = DIFFICULTY_LEVELS.indexOf(difficultyLevel);
  const gap = dIdx - mIdx;
  if (gap >= 1) return 'Anxiety_Zone';
  if (gap <= -1) return 'Bored_Zone';
  return 'In_Flow_Zone';
}

function getNextDifficulty(currentDifficulty, action) {
  const idx = DIFFICULTY_LEVELS.indexOf(currentDifficulty);
  if (action === 'Increase') return DIFFICULTY_LEVELS[Math.min(2, idx + 1)];
  if (action === 'Decrease') return DIFFICULTY_LEVELS[Math.max(0, idx - 1)];
  return currentDifficulty;
}

async function getCurrentState(userId, db) {
  const snap = await db.collection('bkt_history')
    .where('user_id', '==', userId)
    .orderBy('timestamp', 'desc')
    .limit(1)
    .get();

  if (snap.empty) return 'Low_M-Easy_D-In_Flow_Zone';

  const entry = snap.docs[0].data();
  if (!entry.bkt || typeof entry.bkt.PL === 'undefined') return 'Low_M-Easy_D-In_Flow_Zone';

  const mastery    = getMasteryLevel(entry.bkt.PL);
  let diffRaw      = entry.difficulty || 'sedang';

  // Jika difficulty tidak tersimpan di bkt_history, cari dari question_bank
  if (!entry.difficulty && entry.submodule_id && entry.soal_id) {
    try {
      const soalDoc = await db.collection('question_bank').doc(entry.submodule_id).get();
      if (soalDoc.exists && soalDoc.data().soal) {
        const match = soalDoc.data().soal.find(
          (s) => s.id && s.id.toString() === entry.soal_id.toString()
        );
        if (match && match.difficulty) diffRaw = match.difficulty;
      }
    } catch (_) {}
  }

  const difficulty = DIFFICULTY_MAP[diffRaw] || 'Normal_D';
  const flow       = getFlowZone(mastery, difficulty);
  return `${mastery}-${difficulty}-${flow}`;
}

/**
 * Main inference — membaca q_table dari Firestore & mengembalikan rekomendasi
 */
async function getDDARecommendationForUser(userId, submoduleId, db) {
  const currentState = await getCurrentState(userId, db);
  const [masteryLevel, currentDifficulty, flowZone] = currentState.split('-');

  const qTableDoc = await db.collection('dda_config').doc('q_table').get();
  const policy    = (qTableDoc.exists && qTableDoc.data()) ? qTableDoc.data() : {};
  const action    = policy[currentState] || 'Maintain';
  const nextDifficulty = getNextDifficulty(currentDifficulty, action);

  return { state: currentState, action, nextDifficulty, flowZone, masteryLevel, currentDifficulty };
}

module.exports = { getDDARecommendationForUser, getCurrentState, getMasteryLevel, getFlowZone };
