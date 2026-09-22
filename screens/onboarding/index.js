import React, { useRef } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from "react-native";

import AppIntroSlider from 'react-native-app-intro-slider';
import theme from "../../config/theme";
import { useNavigation } from "@react-navigation/native";

import { useAuth } from "../../components/AuthProvider";

const onDone = async () => {
    // 1. Simpan permanen di HP
    await SecureStore.setItemAsync("has_seen_onboarding", "true");
    
    // 2. Ubah state global agar Navigator langsung berpindah ke Landing
    setIsFirstTime(false); 
};

const slides = [
    {
        key: 'one', 
        title: 'Selamat Datang di Jago Bahasa',
        text: 'Aplikasi pembelajaran ejaan bahasa Indonesia.',

        image: require("../../assets/icons/IconEjaan.png"),
    },
    {
        key: 'two',
        title: 'Fitur Interaktif',
        text: 'Nikmati berbagai fitur interaktif yang membantu Anda belajar.',
        image: require("../../assets/icons/IconEjaan.png"),
    }
];

export default function OnboardScreen() {
    const navigation = useNavigation();
    const sliderRef = useRef(null);

    const { setIsFirstTime } = useAuth();

    const onDone = () => {
        navigation.replace('Landing');
    };

    const handleNext = (index) => {
        if (index < slides.length - 1) {
            sliderRef.current?.goToSlide(index + 1, true);
        } else {
            onDone();
        }
    };

    return (
        <View style={{ flex: 1, backgroundColor: 'white' }}>
            <AppIntroSlider
                ref={sliderRef}
                data={slides}
                showNextButton={false}
                showDoneButton={false}
                renderItem={({ item, index }) => (
                    <View style={styles.slide}>
                        <Image source={item.image} style={styles.image} />
                        
                        <Text style={styles.title}>{item.title}</Text>
                        <Text style={styles.text}>{item.text}</Text>
                        
                        <TouchableOpacity 
                            style={styles.customButton} 
                            onPress={() => handleNext(index)}
                        >
                            <Text style={styles.buttonText}>
                                {index === slides.length - 1 ? "Mulai" : "Lanjut"}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}
                activeDotStyle={{ backgroundColor: theme.colors.primary }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
  slide: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: 'white',
    paddingHorizontal: 20 
  },
  image: { width: 200, height: 200, resizeMode: 'contain' },
  title: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    color: theme.colors?.primary || '#000',
    marginTop: 20,
    textAlign: 'center' 
  },
  text: { 
    fontSize: 16, 
    textAlign: 'center', 
    color: '#666', 
    marginTop: 10,
    marginBottom: 30 
  },
  customButton: {
    backgroundColor: theme.colors?.primary || '#000',
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 25,
    elevation: 3,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});