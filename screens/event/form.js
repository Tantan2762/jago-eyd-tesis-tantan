import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  SafeAreaView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Button,
  HelperText,
  Text,
  TextInput,
  Switch,
  Checkbox,
} from "react-native-paper";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";

import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

import usePreventNav from "../../components/usePreventNav";
import { useNavigation, useRoute } from "@react-navigation/native";
import getRandomString from "../../utils/generateRandomString";
import theme from "../../config/theme";
import api from "../../services/api";
import shuffle from "lodash/shuffle";
import sampleSize from "lodash/sampleSize";
import { eventsCollection, FieldValue, questionBankCollection } from "../../services/firebase";
import { useSnackbar } from "../../components/SnackbarProvider";
import { useAuth } from "../../components/AuthProvider";
import cf from "../../services/cf";
import getQuizDB from "../../services/getQuizDB";

export default function EventFormScreen() {
  const {
    user: { username },
    is_edunex,
  } = useAuth();
  const route = useRoute();
  const navigation = useNavigation();
  const [availableModules, setAvailableModules] = useState([]);
  const [bankSoal, setBankSoal] = useState(route?.params?.item?.bankSoal || {});

  useEffect(() => {
    async function fetchModules() {
      try {
        const snapshot = await questionBankCollection.get();
        const modules = [];
        snapshot.forEach(doc => {
          if (doc.id === '_metadata') return; // Abaikan dokumen _metadata
          
          // Daftar ID Tes Awal & Tes Akhir yang harus diabaikan
          const excludedIds = ['74552', '74553', '166630', '166631', '166628', '166629'];
          if (excludedIds.includes(doc.id)) return;
          
          const data = doc.data();
          let title = doc.id;
          if (data.soal && data.soal.length > 0) {
            title = data.soal[0].activity_name || doc.id;
          }
          
          // Filter tambahan berdasarkan nama
          if (title.toLowerCase().includes('tes awal') || title.toLowerCase().includes('tes akhir')) return;

          modules.push({ id: doc.id, title });
        });
        
        // Sort based on ID to maintain consistent order
        modules.sort((a, b) => a.id.localeCompare(b.id));
        setAvailableModules(modules);
        
        // Initialize all to checked if it's a new form and bankSoal is empty
        if (route?.params?.mode !== "update" && Object.keys(route?.params?.item?.bankSoal || {}).length === 0) {
          const initialBankSoal = {};
          modules.forEach(m => initialBankSoal[m.id] = true);
          setBankSoal(initialBankSoal);
        }
      } catch (error) {
        console.log("Error fetching modules", error);
      }
    }
    fetchModules();
  }, [route?.params?.mode]);
  // const { control, handleSubmit, formState: {
  //     errors,
  //     isDirty,
  //     isSubmitting,
  //     isSubmitSuccessful,
  //     isSubmitted },
  //     reset,
  //     setValue } = useForm({
  //         defaultValues: {
  //             name: route?.params?.item?.name ?? "",
  //             jumlah_soal: route?.params?.item?.jumlah_soal ?? "10",
  //             time: route?.params?.item?.time ?? "10",
  //             index: route?.params?.item?.index ?? "1"
  //         }
  //     });

  //start condition saat form pertama kali ditampilkan
  const [form, setForm] = useState({
    name: route?.params?.item?.name ?? "",
    jumlah_soal: route?.params?.item?.jumlah_soal ?? "10",
    time: route?.params?.item?.time ?? "10",
    index: route?.params?.item?.index ?? "1",
  });


  const [errors, setErrors] = useState({});//cek error pada form (kelengkapan)
  const [isDirty, setIsDirty] = useState(false); //melihat unsave change dari form
  const [isSubmitting, setSubmitting] = useState(false);
  const [isTimerOn, setIsTimerOn] = useState(true); // Mengatur timer aktif secara default
  const [isCustomQuestions, setIsCustomQuestions] = useState(false); // Mengatur customQuestion non-aktif secara default
  const [passcode, setPasscode] = useState(); //set Passcode
  const { showSnackbar } = useSnackbar();
  const [questions, setQuestions] = useState([]);
  const [goBack, setGoBack] = useState(false);
  const [title] = useState(route?.params?.is_spada ? "Kuis" : "Kompetisi");
  const quizDB = useRef(getQuizDB(is_edunex ? "quizzes_edunex" : "quizzes"));

  useEffect(() => {
    quizDB.current = getQuizDB(is_edunex ? "quizzes_edunex" : "quizzes");
  }, [is_edunex]);
  
  usePreventNav({ hasUnsavedChanges: isDirty });
  
  const onToggleTimer = () => setIsTimerOn(!isTimerOn);
  const onToggleCustomQuestions = () => 
    setIsCustomQuestions(!isCustomQuestions);
  
   //Title akan berubah pengaturan jika mode "update", dan buat jika mode "create"
  useEffect(() => {
    if (route?.params?.mode === "update") {
      navigation.setOptions({ headerTitle: "Pengaturan " + title });
    } else {
      navigation.setOptions({ headerTitle: "Buat " + title });
    }
  }, [route, navigation, title]);


  //kalau mode update, simpan kembali timer, passcode, qustomQuestion, dan Question
  useEffect(() => {
    if (route?.params?.mode === "update" || route?.params?.initialData) {
      const item = route?.params?.mode === "update" ? route?.params?.item : route?.params?.initialData;
      const { isTimerOn, passcode, isCustomQuestions, questions, name, jumlah_soal, time } = item;
      
      setIsCustomQuestions(route?.params?.initialData ? true : isCustomQuestions);
      setQuestions(questions);
      setIsTimerOn(isTimerOn);
      
      setForm((f) => ({
        ...f,
        name: route?.params?.mode === "update" ? name : `${name} (Salinan)`,
        jumlah_soal: jumlah_soal ? String(jumlah_soal) : f.jumlah_soal,
        time: time ? String(time) : f.time
      }));

      if (route?.params?.mode === "update") {
        setPasscode(passcode);
      }
    }
  }, [JSON.stringify(route?.params?.item), JSON.stringify(route?.params?.initialData)]);

  //jika ada perubahan pada pertanyaan atau soal quiz
  useEffect(() => {
    const newData = route.params?.newData;

    if (newData?.questions) {
      setQuestions(newData?.questions);
      setForm((form) => ({
        ...form,
        jumlah_soal: `${newData?.questions.length}`, //perbarui jumlah_soal di firestore
      }));
      setErrors((errors) => ({ ...errors, questions: "", jumlah_soal: "" }));
      setIsDirty(true);
    }
  }, [JSON.stringify(route.params?.newData)]);

  //jika ada perubahan pada nama kompetisi
  const handleChange = (name) => (text) => {
    setForm((form) => ({ ...form, [name]: text }));//firestore "name" diubah pada variabel text
    setErrors((errors) => ({ ...errors, [name]: "" }));
    setIsDirty(true);
  };

  //validate jika form kosong
  const validate = () => {
    let newErrors = {};

    if (!form.name) {
      newErrors.name = "Judul wajib diisi";
    }

    if (!form.jumlah_soal) {
      newErrors.password = "Jumlah soal wajib diisi";
    }

    if (isTimerOn) {
      if (!form.time) {
        newErrors.time = "Waktu wajib diisi";
      }
    }

    //kalau custom Question aktif tapi belum ada soal
    if (isCustomQuestions) {
      if (questions.length <= 0) {
        newErrors.questions = "Soal belum ditambahkan!";
      }
    }

    //kalau customQuestion non-aktif tapi tidak ada soal yang terpilih
    if (!isCustomQuestions) {
      if (!Object.values(bankSoal).some((val) => val === true)) {
        newErrors.bankSoal = "Silakan pilih minimal 1 bank soal!";
      }
    }

    if (route?.params?.is_spada) {
      if (!form.index) {
        newErrors.index = "Urutan aktivitas wajib diisi";
      }
    }
    // else if (form.password.length < 8) {
    //     newErrors.password = "Password minimal 8 karakter";
    // }

    return newErrors;
  };

  // useEffect(() => {
  //     if (isSubmitSuccessful) {
  //         reset();
  //         //navigation.goBack();
  //         setGoBack(true);
  //     }

  // }, [reset, isSubmitSuccessful])

  useEffect(() => {
    // console.log(goBack, isDirty)
    if (goBack && !isDirty) {
      navigation.goBack();
    }
  }, [goBack, isDirty]);

  const handleSubmit = async () => {
    //console.log("on submit", data)
    if (isSubmitting) return;

    setSubmitting(true);
    const findErrors = validate();

    //kalau hasil validate() dalam findErrors ada, maka tidak bisa submit
    if (Object.values(findErrors).some((message) => message !== "")) {
      setErrors(findErrors);
      setSubmitting(false);
    } else {//jika tidak ada error dalam form (lengkap)
      const data = form;
      if (route?.params?.mode === "create") {
        try {
          const resPasscode = await cf.get("utils-getPasscode");
          const passcode = resPasscode?.data?.passcode;

          const selectedModuleIds = Object.keys(bankSoal).filter(id => bankSoal[id]);
          const jumlahBankSoal = selectedModuleIds.length || 1;

          const jumlahSoal = parseInt(data?.jumlah_soal ?? "10");
          const sisa = jumlahSoal % jumlahBankSoal;
          const masing2 = (jumlahSoal - sisa) / jumlahBankSoal;

          let bankArray = [];
          let distributedRandom = [];

          for (const id of selectedModuleIds) {
            const doc = await questionBankCollection.doc(id).get();
            if (doc.exists) {
              let soalList = doc.data().soal || [];
              
              // Mode Kompetisi hanya mendukung Pilihan Ganda & Benar/Salah
              soalList = soalList.filter(q => 
                !['highlight_error', 'construct_from_tokens'].includes(q.type)
              );

              // Map tipe agar terbaca oleh komponen PlayingRoom
              soalList = soalList.map(q => {
                let newType = q.type;
                if (['quiz-mc', 'fill_in_blank', 'choose_best_version'].includes(q.type)) {
                  newType = 'quiz';
                } else if (q.type === 'true_false') {
                  newType = 'quiz-tf';
                }
                
                // Tambahkan materi dan instruksi ke dalam teks pertanyaan
                let materi = doc.data().soal?.[0]?.activity_name || doc.id;
                let instruction = q.content?.instruction || 'Pilihlah jawaban yang tepat!';
                let newQuestionText = `[Materi: ${materi}]\nInstruksi: ${instruction}\n\n${q.content?.question || ''}`;

                return { 
                  ...q, 
                  type: newType,
                  content: {
                    ...(q.content || {}),
                    question: newQuestionText
                  }
                };
              });

              bankArray = [...bankArray, ...soalList];
              distributedRandom = [
                ...distributedRandom,
                ...sampleSize(shuffle(soalList), masing2)
              ];
            }
          }

          distributedRandom = [
            ...distributedRandom,
            ...sampleSize(shuffle(bankArray), sisa)
          ];

          let generateQuestions = shuffle(distributedRandom);
          
          if (isCustomQuestions) {
            generateQuestions = questions;
          }
          const custom_field = {
            ...data,
            isTimerOn,
            isCustomQuestions,
            status: "created",
            questions: generateQuestions,
          };

          let response; //
          let activity_id;
          if (route?.params?.is_spada) {
            if (is_edunex) {
              const createActivity = await api.post("course/activities", {
                data: {
                  attributes: {
                    module_id: route?.params?.module_id,
                    parent_id: null,
                    index: data.index,
                    name: data.name,
                    is_active: true,
                    start_at: "2020-01-01 00:00:00",
                    end_at: "2030-01-01 00:00:00",
                  },
                },
              });
              const activity_id = createActivity?.data?.data?.id;
              const body = {
                data: {
                  attributes: {
                    activity_id: activity_id,
                    name: data.name,
                    url: `https://kuis.us/play/${passcode}-${
                      is_edunex ? "edunex" : "spadi"
                    }`,
                    course_id: route?.params?.course_id,
                    lptk_id: 3,
                    settings: {
                      poin: {
                        enabled: true,
                        percentage: "100",
                      },
                      benar: {
                        enabled: true,
                        percentage: "0",
                      },
                      salah: {
                        enabled: true,
                        percentage: "0",
                      },
                    },
                  },
                },
              };
              response = await api.post("course/vlabs", body);
            }
          } else {
            const body = {
              data: {
                attributes: {
                  name: data.name,
                  login_required: false,
                  passcode: passcode,
                  custom_field: custom_field,
                },
              },
            };

            if (is_edunex) {
              response = await api.post("course/events", body);
            }
          }

          const id = response?.data?.data?.id || passcode;

          await eventsCollection.doc(passcode).set({
            ...custom_field,
            event_id: id,
            course_id: route?.params?.course_id ?? "",
            is_spada: route?.params?.is_spada ?? false,
            created_at: FieldValue.serverTimestamp(),
            created_by: username,
          });

          // await quizDB.current?.put({

          //     ...custom_field,
          //     event_id: id,
          //     course_id: route?.params?.course_id ?? "",
          //     module_id: route?.params?.module_id ?? "",
          //     course_name: route?.params?.course_name ?? "",
          //     module_name: route?.params?.module_name ?? "",
          //     activity_id,
          //     is_spada: route?.params?.is_spada ?? false,
          //     created_at: Date.now(),
          //     created_by: username,
          //     bankSoal,
          //     _id: passcode,
          // })

          showSnackbar({ message: title + " berhasil disimpan!" });
          setIsDirty(false);
          setGoBack(true);
        } catch (e) {
          // console.log(e.response?.data)
          showSnackbar({ message: e.message });
        }
      } else if (route?.params?.mode === "update") {
        try {
          let updatedFields = {
            ...route?.params?.item,
            ...data,
            course_name: route?.params?.course_name ?? "",
            module_name: route?.params?.module_name ?? "",
            isTimerOn,
            bankSoal,
            isCustomQuestions,
            updated_at: Date.now(),
            updated_by: username,
          };

          if (isCustomQuestions) {
            updatedFields.questions = questions;
          } else {
            if (
              route?.params?.item?.jumlah_soal !== data.jumlah_soal ||
              JSON.stringify(bankSoal) !==
                JSON.stringify(route?.params?.item?.bankSoal)
            ) {
              const selectedModuleIds = Object.keys(bankSoal).filter(id => bankSoal[id]);
              const jumlahBankSoal = selectedModuleIds.length || 1;

              const jumlahSoal = parseInt(data?.jumlah_soal ?? "10");
              const sisa = jumlahSoal % jumlahBankSoal;
              const masing2 = (jumlahSoal - sisa) / jumlahBankSoal;

              let bankArray = [];
              let distributedRandom = [];

              for (const id of selectedModuleIds) {
                const doc = await questionBankCollection.doc(id).get();
                if (doc.exists) {
                  let soalList = doc.data().soal || [];
                  
                  // Mode Kompetisi hanya mendukung Pilihan Ganda & Benar/Salah
                  soalList = soalList.filter(q => 
                    !['highlight_error', 'construct_from_tokens'].includes(q.type)
                  );

                  // Map tipe agar terbaca oleh komponen PlayingRoom
                  soalList = soalList.map(q => {
                    let newType = q.type;
                    if (['quiz-mc', 'fill_in_blank', 'choose_best_version'].includes(q.type)) {
                      newType = 'quiz';
                    } else if (q.type === 'true_false') {
                      newType = 'quiz-tf';
                    }
                    
                    // Tambahkan materi dan instruksi ke dalam teks pertanyaan
                    let materi = doc.data().soal?.[0]?.activity_name || doc.id;
                    let instruction = q.content?.instruction || 'Pilihlah jawaban yang tepat!';
                    let newQuestionText = `[Materi: ${materi}]\nInstruksi: ${instruction}\n\n${q.content?.question || ''}`;

                    return { 
                      ...q, 
                      type: newType,
                      content: {
                        ...(q.content || {}),
                        question: newQuestionText
                      }
                    };
                  });

                  bankArray = [...bankArray, ...soalList];
                  distributedRandom = [
                    ...distributedRandom,
                    ...sampleSize(shuffle(soalList), masing2)
                  ];
                }
              }

              distributedRandom = [
                ...distributedRandom,
                ...sampleSize(shuffle(bankArray), sisa)
              ];

              const generateQuestions = shuffle(distributedRandom);
              updatedFields.questions = generateQuestions;
            }
          }
          if (route?.params?.is_spada) {
          }
          await eventsCollection
            .doc(passcode)
            .set(updatedFields, { merge: true });
          //   await quizDB.current?.put?.(updatedFields);
          showSnackbar({ message: title + " berhasil disimpan!" });
          setIsDirty(false);
          setGoBack(true);
        } catch (e) {
          console.log("message", e.message);
        }
      }
    }
  };

  const handleDelete = () => {
    Alert.alert("Konfirmasi", "Anda yakin ingin menghapus kompetisi ini?", [
      { text: "Batal", style: "cancel", onPress: () => {} },
      {
        text: "Ya",
        style: "destructive",
        // If the user confirmed, then we dispatch the action we blocked earlier
        // This will continue the action that had triggered the removal of the screen
        onPress: async () => {
          try {
            // console.log("hallo aja", route?.params?.item?._id)
            // const doc = await quizDB.current?.get?.(route?.params?.item?._id);
            // console.log(doc);
            // await quizDB.current?.put?.({
            //   ...route?.params?.item,
            //   _deleted: true,
            // });
            // await quizDB.current?.remove?.({ ...route?.params?.item });
            // console.log("hallo")
            await eventsCollection.doc(passcode).delete();
            showSnackbar({ message: title + " berhasil dihapus!" });

            navigation.navigate("Event");
          } catch (e) {
            // console.log("e", e.message);
          }
        },
      },
    ]);
  };

  const handleGenerateAndReview = async () => {
    if (isSubmitting) return;

    const findErrors = validate();
    if (Object.values(findErrors).some((message) => message !== "")) {
      setErrors(findErrors);
      return;
    }

    setSubmitting(true);
    try {
      const data = form;
      const selectedModuleIds = Object.keys(bankSoal).filter(id => bankSoal[id]);
      const jumlahBankSoal = selectedModuleIds.length || 1;

      const jumlahSoal = parseInt(data?.jumlah_soal ?? "10");
      const sisa = jumlahSoal % jumlahBankSoal;
      const masing2 = (jumlahSoal - sisa) / jumlahBankSoal;

      let bankArray = [];
      let distributedRandom = [];

      for (const id of selectedModuleIds) {
        const doc = await questionBankCollection.doc(id).get();
        if (doc.exists) {
          let soalList = doc.data().soal || [];
          
          // Mode Kompetisi hanya mendukung Pilihan Ganda & Benar/Salah
          soalList = soalList.filter(q => 
            !['highlight_error', 'construct_from_tokens'].includes(q.type)
          );

          // Map tipe agar terbaca oleh komponen PlayingRoom
          soalList = soalList.map(q => {
            let newType = q.type;
            if (['quiz-mc', 'fill_in_blank', 'choose_best_version'].includes(q.type)) {
              newType = 'quiz';
            } else if (q.type === 'true_false') {
              newType = 'quiz-tf';
            }
            
            // Tambahkan materi dan instruksi ke dalam teks pertanyaan
            let materi = doc.data().soal?.[0]?.activity_name || doc.id;
            let instruction = q.content?.instruction || 'Pilihlah jawaban yang tepat!';
            let newQuestionText = `[Materi: ${materi}]\nInstruksi: ${instruction}\n\n${q.content?.question || ''}`;

            return { 
              ...q, 
              type: newType,
              content: {
                ...(q.content || {}),
                question: newQuestionText
              }
            };
          });

          bankArray = [...bankArray, ...soalList];
          distributedRandom = [
            ...distributedRandom,
            ...sampleSize(shuffle(soalList), masing2)
          ];
        }
      }

      distributedRandom = [
        ...distributedRandom,
        ...sampleSize(shuffle(bankArray), sisa)
      ];

      const generateQuestions = shuffle(distributedRandom);
      
      setQuestions(generateQuestions);
      setIsCustomQuestions(true);
      
      navigation.navigate("QuestionList", {
        questions: generateQuestions,
        jumlah_soal: form.jumlah_soal,
        handleChangeJumlahSoal: (newJumlah) => {
          handleChange("jumlah_soal")(newJumlah);
        },
        handleChangeQuestions: (newQuestions) => {
          setQuestions(newQuestions);
          setIsDirty(true);
        },
      });
    } catch (error) {
      showSnackbar({ message: "Gagal memuat soal: " + error.message });
    }
    setSubmitting(false);
  };

  const handleEditSoal = () => {
    navigation.navigate("QuestionList", {
      questions,
      jumlah_soal: form.jumlah_soal,

      handleChangeJumlahSoal: (newJumlah) => {
        handleChange("jumlah_soal")(newJumlah);
      },
      handleChangeQuestions: (newQuestions) => {
        setQuestions(newQuestions);
        setIsDirty(true);
      },
    });
  };

  const handleCheckBankSoal = (name) => (e) => {
    setBankSoal((currBankSoal) => ({
      ...currBankSoal,
      [name]: !currBankSoal[name],
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 10 }}
      >
        <TextInput
          mode="outlined"
          label={"Judul " + title}
          onChangeText={handleChange("name")}
          value={form.name}
          error={errors?.name ? true : false}
          disabled={isSubmitting}
        />
        <HelperText type="error" visible={errors?.name ? true : false}>
          {errors?.name}
        </HelperText>

        <TextInput
          mode="outlined"
          label="Jumlah Soal"
          onChangeText={handleChange("jumlah_soal")}
          value={form.jumlah_soal}
          error={errors?.jumlah_soal ? true : false}
          keyboardType="numeric"
          disabled={isSubmitting || isCustomQuestions}
        />
        <HelperText type="error" visible={errors?.jumlah_soal ? true : false}>
          {errors?.jumlah_soal}
        </HelperText>

        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Switch
            onValueChange={onToggleCustomQuestions}
            value={isCustomQuestions}
            color={theme.colors.accent}
          />
          <Text>Buat Soal Sendiri</Text>
        </View>

        {isCustomQuestions ? (
          <>
            <Button
              disabled={isSubmitting}
              onPress={handleEditSoal}
              mode="outlined"
              compact
              style={{ borderWidth: 1 }}
            >
              Editor Soal
            </Button>
            <HelperText type="error" visible={errors?.questions ? true : false}>
              {errors?.questions}
            </HelperText>
          </>
        ) : (
          <View style={{ marginVertical: 10 }}>
            <HelperText type="info">
              Soal-soal akan diambil secara acak dari bank soal Jago EYD
              berikut:
            </HelperText>

            {availableModules.map(module => (
              <TouchableOpacity
                key={module.id}
                style={styles.checkbox}
                onPress={handleCheckBankSoal(module.id)}
              >
                <Checkbox
                  status={bankSoal[module.id] ? "checked" : "unchecked"}
                />
                <Text>{module.title}</Text>
              </TouchableOpacity>
            ))}
            <HelperText type="error" visible={errors?.bankSoal ? true : false}>
              {errors?.bankSoal}
            </HelperText>

            <Button
              disabled={isSubmitting}
              loading={isSubmitting}
              onPress={handleGenerateAndReview}
              mode="outlined"
              compact
              style={{ borderWidth: 1, marginTop: 10 }}
            >
              Buat dan Tinjau Soal
            </Button>
          </View>
        )}

        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Switch
            onValueChange={onToggleTimer}
            value={isTimerOn}
            color={theme.colors.accent}
          />
          <Text>Tampilkan penghitung waktu mundur</Text>
        </View>

        <TextInput
          mode="outlined"
          label="Waktu Setiap Soal (Detik)"
          disabled={!isTimerOn || isSubmitting}
          onChangeText={handleChange("time")}
          value={form.time}
          keyboardType="numeric"
          error={errors?.time ? true : false}
        />

        <HelperText type="error" visible={errors?.time ? true : false}>
          {errors?.time}
        </HelperText>

        {route?.params?.is_spada && (
          <>
            <TextInput
              mode="outlined"
              label="Urutan Aktivitas"
              onChangeText={handleChange("index")}
              value={form.index}
              error={errors?.index ? true : false}
              keyboardType="numeric"
              disabled={isSubmitting}
            />

            <HelperText type="info">
              Index Aktivitas berupa angka untuk mengurutkan kuis pada modul
              ini.
            </HelperText>
            <HelperText type="error" visible={errors?.index ? true : false}>
              {errors?.index}
            </HelperText>
          </>
        )}

        <Button
          loading={isSubmitting}
          onPress={handleSubmit}
          mode="contained"
          contentStyle={{ height: 50 }}
        >
          Simpan
        </Button>
        {route?.params?.mode === "update" && (
          <Button
            loading={isSubmitting}
            onPress={handleDelete}
            mode="contained"
            color={theme.colors.red}
            style={{ marginTop: 10 }}
            contentStyle={{ height: 50 }}
          >
            Hapus
          </Button>
        )}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  checkbox: {
    flexDirection: "row",
    alignItems: "center",
  },
});
