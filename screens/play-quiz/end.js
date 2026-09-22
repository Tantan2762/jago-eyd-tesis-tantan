import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  StyleSheet,
  View,
  Dimensions,
  Platform,
  UIManager,
  LayoutAnimation,
} from "react-native";
import { useFocusEffect, useRoute } from "@react-navigation/native";
import LottieView from "lottie-react-native";
import { Button, Text, TextInput, HelperText } from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import { usePoin } from "../../components/Poin";
import theme from "../../config/theme";
import Edunex from "../../images/edunex";

import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import api from "../../services/api";
import isEmail from "validator/lib/isEmail";
import { useAuth } from "../../components/AuthProvider";
import { FieldValue, progressCollection } from "../../services/firebase";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function EndPublicPlay({bkt, submoduleId, onFinish, progressId}) {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  const progressDocRef = progressCollection.doc(`${user?.user_id}`);
  
  const { poin, resetPoin } = usePoin();
  const [bestScore, setBestScore] = useState(null);

  useEffect(() => {
    if (progressId) {
      progressDocRef.get().then((doc) => {
        const data = doc.data();
        const oldBest = data?.progress?.[progressId]?.bestScore || 0;
        const newBest = Math.max(oldBest, poin);
        
        setBestScore(newBest);
        
        // Simpan skor terbaik ke Firebase jika poin lebih besar dari sebelumnya atau baru pertama kali
        if (poin >= oldBest) {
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
      setBestScore(poin); // Fallback jika tidak ada progressId
    }
  }, [progressId, poin]);

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const scroll = useRef();
  const [form, setForm] = useState({
    username: "",
    name: "",
    password_status: "1",
    password: "",
    email: "",
    level: "student",
    lptk_id: "3",
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [pass, setPass] = useState(true);
  const [passIcon, setPassIcon] = useState("eye");

  const handleChange = (name) => (text) => {
    setForm((form) => ({ ...form, [name]: text }));
    setErrors((errors) => ({ ...errors, [name]: "" }));
  };

  const validate = () => {
    let newErrors = {};
    if (!form.name) {
      newErrors.name = "Nama wajib diisi";
    }

    if (!form.email) {
      newErrors.email = "Email wajib diisi";
    } else if (!isEmail(form.email)) {
      newErrors.email = "Email tidak valid";
    }

    if (!form.username) {
      newErrors.username = "Username wajib diisi";
    }

    if (!form.password) {
      newErrors.password = "Password wajib diisi";
    }
    // else if (form.password.length < 8) {
    //     newErrors.password = "Password minimal 8 karakter";
    // }

    return newErrors;
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const findErrors = validate();

    if (Object.values(findErrors).some((message) => message !== "")) {
      setErrors(findErrors);
      setSubmitting(false);
    } else {
      //navigation.navigate("Tab")
      try {
        const response = await api.post("course/users", {
          data: {
            attributes: form,
          },
        });
        // console.log(response?.data?.data)
        navigation.navigate("Login");
      } catch (e) {
        console.log(e?.response?.data);
        setSubmitting(false);
        setErrors((errors) => ({ ...errors, username: e.message }));
      }
    }
  };

  const showHidePassword = async () => {
    if (pass == false) {
      setPass(true);
      setPassIcon("eye");
    }

    if (pass == true) {
      setPass(false);
      setPassIcon("eye-off");
    }
  };
  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.container}
      innerRef={(value) => {
        scroll.current = value;
      }}
      showsVerticalScrollIndicator={false}
    >
      {!showForm && (
        <>
        <LottieView
            loop={true}
            autoPlay
            // ref={animation => {
            //     correctAnimation.current = animation
            // }}
            // buatkan logic : jika poin lebih kecil dari pada 70 maka akan muncul animasi gagal
            {...((((bkt && bkt.PL < 0.7) || (poin < 70)) && {
              source: require("../../assets/animations/animation_failed.json"),
              style: {
                width: width * 0.5,
                height: width * 0.5,
                backgroundColor: "transparent",
              },
            }) ||
              // jika poin lebih besar dari 70 maka akan muncul animasi berhasil
              (((bkt && bkt.PL >= 0.7) || (poin >= 70)) && {
                source: require("../../assets/animations/trophy.json"),
                style: {
                  width: width * 0.5,
                  height: width * 0.5,
                  backgroundColor: "transparent",
                },
              }))}
            // source={require("../../assets/animations/trophy.json")}
            style={{
              width: width * 0.5,
              height: width * 0.5,
              backgroundColor: "transparent",
            }}
          />
          {bkt && bkt.PL <= 0.4 && (
            <Text style={styles.selamat}>
              Pemahaman Anda pada materi ini masih kurang. Perbanyak lagi membaca materi dan latihan kuisnya!
            </Text>
          )}
          {bkt && bkt.PL > 0.4 && bkt.PL < 0.7 && (
            <Text style={styles.selamat}>Pemahaman Anda pada materi ini sudah cukup baik. Perbanyak lagi latihan kuisnya!</Text>
          )}
          {bkt && bkt.PL >= 0.7 && (
            <Text style={styles.selamat}>
              Selamat! Pemahaman Anda sangat baik pada materi ini!
            </Text>
          )}
          {!bkt && poin < 70 && (
            <Text style={styles.selamat}>
              Anda mendapatkan {poin} poin! Masih dibawah 70, silahkan ulangi
              atau membaca materi terlebih dahulu.
            </Text>
          )}
          {!bkt && poin >= 70 && poin <= 100 && (
            <Text style={styles.selamat}>Anda mendapatkan {poin} poin!</Text>
          )}
          {!bkt && poin >= 100 && (
            <Text style={styles.selamat}>
              Selamat! Anda terdeteksi Jago EYD!
            </Text>
          )}

          {bestScore !== null && (
            <Text style={[styles.selamat, { marginTop: 10, fontWeight: 'bold', color: theme.colors.primary }]}>
              🌟 Skor Terbaik Anda: {bestScore}
            </Text>
          )}
          
          <Button
            onPress={() => {
              resetPoin();
              if (onFinish) {
                onFinish();
              } else {
                navigation.navigate("Home");
              }
            }}
            style={styles.btn}
          >
            <Text style={{ fontSize: 20, color: theme.colors.white }}>
              Selesai
            </Text>
          </Button>
          {/* <LottieView
            loop={true}
            autoPlay
            // ref={animation => {
            //     correctAnimation.current = animation
            // }}
            // buatkan logic : jika poin lebih kecil dari pada 70 maka akan muncul animasi gagal
            {...((poin < 70 && {
              source: require("../../assets/animations/animation_failed.json"),
              style: {
                width: width * 0.5,
                height: width * 0.5,
                backgroundColor: "transparent",
              },
            }) ||
              // jika poin lebih besar dari 70 maka akan muncul animasi berhasil
              (poin >= 70 && {
                source: require("../../assets/animations/trophy.json"),
                style: {
                  width: width * 0.5,
                  height: width * 0.5,
                  backgroundColor: "transparent",
                },
              }))}
            // source={require("../../assets/animations/trophy.json")}
            style={{
              width: width * 0.5,
              height: width * 0.5,
              backgroundColor: "transparent",
            }}
          />
          {poin < 70 && (
            <Text style={styles.selamat}>
              Anda mendapatkan {poin} bintang! Masih dibawah 70, silahkan ulangi
              atau membaca materi terlebih dahulu.
            </Text>
          )}
          {poin >= 70 && poin <= 100 && (
            <Text style={styles.selamat}>Anda mendapatkan {poin} bintang!</Text>
          )}
          {poin >= 100 && (
            <Text style={styles.selamat}>
              Selamat! Anda terdeteksi Jago EYD!
            </Text>
          )}
          
          <Button
            onPress={() => {
              // navigation.goBack();
              navigation.navigate("Home");
              // setShowForm(true);
            }}
            style={styles.btn}
          >
            <Text style={{ fontSize: 20, color: theme.colors.white }}>
              Selesai
            </Text>
          </Button> */}
        </>
      )}
      {/* {showForm && <Text style={styles.selamat}>Ayo buat akun Anda!</Text>} */}
      {/* {!showForm &&
            <View style={{ marginTop: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Button onPress={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setShowForm(true)
                }} style={styles.btn} mode="contained" color={theme.colors.white}>Ya</Button>
                <Button onPress={() => {
                    navigation.goBack();
                }} style={styles.btn} mode="contained" color={theme.colors.white}>Tidak</Button>
            </View>} */}
      {/* {
            showForm &&
            <View style={{ width: width * .8, marginTop: 10, }}>
                <TextInput
                    left={<TextInput.Icon style={{ marginRight: 10 }} size={20} name="account" color="#00003050" />}
                    mode="outlined"
                    label="Nama"
                    placeholder="Nama"
                    disabled={submitting}
                    error={errors.name ? true : false}
                    textContentType="name"
                    value={form.name}
                    onChangeText={handleChange("name")}
                />
                <HelperText type={"error"} visible={errors.name ? true : false}>{errors.name}</HelperText>
                <TextInput
                    left={<TextInput.Icon style={{ marginRight: 10 }} size={20} name="email" color="#00003050" />}
                    mode="outlined"
                    label="Email"
                    placeholder="Email"
                    disabled={submitting}
                    error={errors.email ? true : false}
                    value={form.email}
                    textContentType="emailAddress"
                    onChangeText={handleChange("email")}
                />
                <HelperText type={"error"} visible={errors.email ? true : false}>{errors.email}</HelperText>
                <TextInput
                    left={<TextInput.Icon style={{ marginRight: 10 }} size={20} name="key" color="#00003050" />}
                    mode="outlined"
                    label="Username"
                    placeholder="Username"
                    disabled={submitting}
                    error={errors.username ? true : false}
                    textContentType="username"
                    value={form.username}
                    onChangeText={handleChange("username")}
                />
                <HelperText type={"error"} visible={errors.username ? true : false}>{errors.username}</HelperText>
                <TextInput left={<TextInput.Icon style={{ marginRight: 10 }} size={20} name="lock" color="#00003050" />}
                    right={<TextInput.Icon style={{ marginRight: 10 }} size={20} name={passIcon} onPress={showHidePassword} color="#00003050" />}
                    error={errors.password ? true : false}
                    value={form.password}
                    label="Password"
                    placeholder="Password"
                    mode="outlined"
                    disabled={submitting}
                    onChangeText={handleChange("password")}
                    secureTextEntry={pass} />
                <HelperText type={"error"} visible={errors.password ? true : false}>{errors.password}</HelperText>
                <Button loading={submitting} disabled={submitting} onPress={handleSubmit} icon={() => <Edunex />} mode="contained" color={theme.colors.white} style={{ marginTop: 20 }} contentStyle={[styles.btn, { height: 50 }]}>Buat Akun Baru</Button>

            </View>
        } */}
    </KeyboardAwareScrollView>
  );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
    flex: 1,
  },
  selamat: {
    marginVertical: 10,
    fontSize: 20,
    textAlign: "center",
  },
  btn: {
    marginVertical: 20,
    backgroundColor: theme.colors.primary,
  },
  input: {
    width: width * 0.8,
  },
});
