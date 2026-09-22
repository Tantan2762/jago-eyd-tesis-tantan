import React, { useCallback, useEffect, useRef, useState, useMemo } from "react";
import {
  SafeAreaView,
  SectionList,
  StyleSheet,
  Text,
  View,
  FlatList,
  Dimensions,
  TouchableOpacity,
  Platform,
  RefreshControl,
  Modal,
  Alert
} from "react-native";
import MainSwiper from "./main-swiper";
import Constants from "expo-constants";
import { useDimensions } from "@react-native-community/hooks";
// import Animated, { useAnimatedStyle, useSharedValue, interpolateColor, useAnimatedScrollHandler } from 'react-native-reanimated';
import theme from "../../config/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Button,
  ProgressBar,
  Appbar,
  Portal,
  Dialog,
} from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useAuth } from "../../components/AuthProvider";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useDocumentData } from "react-firebase-hooks/firestore";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import manifest from "../../utils/manifest";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import { widthPercentageToDP as wp } from "react-native-responsive-screen";
import Module from "../../components/Module";
import SubModule from "../../components/SubModule";
import IconHeader from "../../components/IconHeader";
import IconModuleOneSvg from "../../assets/dummy/kitty_1.svg";
import IconModuleTwoSvg from "../../assets/dummy/kitty_2.svg";
import IconModuleThreeSvg from "../../assets/dummy/kitty_3.svg";
import IconSubModuleOneSvg from "../../assets/icons/submodul_1.svg";
import IconSubModuleTwoSvg from "../../assets/icons/submodul_2.svg";
import IconSubModuleThreeSvg from "../../assets/icons/submodul_3.svg";
import IconSubModuleFourSvg from "../../assets/icons/submodul_4.svg";
import FlagIconSvg from "../../assets/icons/flag_38x38.svg";
import CoinIconSvg from "../../assets/icons/coin_38x38.svg";
import StarIconSvg from "../../assets/icons/star_38x38.svg";
import HeartIconSvg from "../../assets/icons/heart_38x38.svg";
import NotivicationIconSvg from "../../assets/icons/notification_38x38.svg";
import api from "../../services/api";
import ScreenLoading from "../../components/ScreenLoading";
import {
  learningpathCollection,
  posttestCollection,
  pretestCollection,
  progressCollection,
  userCollection,
  pretestCollab_Collection,
  getPointRules,
  posttestCollab_Collection,
  collaborative_userProgress,
  collaborative_users_Collection,
  settingsDoc,
  db
} from "../../services/firebase";
import { usePoin } from "../../components/Poin";
import apiStudent from "../../services/apiStudent";
import * as SecureStore from "expo-secure-store";
import { syncAllModules } from "../../services/dataService";
import { set } from "react-hook-form";
import OnboardingQuestionnaire from "../../components/OnboardingQuestionnaire";


// list icon yang digunakan pada laman home
const icons = {
  IconModuleOneSvg: <IconModuleOneSvg width={80} height={80} />,
  IconModuleTwoSvg: <IconModuleTwoSvg width={80} height={80} />,
  IconModuleThreeSvg: <IconModuleThreeSvg width={80} height={80} />,
  IconSubModuleOneSvg: <IconSubModuleOneSvg width={18} height={18} />,
  IconSubModuleTwoSvg: <IconSubModuleTwoSvg width={18} height={18} />,
  IconSubModuleThreeSvg: <IconSubModuleThreeSvg width={18} height={18} />,
  IconSubModuleFourSvg: <IconSubModuleFourSvg width={18} height={18} />,
  IconActivitiesOneSvg: "file-document-outline",
  IconActivitiesTwoSvg: "play",
  IconActivitiesThreeSvg: "star",
  IconActivitiesFourSvg: "gamepad-variant",
  IconActivitiesFiveSvg: "star-shooting",
  IconActivitiesSixSvg: "certificate",
  IconActivitiesSevenSvg: "skip-forward",
};

/*
catatan:
- pretest: quiz_11643
- penulisan kata
  - baca materi: content_356761
  - mulai kuis: quiz_11520
- pemakaian huruf kapital dan miring
  - baca materi: content_356052
  - mulai kuis: quiz_11488
- pemakaian tanda baca
  - baca materi: content_356765
  - mulai kuis: quiz_11524
- posttest: quiz_11644
*/

// Peta langsung dari Edunex EXAM ID → Firebase question_bank document ID.
// Kunci = Edunex exam.id (yang diterima dari API exam/exams)
// Nilai = ID dokumen di koleksi question_bank di Firebase
// Dengan pendekatan ini, soal SELALU diambil dari Firebase, tidak pernah dari Edunex.
const FIREBASE_QB_MAP = {
  // ── Tes Keseluruhan ──────────────────────────────────────────────────────────
  '447908': '447908',   // Tes Awal (Keseluruhan)
  '166624': '166624',   // Soal Tes Akhir (Keseluruhan)
  '447910': '447910',   // Mid-Test
  '166627': '166627',   // Soal Mid-Test
  '448011': '448011',   // Tes Akhir
  '166657': '166657',   // Soal Tes Akhir
  // ── Modul 1: Ejaan (Edunex module_id: 172594) ────────────────────────────────
  '74552':  '74552',   // Pretest Ejaan
  '74553':  '74553',   // Posttest Ejaan
  // ── Modul 2: Tata Kata (Edunex module_id: 172595) ────────────────────────────
  '166630': '166630',   // Pretest Tata Kata
  '166631': '166631',   // Posttest Tata Kata
  // ── Modul 3: Tata Kalimat (Edunex module_id: 172596) ─────────────────────────
  '166628': '166628',   // Pretest Tata Kalimat
  '166629': '166629',   // Posttest Tata Kalimat
};

