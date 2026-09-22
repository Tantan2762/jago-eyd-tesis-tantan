import firestore from '@react-native-firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const METADATA_KEY = '_metadata_local';

/* Data Service untuk sinkronisasi Bank Soal antara Firestore dan AsyncStorage*/


/**
 * 1. Fungsi Sinkronisasi Per Modul
 * Membandingkan timestamp lokal vs server, download jika berbeda.
 */
export const syncBankSoal = async (moduleID) => {
    try {
        // 1. Ambil log metadata dari firestore
        const metaSnapshot = await firestore()
        .collection('bank_soal')
        .doc('_metadata')
        .get();

        if (!metaSnapshot.exists) return null;
        const remoteMeta = metaSnapshot.data()[moduleID];

        // 2. Ambil log metadata dari local
        const localMetaRaw = await AsyncStorage.getItem(METADATA_KEY);
        const localMeta = localMetaRaw ? JSON.parse(localMetaRaw) : {};

        // 3. Bandingkan timestamp
        const isUpdated = localMeta[moduleID]?.last_updated !== remoteMeta?.last_updated;

        if (isUpdated) {
            console.log(`🔄 Ada update untuk ${moduleID}. Mendownload...`);

            // Ambil dokumen soal
            const questionSnapshot = await firestore()
            .collection('bank_soal')
            .doc(moduleID)
            .get();

            const questionData = questionSnapshot.data();

            // simpan ke local
            await AsyncStorage.setItem(moduleID, JSON.stringify(questionData));

            // update log metadata di local
            localMeta[moduleID] = remoteMeta;
            await AsyncStorage.setItem(METADATA_KEY, JSON.stringify(localMeta));

            console.log('✅ Sinkronisasi berhasil!');
            return questionData;
        } else {
            console.log('✅ Data lokal sudah yang terbaru.');
            const localData = await AsyncStorage.getItem(moduleID);
            return JSON.parse(localData);
        }

    } catch (error) {
        console.error('❌ Gagal sinkronisasi:', error);
        // Jika internet mati, paksa ambil apa yang ada di HP
        const fallbackData = await AsyncStorage.getItem(moduleID);
        return fallbackData ? JSON.parse(fallbackData) : null;
    }
};

/**
 * 2. Fungsi Sinkronisasi Massal 
 * Otomatis mendeteksi modul baru yang ada di Firestore metadata.
 */

export const syncAllModules = async () => {
    try {
        const metaSnapshot = await firestore().collection('bank_soal').doc('_metadata').get();
        if (!metaSnapshot.exists) return null;
        
        const allMeta = metaSnapshot.data();
        const moduleIDs = Object.keys(allMeta);

console.log(`📡 Memeriksa update untuk ${moduleIDs.length} modul...`);

    // Menggunakan for...of agar prosesnya berurutan dan tidak memberatkan koneksi
    for (const id of moduleIDs) {
      await syncBankSoal(id);
    }
    
    console.log("🏁 Semua pengecekan modul selesai.");
    } catch (error) {
        console.error("❌ Gagal sync massal:", error);
    }
};

/**
 * 3. Fungsi Utilitas Pengambil Soal (Randomizer)
 * Digunakan di layar kuis untuk mengambil N soal dari level tertentu.
 */
export const getRandomQuestions = (questionArray, count) => {
    if (!questionArray || questionArray.length === 0) return [];
    
    // Algoritma Fisher-Yates Shuffle (Acak Array)
    const shuffled = [...questionArray];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    // Ambil sebanyak 'count' yang diminta
    return shuffled.slice(0, count);
};

/**
 * 4. Fungsi Ambil Data Lokal Saja
 * Dipanggil saat mulai kuis (untuk memastikan kuis bisa offline).
 */
export const getLocalBankSoal = async (moduleID) => {
    try {
        const data = await AsyncStorage.getItem(moduleID);
        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.error("Gagal ambil data lokal:", error);
        return null;
    }
};