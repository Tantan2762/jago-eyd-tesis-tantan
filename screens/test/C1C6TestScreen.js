import React, { useState, useEffect } from 'react';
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
import QuizTFBKTContent from '../learn/quiz-tf-bkt';
import QuizMCContent from '../learn/quiz-mc';
import QuizFillBlankContent from '../learn/quiz-fill-blank';
import QuizHighlightErrorContent from '../learn/quiz-highlight-error';
import QuizChooseBestContent from '../learn/quiz-choose-best';
import QuizConstructTokensContent from '../learn/quiz-construct-tokens';
import FeedbackProvider from '../learn/feedback';
import EndPublicPlay from '../play-quiz/end';
import PagerView from 'react-native-pager-view';
import { questionBankCollection } from '../../services/firebase';

const COLORS = {
  bg: '#0F1117',
  card: '#1A1D27',
  border: '#2A2D3E',
  primary: '#6C63FF',
  success: '#4ADE80',
  textPrimary: '#F0F0FF',
  textSecondary: '#9CA3AF',
  warning: '#FACC15',
};

const DUMMY_BKT = { PL: 0.5, PI: 0.5, PG: 0.5, PS: 0.5, timestamp: new Date().toISOString() };

export default function C1C6TestScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [questionsList, setQuestionsList] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [bkt, setBKT] = useState(DUMMY_BKT);
  const firstAttemptedIds = React.useRef(new Set());
  const group = React.useRef({ id: 'test-group' });
  const pagerViewRef = React.useRef(null);

  // Fungsi untuk mengambil 5 soal spesifik berdasarkan tipe (C1-C6)
  const fetchTestQuestion = async (targetType) => {
    setLoading(true);
    setErrorMsg('');
    setQuestionsList([]);
    setCurrentIndex(0);
    try {
      // Cari sampai 5 soal bertipe targetType dari question_bank
      const snapshot = await questionBankCollection.get();
      let foundSoal = [];
      
      for (const doc of snapshot.docs) {
        const data = doc.data();
        if (data.soal && Array.isArray(data.soal)) {
          const matched = data.soal.filter(s => s.type === targetType);
          for (const match of matched) {
             match.activity_id = doc.id;
             foundSoal.push(match);
             if (foundSoal.length >= 5) break;
          }
        }
        if (foundSoal.length >= 5) break;
      }

      if (foundSoal.length > 0) {
        setQuestionsList(foundSoal);
      } else {
        setErrorMsg(`Soal dengan tipe '${targetType}' tidak ditemukan di seluruh question_bank.`);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = (index) => () => {
    pagerViewRef?.current?.setPage(index + 1);
    setCurrentIndex(index + 1);
  };

  const handleFinish = () => {
    setQuestionsList([]);
    setCurrentIndex(0);
  };

  if (questionsList.length > 0) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: '#FFFFFF' }]}>
        <TouchableOpacity style={styles.backBtn} onPress={handleFinish}>
          <Text style={styles.backBtnText}>⬅ Kembali ke Menu Test</Text>
        </TouchableOpacity>
        <FeedbackProvider handleNext={handleNext}>
          <PagerView
            ref={pagerViewRef}
            style={{ flex: 1 }}
            initialPage={0}
            scrollEnabled={false}
          >
            {questionsList.map((item, index) => (
              <View key={index} style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
                {item.type === 'true_false' && (
                  <QuizTFBKTContent
                    item={item}
                    handleNext={handleNext(index)}
                    index={index}
                    length={questionsList.length}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id || 'test-user'}
                    waktu={Date.now()}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                    testMode="DEV_TEST"
                  />
                )}
                {(item.type === 'quiz-mc' || item.type === 'multiple_choice_4' || item.type === 'quiz_mc') && (
                  <QuizMCContent
                    item={item}
                    handleNext={handleNext(index)}
                    index={index}
                    length={questionsList.length}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id || 'test-user'}
                    waktu={Date.now()}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                    testMode="DEV_TEST"
                  />
                )}
                {item.type === 'fill_in_blank' && (
                  <QuizFillBlankContent
                    item={item}
                    handleNext={handleNext(index)}
                    index={index}
                    length={questionsList.length}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id || 'test-user'}
                    waktu={Date.now()}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                    testMode="DEV_TEST"
                  />
                )}
                {item.type === 'highlight_error' && (
                  <QuizHighlightErrorContent
                    item={item}
                    handleNext={handleNext(index)}
                    index={index}
                    length={questionsList.length}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id || 'test-user'}
                    waktu={Date.now()}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                    testMode="DEV_TEST"
                  />
                )}
                {item.type === 'choose_best_version' && (
                  <QuizChooseBestContent
                    item={item}
                    handleNext={handleNext(index)}
                    index={index}
                    length={questionsList.length}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id || 'test-user'}
                    waktu={Date.now()}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                    testMode="DEV_TEST"
                  />
                )}
                {item.type === 'construct_from_tokens' && (
                  <QuizConstructTokensContent
                    item={item}
                    handleNext={handleNext(index)}
                    index={index}
                    length={questionsList.length}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id || 'test-user'}
                    waktu={Date.now()}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                    testMode="DEV_TEST"
                  />
                )}
              </View>
            ))}
            <View key="end" style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
              <EndPublicPlay bkt={bkt} onFinish={handleFinish} />
            </View>
          </PagerView>
        </FeedbackProvider>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🛠 C1-C6 Feature Tester</Text>
          <Text style={styles.headerSub}>Bypass DDA dan test langsung komponen soal spesifik.</Text>
        </View>

        {errorMsg ? (
           <View style={styles.errorBox}>
              <Text style={{color: COLORS.bg}}>{errorMsg}</Text>
           </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Level C1: Mengingat (True/False)</Text>
          <TouchableOpacity
            style={styles.btn}
            onPress={() => fetchTestQuestion('true_false')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Test Soal C1 (true_false)</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Level C2: Memahami (Multiple Choice)</Text>
          <TouchableOpacity
            style={styles.btn}
            onPress={() => fetchTestQuestion('quiz-mc')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Test Soal C2 (quiz-mc)</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Level C3: Menerapkan (Drag & Drop / Fill Blank)</Text>
          <TouchableOpacity
            style={styles.btn}
            onPress={() => fetchTestQuestion('fill_in_blank')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Test Soal C3 (fill_in_blank)</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Level C4: Menganalisis (Highlight Error)</Text>
          <TouchableOpacity
            style={styles.btn}
            onPress={() => fetchTestQuestion('highlight_error')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Test Soal C4 (highlight_error)</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Level C5: Mengevaluasi (Choose Best Version)</Text>
          <TouchableOpacity
            style={styles.btn}
            onPress={() => fetchTestQuestion('choose_best_version')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Test Soal C5 (choose_best_version)</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Level C6: Mencipta (Construct From Tokens)</Text>
          <TouchableOpacity
            style={styles.btn}
            onPress={() => fetchTestQuestion('construct_from_tokens')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Test Soal C6 (construct_from_tokens)</Text>}
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 16 },
  header: { marginBottom: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  headerSub: { fontSize: 13, color: COLORS.textSecondary },
  card: { backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 12 },
  btn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600' },
  errorBox: { backgroundColor: COLORS.warning, padding: 12, borderRadius: 8, marginBottom: 16 },
  backBtn: { padding: 16, backgroundColor: COLORS.card, borderBottomWidth: 1, borderColor: COLORS.border },
  backBtnText: { color: COLORS.primary, fontWeight: '700' }
});