//contoh penggunaan > getIcon("Bagian 1 : Ejaan"); output :"IconModuleOneSvg"
function getIcon(name) {
  // console.log("Icon", name);
  switch (name) {
    case "Bagian 1 : Ejaan":
      return "IconModuleOneSvg";
    case "Bagian 2 : Tata Kata":
      return "IconModuleTwoSvg";
    case "Bagian 3 : Tata Kalimat":
      return "IconModuleThreeSvg";
    default:
      return "IconModuleOneSvg";
  }
}

//contoh penggunaan > getIcon("Bagian 1 : Ejaan"); output : theme.colors.primary
function getColor(name) {
  switch (name) {
    case "Bagian 1 : Ejaan":
      return theme.colors.primary;
    case "Bagian 2 : Tata Kata":
      return "#FF6E87";
    case "Bagian 3 : Tata Kalimat":
      return "#858494";
    default:
      return "#814DE5";
  }
}

//sama seperti GetIcon(name), perbedaannya ini di level "Content"
function getContentIcon(name) {
  switch (name) {
    case "Baca Dokumen":
      return "IconActivitiesOneSvg";
    case "Nonton Video":
      return "IconActivitiesTwoSvg";
    case "Mulai":
    case "Pre Test":
    case "Post Test":
      return "IconActivitiesThreeSvg";
    case "Menyelam":
      return "IconActivitiesFourSvg";
    case "Bonus":
      return "IconActivitiesFiveSvg";
    case "Tes Kemampuan":
      return "IconActivitiesSixSvg";
    default:
      return "IconActivitiesOneSvg";
  }
}

//membuat format waktu yang akan menghasilkan YYYY-MM-DD HH:MM:SS
//contoh : "2024-12-01 08:30:45"
function formatedTimestamp() {
  const d = new Date()
  const date = d.toISOString().split('T')[0];
  const time = d.toTimeString().split(' ')[0];
  return `${date} ${time}`
}

// const AnimatedSectionList = Animated.createAnimatedComponent(SectionList);
// console.log(Constants.expoConfig.extra);

