import { useNavigation } from "@react-navigation/native";
import React, { useEffect } from "react";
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
import { List, Avatar, Text, Button } from "react-native-paper";
import theme from "../../config/theme";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";

import Icon from "react-native-vector-icons/MaterialCommunityIcons";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function Leaderboard({ participants, event, device_uuid }) {
  const navigation = useNavigation();
  useEffect(() => {
    navigation.setOptions({ headerTitle: "Leaderboard" });
  }, [navigation]);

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
  }, [participants?.length]);

  const sortedParticipants = participants?.sort((a, b) => {
    return b.poin - a.poin;
  });

  return (
    <SafeAreaView>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      <FlatList
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={{ width: width * 0.6 }}>
              <Text style={styles.title}>{event.name}</Text>
              <Text style={styles.text}>Perolehan poin sementara!</Text>

              <Text style={[styles.text, { marginTop: 10 }]}>
                Anda Peringkat{" "}
                {sortedParticipants.findIndex(
                  (participant) => participant?.id === device_uuid
                ) + 1}
              </Text>
            </View>
            <View>
              <LottieView
                loop={false}
                autoPlay
                // ref={animation => {
                //     correctAnimation.current = animation
                // }}
                source={require("../../assets/animations/trophy.json")}
                style={{
                  width: width * 0.3,
                  height: width * 0.3,
                  backgroundColor: "transparent",
                }}
              />
            </View>
          </View>
        }
        data={sortedParticipants}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => {
          const opacity = 1; /// 1 - (index / sortedParticipants.length);

          return (
            <View
              style={[
                { opacity },
                {
                  flexDirection: "row",
                  paddingHorizontal: 10,
                  alignItems: "center",
                  marginVertical: 5,
                },
              ]}
            >
              {/* <Icon
                        size={54}
                        color={theme.colors.accent}
                        name={`numeric-${index + 1}-circle-outline`}
                    /> */}

              <View
                style={{
                  justifyContent: "center",
                  alignItems: "center",
                  borderRadius: 50,
                  borderColor: theme.colors.accent,
                  borderWidth: 4,
                  width: 45,
                  height: 45,
                }}
              >
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "bold",
                    color: theme.colors.accent,
                  }}
                >
                  {index + 1}
                </Text>
              </View>
              <View
                style={{ flex: 1, justifyContent: "center", marginLeft: 20 }}
              >
                <Text style={{ fontSize: 18 }}>{item.name}</Text>
                {item.id === device_uuid && (
                  <Text style={{ fontSize: 10, color: theme.colors.greyText }}>
                    Ini Anda!
                  </Text>
                )}
              </View>
              <Button
                icon="star-circle"
                labelStyle={{ color: theme.colors.green }}
              >
                {item.poin}
              </Button>
            </View>
          );
          // return <List.Item left={props => <Avatar.Text size={50} label={item.name[0]} style={{ backgroundColor: item.color }} />} title={item.name}
          //     description={item.id === device_uuid ? "Ini Anda!" : ""}
          //     right={props => <Button {...props} icon="star-circle" labelStyle={{ color: theme.colors.green }}>{item.poin ?? 0}</Button>}
          // />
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
    //paddingBottom: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    fontSize: 20,
    color: theme.colors.white,
  },
  text: {
    color: theme.colors.white,
  },
});
