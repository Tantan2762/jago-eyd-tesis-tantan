import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView, StyleSheet, View, Dimensions } from "react-native";
import { ProgressBar } from "react-native-paper";

import { WebView } from "react-native-webview";
import { useNavigation, useRoute } from "@react-navigation/native";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
const INJECTED_JAVASCRIPT = `(function() {

    if(document.contentType === "application/json"){
        document.body.style = "color:white;"
        window.ReactNativeWebView.postMessage(document.querySelector("pre").innerText);
    }
})();`;

const INJECTED_JAVASCRIPT_BEFORE = `(function() {
    var styles = "pre { color: white;}"
    var styleSheet = document.createElement("style")
    styleSheet.type = "text/css"
    styleSheet.innerText = styles
    document.head.appendChild(styleSheet)
    
})();
`;
import * as SecureStore from "expo-secure-store";
import { useAuth } from "../../components/AuthProvider";

export default function WebViewScreen() {
  // react navigation hooks
  const navigation = useNavigation();
  const route = useRoute();
  const { isLoggedIn } = useAuth();
  // data context
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("Login - SSO ITB");

  useEffect(() => {
    navigation.setOptions({ title });
  }, [title]);

  // webview ref
  const webview = useRef();

  // useEffect(() => {
  //     if (webview.current) {
  //         webview.current.injectJavaScript(callPay())
  //     }
  // }, [])
  const window = Dimensions.get("window");

  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        barStyle={"dark-content"}
      />
      <WebView
        ref={webview}
        onLoadStart={(e) => {
          console.log(e);
          setLoading(true);
          // setTitle(e.title);
        }}
        onLoadEnd={(e) => {
          console.log(e);
          setLoading(false);
          // setTitle(e.title);
        }}
        // onLoad={(e) => {
        //     setLoading(false);
        //     setTitle(e.title);
        // }}
        // onLoadProgress={() => {
        //     setLoading(true)
        // }}

        injectedJavaScript={INJECTED_JAVASCRIPT}
        injectedJavaScriptBeforeContentLoaded={INJECTED_JAVASCRIPT_BEFORE}
        source={{ uri: route.params?.uri }}
        // onNavigationStateChange={(state) => {
        //     console.log(state.url)
        //     setTitle(state.title);
        // }}

        onMessage={async (event) => {
          try {
            const response = JSON.parse(event.nativeEvent.data);

            if (response?.access_token) {
              await SecureStore.setItemAsync("is_edunex", "1");
              await SecureStore.setItemAsync("access_token", response.access_token);

              if (isLoggedIn) {
                if (navigation.canGoBack()) {
                  navigation.goBack();
                  return;
                }
              }
            }

            navigation.navigate({
              name: "Login",
              params: {
                sso_data: response,
              },
              merge: true,
            });
          } catch (e) {
            console.log("Error parsing SSO data:", e);
          }
        }}
      />
      <View style={styles.progress}>
        <ProgressBar
          style={{ width: window.width }}
          indeterminate
          visible={loading}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    //paddingTop: Constants.statusBarHeight,
  },
  progress: {
    flex: 1,
    position: "absolute",
    left: 0,
    // top: Constants.statusBarHeight
  },
});
