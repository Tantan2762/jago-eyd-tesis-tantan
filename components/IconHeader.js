import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
// import Popover from "react-native-popover-view";

const IconHeader = (props) => {
  return (
    <View>
      <TouchableOpacity>
        <View style={styles.icon}>
          <props.icon width={38} height={38} />
          <Text style={styles.text}>{props.title}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

export default IconHeader;

const styles = StyleSheet.create({
  icon: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
    marginLeft: 8,
  },
});
