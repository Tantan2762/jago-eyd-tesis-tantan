import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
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
import { Text, Button } from "react-native-paper";
import theme from "../../config/theme";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { FieldValue } from "../../services/firebase";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function Leaderboard({
  participants,
  event,
  eventDocRef,
  device_uuid,
  //   quizDB,
}) {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);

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

  const mulaiPermainan = async () => {
    setLoading(true);
    await eventDocRef.set(
      {
        status: "playing",
        activeQuestionIndex: activeQIndex + 1,
      },
      { merge: true }
    );

    //     await quizDB.current?.put({
    //       ...event,
    //       status: "playing",
    //       activeQuestionIndex: activeQIndex + 1,
    //     });
    //     setLoading(false);
  };
  const akhiriPermainan = async () => {
    setLoading(true);
    await eventDocRef.set(
      {
        status: "ended",
      },
      { merge: true }
    );

    // await quizDB.current?.put({
    //   ...event,
    //   status: "ended",
    // });
    setLoading(false);
  };
  const activeQIndex = event?.activeQuestionIndex;

  const correctParticipants = sortedParticipants?.reduce((prev, curr) => {
    if (curr.answers?.[activeQIndex]?.isCorrect) {
      return prev + 1;
    }
    return prev;
  }, 0);
  const incorrectParticipants = sortedParticipants?.reduce((prev, curr) => {
    if (!curr.answers?.[activeQIndex]?.isCorrect) {
      return prev + 1;
    }
    return prev;
  }, 0);

  return (
    <SafeAreaView>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      <FlatList
        ListHeaderComponentStyle={{ paddingBottom: 10 }}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <View style={[styles.header, { marginBottom: 10 }]}>
              <View style={{ width: width * 0.6 }}>
                <Text style={styles.title}>{event.name}</Text>
                <Text style={styles.text}>Perolehan poin sementara!</Text>

                <Text style={[styles.text, { marginTop: 10 }]}>
                  Menjawab benar: {`${correctParticipants}`}
                </Text>
                <Text style={[styles.text]}>
                  Menjawab salah: {`${incorrectParticipants}`}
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
            {activeQIndex >= parseInt(event?.jumlah_soal) - 1 ? (
              <Button
                loading={loading}
                onPress={akhiriPermainan}
                icon={() => <Icon name="stop" size={24} />}
                mode="contained"
                color={theme.colors.accent}
                style={{ borderRadius: 0 }}
                labelStyle={{ fontSize: 18 }}
              >
                Akhiri Permainan
              </Button>
            ) : (
              <Button
                loading={loading}
                onPress={mulaiPermainan}
                icon={() => <Icon name="play" size={24} />}
                mode="contained"
                color={theme.colors.accent}
                style={{ borderRadius: 0 }}
                labelStyle={{ fontSize: 18 }}
              >
                Pertanyaan Berikutnya{" "}
              </Button>
            )}
          </View>
        }
        data={sortedParticipants}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => {
          const opacity = 1; // / 1 - (index / 10);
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
              <Text style={{ fontSize: 18, marginLeft: 20, flex: 1 }}>
                {item.name}
              </Text>

              {item.id === device_uuid && (<Text style={{ fontSize: 10, color: theme.colors.greyText }}>
                  Ini Anda!
                </Text>
              )}
                  
              <Button
                icon="star-circle"
                labelStyle={{ color: theme.colors.green }}
              >
                {item.poin}
              </Button>
            </View>
          );
          // return <List.Item
          //     left={props => <Avatar.Text size={50} label={item.name[0]} style={{ backgroundColor: item.color }} />}
          //     title={item.name}

          //     right={props => <Button {...props} icon="star-circle" labelStyle={{ color: theme.colors.green }}>{item.poin ?? 0}</Button>}
          // />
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
    paddingBottom: 0,
    flexDirection: "row",
  },
  title: {
    fontSize: 20,
    color: theme.colors.white,
  },
  text: {
    color: theme.colors.white,
  },
});
