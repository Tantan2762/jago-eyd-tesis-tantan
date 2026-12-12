import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Dimensions,
  StyleSheet,
  Animated,
  Easing,
  View,
  ScrollView,
} from "react-native";
import { Button, Text } from "react-native-paper";
import theme from "../../config/theme";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import { Audio } from "expo-av";

import LottieView from "lottie-react-native";
import { usePoin } from "../../components/Poin";
import RenderHTML from "react-native-render-html";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import { generateAIFeedback } from "../../services/llmServices";
import { ActivityIndicator } from "react-native"; // pastikan di-import

const FeedbackContext = React.createContext();

const tagsStyles = {
  body: {
    fontSize: RFValue(16, standardScreenHeigh),
    textAlign: "center",
    color: "white",
  },
  b: {
    fontWeight: "bold",
    color: "white",
  },
  i: {
    fontStyle: "italic",
    color: "white",
  },
};

const adaptiveFeedbackStyles = {
  body: {
    fontSize: RFValue(15, standardScreenHeigh),
    textAlign: "center",
    color: "white",
    lineHeight: RFValue(20, standardScreenHeigh),
  },
  b: {
    fontWeight: "bold",
    color: "white",
  },
  i: {
    fontStyle: "italic",
    color: "white",
  },
};

export function useFeedback() {
  return useContext(FeedbackContext);
}

// Helper untuk mengecek tipe latihan/kuis adaptif
const isLearningQuizType = (type) => {
  return [
    "quiz-mc",
    "multiple_choice",
    "quiz-tf",
    "true_false",
    "fill_in_blank",
    "fill_in_the_blank",
    "highlight_error",
    "choose_best_version",
    "construct_tokens",
    "construct_from_tokens",
  ].includes(type);
};

