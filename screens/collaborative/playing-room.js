import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import LottieView from 'lottie-react-native';
import { SafeAreaView, FlatList, View, StyleSheet, Dimensions, Platform, UIManager, LayoutAnimation } from 'react-native';
import { List, Avatar, Text, ProgressBar } from 'react-native-paper';
import theme from '../../config/theme';
import FocusAwareStatusBar from '../../components/FocusAwareStatusBar';
import QuizContent from './quiz';
import FeedbackProvider from './feedback';
import { usePoin } from '../../components/Poin';

import { Audio } from 'expo-av';
import { useCallback } from 'react';
import useInterval from '@use-it/interval';
import { useAuth } from '../../components/AuthProvider';
import QuizTFContent from './quiz-tf';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function PlayingRoomCollab({ event, eventDocRef, participantDocRef, amIaParticipant, participantDB }) {
    const navigation = useNavigation();
    const [showAnimation, setShowAnimation] = useState(true);
    const [timesUp, setTimesUp] = useState(false);
    const [second, setSecond] = useState(event?.time);
    const [delay, setDelay] = useState(null);

    const [enjoySound, setEnjoySound] = useState();
    const [tickTockSound, setTickTockSound] = useState()
    const [countdownSound, setCoundDownSound] = useState();
    const { user,username } = useAuth();
    const activeQIndex = event?.activeQuestionIndex;
   
    useInterval(() => {
        setSecond(second => second - 1)
    }, delay);

    useEffect(() => {
        if (second <= 0) {
            setDelay(null);
            setTimesUp(true);
        }
    }, [second])

    useEffect(() => {
        navigation.setOptions({ headerTitle: event?.name })
    }, [navigation, event?.name])

    useEffect(() => {
    if (timesUp && user?.username==event?.created_by) {
        if(event?.non_gamified==false){
            const tunggu=setTimeout(() => {
                eventDocRef.set({ status: "leaderboard" }, { merge: true });
            }, 6000);
            return () => clearTimeout(tunggu);
        }else{
            if(activeQIndex >= parseInt(event?.jumlah_soal) - 1){
                const tunggu=setTimeout(() => {
                    eventDocRef.set({ 
                        status: "peer",
                     }, { merge: true });
                }, 6000);
                return () => clearTimeout(tunggu);
            }else{
                const tunggu=setTimeout(() => {
                    eventDocRef.set({ 
                        status: "discuss",
                        activeQuestionIndex: activeQIndex + 1,
                     }, { merge: true });
                }, 6000);
                return () => clearTimeout(tunggu);
            }
        }
    }
    }, [timesUp]);

    const playsCountdownSound = useCallback(async () => {
        const { sound } = await Audio.Sound.createAsync(require('../../assets/audio/countdown.mp3'))
        setCoundDownSound(sound)
        await sound.playAsync();
    }, []);

    const playTickTockSound = useCallback(async () => {
        const { sound } = await Audio.Sound.createAsync(require('../../assets/audio/tick-tock.mp3'))
        setTickTockSound(sound);
        await sound.setIsLoopingAsync(true);
        await sound.playAsync();

        return sound;
    }, [])


    const playEnjoySound = useCallback(async () => {
        const { sound } = await Audio.Sound.createAsync(require('../../assets/audio/enjoying.mp3'))

        setEnjoySound(sound);
        await sound.setIsLoopingAsync(true);
        await sound.playAsync();
    }, [])

    useEffect(() => {

        return enjoySound
            ? () => {
                //console.log('Unloading Sound');
                return enjoySound
                    .unloadAsync();
            }
            : undefined;
    }, [enjoySound])

    useEffect(() => {

        return countdownSound
            ? () => {
                //console.log('Unloading Sound');
                return countdownSound
                    .unloadAsync();
            }
            : undefined;
    }, [countdownSound])

    useEffect(() => {

        return tickTockSound
            ? () => {
                //console.log('Unloading Sound');
                return tickTockSound
                    .unloadAsync();
            }
            : undefined;
    }, [tickTockSound])

    useEffect(() => {
        if (!showAnimation) {
            playEnjoySound()
        }
    }, [showAnimation, playEnjoySound])

    useEffect(() => {
        if (second === 0) {
            enjoySound?.stopAsync()
        }
    }, [second, enjoySound])
    useEffect(() => {

        if (second === 5) {
            playTickTockSound()
        }
    }, [second, playTickTockSound])
    useEffect(() => {

        if (second === 0) {
            tickTockSound?.stopAsync()
        }
    }, [second, tickTockSound])

    useEffect(() => {
        if (showAnimation)
            playsCountdownSound()
    }, [showAnimation, playsCountdownSound])

    const callSetTimesUp = useCallback((value) => {
        setTimesUp(value);
    }, [])


    return <SafeAreaView style={{ flex: 1 }}>
        <FocusAwareStatusBar
            animated
            translucent
            backgroundColor="transparent"
            style="dark" />
        <View style={styles.container}>


            {showAnimation && <LottieView
                loop={false}
                autoPlay
                source={require("../../assets/animations/countdown.json")}
                style={{
                    width: width * .8,
                    height: width * .8,
                    backgroundColor: "transparent"
                }}
                onAnimationFinish={() => {
                    setShowAnimation(false);
                    setDelay(1000)
                }}
            />}
            {!showAnimation &&
                <>
                    <FeedbackProvider handleNext={() => { }} participantDocRef={participantDocRef} participantDB={participantDB} amIaParticipant={amIaParticipant}>
                        {event?.questions?.[event?.activeQuestionIndex]?.type === 'quiz' && 
                        <QuizContent
                            item={event?.questions?.[event?.activeQuestionIndex] ?? {}}
                            index={event?.activeQuestionIndex ?? 0}
                            timesUp={timesUp}
                            time={event?.time - second}
                            participantDocRef={participantDocRef}
                            jumlah_soal={event?.jumlah_soal ?? 0}
                            participantDB={participantDB}
                            amIaParticipant={amIaParticipant}
                            is_spada={event?.is_spada}
                            vlab_id={event?.event_id}
                            student_id={user?.student_id}
                            code={user?.code}
                            eventDocRef={eventDocRef}
                        />}
                        {event?.questions?.[event?.activeQuestionIndex]?.type === 'quiz-tf' && 
                        <QuizTFContent
                            item={event?.questions?.[event?.activeQuestionIndex] ?? {}}
                            index={event?.activeQuestionIndex ?? 0}
                            timesUp={timesUp}
                            time={event?.time - second}
                            participantDocRef={participantDocRef}
                            jumlah_soal={event?.jumlah_soal ?? 0}
                            participantDB={participantDB}
                            amIaParticipant={amIaParticipant}
                            is_spada={event?.is_spada}
                            vlab_id={event?.event_id}
                            student_id={user?.student_id}
                            code={user?.code}
                            eventDocRef={eventDocRef}
                        />}
                    </FeedbackProvider>

                </>
            }
        </View>
        {(event.isTimerOn && !showAnimation) &&
            <View style={styles.progressContainer} pointerEvents="none">
                <ProgressBar
                    color={second < 5 ? theme.colors.red : theme.colors.accent}
                    progress={second / event?.time}
                    style={styles.progress}
                />
            </View>}
    </SafeAreaView>
}

const { width } = Dimensions.get("window")
const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center"
    },
    header: {
        backgroundColor: theme.colors.primary,
        padding: 10,
        paddingBottom: 0,
        flexDirection: "row"
    },
    title: {
        fontSize: 20,
        color: theme.colors.white
    },
    text: {
        color: theme.colors.white
    },
    progress: {

        width,
        height: 8,
        backgroundColor: theme.colors.grey
    },
    progressContainer: {

        flex: 1,
        position: "absolute"
    },

})