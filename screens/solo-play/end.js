import React, { useEffect, useState, useRef } from "react";
import {
  StyleSheet,
  View,
  Dimensions,
  Platform,
  UIManager,
  LayoutAnimation,
} from "react-native";

import LottieView from "lottie-react-native";
import { Button, Text, TextInput, HelperText } from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import { usePoin } from "../../components/Poin";
import theme from "../../config/theme";
import Edunex from "../../images/edunex";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import api from "../../services/api";
import isEmail from "validator/lib/isEmail";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function EndPublicPlay({}) {
  const navigation = useNavigation();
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

  const { poin } = usePoin();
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
        // console.log(e?.response?.data);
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
            source={require("../../assets/animations/trophy.json")}
            style={{
              width: width * 0.5,
              height: width * 0.5,
              backgroundColor: "transparent",
            }}
          />
          {poin <= 100 && (
            <Text style={styles.selamat}>Anda mendapatkan {poin} bintang!</Text>
          )}
          {poin >= 100 && (
            <Text style={styles.selamat}>
              Selamat! Anda terdeteksi Jago EYD!
            </Text>
          )}
          {/* <Text>Apakah Anda mau menyimpannya?</Text> */}
        </>
      )}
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
    marginHorizontal: 10,
  },
  input: {
    width: width * 0.8,
  },
});
