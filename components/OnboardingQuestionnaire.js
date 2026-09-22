import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Dimensions, Modal } from 'react-native';
import { ProgressBar, TextInput, Button } from 'react-native-paper';
import theme from '../config/theme';
import { userCollection, FieldValue } from '../services/firebase';

const { width, height } = Dimensions.get('window');

const QUESTIONS = [
  {
    id: "goal",
    title: "Apa alasan utamamu belajar kaidah EYD V?",
    options: [
      { label: "Sekolah / Kuliah", icon: "🏫" },
      { label: "Pekerjaan / Karier", icon: "💼" },
      { label: "Persiapan Ujian", icon: "📝" },
      { label: "Pengembangan Diri", icon: "🧠" },
    ]
  },
  {
    id: "skill_level",
    title: "Seberapa jauh pemahamanmu tentang ejaan bahasa Indonesia saat ini?",
    options: [
      { label: "Pemula (Sering bingung)", icon: "🌱" },
      { label: "Menengah (Paham dasar)", icon: "🌿" },
      { label: "Mahir (Butuh latihan)", icon: "🌳" },
    ]
  },
  {
    id: "daily_target",
    title: "Berapa lama target belajarmu dalam sehari?",
    options: [
      { label: "Santai (5 menit)", icon: "☕" },
      { label: "Biasa (10 menit)", icon: "🚶" },
      { label: "Serius (15 menit)", icon: "🏃" },
      { label: "Sobat Ambis (30+ menit)", icon: "🔥" },
    ]
  },
  {
    id: "source",
    title: "Dari mana kamu mengetahui Jago EYD?",
    options: [
      { label: "Rekomendasi Teman/Guru", icon: "🗣️" },
      { label: "Media Sosial", icon: "🌐" },
      { label: "Pencarian Web/Store", icon: "🔍" },
      { label: "Lainnya", icon: "✨", isOther: true },
    ]
  }
];

export default function OnboardingQuestionnaire({ visible, userId }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [otherText, setOtherText] = useState("");

  const handleSelectOption = async (optionLabel, isOther = false) => {
    if (isOther) {
      setShowOtherInput(true);
      return;
    }
    
    proceedToNextStep(optionLabel);
  };

  const handleOtherSubmit = () => {
    if (otherText.trim() === "") return;
    setShowOtherInput(false);
    proceedToNextStep(`Lainnya: ${otherText.trim()}`);
  };

  const proceedToNextStep = async (finalAnswer) => {
    const currentQuestion = QUESTIONS[step];
    const newAnswers = { ...answers, [currentQuestion.id]: finalAnswer };
    setAnswers(newAnswers);

    if (step < QUESTIONS.length - 1) {
      setStep(step + 1);
      setOtherText(""); // Reset text untuk step berikutnya
    } else {
      setIsSubmitting(true);
      try {
        await userCollection.doc(userId).update({
          questionnaire: newAnswers,
          has_completed_questionnaire: true
        });
      } catch (error) {
        console.warn("Gagal menyimpan kuesioner", error);
        setIsSubmitting(false);
      }
    }
  };

  const progress = (step + 1) / QUESTIONS.length;

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        {/* Progress Bar */}
        <View style={styles.header}>
          <ProgressBar progress={progress} color={theme.colors.primary} style={styles.progressBar} />
          <Text style={styles.stepText}>{step + 1} dari {QUESTIONS.length}</Text>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.title}>{QUESTIONS[step].title}</Text>
          
          <View style={styles.optionsContainer}>
            {QUESTIONS[step].options.map((option, index) => {
              if (option.isOther && showOtherInput) {
                return (
                  <View key={index} style={{ marginTop: 5 }}>
                    <TextInput
                      mode="outlined"
                      label="Sebutkan"
                      value={otherText}
                      onChangeText={setOtherText}
                      outlineColor={theme.colors.grey}
                      activeOutlineColor={theme.colors.primary}
                      style={{ backgroundColor: '#FAFAFA' }}
                      autoFocus
                    />
                    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12, gap: 10 }}>
                      <Button 
                        mode="text" 
                        textColor={theme.colors.greyDark} 
                        onPress={() => setShowOtherInput(false)}
                      >
                        Batal
                      </Button>
                      <Button 
                        mode="contained" 
                        buttonColor={theme.colors.primary} 
                        onPress={handleOtherSubmit}
                        disabled={otherText.trim() === ""}
                      >
                        Lanjut
                      </Button>
                    </View>
                  </View>
                );
              }

              return (
                <TouchableOpacity
                  key={index}
                  style={styles.optionButton}
                  activeOpacity={0.7}
                  onPress={() => handleSelectOption(option.label, option.isOther)}
                  disabled={isSubmitting}
                >
                  <Text style={styles.optionIcon}>{option.icon}</Text>
                  <Text style={styles.optionLabel}>{option.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Loading Overlay if submitting */}
        {isSubmitting && (
          <View style={styles.loadingOverlay}>
            <Text style={styles.loadingText}>Menyiapkan petualanganmu...</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  progressBar: {
    height: 12,
    borderRadius: 6,
    backgroundColor: '#F0F0F0',
  },
  stepText: {
    textAlign: 'center',
    marginTop: 10,
    color: theme.colors.greyDark,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 40,
    textAlign: 'center',
    lineHeight: 34,
  },
  optionsContainer: {
    flexDirection: 'column',
    gap: 15,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#EFEFEF',
    backgroundColor: '#FAFAFA',
  },
  optionIcon: {
    fontSize: 28,
    marginRight: 15,
  },
  optionLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#444',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
  }
});
