/**
 * ExerciseCard.js
 *
 * Halaman "exercise" dalam PagerView MateriScreen.
 * Menerima satu block bertipe interactive_check dan merender:
 *   - format: 'true_false'     → QuizTFContent (dari learn/quiz-tf.js)
 *   - format: 'multiple_choice' → MateriMCCheck (komponen lokal tanpa BKT)
 *
 * Data adapter terpusat di sini: mengubah struktur block Firestore
 * ke format item.content.* yang diharapkan komponen quiz eksisting.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import MateriTFCheck from './MateriTFCheck';
import MateriMCCheck from './MateriMCCheck';

/**
 * @param {object} block      — block bertipe interactive_check dari Firestore
 * @param {Function} handleNext — () => void untuk maju ke halaman berikutnya
 * @param {number} pageIndex  — indeks halaman PagerView (untuk FeedbackProvider)
 * @param {number} totalPages — jumlah total halaman
 */
export default function ExerciseCard({ block, handleNext, pageIndex, totalPages }) {
  if (block.format === 'true_false') {
    return (
      <View style={styles.container}>
        <MateriTFCheck
          block={block}
          handleNext={handleNext}
          index={pageIndex}
        />
      </View>
    );
  }

  if (block.format === 'multiple_choice') {
    return (
      <View style={styles.container}>
        <MateriMCCheck
          block={block}
          handleNext={handleNext}
          index={pageIndex}
        />
      </View>
    );
  }

  // Fallback jika format tidak dikenali
  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
});
