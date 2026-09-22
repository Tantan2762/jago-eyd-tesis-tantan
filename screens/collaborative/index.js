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
  Alert,
} from "react-native";
import {
  useDocumentData,
  useCollectionData,
} from "react-firebase-hooks/firestore";
import { FieldValue, collabCollection} from "../../services/firebase";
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
import PlayingRoomCollab from "./playing-room";
import { useNavigation, useRoute } from "@react-navigation/native";
// import Leaderboard from "./leaderboard";
import Leaderboard from "./leaderboard-owner";
import LeaderboardMember from "./leaderboard";
import { usePoin } from "../../components/Poin";
import usePreventNav from "../../components/usePreventNav";
import LeaderboardAkhir from "./ended";
import { useAuth } from "../../components/AuthProvider";

import perf from "@react-native-firebase/perf";
import getQuizDB from "../../services/getQuizDB";
import getParticipantDB from "../../services/getParticipantDB";
import ScreenLoading from "../../components/ScreenLoading";
import CollabRoom from "./collaborative-room";
import DiscussionPanel from "./discussion-screen";
import PeerFeedback from "./peer";

function CollaborativeScreenContent() {
  const route = useRoute();
  const { user, username, isLoggedIn, is_edunex } = useAuth();

  const navigation = useNavigation();
  const device_uuid = useDeviceUUID();
  const eventDocRef = collabCollection.doc(route.params.passcode);
  const participantColRef = eventDocRef.collection("participants");
  const participantDocRef = participantColRef.doc(device_uuid);
  const isMounted = useRef(true);
  const [event, loadingEvent] = useDocumentData(eventDocRef, { idField: "id" });
  const [thisParticipant, loading] = useDocumentData(participantDocRef, { idField: "id" });
  const [participants, loadingParticipants] = useCollectionData(
    participantColRef.orderBy("created_at", "desc"),
    { idField: "id" }
  );

  const [roomLB, loadingRoomLB]=useCollectionData(collabCollection
    .orderBy("poin_tim","desc"),
    {idField:"id"}
  ); 
 
  const [name, setName] = useState(user?.name ?? "");
  const [error, setError] = useState("");
  const { resetPoin } = usePoin();
  const trace = useRef();

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [goBack, setGoBack] = useState(false);
  // const [loadingEvent, setLoadingEvent] = useState(true);
  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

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
  }, [user?.user_id,  event?.is_spada, navigation]);

  useEffect(() => {
    resetPoin();
    navigation.setOptions({ headerTitle: event?.name });
  }, [navigation, event?.name, resetPoin]);

  usePreventNav({
    message: "Anda yakin ingin keluar dari sesi permainan ini?",
    hasUnsavedChanges,
  });

  const joinParticipant = async () => {
    if (!name) {
      setError("Nama wajib diisi!");
      return;
    }
    await participantDocRef.set(
      {
        name,
        username:name,
        color: randomColor({
          luminosity: "light",
        }),
        poin: 0,
        created_at: FieldValue.serverTimestamp(),
        quiz_id: route.params.passcode,
        benar: 0,
        salah: 0,
        sum_pesan:0,
        sum_reaksi:0,
        peer_submitted:false,
        device_uuid,
      },
      { merge: true }
    );
  };

  // const PeerDone = async() => {
  //   await eventDocRef.set({
  //     status : "ended"
  //   }, {merge:true}
  // );
  // };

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


  //cari dan simpan apakah peserta terdaftar berdasarkan uuid nya
  const amIaParticipant = participants?.find(
    (participant) => participant.id === device_uuid
  );

  //jika bernilai falsy (null, undifined, atau !=uuid) maka berlaku berikut
  if (!amIaParticipant && user?.username!=event?.created_by) {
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


  if (!event && !isLoggedIn){
    return(
      navigation.navigate("Landing")
    )
  }

  if (!event && isLoggedIn){
    return (
      navigation.navigate("Home")
    )
  }

  if ((event.status === "waiting" || event.status === "created")) {
    return (
        <WaitingRoom
          participants={participants}
          event={event}
          device_uuid={device_uuid}
          amIaParticipant={amIaParticipant}
        />
      );
  }

  if (event.status === "playing" && amIaParticipant) {
    return (
      <PlayingRoomCollab
        event={event}
        participantDocRef={participantDocRef}
        eventDocRef={eventDocRef}
        // participantDB={participantDB}
        amIaParticipant={amIaParticipant}
      />
    );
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
        username={user?.username}
      />
    );
  }

  if (event.status === "leaderboard" && user?.username==event?.created_by) {
    return (
      <Leaderboard
        participants={participants}
        event={event}
        device_uuid={device_uuid}
        // participantDB={participantDB}
        amIaParticipant={amIaParticipant}
        //thisParticipant={thisParticipant}
        roomLB={roomLB}
      />
    );
  } 

  if (event.status === "leaderboard" && user?.username!==event?.created_by) {
    return (
      <LeaderboardMember
        participants={participants}
        event={event}
        device_uuid={device_uuid}
        // participantDB={participantDB}
        amIaParticipant={amIaParticipant}
        thisParticipant={thisParticipant}
        roomLB={roomLB}
      />
    );
  } 

  if (event.status === "peer") {
    //console.log('status', event?.status);
    //console.log('status', event?.peer_submitted);
    //console.log('status submitted', thisParticipant?.peer_submitted);
    if((event?.peer_submitted ?? 0)!=participants?.length && (thisParticipant?.peer_submitted ?? false) == true){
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
    }else if((event?.peer_submitted ?? 0)!=participants?.length && (thisParticipant?.peer_submitted ?? false) != true){
      return (
        <PeerFeedback
          participants={participants}
          eventDocRef={eventDocRef}
          info={route?.params?.info}
          playerName={user?.name}
          device_uuid={device_uuid}
        />
      );
    }else if ((event?.peer_submitted ?? 0)>=participants?.length && (participants?.peer_submitted ?? false) == true){
      eventDocRef.set({
        status : "ended"
      }, {merge:true}
    );
    }
  }

 
  if (event.status === "ended") {
    return (
      <LeaderboardAkhir
        participants={participants}
        event={event}
        device_uuid={device_uuid}
        // participantDB={participantDB}
        amIaParticipant={amIaParticipant}
        roomLB={roomLB}
        thisParticipant={thisParticipant}
      />
    );
  }

  return (
    <SafeAreaView>
      <Text>Menyiapkan...</Text>
    </SafeAreaView>
  );
}

export default function CollaborativePlayScreen() {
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
  return <CollaborativeScreenContent />;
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
