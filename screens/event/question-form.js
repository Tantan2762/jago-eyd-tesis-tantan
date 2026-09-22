import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput, Switch, Checkbox, IconButton } from 'react-native-paper';
import FocusAwareStatusBar from '../../components/FocusAwareStatusBar';

import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

import usePreventNav from '../../components/usePreventNav';
import { useNavigation, useRoute } from '@react-navigation/native';
import getRandomString from '../../utils/generateRandomString';
import theme from '../../config/theme';
import api from '../../services/api';
import shuffle from 'lodash/shuffle';
import sampleSize from 'lodash/sampleSize';
import { eventsCollection, FieldValue } from '../../services/firebase';
import { useSnackbar } from '../../components/SnackbarProvider';
import { useAuth } from '../../components/AuthProvider';
import cf from '../../services/cf';
import getQuizDB from '../../services/getQuizDB';

export default function QuestionFormScreen() {
    const { user: { username } } = useAuth();
    const route = useRoute();
    const navigation = useNavigation();


    const { item = {} } = route.params
    const [question, setQuestion] = useState(item?.content?.question ?? "Apa pertanyaan yang akan dibuat?");
    const [answers, setAnswers] = useState(item?.content?.answers ?? ["pilihan 1", "pilihan 2"]);
    const [correct, setCorrect] = useState(item?.content?.correct ?? "pilihan 1")

    const [errors, setErrors] = useState({});

    const [isDirty, setIsDirty] = useState(false);

    const [isSubmitting, setSubmitting] = useState(false);
    const [goBackOptions, setGoBackOptions] = useState({})
    const [goBack, setGoBack] = useState(false);
    const [title] = useState("Soal");
    usePreventNav({ hasUnsavedChanges: isDirty })
    useEffect(() => {

        if (route?.params?.mode === 'update') {
            navigation.setOptions({ headerTitle: "Edit " + title })
        } else {
            navigation.setOptions({ headerTitle: "Buat " + title })
        }
    }, [route, navigation, title])

    useEffect(() => {
        // console.log(goBack, isDirty)
        if (goBack && !isDirty) {
            navigation.navigate(goBackOptions)
        }
    }, [goBack, isDirty, JSON.stringify(goBackOptions)])

    const handleChangeAnswer = (newIndex, correctAnswer) => newAnswer => {

        if (correctAnswer) {
            setCorrect(newAnswer)
        }
        setAnswers(answers => answers.map((answer, index) => {
            if (newIndex === index)
                return newAnswer

            return answer
        }))
        setIsDirty(true)
        setErrors(errors => ({ ...errors, answers: '' }))
    }

    const handleDeleteAnswer = (deleteIndex, isCorrect) => () => {
        if (isCorrect)
            setCorrect("")

        setAnswers(answers => answers.filter((answer, index) => deleteIndex !== index))
        setIsDirty(true)
    }


    const validate = () => {
        let newErrors = {}

        if (!question) {
            newErrors.question = "Pertanyaan wajib diisi";

        }

        if (!correct) {
            newErrors.correct = "Pilihan jawaban yang benar belum dipilih!"
        }

        if (answers.length < 2) {
            newErrors.answers = "Pilihan jawaban minimal 2!"
        } else {
            if (answers.some(answer => !answer)) {
                newErrors.answers = "Terdapat pilihan jawaban yang kosong!"
            }
        }
        // else if (form.password.length < 8) {
        //     newErrors.password = "Password minimal 8 karakter";
        // }


        return newErrors;
    }

    const handleSubmit = () => {
        const findErrors = validate();

        if (Object.values(findErrors).some(message => message !== "")) {
            setErrors(findErrors);

        } else {

            const newSoal = {
                content: {
                    answers,
                    correct,
                    poin: 10,
                    question,
                },
                title: "Kuis",
                type: "quiz",
            }
            setIsDirty(false)
            setGoBack(true)
            setGoBackOptions({
                name: "QuestionList",
                params: {
                    newData: {
                        soal: newSoal,
                        index: route.params?.index
                    }
                },
                merge: true
            })
        }
    }
    return <SafeAreaView style={styles.container}>
        <FocusAwareStatusBar
            animated
            translucent
            backgroundColor="transparent"
            style="dark"
        />
        <KeyboardAwareScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 10 }}>

            <TextInput
                mode="outlined"
                label={"Pertanyaan"}
                onChangeText={text => {
                    setQuestion(text)
                    setIsDirty(true)
                    setErrors(errors => ({ ...errors, question: '' }))
                }}
                value={question}
                error={errors?.question ? true : false}
                disabled={isSubmitting}
                multiline={true}
            />
            <HelperText type="error" visible={errors?.question ? true : false}>{errors?.question}</HelperText>

            <Text>Pilihan Jawaban:</Text>
            <HelperText type="error" visible={(errors?.correct || errors.answers) ? true : false}>{errors?.answers || errors?.correct}</HelperText>

            <View style={{ marginBottom: 20 }}>
                {answers.map((answer, index) => {
                    const isCorrect = correct === answer;
                    return <View key={index} style={{ flexDirection: "row", alignItems: "center" }}>
                        <Checkbox
                            // value={answer}
                            status={isCorrect ? 'checked' : 'unchecked'}
                            onPress={() => {
                                setCorrect(answer)
                                setIsDirty(true)
                                setErrors(errors => ({ ...errors, correct: '' }))
                            }}
                        />

                        <TextInput
                            mode="outlined"
                            dense
                            style={{ flex: 1 }}
                            onChangeText={handleChangeAnswer(index, isCorrect)}
                            value={answer}
                            disabled={isSubmitting}
                            multiline={true}
                        />
                        <IconButton onPress={handleDeleteAnswer(index, isCorrect)} icon="close" disabled={answers.length <= 2} />
                    </View>
                })
                }
                {answers.length < 4 && <View style={{ marginTop: 10 }}>
                    <Button onPress={() => {
                        setAnswers(answers => {
                            return [...answers, "pilihan " + (answers.length + 1)]
                        })
                    }} icon="plus" compact uppercase={false} > Tambah Pilihan</Button>
                </View>}
            </View>


            <Button loading={isSubmitting} onPress={handleSubmit} mode="contained" contentStyle={{ height: 50 }}>Simpan</Button>

        </KeyboardAwareScrollView>
    </SafeAreaView>
}


const styles = StyleSheet.create({
    container: {
        flex: 1,

    }
})