import { useDimensions } from "@react-native-community/hooks";
import React, { useEffect, useState } from "react";
import { View, TouchableOpacity, StyleSheet, Dimensions } from "react-native";
import { Button, Text } from "react-native-paper";
import theme from "../../config/theme";
import { useFeedback } from "./feedback";
import shuffle from "lodash/shuffle";
import randomColor from "randomcolor";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { FieldValue } from "../../services/firebase";
import { useCallback } from "react";
import { useSnackbar } from "../../components/SnackbarProvider";
import api from "../../services/api";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import { widthPercentageToDP as wp } from "react-native-responsive-screen";
import RenderHTML from "react-native-render-html";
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
  timesUp,
  participantDocRef,
  time,
  jumlah_soal,
  amIaParticipant,
  participantDB,
  is_spada,
  vlab_id,
  student_id,
  code,
}) {
  const [selected, setSelected] = useState("");
  const {
    window: { width },
  } = useDimensions();
  const { showFeedback, isShown } = useFeedback();
  const { showSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [poin, setPoin] = useState(0);
  const [shuffleAnswers] = useState(
    item.content?.answers?.map?.((answer) => {
      //console.log(answer)
      return {
        answer,
        backgroundColor: randomColor({
          //hue: "#073B4C",
          luminosity: "light",
        }),
      };
    }) ?? []
  );

  useEffect(() => {
    if (timesUp && !isSubmitted) {
      sendAnswer();
    }

    // return () => {
    //     if (!isSubmitted) {
    //         sendAnswer()
    //     }
    // }
  }, [timesUp, isSubmitted, sendAnswer]);

  useEffect(() => {
    if (timesUp) {
      showFeedback({
        isCorrect: selected === item.content?.correct,
        correctAnswer: item.content?.correct,
        poin,
        handleNext,
        index,
        correctSentence: item.content?.explanation,
      });
    }
  }, [timesUp, showFeedback, selected, item.content?.correct, poin]);

  const sendAnswer = useCallback(async () => {
    setLoading(true);
    setIsSubmitted(true);
    const isCorrect = selected === item.content?.correct;
    //console.log("selected", isCorrect)
    let poin = 0;
    if (isCorrect) {
      if (time <= 0) {
        poin = 500;
      } else {
        poin = 500 - time * 10;
      }
      poin += item.content?.poin ?? 0;
      poin = Math.round(poin);
    }

    // await participantDocRef.set({
    //     poin: FieldValue.increment(poin),
    //     answers: {
    //         [index]: {
    //             answer: selected,
    //             isCorrect,
    //             isAnswered: true,
    //             time,
    //             poin
    //         }
    //     }
    // }, { merge: true });
    const benar = amIaParticipant.benar + (isCorrect ? 1 : 0);
    const salah = amIaParticipant.salah + (isCorrect ? 0 : 1);
    // await participantDB?.current?.put?.({
    //     ...amIaParticipant,
    //     poin: amIaParticipant.poin + poin,
    //     benar,
    //     salah,
    //     answers: {
    //         [index]: {
    //             answer: selected,
    //             isCorrect,
    //             isAnswered: true,
    //             time,
    //             poin
    //         }
    //     }
    // });

    await participantDocRef.set(
      {
        poin: FieldValue.increment(poin),
        benar,
        salah,
        answers: {
          [index]: {
            answer: selected,
            isCorrect,
            isAnswered: true,
            time,
            poin,
          },
        },
      },
      { merge: true }
    );

    if (is_spada) {
      const body = {
        data: {
          attributes: {
            vlab_id,
            student_id,
            code,
            score: amIaParticipant.poin + poin,
          },
          relationships: {
            progress: {
              data: [
                {
                  attributes: {
                    question: item.content?.question,
                    answer: selected,
                    progress: 100,
                    is_finish: true,
                    custom_field: [
                      {
                        poin: {
                          nilai: amIaParticipant.poin + poin,
                          status: true,
                          progress: 100,
                        },
                        benar: {
                          nilai: benar,
                          status: true,
                          progress: 100,
                        },
                        salah: {
                          nilai: salah,
                          status: true,
                          progress: 100,
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        },
      };

      try {
        const resp = await api.post("course/studentvlabs", body);
      } catch (e) {
        console.log(e.message);
      }
    }

    setPoin(poin);
    setLoading(false);
    if (selected) showSnackbar({ message: "Jawaban Anda berhasil terkirim!" });
  }, [
    selected,
    item.content?.question,
    item.content?.correct,
    item.content?.poin,
    participantDB,
    amIaParticipant,
    index,
    time,
    is_spada,
    vlab_id,
    student_id,
    code,
  ]);

  return (
    <View style={styles.container}>
      <View style={{ justifyContent: "center", alignItems: "center" }}>
        <View
          style={{
            borderRadius: 10,
            borderWidth: 1,
            borderColor: theme.colors.greyDark,
            padding: 5,
            marginBottom: 10,
          }}
        >
          <Text style={{ color: theme.colors.greyDark }}>
            {index + 1}/{jumlah_soal}
          </Text>
        </View>
        <Text style={styles.question}>{item.content?.question}</Text>
        <View style={styles.sentenceBox}>
          <RenderHTML
            source={{ html: item.content?.sentence }}
            contentWidth={width - 20}
            tagsStyles={tagsStyles}
          />
        </View>
        {isShown && (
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
          return (
            <TouchableOpacity
              key={answer}
              onPress={() => {
                setSelected(answer);
              }}
              disabled={isShown || isSubmitted || timesUp}
            >
              <View
                style={[
                  styles.answer,
                  answer === selected && styles.selected,
                  { backgroundColor },
                ]}
              >
                <Text style={styles.textAnswer}>{answer}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
      <Button
        loading={loading}
        disabled={isShown || timesUp || isSubmitted}
        onPress={() => {
          sendAnswer();
        }}
        mode="contained"
        color={theme.colors.white}
        style={{ width: width * 0.8, marginVertical: 20 }}
        //labelStyle={{ fontSize: 20 }}
        icon={(props) => <Icon {...props} size={25} name="check" />}
        contentStyle={{ height: 50 }}
      >
        {"Kirim Jawaban"}
      </Button>
    </View>
  );
}
const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-around",
    alignItems: "center",
  },

  question: {
    fontSize: RFValue(16, standardScreenHeigh),
    marginBottom: 10,
    textAlign: "center",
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
