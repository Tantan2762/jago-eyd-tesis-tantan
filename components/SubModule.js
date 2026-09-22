import { StyleSheet, Text, View } from "react-native";
import React from "react";

const SubModule = ({ icon, title, background, progressText }) => {
  return (
    <View style={styles.container(background)}>
      <View style={styles.icon}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.text}>{title}</Text>
        {progressText ? (
          <Text style={styles.progressText}>{progressText}</Text>
        ) : null}
      </View>
    </View>
  );
};

export default SubModule;

const styles = StyleSheet.create({
  container: (background) => ({
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    backgroundColor: background,
    paddingVertical: 18,
    paddingHorizontal: 22,
    borderRadius: 12,
    gap: 16,
    marginHorizontal: 10,
    marginTop: 10,
    marginBottom: 5,
  }),
  icon: {
    alignSelf: "center",
    backgroundColor: "#ffffff",
    padding: 8,
    borderRadius: 100,
  },
  text: {
    width: "100%",
    fontSize: 16,
    color: "#ffffff",
    fontWeight: "700",
    lineHeight: 22,
  },
  progressText: {
    width: "100%",
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.8)",
    marginTop: 4,
    fontWeight: "600",
  },
});
