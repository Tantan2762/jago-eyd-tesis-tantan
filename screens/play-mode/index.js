import { useNavigation } from "@react-navigation/native";
import React, { useState, useRef, useEffect } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Platform,
  UIManager,
  View,
  LayoutAnimation,
  Dimensions,
} from "react-native";
import { Text, Button, TextInput, HelperText } from "react-native-paper";
import { RFValue } from "react-native-responsive-fontsize";
import { useAuth } from "../../components/AuthProvider";
import { standardScreenHeigh } from "../../config/constants";
import theme from "../../config/theme";
import { eventsCollection,collabCollection } from "../../services/firebase";
import getQuizDB from "../../services/getQuizDB";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function PlayModeScreen() {
  const [havePasscode, setHavePasscode] = useState(null);
  const [passcode, setPasscode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigation = useNavigation();
  const { is_edunex } = useAuth();
  const quizDB = useRef(getQuizDB(is_edunex ? "quizzes_edunex" : "quizzes"));
  useEffect(() => {
    quizDB.current = getQuizDB(is_edunex ? "quizzes_edunex" : "quizzes");
  }, [is_edunex]);

  const handleSubmit = async () => {
    if (!passcode) {
      setError("Kode akses wajib diisi!");
      return;
    } else {
      //console.log(passcode)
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
      } else if (isValidPasscode==6){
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
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {havePasscode === null && (
        <>
          <Text style={styles.text}>
            Apakah Anda punya kode akses permainan?
          </Text>
          <View
            style={{
              marginTop: 10,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Button
              onPress={() => {
                LayoutAnimation.configureNext(
                  LayoutAnimation.Presets.easeInEaseOut
                );
                setHavePasscode(true);
              }}
              style={styles.btn}
              mode="contained"
              color={theme.colors.white}
            >
              Ya
            </Button>
            <Button
              onPress={() => {
                LayoutAnimation.configureNext(
                  LayoutAnimation.Presets.easeInEaseOut
                );

                navigation.navigate("SoloPlay");
              }}
              style={styles.btn}
              mode="contained"
              color={theme.colors.white}
            >
              Tidak
            </Button>
          </View>
        </>
      )}

      {havePasscode === true && (
        <View style={{ width: width * 0.8, marginTop: 10 }}>
          <Text style={styles.text}>Masukkan kode akses permainan!</Text>
          <TextInput
            left={
              <TextInput.Icon
                style={{ marginRight: 10 }}
                size={20}
                name="key"
                color="#00003050"
              />
            }
            mode="outlined"
            // label="Kode Akses"
            autoFocus
            placeholder="Contoh: MXW78B"
            disabled={submitting}
            error={error ? true : false}
            textContentType="name"
            value={passcode}
            onChangeText={(text) => {
              setPasscode(text.toUpperCase());
              setError("");
            }}
            autoCapitalize="characters"
          />
          <HelperText type={"error"} visible={error ? true : false}>
            {error}
          </HelperText>
          <Button
            loading={submitting}
            disabled={submitting}
            onPress={handleSubmit}
            icon={"lock"}
            mode="contained"
            color={theme.colors.white}
            style={{ marginTop: 20 }}
            contentStyle={[{ height: 50 }]}
          >
            Masuk Permainan
          </Button>
        </View>
      )}
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  btn: {
    marginHorizontal: 10,
  },
  input: {
    width: width * 0.8,
  },
  text: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 10,
  },
});
