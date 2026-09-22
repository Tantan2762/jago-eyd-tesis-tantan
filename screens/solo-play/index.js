import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  Alert,
  Dimensions,
  SafeAreaView,
  StyleSheet,
  View,
} from "react-native";

import { Appbar, ProgressBar, Text } from "react-native-paper";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import theme from "../../config/theme";
import PagerView from "react-native-pager-view";
// import data from './data';

import { useDimensions } from "@react-native-community/hooks";
import AHAContent from "../learn/aha";
import QuizContent from "../learn/quiz";
import FeedbackProvider from "../learn/feedback";
import SusunContent from "../learn/susun";
import shuffle from "lodash/shuffle";
import sampleSize from "lodash/sampleSize";
import upperFirst from "lodash/upperFirst";
import Loading from "../../components/Loading";
import { usePoin } from "../../components/Poin";
import EndPublicPlay from "./end";
import QuizTFContent from "../learn/quiz-tf";

export default function SoloPlayScreen() {
  const {
    window: { width, height },
  } = useDimensions();
  const navigation = useNavigation();
  const route = useRoute();
  const pagerViewRef = useRef();
  const [shuffleData, setShuffleData] = useState([]);
  const [progress, setProgress] = useState(0);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const { resetPoin } = usePoin();
  useEffect(() => {
    if (route.params?.item?.subtitle) {
      navigation.setOptions({ headerTitle: route.params?.item?.subtitle });
      //setProgress(route.params?.item?.progress ?? 0)
    }
  }, [route, navigation]);

  useEffect(() => {
    async function getData() {
      setLoading(true);
      if (route?.params?.question_bank) {
        // const data = await import(`../../assets/question-bank/${route?.params?.question_bank}`);
        let data = { default: [] };
        if (route?.params?.question_bank === "pemakaian-huruf.json") {
          data = await import(
            "../../assets/question-bank/pemakaian-huruf.json"
          );
        } else if (
          route?.params?.question_bank === "pemakaian-tanda-baca.json"
        ) {
          data = await import(
            "../../assets/question-bank/pemakaian-tanda-baca.json"
          );
        } else if (
          route?.params?.question_bank === "penulisan-unsur-serapan.json"
        ) {
          data = await import(
            "../../assets/question-bank/penulisan-unsur-serapan.json"
          );
        } else if (route?.params?.question_bank === "penulisan-kata.json") {
          data = await import("../../assets/question-bank/penulisan-kata.json");
        }
        setShuffleData(sampleSize(shuffle(data.default), 10));
      } else {
        const penulisanUnsurSerapan = await import(
          "../../assets/question-bank/penulisan-unsur-serapan.json"
        );
        const pemakaianHuruf = await import(
          "../../assets/question-bank/pemakaian-huruf.json"
        );
        const pemakaianTandaBaca = await import(
          "../../assets/question-bank/pemakaian-tanda-baca.json"
        );
        const penulisanKata = await import(
          "../../assets/question-bank/penulisan-kata.json"
        );
        const allData = [
          ...pemakaianHuruf.default,
          ...penulisanKata.default,
          ...pemakaianTandaBaca.default,
          ...penulisanUnsurSerapan.default,
        ];

        const sisa = 10 % 4;
        const masing2 = (10 - sisa) / 4;
        const distributedRandom = [
          ...sampleSize(shuffle(pemakaianHuruf.default), masing2),
          ...sampleSize(shuffle(penulisanKata.default), masing2),
          ...sampleSize(shuffle(pemakaianTandaBaca.default), masing2),
          ...sampleSize(shuffle(penulisanUnsurSerapan.default), masing2),
          ...sampleSize(shuffle(allData), sisa),
        ];

        setShuffleData(shuffle(distributedRandom));
      }
      setLoading(false);
    }
    getData();
  }, [route?.params?.question_bank]);

  useEffect(() => {
    navigation.setOptions({
      headerTitle: upperFirst(shuffleData?.[index]?.title),
    });
  }, [index, navigation, shuffleData]);

  useEffect(() => {
    const beforeRemove = (e) => {
      // lakukan pengecekan

      e.preventDefault();

      Alert.alert(
        "Anda yakin akan keluar?",
        "Anda akan kehilangan semua poin pada sesi ini!",
        [
          { text: "Tidak", style: "cancel", onPress: () => {} },
          {
            text: "Keluar",
            style: "destructive",
            // If the user confirmed, then we dispatch the action we blocked earlier
            // This will continue the action that had triggered the removal of the screen
            onPress: () => {
              resetPoin();
              return navigation.dispatch(e.data.action);
            },
          },
        ]
      );
    };
    navigation.addListener("beforeRemove", beforeRemove);

    return () => {
      navigation.removeListener("beforeRemove", beforeRemove);
    };
  }, [navigation]);

  const handleNext = useCallback(
    (currentIndex) => () => {
      pagerViewRef?.current?.setPage(currentIndex + 1);
      setIndex(currentIndex + 1);
      setProgress((currentIndex + 1) / shuffleData?.length);
      //console.log((currentIndex + 1) === shuffleData?.length)
    },
    [progress, shuffleData?.length]
  );

  if (loading) {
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

  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      {/* <View style={{ paddingTop: 8 }}> */}
      <FeedbackProvider handleNext={handleNext}>
        <PagerView
          ref={pagerViewRef}
          style={{ flex: 1 }}
          initialPage={0}
          scrollEnabled={false}
        >
          {shuffleData.map((item, index) => {
            // console.log(item.content);
            return (
              <View key={index} style={styles.content}>
                {item.type === "aha" && (
                  <AHAContent item={item} handleNext={handleNext(index)} />
                )}

                {item.type === "quiz" && (
                  <QuizContent
                    item={item}
                    handleNext={handleNext(index)}
                    index={index}
                    length={shuffleData?.length}
                  />
                )}
                {item.type === "quiz-tf" && (
                  <QuizTFContent
                    item={item}
                    handleNext={handleNext(index)}
                    index={index}
                    length={shuffleData?.length}
                  />
                )}

                {item.type === "susun" && (
                  <SusunContent
                    item={item}
                    handleNext={handleNext(index)}
                    index={index}
                  />
                )}
              </View>
            );
          })}

          <View key="end" style={styles.content}>
            <EndPublicPlay />
          </View>
        </PagerView>
      </FeedbackProvider>
      {/* </View> */}
      <View style={styles.progressContainer}>
        <ProgressBar
          color={theme.colors.accent}
          progress={progress}
          style={styles.progress}
        />
      </View>
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progress: {
    width,
    height: 8,
    backgroundColor: theme.colors.grey,
  },
  progressContainer: {
    flex: 1,
    position: "absolute",
  },
  content: {
    padding: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  appbar: {
    position: "absolute",
  },
});
