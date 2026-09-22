import { StyleSheet, Text, View } from "react-native";
import React from "react";

const Activities = ({ icon, title, type }) => {
  return (
    <View style={styles.container}>
      <View style={styles.icon(type)}>{icon}</View>
      <Text style={styles.text(type)}>{title}</Text>
    </View>
  );
};

export default Activities;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    backgroundColor: "#ffffff",
    paddingVertical: 18,
    paddingHorizontal: 22,
    borderRadius: 12,
    gap: 16,
  },
  icon: (type) => ({
    alignSelf: "center",
    backgroundColor: type === "active" ? "#814DE5" : "#CCCCCC",
    padding: 8,
    borderRadius: 100,
    justifyContent: "center",
    alignItems: "center",
  }),
  text: (type) => ({
    width: "85%",
    fontSize: 16,
    color: type === "active" ? "#2C2C2C" : "#858494",
    fontWeight: "700",
    // fontFamily: "MPLUSRounded1c_700Bold",
    lineHeight: 22,
  }),
});
