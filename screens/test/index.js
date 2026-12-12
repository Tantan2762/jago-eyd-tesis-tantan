// INI UNTUK MENJALANAN FUNGSI PRE-TEST DAN POST TEST
// VERSI BARU: Soal diambil dari Firebase question_bank (bukan Edunex API)
// Hasil pretest per-Bagian di-seed langsung ke bktCollection per-submodul
import {
  Dimensions,
  StyleSheet,
  Text,
  View,
  Alert,
  SafeAreaView,
} from "react-native";
import React, { useCallback, useEffect, useRef, useState } from "react";
import FeedbackProvider from "../learn/feedback";
import { BackHandler } from "react-native";
import PagerView from "react-native-pager-view";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import { v4 as uuidv4 } from "uuid";
import {
  useRoute,
  useNavigation,
  useFocusEffect,
} from "@react-navigation/native";
import theme from "../../config/theme";
import { useDimensions } from "@react-native-community/hooks";
import { usePoin } from "../../components/Poin";
import EndPublicPlay from "./end";
import {
  ProgressBar,
  Portal,
  Dialog,
  Button as PaperButton,
  Text as PaperText,
} from "react-native-paper";
import Loading from "../../components/Loading";
import QuizContent from "../learn/quiz";
import QuizTFContent from "../learn/quiz-tf";
import QuizMCContent from "../learn/quiz-mc";
import QuizFillBlankContent from "../learn/quiz-fill-blank";
import QuizHighlightErrorContent from "../learn/quiz-highlight-error";
import QuizChooseBestContent from "../learn/quiz-choose-best";
import QuizConstructTokensContent from "../learn/quiz-construct-tokens";
import QuizTFBKTContent from "../learn/quiz-tf-bkt";
import useInterval from "@use-it/interval";
import {
  FieldValue,
  userCollection,
  progressCollection,
  learningpathCollection,
  questionBankCollection,
  bktCollection,
  settingsDoc,
} from "../../services/firebase";
import { useAuth } from "../../components/AuthProvider";
import shuffle from "lodash/shuffle";
import sampleSize from "lodash/sampleSize";
import numeral from "numeral";
import { useDocumentData } from "react-firebase-hooks/firestore";

// ============================================================
// Peta pretest per-Bagian → submodul ID yang dinaunginya
// Digunakan untuk seeding P(L0) ke bktCollection setelah pretest bagian selesai
// ============================================================
const PRETEST_BAGIAN_SUBMODULE_MAP = {
  74552: [74130, 74131, 74132, 74133], // Tes awal Bagian 1: Ejaan
  166630: [74134, 74135], // Tes awal Bagian 2: Tata Kata
  166628: [74136, 74137, 74138, 74139, 74140, 74141, 74142, 74143, 74144], // Tes awal Bagian 3: Tata Kalimat
};

// ID tes keseluruhan (hanya untuk evaluasi outcome, TIDAK untuk seed BKT)
const TES_KESELURUHAN_IDS = ["166624", "166657", "166627"];

