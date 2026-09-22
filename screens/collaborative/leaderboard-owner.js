import { NavigationContainer, useNavigation, useRoute } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import React, { useEffect, useState, useLayoutEffect } from "react";
import LottieView from "lottie-react-native";
import {
  Modal,
  SafeAreaView,
  FlatList,
  View,
  StyleSheet,
  Dimensions,
  Platform,
  UIManager,
  LayoutAnimation,
  TouchableOpacity,
  Image
} from "react-native";
import { Text, Button, HelperText } from "react-native-paper";
import theme from "../../config/theme";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function Leaderboard({
  participants,
  event,
  eventDocRef,
  device_uuid,
  amIaParticipant,
  thisParticipant,
  roomLB,
  //   quizDB,
}) {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("Personal");
  const [popupVisible, setPopupVisible] = useState(true);
  //console.log ("ini banyak team", roomLB);

  const session = thisParticipant?.session ?? {};
  const lastSession = session?.[`${event?.activeQuestionIndex}`] ?? {}; 
  const pesan_terkirim = lastSession?.pesan_terkirim ?? 0;
  const pesan_score = lastSession?.pesan_score ?? 0;

  //team
  const pesan_score_team = event?.poin_aktif ?? 0;
  const pesan_terkirim_team = event?.sum_pesan ?? 0;
  const sum_member = participants?.length ?? 1;
  const sessionCount = event?.activeQuestionIndex ?? 1

  const fuzzyPesanTerkirim = (pesan_terkirim) => {
    let kurang = 0, cukup = 0, baik = 0;
    // Fungsi keanggotaan untuk pesan_terkirim
    if (pesan_terkirim <= 3) {
      kurang = 1;
    } else if (pesan_terkirim > 3 && pesan_terkirim <= 5) {
      kurang = (5 - pesan_terkirim) / 2;
      cukup = (pesan_terkirim - 3) / 2;
    } else if (pesan_terkirim > 5 && pesan_terkirim <= 7) {
      cukup = (7 - pesan_terkirim) / 2;
      baik = (pesan_terkirim - 5) / 2;
    } else if (pesan_terkirim > 7) {
      baik = 1;
    }
    return { kurang, cukup, baik };
  };

  const fuzzyPesanScore = (pesan_score) => {
    let kurang = 0, cukup = 0, baik = 0;
    // Fungsi keanggotaan untuk pesan_score
    if (pesan_score < 30) {
      kurang = 1;
    } else if (pesan_score > 30 && pesan_score <= 45) {
      kurang = (45 - pesan_score) / 15;
      cukup = (pesan_score - 30) / 15;
    } else if (pesan_score > 45 && pesan_score <= 60) {
      cukup = (60 - pesan_score) / 15;
      baik = (pesan_score - 45) / 15;
    } else if (pesan_score > 60) {
      baik = 1;
    }
    return { kurang, cukup, baik };
  };
  
  const fuzzyPesanTerkirim_team = (pesan_terkirim) => {
    let kurang = 0, cukup = 0, baik = 0;
    // Fungsi keanggotaan untuk pesan_terkirim
    if (pesan_terkirim <= (3 * sum_member * sessionCount)) {
      kurang = 1;
    } else if (pesan_terkirim > (3 * sum_member * sessionCount) && pesan_terkirim <= (5 * sum_member * sessionCount)) {
      kurang = ((5 * sum_member * sessionCount) - pesan_terkirim) / ((5 * sum_member * sessionCount)-(3 * sum_member * sessionCount));
      cukup = (pesan_terkirim - (3 * sum_member * sessionCount)) / ((5 * sum_member * sessionCount)-(3 * sum_member * sessionCount));
    } else if (pesan_terkirim > (5 * sum_member * sessionCount) && pesan_terkirim <= (7 * sum_member * sessionCount)) {
      cukup = ((7  * sum_member * sessionCount) - pesan_terkirim) / ((7 * sum_member * sessionCount)-(5 * sum_member * sessionCount));
      baik = (pesan_terkirim - (5 * sum_member * sessionCount)) / ((7 * sum_member * sessionCount)-(5 * sum_member * sessionCount));
    } else if (pesan_terkirim > (7 * sum_member * sessionCount)) {
      baik = 1;
    }
    return { kurang, cukup, baik };
  };

  const fuzzyPesanScore_team = (pesan_score) => {
    let kurang = 0, cukup = 0, baik = 0;
    // Fungsi keanggotaan untuk pesan_score
    if (pesan_score < (30  * sum_member * sessionCount)) {
      kurang = 1;
    } else if (pesan_score > (30  * sum_member * sessionCount) && pesan_score <= (45 * sum_member * sessionCount)) {
      kurang = ((45 * sum_member * sessionCount) - pesan_score) / ((45 * sum_member * sessionCount)-(30 * sum_member * sessionCount));
      cukup = (pesan_score - (30 * sum_member * sessionCount)) / ((45 * sum_member * sessionCount)-(30 * sum_member * sessionCount));
    } else if (pesan_score > (45  * sum_member * sessionCount) && pesan_score <= (60 * sum_member * sessionCount)) {
      cukup = ((60 * sum_member * sessionCount) - pesan_score) / ((60 * sum_member * sessionCount)-(45 * sum_member * sessionCount));
      baik = (pesan_score - (45 * sum_member * sessionCount)) / ((60 * sum_member * sessionCount)-(45 * sum_member * sessionCount));
    } else if (pesan_score > (60 * sum_member * sessionCount)) {
      baik = 1;
    }
    return { kurang, cukup, baik };
  };

  // Inferensi fuzzy individu
  const inferensiFuzzy = (pesan_terkirim, pesan_score) => {
    const fuzzyPesanTerkirimResult = fuzzyPesanTerkirim(pesan_terkirim);
    const fuzzyPesanScoreResult = fuzzyPesanScore(pesan_score);

    const rendah = Math.max(
      Math.min(fuzzyPesanTerkirimResult.kurang, fuzzyPesanScoreResult.kurang)
    );

    const sedang = Math.max(
      Math.min(fuzzyPesanTerkirimResult.cukup, fuzzyPesanScoreResult.cukup),
      Math.min(fuzzyPesanTerkirimResult.kurang, fuzzyPesanScoreResult.baik),
      Math.min(fuzzyPesanTerkirimResult.baik, fuzzyPesanScoreResult.kurang)
    );

    const tinggi = Math.max(
      Math.min(fuzzyPesanTerkirimResult.baik, fuzzyPesanScoreResult.baik),
      Math.min(fuzzyPesanTerkirimResult.cukup, fuzzyPesanScoreResult.baik)
    );
    return { rendah, sedang, tinggi };
  };

  // Inferensi fuzzyteam
  const inferensiFuzzyTim = (pesan_terkirim, pesan_score) => {
    const fuzzyPesanTerkirimResult = fuzzyPesanTerkirim_team(pesan_terkirim);
    const fuzzyPesanScoreResult = fuzzyPesanScore_team(pesan_score);

    const rendah = Math.max(
      Math.min(fuzzyPesanTerkirimResult.kurang, fuzzyPesanScoreResult.kurang)
    );

    const sedang = Math.max(
      Math.min(fuzzyPesanTerkirimResult.cukup, fuzzyPesanScoreResult.cukup),
      Math.min(fuzzyPesanTerkirimResult.kurang, fuzzyPesanScoreResult.baik),
      Math.min(fuzzyPesanTerkirimResult.baik, fuzzyPesanScoreResult.kurang)
    );

    const tinggi = Math.max(
      Math.min(fuzzyPesanTerkirimResult.baik, fuzzyPesanScoreResult.baik),
      Math.min(fuzzyPesanTerkirimResult.cukup, fuzzyPesanScoreResult.baik)
    );
    return { rendah, sedang, tinggi };
  };

  //defuzzifikasi
  const defuzzifikasi = (outputFuzzy) => {
    const { rendah, sedang, tinggi } = outputFuzzy;
    const crispValue =
      (rendah * 25 + sedang * 50 + tinggi * 75) /
      (rendah + sedang + tinggi || 1);
    if (crispValue <= 35) return "Rendah";
    if (crispValue <= 60) return "Sedang";
    return "Tinggi";
  };

  //Masukkan nilai ke fungsi inferensi
  const inferensiIndividu = inferensiFuzzy(pesan_terkirim, pesan_score);
  const inferensiTim = inferensiFuzzyTim(pesan_terkirim_team, pesan_score_team);

  // Defuzzify hasil untuk mendapatkan output
  const result = defuzzifikasi(inferensiIndividu);
  const result_team = defuzzifikasi(inferensiTim);

  const handleOkPress = () => {
    setPopupVisible(false); // Modal akan ditutup
  };

  useEffect(() => {
    navigation.setOptions({ headerTitle: "Leaderboard" });
  }, [navigation]);

  useEffect(() => {
    LayoutAnimation.configureNext({
      duration: 250,
      update: {
        type: LayoutAnimation.Types.easeIn,
        springDamping: 0.7,
      },
    });
    LayoutAnimation.configureNext({
      duration: 500,
      create: {
        type: LayoutAnimation.Types.easeIn,
        property: LayoutAnimation.Properties.scaleXY,
        springDamping: 0.7,
      },
    });
  }, [participants?.length]);

  const sortedParticipants = participants?.sort((a, b) => {
    return b.total_nilai - a.total_nilai;
  });

  const sortedTeams = roomLB?.sort((a,b) => {
    return b.total_nilai - a.total_nilai;
  });

  // Menentukan data yang ditampilkan berdasarkan tab aktif
  const dataToRender = activeTab === "Personal" ? sortedParticipants : sortedTeams;

  const mulaiPermainan = async () => {
    setLoading(true);
    await eventDocRef.set(
      {
        status: "discuss",
        //status : "playing",
        activeQuestionIndex: activeQIndex + 1,
      },
      { merge: true }
    );
  };

  const akhiriPermainan = async () => {
    setLoading(true);
    await eventDocRef.set(
      {
        status: "peer",
      },
      { merge: true }
    );

    setLoading(false);
  };

  const activeQIndex = event?.activeQuestionIndex;

  const correctParticipants = sortedParticipants?.reduce((prev, curr) => {
    if (curr.answers?.[activeQIndex]?.isCorrect) {
      return prev + 1;
    }
    return prev;
  }, 0);
  const incorrectParticipants = sortedParticipants?.reduce((prev, curr) => {
    if (!curr.answers?.[activeQIndex]?.isCorrect) {
      return prev + 1;
    }
    return prev;
  }, 0);

  return (
    <SafeAreaView>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      
      <Modal transparent={true} visible={popupVisible} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
          {result=="Rendah" &&
              <View>
                <Text style={styles.modalText}>
                  Tingkat partisipasimu sangat rendah!
                </Text>
                <Image
                  source={require("../../assets/sad-icon.png")}
                  style={{height:100,width:100, alignSelf:'center', marginVertical:15}}
                />
                <Text style={{textAlign:'center', paddingVertical:15, color:theme.colors.white}}>
                  Ayo lebih aktif lagi pada sesi diskusi berikutnya.
                </Text>
              </View>
            }
            {result=="Sedang" &&
              <View>
                <Text style={styles.modalText}>
                  Tingkat partisipasimu cukup baik!
                </Text>
                <Image
                  source={require("../../assets/smiley-icon.png")}
                  style={{height:100,width:100, alignSelf:'center', marginVertical:15}}
                />
                <Text style={{textAlign:'center', paddingVertical:15, color:theme.colors.white}}>
                  Ayo tingkatkan lagi pada sesi diskusi berikutnya.
                </Text>
              </View>
            }
            {result=="Tinggi" &&
              <View>
                <Text style={styles.modalText}>
                  Tingkat partisipasimu sangat baik!
                </Text>
                <Image
                  source={require("../../assets/Good_icon.png")}
                  style={{height:100,width:100, alignSelf:'center', marginVertical:15}}
                />
                <Text style={{textAlign:'center', paddingVertical:15, color:theme.colors.white}}>
                  Terus pertahankan pada sesi diskusi berikutnya.
                </Text>
              </View>
            }
            <TouchableOpacity style={styles.button} onPress={handleOkPress}>
              <Text style={styles.buttonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === "Personal" && styles.activeTab,
          ]}
          onPress={() => setActiveTab("Personal")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "Personal" && styles.activeTabText,
            ]}
          >
            Personal
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "Team" && styles.activeTab]}
          onPress={() => setActiveTab("Team")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "Team" && styles.activeTabText,
            ]}
          >
            Tim
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ListHeaderComponentStyle={{ paddingBottom: 10 }}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <View style={[styles.header, { marginBottom: 10 }]}>
              <View style={{ width: width * 0.6 }}>
                <Text style={styles.title}>{event.name}</Text>

                {activeTab=="Personal" ?  <View>
                  <Text style={styles.text}>Poin individu anda</Text>
                  <View style={{flexDirection:'row'}}>
                    <HelperText style={styles.text}>Kuis : {thisParticipant?.poin_kuis}</HelperText>
                    <HelperText style={styles.text}> Partisipasi : {result}</HelperText>
                  </View>
                </View>
                :
                <View>
                  <Text style={styles.text}>Poin tim anda</Text>
                  <View style={{flexDirection:'row'}}>
                    <HelperText style={styles.text}>Kuis : {event.poin_kuis}</HelperText>
                    <HelperText style={styles.text}> Keaktifan : {result_team}</HelperText>
                  </View>
                </View>}
                {activeTab == "Personal" && <View>
                { amIaParticipant ? (
                    <>
                    <Text style={[styles.text, { marginTop: 10 }]}>
                      Anda peringkat{" "}
                      {dataToRender.findIndex(
                        (participant) => participant?.id === device_uuid
                        ) + 1}
                    </Text>
                    <HelperText style={{color:theme.colors.white, textAlign:'left'}}>
                      berdasarkan total poin individu.
                    </HelperText>
                    </>
                  ) : (
                   <> 
                    <Text style={[styles.text]}>
                      Total jawaban benar: {`${correctParticipants}`}
                    </Text>
                    
                    <Text style={[styles.text]}>
                      Total jawaban salah: {`${incorrectParticipants}`}
                    </Text>
                    </>
                  )
                }
                </View>
                }
                {activeTab=="Team" && <View>
                  <>
                    <Text style={[styles.text, { marginTop: 10 }]}>
                      Tim anda peringkat{" "}
                      {dataToRender.findIndex(
                        (team) => team?.name === event.name
                        ) + 1}
                    </Text>
                    <HelperText style={{color:theme.colors.white, textAlign:'left'}}>
                       berdasarkan total poin tim.
                    </HelperText>
                    </>
                </View>}

              </View>
              <View>
                <LottieView
                  loop={false}
                  autoPlay
                  source={require("../../assets/animations/trophy.json")}
                  style={{
                    width: width * 0.3,
                    height: width * 0.3,
                    backgroundColor: "transparent",
                  }}
                />
              </View>
            </View>
            {activeQIndex >= parseInt(event?.jumlah_soal) - 1 ? (
              <Button
                loading={loading}
                onPress={akhiriPermainan}
                icon={() => <Icon name="stop" size={24} />}
                mode="contained"
                color={theme.colors.accent}
                style={{ borderRadius: 0 }}
                labelStyle={{ fontSize: 18 }}
              >
                Akhiri Permainan
              </Button>
            ) : (
              <Button
                loading={loading}
                onPress={mulaiPermainan}
                icon={() => <Icon name="play" size={24} />}
                mode="contained"
                color={theme.colors.accent}
                style={{ borderRadius: 0 }}
                labelStyle={{ fontSize: 18 }}
              >
                Pertanyaan Berikutnya{" "}
              </Button>
            )}
          </View>
        }

        data={dataToRender}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => {
          const opacity = 1; // / 1 - (index / 10);
          return (
            <View
              style={[
                { opacity },
                {
                  flexDirection: "row",
                  paddingHorizontal: 10,
                  alignItems: "center",
                  marginVertical: 5,
                },
              ]}
            >
              <View
                style={{
                  justifyContent: "center",
                  alignItems: "center",
                  borderRadius: 50,
                  borderColor: theme.colors.accent,
                  borderWidth: 4,
                  width: 45,
                  height: 45,
                }}
              >
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "bold",
                    color: theme.colors.accent,
                  }}
                >
                  {index + 1}
                </Text>
              </View>

              <View style={{ flex: 1, justifyContent: "center", marginLeft: 20 }}>
              <Text style={{ fontSize: 18}}>
                {item.name}
              </Text>

              {item.id === device_uuid && (<Text style={{ fontSize: 10, color: theme.colors.greyText }}>
                  Ini Anda!
                </Text>
              )}

              {activeTab=="Team" && item.name === event?.name && (<Text style={{ fontSize: 10, color: theme.colors.greyText }}>
                   Ini tim Anda!
                </Text>
              )}

              </View>
              <Button
                icon="star-circle"
                labelStyle={{ color: theme.colors.green }}
              >
                {activeTab=="Team" && item.poin_tim}
                {activeTab=="Personal" && item.total_nilai}
              </Button>
            </View>
          );
          // return <List.Item
          //     left={props => <Avatar.Text size={50} label={item.name[0]} style={{ backgroundColor: item.color }} />}
          //     title={item.name}

          //     right={props => <Button {...props} icon="star-circle" labelStyle={{ color: theme.colors.green }}>{item.poin ?? 0}</Button>}
          // />
        }}
      />
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: theme.colors.primary,
  },
  header: {
    padding: 10,
    paddingBottom: 0,
    flexDirection: "row",
  },
  title: {
    fontWeight:'bold',
    fontSize: 20,
    color: theme.colors.white,
  },
  text: {
    color: theme.colors.white,
  },
   container: {
    flex: 1,
    backgroundColor: "#f4f4f4",
  },
  tabBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "white",
    //paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#ccc",
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
  },
  tabText: {
    color: "gray",
    fontSize: 16,
  },
  activeTab: {
    //borderBottomWidth: 2,
    //borderBottomColor: "blue",
    backgroundColor:theme.colors.primary,
    borderTopRightRadius:20,
    borderTopLeftRadius:20,

  },
  activeTabText: {
    color: theme.colors.accent,
    fontWeight: "bold",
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
    textAlign: "center",
    color:theme.colors.accent,
    fontWeight:'bold'
  },
  button: {
    backgroundColor:theme.colors.green,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
  },
  buttonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: "bold",
  },
});
