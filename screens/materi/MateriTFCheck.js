/**
 * MateriTFCheck.js
 *
 * Komponen Benar / Salah (True/False) ringan untuk halaman Materi (comprehension check).
 * - Tidak ada BKT / DDA / Firebase write sama sekali
 * - Menggunakan FeedbackProvider (type:'materi-check') agar explanation selalu muncul
 *   untuk jawaban benar maupun salah, dan dapat diulang jika salah (Perbaiki)
 * - Tampilan konsisten dengan MateriMCCheck (label rapi, sentence box, card opsi, tombol periksa)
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
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { RFValue } from 'react-native-responsive-fontsize';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { useFeedback } from '../learn/feedback';
import theme from '../../config/theme';
import { standardScreenHeigh } from '../../config/constants';

/**
 * @param {object} block        — raw block dari Firestore (format interactive_check / true_false)
 * @param {Function} handleNext — fungsi () => void untuk maju ke halaman berikutnya
 * @param {number} index        — indeks halaman PagerView saat ini (untuk showFeedback)
 */
export default function MateriTFCheck({ block, handleNext, index }) {
  const { window: { width } } = useDimensions();
  const { showFeedback, isShown } = useFeedback();
  const [selected, setSelected] = useState(null);

  // Normalisasi correct_answer ke string ('true' / 'false' / string lainnya)
  const correctStr = String(block.correct_answer).toLowerCase();

  // Bangun opsi: default Benar / Salah, atau opsi kustom jika array of string
  const options = React.useMemo(() => {
    if (Array.isArray(block.options) && block.options.length === 2 && typeof block.options[0] === 'string' && block.options[0] !== 'true' && block.options[0] !== 'false') {
      return [
        { value: block.options[0], label: block.options[0], backgroundColor: '#E8F5E9' },
        { value: block.options[1], label: block.options[1], backgroundColor: '#FFEBEE' },
      ];
    }
    return [
      { value: 'true', label: 'Benar', backgroundColor: '#E8F5E9' },
      { value: 'false', label: 'Salah', backgroundColor: '#FFEBEE' },
    ];
  }, [block.options]);

  const handleCheck = () => {
    if (!selected || isShown) return;
    const isCorrect = String(selected).toLowerCase() === correctStr;

    showFeedback({
      isCorrect,
      correctAnswer: correctStr === 'true' ? 'Benar' : (correctStr === 'false' ? 'Salah' : correctStr),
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
        <Markdown style={{ body: styles.question, em: { fontStyle: 'italic' } }}>
          {block.question || ''}
        </Markdown>
      </View>

      {/* Kalimat contoh (opsional) */}
      {!!block.sentence && (
        <View style={[styles.sentenceBox, { width: width - 48 }]}>
          <Text style={styles.sentenceText}>{block.sentence}</Text>
        </View>
      )}

      {/* Opsi jawaban Benar / Salah */}
      <View style={styles.optionsContainer}>
        {options.map(({ value, label, backgroundColor }) => {
          const isSelected = selected === value;
          return (
            <TouchableOpacity
              key={value}
              onPress={() => !isShown && setSelected(value)}
              activeOpacity={0.8}
              disabled={isShown}
              style={[
                styles.optionBtn,
                { backgroundColor, width: wp('42%') },
                isSelected && styles.optionSelected,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  isSelected && styles.optionTextSelected,
                ]}
              >
                {label}
              </Text>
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
  optionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 28,
  },
  optionBtn: {
    height: wp('22%'),
    borderRadius: 16,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  optionSelected: {
    borderWidth: 3,
    borderColor: theme.colors.accent,
  },
  optionText: {
    fontSize: RFValue(18, standardScreenHeigh),
    textAlign: 'center',
    color: '#1A1A2E',
    fontWeight: '700',
  },
  optionTextSelected: {
    color: theme.colors.primary,
  },
  checkBtn: {
    borderRadius: 12,
    marginTop: 4,
  },
});
