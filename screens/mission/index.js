import React, { useState, useEffect, useMemo } from "react";
import {
  SafeAreaView,
  StyleSheet,
  SectionList,
  Dimensions,
  View,
  FlatList,
} from "react-native";
import { Text, ProgressBar } from "react-native-paper";
import theme from "../../config/theme";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Constants from "expo-constants";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolateColor,
} from "react-native-reanimated";
import { useDimensions } from "@react-native-community/hooks";
import numeral from "numeral";
import { progressCollection, userCollection } from "../../services/firebase";
import { useAuth } from "../../components/AuthProvider";
import { useDocumentData } from "react-firebase-hooks/firestore";
import Loading from "../../components/Loading";
import IconMissionHeader from "../../assets/dummy/kitty_4.svg";

const AnimatedSectionList = Animated.createAnimatedComponent(SectionList);

const ACHIEVEMENTS = [
  { id: "poin_1k", title: "Langkah Awal", desc: "Kumpulkan total 1.000 poin.", target: 1000, type: "poin", icon: "star-circle", tier: "bronze" },
  { id: "poin_10k", title: "Kutu Buku", desc: "Kumpulkan total 10.000 poin.", target: 10000, type: "poin", icon: "star-face", tier: "silver" },
  { id: "poin_50k", title: "Si Paling EYD", desc: "Kumpulkan total 50.000 poin.", target: 50000, type: "poin", icon: "crown", tier: "gold" },
  
  { id: "modul_1", title: "Pemanasan", desc: "Selesaikan 1 aktivitas pertama.", target: 1, type: "modul", icon: "book-open-page-variant", tier: "bronze" },
  { id: "modul_10", title: "Penjelajah Aksara", desc: "Selesaikan total 10 aktivitas.", target: 10, type: "modul", icon: "compass", tier: "silver" },
  { id: "modul_30", title: "Master Bahasa", desc: "Selesaikan total 30 aktivitas.", target: 30, type: "modul", icon: "school", tier: "gold" },

  { id: "waktu_60", title: "Mulai Fokus", desc: "Belajar selama 60 menit.", target: 60, type: "waktu", icon: "clock-fast", tier: "bronze" },
  { id: "waktu_300", title: "Rajin Pangkal Pandai", desc: "Belajar selama 300 menit.", target: 300, type: "waktu", icon: "clock-check", tier: "silver" },
  { id: "waktu_600", title: "Sobat Ambis", desc: "Belajar selama 600 menit.", target: 600, type: "waktu", icon: "fire", tier: "gold" },
  
  { id: "spesial_kawan", title: "Kawan Nongkrong", desc: "Bermain mode kompetisi sebanyak 3 kali.", target: 3, type: "kompetisi", icon: "account-group", tier: "special" },
  { id: "spesial_mata", title: "Mata Elang", desc: "Melaporkan soal yang mengandung galat.", target: 1, type: "report", icon: "eye", tier: "special" },
];

