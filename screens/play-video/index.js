import React, { useCallback, useEffect, useRef, useState } from "react";
import { SafeAreaView, StyleSheet, View, Dimensions } from "react-native";
import { ProgressBar, Dialog, Portal, Button, Text as PaperText, ActivityIndicator } from "react-native-paper";
import youtubeparser from "../../utils/youtubeparser";
import { WebView } from "react-native-webview";
import { useNavigation, useRoute } from "@react-navigation/native";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import YoutubePlayer from "react-native-youtube-iframe";
import { useDimensions } from "@react-native-community/hooks";
import { useAuth } from "../../components/AuthProvider";
import { FieldValue, progressCollection } from "../../services/firebase";
import { usePoin } from "../../components/Poin";

export default function PlayVideoScreen() {
  // react navigation hooks
  const navigation = useNavigation();
  const route = useRoute();
  const { window: dimension } = useDimensions();
  // data context
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("Nonton Video");
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    navigation.setOptions({ title });
  }, [title]);

  // webview ref
  const webview = useRef();
  const videoId = useRef(youtubeparser(route.params?.uri)).current;

  // useEffect(() => {
  //     if (webview.current) {
  //         webview.current.injectJavaScript(callPay())
  //     }
  // }, [])
  const window = Dimensions.get("window");
  // console.log(route.params?.uri + "?enablejsapi=1");
  const navigate = useNavigation();
  const { user } = useAuth();
  const { addPoin } = usePoin();
  const progressDocRef = progressCollection.doc(`${user?.user_id}`);

  const [exitDialogVisible, setExitDialogVisible] = useState(false);
  const [exitAction, setExitAction] = useState(null);
  const isCompleted = useRef(false);

  useEffect(() => {
    const beforeRemove = (e) => {
      if (isCompleted.current) return;
      
      e.preventDefault();
      setExitAction(e.data.action);
      setExitDialogVisible(true);
    };
    navigation.addListener("beforeRemove", beforeRemove);
    return () => {
      navigation.removeListener("beforeRemove", beforeRemove);
    };
  }, [navigation]);

  const onStateChange = useCallback((state) => {
    if (state === "ended") {
      setPlaying(false);
      isCompleted.current = true;
      addPoin(5, true);

      progressDocRef.set(
        {
          progress: {
            [`${route.params?.contentType}_${route.params?.id}`]: {
              done: true,
              try: FieldValue.increment(1),
            },
          },
        },
        { merge: true }
      );
      navigate.goBack();
    }
  }, []);
  // console.log("Dimension", dimension.height);
  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        barStyle={"dark-content"}
      />
      
      {videoId ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          {loading && (
            <ActivityIndicator 
              animating={true} 
              color="#fff" 
              size="large" 
              style={{ position: 'absolute', alignSelf: 'center', zIndex: 10 }}
            />
          )}
          <YoutubePlayer
            height={dimension.width * (9 / 16)}
            play={playing}
            videoId={videoId}
            onChangeState={onStateChange}
            onReady={() => setLoading(false)}
          />
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <WebView
            ref={webview}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            allowsFullscreenVideo
            source={{ uri: route.params?.uri }}
            style={{ flex: 1 }}
          />
          <View style={styles.progress}>
            <ProgressBar
              style={{ width: window.width }}
              indeterminate
              visible={loading}
            />
          </View>
          <Button 
            mode="contained" 
            onPress={() => onStateChange("ended")}
            style={{ margin: 16 }}
          >
            Tandai Selesai
          </Button>
        </View>
      )}

      <Portal>
        <Dialog visible={exitDialogVisible} onDismiss={() => setExitDialogVisible(false)}>
          <Dialog.Title>Berhenti Menonton?</Dialog.Title>
          <Dialog.Content>
            <PaperText style={{ fontSize: 16 }}>Apakah Anda yakin ingin keluar? Video belum selesai ditonton dan poin tidak akan disimpan.</PaperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setExitDialogVisible(false)}>Batal</Button>
            <Button 
              textColor="#D32F2F"
              onPress={() => {
                setExitDialogVisible(false);
                isCompleted.current = true;
                if (exitAction) navigation.dispatch(exitAction);
              }}>Tutup Video</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}
const window = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    // justifyContent: "center",
    // alignItems: "center",
    //paddingTop: Constants.statusBarHeight,
  },
  progress: {
    flex: 1,
    position: "absolute",
    left: 0,
    // top: Constants.statusBarHeight
  },
});
