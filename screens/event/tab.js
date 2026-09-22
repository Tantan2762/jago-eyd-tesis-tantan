import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useLayoutEffect } from "react";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import FocusAwareStatusBar from "../../../components/FocuseAwareStatusBar";
import theme from "../../../config/theme";
import BelumBayar from "./belum-bayar";
import Dibatalkan from "./dibatalkan";
import Dikirim from "./dikirim";
import Diproses from "./diproses";
import Diterima from "./diterima";
import Selesai from "./selesai";
import SudahBayar from "./sudah-bayar";

const Tab = createMaterialTopTabNavigator();

export default function TransaksiListScreen() {
  const route = useRoute();
  const navigation = useNavigation();

  useLayoutEffect(() => {
    if (route.params?.title) {
      navigation.setOptions({ title: route.params?.title });
    }
  }, [route, navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        barStyle={"light-content"}
      />
      <Tab.Navigator
        lazy
        tabBarOptions={{
          style: { backgroundColor: theme.colors.white },
          inactiveColor: theme.colors.borderBold,
          activeColor: theme.colors.primary,
          tabStyle: { width: "auto", fontWeight: "bold" },
          scrollEnabled: true,
          indicatorStyle: { backgroundColor: theme.colors.primary },
          labelStyle: { textTransform: "capitalize", fontWeight: "bold" },
        }}
        screenOptions={({ route }) => ({
          tabBarLabel: ({ focused, color, size }) => {
            let iconName,
              label,
              badge = false;
            color = focused ? theme.colors.primary : color;

            switch (route.name) {
              case "BelumBayar":
                iconName = "clock-time-five";
                label = "Belum Bayar";
                break;
              case "MenungguKonfirmasi":
                iconName = "check-circle";
                label = "Menunggu Konfirmasi";
                badge = true;
                break;
              case "Diproses":
                iconName = "sync";
                label = "Diproses";
                break;
              case "Dikirim":
                iconName = "truck-delivery";
                label = "Dikirim";
                break;
              case "Diterima":
                iconName = "map-marker";
                label = "Diterima";
                badge = true;
                break;
              case "Selesai":
                iconName = "check";
                label = "Selesai";

                break;
              case "Dibatalkan":
                iconName = "close-circle-outline";
                label = "Dibatalkan";
                break;
              default:
                break;
            }

            return (
              <View style={styles.labelContainer}>
                <Icon name={iconName} size={25} color={color} />
                <Text style={{ color: focused ? theme.colors.primary : color }}>
                  {label}
                </Text>
                {/* {badge && (<Icon name="check-circle" size={15} color={theme.colors.badgeColor} style={styles.badge} />)} */}
              </View>
            );
          },
        })}
      >
        <Tab.Screen
          name="BelumBayar"
          initialParams={route.params}
          component={BelumBayar}
        />
        <Tab.Screen
          name="MenungguKonfirmasi"
          initialParams={route.params}
          component={SudahBayar}
        />
        <Tab.Screen
          name="Diproses"
          initialParams={route.params}
          component={Diproses}
        />
        <Tab.Screen
          name="Dikirim"
          initialParams={route.params}
          component={Dikirim}
        />
        <Tab.Screen
          name="Diterima"
          initialParams={route.params}
          component={Diterima}
        />
        <Tab.Screen
          name="Selesai"
          initialParams={route.params}
          component={Selesai}
        />
        <Tab.Screen
          name="Dibatalkan"
          initialParams={route.params}
          component={Dibatalkan}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
}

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
});