function Header({ totalUnlocked, totalAchievements }) {
  const progressPercent = totalAchievements > 0 ? (totalUnlocked / totalAchievements) : 0;
  
  return (
    <View style={styles.headerContainer}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20
        }}
      >
        <View style={{ alignSelf: "center", flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: "bold", color: theme.colors.white, lineHeight: 24 }}>
            Selesaikan misi dan kumpulkan gelarmu!
          </Text>
        </View>
        <View>
          <IconMissionHeader width={100} height={100} />
        </View>
      </View>
      
      {/* Global Progress Bar */}
      <View style={{ marginTop: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
          <Text style={{ color: "white", fontWeight: "bold", fontSize: 12 }}>
            {totalUnlocked} DARI {totalAchievements} PENCAPAIAN DIRAIH
          </Text>
          <Text style={{ color: "white", fontWeight: "bold", fontSize: 12 }}>
            {Math.round(progressPercent * 100)}%
          </Text>
        </View>
        <ProgressBar progress={progressPercent} color={theme.colors.accent} style={{ height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.3)" }} />
      </View>
    </View>
  );
}

function AchievementItem({ item }) {
  const isUnlocked = item.isUnlocked;
  const progressPercent = Math.min(item.current / item.target, 1);
  
  const getIconColor = (tier, unlocked) => {
    if (!unlocked) return "#888888";
    if (tier === "bronze") return "#CD7F32";
    if (tier === "silver") return "#9E9E9E"; // slightly darker silver for contrast
    if (tier === "gold") return "#FFB300";
    if (tier === "special") return theme.colors.primary;
    return theme.colors.primary;
  };

  const iconColor = getIconColor(item.tier, isUnlocked);
  const iconBgColor = isUnlocked ? `${iconColor}22` : "#CCCCCC";

  const formatDate = (dateObj) => {
    if (!dateObj) return "";
    const d = dateObj.toDate ? dateObj.toDate() : new Date(dateObj);
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  return (
    <View
      style={[
        styles.itemCard,
        {
          backgroundColor: isUnlocked ? theme.colors.white : "#E0E0E0",
          opacity: isUnlocked ? 1 : 0.85
        }
      ]}
    >
      <View style={[styles.iconContainer, { backgroundColor: iconBgColor }]}>
        <Icon 
          name={item.icon} 
          size={36} 
          color={iconColor} 
        />
      </View>
      
      <View style={styles.itemContent}>
        <Text style={[styles.itemTitle, { color: isUnlocked ? "#333" : "#555" }]}>
          {item.title}
        </Text>
        <Text style={styles.itemDesc}>
          {item.desc}
        </Text>
        
        {isUnlocked ? (
          <Text style={styles.unlockedText}>★ Diraih pada {formatDate(item.unlockedAt)}</Text>
        ) : (
          <View style={styles.progressContainer}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <ProgressBar progress={progressPercent} color={theme.colors.primary} style={styles.itemProgressBar} />
            </View>
            <Text style={styles.progressText}>
              {numeral(item.current).format("0,0")} / {numeral(item.target).format("0,0")}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

export default function MissionScreen() {
  const scrollY = useSharedValue(0);
  const { user } = useAuth();
  const { window: dimension } = useDimensions();
  
  // Ambil Data User
  const userDocRef = userCollection.doc(`${user?.user_id}`);
  const [myUserDoc, loadingMyUserDoc] = useDocumentData(userDocRef, { idField: "id" });
  
  // Ambil Data Progress
  const progressDocRef = progressCollection.doc(`${user?.user_id}`);
  const [myProgressDoc, loadingProgressDoc] = useDocumentData(progressDocRef, { idField: "id" });

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const achievementsStatus = useMemo(() => {
    if (!myUserDoc && !myProgressDoc) return [];

    const poin = myUserDoc?.total_poin || 0;
    const timeInMinutes = myUserDoc?.total_waktu_bermain ? Math.floor(myUserDoc.total_waktu_bermain / 60) : 0;
    
    let completedModules = 0;
    if (myProgressDoc?.progress) {
      for (const key in myProgressDoc.progress) {
        if (myProgressDoc.progress[key]?.done === true) {
          completedModules++;
        }
      }
    }
    
    const totalKompetisi = myUserDoc?.total_kompetisi || 0;
    const totalReport = myUserDoc?.total_report || 0;

    return ACHIEVEMENTS.map(ach => {
      let current = 0;
      if (ach.type === 'poin') current = poin;
      if (ach.type === 'waktu') current = timeInMinutes;
      if (ach.type === 'modul') current = completedModules;
      if (ach.type === 'kompetisi') current = totalKompetisi;
      if (ach.type === 'report') current = totalReport;
      
      const isUnlocked = current >= ach.target;
      let unlockedAt = myUserDoc?.achievements?.[ach.id]?.unlockedAt;
      
      // Temporary display date if it's unlocked but not yet saved in DB
      if (isUnlocked && !unlockedAt) {
        unlockedAt = new Date();
      }
      
      return {
        ...ach,
        current,
        isUnlocked,
        unlockedAt
      };
    });
  }, [myUserDoc, myProgressDoc]);

  // Efek Samping: Simpan tanggal tercapai ke database jika baru pertama kali diraih
  useEffect(() => {
    if (!myUserDoc || achievementsStatus.length === 0) return;
    
    let hasNew = false;
    const updates = {};
    
    achievementsStatus.forEach(ach => {
      if (ach.isUnlocked && (!myUserDoc.achievements || !myUserDoc.achievements[ach.id])) {
         updates[`achievements.${ach.id}.unlockedAt`] = new Date(); 
         hasNew = true;
      }
    });
    
    if (hasNew) {
      userDocRef.update(updates).catch(e => console.log("Gagal menyimpan pencapaian:", e));
    }
  }, [achievementsStatus, myUserDoc]);

  if (loadingMyUserDoc || loadingProgressDoc) {
    return <Loading />;
  }
  
  const unlocked = achievementsStatus.filter(a => a.isUnlocked);
  const locked = achievementsStatus.filter(a => !a.isUnlocked);

  const sections = [];
  if (unlocked.length > 0) {
    sections.push({ title: "Pencapaian", data: unlocked });
  }
  if (locked.length > 0) {
    sections.push({ title: "Pencapaian Terkunci", data: locked });
  }

  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="light"
      />
      <AnimatedSectionList
        ListHeaderComponent={<Header totalUnlocked={unlocked.length} totalAchievements={ACHIEVEMENTS.length} />}
        stickySectionHeadersEnabled={false}
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <AchievementItem item={item} />}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.sectionHeader}>{title}</Text>
        )}
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        contentContainerStyle={{ paddingBottom: 100 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  headerContainer: {
    backgroundColor: theme.colors.primary,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 25,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginBottom: 10,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#444",
    paddingHorizontal: 20,
    marginTop: 15,
    marginBottom: 10,
  },
  itemCard: {
    flexDirection: "row",
    padding: 15,
    marginHorizontal: 15,
    marginVertical: 6,
    borderRadius: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  itemContent: {
    flex: 1,
    justifyContent: "center",
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  itemDesc: {
    fontSize: 13,
    color: "#777",
    marginBottom: 8,
  },
  unlockedText: {
    fontSize: 12,
    fontWeight: "bold",
    color: theme.colors.accent,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  itemProgressBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "#D9D9D9",
  },
  progressText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#666",
  },
});
