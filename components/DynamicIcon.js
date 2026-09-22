import React from "react";
import { View } from "react-native";

function DynamicIcon(props) {
  return (
    <View
      style={[
        props.focused && {
          width: 48,
          height: 46,
          backgroundColor: "#E5DBFA",
          borderRadius: 8,
          borderWidth: 1,
          borderStyle: "solid",
          borderColor: "#814DE5",
          justifyContent: "center",
          alignItems: "center",
        },
      ]}
    >
      {props.icon}
    </View>
  );
}

export default DynamicIcon;
