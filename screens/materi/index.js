/**
 * screens/materi/index.js  (menggantikan ReadDocumentScreen)
 *
 * Halaman Materi — dibaca dari koleksi Firestore `materials/{submoduleId}`.
 * Layout: PagerView dengan smart grouping:
 *   - Blok text + example berurutan → satu ReadingCard (halaman baca)
 *   - Blok interactive_check → satu ExerciseCard (halaman soal)
 *   - Halaman terakhir → FinishCard (navigasi ke bank soal)
 *
 * ⚠️  TIDAK ada interaksi dengan: bkt, bkt_history, DDA, BKT update.
 *     Ini murni halaman belajar dengan comprehension check lokal.
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  SafeAreaView,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { Appbar, ProgressBar, Text, Dialog, Portal, Button as PaperButton, Text as PaperText } from 'react-native-paper';
import PagerView from 'react-native-pager-view';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { RFValue } from 'react-native-responsive-fontsize';

import { db, progressCollection, FieldValue } from '../../services/firebase';
import FeedbackProvider from '../learn/feedback';
import ReadingCard from './ReadingCard';
import ExerciseCard from './ExerciseCard';
import ScreenLoading from '../../components/ScreenLoading';
import FocusAwareStatusBar from '../../components/FocusAwareStatusBar';
import theme from '../../config/theme';
import { standardScreenHeigh } from '../../config/constants';
import ReportModal from '../../components/ReportModal';
import { useAuth } from '../../components/AuthProvider';

const { width } = Dimensions.get('window');

// ─── Smart Grouping ─────────────────────────────────────────────────────────
/**
 * Mengubah flat array content_blocks menjadi halaman-halaman PagerView:
 *   - Blok text/example berurutan → { type: 'reading', blocks: [...] }
 *   - Setiap interactive_check    → { type: 'exercise', block: {...} }
 *   - Satu halaman finish         → { type: 'finish' }
 */
function groupBlocks(contentBlocks = []) {
  const pages = [];
  let currentGroup = [];

  for (const block of contentBlocks) {
    if (block.type === 'interactive_check') {
      if (currentGroup.length > 0) {
        pages.push({ type: 'reading', blocks: currentGroup });
        currentGroup = [];
      }
      pages.push({ type: 'exercise', block });
    } else {
      // text | example
      currentGroup.push(block);
    }
  }

  if (currentGroup.length > 0) {
    pages.push({ type: 'reading', blocks: currentGroup });
  }

  pages.push({ type: 'finish' });
  return pages;
}

import { usePoin } from '../../components/Poin';

