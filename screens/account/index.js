import React, { useCallback, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  View,
  Alert,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { Text, Button, Avatar, Appbar, IconButton, Portal, Dialog, Paragraph } from "react-native-paper";
import { useAuth } from "../../components/AuthProvider";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import { getStatusText } from "../spada";
import ManAvatar from "../../assets/dummy/man_avatar.svg";
import WomanAvatar from "../../assets/dummy/woman_avatar.svg";
import AvatarOneSvg from "../../assets/dummy/avatar_1.svg";
import AvatarTwoSvg from "../../assets/dummy/avatar_2.svg";
import AvatarThreeSvg from "../../assets/dummy/avatar_3.svg";
import AvatarFourSvg from "../../assets/dummy/avatar_4.svg";
import AvatarFiveSvg from "../../assets/dummy/avatar_5.svg";
import AvatarSixSvg from "../../assets/dummy/avatar_6.svg";
import theme from "../../config/theme";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import CoinIconSvg from "../../assets/icons/coin_38x38.svg";

const formatWaktu = (totalSeconds) => {
  if (!totalSeconds || totalSeconds <= 0) return "00:00:00";
  const jam = Math.floor(totalSeconds / 3600);
  const sisaBagiJam = totalSeconds % 3600;
  const menit = Math.floor(sisaBagiJam / 60);
  const detik = Math.floor(sisaBagiJam % 60);
  
  const pad = (num) => String(num).padStart(2, "0");
  return `${pad(jam)}:${pad(menit)}:${pad(detik)}`;
};

export default function AccountScreen() {
  const { logout, user, isLoggedIn, flushGameplayTime, resetLearningTime } = useAuth();
  const navigate = useNavigation();
  const [resetDialogVisible, setResetDialogVisible] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  
  useFocusEffect(
    useCallback(() => {
      console.log("====================================");
      console.log("🔍 [DEBUG AccountScreen] User Data:", {
        name: user?.name,
        email: user?.email,
        level: user?.level,
        user_id: user?.user_id || user?.uid,
        total_waktu_bermain: user?.total_waktu_bermain,
        canResetTime: (user?.level?.toUpperCase?.() === "LECTURER" || user?.level?.toUpperCase?.() === "ADMIN")
      });
      console.log("====================================");
    }, [])
  );

  const handleOpenResetDialog = () => {
    console.log("🔘 [DEBUG AccountScreen] Opening reset learning time dialog");
    setResetSuccess(false);
    setResetDialogVisible(true);
  };

  const handleConfirmReset = async () => {
    console.log("⚡ [DEBUG AccountScreen] Reset confirmed, calling resetLearningTime(0)...");
    setIsResetting(true);
    try {
      const ok = await resetLearningTime(0);
      console.log("⚡ [DEBUG AccountScreen] resetLearningTime result:", ok);
      if (ok) {
        setResetSuccess(true);
      } else {
        Alert.alert("Gagal", "Gagal mengatur ulang waktu belajar. Silakan coba lagi.");
        setResetDialogVisible(false);
      }
    } catch (error) {
      console.error("[Account] Gagal reset:", error);
      Alert.alert("Error", "Terjadi kesalahan saat mengatur ulang waktu belajar.");
      setResetDialogVisible(false);
    } finally {
      setIsResetting(false);
    }
  };

  const handleLogout = async () => {
    try {
      console.log("[Account] Logging out...");
      await logout();
    } catch (e) {
      console.error("[Account] Logout error:", e);
    }
  };

  if (!isLoggedIn) {
    return null;
  }

  return (
    <>
      {/* <Appbar.Header>
        <Appbar.Content title="Profil" />
        <Appbar.Action
          icon="cog-outline"
          onPress={() => {
            navigate.navigate("SettingScreen");
          }}
        />
      </Appbar.Header> */}
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />

      <SafeAreaView style={styles.container}>
        <ScrollView>
          <View
            style={{
              //marginTop: 10,
              padding: 20,
              alignItems: "center",
              backgroundColor: theme.colors.primary,
            }}
          >
            <View
              style={{
                marginVertical: 10,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              {/* <Avatar.Icon icon="account" size={80} /> */}
              <View
                style={{
                  backgroundColor: theme.colors.secondary,
                  padding: 20,
                  margin: 20,
                  borderRadius: 50,
                }}
              >
                <ManAvatar width={60} height={60} />
              </View>

              <Text
                style={{
                  textAlign: "center",
                  fontSize: 20,
                  color: theme.colors.white,
                }}
              >
                {user?.name ?? "No Name"}
              </Text>
              <Text style={{ textAlign: "center", color: theme.colors.white, marginBottom: 8 }}>
                {(user?.level)}
              </Text>

              {/* Menampilkan Total Waktu Belajar/Bermain */}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 4 }}>
                <View style={{
                  backgroundColor: "rgba(255, 255, 255, 0.2)",
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 20,
                }}>
                  <Text style={{ textAlign: "center", color: theme.colors.white, fontSize: 14, fontWeight: "600" }}>
                    ⏱ Waktu Belajar: {formatWaktu(user?.total_waktu_bermain || 0)}
                  </Text>
                </View>

                {/* Tombol icon reset waktu belajar di sebelah kanan (khusus level LECTURER dan ADMIN) */}
                {(user?.level?.toUpperCase?.() === "LECTURER" || user?.level?.toUpperCase?.() === "ADMIN") && (
                  <IconButton
                    icon="refresh"
                    size={20}
                    color={theme.colors.white}
                    style={{
                      backgroundColor: "rgba(255, 255, 255, 0.25)",
                      margin: 0,
                      marginLeft: 8,
                    }}
                    onPress={handleOpenResetDialog}
                  />
                )}
              </View>
            </View>
            <Button
              icon="logout"
              mode="contained"
              onPress={handleLogout}
              style={{ backgroundColor: theme.colors.secondary, margin: 16 }}
            >
              Logout
            </Button>

            {/* ── Tombol sementara untuk testing DDA Service (riset) ── */}
            {/*
              <Button
                icon="flask-outline"
                mode="outlined"
                onPress={() => navigate.navigate('DDATest')}
                style={{
                  borderColor: '#6C63FF',
                  marginHorizontal: 16,
                  marginBottom: 8,
                }}
                labelStyle={{ color: '#6C63FF' }}
              >
                🧪 Test DDA Service
              </Button>
              <Button
                icon="bug-outline"
                mode="outlined"
                onPress={() => navigate.navigate('C1C6Test')}
                style={{
                  borderColor: '#4ADE80',
                  marginHorizontal: 16,
                  marginBottom: 16,
                }}
                labelStyle={{ color: '#4ADE80' }}
              >
                🛠 Test Soal C1-C6
              </Button>
            */}
            </View>

       
          <View style={styles.containerAvatars}>
            <View style={styles.containerAvatar}>
              <View
                style={{
                  backgroundColor: theme.colors.accent,
                  padding: 20,
                  margin: 20,
                  borderRadius: 50,
                }}
              >
                <ManAvatar width={60} height={60} />
              </View>
              <View style={styles.coin}>
                <CoinIconSvg width={20} height={20} margin={4} />
                <Text style={{ fontWeight: 700, color: theme.colors.greyText }}>
                  342
                </Text>
              </View>
              <Button
                // icon="download"
                mode="contained"
                onPress={""}
                style={{ backgroundColor: theme.colors.accent, margin: 16 }}
              >
                Dipilih
              </Button>
            </View>
            <View style={styles.containerAvatar}>
              <View
                style={{
                  backgroundColor: theme.colors.grey,
                  padding: 20,
                  margin: 20,
                  borderRadius: 50,
                }}
              >
                <WomanAvatar width={60} height={60} />
              </View>
              <View style={styles.coin}>
                <CoinIconSvg width={20} height={20} margin={4} />
                <Text style={{ fontWeight: 700, color: theme.colors.greyText }}>
                  342
                </Text>
              </View>
              <Button
                // icon="download"
                mode="contained"
                onPress={""}
                style={{ backgroundColor: theme.colors.grey, margin: 16 }}
              >
                Klaim
              </Button>
            </View>
            <View style={styles.containerAvatar}>
              <View
                style={{
                  backgroundColor: theme.colors.grey,
                  padding: 20,
                  margin: 20,
                  borderRadius: 50,
                }}
              >
                <AvatarOneSvg width={60} height={60} />
              </View>
              <View style={styles.coin}>
                <CoinIconSvg width={20} height={20} margin={4} />
                <Text style={{ fontWeight: 700, color: theme.colors.greyText }}>
                  342
                </Text>
              </View>
              <Button
                // icon="download"
                mode="contained"
                onPress={""}
                style={{ backgroundColor: theme.colors.grey, margin: 16 }}
              >
                Klaim
              </Button>
            </View>
            <View style={styles.containerAvatar}>
              <View
                style={{
                  backgroundColor: theme.colors.grey,
                  padding: 20,
                  margin: 20,
                  borderRadius: 50,
                }}
              >
                <AvatarTwoSvg width={60} height={60} />
              </View>
              <View style={styles.coin}>
                <CoinIconSvg width={20} height={20} margin={4} />
                <Text style={{ fontWeight: 700, color: theme.colors.greyText }}>
                  342
                </Text>
              </View>
              <Button
                // icon="download"
                mode="contained"
                onPress={""}
                style={{ backgroundColor: theme.colors.grey, margin: 16 }}
              >
                Klaim
              </Button>
            </View>
            <View style={styles.containerAvatar}>
              <View
                style={{
                  backgroundColor: theme.colors.grey,
                  padding: 20,
                  margin: 20,
                  borderRadius: 50,
                }}
              >
                <AvatarThreeSvg width={60} height={60} />
              </View>
              <View style={styles.coin}>
                <CoinIconSvg width={20} height={20} margin={4} />
                <Text style={{ fontWeight: 700, color: theme.colors.greyText }}>
                  342
                </Text>
              </View>
              <Button
                // icon="download"
                mode="contained"
                onPress={""}
                style={{ backgroundColor: theme.colors.grey, margin: 16 }}
              >
                Klaim
              </Button>
            </View>
            <View style={styles.containerAvatar}>
              <View
                style={{
                  backgroundColor: theme.colors.grey,
                  padding: 20,
                  margin: 20,
                  borderRadius: 50,
                }}
              >
                <AvatarFourSvg width={60} height={60} />
              </View>
              <View style={styles.coin}>
                <CoinIconSvg width={20} height={20} margin={4} />
                <Text style={{ fontWeight: 700, color: theme.colors.greyText }}>
                  342
                </Text>
              </View>
              <Button
                // icon="download"
                mode="contained"
                onPress={""}
                style={{ backgroundColor: theme.colors.grey, margin: 16 }}
              >
                Klaim
              </Button>
            </View>
            <View style={styles.containerAvatar}>
              <View
                style={{
                  backgroundColor: theme.colors.grey,
                  padding: 20,
                  margin: 20,
                  borderRadius: 50,
                }}
              >
                <AvatarFiveSvg width={60} height={60} />
              </View>
              <View style={styles.coin}>
                <CoinIconSvg width={20} height={20} margin={4} />
                <Text style={{ fontWeight: 700, color: theme.colors.greyText }}>
                  342
                </Text>
              </View>
              <Button
                // icon="download"
                mode="contained"
                onPress={""}
                style={{ backgroundColor: theme.colors.grey, margin: 16 }}
              >
                Klaim
              </Button>
            </View>
            <View style={styles.containerAvatar}>
              <View
                style={{
                  backgroundColor: theme.colors.grey,
                  padding: 20,
                  margin: 20,
                  borderRadius: 50,
                }}
              >
                <AvatarSixSvg width={60} height={60} />
              </View>
              <View style={styles.coin}>
                <CoinIconSvg width={20} height={20} margin={4} />
                <Text style={{ fontWeight: 700, color: theme.colors.greyText }}>
                  342
                </Text>
              </View>
              <Button
                // icon="download"
                mode="contained"
                onPress={""}
                style={{ backgroundColor: theme.colors.grey, margin: 16 }}
              >
                Klaim
              </Button>
            </View>
          </View>

        </ScrollView>
      </SafeAreaView>

      {/* ── Modal Dialog Konfirmasi Atur Ulang Waktu Belajar (EYD V & Paper Portal) ── */}
      <Portal>
        <Dialog
          visible={resetDialogVisible}
          onDismiss={() => {
            if (!isResetting) setResetDialogVisible(false);
          }}
          style={{
            borderRadius: 16,
            backgroundColor: "#FFFFFF",
            marginHorizontal: 24,
          }}
        >
          <Dialog.Title style={{ fontSize: 18, fontWeight: "bold", color: "#1E293B" }}>
            {resetSuccess ? "Berhasil" : "Atur Ulang Waktu Belajar"}
          </Dialog.Title>
          <Dialog.Content>
            {resetSuccess ? (
              <Paragraph style={{ fontSize: 14, color: "#475569", lineHeight: 22 }}>
                Waktu belajar berhasil diatur ulang menjadi 00:00:00.
              </Paragraph>
            ) : (
              <Paragraph style={{ fontSize: 14, color: "#475569", lineHeight: 22 }}>
                Apakah Anda yakin ingin mengatur ulang waktu belajar menjadi 00:00:00?
              </Paragraph>
            )}
          </Dialog.Content>
          <Dialog.Actions style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
            {resetSuccess ? (
              <Button
                mode="contained"
                onPress={() => {
                  setResetSuccess(false);
                  setResetDialogVisible(false);
                }}
                style={{ borderRadius: 8 }}
                buttonColor={theme.colors.primary}
              >
                Tutup
              </Button>
            ) : (
              <>
                <Button
                  onPress={() => setResetDialogVisible(false)}
                  disabled={isResetting}
                  textColor="#64748B"
                >
                  Batal
                </Button>
                <Button
                  mode="contained"
                  onPress={handleConfirmReset}
                  loading={isResetting}
                  disabled={isResetting}
                  style={{ borderRadius: 8, marginLeft: 8 }}
                  buttonColor={theme.colors.primary}
                >
                  Atur Ulang
                </Button>
              </>
            )}
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // justifyContent: "center",
    backgroundColor: theme.colors.greyLigh,
  },
  containerAvatars: {
    flexWrap: "wrap",
    // backgroundColor: theme.colors.greyLight,
    margin: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  containerAvatar: {
    // padding: 20,
    margin: 10,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: theme.colors.grey,
    borderRadius: 12,
  },
  coin: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    // backgroundColor: theme.colors.primary,
  },
});
