import React from "react";
import {
  NavigationContainer,
  useNavigation,
  useNavigationContainerRef,
} from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Alert, Platform } from "react-native";
import OnboardScreen from "./screens/onboarding";
import LandingScreen from "./screens/landing";
import HomeScreen from "./screens/home";
import theme from "./config/theme";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import LearnScreen from "./screens/learn";
import { IconButton } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import EventScreen from "./screens/event";
import AccountScreen from "./screens/account";
// import LeaderboardScreen from './screens/leaderboard';
import LoginScreen from "./screens/login";
import SoloPlayScreen from "./screens/solo-play";
import GuestScreen from "./screens/guest";
import Poin from "./components/Poin";
import { useAuth } from "./components/AuthProvider";
import PlayModeScreen from "./screens/play-mode";
import C1C6TestScreen from "./screens/test/C1C6TestScreen";
import RegistrationScreen from "./screens/login/registration";
import SettingScreen from "./screens/account/settings";
import MissionScreen from "./screens/mission";
import LeaderboardScreen from "./screens/leaderboard";
import MultiPlayScreen from "./screens/multi-play/index";
import EventFormScreen from "./screens/event/form";
import EventPresentScreen from "./screens/event/present";
import ReadDocumentScreen from "./screens/read-document";
import MateriScreen from "./screens/materi";
import PlayVideoScreen from "./screens/play-video";
import PlayQuizScreen from "./screens/play-quiz";
import SpadaScreen from "./screens/spada";
import ClassListKuisScreen from "./screens/spada/list";
import ClassModuleScreen from "./screens/spada/modules";
import QuestionListScreen from "./screens/event/questions";
import QuestionFormScreen from "./screens/event/question-form";
import LoginLandingScreen from "./screens/login/login-landing.js";
import PlayLoginScreen from "./screens/login/play-login";
import WebViewScreen from "./screens/webview";
import DynamicIcon from "./components/DynamicIcon";
import CollaborativeListGroup from './screens/collaborative/owned-group'; 
import MultiplayerMode from './screens/multi-mode/MultiplayerOption';
import RoomScreen from "./screens/collaborative/room-screen";
import CollaborativePlayScreen from "./screens/collaborative/index";
import CreateCollabGroup from "./screens/collaborative/create-group";
import ListAsMember from "./screens/collaborative/member-group";
import PeerFeedback from "./screens/collaborative/peer";

import HomeIcon from "./assets/icons/home_38x38.svg";
import ChestIcon from "./assets/icons/chest_38x38.svg";
import TrophyIcon from "./assets/icons/trophy_38x38.svg";
import ClassIcon from "./assets/icons/class_38x38.svg";
import ProfileIcon from "./assets/icons/profile_38x38.svg";
import TestScreen from "./screens/test";
import DDATestScreen from "./screens/test/DDATestScreen";
// import CreateGroup from "./screens/collaborative/buatTim";
import { navigationRef } from "./utils/NavigationService";
import Loading from "./components/Loading";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const alertForDisableMenu = (namaMenu) => { // untuk uji coba adaptive feedback
  Alert.alert("Mohon Maaf", `\"Menu ${namaMenu}\" belum siap diujicobakan. Sementara pengujian fokus pada fitur kolaboratif.`, [
    { text: "Oke", style: "cancel", onPress: () => {} }
  ]); 
}

