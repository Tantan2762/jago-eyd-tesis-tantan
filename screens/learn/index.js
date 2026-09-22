import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import { Alert, Dimensions, SafeAreaView, StyleSheet, View } from 'react-native';

import { ProgressBar, Text } from 'react-native-paper';
import FocusAwareStatusBar from '../../components/FocusAwareStatusBar';
import theme from '../../config/theme';
import PagerView from 'react-native-pager-view';
import data from './data';

import RenderHtml from 'react-native-render-html';
import { useDimensions } from '@react-native-community/hooks';
import AHAContent from './aha';
import QuizContent from './quiz';
import FeedbackProvider from './feedback'
import SusunContent from './susun';
export default function LearnScreen() {
    const { window: { width, height } } = useDimensions();
    const navigation = useNavigation()
    const route = useRoute();
    const pagerViewRef = useRef();

    const [progress, setProgress] = useState(0)
    useEffect(() => {
        if (route.params?.item?.subtitle) {
            navigation.setOptions({ headerTitle: route.params?.item?.subtitle });
            setProgress(route.params?.item?.progress ?? 0)
        }
    }, [route, navigation])

    useEffect(() => {
        const beforeRemove = (e) => {
            // lakukan pengecekan

            e.preventDefault();

            Alert.alert(
                'Anda yakin akan keluar?',
                'Anda akan kehilangan kemajuan belajar pada sesi ini!',
                [
                    { text: "Tidak", style: 'cancel', onPress: () => { } },
                    {
                        text: 'Keluar',
                        style: 'destructive',
                        // If the user confirmed, then we dispatch the action we blocked earlier
                        // This will continue the action that had triggered the removal of the screen
                        onPress: () => navigation.dispatch(e.data.action),
                    },
                ]
            );
        }
        navigation.addListener("beforeRemove", beforeRemove)

        return () => {
            navigation.removeListener("beforeRemove", beforeRemove)
        }
    }, [navigation])

    const handleNext = useCallback((currentIndex) => () => {
        pagerViewRef?.current?.setPage(currentIndex + 1)
        // //console.log(currentIndex + 1, data.length)
        setProgress((currentIndex + 1) / data.length)
    }, [progress])
    // //console.log(progress)
    return <SafeAreaView style={styles.container}>
        <FocusAwareStatusBar
            animated
            translucent
            backgroundColor="transparent"
            style="dark" />
        {/* <View style={{ paddingTop: 8 }}> */}
        <FeedbackProvider handleNext={handleNext}>
            <PagerView ref={pagerViewRef}
                style={{ flex: 1 }}
                initialPage={0}
                scrollEnabled={false}

            >
                {
                    data.map((item, index) => {
                        // //console.log(item.content)
                        return <View key={index} style={styles.content}>
                            {item.type === "aha" &&
                                <AHAContent item={item} handleNext={handleNext(index)} />
                            }

                            {item.type === "quiz" &&
                                <QuizContent item={item} handleNext={handleNext(index)} index={index} />
                            }

                            {item.type === "susun" &&
                                <SusunContent item={item} handleNext={handleNext(index)} index={index} />
                            }

                        </View>
                    })
                }
                {/* <View key="1" style={styles.content}>
                <Text>First page</Text>
                <View></View>
            </View>
            <View key="2" style={styles.content}>
                <Text>Second page</Text>
            </View> */}
            </PagerView>
        </FeedbackProvider>
        {/* </View> */}
        <View style={styles.progressContainer} pointerEvents="none">
            <ProgressBar
                color={theme.colors.accent} progress={progress} style={styles.progress} />
        </View>

    </SafeAreaView>
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
    container: {
        flex: 1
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
    content: {
        padding: 10,
        justifyContent: "center",
        alignItems: "center"
    }
})