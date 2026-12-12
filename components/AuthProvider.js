import React, { useEffect, useState, useCallback, useRef } from "react";
import * as SecureStore from "expo-secure-store";
import api from "../services/api";
import Loading from "./Loading";
import { SafeAreaView, AppState } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useDocumentData } from "react-firebase-hooks/firestore";
import { settingsDoc } from "../services/firebase";

import auth from "@react-native-firebase/auth";
import firestore from "@react-native-firebase/firestore";
import { use } from "react";
import { set } from "react-hook-form";

import apiStudent from "../services/apiStudent";

const AuthContext = React.createContext();

// SecureStore keys untuk force-kill session recovery
const HEARTBEAT_KEY = "jagoeyd_session_heartbeat"; // format: "userId|timestamp"
const SESSION_START_KEY = "jagoeyd_session_start"; // format: "userId|timestamp"

export function useAuth() {
  return React.useContext(AuthContext);
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState({});
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  //const [loading, setLoading] = useState(false);
  const [access_token, setAccessToken] = useState(null);
  const [username, setUsername] = useState(null);
  const [is_edunex, setIsEdunex] = useState(false);
  const [setting, loadingSetting] = useDocumentData(settingsDoc);
  const [isFirstTime, setIsFirstTime] = useState(true); //sementara aktif untuk pengujian DDA
  const [loading, setLoading] = useState(true);

  // ============================================================
  // ACTIVE LEARNING TIME TRACKER
  // Strategi:
  //   1. Heartbeat tick tiap 1 detik → akumulasi ke pendingActiveSeconds
  //   2. Flush ke Firestore tiap 30 detik
  //   3. Saat minimize / background → flush langsung
  //   4. Force-kill recovery: simpan heartbeat ke SecureStore tiap 5 detik,
  //      lalu saat launch berikutnya hitung waktu yang "hilang" dan tambahkan
  // ============================================================

  const lastActiveTimestamp = useRef(Date.now());
  const pendingActiveSeconds = useRef(0);
  const userIdRef = useRef(null);
  const heartbeatTickCount = useRef(0);

  useEffect(() => {
    userIdRef.current = user?.user_id || user?.uid || auth().currentUser?.uid;
  }, [user?.user_id, user?.uid]);

  // Simpan heartbeat ke SecureStore (untuk recovery saat force-kill)
  const persistHeartbeat = useCallback(async () => {
    const uid =
      user?.user_id ||
      user?.uid ||
      auth().currentUser?.uid ||
      userIdRef.current;
    if (!uid) return;
    try {
      await SecureStore.setItemAsync(HEARTBEAT_KEY, `${uid}|${Date.now()}`);
    } catch (_) {}
  }, [user?.user_id, user?.uid]);

  // Hapus heartbeat saat session berakhir normal (minimize / logout)
  const clearHeartbeat = useCallback(async () => {
    try {
      await SecureStore.deleteItemAsync(HEARTBEAT_KEY);
      await SecureStore.deleteItemAsync(SESSION_START_KEY);
    } catch (_) {}
  }, []);

  // Saat login / app launch → recover waktu orphaned dari session yang di-force kill
  const recoverOrphanedTime = useCallback(
    async (uid) => {
      try {
        const heartbeatRaw = await SecureStore.getItemAsync(HEARTBEAT_KEY);
        const sessionStartRaw =
          await SecureStore.getItemAsync(SESSION_START_KEY);
        if (!heartbeatRaw || !sessionStartRaw) return;

        const [hbUid, hbTs] = heartbeatRaw.split("|");
        const [ssUid, ssTs] = sessionStartRaw.split("|");

        // Hanya recover jika heartbeat milik user yang sama
        if (hbUid !== uid || ssUid !== uid) {
          await clearHeartbeat();
          return;
        }

        const sessionStart = parseInt(ssTs, 10);
        const lastHeartbeat = parseInt(hbTs, 10);
        const orphanedSeconds = Math.floor(
          (lastHeartbeat - sessionStart) / 1000,
        );

        // Hanya recover jika wajar: > 0 dan < 4 jam (14400 detik)
        // Ini mencegah recovery data yang sangat lama / tidak masuk akal
        if (orphanedSeconds > 0 && orphanedSeconds < 14400) {
          console.log(
            `[Timer] Recovering ${orphanedSeconds}s from force-killed session`,
          );
          await firestore()
            .collection("user")
            .doc(uid)
            .set(
              {
                total_waktu_bermain:
                  firestore.FieldValue.increment(orphanedSeconds),
              },
              { merge: true },
            );
        }

        await clearHeartbeat();
      } catch (e) {
        console.warn("[Timer] Failed to recover orphaned time:", e);
        await clearHeartbeat();
      }
    },
    [clearHeartbeat],
  );

  // Flush pendingActiveSeconds ke Firestore
  const flushGameplayTime = useCallback(async () => {
    const currentUserId =
      user?.user_id ||
      user?.uid ||
      auth().currentUser?.uid ||
      userIdRef.current;
    if (!currentUserId) return;

    const totalToFlush = pendingActiveSeconds.current;
    if (totalToFlush > 0) {
      pendingActiveSeconds.current = 0;
      try {
        await firestore()
          .collection("user")
          .doc(currentUserId)
          .set(
            {
              total_waktu_bermain: firestore.FieldValue.increment(totalToFlush),
            },
            { merge: true },
          );

        setUser((prev) =>
          prev
            ? {
                ...prev,
                total_waktu_bermain:
                  (prev.total_waktu_bermain || 0) + totalToFlush,
              }
            : prev,
        );
      } catch (e) {
        console.log("Error flushing gameplay time:", e);
        pendingActiveSeconds.current += totalToFlush;
      }
    }
  }, [user?.user_id, user?.uid]);

  // Heartbeat active ticker — 1 detik interval
  useEffect(() => {
    const interval = setInterval(async () => {
      const currentUserId =
        user?.user_id ||
        user?.uid ||
        auth().currentUser?.uid ||
        userIdRef.current;
      if (AppState.currentState === "active" && currentUserId) {
        const now = Date.now();
        const diff = Math.floor((now - lastActiveTimestamp.current) / 1000);
        lastActiveTimestamp.current = now;

        if (diff > 0 && diff <= 10) {
          pendingActiveSeconds.current += diff;
        }

        // Simpan heartbeat ke SecureStore setiap 5 detik (untuk force-kill recovery)
        heartbeatTickCount.current += 1;
        if (heartbeatTickCount.current >= 5) {
          heartbeatTickCount.current = 0;
          await persistHeartbeat();
        }

        // Flush ke Firestore setiap 30 detik
        if (pendingActiveSeconds.current >= 30) {
          await flushGameplayTime();
        }
      } else {
        lastActiveTimestamp.current = Date.now();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [flushGameplayTime, persistHeartbeat, user?.user_id, user?.uid]);

  // Listener perubahan AppState (Foreground ↔ Background)
  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      async (nextAppState) => {
        if (nextAppState === "active") {
          // App kembali ke foreground → catat waktu mulai sesi baru
          lastActiveTimestamp.current = Date.now();
          const uid =
            user?.user_id ||
            user?.uid ||
            auth().currentUser?.uid ||
            userIdRef.current;
          if (uid) {
            try {
              await SecureStore.setItemAsync(
                SESSION_START_KEY,
                `${uid}|${Date.now()}`,
              );
            } catch (_) {}
          }
        } else if (nextAppState.match(/inactive|background/)) {
          // App masuk background → flush dan hapus heartbeat (sesi berakhir normal)
          await flushGameplayTime();
          await clearHeartbeat();
        }
      },
    );
    return () => subscription.remove();
  }, [flushGameplayTime, clearHeartbeat, user?.user_id, user?.uid]);

  // Reset / kalibrasi waktu belajar
  const resetLearningTime = useCallback(
    async (newTimeInSeconds = 0) => {
      const currentUserId =
        user?.user_id ||
        user?.uid ||
        auth().currentUser?.uid ||
        userIdRef.current;
      console.log(
        "[Timer] Executing resetLearningTime for user:",
        currentUserId,
      );
      if (!currentUserId) {
        console.warn("[Timer] resetLearningTime failed: No user ID found!");
        return false;
      }
      try {
        // 1. Reset pending timer di memory
        pendingActiveSeconds.current = 0;
        lastActiveTimestamp.current = Date.now();

        // 2. Bersihkan heartbeat lama di SecureStore
        await clearHeartbeat();

        // 3. Catat ulang session start ke waktu sekarang
        try {
          await SecureStore.setItemAsync(
            SESSION_START_KEY,
            `${currentUserId}|${Date.now()}`,
          );
        } catch (_) {}

        // 4. Update langsung ke Firestore
        await firestore().collection("user").doc(currentUserId).set(
          {
            total_waktu_bermain: newTimeInSeconds,
          },
          { merge: true },
        );

        // 5. Update state React lokal
        setUser((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            total_waktu_bermain: newTimeInSeconds,
          };
        });

        console.log(
          "[Timer] resetLearningTime successfully updated to:",
          newTimeInSeconds,
        );
        return true;
      } catch (e) {
        console.error("[Timer] Error resetting learning time:", e);
        return false;
      }
    },
    [clearHeartbeat, user?.user_id, user?.uid],
  );

  //SEMENTARA AKTIF UNTUK PENGUJIAN KOLABORATIF
  // const cekLocalStorage = await SecureStore.getItemAsync('user-local');
  // if(cekLocalStorage!==null){
  //   const getProfile = JSON.parse(cekLocalStorage);
  //   setUser(getProfile)
  //   setIsLoggedIn(true)
  //   return;
  // }
  //SEMENTARA AKTIF UNTUK PENGUJIAN KOLABORATIF

  /*    const access_token = await SecureStore.getItemAsync("access_token");
    if (access_token) {
      const getProfile = await api.get("user/me");
      setUser(getProfile.data);

      if (getProfile.data?.username) {
        setUsername(getProfile.data?.username);
      }
      setAccessToken(access_token);
      setIsLoggedIn(true);

      const is_edunex = await SecureStore.getItemAsync("is_edunex");
      if (is_edunex) setIsEdunex(true);
    }
    
  }, []);
*/

  //sementara aktif untuk pengujian DDA
  const init = useCallback(async () => {
    try {
      // 1. Cek status onboarding
      const hasSeen = await SecureStore.getItemAsync("has_seen_onboarding");
      const access_token = await SecureStore.getItemAsync("access_token");

      console.log("DEBUG Onboarding Status:", hasSeen);
      console.log("DEBUG Access token:", access_token);

      if (hasSeen === "true") setIsFirstTime(false);
      // 2. Cek token akses
      if (access_token) {
        const getProfile = await api.get("user/me");
        setUser(getProfile.data);

        if (getProfile.data?.username) {
          setUsername(getProfile.data?.username);
        }
        setAccessToken(access_token);
        setIsLoggedIn(true);

        if (isFirstTime) {
          SecureStore.setItemAsync("has_seen_onboarding", "true");
          setIsFirstTime(false);
        }

        const is_edunex = await SecureStore.getItemAsync("is_edunex");
        if (is_edunex) setIsEdunex(true);
      }
    } catch (error) {
      console.error("Inisialisasi gagal:", error);
    } finally {
      setLoading(false);
    }
  }, []);
  //sementara aktif untuk pengujian DDA

  useEffect(() => {
    setLoading(true);
    console.log("DEBUG Auth: Starting initialization");

    const checkOnboardingStatus = async () => {
      try {
        const hasSeen = await SecureStore.getItemAsync("has_seen_onboarding");
        console.log("DEBUG Onboarding Status (useEffect):", hasSeen);

        if (hasSeen === "true") {
          setIsFirstTime(false);
        }
      } catch (error) {
        console.error("DEBUG Auth: Error checking onboarding status", error);
      }
    };

    const timer = setTimeout(() => {
      console.log("DEBUG Auth: Timeout reached, forcing loading false");
      setLoading(false);
    }, 5000);

    checkOnboardingStatus();

    const subscriber = auth().onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        console.log("Auto-login: User ditemukan", firebaseUser.email);
        try {
          if (isFirstTime) {
            await SecureStore.setItemAsync("has_seen_onboarding", "true");
            setIsFirstTime(false);
          }

          const userDoc = await firestore()
            .collection("user")
            .doc(firebaseUser.uid)
            .get();

          if (userDoc.exists) {
            const data = userDoc.data();
            // Pastikan field user_id selalu ada (bisa saja dokumen lama belum punya)
            if (!data.user_id) {
              await firestore()
                .collection("user")
                .doc(firebaseUser.uid)
                .set({ user_id: firebaseUser.uid }, { merge: true });
            }
            setUser({
              ...data,
              user_id: data.user_id ?? firebaseUser.uid,
            });
          } else {
            // Dokumen belum ada (akun dibuat manual / via Firebase Console)
            // Buat dokumen baru dengan field lengkap agar behavior sama dengan user Edunex
            const now = new Date();
            const date = now.toISOString().split("T")[0];
            const time = now.toTimeString().split(" ")[0];
            const newUserData = {
              user_id: firebaseUser.uid,
              uid: firebaseUser.uid,
              email: firebaseUser.email ?? "",
              name:
                firebaseUser.displayName ??
                firebaseUser.email?.split("@")[0] ??
                "User",
              username: firebaseUser.email?.split("@")[0] ?? firebaseUser.uid,
              level: "GUEST",
              ms_account: "-",
              thumbnail: "-",
              join_jagoeyd: `${date} ${time}`,
              batch: "thesis_tantan_2026",
              role: "student",
              mode: "public",
              pretest: {},
              posttest: {},
            };
            await firestore()
              .collection("user")
              .doc(firebaseUser.uid)
              .set(newUserData);
            console.log("Auto-login: Dokumen user baru dibuat di Firestore");
            setUser(newUserData);
          }

          // Recover waktu dari session yang mungkin di-force kill sebelumnya
          await recoverOrphanedTime(firebaseUser.uid);

          // Catat waktu mulai sesi baru ke SecureStore (untuk force-kill recovery berikutnya)
          try {
            await SecureStore.setItemAsync(
              SESSION_START_KEY,
              `${firebaseUser.uid}|${Date.now()}`,
            );
          } catch (_) {}

          setIsLoggedIn(true);
        } catch (error) {
          console.log("Auto-login Error:", error);
        }
      } else {
        console.log("Auto-login: Tidak ada user yang login");
        setIsLoggedIn(false);
        setUser(null);
      }
      setLoading(false);
      clearTimeout(timer);
    });
    return subscriber;
  }, []);
  //}, [init]);

  // Fungsi login dengan username dan password
  const loginWithFirebase = useCallback(async (email, password) => {
    try {
      setLoading(true);
      console.log("DEBUG Auth: Mencoba login via Firebase...");

      // sign in ke firebase
      const result = await auth().signInWithEmailAndPassword(email, password);

      // simpan tanda login lewat Firebase
      await SecureStore.setItemAsync("auth_type", "firebase");

      // reset status Edunex
      setIsEdunex(false);
      await SecureStore.deleteItemAsync("is_edunex");
      await SecureStore.deleteItemAsync("access_token");

      console.log("✅ Login Firebase Berhasil:", result.user.email);
    } catch (error) {
      console.error("❌ Login Firebase Gagal:", error);
      throw error; // lempar error agar bisa ditangani di UI
    } finally {
    }
  }, []);

  const login = useCallback(
    async (data) => {
      const response = await api.post("user/auth/login", data);

      if (response?.data?.access_token) {
        await SecureStore.setItemAsync(
          "access_token",
          response?.data?.access_token,
        );
        await SecureStore.deleteItemAsync("is_edunex");
        await init();
      }
    },
    [init],
  );

  //SEMENTARA AKTIF UNTUK PENGUJIAN KOLABORATIF
  // const loginWithGuest = useCallback(
  //   async (data) => {
  //     await SecureStore.setItemAsync('user-local', JSON.stringify(data));
  //     await init();
  //   } ,
  //   [init]
  // )
  //SEMENTARA AKTIF UNTUK PENGUJIAN KOLABORATIF

  const loginWithAccessToken = useCallback(
    async (data) => {
      if (data?.access_token) {
        await SecureStore.setItemAsync("access_token", data?.access_token);
        await init();
      }
    },
    [init],
  );

  const logout = useCallback(async () => {
    // Flush any pending gameplay time before logging out (with 1.5s timeout safety)
    try {
      await Promise.race([
        flushGameplayTime(),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    } catch (e) {
      console.warn("Failed to flush time on logout:", e);
    }

    try {
      await clearHeartbeat();
    } catch (_) {}

    try {
      await SecureStore.deleteItemAsync("access_token");
      await SecureStore.deleteItemAsync("is_edunex");
      await SecureStore.deleteItemAsync("auth_type");
      await SecureStore.deleteItemAsync(SESSION_START_KEY);
    } catch (e) {
      console.warn("Error clearing SecureStore on logout:", e);
    }

    // logout dari Firebase Authentication
    try {
      if (auth().currentUser) {
        await auth().signOut();
      }
    } catch (error) {
      console.error("DEBUG Auth: Firebase sign-out error", error);
    }

    setAccessToken(null);
    setUser(null);
    setIsLoggedIn(false);
    setIsEdunex(false);
  }, [flushGameplayTime, clearHeartbeat]);

  useEffect(() => {
    // Fungsi untuk mencegat error 401
    const errorInterceptor = async (error) => {
      if (error?.response?.status === 401) {
        console.log("DEBUG Auth: Intercepted 401 error on Edunex API");
        await SecureStore.deleteItemAsync("access_token");
        await SecureStore.deleteItemAsync("is_edunex");
        setAccessToken(null);
        setIsEdunex(false);
      }
      return Promise.reject(error);
    };

    // Menambahkan interceptor ke instance API
    const apiInterceptor = api.interceptors.response.use(
      (response) => response,
      errorInterceptor,
    );

    // Membersihkan interceptor saat komponen unmount
    return () => {
      api.interceptors.response.eject(apiInterceptor);
    };
  }, []);

  //if (loading || loadingSetting) {
  if (loading) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
        }}
      >
        <Loading />
      </SafeAreaView>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        username,
        user,
        access_token,
        isLoggedIn,
        is_edunex,
        login,
        loginWithFirebase,
        logout,
        loginWithAccessToken,
        setting,
        isFirstTime, //sementara aktif untuk pengujian DDA
        setIsFirstTime, //sementara aktif untuk pengujian DDA
        setUser, //sementara aktif untuk pengujian DDA
        setIsLoggedIn, //sementara aktif untuk pengujian DDA
        loading, //sementara aktif untuk pengujian DDA
        flushGameplayTime,
        resetLearningTime,
        //loginWithGuest, //SEMENTARA UNTUK PENGUJIAN KOLABORATIF
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
