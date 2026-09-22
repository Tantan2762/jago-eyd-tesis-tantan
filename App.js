import "react-native-gesture-handler";
import "./utils/b64";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { Provider as ThemeProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import theme from "./config/theme";
import Navigator from "./Navigator";
import { PoinProvider } from "./components/Poin";
import AuthProvider from "./components/AuthProvider";
import { LogBox } from "react-native";
import SnackbarProvider from "./components/SnackbarProvider";
import useUpdateAlert from "./components/useUpdateAlert";
// LogBox.ignoreLogs(['Setting a timer']);

export default function App() {
  useUpdateAlert();
  // useLocalNotification(); // Komen sementara agar tidak crash sebelum APK baru di-build
  return (
    <SafeAreaProvider>
      <ThemeProvider theme={theme}>
        <SnackbarProvider duration={5000}>
          <AuthProvider>
            <StatusBar
              animated
              translucent
              backgroundColor="transparent"
              style="light"
            />
            <PoinProvider>
              <Navigator />
            </PoinProvider>
          </AuthProvider>
        </SnackbarProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
