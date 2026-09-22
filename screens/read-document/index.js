/**
 * screens/read-document/index.js
 *
 * ReadDocumentScreen — sekarang meneruskan ke MateriScreen jika konten
 * berasal dari koleksi `materials` (memiliki submoduleId).
 * Jika tidak, tampilkan konten HTML lama (legacy fallback untuk data lama).
 */

import React, { useEffect } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import RenderHTML from 'react-native-render-html';
import { widthPercentageToDP } from 'react-native-responsive-screen';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Button } from 'react-native-paper';
import { useAuth } from '../../components/AuthProvider';
import { FieldValue, progressCollection } from '../../services/firebase';
import MateriScreen from '../materi';

const ReadDocumentScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();

  // Jika item memiliki submoduleId, gunakan MateriScreen baru
  const submoduleId = route.params?.submoduleId || route.params?.id;
  const hasMateri = !!submoduleId;

  if (hasMateri) {
    // Teruskan semua route.params ke MateriScreen
    return <MateriScreen />;
  }

  // ── Legacy fallback: render HTML content lama ──────────────────────────
  const progressDocRef = progressCollection.doc(`${user?.user_id}`);

  const handleEnd = async () => {
    await progressDocRef.set(
      {
        progress: {
          [`${route.params?.contentType}_${route.params?.id}`]: {
            done: true,
            try: FieldValue.increment(1),
          },
        },
      },
      { merge: true }
    );
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container}>
      <RenderHTML
        contentWidth={widthPercentageToDP('100%')}
        source={{ html: route.params?.content }}
      />
      <Button
        style={{ marginHorizontal: 10, marginVertical: 24, padding: 8 }}
        mode="contained"
        onPress={handleEnd}
      >
        Selesai
      </Button>
    </ScrollView>
  );
};

export default ReadDocumentScreen;

const styles = StyleSheet.create({
  container: {
    padding: 10,
  },
});