//fungsi utamanya menampilkan semua item di home berdasarkan subtitle (pre test, baca dokumen, menyelam dsb)
function Item({
  item,
  nextItem,
  submoduleId,
  isLastMissionOnSubmodule,
  progress: originalProgress,
  section,
  navigation,
  showDialogAndActivateItem,
  learningPath,
  progressPercent,
  isPreTestDone,
  userDocData
}) {
  let progress = { ...originalProgress };
  const isPostTest = item.subtitle?.includes("Post Test") || item.subtitle?.includes("Tes Akhir");
  const isPreTest = item.subtitle?.includes("Pre Test") || item.subtitle?.includes("Tes Awal");

  // Pemetaan ID Firebase untuk soal ini
  const FIREBASE_QB_MAP = {
    '166624': '166624', // Pretest Ejaan
    '166625': '166625', // Posttest Ejaan
    '166630': '166630', // Pretest Tata Kata
    '166631': '166631', // Posttest Tata Kata
    '166628': '166628', // Pretest Tata Kalimat
    '166629': '166629', // Posttest Tata Kalimat
    '74552':  '74552',  // Pretest Ejaan (legacy)
    '74553':  '74553',  // Posttest Ejaan (legacy)
  };

  const itemId = String(FIREBASE_QB_MAP[item.id] || item.question_bank_id || item.id);

  const getLockReason = () => {
    // 1. Jika ini Tes Awal
    if (isPreTest) {
      const isDone = isPreTestDone || (userDocData?.pretest_bagian && userDocData.pretest_bagian[itemId]);
      if (isDone) return "Kamu sudah mengerjakan Tes Awal. Skor kamu telah tersimpan secara permanen dan tidak dapat diulang.";
      return null;
    }

    // 2. Akses ke aktivitas lain dikunci jika Tes Awal belum dikerjakan
    if (!isPreTestDone && item.contentType !== "lewati") {
      return "Harap kerjakan Tes Awal terlebih dahulu untuk membuka aktivitas ini.";
    }
    
    // 3. Jika ini Tes Akhir
    if (isPostTest) {
      const isDone = userDocData?.posttest_bagian && userDocData.posttest_bagian[itemId];
      if (isDone) return "Kamu sudah mengerjakan Tes Akhir. Skor kamu telah tersimpan secara permanen dan tidak dapat diulang.";
      
      if (progressPercent < 80) return `Selesaikan minimal 80% aktivitas di modul ini untuk membuka Tes Akhir.\n\nProgress Anda saat ini: ${progressPercent}%`;
      return null;
    }

    return null; // Semua aktivitas lain bebas diakses setelah Tes Awal (A/B testing)
  };

  const lockReason = getLockReason();

  return (
    //membuat tombol suatu item aktif, apabila syarat dalam "disable" tidak terpenuhi
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => {
        if (lockReason) {
          showDialogAndActivateItem(
            { ...item, nextItem, submoduleId, isLastMissionOnSubmodule, progress },
            true,
            lockReason
          );
          return;
        }
        showDialogAndActivateItem(
          { ...item, nextItem, submoduleId, isLastMissionOnSubmodule, progress },
          true
        );
        // navigation.navigate("SoloPlay", { question_bank: item.question_bank });
      }}
      // Hapus properti disabled agar onPress bisa menampilkan Alert
    >
      <View
        style={[
          styles.item,
          (!progress.start || learningPath?.poin < 70) && {
            backgroundColor: theme.colors.white,
            // borderColor: theme.colors.grey,
          },
          item.subtitle === "Pre Test" && styles.item,
          item.contentType === "lewati" && styles.item,
        ]}
      >
        <View style={styles.iconWrapper}>
          <Icon
            style={[
              styles.icon,
              lockReason && {
                backgroundColor: "#BDBDBD", // abu-abu jika terkunci
              },
              !lockReason && progress.start && {
                backgroundColor: theme.colors.accent, //sudah mulai tapi belum done (kuning)
              },
              item.contentType === "lewati" && {
                backgroundColor: theme.colors.accent, //lewati (warna kuning)
              },
              !lockReason && item.subtitle === "Pre Test" && {
                backgroundColor: theme.colors.accent, //pretest tapi belum done (warna kuning)
              },
              progress.done && {
                backgroundColor: theme.colors.primary, //sudah done, warna ungu
              },
            ]}
            name={icons?.[item.icon]}
            size={32}
            color={
              lockReason || (!progress.start || learningPath?.poin < 70)
                ? theme.colors.white
                : "#ffffff"
            }
          />
        </View>
        <Text
          style={[
            styles.itemSubtitle,
            !progress.start && {
              color: "#858494",
            },
            item.contentType === "lewati" && styles.itemSubtitle,
            item.subtitle === "Pre Test" && styles.itemSubtitle,
            learningPath?.poin >= 70 && styles.itemSubtitle,
          ]}
        >
          {item.subtitle}
        </Text>
        {/* {item.progress ? <ProgressBar style={styles.progress} progress={item.progress} color={theme.colors.accent} /> : <View style={{ height: 8 }}></View>} */}
      </View>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  // const scrollY = useSharedValue(0);
  const { window: dimension } = useDimensions();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, setting, flushGameplayTime } = useAuth();
  const { usercoin } = usePoin();
  
  useFocusEffect(
    useCallback(() => {
      if (flushGameplayTime) {
        flushGameplayTime();
      }
    }, [flushGameplayTime])
  );

  const [loading, setLoading] = useState(false);
  const [isFirstTime, setFirstTime] = useState(false);
  const [modules, setModules] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const progressDocRef = useMemo(
    () => (user?.user_id ? progressCollection.doc(user.user_id) : null),
    [user?.user_id]
  );
  const [progress, loadinProgress, errorProgress] = useDocumentData(progressDocRef, {
    idField: "id",
  });

  const learningPathDocRef = useMemo(
    () => (user?.user_id ? learningpathCollection.doc(user.user_id) : null),
    [user?.user_id]
  );
  const [learningPath, loadingLearningPath, errorLearningPath] =
    useDocumentData(learningPathDocRef);

  const pretestDocRef = useMemo(
    () => (user?.user_id ? pretestCollection.doc(user.user_id) : null),
    [user?.user_id]
  );
  const [pretest] = useDocumentData(pretestDocRef);

  const posttestDocRef = useMemo(
    () => (user?.user_id ? posttestCollection.doc(user.user_id) : null),
    [user?.user_id]
  );
  const [posttest] = useDocumentData(posttestDocRef);

  const userDocRef = useMemo(
    () => (user?.user_id ? userCollection.doc(user.user_id) : null),
    [user?.user_id]
  );
  const [userDocData] = useDocumentData(userDocRef);

  // const [contentTitle, setContentTitle] = useState("");
  // const scrollHandler = useAnimatedScrollHandler({
  //     onScroll: (event) => {
  //         scrollY.value = event.contentOffset.y;
  //     }
  // });

  const fetchData = useCallback(
    async (courseId) => {
      console.log("[Home] useEffect fetchData terpanggil. Mulai proses loading...");
      //setLoading(true);

      // Inisialisasi konfigurasi aturan poin ke Firebase jika belum ada
      getPointRules();

      try {
        // Ambil token: utamakan dari setting hook (sudah di-cache),
        // fallback ke direct Firestore read jika hook belum siap.
        let tokenToUse = setting?.studentAccessToken;
        if (!tokenToUse) {
          console.log('[Home] setting hook belum siap, baca token langsung dari Firestore...');
          const settingsSnap = await settingsDoc.get();
          tokenToUse = settingsSnap.data()?.studentAccessToken;
        }

        if (!tokenToUse) {
          console.log('[Home] studentAccessToken tidak ditemukan di Firestore settings/default.');
          return;
        }

        console.log('[Home] Token siap, mulai fetch data Edunex.');
        const headers = { Authorization: `Bearer ${tokenToUse}` };

        // cek user, jika tidak ada maka simpan di firestore
        if (!user || !user.user_id) {
          console.log('[Home] User is null, membatalkan fetchData.');
          return;
        }
        
        console.log('[Home] Mengecek user di Firestore...');
        let cekUser = await userCollection.doc(`${user?.user_id}`).get();
        if (!cekUser.data()) {
          console.log('[Home] Membuat user baru di Firestore...');
          const usr = {
            email: user.email,
            ms_account: user.ms_account,
            name: user.name,
            thumbnail: user.thumbnail,
            level: user.level,
            username: user.username,
            join_jagoeyd: formatedTimestamp()
          }
          await userCollection.doc(`${user?.user_id}`).set(usr);
        }

        console.log('[Home] Menembak API Edunex course/courses...');
        const res = await apiStudent.get(`course/courses/${courseId}`, {
          params: {
            include: "modules,modules.activities",
          },
          headers,
        });

        console.log('[Home] Menembak API Edunex course/contents...');
        const res2 = await apiStudent.get(`course/contents`, {
          params: {
            "filter[course_id][is]": Constants.expoConfig.extra.edunexCourseId,
            "page[limit]": 0,
          },
          headers,
        });

        console.log('[Home] Menembak API Edunex exam/exams...');
        const res3 = await apiStudent.get(`exam/exams`, {
          params: {
            "filter[course_id][is]": Constants.expoConfig.extra.edunexCourseId,
            "page[limit]": 0,
          },
          headers,
        });

        console.log('[Home] Menembak Firestore untuk mengambil materials...');
        let materialsData = {};
        try {
          const materialsSnap = await db.collection("materials").get({ source: "server" });
          materialsSnap.forEach((doc) => {
            materialsData[doc.id] = doc.data();
          });
          console.log('[Home] Berhasil mengambil materials dari Firestore.');
        } catch (err) {
          console.warn('[Home] Gagal mengambil materials:', err);
        }

        // console.log("Data 2 :", JSON.stringify(res2.data));
        // console.log("Data 3 :", JSON.stringify(res3.data));
        //console.log("Data 4 :", JSON.stringify(res4.data));
        // setContentTitle(res.data?.data?.attributes?.name);

        console.log('[Home] Semua API Edunex berhasil dipanggil. Memproses data...');

        if (res.data?.included != null) {
          const modules = res.data?.included
            ?.filter?.((d) => {
              const modName = d.attributes?.name || '';
              const isHidden = modName.includes("Tes Awal") || modName.includes("Tes Akhir") || modName.includes("Mid-Test");
              return d.type === "modules" && d.attributes?.is_active && !isHidden;
            })
            ?.sort?.((a, b) => {
              if (a?.attributes?.index === b?.attributes?.index) {
                return (
                  new Date(a?.attributes?.created_at).getTime() -
                  new Date(b?.attributes?.created_at).getTime()
                );
              }
              return a?.attributes?.index - b?.attributes?.index;
            });

          //console.log(res.data?.included);   

          setModules(
            modules.map((module, index) => {
              const submodules = res.data?.included.filter?.(
                (d) =>
                  d.type === "activity" &&
                  parseInt(d.attributes?.module_id) === parseInt(module.id)
              );

              return {
                id: module.id,
                index: index,
                title: module.attributes?.name,
                description:
                  res2.data?.data?.find(
                    (d) =>
                      parseInt(d.attributes?.contentable_id) ===
                      parseInt(module.id) &&
                      d.attributes?.name === "Deskripsi"
                  )?.attributes?.content ?? "",
                icon: getIcon(module?.attributes?.name),
                color: getColor(module?.attributes?.name),
                data: submodules
                  ?.sort?.((a, b) => {

                    const moduleLearningPath = learningPath?.[module.id];
                    if (moduleLearningPath) {
                      const aLearningPath =
                        moduleLearningPath?.[a.id]?.learningpath_index;
                      const bLearningPath =
                        moduleLearningPath?.[b.id]?.learningpath_index;
                      return bLearningPath - aLearningPath;
                    }

                    return a.index - b.index;
                  })
                  ?.map((activity, index) => {
                    let contentsList = res2.data?.data
                        ?.filter?.(
                          (d) =>
                            parseInt(d.attributes?.contentable_id) ===
                            parseInt(activity.id) &&
                            d.attributes?.name !== "Nonton Video" &&
                            d.attributes?.type !== "video"
                        )
                        ?.sort?.((a, b) => {
                          return a?.attributes?.index - b?.attributes?.index;
                        })
                        .map((content) => ({
                          id: content.id,
                          subtitle: content.attributes?.name,
                          icon: getContentIcon(content.attributes?.name),
                          type: content.attributes?.type,
                          contentType: "content",
                          content: content.attributes?.content,
                        })) || [];

                    const activityMaterials = materialsData[String(activity.id)];
                    if (activityMaterials && activityMaterials.content_blocks) {
                      const videos = activityMaterials.content_blocks.filter(b => b.type === 'video');
                      videos.forEach((v) => {
                        contentsList.push({
                          id: `vid_${v.video_id}`,
                          subtitle: v.segment || v.title,
                          icon: "IconActivitiesTwoSvg",
                          type: "video",
                          contentType: "content",
                          content: v.url,
                        });
                      });
                    }

                    let list = [
                      ...contentsList,
                      ...res3.data?.data
                        .filter?.(
                          (d) =>
                            parseInt(d.attributes?.activity_id) ===
                            parseInt(activity.id)
                        )
                        ?.sort?.((a, b) => {
                          return (
                            new Date(a?.attributes?.created_at).getTime() -
                            new Date(b?.attributes?.created_at).getTime()
                          );
                        })
                        ?.filter((exam) => exam.attributes?.name !== 'Mid Test' && exam.attributes?.name !== 'Bonus' && exam.attributes?.name !== 'Tes Kemampuan')
                        ?.map((exam, examIdx) => {
                          const examName = exam.attributes?.name;
                          const isPreTest = examName === "Pre Test";
                          const isPostTest = examName === "Post Test";
                          const moduleIdStr = String(module.id);

                          // Gunakan activity.id sebagai Firebase question_bank ID HANYA jika
                          // activity tersebut terdaftar di FIREBASE_QB_MAP (artinya ini Pretest/Posttest).
                          // Untuk exam lain (Latihan, Tes Kemampuan), tetap pakai exam.id
                          // agar key FlatList tidak duplikat ketika satu activity punya banyak exam.
                          const activityIdStr = String(activity.id);
                          
                          // Di versi terbaru, seluruh question_bank_id di Firebase 
                          // selalu menggunakan ID dari activity/submodulnya, bukan ID exam Edunex.
                          let questionBankId = activity.id;

                          return {
                            // id = Edunex exam.id (dipakai sebagai key unik di FlatList & progress tracking)
                            id: `${exam.id}`,
                            // question_bank_id = Firebase QB document ID (dipakai TestScreen untuk fetch soal)
                            question_bank_id: questionBankId,
                            edunex_exam_id: exam.id,
                            subtitle: examName,
                            duration: exam.attributes?.duration,
                            icon: getContentIcon(examName),
                            type: "quiz",
                            contentType: "quiz",
                            module_id: module.id,
                            module_name: module.attributes?.name,
                            all_module_content:
                              examName === "Pre Test" ? {} : {},
                            content:
                              examName === "Pre Test" ||
                                examName === "Post Test"
                                ? submodules.reduce((prev, act) => {
                                  return [
                                    ...prev,
                                    ...res3.data?.data
                                      .filter?.(
                                        (d) =>
                                          parseInt(
                                            d.attributes?.activity_id
                                          ) === parseInt(act.id)
                                      )
                                      .map((e) => ({
                                        id: e.id,
                                        subtitle: e.attributes?.name,
                                        activity_id: act.id,
                                        activity_index:
                                          act.attributes?.index,
                                        module_id: module.id,
                                        module_name: module.attributes?.name,
                                        activity_name:
                                          act.attributes?.name,
                                      }))
                                      .filter(
                                        (d) =>
                                          !["Pre Test", "Post Test"].includes(
                                            d.subtitle
                                          )
                                      ),
                                  ];
                                }, [])
                                : examName === "Menyelam"
                                  ? res3.data?.data
                                      .filter?.(
                                        (d) =>
                                          parseInt(
                                            d.attributes?.activity_id
                                          ) === parseInt(activity.id)
                                      )
                                      .map((e) => ({
                                        id: e.id,
                                        question_bank_id: activity.id,
                                        subtitle: e.attributes?.name,
                                      }))
                                      .filter(
                                        (d) =>
                                          !["Pre Test", "Post Test", "Menyelam"].includes(
                                            d.subtitle
                                          )
                                      )
                                  : null,
                          };
                        }),
                    ];

                    return {
                      id: activity.id,
                      submodul: activity.attributes?.name,
                      list,
                    };
                  }),
              };
            })
          );
          console.log('[Home] modules state berhasil di-set!');
        } else {
          console.log('[Home] WARNING: res.data.included kosong dari Edunex!');
        }
      } catch (e) {
        console.log('[Home] ERROR di fetchData:', e.message);
        // console.log(e?.response?.status);
        // if (e?.response?.status === 404) {
        //   try {
        //     const res = await api.post("course/enrolls/take", {
        //       data: {
        //         attributes: {
        //           course_id: `${Constants.expoConfig.extra.edunexCourseId}`,
        //           class_id: `${Constants.expoConfig.extra.edunexClassId}`,
        //           token: Constants.expoConfig.extra.edunexCourseToken,
        //         },
        //       },
        //     });
        //     setFirstTime(true);
        //     // console.log(res);
        //     return fetchData(Constants.expoConfig.extra.edunexCourseId);
        //   } catch (e) {
        //     // console.log(e?.response?.data);
        //   }
        // }
      }
    },
    [setting?.studentAccessToken, learningPath]
  );

  const onRefresh = useCallback(() => {
    if (refreshing) return;
    setRefreshing(true);
    setLoading(true);
    fetchData(Constants.expoConfig.extra.edunexCourseId).finally(() => {
      setRefreshing(false);
      setLoading(false);
    });
  }, [fetchData, refreshing]);

  useEffect(() => {
    //kondisi jika baru pertama masuk dan belum memulai apa2
    if (isFirstTime && modules?.length) {
      // console.log("First Time");
      const firstModule = modules?.[0]; //modul 1
      const firstSubModule = firstModule?.data?.[0]; //sub modul pertama (pre-test)
      const firstContent = firstSubModule?.list?.[0]; //konten pertama
      const secondContent = firstSubModule?.list?.[1]; //konten kedua
      const thirdContent = firstSubModule?.list?.[2]; //konten ketiga
      progressDocRef
        .set({
          progress: {
            [`${firstContent.contentType}_${firstContent.id}`]: { //dianggap sudah mulai
              start: true,
              done: false,
            },
            [`${secondContent.contentType}_${secondContent.id}`]: {//dianggap sudah mulai
              start: true,
              done: false,
            },
            [`${thirdContent.contentType}_${thirdContent.id}`]: {//dianggap sudah mulai
              start: true,
              done: false,
            },
          },
        })
        .finally(() => {
          setFirstTime(false);//setelah dijalankan set() maka dianggap sudah bukan pertamax
        });
    }
  }, [isFirstTime, modules]);

  useEffect(() => {
    console.log('[Home] useEffect fetchData terpanggil. Mulai proses loading...');
    setLoading(true);
    fetchData(Constants.expoConfig.extra.edunexCourseId).finally(() => {
      console.log('[Home] fetchData finally block tercapai. Mematikan state loading.');
      setLoading(false);
    });
  }, [fetchData]);

  // Tambahkan tracker untuk mengetahui siapa penyumbang loading spinner
  useEffect(() => {
    console.log(`[Home Status Loading] loading: ${loading}, loadinProgress: ${loadinProgress}, loadingLearningPath: ${loadingLearningPath}`);
  }, [loading, loadinProgress, loadingLearningPath]);

  const animatedStyles = { backgroundColor: "rgba(129, 77, 229, 1)" };
  const [visible, setVisible] = React.useState(false);
  const [lockMessage, setLockMessage] = React.useState(null);
  const [visible2, setVisible2] = React.useState(false);//SEMENTARA DIAKTIFKAN UNTUK PENGUJIAN KOLABORATIF
  const hideDialog = () => {
    setVisible(false);
    setLockMessage(null);
  };
  const hideDialog2 = () => setVisible2(false);//SEMENTARA DIAKTIFKAN UNTUK PENGUJIAN KOLABORATIF
  const [messagedialog, setMessagedialog] = React.useState('');//SEMENTARA DIAKTIFKAN UNTUK PENGUJIAN KOLABORATIF
  const [activeItem, setActiveItem] = useState();

  const handleShowDialogAndActivateItem = useCallback((item, show, lockedReason = null) => {
    setActiveItem(item);
    setLockMessage(lockedReason);
    setVisible(show);
  }, []);


  const handleStart = () => {
    // console.log('activeItem Tipe', activeItem?.type)
    setVisible(false);
    // console.log("Active Item", activeItem);
    if (activeItem.type === "text") {
      navigation.navigate("ReadDocumentScreen", {
        ...activeItem,
      });
    } else if (activeItem.type === "video") {
      navigation.navigate("PlayVideoScreen", {
        ...activeItem,
        uri: activeItem?.content,
      });
    } else if (activeItem.type === "quiz") {
      const subLower = String(activeItem.subtitle || '').toLowerCase();
      // Cek apakah ini adalah tes (bukan latihan biasa)
      // Semua ujian formal diarahkan ke TestScreen
      const isTestRoute = 
        subLower.includes("pre test") ||
        subLower.includes("post test") ||
        subLower.includes("tes awal") ||
        subLower.includes("tes akhir") ||
        subLower.includes("tes pertengahan") ||
        subLower.includes("tes kemampuan") ||
        subLower.includes("mid test") ||
        subLower.includes("mid-test") ||
        subLower.includes("mulai tes") ||
        subLower.includes("menyelam");
      if (isTestRoute) {
        console.log('[Home] Navigasi ke TestScreen, question_bank_id:', activeItem?.question_bank_id, 'id (Edunex):', activeItem?.id, 'subtitle:', activeItem?.subtitle);
        navigation.navigate("TestScreen", {
          ...activeItem,
          // Kirim question_bank_id secara eksplisit agar TestScreen bisa fetch soal dari Firebase
          question_bank_id: activeItem?.question_bank_id || activeItem?.id,
        });
      } else {
        navigation.navigate("PlayQuizScreen", {
          ...activeItem,
        });
      }
    }
  };

  const playSolo = () => {
    setVisible(false);
    navigation.navigate("SoloPlay", {
      question_bank: activeItem.question_bank,
    });
  };

  if (errorProgress || errorLearningPath) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text>Error Progress: {errorProgress?.message}</Text>
        <Text>Error LearningPath: {errorLearningPath?.message}</Text>
      </View>
    );
  }

  // Hanya blokir render saat fetch API Edunex aktif.
  // loadinProgress & loadingLearningPath TIDAK dipakai sebagai blocker
  // karena bisa stuck selamanya jika dokumen user belum ada di Firestore
  // (misal: user non-Edunex yang baru pertama login).
  if (loading) {
    return <ScreenLoading />;
  }

  // console.log(JSON.stringify(modules));
  return (
    <>
      <View
        style={[
          styles.container,
          // Paddings to handle safe area
          {
            paddingTop: insets.top,
            // paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
          // Constants.platform === "android" && {
          //   paddingTop: Constants.statusBarHeight,
          // },
        ]}
      >
        <FocusAwareStatusBar
          animated
          translucent
          backgroundColor="transparent"
          style={Platform.OS === "android" ? "light" : "dark"}
        />
        <SectionList
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[theme.colors.primary]}
            />
          }
          ListHeaderComponent={MainSwiper}
          stickySectionHeadersEnabled={false}
          sections={modules}
          keyExtractor={(item) => item.id}
          renderItem={({ item, section, index }) => {
            // console.log(section.color);
            // console.log(item, section);
            const currentModule = modules?.[section.index];
            const nextModule = modules?.[section.index + 1];
            // console.log("Next Module", nextModule);
            const nextSection = section?.data?.[index + 1];
            // console.log("Next Section", nextSection);
            const list = item.list;
            // console.log('list',currentModule.id)
            const submoduleId = item.id;

            //memastikan fungsi pre test tidak berulang jika sudah pernah melaksanakan
            if (item.submodul === "Pretest" || item.submodul === "Pre Test") {
              if (
                pretest?.[currentModule.id]?.lastSessionId ||
                learningPath?.[currentModule?.id]
              ) {
                return null;
              }
            }

            //memastikan fungsi post test tidak berulang jika sudah pernah melaksanakan
            if (item.submodul === "Posttest" || item.submodul === "Post Test") {
              if (posttest?.[currentModule.id]?.lastSessionId) {
                return null;
              }
            }

            // Hitung progress submodul (untuk ditambilkan di UI SubModule)
            let completedCount = 0;
            const totalCount = list.length;
            list.forEach((act) => {
              const mappedId = FIREBASE_QB_MAP[act.id] || act.question_bank_id || act.id;
              const actProgress = progress?.progress?.[`${act.contentType}_${mappedId}`] || progress?.progress?.[`${act.contentType}_${act.id}`];
              if (actProgress?.done === true || (actProgress?.start === true && act.subtitle === "Mulai")) {
                completedCount++;
              }
            });
            const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
            const progressText = `Selesai ${completedCount}/${totalCount} (${progressPercent}%)`;

            // Hitung progress SELURUH modul untuk syarat Tes Akhir
            let moduleCompletedCount = 0;
            let moduleTotalCount = 0;
            section.data.forEach((submodule) => {
              if (submodule.submodul === "Pretest" || submodule.submodul === "Pre Test" || submodule.submodul === "Tes Awal") return;
              if (submodule.submodul === "Posttest" || submodule.submodul === "Post Test" || submodule.submodul === "Tes Akhir") return;

              submodule.list.forEach((act) => {
                moduleTotalCount++;
                const mappedId = FIREBASE_QB_MAP[act.id] || act.question_bank_id || act.id;
                const actProgress = progress?.progress?.[`${act.contentType}_${mappedId}`] || progress?.progress?.[`${act.contentType}_${act.id}`];
                if (actProgress?.done === true || (actProgress?.start === true && act.subtitle === "Mulai")) {
                  moduleCompletedCount++;
                }
              });
            });
            const moduleProgressPercent = moduleTotalCount > 0 ? Math.round((moduleCompletedCount / moduleTotalCount) * 100) : 0;

            // console.log(nextModule);
            return (
              <>
                <SubModule
                  background={section.color}
                  icon={<IconSubModuleOneSvg width={18} height={18} />}
                  title={item.submodul}
                  progressText={progressText}
                />
                <FlatList
                  scrollEnabled={false}
                  numColumns={1}
                  data={list}
                  renderItem={({ item: actItem, index }) => {
                    let nextItem = [list?.[index + 1]];
                    let isLastMissionOnSubmodule = false;
                    if (!nextItem?.[0]) {
                      isLastMissionOnSubmodule = true;
                      if (nextSection?.list?.[0]) {
                        nextItem = [nextSection?.list?.[0]];
                      } else if (nextModule?.data?.[0]?.list?.[0]) {
                        nextItem = [nextModule?.data?.[0]?.list?.[0]];
                      }
                    }

                    // Cari item Tes Awal di modul ini untuk memeriksa apakah user sudah menyelesaikannya
                    const tesAwalSub = currentModule?.data?.find(sub => 
                      sub.submodul === 'Tes Awal' || sub.submodul === 'Pretest' || sub.submodul === 'Pre Test'
                    );
                    const tesAwalAct = tesAwalSub?.list?.[0];
                    const tesAwalQbId = tesAwalAct ? String(FIREBASE_QB_MAP[tesAwalAct.id] || tesAwalAct.question_bank_id || tesAwalAct.id) : null;
                    const tesAwalOriginalId = tesAwalAct ? String(tesAwalAct.id) : null;
                    
                    const isPreTestDone = !!(
                      (tesAwalQbId && userDocData?.pretest_bagian?.[tesAwalQbId]?.timestamp) ||
                      (tesAwalOriginalId && userDocData?.pretest_bagian?.[tesAwalOriginalId]?.timestamp) ||
                      pretest?.[currentModule.id]?.lastSessionId || 
                      learningPath?.[currentModule?.id]
                    );

                    return (
                      <Item
                        nextItem={nextItem}
                        isLastMissionOnSubmodule={isLastMissionOnSubmodule}
                        submoduleId={submoduleId}

                        learningPath={
                          learningPath?.[currentModule?.id]?.[submoduleId]
                        }

                        item={actItem}
                        progress={
                          (progress?.progress?.[
                          `${actItem.contentType}_${FIREBASE_QB_MAP[actItem.id] || actItem.question_bank_id || actItem.id}`
                          ] || progress?.progress?.[
                          `${actItem.contentType}_${actItem.id}`
                          ]) ?? {}
                        }
                        section={section}
                        navigation={navigation}
                        showDialogAndActivateItem={
                          handleShowDialogAndActivateItem
                        }
                        progressPercent={moduleProgressPercent}
                        isPreTestDone={isPreTestDone}
                        userDocData={userDocData}
                      />
                    );
                  }}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={{ alignItems: "center" }}
                // columnWrapperStyle={{ justifyContent: "space-between" }}
                />
              </>
            );
          }}
          // renderSectionHeader={({ section: { title } }) => {
          //   return <Text style={styles.header}>{title}</Text>;
          // }}
          renderSectionHeader={({
            section: { title, description, icon, color },
          }) => {
            // console.log(icon);
            return (
              <Module
                background={color}
                icon={icons[icon]}
                title={title}
                description={description}
              />
            );
          }}
          showsVerticalScrollIndicator={false}
          //onScroll={scrollHandler}
          contentContainerStyle={{ paddingTop: 10 }}
        />

        <View
          style={[
            styles.fixedHeader,
            {
              width: dimension.width,
              paddingTop: insets.top,
            },
            animatedStyles,
          ]}
        >
          <Appbar.Header style={styles.header}>
            <IconHeader icon={FlagIconSvg} />
            <IconHeader icon={CoinIconSvg} title={`${userDocData?.total_poin ?? "0"}`} />
            <IconHeader icon={HeartIconSvg} title="∞" />
            <IconHeader icon={NotivicationIconSvg} />
          </Appbar.Header>
        </View>
        {/* <View
          style={{
            flex: 1,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 10,
          }}
        > */}
        {/* <Text style={styles.title}>{manifest?.name}</Text> */}
        {/* <Button icon="star-circle" labelStyle={{ color: theme.colors.white }}>100</Button> */}
        {/* </View>
      </View> */}
      </View>
      <Portal>
        <Dialog visible={visible} onDismiss={hideDialog}>
          <Dialog.Title>{lockMessage ? "Aktivitas Terkunci 🔒" : "Ingin memulai?"}</Dialog.Title>

          <Dialog.Content>
            {lockMessage ? (
              <Text style={{ marginBottom: 8, fontSize: 16 }}>{lockMessage}</Text>
            ) : (
              <>
                {activeItem?.subtitle === "Pre Test" || activeItem?.subtitle === "Post Test" ? (
                  <Text style={{ marginBottom: 8 }}>
                    <Text style={{ fontWeight: "bold", color: "#D32F2F" }}>Penting:</Text> Setelah tes dimulai, kamu tidak bisa kembali ke halaman utama.
                  </Text>
                ) : null}

                {activeItem?.progress?.bestScore !== undefined && (
                  <Text style={{ fontWeight: 'bold', color: '#814DE5', fontSize: 16 }}>
                    🌟 Skor Terbaik Anda: {activeItem.progress.bestScore}
                  </Text>
                )}
              </>
            )}
          </Dialog.Content>

          <Dialog.Actions>
            {lockMessage ? (
              <Button onPress={() => hideDialog()}>Mengerti</Button>
            ) : (
              <>
                <Button onPress={() => hideDialog()}>Tidak</Button>
                <Button onPress={handleStart}>Mulai</Button>
              </>
            )}
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Tampilkan kuesioner jika user belum pernah mengisinya (has_completed_questionnaire = undefined/false) */}
      {userDocData && userDocData.has_completed_questionnaire !== true && (
        <OnboardingQuestionnaire visible={true} userId={user?.user_id} />
      )}
    </>
  );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  //   header: {
  //     fontSize: RFValue(20, standardScreenHeigh),
  //     padding: 10,
  //   },
  header: {
    // backgroundColor: "#814DE5",
    justifyContent: "space-around",
  },
  fixedHeader: {
    position: "absolute",
    // flexDirection: "row",
    // height: 100,
    // padding: 8,
    // paddingTop: Constants.statusBarHeight,
    // paddingHorizontal: 10,
    // paddingBottom: 5,
    backgroundColor: "white",
  },
  item: {
    height: RFValue(100, standardScreenHeigh),
    borderStyle: "solid",
    // borderWidth: 1,
    marginHorizontal: 10,
    marginVertical: 5,
    // padding: 10,
    // borderRadius: 12,
    borderColor: theme.colors.greyLight,
    // justifyContent: "space-around",
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    backgroundColor: "#ffffff",
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 12,
    gap: 16,
  },
  title: {
    fontSize: RFValue(20, standardScreenHeigh),
    color: theme.colors.white,
  },
  itemSubtitle: {
    // fontSize: RFValue(16, standardScreenHeigh),
    width: "85%",
    fontSize: 16,
    // color: type === "active" ? "#2C2C2C" : "#858494",
    color: "#858494",
    //color:"#2C2C2C",
    fontWeight: "700",
    // fontFamily: "MPLUSRounded1c_700Bold",
    lineHeight: 22,
  },
  icon: {
    alignSelf: "center",
    backgroundColor: "#CCCCCC",
    padding: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  iconWrapper: {
    borderRadius: 100,
    overflow: "hidden",
  },
  progress: {
    height: 8,
    backgroundColor: theme.colors.grey,
  },
});