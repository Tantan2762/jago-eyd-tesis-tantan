import React, { useRef, useState } from 'react';
import {
    Dimensions, StyleSheet, View, TouchableOpacity,
    Platform, UIManager, LayoutAnimation
} from 'react-native';
import { Text, Button } from 'react-native-paper';
import theme from '../../config/theme';
import { useFeedback } from './feedback';
import isEqual from 'lodash/isEqual';
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}


export default function SusunContent({ item, handleNext, index }) {

    const [answers, setAnswers] = useState([])
    const { showFeedback, isShown } = useFeedback();
    const removeAnswer = option => e => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setAnswers(answers => answers.filter(answer => answer !== option));
    }
    const addAnswer = option => e => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setAnswers(answers => [...answers, option])
    }

    const checkAnswer = () => {
        showFeedback({
            isCorrect: isEqual(answers, item.content?.correct),
            correctAnswer: item.content?.correct,
            handleNext,
            index
        })
    }
    return <View style={styles.container}>
        <Text style={styles.task}>{item.content?.task}</Text>
        <View style={styles.questionBox}>
            <Text style={styles.question} >{item.content?.question}</Text>
        </View>
        <View >
            <View style={[styles.answers]}>
                <View style={styles.rule} />
                <View style={styles.rule} />
            </View>
            <View style={[styles.answers, { position: "absolute" }]}>
                {answers.map((answer) => {
                    return <TouchableOpacity key={answer} onPress={removeAnswer(answer)} disabled={isShown}>
                        <View style={[styles.optionBox, { margin: 10, marginHorizontal: 2 }]}>
                            <Text style={styles.optionText}>{answer}</Text>
                        </View>
                    </TouchableOpacity>
                })}
            </View>
        </View>
        <View style={styles.options}>
            {item.content?.options?.map?.((option) => {
                const alreadyAdded = answers.includes(option);
                return <View key={option} style={styles.optionBoxOuter}>
                    <TouchableOpacity onPress={addAnswer(option)} disabled={alreadyAdded || isShown} >
                        <View style={[styles.optionBox, { borderColor: theme.colors.grey }]}>
                            <Text style={[styles.optionText, { color: theme.colors.grey }]}>{option}</Text>
                        </View>
                        {!alreadyAdded &&

                            <View style={[styles.optionBox, { position: "absolute" }]}>
                                <Text style={styles.optionText}>{option}</Text>
                            </View>

                        }
                    </TouchableOpacity>
                </View>

            })}
        </View>
        <Button
            disabled={answers.length <= 0 || isShown}
            onPress={checkAnswer}
            mode="contained" color={theme.colors.white} style={{ width: width * .8, marginVertical: 20 }}>Periksa Jawaban</Button>
    </View>
}

const { width } = Dimensions.get("window")

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: "space-around", alignItems: "center" },
    task: {
        fontSize: 20
    },
    question: {
        fontSize: 20
    },
    questionBox: {
        borderWidth: 2,
        borderColor: theme.colors.accent,
        borderRadius: 20,
        borderBottomRightRadius: 0,
        width: width - 40,
        padding: 20,
        justifyContent: "center",
        alignItems: "center"
    },
    options: { padding: 20, flexDirection: "row", justifyContent: "center", alignItems: "center", flexWrap: "wrap" },
    optionBoxOuter: {
        backgroundColor: theme.colors.grey,
        margin: 5,
        borderRadius: 5
    },
    optionBox: {
        borderWidth: 1,
        borderStyle: "solid",
        borderColor: theme.colors.greyText,
        borderRadius: 5,
        paddingHorizontal: 10,
        paddingVertical: 5,
        margin: 10
    },
    optionText: { fontSize: 20 },
    answers: { padding: 20, flexDirection: "row", justifyContent: "center", alignItems: "center", flexWrap: "wrap" },
    rule: {
        padding: 20, width: width - 40,
        height: 60, borderBottomWidth: 2, borderBottomColor: theme.colors.grey
    }
})


