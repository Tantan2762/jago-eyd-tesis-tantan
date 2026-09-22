/**
 * ReadingCard.js
 *
 * Halaman "reading" dalam PagerView MateriScreen.
 * Merender satu kelompok blocks bertipe text dan/atau example
 * dalam satu halaman slide yang bisa di-scroll secara vertikal.
 *
 * Tipografi:
 *   - Sub-heading (baris pertama value sebelum '\n'): Serif bold, centered
 *   - Body text   : Sans-serif, left-aligned
 *   - Example box : Background abu-abu, list per baris
 *
 * Markdown ringan di dalam value ditangani oleh react-native-markdown-display.
 */

import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Text } from 'react-native-paper';
import Markdown from 'react-native-markdown-display';
import { RFValue } from 'react-native-responsive-fontsize';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { useDimensions } from '@react-native-community/hooks';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import theme from '../../config/theme';
import { standardScreenHeigh } from '../../config/constants';

// ─── Markdown style rules ────────────────────────────────────────────────────
const markdownBodyStyle = {
  body: {
    fontSize: RFValue(15, standardScreenHeigh),
    lineHeight: RFValue(24, standardScreenHeigh),
    color: '#2D2D3A',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  strong: {
    fontWeight: '700',
    color: theme.colors.primary,
  },
  em: {
    fontStyle: 'italic',
    color: '#4A4A6A',
  },
  code_inline: {
    backgroundColor: '#EDE9F6',
    color: theme.colors.primary,
    paddingHorizontal: 4,
    borderRadius: 4,
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    fontSize: RFValue(14, standardScreenHeigh),
  },
};

const markdownExampleStyle = {
  ...markdownBodyStyle,
  body: {
    ...markdownBodyStyle.body,
    color: '#3D3D5C',
    fontSize: RFValue(14, standardScreenHeigh),
  },
};

// ─── Render satu text block ──────────────────────────────────────────────────
function TextBlock({ value = '', usableWidth }) {
  const safeValue = typeof value === 'string' ? value : String(value || '');
  const newlineIdx = safeValue.indexOf('\n');
  const hasHeading = newlineIdx !== -1;

  if (hasHeading) {
    const heading = safeValue.slice(0, newlineIdx).trim();
    const body = safeValue.slice(newlineIdx + 1).trim();
    return (
      <View style={styles.textBlockContainer}>
        {/* Sub-heading: centered, serif-like bold */}
        {!!heading && <Text style={styles.subHeading}>{heading}</Text>}
        {/* Body: left-aligned, markdown */}
        {!!body && (
          <Markdown style={markdownBodyStyle}>
            {body}
          </Markdown>
        )}
      </View>
    );
  }

  // Tidak ada heading — render seluruh value sebagai body
  return (
    <View style={styles.textBlockContainer}>
      <Markdown style={markdownBodyStyle}>{safeValue}</Markdown>
    </View>
  );
}

// ─── Render satu example block ───────────────────────────────────────────────
function ExampleBlock({ value = '', usableWidth }) {
  const safeValue = typeof value === 'string' ? value : String(value || '');
  // Pisahkan per baris; header adalah baris yang diikuti tanda ':'
  const lines = safeValue.split('\n').filter((l) => l.trim() !== '');

  return (
    <View style={styles.exampleBox}>
      <View style={styles.exampleLabelRow}>
        <Icon name="format-quote-open" size={16} color={theme.colors.greyDark} />
        <Text style={styles.exampleLabel}>Contoh</Text>
      </View>

      {lines.map((line, i) => {
        const trimmed = line.trim();
        // Baris yang merupakan kategori/sub-header (diakhiri ':' atau dimulai dengan nama kategori)
        const isCategoryHeader =
          trimmed.endsWith(':') ||
          (trimmed.includes(':') && trimmed.indexOf(':') < 30);

        if (isCategoryHeader) {
          return (
            <Text key={`header_${i}`} style={styles.exampleCategoryHeader}>
              {trimmed}
            </Text>
          );
        }

        // Baris dengan bullet otomatis dari markdown (- atau *)
        const hasBullet = trimmed.startsWith('-') || trimmed.startsWith('•') || trimmed.startsWith('*');
        return (
          <Markdown key={`item_${i}`} style={markdownExampleStyle}>
            {hasBullet ? trimmed : `• ${trimmed}`}
          </Markdown>
        );
      })}
    </View>
  );
}

// ─── ReadingCard utama ───────────────────────────────────────────────────────
/**
 * @param {Array}    blocks      — array of {type:'text'|'example', value, block_id}
 * @param {Function} onNext      — callback saat tombol "Lanjut" ditekan
 * @param {number}   pageIndex   — indeks halaman ini di PagerView
 * @param {number}   totalPages  — total halaman (untuk tombol terakhir)
 * @param {boolean}  isLastPage  — true jika ini halaman terakhir sebelum finish
 */
export default function ReadingCard({ blocks = [], onNext, pageIndex, totalPages, isLastPage }) {
  const { window: { width } } = useDimensions();
  const usableWidth = width - 40; // padding kiri+kanan 20

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {blocks.map((block, idx) => {
          if (!block) return null;
          if (block.type === 'text') {
            return (
              <TextBlock
                key={block.block_id || `text_${idx}`}
                value={block.value}
                usableWidth={usableWidth}
              />
            );
          }
          if (block.type === 'example') {
            return (
              <ExampleBlock
                key={block.block_id || `example_${idx}`}
                value={block.value}
                usableWidth={usableWidth}
              />
            );
          }
          return null;
        })}

        {/* Spacer agar konten tidak tertutup tombol */}
        <View style={{ height: 80 }} />
      </ScrollView>

      {/* Tombol lanjut — sticky di bawah */}
      <View style={styles.nextBtnWrapper}>
        <TouchableOpacity
          style={[styles.nextBtn, { width: width * 0.88 }]}
          onPress={onNext}
          activeOpacity={0.85}
        >
          <Text style={styles.nextBtnText}>
            {isLastPage ? 'Mulai Latihan Soal →' : 'Lanjut →'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },

  // TextBlock
  textBlockContainer: {
    marginBottom: 20,
  },
  subHeading: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: RFValue(17, standardScreenHeigh),
    fontWeight: '700',
    color: '#1A1A2E',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: 0.2,
  },

  // ExampleBlock
  exampleBox: {
    backgroundColor: '#F5F4FA',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.secondary,
  },
  exampleLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  exampleLabel: {
    marginLeft: 4,
    fontSize: RFValue(11, standardScreenHeigh),
    color: theme.colors.greyDark,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  exampleCategoryHeader: {
    fontSize: RFValue(13, standardScreenHeigh),
    fontWeight: '700',
    color: theme.colors.primary,
    marginTop: 8,
    marginBottom: 2,
  },

  // Next button
  nextBtnWrapper: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  nextBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  nextBtnText: {
    color: '#FFFFFF',
    fontSize: RFValue(16, standardScreenHeigh),
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
