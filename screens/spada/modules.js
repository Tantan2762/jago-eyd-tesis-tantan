import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { useCollectionData } from "react-firebase-hooks/firestore";
import {
  FlatList,
  SafeAreaView,
  StyleSheet,
  View,
  Dimensions,
  SectionList,
  TouchableOpacity,
} from "react-native";
import { Button, IconButton, List, Text } from "react-native-paper";
import { useAuth } from "../../components/AuthProvider";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import ScreenLoading from "../../components/ScreenLoading";
import theme from "../../config/theme";
import api from "../../services/api";
// import { eventsCollection } from '../../services/firebase';

import Icon from "react-native-vector-icons/MaterialCommunityIcons";
// import groupBy from 'lodash/groupBy';

function Item({ item, navigation, course_name, course_status }) {
  return (
    <TouchableOpacity
      onPress={() => {
        navigation.navigate("ClassListKuis", {
          mode: "update",
          course_id: item.attributes?.course_id,
          module_id: item.id,
          name: item?.attributes?.name,
          course_name,
          module_name: item?.attributes?.name,
          course_status,
        });
      }}
    >
      <View style={[styles.item]}>
        <View style={{ margin: 10 }}>
          <Icon
            name="google-classroom"
            size={width * 0.1}
            color={theme.colors.primary}
          />
        </View>
        <View style={{ flex: 1, justifyContent: "center" }}>
          <Text numberOfLines={1} style={styles.itemTitle}>
            {item?.attributes?.name}
          </Text>
          <Text> Modul {item.attributes?.index}</Text>
        </View>
        {/* {<IconButton size={30} icon="play-circle-outline" color={theme.colors.primary}
            onPress={() => {
                navigation.navigate("EventPresent", { passcode: item.passcode })
            }}
        />} */}
        <IconButton size={30} icon="arrow-right" color={theme.colors.primary} />
      </View>
    </TouchableOpacity>
  );
}

export function getStatusText(status) {
  switch (status) {
    case "LECTURER":
      return "Dosen";
    default:
      return "Mahasiswa";
  }
}

export default function ClassModuleScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { username, user } = useAuth();
  // const query = eventsCollection.where("created_by", "==", username).orderBy("created_at", "desc")
  // const [events, loading, error] = useCollectionData(query, { idField: "passcode" });
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    async function fetchModules() {
      setLoading(true);

      try {
        const response = await api.get("course/modules", {
          params: {
            "filter[course_id][is]": route.params?.course_id,
            "page[limit]": "100",
          },
        });
        // console.log(response.data)

        // const groupByStatus = groupBy(response?.data?.data, (course) => {

        //     return course.attributes?.status ?? "unknown"
        // })

        // const sections = Object.entries(groupByStatus).map(([key, value]) => {

        //     return {
        //         title: key,
        //         data: value
        //     }
        // })
        setModules(
          response?.data?.data.sort((a, b) => {
            return a.attributes?.index - b.attributes?.index;
          })
        );
        setLoading(false);
      } catch (e) {
        setLoading(false);
        // console.log("", errore.message);
      }
    }
    fetchModules();
  }, [route.params?.course_id]);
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
      <FlatList
        // renderSectionHeader={({ section: { title, data } }) => (
        //     <Text style={styles.status}>{data.length} Kelas Sebagai {getStatusText(title)}</Text>
        // )}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>
              {modules.length} modul di kelas {route?.params?.name}
            </Text>
            {/* <Text style={[styles.text, { marginTop: 10 }]}>
                    {''}
                </Text> */}
          </View>
        }
        data={modules}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          return (
            <Item
              item={item}
              navigation={navigation}
              course_name={route?.params?.name}
              course_status={route?.params?.course_status}
            />
          );
        }}
        // ListEmptyComponent={<View style={{ paddingTop: width * .5, paddingHorizontal: 50 }}>
        //     <Button mode="outlined" icon="plus" onPress={() => {
        //         navigation.navigate("EventForm", { mode: "create" })
        //     }}>Buat Kompetisi Baru</Button>
        // </View>}
      />
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // justifyContent: "center",
    //alignItems: "center"
  },
  header: {
    backgroundColor: theme.colors.primary,
    padding: 10,
    marginBottom: 10,
    // paddingBottom: 0,
  },
  title: {
    fontSize: 20,
    color: theme.colors.white,
  },
  text: {
    color: theme.colors.white,
  },
  item: {
    // width: width * .45,
    height: width * 0.25,
    borderStyle: "solid",
    borderWidth: 1,
    marginHorizontal: 10,
    marginVertical: 5,
    padding: 8,
    borderRadius: 15,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.white,
    // justifyContent: "space-around",
    flexDirection: "row",
    alignItems: "center",
  },
  itemTitle: {
    fontSize: 18,
    // flex: 1
  },
  status: {
    fontSize: 18,
    padding: 10,
  },
});
