import { StyleSheet, Text, View } from "react-native";
import React from "react";
import RenderHTML from "react-native-render-html";
import { widthPercentageToDP as wp } from "react-native-responsive-screen";
import Constants from "expo-constants";
const baseStyle = { marginVertical: 0 };
const systemFonts = [...Constants.systemFonts];
const tagStyles = {
  p: {
    fontSize: 14,
    color: "#ffffff",
    fontWeight: "400",
    lineHeight: 18,
  },
};
const Module = ({ icon, background, title, description }) => {
  return (
    <View style={styles.containerModul(background)}>
      <View style={styles.modul}>{icon}</View>

      <View style={styles.containerText}>
        <Text style={styles.textModul}>{title}</Text>
        <RenderHTML
          // contentWidth={Constants.statusBarHeight + hp("10%")}
          baseStyle={baseStyle}
          systemFonts={systemFonts}
          contentWidth={wp("100%")}
          source={{ html: description }}
          tagsStyles={tagStyles}
        />
      </View>
    </View>
  );
};

export default Module;

const styles = StyleSheet.create({
  containerModul: (background) => ({
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: background,
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 20,
    marginTop: 16,
    marginHorizontal: 10,
  }),
  modul: {
    alignSelf: "center",
  },
  containerText: {
    flex: 1,
    marginLeft: 12,
  },
  textModul: {
    fontSize: 18,
    color: "#ffffff",
    fontWeight: "700",
    // fontFamily: "MPLUSRounded1c_700Bold",
    lineHeight: 32,
  },
  textSubText: {
    fontSize: 14,
    color: "#ffffff",
    fontWeight: "400",
    // fontFamily: "MPLUSRounded1c_400Regular",
  },
});
