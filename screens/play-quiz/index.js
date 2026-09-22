import {
  Dimensions,
  StyleSheet,
  Text,
  View,
  Alert,
  SafeAreaView,
  TouchableOpacity
} from "react-native";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import FeedbackProvider from "../learn/feedback";
import PagerView from "react-native-pager-view";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import {
  useRoute,
  useNavigation,
  useFocusEffect,
} from "@react-navigation/native";
import api from "../../services/api";
import * as cheerio from "cheerio";
import theme from "../../config/theme";
import { useDimensions } from "@react-native-community/hooks";
import { usePoin } from "../../components/Poin";
import EndPublicPlay from "./end";
import { ProgressBar, Button } from "react-native-paper";
import upperFirst from "lodash/upperFirst";
import Loading from "../../components/Loading";
import QuizContent from "../learn/quiz";
import QuizTFContent from "../learn/quiz-tf";
import QuizMCContent from "../learn/quiz-mc";
import QuizFillBlankContent from "../learn/quiz-fill-blank";
import QuizHighlightErrorContent from "../learn/quiz-highlight-error";
import QuizChooseBestContent from "../learn/quiz-choose-best";
import QuizConstructTokensContent from "../learn/quiz-construct-tokens";
import QuizTFBKTContent from "../learn/quiz-tf-bkt";
import {
  FieldValue,
  missionsCollection,
  soal_AF_Collection,
  questionBankCollection,
  userCollection,
  bktCollection,
  progressCollection,
  settingsDoc
} from "../../services/firebase";
import { useAuth } from "../../components/AuthProvider";
import apiStudent from "../../services/apiStudent";
import groupBy from "lodash/groupBy";
import { loadPolicyTable, getCurrentState } from "../../services/DDAService";
import { db } from "../../services/firebase";
import ReportModal from "../../components/ReportModal";

function getType(type) {
  switch (type) {
    case "true_false":
      return "quiz-tf";
    case "multiple_choices":
    default:
      return "quiz";
  }
}

function randomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Helper DDA lokal super-cepat tanpa lag jaringan
function getNextDDADifficulty(currentPL, currentDifficulty, policyTable) {
  const mapping = { 'mudah': 'Easy_D', 'sedang': 'Normal_D', 'sukar': 'Hard_D' };
  const revMapping = { 'Easy_D': 'mudah', 'Normal_D': 'sedang', 'Hard_D': 'sukar' };
  const diffLevels = ['Easy_D', 'Normal_D', 'Hard_D'];

  const pl = typeof currentPL === 'number' ? currentPL : 0.5;
  let masteryLevel = 'High_M';
  if (pl < 0.4) masteryLevel = 'Low_M';
  else if (pl < 0.7) masteryLevel = 'Medium_M';

  const diffLevel = mapping[currentDifficulty] || 'Normal_D';
  const mIdx = ['Low_M', 'Medium_M', 'High_M'].indexOf(masteryLevel);
  const dIdx = diffLevels.indexOf(diffLevel);
  const gap = dIdx - mIdx;
  const flowZone = gap >= 1 ? 'Anxiety_Zone' : (gap <= -1 ? 'Bored_Zone' : 'In_Flow_Zone');

  const currentState = `${masteryLevel}-${diffLevel}-${flowZone}`;
  const action = policyTable?.[currentState] || 'Maintain';

  let nextDiffLevel = diffLevel;
  const curIdx = diffLevels.indexOf(diffLevel);
  if (action === 'Increase') {
    nextDiffLevel = diffLevels[Math.min(diffLevels.length - 1, curIdx + 1)];
  } else if (action === 'Decrease') {
    nextDiffLevel = diffLevels[Math.max(0, curIdx - 1)];
  }

  return {
    state: currentState,
    action,
    nextDifficulty: revMapping[nextDiffLevel] || 'sedang'
  };
}

const getBaseId = (id) => {
  const strId = String(id);
  const match = strId.match(/^(.*)_[cC]\d+$/);
  if (match) return match[1];
  return strId;
};

