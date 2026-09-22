import React, { useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  SectionList,
  Dimensions,
  View,
  FlatList,
} from "react-native";
import { List, Text, Button } from "react-native-paper";
import theme from "../../config/theme";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Constants from "expo-constants";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolateColor,
} from "react-native-reanimated";
import { useDimensions } from "@react-native-community/hooks";
import numeral from "numeral";
import { leaderboardCollection, userCollection } from "../../services/firebase";
import { useAuth } from "../../components/AuthProvider";
import {
  useCollectionData,
  useDocumentData,
} from "react-firebase-hooks/firestore";
import Loading from "../../components/Loading";

const AnimatedSectionList = Animated.createAnimatedComponent(SectionList);

function Header({ myRank, mode, setMode }) {
  const bgColor = mode === "solo" ? theme.colors.primary : "#073B4C";

  return (
    <View style={[styles.headerContainer, { backgroundColor: bgColor }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 20 }}>
        <Button 
          mode={mode === "solo" ? "contained" : "outlined"} 
          onPress={() => setMode("solo")} 
          color="white"
          style={{ marginHorizontal: 5, borderColor: "white", elevation: 0 }}
          labelStyle={{ color: mode === "solo" ? bgColor : "white" }}
        >
          Belajar Mandiri
        </Button>
        <Button 
          mode={mode === "event" ? "contained" : "outlined"} 
          onPress={() => setMode("event")} 
          color="white"
          style={{ marginHorizontal: 5, borderColor: "white", elevation: 0 }}
          labelStyle={{ color: mode === "event" ? bgColor : "white" }}
        >
          Kompetisi
        </Button>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ alignSelf: "center" }}>
          <Text
            style={{
              fontSize: 18,
              color: theme.colors.white,
              marginBottom: 20,
            }}
          >
            Peringkat Anda Saat Ini
          </Text>
          <Text style={{ fontSize: 14, color: theme.colors.white }}>
            Ayo tingkatkan peringkat Anda!
          </Text>
        </View>
        <View>
          <Icon name="trophy" size={129} color={theme.colors.accent} />
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={styles.yourRank}>{myRank}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function Item({ item, index, mode }) {
  const opacity = 1 / 1 - index / 50;
  
  // Format the display name based on the data available
  let displayName = "Tanpa Nama";
  if (mode === "solo") {
    displayName = item.name || item.fullname || item.username || "Tanpa Nama";
  } else {
    displayName = (item.nim ? item.nim + " " : "") + (item.name || "Tanpa Nama");
  }

  // Points based on mode
  const points = mode === "solo" ? item.total_poin : item.poin;

  return (
    <View
      style={[
        { opacity },
        {
          flexDirection: "row",
          paddingHorizontal: 10,
          alignItems: "center",
          marginVertical: 2,
        },
      ]}
    >
      <View
        style={{
          width: 48,
          height: 48,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 100,
          borderWidth: 4,
          borderStyle: "solid",
          borderColor: "gold",
        }}
      >
        <Text style={{ fontSize: 24, fontWeight: "bold", color: "gold" }}>
          {index + 1}
        </Text>
      </View>
      <Text style={{ fontSize: 18, marginLeft: 20, flex: 1 }} numberOfLines={1}>
        {displayName}
      </Text>
      <Button icon="star-circle" labelStyle={{ color: theme.colors.green }}>
        {numeral(points || 0).format("0a")}
      </Button>
    </View>
  );
}

export default function LeaderboardScreen() {
  const { user } = useAuth();
  const [mode, setMode] = useState("solo"); // "solo" | "event"

  // Data for Kompetisi (Event)
  const leaderboardDocRef = leaderboardCollection.doc(`${user?.user_id}`);
  const [myleaderboard, loadingMyLeaderboard] = useDocumentData(
    leaderboardDocRef,
    { idField: "id" }
  );
  const [leaderbordEvent, loadingLeaderboardEvent] = useCollectionData(
    leaderboardCollection.orderBy("poin", "desc").limit(50),
    { idField: "id" }
  );

  // Data for Belajar Mandiri (Solo)
  const userDocRef = userCollection.doc(`${user?.user_id}`);
  const [myUserDoc, loadingMyUserDoc] = useDocumentData(userDocRef, { idField: "id" });
  const [leaderbordSolo, loadingLeaderboardSolo] = useCollectionData(
    userCollection.orderBy("total_poin", "desc").limit(50),
    { idField: "id" }
  );

  const scrollY = useSharedValue(0);
  const { window: dimension } = useDimensions();
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const animatedStyles = useAnimatedStyle(() => {
    return {
      backgroundColor: interpolateColor(
        scrollY.value,
        [0, dimension.height * 0.35 - Constants.statusBarHeight],
        mode === "solo"
          ? ["rgba(182, 145, 255, 0)", "rgba(129, 77, 229, 1)"]
          : ["rgba(7, 59, 76, 0)", "rgba(7, 59, 76, 1)"]
      ),
    };
  });

  const isLoading = mode === "solo" ? (loadingMyUserDoc || loadingLeaderboardSolo) : (loadingMyLeaderboard || loadingLeaderboardEvent);
  const currentLeaderboardList = mode === "solo" ? leaderbordSolo : leaderbordEvent;
  const currentMyPoin = mode === "solo" ? (myUserDoc?.total_poin ?? 0) : (myleaderboard?.poin ?? 0);

  const sections = [
    {
      title: "50 Peringkat Teratas",
      data: [
        {
          id: "top-50",
          list: currentLeaderboardList,
        },
      ],
    },
  ];

  const findIndex = currentLeaderboardList?.findIndex?.(
    (item) => parseInt(item.id) === parseInt(user?.user_id)
  );
  const myrank = findIndex <= -1 || findIndex === undefined ? "51+" : `${findIndex + 1}`;

  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="light"
      />
      {isLoading ? (
        <Loading />
      ) : (
        <AnimatedSectionList
          ListHeaderComponent={<Header myRank={myrank} mode={mode} setMode={setMode} />}
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={({ item, section }) => {
            return (
              <FlatList
                data={item.list}
                renderItem={({ item, index }) => (
                  <Item item={item} index={index} mode={mode} />
                )}
                keyExtractor={(item, index) => item.id || String(index)}
                contentContainerStyle={{ alignItems: "center" }}
              />
            );
          }}
          renderSectionHeader={({ section: { title } }) => (
            <Text style={styles.header}>{title}</Text>
          )}
          showsVerticalScrollIndicator={false}
          onScroll={scrollHandler}
        />
      )}

      <Animated.View
        style={[
          styles.fixedHeader,
          {
            width: dimension.width,
          },
          animatedStyles,
        ]}
      >
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text style={styles.title}>
            Papan Skor {mode === "solo" ? "Mandiri" : "Kompetisi"}
          </Text>
          <Button icon="star-circle" labelStyle={{ color: theme.colors.white }}>
            {currentMyPoin}
          </Button>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    flex: 1,
    height: width * 0.7, // Increased slightly to accommodate buttons
    paddingTop: Constants.statusBarHeight * 2.5,
    paddingHorizontal: 10,
  },
  yourRank: {
    color: theme.colors.white,
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 40,
  },
  fixedHeader: {
    position: "absolute",
    paddingTop: Constants.statusBarHeight,
    paddingHorizontal: 10,
    paddingBottom: 5,
    backgroundColor: "transparent",
  },
  title: {
    fontSize: 20,
    color: theme.colors.white,
  },
  header: {
    fontSize: 20,
    padding: 10,
  },
});
