import React, { useRef } from "react";
import {
  SafeAreaView,
  SectionList,
  StyleSheet,
  Text,
  View,
  FlatList,
  Dimensions,
  TouchableOpacity,
  Platform,
} from "react-native";
import MainSwiper from "./main-swiper";
import Constants from "expo-constants";
import { useDimensions } from "@react-native-community/hooks";
// import Animated, { useAnimatedStyle, useSharedValue, interpolateColor, useAnimatedScrollHandler } from 'react-native-reanimated';
import theme from "../../config/theme";
import { Button, ProgressBar } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useNavigation } from "@react-navigation/native";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import manifest from "../../utils/manifest";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import { widthPercentageToDP as wp } from "react-native-responsive-screen";

const sections = [
  {
    title: "Belajar Ejaan Bahasa Indonesia ",
    icon: "alphabetical",
    data: [
      {
        id: "penulisan-unsur-serapan",
        list: [
          {
            progress: 1,
            subtitle: "Pemakaian Huruf",
            question_bank: "pemakaian-huruf.json",
          },
          {
            progress: 1,
            subtitle: "Penulisan Kata",
            question_bank: "penulisan-kata.json",
          },
          {
            progress: 1,
            subtitle: "Pemakaian Tanda Baca",
            question_bank: "pemakaian-tanda-baca.json",
          },
          {
            progress: 1,
            subtitle: "Penulisan Unsur Serapan",
            question_bank: "penulisan-unsur-serapan.json",
          },
        ],
      },
    ],
  },
];

// const AnimatedSectionList = Animated.createAnimatedComponent(SectionList);

function Item({ item, section, navigation }) {
  return (
    <TouchableOpacity
      activeOpacity={0.5}
      onPress={() => {
        navigation.navigate("SoloPlay", { question_bank: item.question_bank });
      }}
      disabled={!item.progress}
    >
      <View
        style={[
          styles.item,
          !item.progress && {
            backgroundColor: theme.colors.grey,
            borderColor: theme.colors.grey,
          },
        ]}
      >
        <Icon
          name={"alphabetical"}
          size={18}
          color={!item.progress ? theme.colors.greyText : "#000000"}
        />
        <Text
          style={[
            styles.itemSubtitle,
            !item.progress && { color: theme.colors.greyText },
          ]}
        >
          {item.subtitle}
        </Text>
        {/* {item.progress ? <ProgressBar style={styles.progress} progress={item.progress} color={theme.colors.accent} /> : <View style={{ height: 8 }}></View>} */}
      </View>
    </TouchableOpacity>
  );
}
export default function HomeScreen() {
  // const scrollY = useSharedValue(0);
  const { window: dimension } = useDimensions();
  const navigation = useNavigation();
  // const scrollHandler = useAnimatedScrollHandler({
  //     onScroll: (event) => {
  //         scrollY.value = event.contentOffset.y;
  //     }
  // });
  const animatedStyles = { backgroundColor: "rgba(7, 59, 76, 1)" };
  // const animatedStyles = {} useAnimatedStyle(() => {
  //     return {

  //         backgroundColor: interpolateColor(
  //             scrollY.value,
  //             [0, dimension.height * 0.35 - Constants.statusBarHeight],
  //             ['rgba(7, 59, 76, 0)', 'rgba(7, 59, 76, 1)']
  //         )
  //     }
  // })

  return (
    <SafeAreaView
      style={[
        styles.container,
        Constants.platform === "android" && {
          paddingTop: Constants.statusBarHeight,
        },
      ]}
    >
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style={Platform.OS === "android" ? "light" : "dark"}
      />
      <SectionList
        ListHeaderComponent={MainSwiper}
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item, section }) => {
          return (
            <FlatList
              numColumns={2}
              data={item.list}
              renderItem={({ item }) => (
                <Item item={item} section={section} navigation={navigation} />
              )}
              keyExtractor={(item) => item.subtitle}
              contentContainerStyle={{ alignItems: "center" }}
              columnWrapperStyle={{ justifyContent: "space-between" }}
            />
          );
        }}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.header}>{title}</Text>
        )}
        showsVerticalScrollIndicator={false}
        //onScroll={scrollHandler}
        contentContainerStyle={{ paddingTop: 10 }}
      />

      <View
        style={[
          styles.fixedHeader,
          {
            width: dimension.width,
          },
          animatedStyles,
        ]}
      >
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 10,
          }}
        >
          <Text style={styles.title}>{manifest?.name}</Text>
          {/* <Button icon="star-circle" labelStyle={{ color: theme.colors.white }}>100</Button> */}
        </View>
      </View>
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    fontSize: RFValue(20, standardScreenHeigh),
    padding: 10,
  },
  fixedHeader: {
    position: "absolute",
    // flexDirection: "row",
    // height: 100,
    // padding: 8,
    paddingTop: Constants.statusBarHeight,
    paddingHorizontal: 10,
    paddingBottom: 5,
    backgroundColor: "white",
  },
  item: {
    width: wp("45%"),
    height: RFValue(120, standardScreenHeigh),
    borderStyle: "solid",
    borderWidth: 2,
    margin: 10,
    padding: 10,
    borderRadius: 15,
    borderColor: theme.colors.greyDark,
    justifyContent: "space-around",
  },
  title: {
    fontSize: RFValue(20, standardScreenHeigh),
    color: theme.colors.white,
  },
  itemSubtitle: {
    fontSize: RFValue(16, standardScreenHeigh),
  },
  progress: {
    height: 8,
    backgroundColor: theme.colors.grey,
  },
});
