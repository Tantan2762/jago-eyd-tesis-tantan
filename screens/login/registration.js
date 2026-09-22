import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useNavigation } from "@react-navigation/native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

// --- IMPORTS ---
import auth from '@react-native-firebase/auth';
import { userCollection } from "../../services/firebase"; 

export default function RegisterScreen() {
  const navigation = useNavigation();

  // --- STATE ---
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [secureText, setSecureText] = useState(true);
  const [secureConfirmText, setSecureConfirmText] = useState(true);
  const [loading, setLoading] = useState(false);

  function formatedTimestamp(){
    const d = new Date()
    const date = d.toISOString().split('T')[0];
    const time = d.toTimeString().split(' ')[0];
    return `${date} ${time}`
  }

  // --- LOGIC REGISTER ---
  const handleRegister = async () => {
    if (!name || !email || !password) {
      Alert.alert("Perhatian", "Mohon lengkapi Nama, Email, dan Password.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Gagal", "Konfirmasi kata sandi tidak cocok.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Perhatian", "Kata sandi minimal 6 karakter.");
      return;
    }

    setLoading(true);

    try {
      const userCredential = await auth().createUserWithEmailAndPassword(email, password);
      const user = userCredential.user;

      await user.updateProfile({ displayName: name });

      const userData = {
        user_id: user.uid,
        email: email,
        name: name,
        username: email.split("@")[0],
        level: "GUEST",
        ms_account: "-",
        thumbnail: "-",
        join_jagoeyd: formatedTimestamp(),
        batch: "thesis_2026",
        role: "student",
        mode: "public",
        pretest: {},
        posttest: {}
      };

      await userCollection.doc(user.uid).set(userData);

      // Alert dihapus karena Firebase otomatis melakukan auto-login
      // dan Navigator akan berpindah ke Home secara langsung.
    } catch (error) {
      console.log("Register Error:", error);
      let msg = "Terjadi kesalahan.";
      if (error.code === 'auth/email-already-in-use') msg = "Email sudah terdaftar.";
      if (error.code === 'auth/invalid-email') msg = "Format email salah.";
      if (error.code === 'auth/weak-password') msg = "Kata sandi terlalu lemah.";
      Alert.alert("Gagal Daftar", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <KeyboardAwareScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.formContainer}>
            
            {/* --- INPUT EMAIL --- */}
            <View style={{ marginBottom: 20 }}>
                <Text style={styles.inputLabel}>ALAMAT EMAIL *</Text>
                <View style={styles.inputBox}>
                    <TextInput 
                        placeholder="Masukkan Alamat Email"
                        placeholderTextColor="#999"
                        style={styles.inputReal}
                        value={email}
                        onChangeText={setEmail}
                        autoCapitalize="none"
                        keyboardType="email-address"
                    />
                </View>
            </View>

            {/* --- INPUT PASSWORD --- */}
            <View style={{ marginBottom: 20 }}>
                <Text style={styles.inputLabel}>KATA SANDI *</Text>
                <View style={styles.inputBox}>
                    <TextInput 
                        placeholder="Masukkan kata sandi"
                        placeholderTextColor="#999"
                        style={styles.inputReal}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={secureText}
                        autoCapitalize="none"
                    />
                    <TouchableOpacity onPress={() => setSecureText(!secureText)}>
                        <Icon name={secureText ? "eye-off-outline" : "eye-outline"} size={20} color="#888" />
                    </TouchableOpacity>
                </View>
                <Text style={styles.helperText}>6-16 karakter</Text>
            </View>

            {/* --- INPUT CONFIRM PASSWORD --- */}
            <View style={{ marginBottom: 20 }}>
                <Text style={styles.inputLabel}>MASUKKAN KEMBALI KATA SANDI *</Text>
                <View style={styles.inputBox}>
                    <TextInput 
                        placeholder="Ulangi kata sandi"
                        placeholderTextColor="#999"
                        style={styles.inputReal}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        secureTextEntry={secureConfirmText}
                        autoCapitalize="none"
                    />
                    <TouchableOpacity onPress={() => setSecureConfirmText(!secureConfirmText)}>
                        <Icon name={secureConfirmText ? "eye-off-outline" : "eye-outline"} size={20} color="#888" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* --- INPUT NAMA --- */}
            <View style={{ marginBottom: 20 }}>
                <Text style={styles.inputLabel}>NAMA PANGGILAN *</Text>
                <View style={styles.inputBox}>
                    <TextInput 
                        placeholder="Masukkan nama panggilan"
                        placeholderTextColor="#999"
                        style={styles.inputReal}
                        value={name}
                        onChangeText={setName}
                        autoCapitalize="words"
                    />
                </View>
                <Text style={styles.helperText}>Maks. 20 karakter</Text>
            </View>

            {/* Terms */}
            <Text style={styles.termsText}>
                Dengan mendaftar, kamu menyetujui <Text style={{color:'#00D169'}}>Syarat Penggunaan</Text> dan <Text style={{color:'#00D169'}}>Kebijakan Privasi</Text>.
            </Text>

            {/* Button */}
            <TouchableOpacity 
                style={[styles.btnFull, { backgroundColor: '#00D169', marginTop: 20 }]} 
                onPress={handleRegister} 
                disabled={loading}
            >
                <Text style={styles.btnTextWhite}>
                    {loading ? "MENYIMPAN..." : "DAFTAR SEKARANG"}
                </Text>
            </TouchableOpacity>

        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  formContainer: { paddingHorizontal: 24, paddingTop: 20 },
  
  inputLabel: { fontSize: 11, fontWeight: 'bold', color: '#888', marginBottom: 8, letterSpacing: 0.5 },
  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 4, paddingHorizontal: 16, height: 50 },
  inputReal: { flex: 1, color: '#333', fontSize: 14, height: '100%' },
  helperText: { fontSize: 11, color: '#999', marginTop: 5 },
  
  termsText: { fontSize: 12, color: '#888', lineHeight: 18, marginTop: 10 },
  btnFull: { width: '100%', height: 50, borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
  btnTextWhite: { color: '#FFF', fontWeight: 'bold', fontSize: 15 },
});