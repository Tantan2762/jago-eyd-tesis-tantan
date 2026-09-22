import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useCallback, useState } from "react";
import LottieView from "lottie-react-native";
import {
  SafeAreaView,
  FlatList,
  View,
  StyleSheet,
  Dimensions,
  Platform,
  UIManager,
  LayoutAnimation,
} from "react-native";
import { List, Avatar, Text, Divider } from "react-native-paper";
import theme from "../../config/theme";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";

import { Audio } from "expo-av";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function WaitingRoom({ participants, event, device_uuid }) {
  const navigation = useNavigation();
  useEffect(() => {
    //navigation.setOptions({ headerTitle: "Ruang Tunggu" });
  }, [navigation]);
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
    if (participants.length > 0) playsIncomingSound();
  }, [participants.length, playsIncomingSound]);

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
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={{ width: width * 0.6 }}>
              <Text style={styles.title}>{event.name}</Text>
              <Text style={styles.text}>
                Permainan belum dimulai, mohon tunggu!
              </Text>
              
              <Text style={[styles.text, { marginTop: 10 }]}>
                {participants.length} peserta tergabung di sini
              </Text>
            </View>
            <View>
              <LottieView
                loop={true}
                autoPlay
                // ref={animation => {
                //     correctAnimation.current = animation
                // }}
                source={require("../../assets/animations/waiting.json")}
                style={{
                  width: width * 0.3,
                  height: width * 0.3,
                  backgroundColor: "transparent",
                }}
              />
            </View>
          </View>
        }
        data={participants}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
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
  header: {
    backgroundColor: theme.colors.primary,
    padding: 10,
    paddingBottom: 0,
    flexDirection: "row",
  },
  title: {
    fontSize: RFValue(20, standardScreenHeigh),
    color: theme.colors.white,
  },
  text: {
    color: theme.colors.white,
  },
});