function TabNavigator() {
  const navigation = useNavigation();
  const { isEdunex } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          // backgroundColor: "#F2F2F2",
          backgroundColor: "#FFFFFF",
          borderTopWidth: 1,
          elevation: 1,
          height: Platform.OS === "ios" ? 100 : 80,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.inactiveIcon,
      }}
    >
      <Tab.Screen //nav. Tab Home
        name="Home"
        options={{
          tabBarIcon: (props) => (
            // <Icon
            //   color={color}
            //   size={focused ? 40 : 30}
            //   name={focused ? "home" : "home-outline"}
            // />
            <DynamicIcon
              icon={<HomeIcon width={38} height={38} />}
              {...props}
            />
          ),
        }}
        component={HomeScreen}
      />

      <Tab.Screen //nav. tab mission
        name="Mission"
        options={{
          title: "Pencapaian",
          headerShown: true,
          headerStyle: {
            backgroundColor: theme.colors.primary,
          },
          headerTintColor: "#fff",
          tabBarIcon: (props) => (
            // <Icon
            //   color={color}
            //   size={focused ? 40 : 30}
            //   name={focused ? "account-group" : "account-group-outline"}
            // />
            <DynamicIcon
              icon={<ChestIcon width={38} height={38} />}
              {...props}
            />
          ),
          // headerRight: props => <IconButton {...props} onPress={() => {
          //     navigation.navigate("EventForm", { mode: "create" })
          // }} icon="plus" />,
          //headerLeft: props => <IconButton {...props} icon="account-group" />
        }}
        component={MissionScreen}
      />
      
      <Tab.Screen //nav. tab multiplayer
        name="Event"
        options={{
          title: "Kuis Bersama",
          headerShown: true,
          tabBarIcon: (props) => (
            // <Icon
            //   color={color}
            //   size={focused ? 40 : 30}
            //   name={focused ? "account-group" : "account-group-outline"}
            // />
            <DynamicIcon
              icon={<ClassIcon width={38} height={38} />}
              {...props}
            />
          ),
          // headerRight: props => <IconButton {...props} onPress={() => {
          //     navigation.navigate("EventForm", { mode: "create" })
          // }} icon="plus" />,
          //headerLeft: props => <IconButton {...props} icon="account-group" />
        }}
        //component={EventScreen}
        component={MultiplayerMode}

      />
      {/* <Tab.Screen
            name="Leaderboard"
            options={{

                tabBarIcon: ({ color }) => <Icon color={color} size={40} name="trophy-outline" />
            }}
            component={LeaderboardScreen} /> */}
      {/* <Tab.Screen
        name="Spada"
        options={{
          title: isEdunex ? "Edunex" : "SPADA DIKTI",
          headerShown: true,
          tabBarIcon: (props) => (
            <DynamicIcon
              icon={<TrophyIcon width={38} height={38} />}
              {...props}
            />
          ),
        }}
        component={SpadaScreen}
      /> */}
      <Tab.Screen //nav.tab leaderboard
        name="Leaderboard"
        options={{
          title: "Papan Skor",
          headerShown: false,
          //   tabBarIcon: (props) => (
          // <Icon
          //   color={color}
          //   size={focused ? 40 : 30}
          //   name={focused ? "account-group" : "account-group-outline"}
          // />
          //   ),
          // headerRight: props => <IconButton {...props} onPress={() => {
          //     navigation.navigate("EventForm", { mode: "create" })
          // }} icon="plus" />,
          tabBarIcon: (props) => (
            <DynamicIcon
              icon={<TrophyIcon width={38} height={38} />}
              {...props}
            />
          ),
        }}
        component={LeaderboardScreen}  
      />

      <Tab.Screen //nav.tab Account
        name="Account"
        options={{
          tabBarIcon: (props) => (
            // <Icon
            //   color={color}
            //   size={focused ? 40 : 30}
            //   name={focused ? "account" : "account-outline"}
            // />
            <DynamicIcon
              icon={<ProfileIcon width={38} height={38} />}
              {...props}
            />
          ),
        }}
        component={AccountScreen}     
      />
    </Tab.Navigator>
  );
}

