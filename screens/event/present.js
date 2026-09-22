//Bagian ini berfungsi sebagai interface dari waitingRoom

import React, { useEffect, useLayoutEffect, useRef } from "react";
import {
  useCollectionData,
  useDocumentData,
} from "react-firebase-hooks/firestore";
import { SafeAreaView, StyleSheet } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Text, Button } from "react-native-paper";
import { useAuth } from "../../components/AuthProvider";
import ScreenLoading from "../../components/ScreenLoading";
import usePreventNav from "../../components/usePreventNav";
import { eventsCollection } from "../../services/firebase";
import LeaderboardAkhir from "./ended";
import Leaderboard from "./leaderboard";
import PlayingRoom from "./playing-room";
import WaitingRoom from "./waiting-room";
import getQuizDB from "../../services/getQuizDB";
import getParticipantDB from "../../services/getParticipantDB";
import { useState } from "react";

function EventPresentScreenContent() {
  const route = useRoute();
  const { user, is_edunex } = useAuth();
  const eventDocRef = eventsCollection.doc(route.params.passcode);
  const participantColRef = eventDocRef.collection("participants");
  const isMounted = useRef(true);
  const [event, loadingEvent] = useDocumentData(eventDocRef, { idField: "id" });
  const [participants, loadingParticipants] = useCollectionData(
    participantColRef.orderBy("created_at", "desc"),
    { idField: "id" }
  );
  const trace = useRef();
  // const quizDB = useRef(getQuizDB(is_edunex ? 'quizzes_edunex' : 'quizzes'))
  // const participantDB = useRef(getParticipantDB(is_edunex ? 'participants_edunex' : 'participants'))
  // const [event, setEvent] = useState({});
  // const [participants, setParticipants] = useState([]);

  // const [loadingEvent, setLoadingEvent] = useState(true);
  // useEffect(() => {
  //     return () => {
  //         isMounted.current = false;
  //     }
  // }, [])
  //   useEffect(() => {
  //     quizDB.current = getQuizDB(is_edunex ? "quizzes_edunex" : "quizzes");
  //     participantDB.current = getParticipantDB(
  //       is_edunex ? "participants_edunex" : "participants"
  //     );
  //   }, [is_edunex]);

  //   useEffect(() => {
  //     let changes;

  //     function initChanges() {
  //       // console.log("ini how many time di panggil")
  //       return quizDB.current
  //         ?.changes?.({
  //           live: true,
  //           include_docs: true,
  //           timeout: false,
  //           doc_ids: [route.params.passcode],
  //         })
  //         .on("change", function (change) {
  //           // handle change
  //           // console.log("Change Doc How Many", route.params.passcode)
  //           //console.log("Change Event", change?.doc)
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
  //           //         // changes?.cancel?.()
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
  //     //console.log("here init")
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
  //           // console.log("Change Participant", change?.doc)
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
  //           //console.log("canceled participants", info)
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
  //   useEffect(() => {
  //     if (event?.status === "created") {
  //eventDocRef.set({ status: 'waiting' }, { merge: true });
  //console.log("please change doc dong")
  //       async function updateStatus() {
  //         await quizDB.current?.put(
  //           {
  //             ...event,
  //             status: "waiting",
  //             updated_at: Date.now(),
  //           },
  //           { force: true }
  //         );
  //       }
  //       updateStatus();
  //     }
  //   }, [event]);
  useEffect(() => {
    if (event?.status === "created") {
      eventDocRef.set({ status: "waiting" }, { merge: true });
    }
  }, [event?.status, eventDocRef]);

  usePreventNav({
    message: "Anda yakin ingin keluar dari sesi permainan ini?",
    hasUnsavedChanges: event?.status !== "ended",
  });
  //console.log("nilai event berapa", event)
  if (loadingEvent) {
    return <ScreenLoading />;
  }

  if (event.status === "waiting") {
    return (
      <WaitingRoom
        event={event}
        participants={participants}
        eventDocRef={eventDocRef}
        // quizDB={quizDB}
        info={route?.params?.info}
      />
    );
  }

  if (event.status === "playing") {
    return <PlayingRoom event={event} eventDocRef={eventDocRef} />;
  }

  if (event.status === "leaderboard") {
    return (
      <Leaderboard
        participants={participants}
        event={event}
        eventDocRef={eventDocRef}
        // quizDB={quizDB}
      />
    );
  }

  if (event.status === "ended") {
    return (
      <LeaderboardAkhir
        participants={participants}
        event={event}
        eventDocRef={eventDocRef}
        // quizDB={quizDB}
      />
    );
  }
  return (
    <SafeAreaView style={styles.container}>
      <Text>Menyiapkan...</Text>
    </SafeAreaView>
  );
}

export default function EventPresentScreen() {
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

  return <EventPresentScreenContent />;
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
