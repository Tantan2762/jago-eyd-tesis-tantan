import { useNavigation } from "@react-navigation/native";
import React from "react";
import { useCollectionData } from "react-firebase-hooks/firestore";
import { Dimensions, FlatList, StyleSheet, View } from "react-native";
import { Button, FAB, IconButton, Text } from "react-native-paper";
import { useAuth } from "../../components/AuthProvider";
import ScreenLoading from "../../components/ScreenLoading";
import theme from "../../config/theme";
import { eventsCollection } from "../../services/firebase";

function Item({ item, navigation }) {
  return (
    <View style={[styles.item]}>
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Text numberOfLines={1} style={styles.itemTitle}>
          {item.name}
        </Text>
        <Text>{item.jumlah_soal} Soal</Text>
      </View>
      {
        <IconButton
          size={30}
          icon="play-circle-outline"
          color={theme.colors.primary}
          onPress={() => {
            navigation.navigate("EventPresent", { passcode: item.passcode });
          }}
        />
      }
      <IconButton
        size={30}
        icon="content-copy"
        color={theme.colors.primary}
        onPress={() => {
          navigation.navigate("EventForm", { mode: "create", initialData: item });
        }}
      />
      <IconButton
        size={30}
        icon="cog-outline"
        color={theme.colors.primary}
        onPress={() => {
          navigation.navigate("EventForm", { mode: "update", item });
        }}
      />
    </View>
  );
}

const CompetitionScreen = ({ props }) => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const username = user?.username || user?.email || "";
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
    <>
      <FlatList
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>
              Tantang komunitas Anda dengan kompetisi Jago EYD
            </Text>
            <Text style={[styles.text, { marginTop: 10 }]}>
              {events.length > 0
                ? `${events.length} kompetisi telah dibuat oleh Anda!`
                : "Anda belum membuat kompetisi!"}
            </Text>
            {/* <Text style={[styles.text, { marginTop: 10 }]}>
              {`${events} kompetisi telah dibuat oleh Anda!`
              }
            </Text> */}
          </View>
        }
        data={events}
        keyExtractor={(item) => item.passcode}
        renderItem={({ item }) => {
          return <Item item={item} navigation={navigation} />;
        }}
        
        ListEmptyComponent={
          <View style={{ paddingTop: width * 0.5, paddingHorizontal: 50 }}>
            <Button
              mode="outlined"
              icon="plus"
              onPress={() => {
                navigation.navigate("EventForm", { mode: "create" });
              }}
            >
              Buat Kompetisi Baru
            </Button>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 80 }}
      />

      <FAB
        style={styles.fab}
        icon="plus"
        onPress={() => {
          navigation.navigate("EventForm", {
            mode: "create",
          });
        }}
      />
    </>
  );
};

export default CompetitionScreen;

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
    padding: 12,
    borderRadius: 15,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.white,
    // justifyContent: "space-around",
    flexDirection: "row",
    alignItems: "center",
  },
  itemTitle: {
    fontSize: 18,
    flex: 1,
  },
  fab: {
    position: "absolute",
    margin: 16,
    right: 0,
    bottom: 0,
  },
});
