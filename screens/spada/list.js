import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useEffect, useRef, useState, useLayoutEffect } from "react";
import { useCollectionData } from "react-firebase-hooks/firestore";
import {
  FlatList,
  SafeAreaView,
  StyleSheet,
  View,
  Dimensions,
} from "react-native";
import { Button, IconButton, List, Text, FAB } from "react-native-paper";
import { useAuth } from "../../components/AuthProvider";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import ScreenLoading from "../../components/ScreenLoading";
import theme from "../../config/theme";
import getQuizDB from "../../services/getQuizDB";
import { eventsCollection } from "../../services/firebase";

const WRITE_ACCESS_LEVEL = ["ASSISTANT", "LECTURER"];

function Item({ item, navigation, route, userLevel }) {
  // console.log("item", item);
  return (
    <View style={[styles.item]}>
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Text numberOfLines={1} style={styles.itemTitle}>
          {item.name}
        </Text>
        <Text>{item.jumlah_soal} Soal</Text>
      </View>
      {
        <IconButton
          size={30}
          icon="play-circle-outline"
          color={theme.colors.primary}
          onPress={() => {
            if (WRITE_ACCESS_LEVEL.includes(route?.params?.course_status))
              navigation.navigate("EventPresent", {
                passcode: item.passcode,
                info: route.params,
              });
            else navigation.navigate("MultiPlay", { passcode: item.passcode });
          }}
        />
      }
      {WRITE_ACCESS_LEVEL.includes(route?.params?.course_status) && (
        <IconButton
          size={30}
          icon="cog-outline"
          color={theme.colors.primary}
          onPress={() => {
            navigation.navigate("EventForm", {
              mode: "update",
              is_spada: true,
              course_id: route?.params?.course_id,
              item,
            });
          }}
        />
      )}
    </View>
  );
}

