import React, { useState, useRef, useEffect } from "react";
import { 
  StyleSheet, 
  View, 
  Text, 
  Dimensions, 
  TextInput, 
  Alert, 
  Linking, 
  TouchableOpacity,
  Modal,
  Image,
  FlatList 
} from "react-native";
// import { SwiperFlatList } from 'react-native-swiper-flatlist';
import theme from "../../config/theme";
import Constants from "expo-constants";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import { Button } from "react-native-paper";
import getQuizDB from "../../services/getQuizDB";
import { useAuth } from "../../components/AuthProvider";
import { useNavigation } from "@react-navigation/native";
import { 
  eventsCollection,
  collabCollection,
  collaborative_userProgress,
  collaborative_users_Collection, 
} from "../../services/firebase";
import {
  useDocumentData,
  useCollectionData,
} from "react-firebase-hooks/firestore";

import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { colors } from "react-native-swiper-flatlist/src/themes";
import { Size } from "react-native-popover-view";

export default function MainSwiper() {
  const [active, setActive] = useState(0);
  const [error, setError] = useState("");
  const [passcode, setPasscode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { is_edunex, user } = useAuth();
  const navigation = useNavigation();

  //SEMENTARA AKTIF UNTUK PENGUJIAN KOLABORATIF
  const progressDocRef = collaborative_userProgress.doc(`${user?.user_id}`);
  const [progress, loadingProgress] = useDocumentData(progressDocRef, {
    idField: "id",
  });

  // const quizDB = useRef(getQuizDB(is_edunex ? "quizzes_edunex" : "quizzes"));
  // useEffect(() => {
  //   quizDB.current = getQuizDB(is_edunex ? "quizzes_edunex" : "quizzes");
  // }, [is_edunex]);
  const handleSubmit = async () => {
    if (!passcode) {
      setError("Kode akses wajib diisi!");
      return;
    } else {
      //TAMBAHAN CEK JUMLAH PASSCODE UNTUK JOIN
      const isValidPasscode = passcode.length;

      if (isValidPasscode==5){
        try {
          const eventDocRef = collabCollection.doc(passcode);
          const findPasscode = await eventDocRef.get();

          if (!findPasscode.exists) {
            setError("Kode akses tidak valid!");
            return;
          }

          navigation.navigate("CollaborativeJoin", { passcode });
        } catch (e) {
           console.log(e?.message);
          setError("Kode akses tidak valid!");
        }
      } else if(isValidPasscode==6){
        try {
          const eventDocRef = eventsCollection.doc(passcode);
          const findPasscode = await eventDocRef.get();
  
          if (!findPasscode.exists) {
            setError("Kode akses tidak valid!");
            return;
          }
          navigation.navigate("MultiPlay", { passcode });
        } catch (e) {
           console.log(e?.message);
          setError("Kode akses tidak valid!");
        }
      } else {
        setError("Kode akses tidak valid");
      }
      //TAMBAHAN SAMPAI SINI

      //console.log(passcode)
      
      //BAGIAN LAMA DI SINI
      // try {
      //   const eventDocRef = eventsCollection.doc(passcode);
      //   const findPasscode = await eventDocRef.get();

      //   if (!findPasscode.exists) {
      //     setError("Kode akses tidak valid!");
      //     return;
      //   }

      //   navigation.navigate("MultiPlay", { passcode });
      // } catch (e) {
      //   // console.log(e?.message);
      //   setError("Kode akses tidak valid!");
      // }
      //SAMPAI SINI YANG LAMA
    } 
    //
  };
  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.text}>Punya kode akses permainan?</Text>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <TextInput
            style={[
              {
                flex: 1,
                backgroundColor: theme.colors.white,
                borderWidth: 2,
                borderRadius: 8,
                borderTopRightRadius: 0,
                borderBottomRightRadius: 0,
                borderColor: theme.colors.primary,
                padding: 10,
                height: 50,
                fontSize: RFValue(20, standardScreenHeigh),
              },
              error && { borderColor: theme.colors.error },
            ]}
            // label="Kode Akses"
            // autoFocus
            placeholder="Contoh: MXW78B"
            disabled={submitting}
            // error={error ? true : false}
            textContentType="name"
            value={passcode}
            onChangeText={(text) => {
              setPasscode(text.toUpperCase());
              setError("");
            }}
            autoCapitalize="characters"
            maxLength={8}
          />

          <Button
            loading={submitting}
            disabled={submitting}
            onPress={handleSubmit}
            icon={"lock"}
            mode="contained"
            color={theme.colors.white}
            style={{
              borderRadius: 0,
              borderTopRightRadius: 8,
              borderBottomRightRadius: 8,
            }}
            contentStyle={[{ height: 46 }]}
          >
            Bergabung
          </Button>
        </View>
        <Text style={styles.text}>{error}</Text>
            
      </View>
    </View>
  );
}
const { width, height } = Dimensions.get("screen");
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    // height: hp("28%"),
    paddingTop: 20,
    paddingHorizontal: 10,
  },
  child: { width: width * 0.7 },
  text: { color: theme.colors.white },
  title: {
    fontSize: RFValue(14, standardScreenHeigh),
    color: theme.colors.white,
    paddingTop: 10,
    paddingBottom: 0
  },
  buttonContent: {
    flexDirection: 'column', // Menyusun ikon di atas teks
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "80%",
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  modalText: {
    fontSize: 18,
    marginBottom: 20,
    textAlign: "center",
    color:'white',
    fontWeight:'bold',
    textDecorationLine:'underline'
  },
  slideTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "white", // Tambahkan warna teks putih
  },
  slide: {
    width: width * 0.8,
    backgroundColor: "#333", // Beri warna latar yang gelap agar teks terlihat
    padding: 20,
    borderRadius: 10,
    alignItems: "center",
    elevation: 10,
  },
  image: {
    width: width * 0.6,
    height: height * 0.2,
    resizeMode: "contain",
    marginVertical:15
  },
});
