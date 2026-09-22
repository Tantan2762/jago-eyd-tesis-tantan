import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Dimensions,
  View,
  FlatList,
  Platform,
  UIManager,
  LayoutAnimation,
  EventSubscriptionVendor,
} from "react-native";
import {
  useDocumentData,
  useCollectionData,
} from "react-firebase-hooks/firestore";
import { eventsCollection, FieldValue } from "../../services/firebase";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import Loading from "../../components/Loading";
import useDeviceUUID from "../../components/useDeviceUUID";
import {
  TextInput,
  Text,
  Button,
  HelperText,
  List,
  Avatar,
} from "react-native-paper";

import randomColor from "randomcolor";
import WaitingRoom from "./waiting-room";
import PlayingRoom from "./playing-room";
import { useNavigation, useRoute } from "@react-navigation/native";
import Leaderboard from "./leaderboard";
import { usePoin } from "../../components/Poin";
import usePreventNav from "../../components/usePreventNav";
import LeaderboardAkhir from "./ended";
import { useAuth } from "../../components/AuthProvider";

import perf from "@react-native-firebase/perf";
import getQuizDB from "../../services/getQuizDB";
import getParticipantDB from "../../services/getParticipantDB";
import ScreenLoading from "../../components/ScreenLoading";

// if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
//     UIManager.setLayoutAnimationEnabledExperimental(true);
// }

