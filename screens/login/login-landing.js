import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  SafeAreaView,
  Dimensions,
  Platform,
  StatusBar,
  Alert,
  Modal
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useNavigation } from "@react-navigation/native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import EdunexReal from "../../images/edunex-real";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";

import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { useAuth } from "../../components/AuthProvider";
import Constants from "expo-constants";

export default function LoginLandingScreen() {
const navigation = useNavigation();
  
  // Ambil state global dari AuthProvider
  // (Pastikan AuthProvider kamu menyediakan fungsi ini)
  const { setIsLoggedIn, setUser } = useAuth(); 

  // State Form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secureText, setSecureText] = useState(true);
  const [loading, setLoading] = useState(false);
  
  // State Lupa Kata Sandi
  const [isForgotModalVisible, setForgotModalVisible] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  // --- LOGIC LOGIN FIREBASE ---
  const handleLogin = async () => {
    // 1. Validasi Input Kosong
    if (!email || !password) {
      Alert.alert("Perhatian", "Email dan Kata Sandi wajib diisi.");
      return;
    }

    setLoading(true);

    try {
        // 2. PROSES LOGIN KE FIREBASE AUTH
        const userCredential = await auth().signInWithEmailAndPassword(email, password);
        const userAuth = userCredential.user;

        // 3. AMBIL DATA PROFIL DARI FIRESTORE (Opsional tapi disarankan)
        // Kita ambil data tambahan seperti 'name', 'level', 'batch' dari collection 'user'
        const userDoc = await firestore()
            .collection("user")
            .doc(userAuth.uid)
            .get();

        if (userDoc.exists) {
            const userData = userDoc.data();
            console.log("User Data Found:", userData);
            
            // Simpan data user ke Global State (Context)
            // Supaya nama & profilnya muncul di Home
            if (setUser) setUser(userData);
        } else {
            console.log("Data user tidak ditemukan di Firestore, pakai data Auth saja.");
        }
        console.log(setIsLoggedIn);
        // 4. UPDATE STATUS LOGIN
        // Ini akan memicu Navigator untuk pindah ke halaman Home
        if (setIsLoggedIn) setIsLoggedIn(true);


    } catch (error) {
      console.log("Login Error:", error);
      let msg = "Email atau sandi salah.";
      
      // Error Handling Khas Firebase
      if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
          msg = "Email atau kata sandi salah.";
      }
      if (error.code === 'auth/invalid-email') {
          msg = "Format email tidak valid.";
      }
      if (error.code === 'auth/too-many-requests') {
          msg = "Terlalu banyak percobaan gagal. Coba lagi nanti.";
      }
      
      Alert.alert("Login Gagal", msg);
    } finally {
      setLoading(false);
    }
  };
  // --- LOGIC LUPA KATA SANDI ---
  const handleForgotPassword = async () => {
    if (!forgotEmail) {
      Alert.alert("Perhatian", "Silakan masukkan email Anda.");
      return;
    }

    setForgotLoading(true);
    try {
      await auth().sendPasswordResetEmail(forgotEmail);
      Alert.alert(
        "Tautan Terkirim",
        "Silakan periksa kotak masuk (atau folder spam) email Anda untuk mengatur ulang kata sandi.",
        [{ text: "OK", onPress: () => setForgotModalVisible(false) }]
      );
      setForgotEmail(""); // reset email
    } catch (error) {
      console.log("Forgot Password Error:", error);
      let errMsg = "Terjadi kesalahan.";
      if (error.code === "auth/invalid-email") errMsg = "Format email tidak valid.";
      if (error.code === "auth/user-not-found") errMsg = "Email tidak terdaftar.";
      Alert.alert("Gagal", errMsg);
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* --- 1. HEADER NAV (Tombol Back) --- */}

        {/* --- 2. HERO SECTION (Maskot & Sapaan) --- */}
        <View style={styles.heroSection}>
           <Image
                source={require("../../assets/icons/IconEjaan.png")}
                style={styles.placeholderMascot}
              />
        </View>

        {/* --- 3. FORM INPUT --- */}
        <View style={styles.formContainer}>
          {/* Input Email */}
          <View style={styles.inputWrapper}>
            <Icon name="email-outline" size={20} color="#888" style={{marginRight: 10}} />
            <TextInput 
                placeholder="Masukkan Alamat Email" 
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholderTextColor="#999"
                autoCapitalize="none"
            />
          </View>

          {/* Input Password */}
          <View style={styles.inputWrapper}>
            <Icon name="lock-outline" size={20} color="#888" style={{marginRight: 10}} />
            <TextInput 
                placeholder="Masukkan Kata Sandi" 
                style={styles.input}
                secureTextEntry={secureText}
                value={password}
                onChangeText={setPassword}
                placeholderTextColor="#999"
            />
            <TouchableOpacity onPress={() => setSecureText(!secureText)}>
                <Icon name={secureText ? "eye-off-outline" : "eye-outline"} size={20} color="#888" />
            </TouchableOpacity>
          </View>
        </View>

        {/* --- 4. ACTION BUTTONS (Daftar & Masuk) --- */}
        <View style={styles.actionContainer}>
            <TouchableOpacity style={styles.btnRegister} onPress={() => navigation.navigate("Registration")}>
                <Text style={styles.textRegister}>Daftar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.btnLogin} 
              onPress={handleLogin}
              disabled={loading}
            >
                <Text style={styles.textLogin}>{loading ? "MEMUAT..." : "Masuk"}</Text>
            </TouchableOpacity>
        </View>

        <TouchableOpacity 
            style={{alignSelf: 'center', marginTop: 20}}
            onPress={() => setForgotModalVisible(true)}
        >
            <Text style={{color: '#888', fontSize: 13}}>Lupa Kata Sandi?</Text>
        </TouchableOpacity>

        {/* --- 5. SOCIAL LOGIN (Divider & Circle Buttons) --- */}
        {/* <View style={styles.dividerSection}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>ATAU MASUK DENGAN</Text>
            <View style={styles.line} />
        </View>

        <View style={styles.socialContainer}>
            <TouchableOpacity 
              style={styles.socialBtn} 
              onPress={() => navigation.navigate("WebView", {
                uri: Constants.expoConfig?.extra?.ssoEdunexURL || "https://sso-dev-edunex.itb.ac.id/?redirect=false"
              })}
            >
                <View style={{ width: 28, height: 28, justifyContent: 'center', alignItems: 'center' }}>
                    <EdunexReal width="100%" height="100%" /> 
                </View>
            </TouchableOpacity> */}

            {/* Tombol GOOGLE (Sembunyikan sementara) */}
            {/* <TouchableOpacity style={styles.socialBtn}>
                <Icon name="google" size={24} color="#DB4437" />
            </TouchableOpacity> */}

            {/* Tombol APPLE (Hanya di iOS) (Sembunyikan sementara) */}
            {/* <TouchableOpacity style={styles.socialBtn}>
                <Icon name="apple" size={24} color="#000" />
            </TouchableOpacity> */}
        {/* </View> */}

        {/* --- MODAL LUPA KATA SANDI --- */}
        <Modal
          visible={isForgotModalVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setForgotModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Lupa Kata Sandi</Text>
              <Text style={styles.modalDesc}>
                Masukkan email yang terdaftar untuk menerima tautan atur ulang kata sandi.
              </Text>

              <View style={[styles.inputWrapper, { width: "100%", backgroundColor: "#F9F9F9", borderWidth: 1, borderColor: "#E0E0E0" }]}>
                <Icon name="email-outline" size={20} color="#888" style={{ marginRight: 10 }} />
                <TextInput
                  style={styles.input}
                  placeholder="Alamat Email"
                  placeholderTextColor="#AAA"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                />
              </View>

              <View style={styles.modalActionRow}>
                <TouchableOpacity 
                  style={[styles.modalBtn, styles.modalBtnCancel]}
                  onPress={() => setForgotModalVisible(false)}
                  disabled={forgotLoading}
                >
                  <Text style={styles.modalBtnCancelText}>Batal</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.modalBtn, styles.modalBtnSend]}
                  onPress={handleForgotPassword}
                  disabled={forgotLoading}
                >
                  <Text style={styles.modalBtnSendText}>
                    {forgotLoading ? "Kirim..." : "Kirim"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

    </SafeAreaView>
  );
}

