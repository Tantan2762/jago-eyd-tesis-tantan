import React, { useRef } from 'react';
import { SafeAreaView, SectionList, StyleSheet, Text, View, FlatList, Dimensions, TouchableOpacity, Platform } from 'react-native';
import MainSwiper from './main-swiper';
import Constants from 'expo-constants';
import { useDimensions } from '@react-native-community/hooks';
import Animated, { useAnimatedStyle, useSharedValue, interpolateColor, useAnimatedScrollHandler } from 'react-native-reanimated';
import theme from '../../config/theme';
import { Button, ProgressBar } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import FocusAwareStatusBar from '../../components/FocusAwareStatusBar';
import manifest from '../../utils/manifest';

const sections = [
    {
        title: "Pemakaian Huruf",
        icon: "alphabetical",
        data: [{
            id: "pemakaian-huruf",
            list: [
                {
                    progress: .1,
                    subtitle: "Huruf Abjad"
                },
                {
                    subtitle: "Huruf Vokal"
                },
                {
                    subtitle: "Huruf Vokal"
                },
                {
                    subtitle: "Huruf Konsonan"
                },
                {
                    subtitle: "Huruf Diftong"
                },
                {
                    subtitle: "Gabungan Huruf Konsonan"
                },
                {
                    subtitle: "Huruf Kapital"
                },
                {
                    subtitle: "Huruf Miring"
                },
                {
                    subtitle: "Huruf Tebal"
                }
            ]
        }]
    },
    {
        title: "Penulisan Kata",
        icon: "pencil",
        data: [{
            id: "penulisan-kata",
            list: [
                {
                    subtitle: "Kata Dasar"
                },
                {
                    subtitle: "Kata Berimbuhan"
                },
                {
                    subtitle: "Bentuk Ulang"
                },
                {
                    subtitle: "Gabungan Kata"
                },
                {
                    subtitle: "Pemenggalan Kata"
                },
                {
                    subtitle: "Kata Depan"
                },
                {
                    subtitle: "Partikel"
                },
                {
                    subtitle: "Singkatan dan Akronim"
                },
                {
                    subtitle: "Angka dan Bilangan"
                },
                {
                    subtitle: "Kata Ganti"
                },
                {
                    subtitle: "Kata Sandang"
                }
            ]
        }]
    }

]

const AnimatedSectionList = Animated.createAnimatedComponent(SectionList);

function Item({ item, section, navigation }) {

    return <TouchableOpacity activeOpacity={.5} onPress={() => {
        navigation.navigate("Learn", { item })
    }} disabled={!item.progress}>
        <View style={[styles.item, !item.progress && { backgroundColor: theme.colors.grey, borderColor: theme.colors.grey }]}>
            <Icon name={"alphabetical"} size={18} color={!item.progress ? theme.colors.greyText : "#000000"} />
            <Text style={[styles.itemSubtitle, !item.progress && { color: theme.colors.greyText }]}>{item.subtitle}</Text>
            {item.progress ? <ProgressBar style={styles.progress} progress={item.progress} color={theme.colors.accent} /> : <View style={{ height: 8 }}></View>}
        </View>
    </TouchableOpacity>
}
export default function HomeScreen() {
    const scrollY = useSharedValue(0);
    const { window: dimension } = useDimensions();
    const navigation = useNavigation();
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.value = event.contentOffset.y;
        }
    });
    const animatedStyles = {}
    // const animatedStyles = {} useAnimatedStyle(() => {
    //     return {

    //         backgroundColor: interpolateColor(
    //             scrollY.value,
    //             [0, dimension.height * 0.35 - Constants.statusBarHeight],
    //             ['rgba(7, 59, 76, 0)', 'rgba(7, 59, 76, 1)']
    //         )
    //     }
    // })

    return <SafeAreaView style={[styles.container, Constants.platform === "android" && { paddingTop: Constants.statusBarHeight }]}>

        <FocusAwareStatusBar
            animated
            translucent
            backgroundColor="transparent"
            style={Platform.OS === "android" ? "light" : "dark"}
        />
        <AnimatedSectionList
            ListHeaderComponent={MainSwiper}
            sections={sections}
            keyExtractor={item => item.id}
            renderItem={({ item, section }) => {


                return <FlatList
                    numColumns={2}
                    data={item.list}
                    renderItem={({ item }) => <Item item={item} section={section} navigation={navigation} />}
                    keyExtractor={item => item.subtitle}
                    contentContainerStyle={{ alignItems: "center" }}
                    columnWrapperStyle={{ justifyContent: "space-between" }}
                />
            }}
            renderSectionHeader={({ section: { title } }) => (
                <Text style={styles.header}>{title}</Text>
            )}
            showsVerticalScrollIndicator={false}
            onScroll={scrollHandler}


        />

        <Animated.View
            style={[
                styles.fixedHeader,
                {
                    width: dimension.width
                }, animatedStyles]}>
            <View style={{ flex: 1, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>

                <Text
                    style={styles.title}
                >{manifest?.name}</Text>
                <Button icon="star-circle" labelStyle={{ color: theme.colors.white }}>100</Button>
            </View>
        </Animated.View>

    </SafeAreaView>
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
    container: {
        flex: 1
    },
    header: {
        fontSize: 20,
        padding: 10
    },
    fixedHeader: {
        position: "absolute",
        // flexDirection: "row",
        // height: 100,
        // padding: 8,
        paddingTop: Constants.statusBarHeight,
        paddingHorizontal: 10,
        paddingBottom: 5,
        backgroundColor: "white"
    },
    item: {
        width: width * .45,
        height: (width * .45) * .66,
        borderStyle: "solid",
        borderWidth: 1,
        margin: 10,
        padding: 10,
        borderRadius: 15,
        borderColor: theme.colors.greyDark,
        justifyContent: "space-around"
    },
    title: {
        fontSize: 20,
        color: theme.colors.white
    },
    itemSubtitle: {
        fontSize: 16
    },
    progress: {
        height: 8,
        backgroundColor: theme.colors.grey
    }
})