function MultiPlayScreenContent() {
  const route = useRoute();
  const { user, is_edunex } = useAuth();

  const navigation = useNavigation();
  const device_uuid = useDeviceUUID();
  const eventDocRef = eventsCollection.doc(route.params.passcode);
  const participantColRef = eventDocRef.collection("participants");
  const participantDocRef = participantColRef.doc(device_uuid);
  const isMounted = useRef(true);
  const [event, loadingEvent] = useDocumentData(eventDocRef, { idField: "id" });
  const [participants, loadingParticipants] = useCollectionData(
    participantColRef.orderBy("created_at", "desc"),
    { idField: "id" }
  );
  const [name, setName] = useState(user?.name ?? "");
  const [error, setError] = useState("");
  const { resetPoin } = usePoin();
  const trace = useRef();
  // const quizDB = useRef(getQuizDB(is_edunex ? 'quizzes_edunex' : 'quizzes'));
  // const participantDB = useRef(getParticipantDB(is_edunex ? 'participants_edunex' : 'participants'));
  // const [event, setEvent] = useState({});
  // const [participants, setParticipants] = useState([]);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [goBack, setGoBack] = useState(false);
  // const [loadingEvent, setLoadingEvent] = useState(true);
  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);
  //   useEffect(() => {
  //     quizDB.current = getQuizDB(is_edunex ? "quizzes_edunex" : "quizzes");
  //     participantDB.current = getParticipantDB(
  //       is_edunex ? "participants_edunex" : "participants"
  //     );
  //   }, [is_edunex]);
  useEffect(() => {
    if (goBack) {
      navigation.goBack();
    }
  }, [goBack, navigation]);

  useEffect(() => {
    setHasUnsavedChanges(event?.status !== "ended");
  }, [event?.status]);

  useEffect(() => {
    if (!user?.user_id && event?.is_spada) {
      setHasUnsavedChanges(false);
      setGoBack(true);
    }
  }, [user?.user_id, event?.is_spada, navigation]);

  //   useEffect(() => {
  //     let changes;

  //     function initChanges() {
  //       return quizDB.current
  //         ?.changes?.({
  //           live: true,
  //           timeout: false,
  //           include_docs: true,
  //           doc_ids: [route.params.passcode],
  //         })
  //         .on("change", function (change) {
  //           // handle change
  //           // console.log("Change Event", change?.doc)
  //           setEvent(
  //             {
  //               ...(change?.doc ?? {}),
  //               passcode: change?.doc?._id,
  //             } ?? {}
  //           );
  //           setLoadingEvent(false);
  //         })
  //         .on("complete", function (info) {
  //           // changes() was canceled
  //           // console.log("canceled")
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
  //       setLoadingEvent(false);
  //     }, 1000);
  //     return () => {
  //       changes?.cancel?.();
  //     };
  //   }, [route.params.passcode]);

  //   useEffect(() => {
  //     // console.log("here init")
  //     let changes;
  //     function initChanges() {
  //       return participantDB.current
  //         ?.changes?.({
  //           // since: 'now',
  //           live: true,

  //           include_docs: true,
  //           timeout: false,
  //           filter: function (doc) {
  //             return doc.quiz_id === route.params.passcode;
  //           },
  //         })
  //         .on("change", function (change) {
  //           // handle change
  //           //console.log("Change Participant", change?.doc)
  //           const newParticipant = change?.doc;
  //           setParticipants((participants) => {
  //             const findEventIndex = participants?.findIndex(
  //               (ev) => ev._id === newParticipant._id
  //             );
  //             if (findEventIndex > -1) {
  //               return participants.map((ev) => {
  //                 if (ev._id === newParticipant._id) {
  //                   return newParticipant;
  //                 }
  //                 return ev;
  //               });
  //             }
  //             return [...participants, newParticipant];
  //           });
  //         })
  //         .on("complete", function (info) {
  //           // changes() was canceled
  //           // console.log("canceled participants", info)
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

  //     return () => {
  //       changes?.cancel?.();
  //     };
  //   }, [route.params.passcode]);
  // useEffect(() => {

  //     async function traceStart() {

  //         if (!trace.current) {

  //             trace.current = await perf().startTrace('quiz_data_load')
  //             trace.current?.putAttribute?.('user', `${user?.id}`);

  //             trace.current?.putMetric?.('loaded', 1);
  //         }
  //     }

  //     async function traceStop() {

  //         if (trace.current)
  //             await trace?.current?.stop?.()
  //     }

  //     if (loadingEvent || loadingParticipants) {
  //         traceStart()
  //     } else if (!loadingEvent && !loadingEvent) {
  //         traceStop()
  //     }

  // }, [loadingEvent, loadingParticipants, user?.id])
  useEffect(() => {
    resetPoin();
    navigation.setOptions({ headerTitle: event?.name });
  }, [navigation, event?.name, resetPoin]);

  usePreventNav({
    message: "Anda yakin ingin keluar dari sesi permainan ini?",
    hasUnsavedChanges,
  });

  // useEffect(() => {

  //     // LayoutAnimation.configureNext({
  //     //     duration: 250,
  //     //     update: {
  //     //         type: LayoutAnimation.Types.spring,
  //     //         springDamping: 0.7,
  //     //     },
  //     // });
  //     LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
  // }, [
  //     event?.status
  // ])

  const joinParticipant = async () => {
    if (!name) {
      setError("Nama wajib diisi!");
      return;
    }
    // } else if (name.length >= 15) {
    //   setError("Nama maksimal 15 huruf!");
    //   return;
    // }
    await participantDocRef.set(
      {
        name,
        color: randomColor({
          //hue: "#073B4C",
          luminosity: "light",
        }),
        poin: 0,
        created_at: FieldValue.serverTimestamp(),
        quiz_id: route.params.passcode,
        benar: 0,
        salah: 0,
      },
      { merge: true }
    );

    // await participantDB.current?.put({
    //   _id: `${route.params.passcode}:${device_uuid}`,
    //   quiz_id: route.params.passcode,
    //   name,
    //   color: randomColor({
    //     //hue: "#073B4C",
    //     luminosity: "light",
    //   }),
    //   poin: 0,
    //   benar: 0,
    //   salah: 0,
    //   created_at: Date.now(),
    // });
  };

  if (loadingEvent) {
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

  const amIaParticipant = participants?.find(
    (participant) => participant.id === device_uuid
  );

  if (!amIaParticipant) {
    return (
      <SafeAreaView style={styles.container}>
        <FocusAwareStatusBar
          animated
          translucent
          backgroundColor="transparent"
          style="dark"
        />

        <Text>Masukkan nama untuk dilihat perserta lain!</Text>
        <View style={{ width: width * 0.8, marginTop: 10 }}>
          <TextInput
            mode="outlined"
            placeholder="Contoh: Yayan Ruhian"
            style={styles.input}
            value={name}
            onChangeText={(text) => {
              if (error) setError("");
              setName(text);
            }}
            error={error ? true : false}
            disabled={name?.length > 0 && event.is_spada}
            autoCorrect={false}
          />
          <HelperText type="error" visible={error ? true : false}>
            {" "}
            {error}
          </HelperText>
          <Button
            mode="contained"
            onPress={joinParticipant}
            icon="account-arrow-right-outline"
            contentStyle={[
              styles.btn,
              { flexDirection: "row-reverse", height: 50 },
            ]}
          >
            Bergabung
          </Button>
        </View>
      </SafeAreaView>
    );
  }
  if (event.status === "waiting" || event.status === "created") {
    return (
      <WaitingRoom
        participants={participants}
        event={event}
        device_uuid={device_uuid}
        // participantDB={participantDB}
        amIaParticipant={amIaParticipant}
      />
    );
  }

  if (event.status === "playing") {
    return (
      <PlayingRoom
        event={event}
        participantDocRef={participantDocRef}
        // participantDB={participantDB}
        amIaParticipant={amIaParticipant}
      />
    );
  }

  if (event.status === "leaderboard") {
    return (
      <Leaderboard
        participants={participants}
        event={event}
        device_uuid={device_uuid}
        // participantDB={participantDB}
        amIaParticipant={amIaParticipant}
      />
    );
  }

  if (event.status === "ended") {
    return (
      <LeaderboardAkhir
        participants={participants}
        event={event}
        device_uuid={device_uuid}
        // participantDB={participantDB}
        amIaParticipant={amIaParticipant}
      />
    );
  }

  return (
    <SafeAreaView>
      <Text>Menyiapkan...</Text>
    </SafeAreaView>
  );
}

export default function MultiPlayScreen() {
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
  return <MultiPlayScreenContent />;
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

  text: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 10,
  },
});
