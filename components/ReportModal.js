import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Portal, Dialog, Button, RadioButton, TextInput, Text } from 'react-native-paper';
import { reportCollection, userCollection, FieldValue } from '../services/firebase';
import theme from '../config/theme';

export default function ReportModal({ visible, onDismiss, itemId, type, userId, pageInfo }) {
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const categories = [
    { label: 'Jawaban saya seharusnya benar (EYD V)', value: 'jawaban_seharusnya_benar' },
    { label: 'Kunci jawaban salah/tidak masuk akal', value: 'kunci_jawaban_salah' },
    { label: 'Penjelasan materi membingungkan', value: 'materi_membingungkan' },
    { label: 'Terdapat salah ketik', value: 'typo_kesalahan_ketik' },
    { label: 'Pertanyaan tidak selaras dengan pilihan', value: 'pertanyaan_tidak_nyambung' },
    { label: 'Ada kendala teknis (tombol tidak berfungsi, gambar hilang, dan lainnya)', value: 'kendala_teknis' },
    { label: 'Lainnya', value: 'lainnya' },
  ];

  const handleSubmit = async () => {
    if (!category || !notes.trim()) return;
    setIsSubmitting(true);
    try {
      await reportCollection.add({
        item_id: String(itemId),
        user_id: userId,
        type: type,
        page_info: pageInfo || null,
        kategori_laporan: category,
        catatan: notes,
        timestamp: FieldValue.serverTimestamp(),
        status: 'open'
      });
      await userCollection.doc(userId).set({
        total_report: FieldValue.increment(1)
      }, { merge: true });
      setSuccess(true);
    } catch (error) {
      console.warn('[Report] Gagal mengirim laporan:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setCategory('');
    setNotes('');
    setSuccess(false);
    onDismiss();
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={handleClose} style={styles.dialog}>
        <Dialog.Title style={styles.title}>
          {success ? 'Laporan Terkirim' : 'Laporkan Masalah'}
        </Dialog.Title>
        <Dialog.Content>
          {success ? (
            <Text style={styles.successText}>Terima kasih! Laporanmu sudah kami terima dan akan segera diperiksa oleh tim teknis.</Text>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.subtitle}>Pilih jenis masalah yang kamu temukan:</Text>
              <RadioButton.Group onValueChange={newValue => setCategory(newValue)} value={category}>
                {categories.map((cat, index) => (
                  <View key={index} style={styles.radioItem}>
                    <RadioButton value={cat.value} color={theme.colors.primary} />
                    <Text style={styles.radioLabel} onPress={() => setCategory(cat.value)}>{cat.label}</Text>
                  </View>
                ))}
              </RadioButton.Group>
              
              <TextInput
                mode="outlined"
                label="Alasan (Wajib diisi)"
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                style={styles.input}
                outlineColor={theme.colors.grey}
                activeOutlineColor={theme.colors.primary}
              />
            </ScrollView>
          )}
        </Dialog.Content>
        <Dialog.Actions>
          {success ? (
            <Button onPress={handleClose} textColor={theme.colors.primary}>Tutup</Button>
          ) : (
            <>
              <Button onPress={handleClose} textColor={theme.colors.greyDark}>Batal</Button>
              <Button 
                mode="contained" 
                onPress={handleSubmit} 
                loading={isSubmitting} 
                disabled={!category || !notes.trim() || isSubmitting}
                style={styles.submitBtn}
                buttonColor={theme.colors.primary}
              >
                Kirim
              </Button>
            </>
          )}
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: {
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  title: {
    fontWeight: 'bold',
    fontSize: 20,
    color: theme.colors.primary,
  },
  subtitle: {
    marginBottom: 10,
    color: '#2C2C2C',
    fontWeight: '600'
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  radioLabel: {
    flex: 1,
    color: '#2C2C2C',
  },
  input: {
    marginTop: 15,
    backgroundColor: '#FAFAFA'
  },
  submitBtn: {
    marginLeft: 10,
  },
  successText: {
    color: '#2C2C2C',
    lineHeight: 22,
  }
});
