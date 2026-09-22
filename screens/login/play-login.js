import { useRoute, useNavigation } from "@react-navigation/native";
import React, { useState } from "react";

import { decode } from "base-64";
import ScreenLoading from "../../components/ScreenLoading";
import { useAuth } from "../../components/AuthProvider";
import { useEffect } from "react/cjs/react.development";
import * as SecureStore from "expo-secure-store";

export default function PlayLoginScreen() {
  const [loading, setLoading] = useState(true);
  const { loginWithAccessToken, isLoggedIn } = useAuth();
  const navigation = useNavigation();

  const route = useRoute();
  const [passcode] = useState(route?.params?.passcode?.split?.("-")?.[0]);
  const [lms] = useState(route?.params?.passcode?.split?.("-")?.[1]);
  const [decodedParams] = useState(decode(route?.params?.params));
  const [parsedParams] = useState(JSON.parse(decodedParams));

  useEffect(() => {
    if (!loading && isLoggedIn) {
      if (
        parsedParams.status === "LECTURER" ||
        parsedParams.status === "ASSISTANT"
      ) {
        navigation.navigate?.("EventPresent", {
          passcode: passcode,
          info: {},
        });
      } else {
        navigation.navigate?.("MultiPlay", { passcode: passcode });
      }
    }
  }, [isLoggedIn, navigation, loading, parsedParams, passcode]);
  useEffect(() => {
    if (parsedParams?.token) {
      async function login() {
        try {
          if (lms === "edunex") {
            await SecureStore.setItemAsync("is_edunex", "1");
          }

          await loginWithAccessToken({
            access_token: parsedParams?.token?.replace?.("Bearer ", ""),
          });
        } catch (e) {
          if (lms === "edunex") {
            await SecureStore.deleteItemAsync("is_edunex");
          }
          // console.log(e.message)
        }
        setLoading(false);
      }
      login();
    }
  }, []);

  if (loading) {
    return <ScreenLoading />;
  }

  return null;
}
