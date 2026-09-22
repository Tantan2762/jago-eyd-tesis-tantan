'use strict';

// ============================================================
// index.js — Entry point Firebase Cloud Functions JagoEYD DDA
// ============================================================

const { initializeApp }     = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { onRequest }         = require('firebase-functions/v2/https');
const { onSchedule }        = require('firebase-functions/v2/scheduler');
const { setGlobalOptions }  = require('firebase-functions/v2');
const { logger }            = require('firebase-functions');

const { getDDARecommendationForUser } = require('./dda/inference');
const { runRetraining }               = require('./dda/retraining');

initializeApp();
const db = getFirestore();

// Region Jakarta — sesuai baseURL di services/cf.js mobile app
setGlobalOptions({ region: 'asia-southeast2' });

// ============================================================
// 1. HTTPS Function: getDDARecommendation (POST)
// URL: https://asia-southeast2-puebi-dev.cloudfunctions.net/getDDARecommendation
// Body: { userId: string, submoduleId?: string }
// ============================================================
exports.getDDARecommendation = onRequest(
  { cors: true },
  async (req, res) => {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed. Gunakan POST.' });
    }

    const { userId, submoduleId } = req.body || {};
    if (!userId) {
      return res.status(400).json({ error: 'userId wajib diisi.' });
    }

    try {
      const result = await getDDARecommendationForUser(userId, submoduleId || null, db);

      // Log transaksi ke koleksi dda_logs
      const logRef = db.collection('dda_logs').doc();
      await logRef.set({
        log_id:          logRef.id,
        user_id:         userId,
        submodule_id:    submoduleId || null,
        state_before:    result.state,
        action_taken:    result.action,
        next_difficulty: result.nextDifficulty,
        flow_zone:       result.flowZone,
        mastery_level:   result.masteryLevel,
        timestamp:       new Date(),
      });

      // Increment counter inference di _metadata
      await db.collection('dda_config').doc('_metadata').set(
        { total_inferences_served: FieldValue.increment(1) },
        { merge: true }
      );

      return res.status(200).json({ success: true, ...result, logId: logRef.id });

    } catch (error) {
      logger.error('[getDDARecommendation] Error:', error);
      return res.status(500).json({ error: error.message });
    }
  }
);

// ============================================================
// 2. Scheduled Function: retrainDDAModel
// Jadwal produksi: setiap 1 jam sekali (Asia/Jakarta)
// ============================================================
exports.retrainDDAModel = onSchedule(
  {
    schedule:  'every 1 hours',     // Retraining berjalan periodik setiap 1 jam
    timeZone:  'Asia/Jakarta',
  },
  async () => {
    try {
      const result = await runRetraining(db, logger);
      if (result.skipped) {
        logger.info('[retrainDDAModel] Dilewati. Alasan:', result.reason);
      } else {
        logger.info(`[retrainDDAModel] Selesai. v${result.modelVersion}, Steps: ${result.totalSteps}`);
      }
    } catch (error) {
      logger.error('[retrainDDAModel] Error tidak tertangani:', error);
    }
  }
);

// ============================================================
// 3. HTTPS Function: manualRetrainDDA (GET / POST)
// URL: https://asia-southeast2-puebi-dev.cloudfunctions.net/manualRetrainDDA
// Berguna untuk trigger training manual langsung kapan saja
// ============================================================
exports.manualRetrainDDA = onRequest(
  { cors: true },
  async (req, res) => {
    try {
      const result = await runRetraining(db, logger, { force: true });
      return res.status(200).json({ success: true, ...result });
    } catch (error) {
      logger.error('[manualRetrainDDA] Error:', error);
      return res.status(500).json({ error: error.message });
    }
  }
);
