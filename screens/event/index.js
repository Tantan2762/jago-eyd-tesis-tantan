import { useNavigation, useRoute } from "@react-navigation/native";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import React, { useEffect, useRef, useLayoutEffect } from "react";
import { useState } from "react";
import { useCollectionData } from "react-firebase-hooks/firestore";
import {
  FlatList,
  SafeAreaView,
  StyleSheet,
  View,
  Dimensions,
} from "react-native";
import { Button, IconButton, List, Text, FAB } from "react-native-paper";
import { useAuth } from "../../components/AuthProvider";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import ScreenLoading from "../../components/ScreenLoading";
import theme from "../../config/theme";
import { eventsCollection } from "../../services/firebase";
import getQuizDB from "../../services/getQuizDB";
import CompetitionScreen from "./competition";
import Edunex from "../../images/edunex";
import EdunexCompetitionScreen from "./edunexcompetition";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import SpadaScreen from "../spada";

const Tab = createMaterialTopTabNavigator();

function EventScreenContent() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const username = user?.username || user?.email || "";
  const route = useRoute();
  const query = eventsCollection
    .where("created_by", "==", username)
    .where("is_spada", "==", false)
    .orderBy("created_at", "desc");
  const [events, loading, error] = useCollectionData(query, {
    idField: "passcode",
  });

  if (loading) {
    return <ScreenLoading />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />

      <Tab.Navigator //nav.bar bagian atas kompetitif (general/edunex)
        // lazy
        // tabBarOptions={{
        //   style: { backgroundColor: theme.colors.white },
        //   inactiveColor: theme.colors.borderBold,
        //   activeColor: theme.colors.primary,
        //   tabStyle: { fontWeight: "bold" },
        //   crollEnabled: true,
        //   indicatorStyle: { backgroundColor: theme.colors.primary },
        //   labelStyle: {
        //     textTransform: "capitalize",
        //     fontWeight: "bold",
        //   },
        // }}
        screenOptions={({ route }) => ({
          lazy: true,
          tabBarLabelStyle: {
            textTransform: "capitalize",
            fontWeight: "bold",
          },
          style: { backgroundColor: theme.colors.white },
          tabBarInactiveColor: theme.colors.borderBold,
          tabBarActiveColor: theme.colors.primary,
          tabBaruTabStyle: { fontWeight: "bold" },
          tabBarCrollEnabled: true,
          tabBarIndicatorStyle: { backgroundColor: theme.colors.primary },
          tabBarLabel: ({ focused, color, size }) => {
            let iconName,
              label,
              badge = false;
            color = focused ? theme.colors.primary : color;

            switch (route.name) {
              case "GeneralCompetition":
                iconName = "clock-time-five";
                label = "General";
                break;
              case "EdunexCompetition":
                iconName = "check-circle";
                label = "Edunex";
                badge = true;
                break;
              default:
                break;
            }

            return (
              <View style={styles.labelContainer}>
                {/* <Icon name={iconName} size={25} color={color} /> */}
                <Text
                  style={{
                    color: focused ? theme.colors.primary : color,
                    fontWeight: "bold",
                    fontSize: 16,
                  }}
                >
                  {label}
                </Text>
                {/* {badge && (<Icon name="check-circle" size={15} color={theme.colors.badgeColor} style={styles.badge} />)} */}
              </View>
            );
          },
        })}
      >
        <Tab.Screen
          name="GeneralCompetition"
          initialParams={route.params}
          component={CompetitionScreen}
        />
        <Tab.Screen
          name="EdunexCompetition"
          initialParams={route.params}
          component={SpadaScreen}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
}

//refresh 
export default function EventScreen() {
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Button
          icon="refresh"
          onPress={() => {
            setRefreshing(true);
            setTimeout(() => {
              setRefreshing(false);
            }, 500);
          }}
          labelStyle={{ textTransform: "none" }}
        >
          Refresh
        </Button>
      ),
    });
  }, [navigation]);

  if (refreshing) {
    return <ScreenLoading />;
  }

  return <EventScreenContent />;
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  labelContainer: {
    alignItems: "center",
  },
  badge: {
    position: "absolute",
    paddingLeft: 30,
    paddingTop: 10,
  },
  // container: {
  //   flex: 1,
  //   // justifyContent: "center",
  //   //alignItems: "center"
  // },
  // header: {
  //   backgroundColor: theme.colors.primary,
  //   padding: 10,
  //   // paddingBottom: 0,
  // },
  // title: {
  //   fontSize: 20,
  //   color: theme.colors.white,
  // },
  // text: {
  //   color: theme.colors.white,
  // },
  // item: {
  //   // width: width * .45,
  //   height: width * 0.25,
  //   borderStyle: "solid",
  //   borderWidth: 1,
  //   margin: 10,
  //   padding: 10,
  //   borderRadius: 15,
  //   borderColor: theme.colors.greyDark,
  //   // justifyContent: "space-around",
  //   flexDirection: "row",
  //   alignItems: "center",
  // },
  // itemTitle: {
  //   fontSize: 18,
  //   flex: 1,
  // },
  // fab: {
  //   position: "absolute",
  //   margin: 16,
  //   right: 0,
  //   bottom: 0,
  // },
});
