// laman ketika pretest/post test sudah selesai
import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  StyleSheet,
  View,
  Dimensions,
  Platform,
  UIManager,
  LayoutAnimation,
  Alert,
} from "react-native";
import { useFocusEffect, useRoute } from "@react-navigation/native";
import LottieView from "lottie-react-native";
import { Button, Text } from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import { usePoin } from "../../components/Poin";
import theme from "../../config/theme";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useAuth } from "../../components/AuthProvider";
import { progressCollection } from "../../services/firebase";
import Loading from "../../components/Loading";
import { SafeAreaView } from "react-native-safe-area-context";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const SUBMODULE_NAMES = {
  74130: "Pemakaian Huruf",
  74131: "Penulisan Kata",
  74132: "Pemakaian Tanda Baca",
  74133: "Penulisan Unsur Serapan",
  74134: "Pembentukan Kata",
  74135: "Jenis Kata",
  74136: "Unsur Kalimat",
  74137: "Pola Dasar Kalimat",
  74138: "Jenis Kalimat",
  74139: "Kalimat Tunggal & Majemuk",
  74140: "Kalimat Efektif",
  74141: "Kalimat Pasif",
  74142: "Kalimat Langsung & Tak Langsung",
  74143: "Kesalahan Kalimat",
  74144: "Paragraf",
};

export default function EndPublicPlay({
  testMode,
  moduleId,
  userId,
  progressId,
  questionBankId,   // ID question_bank di Firebase
  testAnswers,      // array { soalId, activityId, isTrue }
}) {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const [bestScore, setBestScore] = useState(null);
  const isMenyelam = String(testMode || '').toLowerCase().includes('menyelam');
  const { poin, resetPoin } = usePoin();

  const progressDocRef = useRef(
    progressCollection.doc(`${user?.user_id}`)
  ).current;

  // Hitung skor dari testAnswers yang dikirim TestScreen
  const totalSoal = testAnswers?.length ?? 0;
  const totalBenar = testAnswers?.filter(a => a.isTrue)?.length ?? 0;
  const skor = totalSoal > 0 ? parseFloat(((totalBenar / totalSoal) * 100).toFixed(1)) : 0;
  const finalScoreToSave = isMenyelam ? poin : skor;

  useEffect(() => {
    if (progressId) {
      progressDocRef.get().then((doc) => {
        const data = doc.data();
        const oldBest = data?.progress?.[progressId]?.bestScore || 0;
        const newBest = Math.max(oldBest, finalScoreToSave);
        
        setBestScore(newBest);
        
        if (finalScoreToSave >= oldBest) {
          progressDocRef.set({
            progress: {
              [progressId]: {
                bestScore: newBest,
                done: true
              }
            }
          }, { merge: true });
        }
      }).catch(e => console.log("Gagal mengambil skor terbaik:", e));
    } else {
      setBestScore(finalScoreToSave);
    }
  }, [progressId, finalScoreToSave]);

  // Kelompokkan per activityId untuk tampilan per-submodul
  const scoreByActivity = {};
  (testAnswers || []).forEach(({ activityId, isTrue }) => {
    if (!scoreByActivity[activityId]) {
      scoreByActivity[activityId] = { benar: 0, total: 0 };
    }
    scoreByActivity[activityId].total += 1;
    if (isTrue) scoreByActivity[activityId].benar += 1;
  });

  const handleSelesai = async () => {
    setLoading(true);
    try {
      if (progressId) {
        await progressDocRef.set(
          {
            progress: {
              [progressId]: {
                done: true,
              },
            },
          },
          { merge: true }
        );
      }
      if (typeof resetPoin === 'function') resetPoin();
      navigation.navigate("Home");
    } catch (e) {
      console.log('[EndPublicPlay] Error:', e);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <FocusAwareStatusBar animated translucent backgroundColor="transparent" style="dark" />
        <Loading />
      </SafeAreaView>
    );
  }


  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <LottieView
        loop={true}
        autoPlay
        source={require("../../assets/animations/done.json")}
        style={{
          width: width * 0.5,
          height: width * 0.5,
          backgroundColor: "transparent",
        }}
      />

      <Text style={styles.selamat}>
        {isMenyelam
          ? "Permainan Berakhir!"
          : testMode === "Pre Test" || testMode === "Tes awal"
          ? "Tes awal selesai!"
          : testMode === "Post Test" || testMode === "Tes akhir"
          ? "Tes akhir selesai!"
          : "Tes selesai!"}
      </Text>

      {/* Tampilkan skor total */}
      <View style={styles.skorBox}>
        {isMenyelam ? (
          <>
            <Text style={styles.skorLabel}>Statistik Anda</Text>
            <Text style={styles.skorValue}>{poin}</Text>
            <Text style={styles.skorSub}>Total Poin Terkumpul</Text>
            <Text style={[styles.skorSub, { marginTop: 8 }]}>
              Berhasil menjawab {totalBenar} dari {totalSoal} soal
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.skorLabel}>Skor Anda</Text>
            <Text style={styles.skorValue}>{skor}</Text>
            <Text style={styles.skorSub}>{totalBenar} benar dari {totalSoal} soal</Text>
          </>
        )}
      </View>

      {/* Tampilkan skor per submodul (jika ada lebih dari 1 activityId) */}
      {Object.keys(scoreByActivity).length > 1 && (
        <View style={{ width: '90%', marginTop: 12 }}>
          <Text style={styles.subLabel}>Rincian per submodul:</Text>
          {Object.entries(scoreByActivity).map(([actId, { benar, total }]) => {
            const pct = total > 0 ? Math.round((benar / total) * 100) : 0;
            return (
              <Text key={actId} style={styles.box}>
                {SUBMODULE_NAMES[actId] || `Submodul ${actId}`}: {benar}/{total} benar ({pct}%)
              </Text>
            );
          })}
        </View>
      )}

      {bestScore !== null && (
        <Text style={[styles.selamat, { marginTop: 15, fontWeight: 'bold', color: theme.colors.primary }]}>
          🌟 Skor Terbaik Anda: {bestScore}
        </Text>
      )}

      <Button
        onPress={handleSelesai}
        style={styles.btn}
        mode="contained"
      >
        <Text style={{ fontSize: 16, color: theme.colors.white }}>
          Kembali ke Beranda
        </Text>
      </Button>
    </KeyboardAwareScrollView>
  );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
    flexGrow: 1,
    paddingTop: 40,
    paddingBottom: 40,
  },
  selamat: {
    marginVertical: 10,
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: "center",
    color: theme.colors.primary,
  },
  btn: {
    marginVertical: 20,
    backgroundColor: theme.colors.primary,
  },
  skorBox: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    marginVertical: 12,
    width: '80%',
  },
  skorLabel: {
    fontSize: 14,
    color: theme.colors.grey,
    marginBottom: 4,
  },
  skorValue: {
    fontSize: 40,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  skorSub: {
    fontSize: 13,
    color: theme.colors.greyDark,
    marginTop: 4,
  },
  subLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.primary,
    marginBottom: 8,
  },
  box: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 10,
    padding: 10,
    marginVertical: 4,
    fontSize: 13,
    textAlign: "center",
  },
});