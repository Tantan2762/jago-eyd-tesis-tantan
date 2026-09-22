import React, {
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
  } from "react";
  import { Dimensions, StyleSheet, Animated, Easing, View } from "react-native";
  import { Button, Text } from "react-native-paper";
  // import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming, Easing, runOnJS } from 'react-native-reanimated';
  import theme from "../../config/theme";
  
  import { Audio } from "expo-av";
  
  import LottieView from "lottie-react-native";
  import { usePoin } from "../../components/Poin";
  import { FieldValue } from "../../services/firebase";
  import RenderHTML from "react-native-render-html";
  import { RFValue } from "react-native-responsive-fontsize";
  import { standardScreenHeigh } from "../../config/constants";
  
  const FeedbackContext = React.createContext();
  
  const tagsStyles = {
    body: {
      fontSize: RFValue(18, standardScreenHeigh),
      textAlign: "center",
      color: "white",
    },
  };
  export function useFeedback() {
    return useContext(FeedbackContext);
  }
  
  export default function FeedbackProvider({ children, handleNext }) {
    const correctBottomValue = useRef(new Animated.Value(-(width * 0.6))).current;
    const incorrectBottomValue = useRef(
      new Animated.Value(-(width * 0.6))
    ).current;
    const [isCorrect, setIsCorrect] = useState(true);
    const [isShown, setShown] = useState(false);
    const [correctAnswer, setCorrectAnswer] = useState("");
    const [index, setIndex] = useState(0);
    const [correctSound, setCorrectSound] = useState();
    const [incorrectSound, setIncorrectSound] = useState();
    const [correctSentence, setCorrectSentence] = useState();
    const { addPoin } = usePoin();
    const correctAnimation = useRef();
  
    async function playCorrectSound() {
      if (correctSound) return await correctSound.playAsync();
  
      const { sound } = await Audio.Sound.createAsync(
        require("../../assets/audio/correct.mp3")
      );
  
      setCorrectSound(sound);
  
      await sound.playAsync();
    }
    async function playIncorrectSound() {
      if (incorrectSound) return await incorrectSound.playAsync();
  
      const { sound } = await Audio.Sound.createAsync(
        require("../../assets/audio/incorrect.mp3")
      );
  
      setIncorrectSound(sound);
  
      await sound.playAsync();
    }
  
    useEffect(() => {
      return correctSound
        ? () => {
            correctSound.unloadAsync();
          }
        : undefined;
    }, [correctSound]);
  
    useEffect(() => {
      return incorrectSound
        ? () => {
            incorrectSound.unloadAsync();
          }
        : undefined;
    }, [incorrectSound]);
  
    const correctAnimatedStyles = {
      bottom: correctBottomValue,
    };
  
    const incorrectAnimatedStyles = {
      bottom: incorrectBottomValue,
    };
  
    const wrapperSetShown = (newValue) => {
      setShown(newValue);
    };
  
    const showFeedback = useCallback(
      ({ isCorrect, correctAnswer, index, poin = 0, correctSentence = null }) => {
        //console.log("showFeedback", isCorrect)
        setIsCorrect(isCorrect);
        setCorrectAnswer(correctAnswer);
        setCorrectSentence(correctSentence);
        setIndex(index);
        setShown(true);
        if (isCorrect) {
          // correctBottomValue.value = withTiming(0, {
          //     duration: 500,
          //     easing: Easing.out(Easing.exp),
          // });//withSpring(0)
          Animated.timing(correctBottomValue, {
            toValue: 0,
            duration: 1500,
            easing: Easing.out(Easing.exp),
            useNativeDriver: false,
          }).start();
        } else {
          // incorrectBottomValue.value = withTiming(0, {
          //     duration: 500,
          //     easing: Easing.out(Easing.exp),
          // });
          Animated.timing(incorrectBottomValue, {
            toValue: 0,
            duration: 1500,
            easing: Easing.out(Easing.exp),
            useNativeDriver: false,
          }).start();
        }
        if (isCorrect) {
          playCorrectSound();
          correctAnimation?.current?.reset?.();
          correctAnimation?.current?.play?.();
          setTimeout(() => {
            correctAnimation?.current?.reset?.();
          }, 3000);
          addPoin(poin, false);
        } else {
          playIncorrectSound();
        }
      },
      [correctBottomValue, incorrectBottomValue, addPoin]
    );
  
    //  const wrapperHandleNext = (index) => {
    //     // //console.log("called", index)
    //     correctAnimation?.current?.reset?.()
    //     handleNext(index)()
    // }
  
    // const wrapperSetCorrectAnswer = (newValue = "") => {
    //     setCorrectAnswer(newValue)
    // }
    // const hideFeedback = useCallback(() => {
  
    //     if (isCorrect) {
    //         correctBottomValue.value = withTiming(-(width * .4), {
    //             duration: 500,
    //             easing: Easing.out(Easing.exp),
    //         }, () => {
    //             runOnJS(wrapperHandleNext)(index)
    //             runOnJS(wrapperSetCorrectAnswer)("")
    //             runOnJS(wrapperSetShown)(false)
    //         })
    //     } else {
  
    //         incorrectBottomValue.value = withTiming(-(width * .4), {
    //             duration: 500,
    //             easing: Easing.out(Easing.exp),
    //         }, () => {
    //             runOnJS(wrapperHandleNext)(index)
    //             runOnJS(wrapperSetCorrectAnswer)("")
    //             runOnJS(wrapperSetShown)(false)
    //         })
  
    //     }
  
    // }, [incorrectBottomValue, correctBottomValue, handleNext, index, isCorrect])
  
    return (
      <FeedbackContext.Provider
        value={{ showFeedback, isCorrect, isShown, index }}
      >
        {children}
        <Animated.View
          style={[
            styles.container,
            { backgroundColor: theme.colors.green },
            correctAnimatedStyles,
          ]}
        >
          {correctSentence ? (
            <View>
              <RenderHTML
                source={{ html: correctSentence }}
                contentWidth={width - 20}
                tagsStyles={tagsStyles}
              />
            </View>
          ) : (
            <Text style={styles.text}>Kerja Bagus! Jawaban Anda Benar!</Text>
          )}
          {/* <Text style={styles.text}>Menunggu Peserta Lain...</Text> */}
          {/* <Button onPress={hideFeedback} icon="arrow-right" mode="contained" color={theme.colors.white} style={{ width: width * .8 }} contentStyle={{ flexDirection: "row-reverse", height: 50 }}>Lanjutkan</Button> */}
        </Animated.View>
        <Animated.View
          style={[
            styles.container,
            { backgroundColor: theme.colors.red },
            incorrectAnimatedStyles,
          ]}
        >
          {correctSentence ? (
            <View>
              <RenderHTML
                source={{ html: correctSentence }}
                contentWidth={width - 20}
                tagsStyles={tagsStyles}
              />
            </View>
          ) : (
            <Text style={styles.text}>
              Jawaban Yang Benar:{`\n`}{" "}
              {Array.isArray(correctAnswer)
                ? correctAnswer.join(" ")
                : correctAnswer}
            </Text>
          )}
          {/* <Text style={styles.text}>Menunggu Peserta Lain...</Text> */}
          {/* <Button onPress={hideFeedback} icon="arrow-right" mode="contained" color={theme.colors.white} style={{ width: width * .8 }} contentStyle={{ flexDirection: "row-reverse", height: 50 }}>Lanjutkan</Button> */}
        </Animated.View>
        <Animated.View style={styles.animation} pointerEvents="none">
          <LottieView
            loop={false}
            ref={(animation) => {
              correctAnimation.current = animation;
            }}
            source={require("../../assets/animations/correctmark.json")}
            style={{
              width: width,
              height: width,
              backgroundColor: "transparent",
            }}
          />
        </Animated.View>
      </FeedbackContext.Provider>
    );
  }
  
  // export default function FeedbackProvider({ children, handleNext }) {
  //     const correctBottomValue = useSharedValue(- (width * .4))
  //     const incorrectBottomValue = useSharedValue(- (width * .4))
  //     const [isCorrect, setIsCorrect] = useState(true);
  //     const [isShown, setShown] = useState(false);
  //     const [correctAnswer, setCorrectAnswer] = useState("");
  //     const [index, setIndex] = useState(0);
  //     const [correctSound, setCorrectSound] = useState();
  //     const [incorrectSound, setIncorrectSound] = useState();
  //     const { addPoin } = usePoin();
  //     const correctAnimation = useRef();
  
  //     async function playCorrectSound() {
  //         if (correctSound)
  //             return await correctSound.playAsync()
  
  //         const { sound } = await Audio.Sound.createAsync(require('../../assets/audio/correct.mp3'))
  
  //         setCorrectSound(sound);
  
  //         await sound.playAsync()
  //     }
  //     async function playIncorrectSound() {
  //         if (incorrectSound)
  //             return await incorrectSound.playAsync()
  
  //         const { sound } = await Audio.Sound.createAsync(require('../../assets/audio/incorrect.mp3'))
  
  //         setIncorrectSound(sound);
  
  //         await sound.playAsync()
  //     }
  
  //     // useEffect(() => {
  //     //     correctAnimation?.current?.play?.()
  //     // }, [])
  //     useEffect(() => {
  //         return correctSound ? () => {
  //             correctSound.unloadAsync();
  //         } : undefined;
  //     }, [correctSound])
  
  //     useEffect(() => {
  //         return incorrectSound ? () => {
  //             incorrectSound.unloadAsync();
  //         } : undefined;
  //     }, [incorrectSound])
  
  //     const correctAnimatedStyles = useAnimatedStyle(() => {
  
  //         return {
  //             bottom: correctBottomValue.value
  //         }
  //     })
  //     const incorrectAnimatedStyles = useAnimatedStyle(() => {
  
  //         return {
  //             bottom: incorrectBottomValue.value
  //         }
  //     })
  
  //     const wrapperSetShown = (newValue) => {
  //         setShown(newValue);
  //     }
  
  //     const showFeedback = useCallback(({ isCorrect, correctAnswer, index, poin = 0
  //     }) => {
  //         //console.log("showFeedback", isCorrect)
  //         setIsCorrect(isCorrect);
  //         setCorrectAnswer(correctAnswer);
  //         setIndex(index);
  //         setShown(true);
  //         if (isCorrect) {
  //             correctBottomValue.value = withTiming(0, {
  //                 duration: 500,
  //                 easing: Easing.out(Easing.exp),
  //             });//withSpring(0)
  //         } else {
  //             incorrectBottomValue.value = withTiming(0, {
  //                 duration: 500,
  //                 easing: Easing.out(Easing.exp),
  //             });
  //         }
  //         if (isCorrect) {
  //             playCorrectSound()
  //             correctAnimation?.current?.reset?.()
  //             correctAnimation?.current?.play?.()
  //             addPoin(poin)
  
  //         } else {
  //             playIncorrectSound()
  //         }
  
  //     }, [correctBottomValue, incorrectBottomValue, addPoin])
  //     const wrapperHandleNext = (index) => {
  //         // //console.log("called", index)
  //         correctAnimation?.current?.reset?.()
  //         handleNext(index)()
  //     }
  
  //     const wrapperSetCorrectAnswer = (newValue = "") => {
  //         setCorrectAnswer(newValue)
  //     }
  //     const hideFeedback = useCallback(() => {
  
  //         if (isCorrect) {
  //             correctBottomValue.value = withTiming(-(width * .4), {
  //                 duration: 500,
  //                 easing: Easing.out(Easing.exp),
  //             }, () => {
  //                 runOnJS(wrapperHandleNext)(index)
  //                 runOnJS(wrapperSetCorrectAnswer)("")
  //                 runOnJS(wrapperSetShown)(false)
  //             })
  //         } else {
  
  //             incorrectBottomValue.value = withTiming(-(width * .4), {
  //                 duration: 500,
  //                 easing: Easing.out(Easing.exp),
  //             }, () => {
  //                 runOnJS(wrapperHandleNext)(index)
  //                 runOnJS(wrapperSetCorrectAnswer)("")
  //                 runOnJS(wrapperSetShown)(false)
  //             })
  
  //         }
  
  //     }, [incorrectBottomValue, correctBottomValue, handleNext, index, isCorrect])
  
  //     return <FeedbackContext.Provider value={{ showFeedback, isCorrect, isShown, index }}>
  //         {children}
  //         <Animated.View style={[
  //             styles.container, { backgroundColor: theme.colors.green }, correctAnimatedStyles]}>
  
  //             <Text style={styles.text}>Kerja Bagus! Jawaban Anda Benar!</Text>
  //             {/* <Text style={styles.text}>Menunggu Peserta Lain...</Text> */}
  //             {/* <Button onPress={hideFeedback} icon="arrow-right" mode="contained" color={theme.colors.white} style={{ width: width * .8 }} contentStyle={{ flexDirection: "row-reverse", height: 50 }}>Lanjutkan</Button> */}
  //         </Animated.View>
  //         <Animated.View style={[
  //             styles.container, { backgroundColor: theme.colors.red }, incorrectAnimatedStyles]}>
  
  //             <Text style={styles.text}>Jawaban Yang Benar:{`\n`} {Array.isArray(correctAnswer) ? correctAnswer.join(" ") : correctAnswer}</Text>
  //             {/* <Text style={styles.text}>Menunggu Peserta Lain...</Text> */}
  //             {/* <Button onPress={hideFeedback} icon="arrow-right" mode="contained" color={theme.colors.white} style={{ width: width * .8 }} contentStyle={{ flexDirection: "row-reverse", height: 50 }}>Lanjutkan</Button> */}
  //         </Animated.View>
  //         <Animated.View style={styles.animation} pointerEvents="none">
  //             <LottieView
  //                 loop={false}
  //                 ref={animation => {
  //                     correctAnimation.current = animation
  //                 }}
  //                 source={require("../../assets/animations/correctmark.json")}
  //                 style={{
  //                     width: width,
  //                     height: width,
  //                     backgroundColor: "transparent"
  //                 }}
  //             />
  //         </Animated.View>
  
  //     </FeedbackContext.Provider>
  // }
  
  const { width } = Dimensions.get("window");
  
  const styles = StyleSheet.create({
    container: {
      position: "absolute",
      width,
      // backgroundColor: theme.colors.green,
      height: width * 0.6,
      justifyContent: "space-around",
      alignItems: "center",
      justifyContent: "center",
      padding: 10,
    },
    text: {
      fontSize: 20,
      color: theme.colors.white,
      textAlign: "center",
    },
    animation: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      justifyContent: "center",
      alignItems: "center",
    },
  });
  