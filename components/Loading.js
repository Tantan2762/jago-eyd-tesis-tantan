import React from 'react';

import LottieView from 'lottie-react-native';
import { View } from 'react-native';



export default function Loading() {

    return <View style={{ justifyContent: "center", alignItems: "center", flex: 1 }}><LottieView
        autoPlay
        loop
        source={require("../assets/animations/loader.json")}
        style={{
            width: 100,
            height: 100,
            backgroundColor: "transparent"
        }}
    />
    </View>
}