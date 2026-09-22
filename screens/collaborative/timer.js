import React, { useEffect, useRef, useState } from 'react';

import { View, StyleSheet, Dimensions } from 'react-native';
import { ProgressBar } from 'react-native-paper';
import theme from '../../config/theme';


export default function Timer({ time, callSetTimesUp, timerRef }) {
    const [progress, setProgress] = useState(1);
    // const timerRef = useRef();
    const [second, setSecond] = useState(time);
    useEffect(() => {
        timerRef.current = setInterval(() => {
            setSecond(second => second - 1)
        }, 1000)

        return () => {
            if (timerRef.current)
                clearInterval(timerRef.current)
        }
    }, [])

    useEffect(() => {

        if (second <= 0) {
            if (timerRef.current) {
                clearInterval(timerRef.current)
                callSetTimesUp(true)
            }

        }
    }, [second, callSetTimesUp])


    return <View style={styles.progressContainer} pointerEvents="none">
        <ProgressBar
            color={second < 10 ? theme.colors.red : theme.colors.accent} progress={second / time} style={styles.progress} />
    </View>
}


const { width } = Dimensions.get("window");

const styles = StyleSheet.create({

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