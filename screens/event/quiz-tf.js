import { useDimensions } from '@react-native-community/hooks';
import React, { useEffect, useState, useCallback } from 'react';
import { View, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Button, Text } from 'react-native-paper';
import theme from '../../config/theme';
import { useFeedback } from './feedback';
import shuffle from 'lodash/shuffle';
import randomColor from 'randomcolor';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { RFValue } from 'react-native-responsive-fontsize';
import { standardScreenHeigh } from '../../config/constants';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import RenderHTML from 'react-native-render-html';
import LottieView from 'lottie-react-native';
import { Audio } from 'expo-av';
const tagsStyles = {
    body: {
        fontSize: RFValue(18, standardScreenHeigh),
        // textAlign: 'justify'
        color: theme.colors.primary
    },
};

const tagsStyles2 = {
    ...tagsStyles,
    span: {
        color: theme.colors.red,
    }
}
export default function QuizTFContent({ item, handleNext, index, time, jumlah_soal, showCorrectAnswer }) {

    const [correctSound, setCorrectSound] = useState();
    const [shuffleAnswers] = useState(item.content?.answers?.map?.((answer) => {

        return {
            answer,
            backgroundColor: randomColor({
                //hue: "#073B4C",
                luminosity: "light"
            })
        }
    }) ?? [])
    const playCorrectSound = useCallback(async () => {
        if (correctSound)
            return await correctSound.playAsync()

        const { sound } = await Audio.Sound.createAsync(require('../../assets/audio/correct.mp3'))

        setCorrectSound(sound);

        await sound.playAsync()
    }, [correctSound]);

    useEffect(() => {
        if (showCorrectAnswer) {
            playCorrectSound();
        }
    }, [showCorrectAnswer, playCorrectSound])

    return <View style={styles.container}>
        <View style={{ justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ borderRadius: 10, borderWidth: 1, borderColor: theme.colors.greyDark, padding: 5, marginBottom: 10 }}>
                <Text style={{ color: theme.colors.greyDark }}>{index + 1}/{jumlah_soal}</Text>
            </View>
            <Text style={styles.question}>{item.content?.question}</Text>
            <View style={styles.sentenceBox}>
                <RenderHTML source={{ html: item.content?.sentence }} contentWidth={width - 20} tagsStyles={tagsStyles} />
            </View>
            {
                showCorrectAnswer &&
                <View style={[styles.sentenceBox, styles.correctSentenceBox]}>
                    <RenderHTML source={{ html: item.content?.correct_sentence }} contentWidth={width - 20} tagsStyles={tagsStyles2} />
                </View>
            }
        </View>
        <View style={styles.answerContainer}>
            {shuffleAnswers?.map?.(({ answer, backgroundColor }) => {

                return <View key={answer} style={[styles.answer, (showCorrectAnswer && answer === item?.content?.correct) && styles.selected, { backgroundColor }]}>
                    <Text style={styles.textAnswer}>{answer}</Text>
                    {(showCorrectAnswer && answer === item?.content?.correct) &&
                        <LottieView
                            loop={false}
                            autoPlay
                            source={require("../../assets/animations/correctmark.json")}
                            style={{
                                width: wp('25%'),
                                height: wp('25%'),
                                position: "absolute",
                                top: -wp('7%'),
                                backgroundColor: "transparent"
                            }}

                        />}

                </View>
            })}
        </View>
        <Text
            style={{ fontSize: 24, color: theme.colors.primary, fontWeight: "bold" }}
        >{time}</Text>
        {
            showCorrectAnswer && <View style={[styles.sentenceBox, styles.explanationBox]}>
                <RenderHTML source={{ html: item.content?.explanation }} contentWidth={width - 20} tagsStyles={tagsStyles} />
            </View>
        }
    </View>
}
const { width } = Dimensions.get("window")
const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: "space-around", alignItems: "center" },

    question: {
        fontSize: RFValue(16, standardScreenHeigh),
        marginBottom: 10,
        textAlign: "center"

    },
    answerContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "center"
    },
    answer: {
        width: wp('42%'),
        height: wp('21%'),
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
        borderColor: theme.colors.accent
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
        alignItems: "center"
    },

    correctSentenceBox: {
        borderColor: theme.colors.red,
        marginTop: 10
    },
    explanationBox: {
        borderColor: theme.colors.green,
    }
})