import React, { useRef, useEffect, useState, useCallback } from 'react';

import { Audio } from 'expo-av';
import LottieView from 'lottie-react-native';
import { StyleSheet, View, Dimensions, Text, Animated } from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import { standardScreenHeigh } from '../../config/constants';

// import Animated, { useSharedValue, useAnimatedStyle, withSpring, withSequence, withRepeat, withTiming, withDelay } from 'react-native-reanimated';
const ANGLE = 1

const toValue1 = RFValue(150,standardScreenHeigh)
const toValue2 = RFValue(175,standardScreenHeigh)
const toValue3 = RFValue(200,standardScreenHeigh);
export default function Podium({ first, second, third }) {

    const podiumAnimation = useRef();
    const top1 = useRef(new Animated.Value(-100)).current;// useSharedValue(-100)

    const rotation1 = useRef(new Animated.Value(0)).current;//useSharedValue(0);
    const top2 = useRef(new Animated.Value(-100)).current; //useSharedValue(-100)
    const rotation2 = useRef(new Animated.Value(0)).current;// useSharedValue(0);

    const top3 = useRef(new Animated.Value(-100)).current;
    const rotation3 = useRef(new Animated.Value(0)).current;


    const [winSound, setWinSound] = useState();
    const playsWinSound = useCallback(async () => {


        const { sound } = await Audio.Sound.createAsync(require('../../assets/audio/win.mp3'))
        setWinSound(sound)
        await sound.playAsync();


    }, []);

    useEffect(() => {

        return winSound
            ? () => {
                //console.log('Unloading Sound');
                return winSound
                    .unloadAsync();
            }
            : undefined;
    }, [winSound])

    useEffect(() => {

        playsWinSound()
    }, [playsWinSound])
    useEffect(() => {
        podiumAnimation.current?.play?.()

        Animated.spring(top1, { toValue: toValue1, useNativeDriver: false }).start(({ finished }) => {
            Animated.sequence([
                Animated.timing(rotation1, { toValue: -10, duration: 50, useNativeDriver: false }),
                Animated.loop(Animated.timing(rotation1, { toValue: ANGLE, duration: 100, useNativeDriver: false }), { iterations: 6 }),
                Animated.timing(rotation1, { toValue: 0, duration: 50, useNativeDriver: false }),
            ]).start()
        })




        Animated.delay(500).start(({ finished }) => {
            Animated.spring(top2, { toValue: toValue2, useNativeDriver: false }).start(({ finished }) => {
                Animated.sequence([
                    Animated.timing(rotation2, { toValue: -10, duration: 50, useNativeDriver: false }),
                    Animated.loop(Animated.timing(rotation2, { toValue: ANGLE, duration: 100, useNativeDriver: false }), { iterations: 6 }),
                    Animated.timing(rotation2, { toValue: 0, duration: 50, useNativeDriver: false }),
                ]).start()
            })
        })


        Animated.delay(1000).start(({ finished }) => {
            Animated.spring(top3, { toValue: toValue3, useNativeDriver: false }).start(({ finished }) => {
                Animated.sequence([
                    Animated.timing(rotation3, { toValue: -10, duration: 50, useNativeDriver: false }),
                    Animated.loop(Animated.timing(rotation3, { toValue: ANGLE, duration: 100, useNativeDriver: false }), { iterations: 6 }),
                    Animated.timing(rotation3, { toValue: 0, duration: 50, useNativeDriver: false }),
                ]).start()
            })
        })
    }, [])

    const firstWinnerStyle = {
        top: top1
    }



    const firstWinnerRotationStyle = {
        transform: [{
            rotateZ: rotation1.interpolate({
                inputRange: [-10, 1],
                outputRange: ["-10deg", "1deg"]
            })//`${rotation1}deg` 

        }, { perspective: 1000 }],
    }

    const secondWinnerStyle = {
        top: top2
    }



    const secondWinnerRotationStyle = {
        transform: [{
            rotateZ: rotation2.interpolate({
                inputRange: [-10, 1],
                outputRange: ["-10deg", "1deg"]
            })
        }, { perspective: 1000 }],
    }

    const thirdWinnerStyle = {
        top: top3
    }


    const thirdWinnerRotationStyle = {
        transform: [{
            rotateZ: rotation3.interpolate({
                inputRange: [-10, 1],
                outputRange: ["-10deg", "1deg"]
            })
        }, { perspective: 1000 }],
    }

    return <View style={styles.container} pointerEvents="none">
        <LottieView
            loop={false}
            ref={animation => {
                podiumAnimation.current = animation
            }}
            source={require("../../assets/animations/podium.json")}
            style={{
                width: width,
                height: width,
                backgroundColor: "transparent",
                padding: 5,
                paddingTop: 0
            }}
        />


        <Animated.View style={[
            styles.animation,
            styles.first,
            firstWinnerStyle,
            firstWinnerRotationStyle
        ]}>

            <Text style={{ fontWeight: "bold", textAlign: "center" }} numberOfLines={2}>{first}</Text>
        </Animated.View>
        <Animated.View style={[
            styles.animation,
            styles.second,
            secondWinnerStyle,
            secondWinnerRotationStyle
        ]}>

            <Text style={{ fontWeight: "bold", textAlign: "center" }} numberOfLines={2}>{second}</Text>
        </Animated.View>

        <Animated.View style={[
            styles.animation,
            styles.third,
            thirdWinnerStyle,
            thirdWinnerRotationStyle
        ]}>

            <Text style={{ fontWeight: "bold", textAlign: "center" }} numberOfLines={2}>{third}</Text>
        </Animated.View>
    </View>
}


const { width } = Dimensions.get("window")
const styles = StyleSheet.create({
    container: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'flex-start',
        alignItems: 'center',


    },
    animation: {
        position: "absolute",
        width: 70,
        height: 70,
        justifyContent: "center",
        alignItems: 'center',
        borderRadius: 20,
        padding: 5

    },
    first: {
        backgroundColor: "#FFD700",
        left: (width * .5) - 35
    },
    second: {
        backgroundColor: "#C0C0C0",
        left: (width * .25) - 35
    },
    third: {
        backgroundColor: "#CD7F32",
        left: (width * .75) - 35
    }
})