// ─── Finish Card ─────────────────────────────────────────────────────────────
function FinishCard({ submoduleId, submoduleName }) {
  const navigation = useNavigation();
  const route = useRoute();
  const { addPoin } = usePoin();
  const { user } = useAuth();

  useEffect(() => {
    // Beri poin +5 ketika pengguna selesai membaca materi (mencapai halaman ini)
    addPoin(5, true);

    // Tandai progress baca materi sebagai Selesai (done: true) di Firestore
    if (user?.user_id && route.params?.id && route.params?.contentType) {
      const progressDocRef = progressCollection.doc(`${user.user_id}`);
      progressDocRef.set(
        {
          progress: {
            [`${route.params.contentType}_${route.params.id}`]: {
              done: true,
              try: FieldValue.increment(1),
            },
          },
        },
        { merge: true }
      ).catch(err => console.log('Gagal simpan progress baca materi:', err));
    }
  }, []);

  const handleGoToQuiz = () => {
    navigation.replace('PlayQuizScreen', {
      submoduleId,
      contentType: route.params?.contentType,
      id: route.params?.id,
      nextItem: route.params?.nextItem,
    });
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  return (
    <View style={finishStyles.container}>
      <View style={finishStyles.iconWrap}>
        <Icon name="book-check-outline" size={72} color={theme.colors.primary} />
      </View>

      <Text style={finishStyles.title}>Materi Selesai! 🎉</Text>
      <Text style={finishStyles.subtitle}>
        Kamu sudah membaca seluruh materi{'\n'}
        <Text style={finishStyles.bold}>{submoduleName}</Text>
      </Text>

      <Text style={finishStyles.hint}>
        Siap untuk latihan soal?
      </Text>

      <TouchableOpacity
        style={finishStyles.quizBtn}
        onPress={handleGoToQuiz}
        activeOpacity={0.85}
      >
        <Icon name="gamepad-variant-outline" size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
        <Text style={finishStyles.quizBtnText}>Mulai Latihan Soal</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={finishStyles.backBtn}
        onPress={handleGoBack}
        activeOpacity={0.7}
      >
        <Text style={finishStyles.backBtnText}>Kembali ke Beranda</Text>
      </TouchableOpacity>
    </View>
  );
}

const finishStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: '#FFFFFF',
  },
  iconWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F0EBF8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  title: {
    fontSize: RFValue(22, standardScreenHeigh),
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 12,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  subtitle: {
    fontSize: RFValue(15, standardScreenHeigh),
    color: '#555',
    textAlign: 'center',
    lineHeight: RFValue(22, standardScreenHeigh),
    marginBottom: 8,
  },
  bold: {
    fontWeight: '700',
    color: theme.colors.primary,
  },
  hint: {
    fontSize: RFValue(14, standardScreenHeigh),
    color: theme.colors.greyDark,
    marginBottom: 28,
    textAlign: 'center',
  },
  quizBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 28,
    width: '100%',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  quizBtnText: {
    color: '#FFFFFF',
    fontSize: RFValue(16, standardScreenHeigh),
    fontWeight: '700',
  },
  backBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  backBtnText: {
    color: theme.colors.greyDark,
    fontSize: RFValue(14, standardScreenHeigh),
  },
});

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function MateriScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const pagerRef = useRef(null);
  const lastProcessedIndex = useRef(-1);

  const [loading, setLoading] = useState(true);
  const [submoduleName, setSubmoduleName] = useState('');
  const [pages, setPages] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);

  const [reportVisible, setReportVisible] = useState(false);
  const { user } = useAuth();
  const { addPoin } = usePoin();

  const [exitDialogVisible, setExitDialogVisible] = useState(false);
  const [exitAction, setExitAction] = useState(null);
  const isCompleted = useRef(false);

  useEffect(() => {
    const beforeRemove = (e) => {
      if (isCompleted.current) return;
      
      e.preventDefault();
      setExitAction(e.data.action);
      setExitDialogVisible(true);
    };
    navigation.addListener("beforeRemove", beforeRemove);
    return () => {
      navigation.removeListener("beforeRemove", beforeRemove);
    };
  }, [navigation]);
  // ── Fetch data dari Firestore ──────────────────────────────────────────────
  useEffect(() => {
    const submoduleId = route.params?.submoduleId || route.params?.id;
    if (!submoduleId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    db.collection('materials')
      .doc(String(submoduleId))
      .get({ source: 'server' })
      .then((doc) => {
        if (doc.exists) {
          const data = doc.data();
          setSubmoduleName(data.submodule_name || '');
          setPages(groupBlocks(data.content_blocks || []));
        }
      })
      .catch((err) => {
        console.warn('[MateriScreen] Gagal fetch Firestore:', err);
      })
      .finally(() => setLoading(false));
  }, [route.params?.submoduleId, route.params?.id]);

  // ── Set header title ───────────────────────────────────────────────────────
  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  // ── Progress (0–1) ────────────────────────────────────────────────────────
  const progress = pages.length > 0 ? currentPage / (pages.length - 1) : 0;

  // ── Cek Penyelesaian (Sampai di halaman terakhir) ─────────────────────────
  useEffect(() => {
    if (pages.length > 0 && currentPage === pages.length - 1) {
      if (!isCompleted.current) {
        isCompleted.current = true;
        addPoin(5, true);

        if (user?.user_id && route.params?.id && route.params?.contentType) {
          const progressDocRef = progressCollection.doc(`${user.user_id}`);
          progressDocRef.set(
            {
              progress: {
                [`${route.params.contentType}_${route.params.id}`]: {
                  done: true,
                  try: FieldValue.increment(1),
                },
              },
            },
            { merge: true }
          ).catch(err => console.log('Gagal simpan progress baca materi:', err));
        }
      }
    }
  }, [currentPage, pages.length]);

  // ── handleNext untuk PagerView ─────────────────────────────────────────────
  // Menerima pageIndex, mengembalikan fungsi () yang memindahkan halaman.
  const handleNext = useCallback(
    (currentIndex) => () => {
      if (lastProcessedIndex.current === currentIndex) return;
      lastProcessedIndex.current = currentIndex;

      const nextIndex = currentIndex + 1;
      if (nextIndex < pages.length) {
        pagerRef.current?.setPage(nextIndex);
        setCurrentPage(nextIndex);
      }
    },
    [pages.length]
  );



  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <ScreenLoading />
      </SafeAreaView>
    );
  }

  const submoduleId = route.params?.submoduleId || route.params?.id;

  return (
    <SafeAreaView style={styles.root}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />

      {/* ── Sticky Header ────────────────────────────────────────────────── */}
      <View style={[styles.header, { paddingTop: insets.top + 4 }]}>
        <TouchableOpacity
          onPress={() => {
            if (currentPage > 0) {
              pagerRef.current?.setPage(currentPage - 1);
            } else {
              navigation.goBack();
            }
          }}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="chevron-left" size={28} color="#1A1A2E" />
        </TouchableOpacity>

        <Text
          style={styles.headerTitle}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {submoduleName}
        </Text>
        
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <TouchableOpacity onPress={() => setReportVisible(true)} style={{ padding: 5 }}>
            <Icon name="flag-outline" size={24} color={theme.colors.red} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.homeBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon name="home-outline" size={24} color="#1A1A2E" />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Progress Bar ─────────────────────────────────────────────────── */}
      <ProgressBar
        progress={progress}
        color={theme.colors.accent}
        style={styles.progressBar}
      />

      {/* ── PagerView ────────────────────────────────────────────────────── */}
      <FeedbackProvider handleNext={handleNext}>
        <PagerView
          ref={pagerRef}
          style={styles.pager}
          initialPage={0}
          scrollEnabled={false}
          onPageSelected={(e) => {
            setCurrentPage(e.nativeEvent.position);
            // Reset lastProcessedIndex agar bisa maju lagi dari halaman ini
            lastProcessedIndex.current = -1;
          }}
        >
          {pages.map((page, idx) => {
            if (page.type === 'reading') {
              return (
                <View key={`reading_${idx}`} style={styles.page}>
                  <ReadingCard
                    blocks={page.blocks}
                    onNext={handleNext(idx)}
                    pageIndex={idx}
                    totalPages={pages.length}
                    isLastPage={idx === pages.length - 2}
                  />
                </View>
              );
            }

            if (page.type === 'exercise') {
              return (
                <View key={`exercise_${idx}`} style={styles.page}>
                  <ExerciseCard
                    block={page.block}
                    handleNext={handleNext(idx)}
                    pageIndex={idx}
                    totalPages={pages.length}
                  />
                </View>
              );
            }

            if (page.type === 'finish') {
              return (
                <View key="finish" style={styles.page}>
                  <FinishCard
                    submoduleId={submoduleId}
                    submoduleName={submoduleName}
                  />
                </View>
              );
            }

            return null;
          })}
        </PagerView>
      </FeedbackProvider>

      <ReportModal 
        visible={reportVisible} 
        onDismiss={() => setReportVisible(false)} 
        itemId={submoduleId}
        type="materi"
        userId={user?.user_id}
        pageInfo={`Halaman ${currentPage + 1} dari ${pages.length} (${pages[currentPage]?.type || 'unknown'})`}
      />
      <Portal>
        <Dialog visible={exitDialogVisible} onDismiss={() => setExitDialogVisible(false)}>
          <Dialog.Title>Keluar dari Materi?</Dialog.Title>
          <Dialog.Content>
            <PaperText style={{ fontSize: 16 }}>Apakah Anda yakin ingin keluar? Anda belum menyelesaikan seluruh materi ini, sehingga progres dan poin belum disimpan.</PaperText>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setExitDialogVisible(false)}>Batal</PaperButton>
            <PaperButton 
              textColor="#D32F2F"
              onPress={() => {
                setExitDialogVisible(false);
                isCompleted.current = true;
                if (exitAction) navigation.dispatch(exitAction);
              }}>Keluar</PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 0,
    // subtle shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  backBtn: {
    padding: 4,
    marginRight: 4,
  },
  homeBtn: {
    padding: 4,
    marginLeft: 4,
  },
  headerTitle: {
    flex: 1,
    fontSize: RFValue(15, standardScreenHeigh),
    fontWeight: '700',
    color: '#1A1A2E',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginHorizontal: 4,
  },
  pageCounter: {
    backgroundColor: '#F0EBF8',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pageCounterText: {
    fontSize: RFValue(12, standardScreenHeigh),
    color: theme.colors.primary,
    fontWeight: '700',
  },

  // Progress bar
  progressBar: {
    height: 5,
    backgroundColor: '#E8E8F0',
  },

  // PagerView
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
});
