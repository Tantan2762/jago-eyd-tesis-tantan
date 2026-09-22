import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import FocusAwareStatusBar from './FocusAwareStatusBar';
import Loading from './Loading';



export default function ScreenLoading() {

    return <SafeAreaView style={styles.container}>
        <FocusAwareStatusBar
            animated
            translucent
            backgroundColor="transparent"
            style="dark" />
        <Loading />
    </SafeAreaView>
}

const styles = StyleSheet.create({
    container: {

        flex: 1,
        justifyContent: "center",
        alignItems: "center",

    }
})