function ClassListKuisScreenContent() {
  const route = useRoute();
  const navigation = useNavigation();
  const { username, user, is_edunex } = useAuth();
  const isMounted = useRef(true);
  // console.log(route?.params);
  const query = eventsCollection
    .where("course_id", "==", route?.params?.course_id)
    .orderBy("created_at", "desc");
  const [events, loading, error] = useCollectionData(query, {
    idField: "passcode",
  });
  // console.log("events", events, error);
  // const quizDB = useRef(getQuizDB(is_edunex ? 'quizzes_edunex' : 'quizzes'));
  // const [loading, setLoading] = useState(true);
  // const [events, setEvents] = useState([]);
  //   useEffect(() => {
  //     return () => {
  //       isMounted.current = false;
  //     };
  //   }, []);
  //   useEffect(() => {
  //     quizDB.current = getQuizDB(is_edunex ? "quizzes_edunex" : "quizzes");
  //   }, [is_edunex]);
  //   useEffect(() => {
  //     let changes;
  //     function initChanges() {
  //       return quizDB.current
  //         ?.changes?.({
  //           // since: 'now',
  //           live: true,
  //           include_docs: true,
  //           timeout: false,
  //           filter: function (doc) {
  //             return (
  //               doc.course_id === route?.params?.course_id &&
  //               doc.module_id === route?.params?.module_id
  //             ); //username && doc.is_spada === false;
  //           },
  //         })
  //         .on("change", function (change) {
  //           // handle change
  //           // console.log("Change Doc", change?.doc)
  //           const newEvent = change?.doc;
  //           if (change.deleted) {
  //             setEvents((events) => {
  //               return events.filter((ev) => ev._id !== newEvent._id);
  //             });
  //           } else {
  //             setEvents((events) => {
  //               const findEventIndex = events?.findIndex(
  //                 (ev) => ev._id === newEvent._id
  //               );
  //               if (findEventIndex > -1) {
  //                 return events.map((ev) => {
  //                   if (ev._id === newEvent._id) {
  //                     return { ...newEvent, passcode: newEvent._id };
  //                   }
  //                   return { ...ev, passcode: ev._id };
  //                 });
  //               }
  //               return [
  //                 ...events,
  //                 {
  //                   ...newEvent,
  //                   passcode: newEvent._id,
  //                 },
  //               ];
  //             });
  //           }

  //           setLoading(false);
  //         })
  //         .on("complete", function (info) {
  //           // changes() was canceled
  //           // console.log("compolete", info)
  //           // if (isMounted.current) {
  //           //     if (info.status === "cancelled") {
  //           //         changes?.cancel?.()
  //           //         changes = initChanges();
  //           //     }
  //           // }
  //         })
  //         .on("error", function (err) {
  //           console.log(err);
  //           if (isMounted.current) {
  //             changes?.cancel?.();
  //             changes = initChanges();
  //           }
  //         });
  //     }
  //     changes = initChanges();
  //     setTimeout(() => {
  //       setLoading(false);
  //     }, 1000);

  //     return () => {
  //       changes?.cancel?.();
  //     };
  //   }, [route?.params?.course_id, route?.params?.module_id]);
  if (loading) {
    return <ScreenLoading />;
  }

  const sortedevents = events?.sort((a, b) => {
    return a.activity_id - b.activity_id;
  });
  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      <FlatList
        ListHeaderComponent={
          <View style={styles.header}>
            {user?.level === "LECTURER" ? (
              <Text style={styles.title}>
                Tantang kelas {route?.params?.course_name} dengan kompetisi Jago
                PUEBI
              </Text>
            ) : (
              <Text style={styles.title}>
                Bermain dengan teman-teman kelas {route?.params?.course_name}{" "}
                dalam kompetisi Jago EYD
              </Text>
            )}
            <Text style={[styles.text, { marginTop: 10 }]}>
              {events?.length > 0
                ? `${events?.length} kuis telah dibuat untuk modul ${route?.params?.name}!`
                : "Belum ada kuis di modul ini!"}
            </Text>
          </View>
        }
        data={sortedevents}
        keyExtractor={(item) => item.passcode}
        renderItem={({ item }) => {
          return (
            <Item
              userLevel={user?.level}
              item={item}
              navigation={navigation}
              route={route}
            />
          );
        }}
        ListEmptyComponent={
          WRITE_ACCESS_LEVEL.includes(route?.params?.course_status) ? (
            <View style={{ paddingTop: width * 0.5, paddingHorizontal: 50 }}>
              <Button
                mode="outlined"
                icon="plus"
                onPress={() => {
                  navigation.navigate("EventForm", {
                    mode: "create",
                    is_spada: true,
                    course_id: route?.params?.course_id,
                    module_id: route?.params?.module_id,

                    course_name: route?.params?.course_name,
                    module_name: route?.params?.module_name,
                  });
                }}
              >
                Buat Kuis Baru
              </Button>
            </View>
          ) : (
            <View style={{ paddingTop: width * 0.5, paddingHorizontal: 50 }}>
              <Text
                style={[
                  styles.text,
                  {
                    marginTop: 10,
                    textAlign: "center",
                    color: theme.colors.text,
                  },
                ]}
              >
                Minta dosen Anda untuk membuat kuis di modul ini!
              </Text>
            </View>
          )
        }
        contentContainerStyle={{ paddingBottom: 80 }}
      />

      {WRITE_ACCESS_LEVEL.includes(route?.params?.course_status) && (
        <FAB
          style={styles.fab}
          icon="plus"
          onPress={() => {
            navigation.navigate("EventForm", {
              mode: "create",
              is_spada: true,
              course_id: route?.params?.course_id,
              module_id: route?.params?.module_id,
              course_name: route?.params?.course_name,
              module_name: route?.params?.module_name,
            });
          }}
        />
      )}
    </SafeAreaView>
  );
}

export default function ClassListKuisScreen() {
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Button
          icon="refresh"
          onPress={() => {
            setRefreshing(true);
            setTimeout(() => {
              setRefreshing(false);
            }, 500);
          }}
          labelStyle={{ textTransform: "none" }}
        >
          Refresh
        </Button>
      ),
    });
  }, [navigation]);

  if (refreshing) {
    return <ScreenLoading />;
  }
  return <ClassListKuisScreenContent />;
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // justifyContent: "center",
    //alignItems: "center"
  },
  header: {
    backgroundColor: theme.colors.primary,
    padding: 10,
    marginBottom: 10,
    // paddingBottom: 0,
  },
  title: {
    fontSize: 20,
    color: theme.colors.white,
  },
  text: {
    color: theme.colors.white,
  },
  item: {
    // width: width * .45,
    height: width * 0.25,
    borderStyle: "solid",
    borderWidth: 1,
    marginHorizontal: 10,
    marginVertical: 5,
    padding: 20,
    borderRadius: 12,
    borderColor: theme.colors.primary,
    // backgroundColor: theme.colors.white,
    // justifyContent: "space-around",
    flexDirection: "row",
    alignItems: "center",
  },
  itemTitle: {
    fontSize: 18,
    flex: 1,
  },
  fab: {
    position: "absolute",
    margin: 16,
    right: 0,
    bottom: 0,
  },
});
