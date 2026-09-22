import React, { useRef, useState, useEffect } from "react";
import { SafeAreaView, StyleSheet, View, StatusBar } from "react-native";
import { Button, HelperText, Text, TextInput } from "react-native-paper";
import Edunex from "../../images/edunex";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import theme from "../../config/theme";
import api from "../../services/api";
import { useNavigation, useRoute } from "@react-navigation/native";
import manifest from "../../utils/manifest";
import { useAuth } from "../../components/AuthProvider";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import ScreenLoading from "../../components/ScreenLoading";
import { useSnackbar } from "../../components/SnackbarProvider";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import Frisbee from "frisbee";
import EdunexReal from "../../images/edunex-real";
import { TouchableOpacity } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";


export default function LoginScreen() {
  const navigation = useNavigation();
  const scroll = useRef();
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [pass, setPass] = useState(true);
  const [passIcon, setPassIcon] = useState("eye");
  const { login,
    loginWithAccessToken,
    loginWithFirebase,
    //loginWithGuest
  } = useAuth(); //SEMENTARA loginWithGuest AKTIF UNTUK PENGUJIAN KOLABORATIF
  const { showSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);
  const route = useRoute();

  // useEffect(() => {
  //   const data_user = route.params?.data_user;
  //   // console.log(route.params?.data_user)
  //   if (data_user) {
  //     async function loginWitGuest() {
  //       setLoading(true);
  //       try {
  //         await loginWithGuest(data_user);
  //       } catch (e) {
  //         console.log('Error Login Guest', e)
  //       }
  //       setLoading(false);
  //     } 
  //     loginWitGuest();
  //   }
  // }, [route.params?.data_user, showSnackbar]);
  
  useEffect(() => {
    const sso_data = route.params?.sso_data;
    if (sso_data && sso_data?.access_token) {
      async function loginWitToken() {
        setLoading(true);
        try {
          await SecureStore.setItemAsync("is_edunex", "1");
          await loginWithAccessToken(sso_data);
        } catch (e) {
          await SecureStore.deleteItemAsync("is_edunex");
          // console.log("here i am", e.request);
          showSnackbar({
            message: "SSO/INA hanya untuk integarasi dengan Edunex!", //"Gagal Login dengan SSO/INA"
          });
        }

        setLoading(false);
      }

      loginWitToken();
    }
  }, [route.params?.sso_data, showSnackbar]);


  const handleChange = (name) => (text) => {
    setForm((form) => ({ ...form, [name]: text }));
    setErrors((errors) => ({ ...errors, [name]: "" }));
  };

  const validate = () => {
    let newErrors = {};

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
      // navigation.navigate("Tab");
      try {
        // const response = await api.post("user/auth/login", form);
        // console.log(response);
        // navigation.navigate("Tab");
        await login(form);
      } catch (err) {
        // console.log("error", e.response?.data ?? "");
        // console.log("error", e ?? "");

        setSubmitting(false);
        setErrors((errors) => ({
          ...errors,
          username: err?.response?.data?.error ?? err?.message,
        }));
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

  const onFirebaseLoginPress = async () => {
    if (!email || !password) return alert("Isi email dan password");

    try {
      await loginWithAccessToken(email, password);

      console.log("Login dengan Firebase berhasil");
    } catch (error) {
      alert("Login dengan Firebase gagal: " + error.message);
    }
  };

  if (loading) {
    return <ScreenLoading />;
  }
  console.log(Constants.expoConfig.extra);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        innerRef={(value) => {
          scroll.current = value;
        }}
        showsVerticalScrollIndicator={false}
      >

        <View style={{ width: 100, height: 100, alignSelf: "center" }}>
          <EdunexReal />
        </View>
        <Text style={styles.title}>
          Masuk ke aplikasi JagoEYD menggunakan akun Edunex
        </Text>

        <TextInput
          left={
            <TextInput.Icon
              style={{ marginRight: 10 }}
              size={20}
              name="key"
              color="#00003050"
            />
          }
          autoCapitalize="none"
          mode="outlined"
          label="Username / Email"
          disabled={submitting}
          error={errors.username ? true : false}
          onChangeText={handleChange("username")}
        />
        <HelperText type={"error"} visible={errors.username ? true : false}>
          {errors.username}
        </HelperText>
        <TextInput
          left={
            <TextInput.Icon
              style={{ marginRight: 10 }}
              size={20}
              name="lock"
              color="#00003050"
            />
          }
          right={
            <TextInput.Icon
              style={{ marginRight: 10 }}
              size={20}
              name={passIcon}
              onPress={showHidePassword}
              color="#00003050"
            />
          }
          autoCapitalize="none"
          error={errors.password ? true : false}
          style={styles.input}
          value={form.password}
          label="Password"
          mode="outlined"
          disabled={submitting}
          onChangeText={handleChange("password")}
          secureTextEntry={pass}
        />
        <HelperText type={"error"} visible={errors.password ? true : false}>
          {errors.password}
        </HelperText>
        {/* <Button
          loading={submitting}
          disabled={submitting}
          onPress={handleSubmit}
          uppercase={false}
          icon="login"
          mode="contained"
          color={theme.colors.green}
          style={{ marginTop: 20 }}
          contentStyle={styles.btn}
        >
          Masuk dengan akun Edunex
        </Button>
        <Button
          icon="arrow-right"
          contentStyle={[{ flexDirection: "row-reverse" }, styles.btn]}
          color={theme.colors.grey}
          mode="contained"
          style={{ marginTop: 10 }}
          onPress={() => {
            navigation.navigate("WebView", {
              uri: Constants.expoConfig.extra.ssoEdunexURL, //"https://sso-dev-edunex.itb.ac.id/?redirect=false"
            });
          }}
        >
          Masuk dengan Akun SSO ITB 
        </Button> */}

        {/* <Button onPress={async () => {
                const auth = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiIyIiwianRpIjoiOWY1ZDAzOTZkMWQ3ZjRkMGVhMDA3ODMxYjIxZDJmZDQ1NWI3MGE2NzVkMjFmYTQ3NzYzZjdlMTRiMzA1NzJhNDJiOTBlOGJhODVjYTEwOWEiLCJpYXQiOjE2MzUyMTE0MzksIm5iZiI6MTYzNTIxMTQzOSwiZXhwIjoxNjY2NzQ3NDM5LCJzdWIiOiI4NzcwOCIsInNjb3BlcyI6WyIqIl19.ghNae9aoIcDhGWoFrAugEuzhKaOkJiEQfpczFbZdd763uXFFloMCB9zzOeUqIG6byxyXkuJAsDieur92ax29EvSgfFYziMJC2WDo-RozfeUcXJGr2wlNIhWulw7l8wpTWs_vyySVR8cUVpDNUEOO8JVro3EAMWMQayC_wn_AFrxeB6PIxYl0WYgOipp3jWmXVq5zlBTLh_dnTjyOtftfzai2xSaaRwJP0xswJEaTFOS6tCI4UBnvGoyXMLDsQUoIoAiepCK0s1ZDf0_mr_FihXS_6H5ohhi-Y9VL3OQ7OA8HoLo_Q7x0AHeHTkpsuYZwFW5r1YHOCZrbX7b7HG7SYs-rrPbUMVN4YvzPrKz7Ow7o9JYQCOiJzUbJfRPWhgyj_A3z4vZByxXHVNGVsdW5Cr1W8fGcEQh4fVaeeZ9HldKLt7eYPljWv0FwAlQWKOxKii-If7QUG4jJCQQfjmXMYcegYNLwY4cUyOMCyP3VsHf_lbj4FeA5UgUw9V4PL0m31M-t8CLiv0WCXs3Iwp4T-W5ESJLEqvcHRB-M9PIrQGE3U3NlUHSbKjT5b6jNgWR_rZL_98zAlkFHU5Zir1ydrEZdiGo5P1TrR87udCHCS1V_fwblQX8j5XbpzEz81Xghk7oRe_32vPjqRKuhEwwfZKgyDlIERAcMAi1HDjrTzD0"
                const api = new Frisbee({
                    baseURI: 'https://api-edunex.itb.ac.id',
                    headers: {
                        // 'Accept': 'application/json',
                        // 'Content-Type': 'application/json',
                        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 11_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/95.0.4638.54 Safari/537.36'
                    }
                })
                api.jwt(auth);
                const resp = await api.get("/user/me")
                // const resp = await fetch("https://api-edunex.itb.ac.id/user/me", {
                //     method: 'GET',
                //     headers: {
                //         Authorization: auth
                //     }
                // })

                // console.log(resp.body)
            }}>Test</Button> */}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  appName: {
    fontSize: 24,
    marginBottom: 20,
    color: theme.colors.primary,
    fontWeight: "bold",
    alignSelf: "center",
  },
  header: {
    flexDirection: "row",
  },
  title: {
    alignSelf: "center",
    fontSize: 20,
    textAlign: "center",
    marginBottom: 20,
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  btn: {
    height: 46,
  },
});
