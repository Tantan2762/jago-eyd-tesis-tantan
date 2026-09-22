import { useDimensions } from "@react-native-community/hooks";
import React, { useState } from "react";
import { View, TouchableOpacity, StyleSheet, Dimensions } from "react-native";
import { Button, Text } from "react-native-paper";
import theme from "../../config/theme";
import { useFeedback } from "./feedback";
import shuffle from "lodash/shuffle";
import randomColor from "randomcolor";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import { widthPercentageToDP as wp } from "react-native-responsive-screen";
import RenderHTML from "react-native-render-html";
import Markdown from 'react-native-markdown-display';
import {
  posttestCollection,
  pretestCollection,
  userCollection,
  pretestCollab_Collection,
  posttestCollab_Collection,
  collaborative_users_Collection
} from "../../services/firebase";
const tagsStyles = {
  body: {
    fontSize: RFValue(18, standardScreenHeigh),
    // textAlign: 'justify'
    color: theme.colors.primary,
  },
};
const tagsStyles2 = {
  ...tagsStyles,
  span: {
    color: theme.colors.red,
  },
};
export default function QuizTFContent({
  item,
  handleNext,
  index,
  length,
  isTest = false,
  testMode = "Pre Test",
  userId,
  sessionId,
  onAnswer, // callback(soalId, activityId, isTrue) — dipakai TestScreen untuk seed BKT
}) {
  const [selected, setSelected] = useState("");
  const {
    window: { width },
  } = useDimensions();
  const { showFeedback, isShown } = useFeedback();
  const [shuffleAnswers] = useState(
    shuffle(
      item.content?.answers?.map?.((answer) => {
        return {
          answer,
          backgroundColor: randomColor({
            //hue: "#073B4C",
            luminosity: "light",
          }),
        };
      }) ?? []
    )
  );

  const checkAnswer = () => {
    const isCorrect = selected === item.content?.correct;

    // Callback ke TestScreen untuk tracking jawaban per soal (seeding BKT)
    if (isTest && typeof onAnswer === 'function') {
      onAnswer(item.id, item.activity_id || item.module_id, isCorrect);
    }

    showFeedback({
      isCorrect,
      correctAnswer: item.content?.correct,
      poin: item.content?.poin ?? 0,
      handleNext,
      index,
      correctSentence: item.content?.explanation,
      type: isTest ? 'test' : 'quiz-tf',
    });
    if (isTest) {
      const data = {
        [item.module_id]: {
          moduleId: item.module_id,
          userId,
          lastSessionId: sessionId,
          sessions: {
            [sessionId]: {
              [item.id]: {
                ...item,
                isCorrect: selected === item.content?.correct,
                poin: selected === item.content?.correct ? 10 : 0,
                selectedAnswer: selected,
              },
            },
          },
        },
      };
      if (testMode === "Pre Test") {
        pretestCollection.doc(`${userId}`).set(data, { merge: true });
        const hasil = {}
        hasil[index] = {nomor: index + 1, hasil: selected === item.content?.correct ? 1 : 0}
        userCollection.doc(`${userId}`).set({
          pretest: hasil
        }, {merge: true})
      } else if (testMode === "Post Test") {
        posttestCollection.doc(`${userId}`).set(data, { merge: true });
        const hasil = {}
        hasil[index] = {nomor: index + 1, hasil: selected === item.content?.correct ? 1 : 0}
        userCollection.doc(`${userId}`).set({
          posttest: hasil
        }, {merge: true})

      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={{ justifyContent: "center", alignItems: "center" }}>
        {/* Page counter was removed here to prevent redundancy with the progress bar */}
        <View style={{ marginBottom: 10 }}>
          <Markdown style={{ body: styles.question, em: { fontStyle: 'italic' } }}>
            {item.content?.question}
          </Markdown>
        </View>
        {!!item.content?.sentence && (
          <View style={styles.sentenceBox}>
            <RenderHTML
              source={{ html: item.content?.sentence }}
              contentWidth={width - 20}
              tagsStyles={tagsStyles}
            />
          </View>
        )}
        {isShown && !!item.content?.correct_sentence && (
          <View style={[styles.sentenceBox, styles.correctSentenceBox]}>
            <RenderHTML
              source={{ html: item.content?.correct_sentence }}
              contentWidth={width - 20}
              tagsStyles={tagsStyles2}
            />
          </View>
        )}
      </View>

      <View style={styles.answerContainer}>
        {shuffleAnswers?.map?.(({ answer, backgroundColor }) => {
          let renderAnswer = answer;
          if (answer === "true") {
            renderAnswer = "Benar";
          } else if (answer === "false") {
            renderAnswer = "Salah";
          }
          // console.log(answer);
          return (
            <TouchableOpacity
              key={answer}
              onPress={() => setSelected(answer)}
              disabled={isShown}
            >
              <View
                style={[
                  styles.answer,
                  answer === selected && styles.selected,
                  { backgroundColor },
                ]}
              >
                <Text style={styles.textAnswer}>{renderAnswer}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
      <Button
        disabled={!selected || isShown}
        onPress={checkAnswer}
        mode="contained"
        color={theme.colors.white}
        style={{ width: width * 0.8, marginVertical: 20 }}
        //labelStyle={{ fontSize: 20 }}
        icon={(props) => <Icon {...props} size={25} name="check" />}
        contentStyle={{ height: RFValue(50, standardScreenHeigh) }}
      >
        Periksa Jawaban
      </Button>
    </View>
  );
}
const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "space-around", alignItems: "center" },

  question: {
    fontSize: RFValue(16, standardScreenHeigh),
    marginBottom: 10,
    textAlign: "justify",
    paddingHorizontal: 24,
  },
  answerContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
  },
  answer: {
    width: wp("42%"),
    height: wp("21%"),
    // padding: 10,
    justifyContent: "center",
    alignItems: "center",
    //borderStyle: "solid",
    //borderWidth: 1,
    margin: 10,
    padding: 10,
    borderRadius: 15,
    //borderColor: theme.colors.greyDark,
  },
  selected: {
    borderStyle: "solid",
    borderWidth: 4,
    borderColor: theme.colors.accent,
  },
  textAnswer: {
    fontSize: RFValue(20, standardScreenHeigh),
  },
  sentenceBox: {
    borderWidth: 2,
    borderColor: theme.colors.accent,
    borderRadius: 20,
    // borderBottomRightRadius: 0,
    // width: width - 40,
    padding: 20,
    marginHorizontal: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  correctSentenceBox: {
    borderColor: theme.colors.red,
    marginTop: 10,
  },
});
