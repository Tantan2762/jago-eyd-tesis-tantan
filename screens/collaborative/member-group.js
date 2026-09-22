import { useNavigation } from "@react-navigation/native";
import React from "react";
import { useCollectionData } from "react-firebase-hooks/firestore";
import { Dimensions, StyleSheet, View, FlatList} from "react-native";
import { Button, FAB, IconButton, Text } from "react-native-paper";

import theme from "../../config/theme";
import { useAuth } from "../../components/AuthProvider";
import ScreenLoading from "../../components/ScreenLoading";
import { collabCollection } from "../../services/firebase";
import MainSwiper from "../home/main-swiper";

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
            navigation.navigate("Room Screen", { passcode: item.passcode });
          }}
        />
      }

      <IconButton
        size={30}
        icon="cog-outline"
        color={theme.colors.primary}
        onPress={() => {
          navigation.navigate("CreateCollab", { mode: "update", item });
        }}
      />
    </View>
  );
}

const ListAsMember = ({ props }) => {
  const navigation = useNavigation();
  const {
    user: { username }, user
  //  is_edunex,
  } = useAuth();

  const queryowned = collabCollection //query tim yang anda buat
    .where("created_by","==",username)
    .orderBy("created_at","desc");
  const [ownedGroup, loading, error] = useCollectionData(
    queryowned,
    {idField: "passcode",
    }
  );

  
  if (loading) {
    return <ScreenLoading />;
  }
  if (error) {
    return (
      console.log(error.message)
    )
  };
  return (
    <>
      <FlatList
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>
              Bergabung kembali dengan tim kolaborasi yang telah anda ikuti
            </Text>

            <Text style={[styles.text, { marginTop: 10 }]}>
              {ownedGroup.length > 0
                ? `Anda telah terdaftar dalam ${ownedGroup.length} tim kolaborasi`
                : "Anda belum terdaftar di tim kolaborasi!"}
            </Text>
          </View>
        }

        data={ownedGroup}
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
                navigation.navigate("CreateCollab", { mode: "create" });
              }}
            >
              Buat Tim Baru
            </Button>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 80 }}
      />     
  </> 
  );
};

export default ListAsMember;


const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    flex: 1,
    //justifyContent: "center",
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
    bottom: 10,
  },
  fab2: {
    position: "absolute",
    margin: 16,
    right: 0,
    bottom: 80,
  },
  // content: {
  //   padding: 16,
  // },
  // description: {
  //   fontSize: 16,
  //   marginBottom: 16,
  // },
});

// export default CollaborativeScreen;


