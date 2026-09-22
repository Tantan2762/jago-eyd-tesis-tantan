import React, { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
  Image,
  Modal
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import theme from "../../config/theme";
import { Button, Title } from "react-native-paper";
import MaskotWB from "../../images/maskot-wb";
import Edunex from "../../images/edunex";
import { useNavigation } from "@react-navigation/native";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import { SafeAreaView } from "react-native-safe-area-context";
import manifest from "../../utils/manifest";
import IconEja from "../../assets/icons/IconEjaan.png";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import EdunexReal from "../../images/edunex-real";


// GoogleSignin.configure({
//   webClientId:'1043289716670-vidk96rtbaiimtmekcoeqpbh9hoaitc9.apps.googleusercontent.com',
// });

export default function LandingScreen() {
  const navigation = useNavigation();

  // //console.log(dimensions)
  return (
    <View style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="light"
      />
      <LinearGradient
        colors={[theme.colors.primary, theme.colors.white]}
        locations={[0, 1]}
        style={{
          width: "100%",
          height: "100%",
          position: "absolute",
        }}
      />
      <SafeAreaView style={styles.content}>
        {/* <Text style={styles.title}>{manifest?.name}</Text> */}

        <Text style={styles.description}>
          Belajar Ejaan Bahasa Indonesia Lebih Menyenangkan
        </Text>
        <View style={styles.maskot}>
          {/* <MaskotWB /> */}
          <Image
            source={require("../../assets/icons/IconEjaan.png")}
            style={{ width: "100%", height: "75%" }}
          />
        </View>

        <Button
          onPress={() => {
            navigation.navigate("PlayMode");
          }}
          uppercase={false}
          contentStyle={{
            height: RFValue(50, standardScreenHeigh),
            width: "95%",
          }}
          labelStyle={{ fontSize: RFValue(18, standardScreenHeigh) }}
          style={styles.btn}
          icon={() => <Icon size={25} name="play-circle-outline" />}
          mode="contained"
          color={theme.colors.white}
        >
          {" "}
          Mulai Permainan
        </Button>

        {<Button
          onPress={() =>{
            navigation.navigate("LoginLanding")
          }}

          uppercase={false}
          contentStyle={{
            height: RFValue(50, standardScreenHeigh),
            width: "95%",
          }}
          labelStyle={{ fontSize: RFValue(18, standardScreenHeigh) }}
          style={styles.btn}
          //icon={() => <Icon size={25} name="account-circle-outline" />}
          mode="contained"
          color={theme.colors.greyLight}
        >
          {" "}
          Masuk dengan Akun
        </Button> }

        

        {/*<TouchableOpacity
          style={[styles.btn, { alignSelf: "center", padding: 10 }]}
          onPress={() => {
            navigation.navigate("Login");
          }}
        >
          
          <View style={{ width: 34, height: 34 }}>	
            <EdunexReal />
          </View>	
          <Text style={styles.guest}>Masuk dengan Edunex</Text>
        </TouchableOpacity> */}

      </SafeAreaView>
    </View>
  );
}

const { width, height } = Dimensions.get("window");
const multiplyFactor = height < 600 ? 0.5 : 0.65;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    // paddingVertical: 20,
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: RFValue(48, standardScreenHeigh),
    fontWeight: "bold",
    color: theme.colors.white,
    marginVertical: 10,
    //alignSelf: "flex-start"
  },
  description: {
    fontSize: RFValue(24, standardScreenHeigh),
    color: theme.colors.white,
    marginVertical: 10,
    //alignSelf: "flex-start"
    textAlign: "center",
  },
  maskot: {
    width: RFValue(255, standardScreenHeigh),
    height: 1.2 * RFValue(255, standardScreenHeigh),
    marginTop: 20,
    // alignSelf: "center"
  },
  btn: {
    //width: "90%",
    marginVertical: 10,
    // alignSelf: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  guest: {
    // alignSelf: "center",
    color: theme.colors.primary,
    fontSize: RFValue(16, standardScreenHeigh),
    textDecorationLine: "underline",
    textDecorationStyle: "solid",
    marginLeft: 8,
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
    color:theme.colors.accent,
    fontSize: 18,
    marginBottom: 20,
    textAlign: "center",
    fontWeight:'bold'
  },
  button: {
    backgroundColor:theme.colors.green,
    paddingHorizontal: 3,
    marginTop: 20,
    borderRadius: 6,
  },
});