export default function FeedbackProvider({
  children,
  handleNext,
  forceHide = false,
}) {
  const { width } = Dimensions.get("window");
  const [isShown, setShown] = useState(false);
  const correctBottomValue = useRef(new Animated.Value(width * 1.1)).current;
  const incorrectBottomValue = useRef(new Animated.Value(width * 1.1)).current;
  const [aiFeedbackText, setAiFeedbackText] = useState("");
  const [isLoadingFeedback, setIsLoadingAi] = useState(false);
  const streakRef = useRef(0);
  const [streakCount, setStreakCount] = useState(0); // display di interface
  const [earnedPoin, setEarnedPoin] = useState(10);
  const [isBonusStreak, setIsBonusStreak] = useState(false);
  const failedQuestionsRef = useRef(new Set()); // Menyimpan pertanyaan yang gagal dijawab

  useEffect(() => {
    if (forceHide && isShown) {
      setShown(false);
      correctBottomValue.setValue(width * 1.1);
      incorrectBottomValue.setValue(width * 1.1);
    }
  }, [forceHide]);
  const [isCorrect, setIsCorrect] = useState(true);
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [index, setIndex] = useState(0);
  const [isHiding, setIsHiding] = useState(false);
  const [correctSound, setCorrectSound] = useState();
  const [correctSentence, setCorrectSentence] = useState();
  const [incorrectSound, setIncorrectSound] = useState();
  const { addPoin } = usePoin();
  const correctAnimation = useRef();
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      // Stop semua animasi yang sedang berjalan saat unmount
      correctBottomValue.stopAnimation();
      incorrectBottomValue.stopAnimation();
    };
  }, []);

  const [typesoal, setTypesoal] = useState("test");
  const [adaptivefeedback, setAdaptivefeedback] = useState({});
  const [group, setGroup] = useState("");

  async function playCorrectSound() {
    try {
      if (correctSound) {
        try {
          await correctSound.replayAsync();
          return;
        } catch (_) {
          await correctSound.unloadAsync().catch(() => {});
          setCorrectSound(null);
        }
      }
      const { sound } = await Audio.Sound.createAsync(
        require("../../assets/audio/correct.mp3"),
        { shouldPlay: true },
      );
      setCorrectSound(sound);
    } catch (_) {
      // Error audio ditangani secara senyap agar tidak mengganggu jalannya kuis
    }
  }

  async function playIncorrectSound() {
    try {
      if (incorrectSound) {
        try {
          await incorrectSound.replayAsync();
          return;
        } catch (_) {
          await incorrectSound.unloadAsync().catch(() => {});
          setIncorrectSound(null);
        }
      }
      const { sound } = await Audio.Sound.createAsync(
        require("../../assets/audio/incorrect.mp3"),
        { shouldPlay: true },
      );
      setIncorrectSound(sound);
    } catch (_) {
      // Error audio ditangani secara senyap agar tidak mengganggu jalannya kuis
    }
  }

  useEffect(() => {
    return correctSound
      ? () => {
          correctSound.unloadAsync();
        }
      : undefined;
  }, [correctSound]);

  useEffect(() => {
    return incorrectSound
      ? () => {
          incorrectSound.unloadAsync();
        }
      : undefined;
  }, [incorrectSound]);

  const correctAnimatedStyles = {
    transform: [{ translateY: correctBottomValue }],
  };

  const incorrectAnimatedStyles = {
    transform: [{ translateY: incorrectBottomValue }],
  };

  const wrapperSetShown = (newValue) => {
    setShown(newValue);
    if (!newValue) {
      // Paksa reset posisi kedua panel ke tersembunyi agar tidak bocor ke soal berikutnya
      correctBottomValue.setValue(width * 1.1);
      incorrectBottomValue.setValue(width * 1.1);
      setIsHiding(false);
    }
  };

  const showFeedback = useCallback(
    async ({
      isCorrect,
      correctAnswer,
      index,
      poin = 0,
      correctSentence = null,
      type = "test",
      feedbackCorrect = "",
      feedbackLv1 = "",
      feedbackLv2 = "",
      feedbackLv3 = "",
      bkt = null,
      group = "",
      // Tambahan data soal untuk LLM:
      question = "",
      userAnswer = "",
      explanation = "",
    }) => {
      setIsHiding(false);
      setIsCorrect(isCorrect);
      setCorrectAnswer(correctAnswer);
      setCorrectSentence(correctSentence);
      setIndex(index);
      setShown(true);
      setTypesoal(type);
      setGroup(group);

      // 1. Simpan feedback adaptif statis agar selalu siap sebagai fallback
      setAdaptivefeedback({
        feedbackCorrect,
        feedbackLv1,
        feedbackLv2,
        feedbackLv3,
        bkt,
      });
      // 2. Reset state AI
      setAiFeedbackText("");
      if (isCorrect) {
        setIsLoadingAi(false);
        correctBottomValue.stopAnimation();
        Animated.timing(correctBottomValue, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.exp),
          useNativeDriver: false,
        }).start();
        playCorrectSound();
        correctAnimation?.current?.reset?.();
        correctAnimation?.current?.play?.();
        setTimeout(() => {
          correctAnimation?.current?.reset?.();
        }, 3000);

        const wasPreviouslyFailed = failedQuestionsRef.current.has(index);
        if (wasPreviouslyFailed) {
          console.log(
            `[Poin] Soal Index ${index} pernah salah. Poin 0 dan Pop Up tidak dimunculkan`,
          );
          setEarnedPoin(0);
          setIsBonusStreak(false);
        } else {
          // logika poin dan streak bonus
          streakRef.current += 1;
          const currentStreak = streakRef.current;
          setStreakCount(currentStreak);

          console.log(
            `[Streak] Jawaban Benar! Streak saat ini: ${currentStreak}`,
          );

          const gotBonus = currentStreak > 0 && currentStreak % 3 === 0;
          setIsBonusStreak(gotBonus);

          // perhitungan poin, basic poin 10, bonus poin 5 apabila streak 3 kali berturut-turut
          const totalPoinDidapatkan = gotBonus ? 15 : 10;
          setEarnedPoin(totalPoinDidapatkan);

          // tambah poin ke sistem firebase
          addPoin(totalPoinDidapatkan, true);
          console.log(
            `[Poin] First-attempt Benar! +${totalPoinDidapatkan} Poin (Streak: ${currentStreak})`,
          );
        }
      } else {
        //  Tandai index soal yang salah
        failedQuestionsRef.current.add(index);

        // Jika salah, reset streak ke 0
        streakRef.current = 0;
        setStreakCount(0);
        setIsBonusStreak(false);
        console.log(
          "[Streak] Jawaban pada index ${index} Salah! Streak di-reset ke 0.",
        );
        // Animasi panel salah
        incorrectBottomValue.stopAnimation();
        Animated.timing(incorrectBottomValue, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.exp),
          useNativeDriver: false,
        }).start();
        playIncorrectSound();
        // 3. Panggil LLM Qwen jika jawaban salah pada kuis adaptif
        if (isLearningQuizType(type)) {
          setIsLoadingAi(true);
          try {
            const generatedText = await generateAIFeedback({
              question: question || correctSentence,
              userAnswer: userAnswer,
              correctAnswer: correctAnswer,
              explanation: explanation || correctSentence,
              bkt: bkt,
            });
            if (isMounted.current && generatedText) {
              setAiFeedbackText(generatedText);
            }
          } catch (e) {
            console.log("[Feedback] Error AI, menggunakan fallback statis:", e);
          } finally {
            if (isMounted.current) {
              setIsLoadingAi(false);
            }
          }
        } else {
          setIsLoadingAi(false);
        }
      }
    },
    [correctBottomValue, incorrectBottomValue, addPoin],
  );
  const wrapperHandleNext = (index) => {
    correctAnimation?.current?.reset?.();
    handleNext(index)();
  };

  const wrapperSetCorrectAnswer = (newValue = "") => {
    setCorrectAnswer(newValue);
  };

  const hideFeedback = useCallback(() => {
    if (isHiding) return;
    setIsHiding(true);

    if (!isMounted.current) return;

    correctBottomValue.setValue(width * 1.1);
    incorrectBottomValue.setValue(width * 1.1);
    wrapperSetShown(false);

    if (isCorrect) {
      wrapperHandleNext(index);
    } else {
      // Jika kuis / latihan / materi-check, JANGAN panggil handleNext agar user tetap di soal yang sama (klik Perbaiki)
      if (typesoal === "test") {
        wrapperHandleNext(index);
      }
    }
    wrapperSetCorrectAnswer("");
    wrapperSetShown(false);
  }, [
    incorrectBottomValue,
    correctBottomValue,
    handleNext,
    index,
    isCorrect,
    typesoal,
    isHiding,
  ]);

  // Helper untuk me-render teks atau HTML secara aman
  const renderContent = (content, fallbackText = "Jawaban belum tepat.") => {
    const text =
      content && typeof content === "string" && content.trim() !== ""
        ? content.trim()
        : fallbackText;
    const hasHtml = /<[a-z][\s\S]*>/i.test(text);

    if (hasHtml) {
      return (
        <View
          style={{
            width: width - 40,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <RenderHTML
            source={{ html: text }}
            contentWidth={width - 40}
            tagsStyles={adaptiveFeedbackStyles}
          />
        </View>
      );
    }

    return <Text style={styles.text}>{text}</Text>;
  };

  return (
    <FeedbackContext.Provider
      value={{ showFeedback, isCorrect, isShown, index }}
    >
      {children}

      {/* PANEL JAWABAN BENAR (HIJAU) */}
      <Animated.View
        style={[
          styles.container,
          { backgroundColor: theme.colors.green },
          correctAnimatedStyles,
        ]}
      >
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.contentArea}
          showsVerticalScrollIndicator={true}
          persistentScrollbar={true}
          nestedScrollEnabled={true}
        >
          {/* Pop up poin dan streak */}
          {earnedPoin > 0 && (
            <View style={styles.poinBadgeContainer}>
              <View
                style={[
                  styles.poinBadge,
                  isBonusStreak && styles.poinBadgeBonus,
                ]}
              >
                {isBonusStreak ? (
                  // tampilan ketika mendapatkan bonus streak
                  <View style={styles.badgeContentRow}>
                    <Icon
                      name="fire"
                      size={20}
                      color="#FF4500"
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[styles.poinBadgeText, { color: "#8B4500" }]}
                    >
                      Streak {streakCount}x! Bonus +5 ({earnedPoin} Poin)
                    </Text>
                  </View>
                ) : (
                  // tampilan ketika tidak mendapatkan bonus (poin standar 10)
                  <View style={styles.badgeContentRow}>
                    <Icon
                      name="star"
                      size={18}
                      color="#FFD700"
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.poinBadgeText}>
                      +{earnedPoin} Poin
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {isLearningQuizType(typesoal)
            ? renderContent(
                adaptivefeedback?.feedbackCorrect ||
                  (correctSentence && correctSentence !== "Benar"
                    ? correctSentence
                    : null),
                "Kerja Bagus! Jawaban Anda Benar!",
              )
            : renderContent(
                correctSentence && correctSentence !== "Benar"
                  ? correctSentence
                  : null,
                "Kerja Bagus! Jawaban Anda Benar!",
              )}
        </ScrollView>

        <Button
          disabled={isHiding}
          onPress={hideFeedback}
          icon="arrow-right"
          mode="contained"
          color={theme.colors.white}
          style={styles.actionButton}
          contentStyle={{ flexDirection: "row-reverse", height: 50 }}
        >
          Lanjutkan
        </Button>
      </Animated.View>

      {/* DI DALAM PANEL JAWABAN SALAH (MERAH) */}
      <Animated.View
        style={[
          styles.container,
          { backgroundColor: theme.colors.red },
          incorrectAnimatedStyles,
        ]}
      >
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.contentArea}
          showsVerticalScrollIndicator={true}
          persistentScrollbar={true}
          nestedScrollEnabled={true}
        >
          {typesoal === "test" ? (
            <Text style={styles.text}>
              Jawaban Yang Benar:{`\n`}{" "}
              {Array.isArray(correctAnswer)
                ? correctAnswer.join(" ")
                : correctAnswer || "-"}
            </Text>
          ) : typesoal === "materi-check" ? (
            renderContent(
              correctSentence,
              "Jawaban belum tepat. Silakan pelajari materi kembali!",
            )
          ) : (
            // Kuis Latihan Adaptif (C1–C6)
            (() => {
              // A. Jika LLM sedang memproses
              if (isLoadingFeedback) {
                return (
                  <View style={{ alignItems: "center", paddingVertical: 10 }}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text
                      style={[
                        styles.text,
                        { marginTop: 8, fontSize: 13, fontStyle: "italic" },
                      ]}
                    >
                      Sedang menganalisis jawabanmu...
                    </Text>
                  </View>
                );
              }
              // B. Jika LLM berhasil menghasilkan feedback
              if (aiFeedbackText && aiFeedbackText.trim() !== "") {
                return renderContent(aiFeedbackText);
              }
              // C. Fallback ke BKT Berjenjang (Level 1, 2, 3) jika LLM gagal atau offline
              const pl = adaptivefeedback?.bkt?.PL;
              if (typeof pl === "number" && pl > 0.7) {
                return renderContent(
                  adaptivefeedback?.feedbackLv1,
                  "Jawaban belum tepat. Coba periksa kembali!",
                );
              } else if (typeof pl === "number" && pl > 0.4) {
                return renderContent(
                  adaptivefeedback?.feedbackLv2,
                  "Jawaban belum tepat. Periksa petunjuk untuk membantu menjawab.",
                );
              } else {
                return renderContent(
                  adaptivefeedback?.feedbackLv3,
                  "Jawaban belum tepat. Perhatikan kaidah penulisan ejaan dengan seksama.",
                );
              }
            })()
          )}
        </ScrollView>
        <Button
          disabled={isHiding}
          onPress={hideFeedback}
          icon="arrow-right"
          mode="contained"
          color={theme.colors.white}
          style={styles.actionButton}
          contentStyle={{ flexDirection: "row-reverse", height: 50 }}
        >
          {typesoal === "test" ? "Lanjutkan" : "Perbaiki"}
        </Button>
      </Animated.View>
    </FeedbackContext.Provider>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 0,
    width,
    minHeight: width * 0.55,
    maxHeight: width * 0.92,
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    paddingBottom: 24,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 10,
  },
  scrollArea: {
    width: "94%",
    maxHeight: width * 0.56,
    flexGrow: 0,
    marginBottom: 12,
  },
  contentArea: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    flexGrow: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  actionButton: {
    width: width * 0.8,
    marginTop: 4,
  },
  text: {
    fontSize: RFValue(15, standardScreenHeigh),
    color: theme.colors.white,
    textAlign: "center",
    lineHeight: RFValue(20, standardScreenHeigh),
  },
  feedback: {
    fontSize: 12,
    color: theme.colors.white,
    textAlign: "center",
  },
  animation: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },

  poinBadgeContainer: {
    alignItems: "center",
    marginBottom: 8,
  },
  poinBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.5)",
  },
  poinBadgeBonus: {
    backgroundColor: "#FFD700", // Warna emas berkilau untuk bonus streak
    borderColor: "#FFA500",
  },
  poinBadgeText: {
    fontWeight: "bold",
    fontSize: RFValue(14, standardScreenHeigh),
    color: "white",
    textAlign: "center",
  },

  badgeContentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
});
