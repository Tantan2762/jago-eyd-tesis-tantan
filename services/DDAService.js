import cf from './cf';
import firestore from '@react-native-firebase/firestore';

const MASTERY_LEVELS    = ['Low_M', 'Medium_M', 'High_M'];
const DIFFICULTY_LEVELS = ['Easy_D', 'Normal_D', 'Hard_D'];
const DIFFICULTY_MAP    = { mudah: 'Easy_D', sedang: 'Normal_D', sukar: 'Hard_D' };

function getMasteryLevel(pl) {
    if (pl < 0.4) return 'Low_M';
    if (pl < 0.7) return 'Medium_M';
    return 'High_M';
}

function getFlowZone(masteryLevel, difficultyLevel) {
    const mIdx = MASTERY_LEVELS.indexOf(masteryLevel);
    const dIdx = DIFFICULTY_LEVELS.indexOf(difficultyLevel);
    const gap  = dIdx - mIdx;
    if (gap >= 1)  return 'Anxiety_Zone';
    if (gap <= -1) return 'Bored_Zone';
    return 'In_Flow_Zone';
}

function getNextDifficulty(currentDifficulty, action) {
    const idx = DIFFICULTY_LEVELS.indexOf(currentDifficulty);
    if (action === 'Increase') return DIFFICULTY_LEVELS[Math.min(2, idx + 1)];
    if (action === 'Decrease') return DIFFICULTY_LEVELS[Math.max(0, idx - 1)];
    return currentDifficulty;
}

// ============================================================
// getDDARecommendation
// Memanggil Cloud Function → fallback ke kalkulasi lokal jika gagal
// ============================================================
export async function getDDARecommendation(userId, submoduleId) {
    try {
        const response = await cf.post('getDDARecommendation', { userId, submoduleId });
        if (response?.data?.success) {
            console.log('[DDAService] Rekomendasi dari Cloud Function:', response.data);
            return {
                state:          response.data.state,
                action:         response.data.action,
                nextDifficulty: response.data.nextDifficulty,
            };
        }
    } catch (error) {
        console.warn('[DDAService] Cloud Function tidak tersedia, fallback lokal:', error.message);
    }
    // Fallback: hitung secara lokal dari Firestore
    return _localFallback(userId, firestore());
}

async function _localFallback(userId, db) {
    try {
        const snap = await db.collection('bkt_history')
            .where('user_id', '==', userId)
            .orderBy('timestamp', 'desc')
            .limit(1)
            .get();

        if (snap.empty) return { nextDifficulty: 'Easy_D', action: 'Maintain', state: 'Low_M-Easy_D-In_Flow_Zone' };

        const entry = snap.docs[0].data();
        if (!entry.bkt || typeof entry.bkt.PL === 'undefined') {
            return { nextDifficulty: 'Normal_D', action: 'Maintain', state: 'Low_M-Normal_D-In_Flow_Zone' };
        }

        const mastery    = getMasteryLevel(entry.bkt.PL);
        const difficulty = DIFFICULTY_MAP[entry.difficulty || 'sedang'] || 'Normal_D';
        const flow       = getFlowZone(mastery, difficulty);
        const state      = `${mastery}-${difficulty}-${flow}`;

        const policyDoc  = await db.collection('dda_config').doc('q_table').get();
        const policy     = (policyDoc.exists && policyDoc.data()) ? policyDoc.data() : {};
        const action     = policy[state] || 'Maintain';
        const nextDifficulty = getNextDifficulty(difficulty, action);

        // Rekam log ke dda_logs agar bisa dilihat di Web Admin
        try {
            const logRef = db.collection('dda_logs').doc();
            await logRef.set({
                log_id: logRef.id,
                user_id: userId,
                submodule_id: null, // local fallback tidak terima submodule_id di signature awalnya, biarkan null
                state_before: state,
                action_taken: action,
                next_difficulty: nextDifficulty,
                flow_zone: flow,
                mastery_level: mastery,
                timestamp: firestore.FieldValue.serverTimestamp(),
                source: 'local_fallback'
            });
        } catch (e) {
            console.warn('[DDAService] Gagal menyimpan log DDA lokal:', e);
        }

        return { state, action, nextDifficulty };
    } catch (error) {
        console.error('[DDAService] Local fallback error:', error);
        return { nextDifficulty: 'Normal_D', action: 'Maintain', state: 'Medium_M-Normal_D-In_Flow_Zone' };
    }
}

// ---- Backward-compatible exports ----
export async function getCurrentState(userId, db) {
    const snap = await db.collection('bkt_history')
        .where('user_id', '==', userId)
        .orderBy('timestamp', 'desc')
        .limit(1)
        .get();

    if (snap.empty) return 'Low_M-Easy_D-In_Flow_Zone';

    const entry = snap.docs[0].data();
    if (!entry.bkt || typeof entry.bkt.PL === 'undefined') return 'Low_M-Easy_D-In_Flow_Zone';

    const mastery    = getMasteryLevel(entry.bkt.PL);
    const difficulty = DIFFICULTY_MAP[entry.difficulty || 'sedang'] || 'Normal_D';
    const flow       = getFlowZone(mastery, difficulty);
    return `${mastery}-${difficulty}-${flow}`;
}

export async function loadPolicyTable(db) {
    const doc = await db.collection('dda_config').doc('q_table').get();
    return (doc.exists && doc.data()) ? doc.data() : {};
}