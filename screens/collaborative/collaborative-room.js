// Waiting room awal ketika hendak memulai permainan oleh Owner 
//Bagian ini merupakan blok fungsi yang dijalankan ketika waiting-Screen dijalankan
//intinya untuk membuat membaca data Room di fs berdasarkan yang dipilih 

import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useCallback, useState } from "react";
import LottieView from "lottie-react-native";
import {Alert, SafeAreaView, FlatList, View, StyleSheet, Dimensions, Platform, UIManager, LayoutAnimation, Share,} from "react-native";
import {List, Avatar, Text, Button, IconButton, Divider,} from "react-native-paper";
import * as Clipboard from "expo-clipboard";
import { Audio } from "expo-av";

import theme from "../../config/theme";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import { useSnackbar } from "../../components/SnackbarProvider";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import { useAuth } from "../../components/AuthProvider";
import useDeviceUUID from "../../components/useDeviceUUID";
import PeerFeedback from "./peer";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function CollabRoom({
  participants,
  event,
  eventDocRef,
  device_uuid,
  quizDB,
  info,
}) {
  const navigation = useNavigation();
  const { is_edunex } = useAuth();
    device_uuid = useDeviceUUID();
  const { showSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);

  const playsIncomingSound = useCallback(async () => {
    const { sound } = await Audio.Sound.createAsync(
      require("../../assets/audio/incoming.mp3")
    );

    await sound.playAsync();
  }, []);

  useEffect(() => {
    LayoutAnimation.configureNext({
      duration: 250,
      update: {
        type: LayoutAnimation.Types.easeIn,
        springDamping: 0.7,
      },
    });
    LayoutAnimation.configureNext({
      duration: 500,
      create: {
        type: LayoutAnimation.Types.easeIn,
        property: LayoutAnimation.Properties.scaleXY,
        springDamping: 0.7,
      },
    });

    if (participants?.length > 0) playsIncomingSound();
  }, [participants?.length, playsIncomingSound]);

  const mulaiPermainan = async () => {
    if(participants?.length<=1){
      Alert.alert("Peringatan","Tim anda belum memiliki peserta yang cukup untuk memulai permainan")
      return;
    }
    setLoading(true); 
    await eventDocRef.set(
      {
        // status: "discussion",
        status: "discuss",
        activeQuestionIndex: 0,
      },
      { merge: true }
    );
    setLoading(false);
  };

  // const peerScreen = async () => {
  //   setLoading(true);
  //   await eventDocRef.set(
  //     {
  //       // status: "discussion",
  //       status: "peer",
  //       activeQuestionIndex: 0,
  //     },
  //     { merge: true }
  //   );
  //   setLoading(false);
  // };

  // const diskusiMulai = async () => {
  //   setLoading(true);
  //   await eventDocRef.set(
  //     {
  //       // status: "discussion",
  //       status: "discuss",
  //       activeQuestionIndex: 0,
  //     },
  //     { merge: true }
  //   );
  //   setLoading(false);
  // };

  return (
    <SafeAreaView>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      <FlatList
        ItemSeparatorComponent={Divider}
        ListHeaderComponentStyle={{ paddingBottom: 10 }}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <View style={styles.header}>
              <View style={{ width: width * 0.6 }}>
                <Text style={styles.title}>{event.name}</Text>
                <Text style={styles.text}>Undang teman anda untuk bergabung!</Text>
                <Text style={styles.text}>1. Ajak menggunakan JagoEYD.</Text>
                <Text style={styles.text}>2. Login dalam permainan.</Text>
                <Text style={styles.text}>3. Melakukan Pre-test.</Text>
                <Text style={styles.text}>4. Bergabung dengan kode berikut:</Text>
    
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Text style={styles.passcode}>{event.id}</Text>
                  <IconButton
                    onPress={() => {
                      Clipboard.setStringAsync(event.id);
                      showSnackbar({ message: "Kode akses berhasil disalin!" });
                    }}
                    color={theme.colors.white}
                    mode="outlined"
                    icon="content-copy"
                  />
                  {/* <IconButton
                    onPress={() => {
                      Share.share({
                        message: `Ayo bergabung sekarang!\n1. Buka aplikasi Jago EYD\n2. Mulai Permainan\n3. Masukkan kode akses berikut:\n\n${
                          event.id
                        }\n\natau klik tautan berikut:\nhttps://kuis.us/play/${
                          event.id
                        }-${
                          is_edunex ? "edunex" : "spadi"
                        }\n\nBelajar ejaan bahasa Indonesia lebih menyenangkan!`,
                      });
                    }}
                    color={theme.colors.white}
                    mode="outlined"
                    icon="share-variant"
                  /> */}
                </View>
                <Text style={[styles.text, { marginTop: 10 }]}>
                  {participants?.length > 0
                    ? `${participants?.length} peserta telah bergabung!`
                    : "Belum ada peserta!"}
                </Text>
              </View>
              <View>
                <LottieView
                  loop={true}
                  autoPlay
                  source={require("../../assets/animations/waiting.json")}
                  style={{
                    width: width * 0.3,
                    height: width * 0.3,
                    backgroundColor: "transparent",
                  }}
                />
              </View>
            </View>
            <Button
              loading={loading}
            //   onPress={() =>
            //     Alert.alert("Info","Masih dalam pengembangan",
            //     [{ text: "OK" }]
            //     )}
              onPress={mulaiPermainan}
              icon={() => <Icon name="play" size={24} />}
              mode="contained"
              color={theme.colors.accent}
              style={{ borderRadius: 0 }}
              labelStyle={{ fontSize: 18 }}
            >
              Mulai{" "}
            </Button>

            {/* <Button
              loading={loading}
            //   onPress={() =>
            //     Alert.alert("Info","Masih dalam pengembangan",
            //     [{ text: "OK" }]
            //     )}
              onPress={peerScreen}
              icon={() => <Icon name="play" size={24} />}
              mode="contained"
              color={theme.colors.accent}
              style={{ borderRadius: 0 }}
              labelStyle={{ fontSize: 18 }}
            >
              Peer{" "}
            </Button> */}

          </View>
        }
        data={participants}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          //console.log(item.name)
          return (
            <List.Item
              left={(props) => (
                <Avatar.Text
                  size={50}
                  label={item.name[0]}
                  style={{ backgroundColor: item.color }}
                />
              )}
              title={item.name}
              description={item.id === device_uuid ? "Ini Anda!" : ""}
            />
          );
        }}
        
      />
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: theme.colors.primary,
  },
  header: {
    padding: 10,
    alignItems: "center",
    flexDirection: "row",
  },
  title: {
    fontSize: RFValue(20, standardScreenHeigh),
    color: theme.colors.white,
  },
  text: {
    fontSize: RFValue(14, standardScreenHeigh),
    color: theme.colors.white,
  },

  passcode: {
    color: theme.colors.accent,
    letterSpacing: 5,
    fontSize: RFValue(24, standardScreenHeigh),
    textAlign: "center",

    fontWeight: "bold",
  },
});
