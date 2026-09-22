/**
 * DDATestScreen.js
 * Screen sementara untuk menguji fungsi-fungsi di DDAService.js
 * Bisa dihapus setelah testing selesai.
 */
import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { useAuth } from '../../components/AuthProvider';
import {
  getCurrentState,
  loadPolicyTable,
  getDDARecommendation,
} from '../../services/DDAService';

// ─── Warna lokal (tidak bergantung pada theme) ───────────────────────────────
const COLORS = {
  bg: '#0F1117',
  card: '#1A1D27',
  border: '#2A2D3E',
  primary: '#6C63FF',
  success: '#4ADE80',
  warning: '#FACC15',
  danger: '#F87171',
  textPrimary: '#F0F0FF',
  textSecondary: '#9CA3AF',
  tagBg: '#2A2D3E',
};

// ─── Komponen kecil ──────────────────────────────────────────────────────────
function Badge({ label, color }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

function ResultRow({ label, value, valueColor }) {
  return (
    <View style={styles.resultRow}>
      <Text style={styles.resultLabel}>{label}</Text>
      <Text style={[styles.resultValue, valueColor ? { color: valueColor } : {}]}>
        {value ?? '—'}
      </Text>
    </View>
  );
}

// ─── Helper warna ─────────────────────────────────────────────────────────────
function zoneColor(zone) {
  if (!zone) return COLORS.textSecondary;
  if (zone.includes('Flow')) return COLORS.success;
  if (zone.includes('Anxiety')) return COLORS.danger;
  return COLORS.warning; // Bored
}

function actionColor(action) {
  if (!action) return COLORS.textSecondary;
  if (action === 'Increase') return COLORS.danger;
  if (action === 'Decrease') return COLORS.warning;
  return COLORS.success; // Maintain
}

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function DDATestScreen() {
  const { user } = useAuth();
  const db = firestore();

  const [loadingState, setLoadingState] = useState(false);
  const [loadingPolicy, setLoadingPolicy] = useState(false);
  const [loadingRecommendation, setLoadingRecommendation] = useState(false);

  const [stateResult, setStateResult] = useState(null);
  const [stateError, setStateError] = useState(null);

  const [policyResult, setPolicyResult] = useState(null);
  const [policyError, setPolicyError] = useState(null);

  const [recResult, setRecResult] = useState(null);
  const [recError, setRecError] = useState(null);

  const userId = user?.user_id;

  // ── Test 1: getCurrentState ────────────────────────────────────────────────
  const handleTestState = async () => {
    setLoadingState(true);
    setStateResult(null);
    setStateError(null);
    try {
      console.log('[DDA TEST] Memanggil getCurrentState untuk userId:', userId);
      const state = await getCurrentState(userId, db);
      console.log('[DDA TEST] State:', state);
      setStateResult(state);
    } catch (err) {
      console.error('[DDA TEST] Error getCurrentState:', err);
      setStateError(err.message || String(err));
    } finally {
      setLoadingState(false);
    }
  };

  // ── Test 2: loadPolicyTable ────────────────────────────────────────────────
  const handleTestPolicy = async () => {
    setLoadingPolicy(true);
    setPolicyResult(null);
    setPolicyError(null);
    try {
      console.log('[DDA TEST] Memanggil loadPolicyTable...');
      const policy = await loadPolicyTable(db);
      console.log('[DDA TEST] Policy Table:', JSON.stringify(policy, null, 2));
      setPolicyResult(policy);
    } catch (err) {
      console.error('[DDA TEST] Error loadPolicyTable:', err);
      setPolicyError(err.message || String(err));
    } finally {
      setLoadingPolicy(false);
    }
  };

  // ── Test 3: getDDARecommendation ───────────────────────────────────────────
  const handleTestRecommendation = async () => {
    setLoadingRecommendation(true);
    setRecResult(null);
    setRecError(null);
    try {
      console.log('[DDA TEST] Memanggil getDDARecommendation untuk userId:', userId);
      const policyTable = await loadPolicyTable(db);
      const recommendation = await getDDARecommendation(userId, db, policyTable);
      console.log('[DDA TEST] Rekomendasi:', JSON.stringify(recommendation, null, 2));
      setRecResult(recommendation);
    } catch (err) {
      console.error('[DDA TEST] Error getDDARecommendation:', err);
      setRecError(err.message || String(err));
    } finally {
      setLoadingRecommendation(false);
    }
  };

  // ── Parse state string ─────────────────────────────────────────────────────
  const parsedState = stateResult ? stateResult.split('-') : [];
  const [mastery, difficulty, zone] = parsedState;

  const policyKeys = policyResult ? Object.keys(policyResult) : [];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🧪 DDA Service Tester</Text>
          <Text style={styles.headerSub}>
            userId aktif:{' '}
            <Text style={{ color: COLORS.primary }}>{userId ?? 'tidak ada'}</Text>
          </Text>
        </View>

        {/* ── Card 1: getCurrentState ─────────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>① getCurrentState</Text>
          <Text style={styles.cardDesc}>
            Ambil state DDA terkini berdasarkan BKT terakhir user.
          </Text>
          <TouchableOpacity
            style={[styles.btn, loadingState && styles.btnDisabled]}
            onPress={handleTestState}
            disabled={loadingState}
            activeOpacity={0.8}
          >
            {loadingState ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.btnText}>Jalankan getCurrentState</Text>
            )}
          </TouchableOpacity>

          {stateError && (
            <View style={[styles.resultBox, { borderColor: COLORS.danger }]}>
              <Text style={[styles.resultLabel, { color: COLORS.danger }]}>
                ❌ Error:
              </Text>
              <Text style={[styles.resultValue, { color: COLORS.danger }]}>
                {stateError}
              </Text>
            </View>
          )}

          {stateResult && (
            <View style={[styles.resultBox, { borderColor: COLORS.success }]}>
              <ResultRow label="State String" value={stateResult} />
              <View style={styles.divider} />
              <ResultRow label="Mastery Level" value={mastery} />
              <ResultRow
                label="Difficulty Level"
                value={difficulty}
              />
              <ResultRow
                label="Flow Zone"
                value={zone}
                valueColor={zoneColor(zone)}
              />
              <View style={styles.badgeRow}>
                <Badge
                  label={
                    zone?.includes('Flow')
                      ? '✅ Format OK'
                      : zone?.includes('Anxiety')
                      ? '⚠ Anxiety Zone'
                      : '⚠ Bored Zone'
                  }
                  color={zoneColor(zone)}
                />
              </View>
            </View>
          )}
        </View>

        {/* ── Card 2: loadPolicyTable ─────────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>② loadPolicyTable</Text>
          <Text style={styles.cardDesc}>
            Muat Q-table/policy dari Firestore (koleksi dda_config/q_table).
          </Text>
          <TouchableOpacity
            style={[styles.btn, loadingPolicy && styles.btnDisabled]}
            onPress={handleTestPolicy}
            disabled={loadingPolicy}
            activeOpacity={0.8}
          >
            {loadingPolicy ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.btnText}>Jalankan loadPolicyTable</Text>
            )}
          </TouchableOpacity>

          {policyError && (
            <View style={[styles.resultBox, { borderColor: COLORS.danger }]}>
              <Text style={[styles.resultLabel, { color: COLORS.danger }]}>
                ❌ Error:
              </Text>
              <Text style={[styles.resultValue, { color: COLORS.danger }]}>
                {policyError}
              </Text>
            </View>
          )}

          {policyResult && (
            <View style={[styles.resultBox, { borderColor: COLORS.success }]}>
              <ResultRow
                label="Jumlah state di policy"
                value={String(policyKeys.length)}
              />
              {policyKeys.length === 0 ? (
                <View style={styles.badgeRow}>
                  <Badge label="⚠ Policy kosong — isi dda_config/q_table di Firestore" color={COLORS.warning} />
                </View>
              ) : (
                <>
                  <View style={styles.divider} />
                  <Text style={[styles.resultLabel, { marginBottom: 6 }]}>
                    Isi policy:
                  </Text>
                  {policyKeys.map((key) => (
                    <ResultRow
                      key={key}
                      label={key}
                      value={policyResult[key]}
                      valueColor={actionColor(policyResult[key])}
                    />
                  ))}
                </>
              )}
            </View>
          )}
        </View>

        {/* ── Card 3: getDDARecommendation ────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>③ getDDARecommendation</Text>
          <Text style={styles.cardDesc}>
            Gabungan getCurrentState + loadPolicyTable → rekomendasi difficulty berikutnya.
          </Text>
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: '#7C3AED' }, loadingRecommendation && styles.btnDisabled]}
            onPress={handleTestRecommendation}
            disabled={loadingRecommendation}
            activeOpacity={0.8}
          >
            {loadingRecommendation ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.btnText}>Jalankan getDDARecommendation</Text>
            )}
          </TouchableOpacity>

          {recError && (
            <View style={[styles.resultBox, { borderColor: COLORS.danger }]}>
              <Text style={[styles.resultLabel, { color: COLORS.danger }]}>
                ❌ Error:
              </Text>
              <Text style={[styles.resultValue, { color: COLORS.danger }]}>
                {recError}
              </Text>
            </View>
          )}

          {recResult && (
            <View style={[styles.resultBox, { borderColor: COLORS.primary }]}>
              <ResultRow label="State Saat Ini" value={recResult.state} />
              <View style={styles.divider} />
              <ResultRow
                label="Action"
                value={recResult.action}
                valueColor={actionColor(recResult.action)}
              />
              <ResultRow
                label="Next Difficulty"
                value={recResult.nextDifficulty}
              />
              <View style={styles.badgeRow}>
                {recResult.action && (
                  <Badge
                    label={
                      recResult.action === 'Increase'
                        ? '📈 Naik tingkat'
                        : recResult.action === 'Decrease'
                        ? '📉 Turun tingkat'
                        : '⏸ Pertahankan'
                    }
                    color={actionColor(recResult.action)}
                  />
                )}
              </View>
            </View>
          )}
        </View>

        {/* ── Petunjuk ────────────────────────────────────────────────────── */}
        <View style={[styles.card, { borderColor: COLORS.warning }]}>
          <Text style={[styles.cardTitle, { color: COLORS.warning }]}>
            📋 Checklist Verifikasi
          </Text>
          <Text style={styles.checkItem}>
            ✅ State formatnya:{' '}
            <Text style={{ fontFamily: 'monospace', color: COLORS.primary }}>
              MasteryLevel-DifficultyLevel-FlowZone
            </Text>
          </Text>
          <Text style={styles.checkItem}>
            ✅ Contoh benar:{' '}
            <Text style={{ fontFamily: 'monospace', color: COLORS.success }}>
              Medium_M-Normal_D-In_Flow_Zone
            </Text>
          </Text>
          <Text style={styles.checkItem}>
            ✅ Action salah satu dari: Increase / Decrease / Maintain
          </Text>
          <Text style={styles.checkItem}>
            ✅ nextDifficulty salah satu dari: Easy_D / Normal_D / Hard_D
          </Text>
          <Text style={[styles.checkItem, { color: COLORS.danger }]}>
            ⚠ Jika policy kosong, isi dokumen dda_config/q_table di Firestore dengan field{' '}
            <Text style={{ fontFamily: 'monospace' }}>policy: {'{}'}</Text> berisi mapping state→action.
          </Text>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: {
    padding: 16,
  },
  header: {
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  headerSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 14,
    lineHeight: 18,
  },
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  resultBox: {
    marginTop: 14,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  resultLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
  },
  resultValue: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
    flexShrink: 1,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 6,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  checkItem: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginVertical: 3,
    lineHeight: 18,
  },
});
