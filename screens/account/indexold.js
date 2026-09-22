import React from "react";
import { SafeAreaView, StyleSheet, View, Alert } from "react-native";
import { Text, Button, Avatar } from "react-native-paper";
import { useAuth } from "../../components/AuthProvider";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import { getStatusText } from "../spada";

export default function AccountScreen() {
  const { logout, user, isLoggedIn } = useAuth();

  const handleLogout = () => {
    Alert.alert("Keluar Aplikasi", "Anda yakin ingin keluar dari aplikasi?", [
      {
        text: "Tidak",
        onPress: () => {},
        style: "cancel",
      },
      {
        text: "Ya",
        onPress: () => {
          logout();
        },
      },
    ]);
  };

  if (!isLoggedIn) {
    return null;
  }

  return (
    <>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      <SafeAreaView style={styles.container}>
        <View
          style={{
            marginVertical: 10,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Avatar.Icon icon="account" size={80} />
          <Text style={{ textAlign: "center", fontSize: 20 }}>{`${
            user?.front_degree !== "-" ? user?.front_degree + ". " : ""
          }${user?.name}${
            user?.back_degree !== "-" ? ", " + user?.back_degree : ""
          }`}</Text>
          <Text style={{ textAlign: "center" }}>
            {getStatusText(user?.level)}
          </Text>
        </View>
        <Button icon="logout" mode="contained" onPress={handleLogout}>
          Logout
        </Button>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