export default function Navigator() {
  const { isLoggedIn, loading, isFirstTime } = useAuth();

  //const navigationRef = useNavigationContainerRef();
  const config = {
    screens: {
      PlayLogin: "play/:passcode",
    },
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <Loading />
      </SafeAreaView>
    );
  }
  const linking = {
    prefixes: ["https://*.kuis.us", "https://kuis.us"],
    config,
  };
  return (
    <SafeAreaProvider>
      <NavigationContainer linking={linking} ref={navigationRef}>
        <Stack.Navigator
          key={isLoggedIn ? "user-view" : "auth-view"}
          screenOptions={{ headerShown: false, headerBackTitleVisible: false }}
        >
          {!isLoggedIn && (
            <>
              {isFirstTime && (
                <Stack.Screen name="Onboarding" component={OnboardScreen} />
              )}
              <Stack.Screen name="Landing" component={LandingScreen} />
              <Stack.Screen 
                name="LoginLanding" 
                component={LoginLandingScreen}
                options={{
                  headerShown: true,
                  title: "Login Landing",
                  headerTitle: "",
                }} />
              <Stack.Screen 
                name="Login" 
                component={LoginScreen}
                options={{
                  headerShown: true,
                  title: "Login Edunex",
                  headerTitle: "",
                }} />
              <Stack.Screen 
              name="Registration" 
              component={RegistrationScreen}
              options={{
                headerShown: true,
                title: "Registrasi",
                headerTitle: "Registrasi",
              }} />
            </>
          )}
          {isLoggedIn && (
            <>
              <Stack.Screen 
                name="Tab"
                component={TabNavigator}
              />
    
              <Stack.Screen
                name="EventForm"
                component={EventFormScreen}
                options={{
                  headerShown: true,
                  title: "Buat Kompetisi",
                  headerTitle: "Buat Kompetisi",
                }}
              />

              <Stack.Screen
                name="EventPresent"
                component={EventPresentScreen}
                options={{
                  headerShown: true,
                  title: "Presentasi",
                  headerTitle: "Presentasi",
                }}
              />

              <Stack.Screen
                name="ClassListKuis"
                component={ClassListKuisScreen}
                options={{
                  headerShown: true,
                  title: "Daftar Kuis",
                  headerTitle: "Daftar Kuis",
                  // headerRight: props => <IconButton {...props} onPress={() => {
                  //     navigation.navigate("EventForm", { mode: "create", is_spada: true })
                  // }} icon="plus" />,
                }}
              />
              <Stack.Screen
                name="ClassListModules"
                component={ClassModuleScreen}
                options={{
                  headerShown: true,
                  title: "Daftar Modul",
                  headerTitle: "Daftar Modul",
                  // headerRight: props => <IconButton {...props} onPress={() => {
                  //     navigation.navigate("EventForm", { mode: "create", is_spada: true })
                  // }} icon="plus" />,
                }}
              />

              <Stack.Screen
                name="QuestionList"
                component={QuestionListScreen}
                options={{
                  headerShown: true,
                  title: "Daftar Soal",
                  headerTitle: "Daftar Soal",
                }}
              />

              <Stack.Screen
                name="QuestionForm"
                component={QuestionFormScreen}
                options={{
                  headerShown: true,
                  title: "Buat Soal",
                  headerTitle: "Buat Soal",
                }}
              />
              <Stack.Screen
                name="SettingScreen"
                component={SettingScreen}
                options={{
                  headerShown: true,
                  title: "Pengaturan",
                  headerStyle: {
                    backgroundColor: theme.colors.primary,
                  },
                  headerTintColor: "#fff",
                }}
              />
              <Stack.Screen
                name="ReadDocumentScreen"
                component={ReadDocumentScreen}
                options={({ route }) => ({
                  // MateriScreen punya header sendiri, jadi sembunyikan header Navigator
                  headerShown: !(route.params?.submoduleId || route.params?.id),
                  title: "Baca Dokumen",
                  headerStyle: {
                    backgroundColor: theme.colors.primary,
                  },
                  headerTintColor: "#fff",
                })}
              />
              <Stack.Screen
                name="MateriScreen"
                component={MateriScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="PlayVideoScreen"
                component={PlayVideoScreen}
                options={{
                  headerShown: true,
                  title: "Nonton Video",
                  headerStyle: {
                    backgroundColor: theme.colors.primary,
                  },
                  headerTintColor: "#fff",
                }}
              />
              <Stack.Screen
                name="PlayQuizScreen"
                component={PlayQuizScreen}
                options={{
                  headerShown: true,
                  title: "Latihan",
                  headerTitle: "Latihan",
                  headerLeft: (props) => (
                    <IconButton
                      {...props}
                      icon="close"
                      onPress={() => {
                        navigationRef.goBack();
                      }}
                    />
                  ),
                  headerRight: (props) => <Poin {...props} />,
                }}
              />
              <Stack.Screen
                name="TestScreen"
                component={TestScreen}
                options={{
                  headerShown: true,
                  title: "Tes",
                  headerTitle: "Tes",
                  headerLeft: (props) => (
                    <IconButton
                      {...props}
                      icon="close"
                      onPress={() => {
                        navigationRef.goBack();
                      }}
                    />
                  ),
                  headerRight: (props) => <Poin {...props} />,
                }}
              />

              {/* ── DDA Test Screen (sementara untuk riset) ── */}
              <Stack.Screen
                name="DDATest"
                component={DDATestScreen}
                options={{
                  headerShown: true,
                  title: "DDA Service Test",
                  headerStyle: { backgroundColor: '#0F1117' },
                  headerTintColor: '#F0F0FF',
                }}
              />

              {/* ── C1-C6 Feature Tester (sementara untuk dev) ── */}
              <Stack.Screen
                name="C1C6Test"
                component={C1C6TestScreen}
                options={{ headerShown: false }}
              />
            </>
          )}
          <Stack.Screen
            name="PlayMode"
            component={PlayModeScreen}
            options={{
              headerShown: true,
              headerTitle: "Pilih Mode",
              headerRight: (props) => <Poin {...props} />,
            }}
          />
          <Stack.Screen
            name="SoloPlay"
            component={SoloPlayScreen}
            options={{
              headerShown: true,
              title: "Permainan",
              headerTitle: "Permainan",
              headerLeft: (props) => (
                <IconButton
                  {...props}
                  icon="close"
                  onPress={() => {
                    navigationRef.goBack();
                  }}
                />
              ),
              headerRight: (props) => <Poin {...props} />,
            }}
          />

          <Stack.Screen
            name="GuestMode"
            component={GuestScreen}
            options={{
              headerShown: true,
              title: "GuestMode",
              headerTitle: "Masuk Sebagai Guest",
              headerLeft: (props) => (
                <IconButton
                  {...props}
                  icon="close"
                  onPress={() => {
                    navigationRef.goBack();
                  }}
                />
              ),
            }}
          />

          <Stack.Screen
            name="MultiPlay"
            component={MultiPlayScreen}
            options={{
              headerShown: true,
              title: "Permainan",
              headerTitle: "Permainan",
              headerLeft: (props) => (
                <IconButton
                  {...props}
                  icon="close"
                  onPress={() => {
                    navigationRef.goBack();
                  }}
                />
              ),
              headerRight: (props) => <Poin {...props} />,
            }}
          />


          <Stack.Screen
            name="Learn"
            component={LearnScreen}
            options={{
              headerShown: true,
              title: "Learn Aja",
              headerLeft: (props) => (
                <IconButton
                  {...props}
                  icon="close"
                  onPress={() => {
                    navigationRef.goBack();
                  }}
                />
              ),
            }}
          />

          <Stack.Screen 
            name="PlayLogin" 
            component={PlayLoginScreen} 
          />

          <Stack.Screen
            name="WebView"
            options={{ headerShown: true, title: "loading" }}
            component={WebViewScreen}
          />
          
          <Stack.Screen 
            name="Mode Kolaboratif" 
            component={CollaborativeListGroup}
            options={{
                  headerShown: true,
            }} 
          />
{/* 
          <Stack.Screen 
            name="Peer" 
            component={PeerFeedback}
            options={{
                  headerShown: true,
            }} 
          /> */}
          
          <Stack.Screen
            name="CollaborativeJoin"
            component={CollaborativePlayScreen}
            options={{
              headerShown: true,
              title: "Permainan",
              headerTitle: "Permainan",
              headerLeft: (props) => (
                <IconButton
                  {...props}
                  icon="close"
                  onPress={() => {
                    navigationRef.goBack();
                  }}
                />
              ),
              headerRight: (props) => <Poin {...props} />,
            }}
          /> 


          <Stack.Screen 
            name="Mode Kompetitif" 
            component={EventScreen} 
            options={{
                  headerShown: true,
            }}
          />
          
          {/* <Stack.Screen 
            name="Discussion" 
            component={QuestionDiscussionScreen} 
          /> */}

          <Stack.Screen
            name="CreateCollab" 
            component={CreateCollabGroup}
            options={{
                  headerShown: true,
                  title: "Buat Tim Kolaboratif",
                  headerTitle: "Buat Tim Kolaboratif",
            }}
          />
          
          <Stack.Screen
            name="Room Screen"
            component={RoomScreen}
            options={{
                  headerShown: true,
                  //title: "Ruang Tim",
                  headerTitle: "Ruang Tim",
            }}
          />

          <Stack.Screen
            name="ListAsMember" 
            component={ListAsMember}
            options={{
                  headerShown: true,
                  title: "Tim Kolaborasi",
                  headerTitle: "Tim Kolaborasi",
            }}
          />
    
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