export default function PlayQuizScreen() {
  const {
    window: { width, height },
  } = useDimensions();
  const route = useRoute();
  const [loading, setLoading] = useState(false);
  const [shuffleData, setShuffleData] = useState([]);
  const pagerViewRef = useRef();
  const [index, setIndex] = useState(0);
  const { resetPoin, poin } = usePoin();

  // DDA States
  const [allSoal, setAllSoal] = useState({ mudah: [], sedang: [], sukar: [] });
  const [policyTable, setPolicyTable] = useState({});
  const [usedSoalIds, setUsedSoalIds] = useState([]);
  const [usedBaseIds, setUsedBaseIds] = useState([]);
  const lastProcessedIndex = useRef(-1);
  const firstAttemptedIds = useRef(new Set());

  const navigation = useNavigation();
  const [progress, setProgress] = useState(0);
  const { user, setting } = useAuth();
  const progressDocRef = progressCollection.doc(`${user?.user_id}`);
  const group = useRef('');

  const [bkt, setBKT] = useState();
  const [waktu, setWaktu] = useState(new Date());

  const [reportVisible, setReportVisible] = useState(false);

  useEffect(() => {
    const pageTitle = route.params?.subtitle || route.params?.title || 'Latihan';
    const isTest = /test|tes awal|tes akhir/i.test(pageTitle);
    const displayTitle = isTest ? pageTitle : 'Latihan';

    navigation.setOptions({
      headerTitle: displayTitle,
      headerRight: () => (
        <TouchableOpacity onPress={() => setReportVisible(true)} style={{ padding: 5, marginRight: 10 }}>
          <Icon name="flag-outline" size={24} color={theme.colors.red} />
        </TouchableOpacity>
      ),
      gestureEnabled: false,
    });
  }, [index, navigation, shuffleData, setReportVisible, route.params]);

  const isAlertShown = useRef(false);

  useEffect(() => {
    const beforeRemove = (e) => {
      if (isAlertShown.current) return;
      if (index === 10) {
        resetPoin();
        navigation.dispatch(e.data.action);
        return;
      }

      const pageTitle = route.params?.subtitle || route.params?.title || 'Latihan';
      const isTest = /test|tes awal|tes akhir/i.test(pageTitle);
      const displayTitle = isTest ? pageTitle : 'Latihan';
      const actionName = isTest ? 'tes' : 'latihan';

      e.preventDefault();
      isAlertShown.current = true;
      Alert.alert(
        `Keluar ${displayTitle}?`,
        `Apakah Anda yakin ingin keluar? Kemajuan ${actionName} ini akan dibatalkan.`,
        [
          {
            text: "Batal",
            style: "cancel",
            onPress: () => {
              isAlertShown.current = false;
            },
          },
          {
            text: "Keluar",
            style: "destructive",
            onPress: () => {
              isAlertShown.current = false;
              resetPoin();
              return navigation.dispatch(e.data.action);
            },
          },
        ]
      );
    };
    navigation.addListener("beforeRemove", beforeRemove);

    return () => {
      navigation.removeListener("beforeRemove", beforeRemove);
    };
  }, [navigation, index, resetPoin]);

  const handleNext = useCallback(
    (currentIndex) => () => {
      // Cegah double-tap atau eksekusi ganda pada index yang sama
      if (lastProcessedIndex.current === currentIndex) return;
      lastProcessedIndex.current = currentIndex;

      // 1. Pilih soal berikutnya menggunakan kalkulasi DDA lokal (cepat & bebas hang)
      if (shuffleData.length < 10 && allSoal) {
        try {
          const currentDiff = shuffleData[currentIndex]?.difficulty || 'sedang';
          const currentPL = bkt?.PL;
          const { state, action, nextDifficulty } = getNextDDADifficulty(currentPL, currentDiff, policyTable);
          console.log(`[DDA] Current State: ${state} | Action: ${action} | Next Difficulty: ${nextDifficulty}`);

          let availableSoal = allSoal[nextDifficulty]?.filter(s => !usedSoalIds.includes(s.id) && !usedBaseIds.includes(getBaseId(s.id))) || [];
          
          if (availableSoal.length === 0) {
            console.log(`[DDA] Soal ${nextDifficulty} habis! Mencari dari level lain...`);
            availableSoal = [
              ...(allSoal['mudah'] || []),
              ...(allSoal['sedang'] || []),
              ...(allSoal['sukar'] || [])
            ].filter(s => !usedSoalIds.includes(s.id) && !usedBaseIds.includes(getBaseId(s.id)));
          }

          if (availableSoal.length > 0) {
            const randIndex = randomNumber(0, availableSoal.length - 1);
            const nextSoal = availableSoal[randIndex];
            console.log(`[DDA] Terpilih soal ID: ${nextSoal.id} (Difficulty: ${nextSoal.difficulty})`);

            setUsedSoalIds(prev => [...prev, nextSoal.id]);
            setUsedBaseIds(prev => [...prev, getBaseId(nextSoal.id)]);
            setShuffleData(prev => [...prev, nextSoal]);
          }
        } catch (err) {
          console.log("[DDA] Error saat memilih soal berikutnya:", err);
        }
      }

      // 2. Navigasikan PagerView ke halaman berikutnya secara mulus
      const nextPage = currentIndex + 1;
      setTimeout(() => {
        try {
          pagerViewRef?.current?.setPage(nextPage);
        } catch (e) {
          console.log("[PagerView] setPage error:", e);
        }
        setIndex(nextPage);
        setProgress(Math.min(nextPage / 10, 1));
        setWaktu(new Date());
      }, 150);

      // 3. Simpan progress jika sudah selesai 10 soal
      if (nextPage === 10) {
        if (route.params?.contentType && route.params?.id) {
          progressDocRef.set(
            {
              progress: {
                [`${route.params?.contentType}_${route.params?.id}`]: {
                  done: true,
                  try: FieldValue.increment(1),
                },
              },
            },
            { merge: true }
          ).catch(e => console.log("Error save progress:", e));
        }

        if (route.params?.nextItem?.length) {
          progressDocRef.get().then(async (doc) => {
            const data = doc.data();
            await Promise.all(
              route.params?.nextItem?.map?.(async (item) => {
                if (!data?.progress?.[`${item?.contentType}_${item?.id}`]?.done) {
                  await progressDocRef.set(
                    {
                      progress: {
                        [`${item?.contentType}_${item?.id}`]: {
                          start: true,
                          done: false,
                        },
                      },
                    },
                    { merge: true }
                  );
                }
              }) ?? []
            );
          }).catch(e => console.log("Error save nextItem progress:", e));
        }
      }
    },
    [
      shuffleData,
      route.params?.contentType,
      route.params?.id,
      route.params?.nextItem,
      allSoal,
      policyTable,
      usedSoalIds,
      bkt,
      progressDocRef
    ]
  );

  const fetchData = useCallback(
    async (examId) => {
      let tokenToUse = setting?.studentAccessToken;
      if (!tokenToUse) {
        console.log('[PlayQuiz] setting hook belum siap, baca token langsung dari Firestore...');
        const settingsSnap = await settingsDoc.get();
        tokenToUse = settingsSnap.data()?.studentAccessToken;
      }

      if (!tokenToUse) {
        console.log('[PlayQuiz] studentAccessToken tidak ditemukan, fetch gagal.');
        return;
      }

      const headers = {
        Authorization: `Bearer ${tokenToUse}`,
      };

      try {
        // Load Policy Table untuk DDA
        const pTable = await loadPolicyTable(db).catch(() => ({}));
        setPolicyTable(pTable || {});
        console.log("[DDA] Policy Table loaded.");

        // get soal dari koleksi question_bank
        console.log(`[DDA] Mengambil soal dari question_bank submodule ${route.params?.submoduleId}...`);
        const getSoal = await questionBankCollection.doc(`${route.params?.submoduleId}`).get({ source: 'server' });
        
        if (getSoal.exists && getSoal.data() && getSoal.data().soal) { 
          let extractedSoal = getSoal.data().soal;
          
          let soalGroup = { mudah: [], sedang: [], sukar: [] };
          extractedSoal.forEach(soal => {
             let diff = soal.difficulty || 'sedang';
             if (soal.bloom_level) {
                 if (soal.bloom_level <= 2) diff = 'mudah';
                 else if (soal.bloom_level <= 4) diff = 'sedang';
                 else diff = 'sukar';
             }
             
             let calonSoal = { ...soal };
             if (!calonSoal.content) calonSoal.content = {};
             if (!calonSoal.content.correct_sentence) calonSoal.content.correct_sentence = '---';
             if (!calonSoal.content.explanation) calonSoal.content.explanation = '---';
             calonSoal.activity_id = route.params?.submoduleId;
             calonSoal.difficulty = diff;
             
             if (soalGroup[diff]) {
                 soalGroup[diff].push(calonSoal);
             }
          });
          
          setAllSoal(soalGroup);
          console.log(`[DDA] Total soal: ${extractedSoal.length} (Mudah: ${soalGroup.mudah.length}, Sedang: ${soalGroup.sedang.length}, Sukar: ${soalGroup.sukar.length})`);

          // Tentukan soal pertama
          let initialTargetDiff = 'sedang';
          try {
            const currentState = await getCurrentState(user?.user_id, db);
            const [, difficultyRaw] = (currentState || '').split('-');
            const mapping = { 'Easy_D': 'mudah', 'Normal_D': 'sedang', 'Hard_D': 'sukar' };
            initialTargetDiff = mapping[difficultyRaw] || 'sedang';
          } catch (e) {
            console.log("[DDA] Fallback initial state:", e);
          }
          
          let availableSoal = soalGroup[initialTargetDiff];
          if (!availableSoal || availableSoal.length === 0) {
             availableSoal = [...soalGroup['mudah'], ...soalGroup['sedang'], ...soalGroup['sukar']];
          }

          if (availableSoal.length > 0) {
             const firstSoal = availableSoal[randomNumber(0, availableSoal.length - 1)];
             setUsedSoalIds([firstSoal.id]);
             setUsedBaseIds([getBaseId(firstSoal.id)]);
             setShuffleData([firstSoal]);
             console.log(`[DDA] Soal pertama terpilih ID: ${firstSoal.id} (Difficulty: ${firstSoal.difficulty})`);
          } else {
             Alert.alert("Data Kosong", "Tidak ada soal yang ditemukan di bank_soal untuk modul ini.");
             setShuffleData([]);
          }

          // get parameter BKT from firestore
          try {
            const getBKT = await bktCollection.doc(`${route.params?.submoduleId}`).get({ source: 'server' });
            let extractedBKT = getBKT.data();
            const getUser_ = await userCollection.doc(`${user.user_id}`).get({ source: 'server' });
            const usr_ = getUser_.data() || {};
            group.current = usr_.mode || '';

            if (extractedBKT && typeof extractedBKT[user.user_id] !== 'undefined') {
              setBKT(extractedBKT[user.user_id]);
            } else {
              // P(L0) default jika belum ada data pretest per-submodul di bktCollection.
              // Nilai 0.5 adalah prior netral (uninformative prior).
              // Setelah siswa mengerjakan Tes awal per-Bagian, bktCollection akan terisi
              // dengan P(L0) yang valid per-KC sebelum siswa memulai latihan submodul ini.
              extractedBKT = {
                PL: 0.5,
                PT: 0.1,
                PG: 0.1,
                PS: 0.1,
              };

              setBKT(extractedBKT);
              await bktCollection.doc(`${route.params?.submoduleId}`).set({
                [user.user_id]: extractedBKT
              }, { merge: true });
            }
          } catch (bktErr) {
            console.log("[BKT] Load error:", bktErr);
            setBKT({ PL: 0.5, PT: 0.1, PG: 0.1, PS: 0.1 });
          }

        } else {
          // Edunex fallback
          const res = await apiStudent.get(`exam/questions`, {
            params: {
              "filter[exam_id][is]": examId,
              include: "answers",
            },
            headers,
          });
          setShuffleData(
            res.data.data.map((item) => {
              const $ = cheerio.load(item.attributes.question);
              let extractedQuestion;
              let extractedExplanation;
              let extractedCorrect;
              let extractedCorrectSentence;
              let extractedSentence;
              $("tr").each((i, elem) => {
                const key = $(elem.children?.[0]).text();
                const val = $(elem.children?.[1]).html();
                if (key === "Question") extractedQuestion = val;
                else if (key === "Sentence") extractedSentence = val;
                else if (key === "Correct") extractedCorrect = val;
                else if (key === "Correct_Sentence") extractedCorrectSentence = val;
                else if (key === "Explanation") extractedExplanation = val;
              });

              return {
                id: item.id,
                type: getType(item.attributes.type),
                title: "Quiz",
                content: {
                  question: cheerio.load(extractedQuestion).text(),
                  sentence: extractedSentence,
                  answers: res.data.included
                    ?.filter?.(
                      (incl) =>
                        incl.type === "answers" &&
                        parseInt(item.id) === parseInt(incl.attributes.question_id)
                    )
                    .map((incl) => {
                      if (getType(item.attributes.type) === "quiz-tf") {
                        return incl.attributes.answer;
                      }
                      return cheerio.load(incl.attributes.answer)("p").html();
                    }),
                  correct: extractedCorrect,
                  correct_sentence: extractedCorrectSentence,
                  explanation: extractedExplanation,
                  poin: 10,
                },
              };
            })
          );
        }
      } catch (error) {
        console.log("[PlayQuiz] Fetch error:", error);
      }
    },
    [setting?.studentAccessToken, route.params?.submoduleId, user?.user_id]
  );

  useEffect(() => {
    setLoading(true);
    fetchData(route.params?.id).finally(() => {
      setLoading(false);
    });
  }, [fetchData, route.params?.id]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <FocusAwareStatusBar
          animated
          translucent
          backgroundColor="transparent"
          style="dark"
        />
        <Loading />
      </SafeAreaView>
    );
  }

  // Helper untuk mengecek tipe kuis yang dikenali
  const isKnownQuizType = (t) => {
    return [
      'quiz-mc', 'multiple_choice_4', 'quiz_mc', 'multiple_choice',
      'true_false', 'quiz-tf', 'true_false_bkt',
      'fill_in_blank', 'fill_in_the_blank',
      'highlight_error', 'highlight-error',
      'choose_best_version', 'choose-best-version',
      'construct_from_tokens', 'construct_tokens', 'construct-tokens',
      'quiz'
    ].includes(t);
  };

  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />

      <FeedbackProvider handleNext={handleNext}>
        <PagerView
          ref={pagerViewRef}
          style={{ flex: 1 }}
          initialPage={0}
          scrollEnabled={false}
        >
          {shuffleData.map((item, qIndex) => {
            const t = item.type;
            return (
              <View key={`soal_${item.id || qIndex}_${qIndex}`} style={styles.content}>
                {/* C1: True / False */}
                {(t === "true_false" || t === "quiz-tf" || t === "true_false_bkt") && (
                  <QuizTFBKTContent
                    item={item}
                    handleNext={handleNext(qIndex)}
                    index={qIndex}
                    length={10}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id}
                    waktu={waktu}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                  />
                )}

                {/* C2: Multiple Choice */}
                {(t === "quiz-mc" || t === "multiple_choice_4" || t === "quiz_mc" || t === "multiple_choice") && (
                  <QuizMCContent
                    item={item}
                    handleNext={handleNext(qIndex)}
                    index={qIndex}
                    length={10}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id}
                    waktu={waktu}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                  />
                )}

                {/* C3: Fill in the Blank */}
                {(t === "fill_in_blank" || t === "fill_in_the_blank") && (
                  <QuizFillBlankContent
                    item={item}
                    handleNext={handleNext(qIndex)}
                    index={qIndex}
                    length={10}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id}
                    waktu={waktu}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                  />
                )}

                {/* C4: Highlight Error */}
                {(t === "highlight_error" || t === "highlight-error") && (
                  <QuizHighlightErrorContent
                    item={item}
                    handleNext={handleNext(qIndex)}
                    index={qIndex}
                    length={10}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id}
                    waktu={waktu}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                  />
                )}

                {/* C5: Choose Best Version */}
                {(t === "choose_best_version" || t === "choose-best-version") && (
                  <QuizChooseBestContent
                    item={item}
                    handleNext={handleNext(qIndex)}
                    index={qIndex}
                    length={10}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id}
                    waktu={waktu}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                  />
                )}

                {/* C6: Construct From Tokens */}
                {(t === "construct_from_tokens" || t === "construct_tokens" || t === "construct-tokens") && (
                  <QuizConstructTokensContent
                    item={item}
                    handleNext={handleNext(qIndex)}
                    index={qIndex}
                    length={10}
                    bkt={bkt}
                    setBKT={setBKT}
                    userId={user?.user_id}
                    waktu={waktu}
                    group={group.current}
                    firstAttemptedIds={firstAttemptedIds}
                  />
                )}

                {/* Legacy Quiz Content */}
                {t === "quiz" && (
                  <QuizContent
                    item={item}
                    handleNext={handleNext(qIndex)}
                    index={qIndex}
                    length={10}
                  />
                )}

                {/* Fallback jika tipe soal tidak dikenali */}
                {!isKnownQuizType(t) && (
                  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
                    <Text style={{ fontSize: 16, color: '#333', textAlign: 'center', marginBottom: 20 }}>
                      Tipe soal tidak dikenali ({t || 'null'}).
                    </Text>
                    <Button mode="contained" onPress={handleNext(qIndex)} color={theme.colors.primary}>
                      Lewati Soal Ini
                    </Button>
                  </View>
                )}
              </View>
            );
          })}

          <View key="end" style={styles.content}>
            <EndPublicPlay 
              bkt={bkt} 
              progressId={route.params?.contentType && route.params?.id ? `${route.params.contentType}_${route.params.id}` : null} 
            />
          </View>
        </PagerView>
      </FeedbackProvider>

      <ReportModal 
        visible={reportVisible} 
        onDismiss={() => setReportVisible(false)} 
        itemId={shuffleData[index]?.id}
        type="latihan_soal"
        userId={user?.user_id}
      />

      <View style={styles.progressContainer}>
        <ProgressBar
          color={theme.colors.accent}
          progress={progress}
          style={styles.progress}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  progressContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  progress: {
    height: 4,
    backgroundColor: theme.colors.disabled,
  },
});
