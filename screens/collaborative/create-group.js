//File ini berfungsi untuk membuat group dengan generate soal & id 
import React, { useEffect, useState, useRef } from 'react';
import { View, Alert, SafeAreaView, StyleSheet, TouchableOpacity } from 'react-native';
import { Button, HelperText, Text, TextInput, Switch, Checkbox, IconButton} from "react-native-paper";
import { useNavigation, useRoute } from "@react-navigation/native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import randomColor from "randomcolor";
import * as Clipboard from "expo-clipboard";

import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import { collabCollection,FieldValue } from '../../services/firebase'; 
import getRandomString from '../../utils/generateRandomString'; // Impor fungsi untuk menghasilkan ID grup
import usePreventNav from "../../components/usePreventNav";
import theme from "../../config/theme";
import { useAuth } from "../../components/AuthProvider";
import { useSnackbar } from "../../components/SnackbarProvider";
import shuffle from "lodash/shuffle";
import sampleSize from "lodash/sampleSize";
import { groupBy, join } from 'lodash';
import useDeviceUUID from "../../components/useDeviceUUID";

export default function CreateCollabGroup () {
    //CONDITIONAL STATEMENT
    const [errors, setErrors] = useState({});//cek error pada form (kelengkapan)
    const [isDirty, setIsDirty] = useState(false); //melihat unsave change dari form
    const [isSubmitting, setSubmitting] = useState(false);
    const [isTimerOn, setIsTimerOn] = useState(true); // Mengatur timer aktif secara default
    const [isCustomQuestions, setIsCustomQuestions] = useState(false); // Mengatur customQuestion non-aktif secara default
    const [passcode, setPasscode] = useState(); //set Passcode
    const { showSnackbar } = useSnackbar();
    const [questions, setQuestions] = useState([]);
    const [goBack, setGoBack] = useState(false);
    const [title] = useState("Grup");
    
    //INITIALIZATION PARAMETERS
    const route = useRoute();//
    const navigation = useNavigation();
    const device_uuid = useDeviceUUID();

    //mengambil username akun
    const {
        user: { username }, user
      //  is_edunex,
      } = useAuth();

      //inisiasi bank soal (all true berarti semua jenis soal diambil)
    const [bankSoal, setBankSoal] = useState({
        penulisanUnsurSerapan: route?.params?.item?.bankSoal?.penulisanUnsurSerapan ?? false,
        pemakaianHuruf: route?.params?.item?.bankSoal?.pemakaianHuruf ?? true,
        pemakaianTandaBaca:route?.params?.item?.bankSoal?.pemakaianTandaBaca ?? true,
        penulisanKata: route?.params?.item?.bankSoal?.penulisanKata ?? false,
      });
    
    //inisiasi form untuk firestore
    const [form, setForm] = useState({
        name: route?.params?.item?.name ?? "",
        jumlah_soal: route?.params?.item?.jumlah_soal ?? "10",
        time: route?.params?.item?.time ?? "10",
        //LBName:  route?.params?.item?.LBName ?? "Umum"
    });

    // const [name, setName] = useState(''); // Nama grup
    // const [createdBy, setCreatedBy] = useState(''); // Username atau pembuat grup
    // const [jumlahSoal, setJumlahSoal] = useState(''); // Jumlah soal
    // const [time, setTime] = useState(''); // Waktu
    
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

    useEffect(() => {
        if (route?.params?.mode === "update") {
          const { isTimerOn, passcode, isCustomQuestions, questions } =
            route?.params?.item;
          // setValue("name", name);
          // setValue("jumlah_soal", jumlah_soal);
          setIsCustomQuestions(isCustomQuestions);
          setQuestions(questions);
          setIsTimerOn(isTimerOn);
          // setValue("time", time);
          setPasscode(passcode);
        }
      }, [JSON.stringify(route?.params?.item)]);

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
    
    const validate = () => {
        let newErrors = {};
    
        if (!form.name) {
          newErrors.name = "Judul wajib diisi";
        }
        if (!form.jumlah_soal) {
          newErrors.jumlah_soal = "Jumlah kuis wajib diisi";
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
        return newErrors;
     };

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
              const groupID = getRandomString(5);
    
              const jumlahBankSoal = Object.values(bankSoal).filter(
                (val) => val
              ).length;
    
              const jumlahSoal = parseInt(data?.jumlah_soal ?? "10");
              const sisa = jumlahSoal % jumlahBankSoal;
              const masing2 = (jumlahSoal - sisa) / jumlahBankSoal;
    
              let penulisanUnsurSerapan = { default: [] };
              let pemakaianHuruf = { default: [] };
              let pemakaianTandaBaca = { default: [] };
              let penulisanKata = { default: [] };
              if (bankSoal.penulisanUnsurSerapan)
                penulisanUnsurSerapan = await import(
                  "../../assets/question-bank/penulisan-unsur-serapan.json"
                );
    
              if (bankSoal.pemakaianHuruf)
                pemakaianHuruf = await import(
                  "../../assets/question-bank/pemakaian-huruf.json"
                );
    
              if (bankSoal.pemakaianTandaBaca)
                pemakaianTandaBaca = await import(
                  "../../assets/question-bank/pemakaian-tanda-baca.json"
                );
    
              if (bankSoal.penulisanKata)
                penulisanKata = await import(
                  "../../assets/question-bank/penulisan-kata.json"
                );
    
              const bank = [
                ...pemakaianHuruf.default,
                ...penulisanKata.default,
                ...pemakaianTandaBaca.default,
                ...penulisanUnsurSerapan.default,
              ];
              const distributedRandom = [
                ...sampleSize(shuffle(pemakaianHuruf.default), masing2),
                ...sampleSize(shuffle(penulisanKata.default), masing2),
                ...sampleSize(shuffle(pemakaianTandaBaca.default), masing2),
                ...sampleSize(shuffle(penulisanUnsurSerapan.default), masing2),
                ...sampleSize(shuffle(bank), sisa),
              ];
    
              let generateQuestions = shuffle(distributedRandom); //sampleSize(shuffle(bank), parseInt(data?.jumlah_soal ?? "10"));
              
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
        
              await collabCollection.doc(groupID).set({
                ...custom_field,
                created_at: FieldValue.serverTimestamp(),
                created_by: username,
                poin_tim: 0,
                poin_kuis:0,
                non_gamified:false,
              });

              // await leaderboardTeam.doc(form?.LBName ?? "Umum").collection("teams").doc(groupID).set({
              //   group_name :form?.name,
              //   joined_at:FieldValue.serverTimestamp(),
              //   total_poin:0,
              //   jumlah_soal:form?.jumlah_soal,
              // },{
              //   merge:true,
              // })

              const eventDocRef = collabCollection.doc(groupID);
              const participantColRef = eventDocRef.collection("participants");
              const participantDocRef = participantColRef.doc(device_uuid);
              
              Alert.alert("Grup berhasil dibuat", "Anda merupakan koordinator grup yang juga tergabung sebagai peserta.", [
                // { 
                //   text: "Tidak", 
                //   onPress: () => {
                //     navigation.navigate("Mode Kolaboratif");
                //   }
                // },
                {
                  text: "Oke",
                  // If the user confirmed, then we dispatch the action we blocked earlier
                  // This will continue the action that had triggered the removal of the screen
                  onPress: async () => {
                    try{
                    await participantDocRef.set(
                      {
                        name:user?.name,
                        username,
                        color: randomColor({
                          luminosity: "light",
                        }),
                        poin: 0,
                        created_at: FieldValue.serverTimestamp(),
                        quiz_id: groupID,
                        benar: 0,
                        salah: 0,
                        sum_pesan:0,
                        sum_reaksi:0,                    
                        device_uuid,
                      },
                      { merge: true }
                    );
                    showSnackbar({message : "Berhasil menambahkan " + user?.name + " dalam tim!"});
                    }catch(e){
                      console.log("e", e.message);
                    }
                  },
                },
              ]);
              // showSnackbar({ message: title + " berhasil disimpan!" });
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
                isTimerOn,
                bankSoal,
                isCustomQuestions,
                updated_at: FieldValue.serverTimestamp(),
                updated_by: username,
              };
    
              await collabCollection.doc(passcode).set(updatedFields, { merge: true });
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
        Alert.alert("Konfirmasi", "Anda yakin ingin menghapus grup ini?", [
          { text: "Batal", style: "cancel", onPress: () => {} },
          {
            text: "Ya",
            style: "destructive",
            // If the user confirmed, then we dispatch the action we blocked earlier
            // This will continue the action that had triggered the removal of the screen
            onPress: async () => {
              try {
                await collabCollection.doc(passcode).delete();
                showSnackbar({ message: title + " berhasil dihapus!" });
    
                navigation.navigate("Mode Kolaboratif");
              } catch (e) {
                // console.log("e", e.message);
              }
            },
          },
        ]);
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

    // ///////////////////////////////////////////////////////////////////
    //  // Validasi input
    // const handleCreateGroup = async () => {
    //     if (name === '' || createdBy === '' || jumlahSoal === '' || time === '') {
    //         Alert.alert('Pastikan kembali!', 'Semua field harus diisi');
    //         return;
    //     }

    //     const groupID = getRandomString(5); // Menghasilkan ID grup yang unik

    //     // Simpan data grup ke Firestore
    //     try {
    //         // Menggunakan set untuk menambahkan dokumen dengan ID yang ditentukan
    //         await collabCollection.doc(groupID).set({
    //             name,          // Nama grup dari input pengguna
    //             created_at: new Date(), // Timestamp saat grup dibuat
    //             created_by: createdBy,   // Username pembuat grup
    //             jumlah_soal: parseInt(jumlahSoal), // Jumlah soal (dikonversi ke integer)
    //             time,          // Waktu dari input pengguna
    //         });
    //         Alert.alert('Sukses', 'Grup berhasil dibuat!');
    //         navigation.navigate('Mode Kolaboratif'); // Kembali ke menu kolaboratif
    //     } catch (error) {
    //         Alert.alert('Error', 'Gagal membuat grup: ' + error.message);
    //     }
    // };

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
          label={"Nama " + title}
          onChangeText={handleChange("name")}
          value={form.name}
          error={errors?.name ? true : false}
          disabled={isSubmitting}
        />
        <HelperText type="error" visible={errors?.name ? true : false}>
          {errors?.name}
        </HelperText>

  {/*SEMENTARA NONAKTIF UNTUK UJI KOLABORATIF
        <TextInput
          mode="outlined"
          label="Jumlah Kuis"
          onChangeText={handleChange("jumlah_soal")}
          value={form.jumlah_soal}
          error={errors?.jumlah_soal ? true : false}
          keyboardType="numeric"
          disabled={isSubmitting || isCustomQuestions}
        /> 
        <HelperText type="error" visible={errors?.jumlah_soal ? true : false}>
          {errors?.jumlah_soal}
        </HelperText>
     SEMENTARA NONAKTIF UNTUK PENGUJIAN KOLABORATIF   */}

        {/* <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Switch
            onValueChange={onToggleCustomQuestions}
            value={isCustomQuestions}
            color={theme.colors.accent}
          />
          <Text>Buat Soal Sendiri</Text>
        </View> */}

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
            {route?.params?.mode === "update" && (
              <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Text style={styles.passcode}>{passcode}</Text>
                  <IconButton
                    onPress={() => {
                      Clipboard.setStringAsync(passcode);
                      showSnackbar({ message: "Kode akses berhasil disalin!" });
                    }}
                    color={theme.colors.theme}
                    mode="outlined"
                    icon="content-copy"
                  />
                </View>
            )}
            <HelperText type="info">
              Soal-soal akan diambil secara acak dari bank soal Jago EYD.
            </HelperText>
{/* 
            <TouchableOpacity
              style={styles.checkbox}
              onPress={handleCheckBankSoal("pemakaianHuruf")}
            >
              <Checkbox
                status={bankSoal.pemakaianHuruf ? "checked" : "unchecked"}
              />
              <Text>Pemakaian Huruf</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.checkbox}
              onPress={handleCheckBankSoal("penulisanKata")}
            >
              <Checkbox
                status={bankSoal.penulisanKata ? "checked" : "unchecked"}
              />
              <Text>Penulisan Kata</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.checkbox}
              onPress={handleCheckBankSoal("pemakaianTandaBaca")}
            >
              <Checkbox
                status={bankSoal.pemakaianTandaBaca ? "checked" : "unchecked"}
              />
              <Text>Pemakaian Tanda Baca</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.checkbox}
              onPress={handleCheckBankSoal("penulisanUnsurSerapan")}
            >
              <Checkbox
                status={
                  bankSoal.penulisanUnsurSerapan ? "checked" : "unchecked"
                }
              />
              <Text>Penulisan Unsur Serapan</Text>
            </TouchableOpacity> */}
            <HelperText type="error" visible={errors?.bankSoal ? true : false}>
              {errors?.bankSoal}
            </HelperText>
          </View>
        )}

        {/* <TextInput
          mode="outlined"
          label="Bergabung atau buat ruang antar tim"
          onChangeText={handleChange("LBName")}
          value={form.LBName}
          error={errors?.LBName ? true : false}
          disabled={isSubmitting || isCustomQuestions}
          //style={{padd}}
        /> */}
        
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
//     <View style={{ padding: 20 }}>
//             <TextInput
//                 placeholder="Nama Grup"
//                 value={name}
//                 onChangeText={setName}
//                 style={{ borderWidth: 1, marginBottom: 10, padding: 10 }}
//             />
//             <TextInput
//                 placeholder="Dibuat Oleh"
//                 value={createdBy}
//                 onChangeText={setCreatedBy}
//                 style={{ borderWidth: 1, marginBottom: 10, padding: 10 }}
//             />
//             <TextInput
//                 placeholder="Jumlah Soal"
//                 value={jumlahSoal}
//                 onChangeText={setJumlahSoal}
//                 keyboardType="numeric" // Mengizinkan input angka
//                 style={{ borderWidth: 1, marginBottom: 10, padding: 10 }}
//             />
//             <TextInput
//                 placeholder="Waktu"
//                 value={time}
//                 onChangeText={setTime}
//                 style={{ borderWidth: 1, marginBottom: 10, padding: 10 }}
//             />
//             <Button title="Buat Grup" onPress={handleCreateGroup} />
//         </View>
//     );
// };