const { width, height } = Dimensions.get("window");
const multiplyFactor = height < 600 ? 0.5 : 0.65;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingTop: Platform.OS === "android" ? 30 : 0, // Tambahan padding untuk Android
  },
  headerNav: {
    paddingHorizontal: 20,
    marginTop: 10,
    zIndex: 10,
  },
  heroSection: {
    alignItems: "center",
    marginTop: 40,
    marginBottom: 40,
  },
  placeholderMascot: {
    width: 0.65 *RFValue(255, standardScreenHeigh),
    height: 0.65 * RFValue(255, standardScreenHeigh),
    backgroundColor: '#ffffff',
    resizeMode: 'contain',
    //borderRadius: 0, 
    marginBottom: 40
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  formContainer: {
    paddingHorizontal: 24,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 54,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: "#333",
    height: '100%',
  },
  actionContainer: {
    flexDirection: "row",
    paddingHorizontal: 24,
    gap: 12,
    marginTop: 10,
  },
  btnRegister: {
    flex: 1,
    height: 50,
    backgroundColor: "#E0E0E0",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  btnLogin: {
    flex: 1,
    height: 50,
    backgroundColor: "#00D169",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  textRegister: {
    color: "#555",
    fontWeight: "bold",
    fontSize: 15,
  },
  textLogin: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  dividerSection: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 40,
    marginTop: 40,
    marginBottom: 20,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#EEE",
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 11,
    color: "#AAA",
    fontWeight: "600",
  },
  socialContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginBottom: 40,
  },
  socialBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    justifyContent: "center",
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalContent: {
    width: "100%",
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 20,
  },
  modalActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 20,
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    height: 46,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  modalBtnCancel: {
    backgroundColor: "#F0F0F0",
  },
  modalBtnSend: {
    backgroundColor: "#544FD5",
  },
  modalBtnCancelText: {
    color: "#555",
    fontWeight: "bold",
  },
  modalBtnSendText: {
    color: "#FFF",
    fontWeight: "bold",
  },
});