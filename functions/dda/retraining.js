'use strict';

// ============================================================
// retraining.js — Q-Learning retraining engine
// Versi lengkap: mencatat metadata komprehensif untuk riset
// ============================================================

const {
  MASTERY_LEVELS, DIFFICULTY_LEVELS, FLOW_INDICATORS, ACTIONS,
  ALL_STATES, STATE_TO_IDX,
  FLOW_PROB_TABLE, DIFFICULTY_MAP, ALPHA, GAMMA, P_LEARN, P_FORGET,
} = require('./states');

// ============================================================
// Baseline Colab (versi 1.0-improved, 96.3% Flow Theory)
// Dipakai sebagai pembanding di setiap retraining
// ============================================================
const COLAB_BASELINE_POLICY = {
  'Low_M-Easy_D-Anxiety_Zone':      'Decrease',
  'Low_M-Easy_D-Bored_Zone':        'Increase',
  'Low_M-Easy_D-In_Flow_Zone':      'Maintain',
  'Low_M-Normal_D-Anxiety_Zone':    'Decrease',
  'Low_M-Normal_D-Bored_Zone':      'Maintain', // satu state toleransi Flow Theory
  'Low_M-Normal_D-In_Flow_Zone':    'Maintain',
  'Low_M-Hard_D-Anxiety_Zone':      'Decrease',
  'Low_M-Hard_D-Bored_Zone':        'Increase',
  'Low_M-Hard_D-In_Flow_Zone':      'Maintain',
  'Medium_M-Easy_D-Anxiety_Zone':   'Decrease',
  'Medium_M-Easy_D-Bored_Zone':     'Increase',
  'Medium_M-Easy_D-In_Flow_Zone':   'Maintain',
  'Medium_M-Normal_D-Anxiety_Zone': 'Decrease',
  'Medium_M-Normal_D-Bored_Zone':   'Increase',
  'Medium_M-Normal_D-In_Flow_Zone': 'Maintain',
  'Medium_M-Hard_D-Anxiety_Zone':   'Decrease',
  'Medium_M-Hard_D-Bored_Zone':     'Increase',
  'Medium_M-Hard_D-In_Flow_Zone':   'Maintain',
  'High_M-Easy_D-Anxiety_Zone':     'Decrease',
  'High_M-Easy_D-Bored_Zone':       'Increase',
  'High_M-Easy_D-In_Flow_Zone':     'Maintain',
  'High_M-Normal_D-Anxiety_Zone':   'Decrease',
  'High_M-Normal_D-Bored_Zone':     'Increase',
  'High_M-Normal_D-In_Flow_Zone':   'Maintain',
  'High_M-Hard_D-Anxiety_Zone':     'Decrease',
  'High_M-Hard_D-Bored_Zone':       'Increase',
  'High_M-Hard_D-In_Flow_Zone':     'Maintain',
};

// Aksi yang diharapkan berdasarkan Flow Theory
const FLOW_THEORY_EXPECTED = {
  Anxiety_Zone: 'Decrease',
  Bored_Zone:   'Increase',
  In_Flow_Zone: 'Maintain',
};

// ---- Format tanggal ke WIB ----
function toWIB(date) {
  if (!date) return '-';
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false })
    .replace(',', '') + ' WIB';
}

