/**
 * MateriMCCheck.js
 *
 * Komponen pilihan ganda ringan untuk halaman Materi (comprehension check).
 * - Tidak ada BKT / DDA / Firebase write sama sekali
 * - Menggunakan FeedbackProvider (type:'test') agar explanation selalu muncul
 *   untuk jawaban benar maupun salah, dan selalu lanjut ke halaman berikutnya
 * - Penampilan mengikuti quiz-mc.js (warna acak per opsi, selected border)
 */

import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Button, Text } from 'react-native-paper';
import Markdown from 'react-native-markdown-display';
import { useDimensions } from '@react-native-community/hooks';
import randomColor from 'randomcolor';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { RFValue } from 'react-native-responsive-fontsize';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { useFeedback } from '../learn/feedback';
import theme from '../../config/theme';
import { standardScreenHeigh } from '../../config/constants';

/** Fisher-Yates shuffle — tidak butuh lodash */
function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * @param {object} block   — raw block dari Firestore (format interactive_check / multiple_choice)
 * @param {Function} handleNext — fungsi () => void untuk maju ke halaman berikutnya
 * @param {number} index   — indeks halaman PagerView saat ini (untuk showFeedback)
 */
export default function MateriMCCheck({ block, handleNext, index }) {
  const { window: { width } } = useDimensions();
  const { showFeedback, isShown } = useFeedback();
  const [selected, setSelected] = useState(null);

  // Bangun shuffled options dengan warna acak (sekali saja, via useState initializer)
  const [shuffledOptions] = useState(() =>
    shuffleArray(
      (block.options || []).map((opt) => ({
        value: String(opt),
        backgroundColor: randomColor({ luminosity: 'light' }),
      }))
    )
  );

  const correctStr = String(block.correct_answer);

  const handleCheck = () => {
    if (!selected || isShown) return;
    const isCorrect = selected === correctStr;

    // type:'test' → FeedbackProvider menampilkan explanation untuk benar/salah
    // dan SELALU memanggil handleNext setelah user tap "Lanjutkan"
    showFeedback({
      isCorrect,
      correctAnswer: correctStr,
      poin: 0,
      handleNext,
      index,
      correctSentence: block.explanation || '',
      type: 'materi-check',
    });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Label soal */}
      <View style={styles.labelRow}>
        <Icon name="head-question-outline" size={18} color={theme.colors.primary} />
        <Text style={styles.label}>Cek Pemahaman</Text>
      </View>

      {/* Pertanyaan */}
      <View style={{ width: width - 48, marginBottom: 16 }}>
        <Markdown style={{ body: styles.question }}>
          {block.question}
        </Markdown>
      </View>

      {/* Kalimat contoh (opsional) */}
      {!!block.sentence && (
        <View style={[styles.sentenceBox, { width: width - 48 }]}>
          <Text style={styles.sentenceText}>{block.sentence}</Text>
        </View>
      )}

      {/* Opsi jawaban */}
      <View style={styles.optionsGrid}>
        {shuffledOptions.map(({ value, backgroundColor }) => {
          const isSelected = selected === value;
          return (
            <TouchableOpacity
              key={value}
              onPress={() => !isShown && setSelected(value)}
              activeOpacity={0.8}
              disabled={isShown}
              style={[
                styles.optionBtn,
                { backgroundColor, width: width - 48 },
                isSelected && styles.optionSelected,
              ]}
            >
              <Markdown style={{ body: styles.optionText, em: { fontStyle: 'italic' } }}>
                {value}
              </Markdown>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Tombol periksa */}
      <Button
        disabled={!selected || isShown}
        onPress={handleCheck}
        mode="contained"
        color={theme.colors.primary}
        style={[styles.checkBtn, { width: width * 0.8 }]}
        icon={(p) => <Icon {...p} size={22} name="check" />}
        contentStyle={{ height: RFValue(50, standardScreenHeigh) }}
      >
        Periksa Jawaban
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: 'center',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  label: {
    marginLeft: 6,
    fontSize: RFValue(13, standardScreenHeigh),
    color: theme.colors.primary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  question: {
    fontSize: RFValue(16, standardScreenHeigh),
    color: '#1A1A2E',
    lineHeight: RFValue(24, standardScreenHeigh),
    marginBottom: 16,
    textAlign: 'justify',
    fontWeight: '500',
  },
  sentenceBox: {
    backgroundColor: '#F0EBF8',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
    padding: 14,
    marginBottom: 20,
  },
  sentenceText: {
    fontSize: RFValue(15, standardScreenHeigh),
    color: theme.colors.primary,
    fontStyle: 'italic',
    lineHeight: RFValue(22, standardScreenHeigh),
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 10,
  },
  optionBtn: {
    minHeight: wp('21%'),
    borderRadius: 14,
    padding: 12,
    margin: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionSelected: {
    borderWidth: 3,
    borderColor: theme.colors.accent,
  },
  optionText: {
    fontSize: RFValue(14, standardScreenHeigh),
    textAlign: 'center',
    color: '#1A1A2E',
    fontWeight: '500',
  },
  checkBtn: {
    borderRadius: 12,
    marginTop: 4,
  },
});
