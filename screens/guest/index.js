import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  Alert,
  Dimensions,
  SafeAreaView,
  StyleSheet,
  View,
} from "react-native";

import { Appbar, ProgressBar, Text, Button, HelperText, TextInput } from "react-native-paper";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import theme from "../../config/theme";
// import data from './data';

import { useDimensions } from "@react-native-community/hooks";
import Loading from "../../components/Loading";
import manifest from "../../utils/manifest";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import EdunexReal from "../../images/edunex-real";
import { userCollection,collaborative_users_Collection } from "../../services/firebase";
import { AsyncStorage } from 'react-native';

function formatedTimestamp(){
  const d = new Date()
  const date = d.toISOString().split('T')[0];
  const time = d.toTimeString().split(' ')[0];
  return `${date} ${time}`
}

export default function GuestScreen() {
  const {
    window: { width, height },
  } = useDimensions();
  const navigation = useNavigation();
  const route = useRoute();
  const scroll = useRef();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (route.params?.item?.subtitle) {
      navigation.setOptions({ headerTitle: route.params?.item?.subtitle });
      //setProgress(route.params?.item?.progress ?? 0)
      
    }
  }, [route, navigation]);

  const handleChange = (name) => (text) => {
    setForm((form) => ({ ...form, [name]: text }));
    setErrors((errors) => ({ ...errors, [name]: "" }));
  };

  const validate = () => {
    let newErrors = {};

    if (!form.nama) {
      newErrors.nama = "Nama lengkap wajib diisi";
    }

    if (!form.email) {
      newErrors.email = "email wajib diisi";
    }

    return newErrors;
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const findErrors = validate();

    if (Object.values(findErrors).some((message) => message !== "")) {
      setErrors(findErrors);
      setSubmitting(false);
    } else {
      
      try {

        // let tes = await AsyncStorage.getItem('user-local')
        // console.log('xxx', tes)
        // setSubmitting(false)
        // return;
        // await login(form);
        const data_user = {
          email: form.email,
          name: form.nama,
          level: 'GUEST',
          ms_account: '-',
          join_jagoeyd: formatedTimestamp(),
          thumbnail: '-',
          username: form.email
        }

        const getIDUser = await collaborative_users_Collection.get({source: 'server'});//SEMENTARA AKTIF UNTUK PENGUJIAN KOLABORATIF
        //const getIDUser = await userCollection.get({source: 'server'});//SEMENTARA NONAKTIF UNTUK PENGUJIAN KOLABORATIF
        let randId = Math.floor(100000 + Math.random() * 900000).toString();
        let isIdUnique = false;
        if(getIDUser.size > 0){
          const IDUserDocs = getIDUser.docs
          while(!isIdUnique){
            randId = Math.floor(100000 + Math.random() * 900000).toString();
            for(let i=0; i<getIDUser.size; i++){
              if(IDUserDocs[i].id === randId){
                isIdUnique = false;
                break;
              }
              if(i === getIDUser.size - 1){
                if(!isIdUnique) isIdUnique = true;
              }
            }
          }   
        }
        data_user.user_id = randId
        navigation.navigate({
          name: "Login",
          params: {data_user},
          merge: true,
        });

        
        setSubmitting(false);

      } catch (err) {
        console.log('ERRRRRROR', err)
        setSubmitting(false);
        setErrors((errors) => ({
          ...errors,
          nama: err?.response?.data?.error ?? err?.message,
        }));
      }
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <FocusAwareStatusBar
          animated
          translucent
          backgroundColor="transparent"
          style="dark"
        />
        <Loading />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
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
          Isikan informasi tentang Anda sebelum masuk ke JagoEYD
        </Text>

        <TextInput
          autoCapitalize="none"
          mode="outlined"
          label="Nama Lengkap"
          disabled={submitting}
          error={errors.nama ? true : false}
          onChangeText={handleChange("nama")}
        />
        <HelperText type={"error"} visible={errors.nama ? true : false}>
          {errors.nama}
        </HelperText>
        
        <TextInput
          autoCapitalize="none"
          mode="outlined"
          label="Email"
          disabled={submitting}
          error={errors.email ? true : false}
          onChangeText={handleChange("email")}
        />
        <HelperText type={"error"} visible={errors.email ? true : false}>
          {errors.email}
        </HelperText>

        <Button
          loading={submitting}
          disabled={submitting}
          onPress={handleSubmit}
          uppercase={false}
          icon="login"
          mode="contained"
          color={theme.colors.white}
          style={{ marginTop: 20 }}
          contentStyle={styles.btn}
        >
          Simpan Informasi Tamu
        </Button>

      </KeyboardAwareScrollView>
    </SafeAreaView>
  );

}

const { width } = Dimensions.get("window");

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