function formatTimestampString(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

// ---- Cek konsistensi dengan Flow Theory ----
function checkFlowConsistency(policy) {
  let consistent = 0;
  const inconsistentStates = [];
  for (const state of ALL_STATES) {
    const flow     = state.split('-')[2];
    const expected = FLOW_THEORY_EXPECTED[flow];
    const learned  = policy[state];
    if (learned === expected) {
      consistent++;
    } else {
      inconsistentStates.push({ state, learned: learned || 'N/A', expected });
    }
  }
  return {
    consistent_count:    consistent,
    total_states:        ALL_STATES.length,
    rate:                parseFloat((consistent / ALL_STATES.length).toFixed(4)),
    rate_pct:            `${(consistent / ALL_STATES.length * 100).toFixed(1)}%`,
    inconsistent_states: inconsistentStates,
  };
}

// ---- Bandingkan policy baru dengan baseline Colab ----
function compareWithBaseline(newPolicy) {
  let same = 0;
  const changedStates = [];
  for (const state of ALL_STATES) {
    if (newPolicy[state] === COLAB_BASELINE_POLICY[state]) {
      same++;
    } else {
      changedStates.push({
        state,
        colab_action:     COLAB_BASELINE_POLICY[state] || 'N/A',
        retrained_action: newPolicy[state] || 'N/A',
      });
    }
  }
  return {
    same_action_count:    same,
    changed_action_count: ALL_STATES.length - same,
    total_states:         ALL_STATES.length,
    consistency_rate:     parseFloat((same / ALL_STATES.length).toFixed(4)),
    consistency_rate_pct: `${(same / ALL_STATES.length * 100).toFixed(1)}%`,
    changed_states:       changedStates,
  };
}

// ---- Sampling flow probabilistik ----
function sampleFlow(mastery, difficulty, isCorrect) {
  const key   = `${mastery}-${difficulty}`;
  const probs = (FLOW_PROB_TABLE[key] || {})[isCorrect ? 1 : 0];
  if (!probs) return FLOW_INDICATORS[Math.floor(Math.random() * 3)];
  const entries = Object.entries(probs);
  const total   = entries.reduce((s, [, w]) => s + w, 0);
  let rand      = Math.random() * total;
  for (const [flow, w] of entries) { rand -= w; if (rand <= 0) return flow; }
  return entries[entries.length - 1][0];
}

function getMasteryLevel(pl) {
  if (pl < 0.4) return 'Low_M';
  if (pl < 0.7) return 'Medium_M';
  return 'High_M';
}

function initQMatrix() {
  const q = {};
  for (const s of ALL_STATES) q[s] = [0.0, 0.0, 0.0];
  return q;
}

function getStateFromEntry(entry) {
  if (!entry || !entry.bkt || typeof entry.bkt.PL === 'undefined')
    return ALL_STATES[Math.floor(Math.random() * ALL_STATES.length)];
  const mastery    = getMasteryLevel(entry.bkt.PL);
  const difficulty = DIFFICULTY_MAP[entry.difficulty || 'sedang'] || 'Normal_D';
  const isCorrect  = entry.is_true ? 1 : 0;
  const flow       = sampleFlow(mastery, difficulty, isCorrect);
  const state      = `${mastery}-${difficulty}-${flow}`;
  return STATE_TO_IDX.hasOwnProperty(state)
    ? state : ALL_STATES[Math.floor(Math.random() * ALL_STATES.length)];
}

function getReward(currentState, actionTaken, nextState, isCorrect) {
  if (nextState === 'TERMINATED') return -500;
  const currentFlow = currentState.split('-')[2];
  const nextFlow    = nextState.split('-')[2];
  let reward = 0;
  if (nextFlow === 'In_Flow_Zone')  reward += 20;
  else if (nextFlow === 'Anxiety_Zone') reward -= 50;
  else if (nextFlow === 'Bored_Zone')   reward -= 50;
  if (currentFlow === 'Anxiety_Zone') {
    if (actionTaken === 'Decrease_Difficulty') reward += 50;
    else if (actionTaken === 'Increase_Difficulty') reward -= 30;
  } else if (currentFlow === 'Bored_Zone') {
    if (actionTaken === 'Increase_Difficulty') reward += 50;
    else if (actionTaken === 'Decrease_Difficulty') reward -= 30;
  } else if (currentFlow === 'In_Flow_Zone') {
    if (actionTaken === 'Maintain_Difficulty') reward += 50;
    else reward -= 20;
  }
  reward += isCorrect ? 20 : -10;
  return reward;
}

function simulateStep(currentState, actionTaken, isCorrect) {
  const [currentMastery, currentDifficulty] = currentState.split('-');
  const mIdx      = MASTERY_LEVELS.indexOf(currentMastery);
  let nextMastery = currentMastery;
  if (isCorrect  && Math.random() < P_LEARN  && mIdx < 2) nextMastery = MASTERY_LEVELS[mIdx + 1];
  if (!isCorrect && Math.random() < P_FORGET && mIdx > 0) nextMastery = MASTERY_LEVELS[mIdx - 1];
  const dIdx      = DIFFICULTY_LEVELS.indexOf(currentDifficulty);
  let nextDiffIdx = dIdx;
  if (actionTaken === 'Increase_Difficulty') nextDiffIdx = Math.min(2, dIdx + 1);
  if (actionTaken === 'Decrease_Difficulty') nextDiffIdx = Math.max(0, dIdx - 1);
  const nextDiff  = DIFFICULTY_LEVELS[nextDiffIdx];
  const nextFlow  = sampleFlow(nextMastery, nextDiff, isCorrect ? 1 : 0);
  const nextState = `${nextMastery}-${nextDiff}-${nextFlow}`;
  if (!STATE_TO_IDX.hasOwnProperty(nextState)) return { nextState: 'TERMINATED', reward: -100 };
  return { nextState, reward: getReward(currentState, actionTaken, nextState, isCorrect) };
}

function updateQ(qMatrix, currentState, actionIdx, reward, nextState) {
  const currentQ = qMatrix[currentState][actionIdx];
  const maxNextQ = Math.max(...(qMatrix[nextState] || [0, 0, 0]));
  qMatrix[currentState][actionIdx] += ALPHA * ((reward + GAMMA * maxNextQ) - currentQ);
}

function extractPolicy(qMatrix) {
  const label = { Increase_Difficulty: 'Increase', Decrease_Difficulty: 'Decrease', Maintain_Difficulty: 'Maintain' };
  const policy = {};
  for (const state of ALL_STATES) {
    const qVals = qMatrix[state] || [0, 0, 0];
    policy[state] = label[ACTIONS[qVals.indexOf(Math.max(...qVals))]] || 'Maintain';
  }
  return policy;
}

// ---- Query BKT data dengan multi-format fallback ----
async function queryBKTData(db, sinceDate, logger) {
  const sinceStr = formatTimestampString(sinceDate);
  logger.info(`[DDA Retrain] Mencari data BKT baru sejak: ${sinceStr}`);

  // 1. Query string timestamp (format standar app: "YYYY-MM-DD HH:mm:ss")
  let snap = await db.collection('bkt_history')
    .where('timestamp', '>', sinceStr)
    .orderBy('timestamp', 'asc')
    .get();

  // 2. Fallback: Firestore Date object
  if (snap.empty) {
    snap = await db.collection('bkt_history')
      .where('timestamp', '>', sinceDate)
      .orderBy('timestamp', 'asc')
      .get();
  }

  // 3. Fallback: timestamp_unix
  if (snap.empty) {
    snap = await db.collection('bkt_history')
      .where('timestamp_unix', '>', sinceDate.getTime())
      .orderBy('timestamp_unix', 'asc')
      .get();
  }

  return snap;
}

// ============================================================
// MAIN: runRetraining
// ============================================================
async function runRetraining(db, logger, options = {}) {
  const force = options.force || false;
  logger.info(`[DDA Retrain] Memulai retraining (force: ${force})...`);
  const now = new Date();

  // 1. Baca metadata sebelumnya
  const metaDoc  = await db.collection('dda_config').doc('_metadata').get();
  const metaData = metaDoc.exists ? metaDoc.data() : {};
  let lastRetrainedAt    = metaData.last_retrained_at ? metaData.last_retrained_at.toDate() : null;
  const prevModelVersion = metaData.model_version || 0;
  const modelVersion     = prevModelVersion + 1;
  const totalInferences  = metaData.total_inferences_served || 0;

  // Default awal bulan ini jika pertama kali
  const isInitialRun = !lastRetrainedAt;
  if (!lastRetrainedAt) {
    lastRetrainedAt = new Date(now.getFullYear(), now.getMonth(), 1);
    logger.info(`[DDA Retrain] Pertama kali training. Data sejak: ${lastRetrainedAt.toISOString()}`);
  }

  // 2. Query data BKT baru
  const bktSnap = await queryBKTData(db, lastRetrainedAt, logger);
  const bktDocs = bktSnap.docs.map((d) => d.data());
  logger.info(`[DDA Retrain] Data ditemukan: ${bktDocs.length} entri.`);

  // Jika tidak ada data baru & tidak force -> skip
  if (bktDocs.length === 0 && !force) {
    logger.info('[DDA Retrain] Tidak ada data interaksi baru sejak training terakhir. Skip.');
    return { skipped: true, reason: 'no_new_data' };
  }

  // 3. Load Q-Matrix (warm start)
  let qMatrix   = initQMatrix();
  const qMatDoc = await db.collection('dda_config').doc('q_matrix').get();
  if (qMatDoc.exists) {
    const stored = qMatDoc.data();
    for (const state of ALL_STATES) {
      if (stored[state] && Array.isArray(stored[state]) && stored[state].length === 3)
        qMatrix[state] = stored[state];
    }
    logger.info('[DDA Retrain] Q-Matrix dimuat (warm start).');
  }

  // 4. Kelompokkan per user, jaga urutan temporal
  const sessions = {};
  for (const entry of bktDocs) {
    const uid = entry.user_id || 'unknown';
    if (!sessions[uid]) sessions[uid] = [];
    sessions[uid].push(entry);
  }

  // 5. Q-Learning update jika ada data
  const EPSILON  = 0.01;
  let totalSteps = 0;
  const rewardHistory = [];

  for (const session of Object.values(sessions)) {
    if (session.length < 2) continue;
    let currentEntry  = session[0];
    let currentState  = getStateFromEntry(currentEntry);
    let sessionReward = 0;
    for (let step = 1; step < session.length; step++) {
      const qVals     = qMatrix[currentState] || [0, 0, 0];
      const actionIdx = Math.random() < EPSILON
        ? Math.floor(Math.random() * 3)
        : qVals.indexOf(Math.max(...qVals));
      const actionStr  = ACTIONS[actionIdx];
      const isCorrect  = currentEntry.is_true ? 1 : 0;
      const { nextState, reward } = simulateStep(currentState, actionStr, isCorrect);
      if (nextState === 'TERMINATED') break;
      updateQ(qMatrix, currentState, actionIdx, reward, nextState);
      sessionReward += reward;
      currentState   = nextState;
      currentEntry   = session[step];
      totalSteps++;
    }
    rewardHistory.push(sessionReward);
  }

  // 6. Ekstrak policy baru (atau pakai Colab baseline jika initial & belum ada Q-update)
  let newPolicy = extractPolicy(qMatrix);
  if (totalSteps === 0 && isInitialRun) {
    // Gunakan Colab baseline jika belum ada langkah training
    newPolicy = Object.assign({}, COLAB_BASELINE_POLICY);
  }

  // 7. Analisis: Flow Theory + Colab comparison
  const flowConsistency = checkFlowConsistency(newPolicy);
  const colabComparison = compareWithBaseline(newPolicy);

  const meanReward = rewardHistory.length > 0
    ? parseFloat((rewardHistory.reduce((a, b) => a + b, 0) / rewardHistory.length).toFixed(2))
    : 0;

  logger.info(`[DDA Retrain] Flow Theory: ${flowConsistency.rate_pct} | Colab Match: ${colabComparison.consistency_rate_pct}`);

  // 8. Simpan ke Firestore (atomik)
  const batch = db.batch();

  // q_table (policy teks)
  batch.set(db.collection('dda_config').doc('q_table'), newPolicy);

  // q_matrix (angka bobot)
  batch.set(db.collection('dda_config').doc('q_matrix'), qMatrix);

  // _metadata lengkap
  const metadataPayload = {
    // ── Versi & Timestamp ──
    model_version:            modelVersion,
    trained_at:               now,
    trained_at_iso:           now.toISOString(),
    trained_at_wib:           toWIB(now),
    data_range_start:         lastRetrainedAt,
    data_range_start_iso:     lastRetrainedAt.toISOString(),
    data_range_start_wib:     toWIB(lastRetrainedAt),
    data_range_end:           now,
    data_range_end_wib:       toWIB(now),
    last_retrained_at:        now,
    updated_at:               now,

    // ── Statistik Training ──
    training_steps:           totalSteps,
    new_data_count:           bktDocs.length,
    unique_users_trained:     Object.keys(sessions).length,
    mean_session_reward:      meanReward,
    total_inferences_served:  totalInferences,

    // ── Konfigurasi Hyperparameter ──
    hyperparameters: {
      alpha:     ALPHA,
      gamma:     GAMMA,
      epsilon:   EPSILON,
      p_learn:   P_LEARN,
      p_forget:  P_FORGET,
    },

    // ── Baseline Colab (Referensi Tetap) ──
    colab_baseline: {
      version:              '1.0-improved',
      trained_date:         '2026-08-08',
      training_episodes:    20000,
      flow_consistency_pct: '96.3%',
      flow_consistency_rate: 0.963,
      total_states:         27,
      mean_reward_training: 1352.00,
      mean_reward_test:     2445.00,
    },

    // ── Perbandingan Policy dengan Colab ──
    current_vs_colab: colabComparison,

    // ── Konsistensi dengan Flow Theory ──
    flow_theory_consistency: flowConsistency,

    // ── Snapshot Policy Terkini (27 states) ──
    current_policy_snapshot: newPolicy,
  };

  batch.set(db.collection('dda_config').doc('_metadata'), metadataPayload, { merge: true });

  // Log history per retraining (koleksi dda_retrain_logs)
  const histRef = db.collection('dda_retrain_logs').doc();
  batch.set(histRef, {
    log_id:                  histRef.id,
    model_version:           modelVersion,
    trained_at:              now,
    trained_at_wib:          toWIB(now),
    data_range_start_wib:    toWIB(lastRetrainedAt),
    data_range_end_wib:      toWIB(now),
    new_data_count:          bktDocs.length,
    training_steps:          totalSteps,
    mean_session_reward:     meanReward,
    flow_theory_rate_pct:    flowConsistency.rate_pct,
    colab_consistency_pct:   colabComparison.consistency_rate_pct,
    changed_states_vs_colab: colabComparison.changed_states,
  });

  await batch.commit();
  logger.info(`[DDA Retrain] Selesai! v${modelVersion} | Steps:${totalSteps} | Data:${bktDocs.length} | FlowTheory:${flowConsistency.rate_pct} | ColabMatch:${colabComparison.consistency_rate_pct}`);

  return {
    skipped: false,
    modelVersion,
    totalSteps,
    newDataCount:      bktDocs.length,
    flowConsistency,
    colabComparison,
    meanReward,
    trainedAtWIB:      toWIB(now),
  };
}

module.exports = { runRetraining, extractPolicy, initQMatrix, checkFlowConsistency, compareWithBaseline };
