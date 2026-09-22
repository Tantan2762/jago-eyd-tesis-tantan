import { useNavigation, useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useEffect, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  View,
  Dimensions,
  SectionList,
  TouchableOpacity,
  Image,
  ScrollView,
  Text,
} from "react-native";
import { useAuth } from "../../components/AuthProvider";
import FocusAwareStatusBar from "../../components/FocusAwareStatusBar";
import ScreenLoading from "../../components/ScreenLoading";
import theme from "../../config/theme";
import api from "../../services/api";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import groupBy from "lodash/groupBy";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import EdunexReal from "../../images/edunex-real";

function Item({ item, navigation }) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => {
        navigation.navigate("ClassListModules", {
          mode: "update",
          course_id: item.id,
          name: `${item?.attributes?.class_name} ${item?.attributes?.name}`,
          course_status: item.attributes?.status,
        });
      }}
    >
      <View style={styles.item}>
        <View style={styles.itemImageContainer}>
          {item.attributes?.thumbnail ? (
            <Image
              resizeMethod="resize"
              resizeMode="cover"
              source={{
                uri: item.attributes?.thumbnail,
              }}
              style={styles.itemImage}
            />
          ) : (
            <Icon
              name="google-classroom"
              size={RFValue(44, standardScreenHeigh)}
              color={theme.colors.primary}
            />
          )}
        </View>
        <View style={styles.itemInfo}>
          <Text numberOfLines={1} style={styles.itemTitle}>
            {item?.attributes?.class_name} {item?.attributes?.name}
          </Text>
          <Text style={styles.itemSubtitle}>
            {item.attributes?.total_student || 0} Mahasiswa
          </Text>
        </View>
        <View style={styles.arrowContainer}>
          <Icon name="chevron-right" size={24} color={theme.colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function getStatusText(status) {
  switch (status) {
    case "LECTURER":
      return "Dosen";
    case "ASSISTANT":
      return "Asisten Dosen";
    default:
      return "Mahasiswa";
  }
}

export default function SpadaScreen() {
  const navigation = useNavigation();
  const { user, is_edunex } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      headerTitle: is_edunex ? "Edunex" : "SPADA DIKTI",
    });
  }, [navigation, is_edunex]);

  const fetchCourses = useCallback(async (mode = "init") => {
    const token = await SecureStore.getItemAsync("access_token");
    if (!token) {
      setIsUnauthorized(true);
      setCourses([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (mode === "init") setLoading(true);
    else setRefreshing(true);

    try {
      const response = await api.get("course/courses", {
        params: {
          "filter[is_open][is]": "0",
          "filter[is_public][is]": "0",
          "filter[is_active][is]": "1",
          "page[limit]": "100",
        },
      });

      const groupByStatus = groupBy(response?.data?.data, (course) => {
        return course.attributes?.status ?? "unknown";
      });

      const sections = Object.entries(groupByStatus).map(([key, value]) => {
        return {
          title: key,
          data: value,
        };
      });
      setCourses(sections);
      setIsUnauthorized(false);
    } catch (e) {
      console.log("error fetching courses:", e?.message);
      if (e?.response?.status === 401 || !token) {
        setIsUnauthorized(true);
        setCourses([]);
      }
    } finally {
      if (mode === "init") setLoading(false);
      else setRefreshing(false);
    }
  }, []);

  // Refresh courses when screen gains focus
  useFocusEffect(
    useCallback(() => {
      fetchCourses("refresh");
    }, [fetchCourses])
  );

  const handleSSOLogin = () => {
    navigation.navigate("WebView", {
      uri:
        Constants.expoConfig?.extra?.ssoEdunexURL ||
        "https://sso-dev-edunex.itb.ac.id/?redirect=false",
    });
  };

  if (loading) {
    return <ScreenLoading />;
  }

  // State: Unauthorized / Not logged in to Edunex
  if (isUnauthorized) {
    return (
      <SafeAreaView style={styles.container}>
        <FocusAwareStatusBar
          animated
          translucent
          backgroundColor="transparent"
          style="dark"
        />
        <ScrollView
          contentContainerStyle={styles.unauthScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.unauthCard}>
            <View style={styles.edunexLogoBox}>
              <EdunexReal width={64} height={64} />
            </View>

            <View style={styles.badgeContainer}>
              <Icon name="link-variant-off" size={15} color={theme.colors.accent} />
              <Text style={styles.badgeText}>Belum Terhubung</Text>
            </View>

            <Text style={styles.unauthTitle}>Kamu belum login Edunex</Text>
            <Text style={styles.unauthDesc}>
              Hubungkan akun SSO ITB Anda untuk mengakses daftar kelas, modul perkuliahan, dan kuis terintegrasi di Edunex.
            </Text>

            <View style={styles.actionButtonGroup}>
              {/* <TouchableOpacity
                activeOpacity={0.8}
                style={styles.primaryAuthBtn}
                onPress={handleSSOLogin}
              >
                <Icon name="school-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.btnLabel}>Masuk dengan Akun SSO ITB</Text>
                <Icon name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
              </TouchableOpacity> */}
              <View style={[styles.primaryAuthBtn, { backgroundColor: '#A0AEC0' }]}>
                <Icon name="school-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.btnLabel}>Login Edunex Dinonaktifkan</Text>
                <Icon name="cancel" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
              </View>
            </View>

            <View style={styles.unauthFooter}>
              <Icon name="shield-check-outline" size={16} color="#718096" />
              <Text style={styles.unauthFooterText}>
                Akun Edunex terintegrasi dengan portal SSO ITB resmi
              </Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // State: Authorized (Class list available)
  return (
    <SafeAreaView style={styles.container}>
      <FocusAwareStatusBar
        animated
        translucent
        backgroundColor="transparent"
        style="dark"
      />
      <SectionList
        refreshing={refreshing}
        onRefresh={() => {
          fetchCourses("refresh");
        }}
        renderSectionHeader={({ section: { title, data } }) => (
          <Text style={styles.status}>
            {data.length} Kelas Sebagai {getStatusText(title)}
          </Text>
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <Text style={styles.title}>
                {user?.level === "LECTURER" ? "Buat" : "Mainkan"} kuis untuk kelas di Edunex
              </Text>
            </View>
          </View>
        }
        sections={courses}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          return <Item item={item} navigation={navigation} />;
        }}
        ListEmptyComponent={
          <View style={styles.emptyList}>
            <Icon name="book-open-page-variant" size={48} color="#A0AEC0" />
            <Text style={styles.emptyText}>Tidak ada kelas yang ditemukan di Edunex.</Text>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.retryBtn}
              onPress={() => fetchCourses("refresh")}
            >
              <Icon name="refresh" size={18} color={theme.colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.retryBtnText}>Muat Ulang</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7FAFC",
  },
  header: {
    backgroundColor: theme.colors.primary,
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: RFValue(17, standardScreenHeigh),
    fontWeight: "bold",
    color: theme.colors.white,
    flex: 1,
  },
  status: {
    fontSize: RFValue(15, standardScreenHeigh),
    fontWeight: "600",
    paddingVertical: 10,
    paddingHorizontal: 16,
    color: theme.colors.greyDark,
    backgroundColor: "#EDF2F7",
  },
  item: {
    backgroundColor: theme.colors.white,
    marginHorizontal: 14,
    marginVertical: 6,
    padding: 12,
    borderRadius: 14,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  itemImageContainer: {
    marginRight: 12,
  },
  itemImage: {
    width: RFValue(46, standardScreenHeigh),
    height: RFValue(46, standardScreenHeigh),
    borderRadius: 8,
  },
  itemInfo: {
    flex: 1,
    justifyContent: "center",
  },
  itemTitle: {
    fontSize: RFValue(15, standardScreenHeigh),
    fontWeight: "bold",
    color: "#2D3748",
    marginBottom: 4,
  },
  itemSubtitle: {
    fontSize: RFValue(13, standardScreenHeigh),
    color: "#718096",
  },
  arrowContainer: {
    padding: 4,
  },
  emptyList: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 15,
    color: "#718096",
    marginTop: 12,
    textAlign: "center",
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
  },
  retryBtnText: {
    color: theme.colors.primary,
    fontWeight: "bold",
    fontSize: 14,
  },

  // Unauthorized screen styles
  unauthScroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  unauthCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: "#EDF2F7",
  },
  edunexLogoBox: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#F7FAFC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 10,
  },
  badgeContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF5F5",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#FED7D7",
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.accent,
    marginLeft: 6,
  },
  unauthTitle: {
    fontSize: RFValue(19, standardScreenHeigh),
    fontWeight: "bold",
    color: "#1A202C",
    textAlign: "center",
    marginBottom: 8,
  },
  unauthDesc: {
    fontSize: RFValue(13, standardScreenHeigh),
    color: "#718096",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 10,
  },
  actionButtonGroup: {
    width: "100%",
  },
  primaryAuthBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
    borderRadius: 12,
    height: 50,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  btnLabel: {
    fontSize: RFValue(14, standardScreenHeigh),
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  unauthFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#EDF2F7",
  },
  unauthFooterText: {
    fontSize: 12,
    color: "#718096",
    marginLeft: 6,
  },
});
