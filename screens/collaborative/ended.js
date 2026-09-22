import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import LottieView from 'lottie-react-native';
import { SafeAreaView, FlatList, View, StyleSheet, Dimensions, Platform, UIManager, LayoutAnimation,TouchableOpacity } from 'react-native';
import { List, Avatar, Text, Button } from 'react-native-paper';
import theme from '../../config/theme';
import FocusAwareStatusBar from '../../components/FocusAwareStatusBar';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Podium from './podium';


if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function LeaderboardAkhir({ participants, event, device_uuid, amIaParticipant, roomLB, thisParticipant }) {
    const navigation = useNavigation();
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState("Personal");

    //Personal
    const sum_pesan_terkirim = thisParticipant?.sum_pesan ?? 0;
    const sum_pesan_score = thisParticipant?.poin_aktif ?? 0;
    const sum_kuis_score = thisParticipant?.poin_kuis ?? 0;
    const sum_personal_peer = thisParticipant?.feedback_poin ?? 0;

    //Team
    const team_kuis_score = event?.poin_kuis ?? 0;
    const team_pesan_score = event?.poin_aktif ?? 0;
    const team_pesan_terkirim = event?.sum_pesan ?? 0;
    const sum_team_peer = event?.team_peerPoin ?? 0;
    
    
    console.log ('Personal',sum_pesan_terkirim,sum_pesan_score, sum_kuis_score,sum_personal_peer);
    console.log('team',team_kuis_score,team_pesan_score,team_pesan_terkirim,sum_team_peer);

    useEffect(() => {
        navigation.setOptions({ headerTitle: "Permainan Berakhir" })
    }, [navigation])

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
    }, [participants?.length])

    const sortedParticipants = participants?.sort((a, b) => {
        return b.total_nilai - a.total_nilai;
    }) ?? []

    const sortedTeams = roomLB?.sort((a,b) => {
        return b.total_nilai - a.total_nilai;
      }) ?? []

    const dataToRender = activeTab === "Personal" ? sortedParticipants : sortedTeams;

    return <SafeAreaView>
        <FocusAwareStatusBar
            animated
            translucent
            backgroundColor="transparent"
            style="dark" />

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
            ListHeaderComponent={<View style={styles.header}>
                <View style={{ width: width * .6 }}>
                    <Text style={styles.title}>{event.name}</Text>
                    <Text style={styles.text}>Peringkat dan perolehan poin final!</Text>
                    {/* {
                        amIaParticipant && (
                            <Text style={[styles.text, { marginTop: 10 }]}>
                                 Selamat, Anda peringkat ke-<Text style={{ fontWeight: "bold", fontSize: 16, color: theme.colors.accent }}>
                            {sortedParticipants.findIndex(participant => participant._id === `${event._id}:${device_uuid}`) + 1}
                                </Text>!
                            </Text>
                        )
                    } */}

                </View>
                <View >
                    <LottieView
                        loop={false}
                        autoPlay
                        // ref={animation => {
                        //     correctAnimation.current = animation
                        // }}
                        source={require("../../assets/animations/trophy.json")}
                        style={{
                            width: width * .3,
                            height: width * .3,
                            backgroundColor: "transparent"
                        }}
                    />
                </View>
            </View>
            }

            data={dataToRender}
            keyExtractor={item => item.id}
            renderItem={({ item, index }) => {
                const opacity = 1;// / 1 - (index / 10);
                
                return <View style={[{ opacity },
                    {
                        flexDirection: "row",
                        paddingHorizontal: 10,
                        alignItems: "center",
                        marginVertical: 5
                    }]}
                    >

                    <View style={{
                        justifyContent: "center",
                        alignItems: "center",
                        borderRadius: 50,
                        borderColor: theme.colors.accent,
                        borderWidth: 4, width: 45, height: 45
                    }}>
                        
                        <Text style={{ 
                            fontSize: 18, 
                            fontWeight: "bold", 
                            color: theme.colors.accent 
                            }}>
                            {index + 1}
                        </Text>
                    </View>
                    
                    <View style={{ 
                        flex: 1, 
                        justifyContent: "center", 
                        marginLeft: 20 
                        }}>
                        
                        <Text
                            style={{ fontSize: 18, }}
                        >
                            {item.name}
                        </Text>
                        
                        {activeTab=="Personal" && item.id === device_uuid && (<Text style={{ fontSize: 10, color: theme.colors.greyText }}>
                            Ini Anda!
                        </Text>
                        )}

                        {activeTab=="Team" && item.name === event?.name && (<Text style={{ fontSize: 10, color: theme.colors.greyText }}>
                            Ini tim Anda!
                        </Text>
                        )
                        }
                    </View>

                    <Button icon="star-circle" labelStyle={{ 
                        color: theme.colors.green}}>
                            {activeTab=="Team" && item.poin_tim}
                            {activeTab=="Personal" && item.total_nilai}
                    </Button>
                </View>
                // return <List.Item left={props => <Avatar.Text size={50} label={item.name[0]} style={{ backgroundColor: item.color }} />} title={item.name}
                //     description={item.id === device_uuid ? "Ini Anda!" : ""}
                //     right={props => <Button {...props} icon="star-circle" labelStyle={{ color: theme.colors.green }}>{item.poin ?? 0}</Button>}
                // />
            }}
        />

        <Podium first={dataToRender[0]?.name} second={dataToRender[1]?.name} third={dataToRender[2]?.name} />

    </SafeAreaView>
}

const { width } = Dimensions.get("window")
const styles = StyleSheet.create({
    header: {
        backgroundColor: theme.colors.primary,
        padding: 10,
        // paddingBottom: 0,
        flexDirection: "row",
        alignItems: "center"
    },
    title: {
        fontSize: 20,
        color: theme.colors.white
    },
    text: {
        color: theme.colors.white
    },
    podium: {
        position: "absolute",
        left: 0,
        top: 0,
        flex: 1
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

})