export default function TestScreen() {
  const {
    window: { width, height },
  } = useDimensions();
  const route = useRoute();
  const [loading, setLoading] = useState(true);
  const [shuffleData, setShuffleData] = useState([]);
  const pagerViewRef = useRef();
  const [index, setIndex] = useState(0);
  const { resetPoin, poin, addPoin } = usePoin();
  const navigation = useNavigation();
  const [progress, setProgress] = useState(0);
  const { user, setting } = useAuth();
  const sessionId = useRef(`session_${Date.now()}`).current;
  const [timesUp, setTimesUp] = useState(false);
  const [second, setSecond] = useState(route.params?.duration * 60);
  const [delay, setDelay] = useState(null);

  // Ref untuk mencatat jawaban per soal (soalId, activityId, isTrue)
  // Digunakan untuk menghitung skor per-submodul dan seeding BKT
  const testAnswersRef = useRef([]);

  const progressDocRef = progressCollection.doc(`${user?.user_id}`);
  const [userprogress, loadingUserProgress] = useDocumentData(progressDocRef);
  const learningPathDocRef = useRef(
    learningpathCollection.doc(`${user?.user_id}`),
  ).current;
  const checkIsAllDone = useRef(false);
  const [isAllDone, setIsAllDone] = useState(false);
  const [learningPath, loadingLearningPath] =
    useDocumentData(learningPathDocRef);

  const isMenyelam = String(route.params?.subtitle || "")
    .toLowerCase()
    .includes("menyelam");
  // Streak logic has been replaced with lives

  const [exitDialogVisible, setExitDialogVisible] = useState(false);
  const [exitAction, setExitAction] = useState(null);
  const isForceExiting = useRef(false);

  useInterval(() => {
    if (!isMenyelam) {
      setSecond((second) => second - 1);
    }
  }, delay);

  useEffect(() => {
    if (second <= 0 && !isMenyelam) {
      setDelay(null);
      setTimesUp(true);
      setShuffleData([]);
    }
  }, [second, isMenyelam]);

  useEffect(() => {
    if (!loading) {
      setDelay(1000);
    }
  }, [loading]);

  useEffect(() => {
    let title = route?.params?.subtitle || "Tes";
    navigation.setOptions({
      headerTitle: title,
      // Mengaktifkan kembali tombol back/close agar pengguna bisa keluar tes dengan alert
      // headerLeft: null,
      headerRight: null,
      gestureEnabled: false,
    });
  }, [navigation, route?.params?.subtitle, isMenyelam, menyelamLives]);

  // Handle back button / close button
  useEffect(() => {
    const beforeRemove = (e) => {
      if (isForceExiting.current) return;

      // Jika tes sedang berjalan (belum selesai)
      if (shuffleData.length > 0 && index < shuffleData.length) {
        e.preventDefault();
        setExitAction(e.data.action);
        setExitDialogVisible(true);
        return;
      }

      resetPoin();
    };
    navigation.addListener("beforeRemove", beforeRemove);
    return () => {
      navigation.removeListener("beforeRemove", beforeRemove);
    };
  }, [navigation, shuffleData, index]);

  // ============================================================
  // Callback dari komponen quiz saat jawaban disubmit
  // Dipakai untuk tracking skor per-submodul (seeding BKT)
  // ============================================================
  const [menyelamLives, setMenyelamLives] = useState(3);
  const wrongSoalSetRef = useRef(new Set());
  const isGameOverRef = useRef(false);

  const handleAnswer = useCallback(
    (soalId, activityId, isTrue) => {
      const strSoalId = String(soalId);
      const alreadyRecorded = testAnswersRef.current.some(
        (a) => String(a.soalId) === strSoalId,
      );
      if (!alreadyRecorded) {
        testAnswersRef.current.push({
          soalId: strSoalId,
          activityId: String(activityId),
          isTrue: Boolean(isTrue),
          answeredAt: new Date().toISOString(),
        });
      }
      if (isMenyelam) {
        if (!isTrue) {
          if (!wrongSoalSetRef.current.has(soalId)) {
            wrongSoalSetRef.current.add(soalId);
            setMenyelamLives((lives) => {
              const newLives = lives - 1;
              if (newLives <= 0) {
                // Tandai game over, tetapi biarkan feedback salah tampil dulu ke pengguna
                isGameOverRef.current = true;
              }
              return newLives;
            });
          }
        }
      }
    },
    [isMenyelam],
  );

  // ============================================================
  // Seed P(L0) ke bktCollection untuk pretest per-Bagian
  // ============================================================
  const seedBKTFromPretestBagian = useCallback(
    async (questionBankId) => {
      const submoduleIds = PRETEST_BAGIAN_SUBMODULE_MAP[String(questionBankId)];
      if (!submoduleIds) {
        console.log(
          `[TestScreen] ID ${questionBankId} bukan pretest per-Bagian, skip seed BKT.`,
        );
        return;
      }

      const answers = testAnswersRef.current;
      console.log(
        `[TestScreen] Seeding BKT dari pretest Bagian (questionBankId: ${questionBankId}). Total jawaban: ${answers.length}`,
      );

      // Kelompokkan jawaban per activity_id (per-submodul)
      const scoreBySubmodule = {};
      answers.forEach(({ activityId, isTrue }) => {
        if (!scoreBySubmodule[activityId]) {
          scoreBySubmodule[activityId] = { benar: 0, total: 0 };
        }
        scoreBySubmodule[activityId].total += 1;
        if (isTrue) scoreBySubmodule[activityId].benar += 1;
      });

      console.log("[TestScreen] Skor per submodul:", scoreBySubmodule);

      // Seed P(L0) ke masing-masing submodul
      await Promise.all(
        submoduleIds.map(async (subId) => {
          const strId = String(subId);
          const score = scoreBySubmodule[strId];
          let PL = 0.5; // default netral jika tidak ada soal untuk submodul ini

          if (score && score.total > 0) {
            PL = score.benar / score.total;
            // Clamp agar tidak 0 atau 1 persis (prior terlalu ekstrem untuk BKT)
            PL = Math.min(Math.max(PL, 0.05), 0.95);
          }

          const bktSeed = {
            PL,
            PT: 0.1,
            PG: 0.1,
            PS: 0.1,
            seeded_from: `pretest_bagian_${questionBankId}`,
            seeded_at: new Date().toISOString(),
          };

          console.log(
            `[BKT] Seed P(L0) submodul ${subId}: PL=${PL.toFixed(3)} (benar: ${score?.benar ?? "?"}/${score?.total ?? "?"})`,
          );

          await bktCollection.doc(strId).set(
            {
              [user.user_id]: bktSeed,
            },
            { merge: true },
          );
        }),
      );

      console.log("[TestScreen] Seeding BKT selesai.");
    },
    [user?.user_id],
  );

  // ============================================================
  // handleNext: pindah ke soal berikutnya / simpan hasil saat selesai
  // ============================================================
  const handleNext = useCallback(
    (currentIndex) => async () => {
      // Jika mode Menyelam dan nyawa sudah habis, setelah user melihat feedback dan klik Lanjut, baru arahkan ke Game Over
      if (isMenyelam && isGameOverRef.current) {
        setDelay(null);
        setTimesUp(true);
        pagerViewRef?.current?.setPageWithoutAnimation(shuffleData?.length);
        setIndex(shuffleData?.length);
        return;
      }

      pagerViewRef?.current?.setPage(currentIndex + 1);
      setIndex(currentIndex + 1);
      setProgress((currentIndex + 1) / shuffleData?.length);

      if (currentIndex + 1 >= shuffleData?.length) {
        setDelay(null);
        setTimesUp(true);

        const progressID = `${route.params?.contentType}_${route.params?.id}`;
        await progressDocRef.set(
          {
            progress: {
              [progressID]: {
                done: true,
                try: FieldValue.increment(1),
              },
            },
          },
          { merge: true },
        );

        // Hitung dan simpan skor keseluruhan beserta rincian per-soal ke user doc
        const totalSoal = shuffleData.length;
        const totalBenar = testAnswersRef.current.filter(
          (a) => a.isTrue,
        ).length;
        const skor =
          totalSoal > 0
            ? parseFloat(((totalBenar / totalSoal) * 100).toFixed(2))
            : 0;

        // Susun rincian jawaban per-butir soal (untuk analisis tesis: item difficulty, Bloom C1-C6, per-submodul)
        const soalMap = new Map(shuffleData.map((s) => [String(s.id), s]));
        const detailedAnswers = testAnswersRef.current.map((ans, idx) => {
          const meta = soalMap.get(String(ans.soalId));
          return {
            nomor: idx + 1,
            soalId: String(ans.soalId),
            activityId: String(ans.activityId),
            type: meta?.type || "",
            bloom_level: meta?.bloom_level ?? null,
            difficulty: meta?.difficulty || "",
            isTrue: Boolean(ans.isTrue),
            answeredAt: ans.answeredAt || new Date().toISOString(),
          };
        });

        // Rekap skor per-submodul
        const skorPerSubmodul = {};
        detailedAnswers.forEach(({ activityId, isTrue }) => {
          if (!skorPerSubmodul[activityId]) {
            skorPerSubmodul[activityId] = { benar: 0, total: 0, skor: 0 };
          }
          skorPerSubmodul[activityId].total += 1;
          if (isTrue) skorPerSubmodul[activityId].benar += 1;
        });
        Object.keys(skorPerSubmodul).forEach((subId) => {
          const s = skorPerSubmodul[subId];
          s.skor =
            s.total > 0
              ? parseFloat(((s.benar / s.total) * 100).toFixed(2))
              : 0;
        });

        const testResultPayload = {
          skor,
          benar: totalBenar,
          total: totalSoal,
          timestamp: new Date().toISOString(),
          skor_per_submodul: skorPerSubmodul,
          answers: detailedAnswers,
        };

        const questionBankId = String(
          route.params?.question_bank_id || route.params?.id,
        );
        const isKeseluruhan = TES_KESELURUHAN_IDS.includes(questionBankId);
        const isTesAwal = questionBankId === "166624";
        const isTesAkhir = questionBankId === "166657";

        if (isTesAwal) {
          // Tes Awal Keseluruhan → simpan sebagai baseline evaluasi outcome
          await userCollection.doc(`${user.user_id}`).set(
            {
              pretest_overall: testResultPayload,
            },
            { merge: true },
          );
          console.log(`[TestScreen] Tes Awal selesai. Skor total: ${skor}`);
        } else if (isTesAkhir) {
          // Tes Akhir Keseluruhan → simpan sebagai hasil akhir evaluasi outcome
          await userCollection.doc(`${user.user_id}`).set(
            {
              posttest_overall: testResultPayload,
            },
            { merge: true },
          );
          console.log(`[TestScreen] Tes Akhir selesai. Skor total: ${skor}`);
        } else if (!isKeseluruhan && !isMenyelam) {
          // Tes awal/akhir per-Bagian → seed BKT dan simpan skor + detail per-soal
          const subtitle = route.params?.subtitle || "";
          const isTesAwalBagian =
            subtitle.toLowerCase().includes("pre") ||
            subtitle.toLowerCase().includes("tes awal") ||
            subtitle === "Pre Test";

          if (isTesAwalBagian) {
            await seedBKTFromPretestBagian(questionBankId);
          }

          // Simpan skor & rincian jawaban per-bagian di user doc
          const fieldKey = isTesAwalBagian
            ? `pretest_bagian`
            : `posttest_bagian`;
          await userCollection.doc(`${user.user_id}`).set(
            {
              [fieldKey]: {
                [questionBankId]: testResultPayload,
              },
            },
            { merge: true },
          );

          console.log(
            `[TestScreen] Tes bagian (${questionBankId}) selesai. Skor total: ${skor}, detail ${detailedAnswers.length} soal tersimpan.`,
          );
        }
      }
    },
    [
      progress,
      shuffleData,
      isMenyelam,
      route.params?.contentType,
      route.params?.id,
      route.params?.question_bank_id,
      route.params?.subtitle,
      seedBKTFromPretestBagian,
      user?.user_id,
    ],
  );

  // ============================================================
  // fetchData: ambil soal dari Firebase question_bank
  // ============================================================
  const fetchData = useCallback(async (questionBankId) => {
    if (!questionBankId) {
      console.log(
        "[TestScreen] questionBankId tidak tersedia, fetch dibatalkan.",
      );
      return;
    }

    try {
      let rawSoal = [];

      if (isMenyelam) {
        // Mode Menyelam HANYA mengambil dari 60 Soal Tesis Baru (ejaan_tesis_60 atau submodul 74130-74133)
        const subId = String(
          route.params?.submoduleId ||
          route.params?.activity_id ||
          route.params?.question_bank_id ||
          ""
        );
        console.log(
          `[TestScreen] Menyelam: Memuat soal tesis murni (Submodul: ${subId || "Semua"})...`,
        );

        // 1. Coba ambil dari Firestore submodul tesis (74130-74133) jika submodul valid
        let doc = null;
        if (["74130", "74131", "74132", "74133"].includes(subId)) {
          doc = await questionBankCollection
            .doc(subId)
            .get({ source: "server" })
            .catch(() => null);
        }

        // 2. Jika tidak ditemukan atau lintas submodul, ambil dari ejaan_tesis_60 di Firestore
        if (!doc || !doc.exists || !doc.data()?.soal) {
          doc = await questionBankCollection
            .doc("ejaan_tesis_60")
            .get({ source: "server" })
            .catch(() => null);
        }

        if (doc && doc.exists && Array.isArray(doc.data()?.soal)) {
          let listSoal = doc.data().soal;
          if (["74130", "74131", "74132", "74133"].includes(subId)) {
            const filtered = listSoal.filter(
              (s) => String(s.activity_id) === subId,
            );
            if (filtered.length > 0) listSoal = filtered;
          }
          rawSoal = listSoal;
        }

        // 3. Fallback instan jika offline / Firestore belum termuat: ambil dari dataset 60 soal tesis lokal
        if (rawSoal.length === 0) {
          try {
            const localDataset = require("../play-quiz/dataset_soal_ejaan60.json");
            let listSoal = localDataset?.soal || [];
            if (["74130", "74131", "74132", "74133"].includes(subId)) {
              const filtered = listSoal.filter(
                (s) => String(s.activity_id) === subId,
              );
              if (filtered.length > 0) listSoal = filtered;
            }
            rawSoal = listSoal;
            console.log(
              `[TestScreen] Menyelam: Berhasil memuat ${rawSoal.length} soal dari dataset tesis lokal.`,
            );
          } catch (err) {
            console.log(
              "[TestScreen] Menyelam: Gagal memuat fallback lokal:",
              err,
            );
          }
        }

        if (rawSoal.length === 0) {
          Alert.alert("Data Kosong", "Soal tesis belum tersedia untuk Menyelam.");
          return;
        }
        console.log(
          `[TestScreen] Menyelam: Berhasil mengumpulkan ${rawSoal.length} soal tesis murni (tanpa tercampur bank soal lama).`,
        );
      } else {
        console.log(
          `[TestScreen] Mengambil soal dari question_bank/${questionBankId}...`,
        );
        const doc = await questionBankCollection
          .doc(String(questionBankId))
          .get({ source: "server" });

        if (!doc.exists || !doc.data()?.soal) {
          console.log(
            `[TestScreen] Dokumen question_bank/${questionBankId} tidak ditemukan atau kosong.`,
          );
          Alert.alert(
            "Data Kosong",
            "Soal belum tersedia untuk tes ini. Silakan hubungi pengajar.",
          );
          return;
        }
        rawSoal = doc.data().soal;
        console.log(
          `[TestScreen] Ditemukan ${rawSoal.length} soal dari question_bank/${questionBankId}`,
        );
      }

      // Petakan ke format yang bisa dirender oleh komponen Quiz yang sesuai
      const mapped = rawSoal.map((soal) => {
        // Peta type dari Firebase → type yang dikenali komponen TestScreen
        const rawType = soal.type || "quiz";
        let mappedType;
        if (
          rawType === "true_false" ||
          rawType === "quiz-tf" ||
          rawType === "true_false_bkt"
        ) {
          mappedType = "true_false";
        } else if (
          rawType === "multiple_choice" ||
          rawType === "multiple_choice_4" ||
          rawType === "quiz-mc" ||
          rawType === "quiz_mc"
        ) {
          mappedType = "multiple_choice";
        } else if (
          rawType === "fill_in_blank" ||
          rawType === "fill_in_the_blank"
        ) {
          mappedType = "fill_in_blank";
        } else if (
          rawType === "highlight_error" ||
          rawType === "highlight-error"
        ) {
          mappedType = "highlight_error";
        } else if (
          rawType === "choose_best_version" ||
          rawType === "choose-best-version"
        ) {
          mappedType = "choose_best_version";
        } else if (
          rawType === "construct_from_tokens" ||
          rawType === "construct_tokens" ||
          rawType === "construct-tokens" ||
          rawType === "sort_words"
        ) {
          mappedType = "construct_from_tokens";
        } else {
          // fallback: coba gunakan type apa adanya, lalu quiz sebagai last resort
          mappedType = rawType;
        }

        let calculatedPoin = 10; // Default (C1)
        const bLvl = Number(soal.bloom_level || soal.content?.bloom_level || 1);
        if (bLvl === 1) calculatedPoin = 10;
        else if (bLvl === 2) calculatedPoin = 15;
        else if (bLvl === 3) calculatedPoin = 25;
        else if (bLvl === 4) calculatedPoin = 40;
        else if (bLvl === 5) calculatedPoin = 60;
        else if (bLvl === 6) calculatedPoin = 80;

        return {
          id: soal.id,
          activity_id: soal.activity_id || questionBankId,
          type: mappedType,
          bloom_level: bLvl,
          difficulty: soal.difficulty || "mudah",
          module_id: soal.module_id || questionBankId,
          title: "Soal",
          content: {
            question: soal.content?.question || "",
            sentence: soal.content?.sentence || null,
            answers: soal.content?.answers || [],
            correct: soal.content?.correct || "",
            correct_sentence: soal.content?.correct_sentence || "",
            correct_tokens: soal.content?.correct_tokens || [],
            correct_token_index: soal.content?.correct_token_index,
            error_word: soal.content?.error_word || "",
            fix_word: soal.content?.fix_word || "",
            // word_pool dipakai oleh QuizConstructTokensContent
            word_pool: soal.content?.word_pool || soal.content?.tokens || [],
            explanation: soal.content?.explanation || "",
            hint: soal.content?.hint || "",
            feedback_correct: soal.content?.feedback_correct || "",
            feedback_lv1: soal.content?.feedback_lv1 || "",
            feedback_lv2: soal.content?.feedback_lv2 || "",
            feedback_lv3: soal.content?.feedback_lv3 || "",
            tokens: soal.content?.tokens || soal.content?.word_pool || [],
            poin: calculatedPoin,
          },
        };
      });

      // Menyelam mode: Acak dan limit hingga 10 soal
      if (isMenyelam) {
        const shuffleArray = (arr) => [...arr].sort(() => 0.5 - Math.random());
        let drill = [];
        while (drill.length < 10 && mapped.length > 0) {
          drill = drill.concat(shuffleArray(mapped));
        }
        const finalData = drill.slice(0, 10);
        setShuffleData(finalData);
        console.log(
          `[TestScreen] Menyelam mode: data siap ${finalData.length} soal`,
        );
      } else {
        // Jangan di-shuffle di client agar urutan dari generator (Mudah -> Sedang -> Sukar per submodul) tetap terjaga
        setShuffleData(mapped);
        console.log(`[TestScreen] data siap: ${mapped.length} soal`);
      }
    } catch (error) {
      console.log("[TestScreen] Fetch error:", error);
      Alert.alert("Error", "Gagal memuat soal. Periksa koneksi internet.");
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    // Baca question_bank_id (Firebase QB doc ID) yang dikirim dari Home screen
    // BUKAN route.params.id yang merupakan Edunex exam ID (misal: 11643)
    const qBankId = route.params?.question_bank_id || route.params?.id;
    console.log(
      "[TestScreen] fetchData: question_bank_id =",
      qBankId,
      "| Edunex id =",
      route.params?.id,
    );
    fetchData(qBankId).finally(() => {
      setLoading(false);
    });
  }, [fetchData, route.params?.question_bank_id, route.params?.id]);

  // loadingUserProgress TIDAK dijadikan blocker karena bisa stuck selamanya
  // jika dokumen user belum ada di Firestore (user baru)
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

  const formatSecondToStr = numeral(second).format("00:00:00");
  const secondStrArr = formatSecondToStr.split(":");

  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      {isMenyelam && (
        <View
          style={{
            width: "100%",
            alignItems: "flex-end",
            paddingRight: 20,
            paddingTop: 10,
            paddingBottom: 5,
            zIndex: 10,
          }}
        >
          <Text style={{ fontSize: 28, letterSpacing: 2 }}>
            {"❤️".repeat(Math.max(0, menyelamLives))}
          </Text>
        </View>
      )}
      <FeedbackProvider handleNext={handleNext} forceHide={timesUp}>
        <PagerView
          ref={pagerViewRef}
          style={{ flex: 1 }}
          initialPage={0}
          scrollEnabled={false}
        >
          {shuffleData.map((item, idx) => {
            const t = item.type;
            return (
              <View
                key={`test_${item.id || idx}_${idx}`}
                style={styles.content}
              >
                {Math.abs(index - idx) > 2 ? (
                  <View style={{ flex: 1 }} />
                ) : (
                  <>
                    {/* C1: True / False (dengan BKT atau tanpa) */}
                    {(t === "true_false" ||
                      t === "quiz-tf" ||
                      t === "true_false_bkt") && (
                      <QuizTFBKTContent
                        item={item}
                        handleNext={handleNext(idx)}
                        index={idx}
                        length={shuffleData?.length}
                        isTest
                        testMode={route?.params?.subtitle}
                        userId={user?.user_id}
                        sessionId={sessionId}
                        onAnswer={handleAnswer}
                      />
                    )}

                    {/* C2: Multiple Choice */}
                    {(t === "quiz-mc" ||
                      t === "multiple_choice_4" ||
                      t === "quiz_mc" ||
                      t === "multiple_choice") && (
                      <QuizMCContent
                        item={item}
                        handleNext={handleNext(idx)}
                        index={idx}
                        length={shuffleData?.length}
                        isTest
                        testMode={route?.params?.subtitle}
                        userId={user?.user_id}
                        sessionId={sessionId}
                        onAnswer={handleAnswer}
                      />
                    )}

                    {/* C3: Fill in the Blank */}
                    {(t === "fill_in_blank" || t === "fill_in_the_blank") && (
                      <QuizFillBlankContent
                        item={item}
                        handleNext={handleNext(idx)}
                        index={idx}
                        length={shuffleData?.length}
                        isTest
                        testMode={route?.params?.subtitle}
                        userId={user?.user_id}
                        sessionId={sessionId}
                        onAnswer={handleAnswer}
                      />
                    )}

                    {/* C4: Highlight Error */}
                    {(t === "highlight_error" || t === "highlight-error") && (
                      <QuizHighlightErrorContent
                        item={item}
                        handleNext={handleNext(idx)}
                        index={idx}
                        length={shuffleData?.length}
                        isTest
                        testMode={route?.params?.subtitle}
                        userId={user?.user_id}
                        sessionId={sessionId}
                        onAnswer={handleAnswer}
                      />
                    )}

                    {/* C5: Choose Best Version */}
                    {(t === "choose_best_version" ||
                      t === "choose-best-version") && (
                      <QuizChooseBestContent
                        item={item}
                        handleNext={handleNext(idx)}
                        index={idx}
                        length={shuffleData?.length}
                        isTest
                        testMode={route?.params?.subtitle}
                        userId={user?.user_id}
                        sessionId={sessionId}
                        onAnswer={handleAnswer}
                      />
                    )}

                    {/* C6: Construct From Tokens */}
                    {(t === "construct_from_tokens" ||
                      t === "construct_tokens" ||
                      t === "construct-tokens" ||
                      t === "sort_words") && (
                      <QuizConstructTokensContent
                        item={item}
                        handleNext={handleNext(idx)}
                        index={idx}
                        length={shuffleData?.length}
                        isTest
                        testMode={route?.params?.subtitle}
                        userId={user?.user_id}
                        sessionId={sessionId}
                        onAnswer={handleAnswer}
                      />
                    )}

                    {/* Legacy Quiz (fallback) */}
                    {t === "quiz" && (
                      <QuizContent
                        item={item}
                        handleNext={handleNext(idx)}
                        index={idx}
                        length={shuffleData?.length}
                        isTest
                        testMode={route?.params?.subtitle}
                        userId={user?.user_id}
                        sessionId={sessionId}
                        onAnswer={handleAnswer}
                      />
                    )}

                    {/* Fallback: type tidak dikenali — tampilkan info & tombol lanjut agar tidak stuck */}
                    {t !== "true_false" &&
                      t !== "quiz-tf" &&
                      t !== "true_false_bkt" &&
                      t !== "multiple_choice" &&
                      t !== "multiple_choice_4" &&
                      t !== "quiz-mc" &&
                      t !== "quiz_mc" &&
                      t !== "fill_in_blank" &&
                      t !== "fill_in_the_blank" &&
                      t !== "highlight_error" &&
                      t !== "highlight-error" &&
                      t !== "choose_best_version" &&
                      t !== "choose-best-version" &&
                      t !== "construct_from_tokens" &&
                      t !== "construct_tokens" &&
                      t !== "construct-tokens" &&
                      t !== "sort_words" &&
                      t !== "quiz" && (
                        <View
                          style={{
                            flex: 1,
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 20,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              color: "#888",
                              marginBottom: 16,
                              textAlign: "center",
                            }}
                          >
                            Soal {idx + 1} tidak dapat ditampilkan (tipe: {t}).
                            {"\n"}Silakan lanjut ke soal berikutnya.
                          </Text>
                          <Button
                            mode="contained"
                            onPress={() => {
                              handleAnswer(
                                item.id,
                                item.activity_id || item.module_id,
                                false,
                              );
                              handleNext(idx)();
                            }}
                            style={{ marginTop: 8 }}
                          >
                            Lewati Soal
                          </Button>
                        </View>
                      )}
                  </>
                )}
              </View>
            );
          })}

          <View key="end" style={styles.content}>
            <EndPublicPlay
              moduleId={route?.params?.module_id}
              testMode={route?.params?.subtitle}
              userId={user?.user_id}
              progressId={`${route.params?.contentType}_${route.params?.id}`}
              questionBankId={route.params?.id}
              testAnswers={testAnswersRef.current}
            />
          </View>
        </PagerView>
      </FeedbackProvider>
      <View
        style={[styles.progressContainer, isMenyelam && { display: "none" }]}
      >
        <ProgressBar
          color={second < 5 ? theme.colors.red : theme.colors.accent}
          progress={
            route?.params?.duration && route.params.duration > 0
              ? second / (route.params.duration * 60)
              : 0
          }
          style={styles.progress}
        />
        {delay && !isMenyelam && (
          <View style={styles.timer}>
            <Text style={{ fontWeight: "500" }}>
              Sisa waktu {secondStrArr[1]}:{secondStrArr[2]}
            </Text>
          </View>
        )}
      </View>

      <Portal>
        <Dialog
          visible={exitDialogVisible}
          onDismiss={() => setExitDialogVisible(false)}
        >
          <Dialog.Title>Keluar Ujian?</Dialog.Title>
          <Dialog.Content>
            <PaperText style={{ fontSize: 16 }}>
              Apakah Anda yakin ingin keluar? Kemajuan tes ini akan dibatalkan.
            </PaperText>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setExitDialogVisible(false)}>
              Batal
            </PaperButton>
            <PaperButton
              textColor="#D32F2F"
              onPress={() => {
                setExitDialogVisible(false);
                isForceExiting.current = true;
                resetPoin();
                if (exitAction) navigation.dispatch(exitAction);
              }}
            >
              Keluar
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: {
    width,
    height: 8,
    backgroundColor: theme.colors.grey,
  },
  progressContainer: {
    flex: 1,
    position: "absolute",
  },
  content: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  timer: {
    alignItems: "center",
    padding: 10,
  },
});
