import { useNavigation } from "@react-navigation/native";
import React, {useState, useRef, useEffect} from "react";
import { useCollectionData,useDocumentData } from "react-firebase-hooks/firestore";
import { Dimensions, StyleSheet, View, FlatList, Alert, Modal} from "react-native";
import { Button, FAB, IconButton, Text } from "react-native-paper";

import theme from "../../config/theme";
import { useAuth } from "../../components/AuthProvider";
import ScreenLoading from "../../components/ScreenLoading";
import { collabCollection } from "../../services/firebase";
import MainSwiper from "../home/main-swiper";
import { TouchableOpacity } from "react-native";
import { colors } from "react-native-swiper-flatlist/src/themes";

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
        //item.status != "ended" &&
        <IconButton
          size={30}
          icon="play-circle-outline"
          color={theme.colors.primary}
          onPress={() => {
            navigation.navigate("Room Screen", { passcode: item.passcode,
            //LBName:item.LBName, 
            //jumlah_soal:item.jumlah_soal
            })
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

const CollaborativeListGroup = ({ props }) => {
  const navigation = useNavigation();
  const {
    user: { username }, user
  //  is_edunex,
  } = useAuth();

  // console.log(user);
  // console.log(username);
  const queryowned = collabCollection //query tim yang anda buat
    .where("created_by","==",username)
    .orderBy("created_at","desc");
  const [ownedGroup, loading, error] = useCollectionData(
    queryowned,
    {idField: "passcode",
    }
  );

//SEMENTARA AKTIF UNTUK MELAKUKAN PENGUJIAN KOLABORATIF
  const [visible, setVisible] = useState(false);
  // useEffect(() => {
  //   // Kondisi untuk menampilkan Modal
  //   if (ownedGroup?.length>=1) {
  //     setVisible(true);
  //   }
  // }, [ownedGroup]);
//SEMENTARA AKTIF UNTUK MELAKUKAN PENGUJIAN KOLABORATIF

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
              Bentuk tim dan selesaikan kuis bersama di JagoEYD
            </Text>

            <Text style={[styles.text, { marginTop: 10 }]}>
              {ownedGroup.length > 0
                ? `Anda telah membuat ${ownedGroup.length} tim kolaborasi`
                : "Anda belum membuat tim kolaborasi!"}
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

    <FAB
      style={styles.fab}
      icon="plus"
      onPress={() => {
        navigation.navigate("CreateCollab", {
          mode: "create",
        });
      }}
    />

    <FAB
      style={styles.fab2}
      icon="book-information-variant"
      onPress={() => {
        setVisible(true)
      }}
    />
    
    <Modal
      transparent={true}
      animationType="slide"
      style={styles.modalOverlay}
      visible={visible}
      onRequestClose={() => setVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalText}>
            Melakukan Kuis Kolaboratif
          </Text>
          <Text style={{color:theme.colors.white}}>
            1. Buat grup dengan tombol {"(+).\n"}
            {"("}Satu tim cukup membuat satu grup{")"}{"\n"}{"\n"}
            2. Tombol {"(>)"} untuk masuk permainan.{"\n"}{"\n"}
            3. Anggota tim dapat 'bergabung' dengan kode kelas.{"\n"}
          </Text>
          <TouchableOpacity onPress={() => setVisible(false)}>
            <Button
              mode="contained"
              style={{marginVertical:20, backgroundColor:theme.colors.red}}
            >
              Tutup
            </Button>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>     
  </> 
  );
};

export default CollaborativeListGroup;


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
    backgroundColor:theme.colors.green
  },
  buttonContent: {
    flexDirection: 'column', // Menyusun ikon di atas teks
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "80%",
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  modalText: {
    fontSize: 18,
    marginBottom: 20,
    textAlign: "center",
    color:'white',
    fontWeight:'bold'
  },
});

// export default CollaborativeScreen;


