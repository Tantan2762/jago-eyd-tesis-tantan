import { useNavigation, useRoute, CommonActions } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useCollectionData } from 'react-firebase-hooks/firestore';
import { FlatList, SafeAreaView, StyleSheet, View, Dimensions, Alert } from 'react-native';
import { Button, IconButton, List, Text, FAB } from 'react-native-paper';
import { useAuth } from '../../components/AuthProvider';
import FocusAwareStatusBar from '../../components/FocusAwareStatusBar';
import ScreenLoading from '../../components/ScreenLoading';
import { useSnackbar } from '../../components/SnackbarProvider';
import usePreventNav from '../../components/usePreventNav';
import theme from '../../config/theme';
import { eventsCollection } from '../../services/firebase';
import getQuizDB from '../../services/getQuizDB';



function Item({ item, navigation, route, userLevel, index, handleDeleteSoal }) {


    return <View style={[styles.item]}>
        <View style={{ flex: 1, justifyContent: "center" }}>
            <Text numberOfLines={1} style={styles.itemTitle}>{item?.content?.question}</Text>
            <Text>{item?.content?.answers?.length} Pilihan Jawaban</Text>
        </View>

        <IconButton size={30} icon="pencil" color={theme.colors.primary}
            onPress={() => {
                navigation.navigate("QuestionForm", { mode: "update", item, index })
            }}
        />
        <IconButton size={30} icon="delete" color={theme.colors.primary}
            onPress={handleDeleteSoal}
        />
    </View>
}

export default function QuestionListScreen() {
    const route = useRoute()
    const navigation = useNavigation();
    const { user } = useAuth();

    const [questions, setQuestions] = useState(route?.params?.questions ?? [])
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [goBack, setGoBack] = useState(false);
    const [goBackOptions, setGoBackOptions] = useState({})
    const { showSnackbar } = useSnackbar();
    usePreventNav({ hasUnsavedChanges })

    useEffect(() => {
        // console.log(goBack, isDirty)
        if (goBack && !hasUnsavedChanges) {
            navigation.navigate(goBackOptions)
        }
    }, [goBack, hasUnsavedChanges, JSON.stringify(goBackOptions)])

    const handleSimpan = () => {

        if (questions.length > 0) {

            setHasUnsavedChanges(false);
            setGoBack(true);
            setGoBackOptions({
                name: "EventForm",
                params: {
                    newData: {
                        questions
                    }
                },
                merge: true
            })
        } else {
            showSnackbar({ message: "Minimal 1 soal harus dibuat!" })
        }
    }

    React.useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <Button disabled={!hasUnsavedChanges} onPress={handleSimpan} icon="content-save" >Simpan</Button>
            ),
        });
    }, [navigation, hasUnsavedChanges]);
    useEffect(() => {


        const newData = route.params?.newData;

        if (newData) {
            if (newData.index >= 0) {
                setQuestions(questions => {
                    return questions.map((question, index) => {
                        if (newData.index === index) {
                            return newData.soal;
                        }
                        return question;
                    })
                })
            } else {

                setQuestions(questions => {
                    return [
                        ...questions,
                        newData.soal
                    ]

                })
            }
            setHasUnsavedChanges(true);
        }

    }, [route.params?.newData])

    const handleDeleteSoal = deleteIndex => () => {

        setQuestions(questions => {
            return questions.filter((q, index) => deleteIndex !== index)
        })

        setHasUnsavedChanges(true);
    }

    return <SafeAreaView style={styles.container}>
        <FocusAwareStatusBar
            animated
            translucent
            backgroundColor="transparent"
            style="dark"
        />
        <FlatList
            ListHeaderComponent={<View style={styles.header}>

                <Text style={[styles.text, {}]}>
                    {questions.length > 0 ? `${questions.length} soal dapat Anda ubah!` : 'Belum ada soal!'}
                </Text>


            </View>}
            data={questions}
            keyExtractor={(item, index) => `${index}`}
            renderItem={({ item, index }) => {

                return <Item userLevel={user?.level} item={item} navigation={navigation} route={route} index={index} handleDeleteSoal={handleDeleteSoal(index)} />
            }}
            ListEmptyComponent={<View style={{ paddingTop: width * .5, paddingHorizontal: 50 }}>
                <Button mode="outlined" icon="plus" onPress={() => {
                    navigation.navigate("QuestionForm", {
                        mode: "create",
                    })
                }}>Buat Soal Baru</Button>
            </View>}
            contentContainerStyle={{ paddingBottom: 80 }}
            ListFooterComponent={questions.length > 0 && <View style={{ padding: 10 }}>
                <Button disabled={!hasUnsavedChanges} onPress={handleSimpan} mode="contained" contentStyle={{ height: 50 }} icon="content-save" >Simpan</Button>
            </View>}
        />
        <FAB
            style={styles.fab}
            icon="plus"
            onPress={() => {
                navigation.navigate("QuestionForm", {
                    mode: "create",
                })
            }}
        />
    </SafeAreaView>
}



const { width } = Dimensions.get("window")

const styles = StyleSheet.create({
    container: {
        flex: 1,
        // justifyContent: "center",
        //alignItems: "center"
    },
    header: {
        backgroundColor: theme.colors.primary,
        padding: 10,
        // paddingBottom: 0,

    },
    title: {
        fontSize: 20,
        color: theme.colors.white
    },
    text: {
        color: theme.colors.white
    },
    item: {
        // width: width * .45,
        height: (width * .25),
        borderStyle: "solid",
        borderWidth: 1,
        margin: 10,
        padding: 10,
        borderRadius: 15,
        borderColor: theme.colors.greyDark,
        // justifyContent: "space-around",
        flexDirection: "row",
        alignItems: "center"
    },
    itemTitle: {
        fontSize: 18,
        flex: 1
    },
    fab: {
        position: 'absolute',
        margin: 16,
        right: 0,
        bottom: 0,
    },
})