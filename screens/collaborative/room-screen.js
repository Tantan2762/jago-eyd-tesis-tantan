//Fungsi waiting room awal bagi owner jika logo (play) di collaborative screen dijalankan 
//pada soal berikutnya, user akan diarahkan ke leaderboard (jika owner maka akan ke event )

import React, { useEffect, useLayoutEffect, useRef } from "react";

import { useCollectionData, useDocumentData,} from "react-firebase-hooks/firestore";
import { SafeAreaView, StyleSheet, View } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Text, Button, RadioButton, HelperText } from 'react-native-paper';

import { useAuth } from "../../components/AuthProvider";
import ScreenLoading from "../../components/ScreenLoading";
import usePreventNav from "../../components/usePreventNav";
import { collabCollection } from "../../services/firebase";
import LeaderboardAkhir from "./ended";
import Leaderboard from "./leaderboard-owner";
import PlayingRoomCollab from "./playing-room";
import CollabRoom from "./collaborative-room";
import useDeviceUUID from "../../components/useDeviceUUID";
import { useState } from "react";
import PlayingRoom from "../event/playing-room";
import DiscussionPanel from "./discussion-screen";
import PeerFeedback from "./peer";
import { usePoin } from "../../components/Poin";

function SelectedRoomScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const {user, username} = useAuth();
  const { resetPoin } = usePoin();
  const device_uuid = useDeviceUUID();
  const eventDocRef = collabCollection.doc(route.params.passcode);
  const participantColRef = eventDocRef.collection("participants");
  const participantDocRef = participantColRef.doc(device_uuid);
  const [event, loadingEvent] = useDocumentData(eventDocRef, { idField: "id" });
  const [participants, loadingParticipants] = useCollectionData(
    participantColRef.orderBy("created_at", "desc"),
    { idField: "id" }
  );
  
  // const leaderboardDocRef = leaderboardTeam.doc(route.params.LBName);
  // const leaderboardColRef = leaderboardDocRef.collection("teams");
  const [roomLB, loadingRoomLB] = useCollectionData(collabCollection
    .orderBy("poin_tim","desc"),
    // .where('jumlah_soal', '==', route.params.jumlah_soal),
     {idField:"id"}
  );

  const [thisParticipant, loading] = useDocumentData(participantDocRef, {idField:"id"});
 // ini [owner]:", thisParticipant);

  const amIaParticipant = participants?.find(
    (participant) => participant.id === device_uuid
  );
 
  useEffect(() => {
    if (event?.status === "created") {
      eventDocRef.set({ status: "waiting" }, { merge: true });
    }
  }, [event?.status, eventDocRef]);

  useEffect(() => {
    resetPoin();
    navigation.setOptions({ headerTitle: event?.name });
  }, [navigation, event?.name, resetPoin]);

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
      <CollabRoom
        event={event}
        participants={participants}
        eventDocRef={eventDocRef}
        info={route?.params?.info}
      />
    );
  }
  
  if (event.status === "playing" && (!amIaParticipant)) {
    return <PlayingRoom
    event={event} 
    participantDocRef={participantDocRef} 
    eventDocRef={eventDocRef} 
    amIaParticipant={{amIaParticipant}} />;
  }

  if (event.status === "playing" && (amIaParticipant)) {
    return <PlayingRoomCollab
    event={event} 
    participantDocRef={participantDocRef} 
    eventDocRef={eventDocRef} 
    amIaParticipant={{amIaParticipant}} 
    />;
  }

  if (event.status === "discuss") {
    return (
      <DiscussionPanel
        event={event}
        participants={participants}
        participantDocRef={participantDocRef}
        eventDocRef={eventDocRef}
        amIaParticipant={amIaParticipant}
        item={event?.questions?.[event?.activeQuestionIndex] ?? {}}
        jumlah_soal={event?.jumlah_soal ?? 0}
        index={event?.activeQuestionIndex ?? 0}
        sender={device_uuid}
        username={user?.username}
      />
    );
  }

  if (event.status === "leaderboard") {
    return (
      <Leaderboard
        participants={participants}
        event={event}
        eventDocRef={eventDocRef}
        device_uuid ={device_uuid}
        amIaParticipant={amIaParticipant}
        roomLB={roomLB}
        thisParticipant={thisParticipant}
        // quizDB={quizDB}
      />
    );
  }

   //console.log('participant sum',participantSum);
  if (event.status === "peer") {
    //console.log('ada peserta :',Array.isArray(participants));
    if(Array.isArray(participants)){
    //console.log('banyak peserta :',participants.length);
    //console.log('status peer :',thisParticipant?.peer_submitted);
    // console.log('event',event.peer_submitted);
    //console.log('sudah submit',participants.peer_submitted);
    if(event?.peer_submitted>=participants?.length && (thisParticipant?.peer_submitted ?? false) == true){ 
      return(
        eventDocRef.set({
          status : "ended"
        },{merge:true})
      );
    }else if(event?.peer_submitted!=participants?.length && (thisParticipant?.peer_submitted ?? false) != true){
      return (
        <PeerFeedback
          participants={participants}
          eventDocRef={eventDocRef}
          info={route?.params?.info}
          playerName={user?.name}
          device_uuid={device_uuid}
        />
      )
    }else if(event?.peer_submitted!=participants?.length && (thisParticipant?.peer_submitted ?? false) == true){
      return(
        <LeaderboardAkhir
        participants={participants}
        event={event}
        eventDocRef={eventDocRef}
        amIaParticipant={amIaParticipant}
        roomLB={roomLB}
        thisParticipant={thisParticipant}
        // quizDB={quizDB}
      />
        // <View style={{alignItems:'center'}}>
        //   <Text style={{fontWeight:'bold', textAlign:'center', padding:20}}>
        //   Berhasil memberikan penilaian evaluasi tim.
        //   </Text>
        //   <HelperText>
        //     menunggu seluruh tim melakukan penilaian...
        //   </HelperText>
        // </View>
      );
    }
    // else if(event?.peer_submitted<participants.length && participantDocRef?.peer_submitted==true){
    //   <View>
    //     <Text>Menunggu penilaian dari seluruh tim</Text>
    //   </View>
    // };
    }
  }

  if (event.status === "ended") {
    return (
      <LeaderboardAkhir
        participants={participants}
        event={event}
        eventDocRef={eventDocRef}
        amIaParticipant={amIaParticipant}
        roomLB={roomLB}
        thisParticipant={thisParticipant}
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

export default function RoomScreen() {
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

  return <SelectedRoomScreen />;
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
