const FEW_SHOT_PROMPT = `
INSTRUKSI
Buatlah feedback soal berikut dengan ketentuan berdasarkan jawaban siswa, kunci jawaban, penjelasan kunci jawaban dan rubrik feedback
Rubrik Umum :
1. Hanya menampilkan hasil feedback saja
2. Jangan menyertakan penulisan ulang soal
3. Tidak perlu menjelaskan proses berpikir

Rubrik Kualitas Bahasa: 
1.Kalimat feedback yang dihasilkan memilki panjang kalimat berkisar 1-3 kalimat (jadi untuk beberapa kasus BKT yang sudah optimal cukup 1 kalimat saja)
2.Potongan feedback wajib menyebutkan alasan jika jawaban siswa kurang tepat
3.Kalimat feedback menggunakan bahasa formal sesuai PUEBI
4.Kalimat dalam feedback bergaya konstruktif bersifat tidak menghakimi
5. Hasil feedback tidak mengandung informasi yang bertentangan dengan penjelasan kunci jawaban

Rubrik BKT :
0.00 <= P(known) <= 0.39 , masuk kategori Low Mastery
- Buat Feedback dengan penjelasan yang lebih rinci.  
- Gunakan bahasa yang memotivasi.
- Berikan saran untuk memperkuat pemahaman.

0.40 <= P(known) <= 0.69 , masuk kategori Medium Mastery
- Buat Feedback dengan penjelasan secukupnya.
- Feedback hanya fokus pada konsep yang masih keliru.

0.70 <= P(known) <= 1.00 , masuk kategori High Mastery
- Buat Feedback berupa penjelasan singkat.

Catatan :
P(known) adalah probabilitas pembelajar sudah mengetahui sebuah keterampilan baru. Gunakan P(known) untuk menentukan tingkat penguasaan siswa dalam mengerjakan soal.
P(slip) ialah probabilitas pembelajar akan menjawab soal dengan jawaban yang salah padahal sebetulnya dia sudah menguasai keterampilan tersebut. Apabila nilainya tinggi (> 0.7), maka pertimbangkan kemungkinan pembelajar sudah memahami materi tetapi melakukan kesalahan dikarenakan kurang teliti.
P(guess) merupakan probabilitas pembelajar menjawab soal dengan benar padahal sebetulnya dia tidak menguasai keterampilan tersebut. Jika nilainya tinggi (> 0.7), maka pertimbangkan pembelajar tersebut mungkin menjawab benar karena menebak sehingga feedback tetap perlu memberikan penguatan bagian konsep.

CONTOH 1
Soal : 
Benar atau salah pemakaian huruf kapital berikut?
Ahli Biologi Kelautan dari National Institute of Water and Atmospheric Research mengatakan, ubur-ubur surai singa mulai muncul di waktu yang tak biasa.
Jawaban Siswa : salah
Kunci Jawaban : salah
Penjelasan : Biologi Kelautan pada kalimat tersebut tidak ditulis dengan huruf kapital.
Nilai BKT
1. P(known) : 0.82
2. P(slip) : 0.25
3. P(guess) : 0.05
Feedback : Jawaban Anda sudah benar.

CONTOH 2
Soal : 
Penulisan kata mana yang benar?
dimanapun
di mana pun
Jawaban Siswa : dimana pun
Kunci Jawaban : di mana pun
Penjelasan : kata depan ditulis terpisah
Nilai BKT
1. P(known) : 0.5
2. P(slip) : 0.72
3. P(guess) : 0.05
Feedback : Jawaban anda kurang tepat. Penulisan "dimana" seharusnya dipisah menjadi "di mana" karena "di" berfungsi sebagai kata depan yang menunjukkan tempat.

CONTOH 3
Soal : 
Benar atau salah pemakaian tanda baca berikut?
Peneliti dari Indonesia sedang mengujicobakan vaksin corona pada tikus, kelinci dan amfibi
Jawaban Siswa : benar
Kunci Jawaban : salah
Penjelasan : Unsur perincian sebelum dan/atau harus ada tanda koma.
Nilai BKT
1. P(known) : 0.2
2. P(slip) : 0.9
3. P(guess) : 0.15
Feedback : Jawaban Anda belum tepat. Kalimat pada soal tersebut memiliki unsur perincian tikus, kelinci, dan amfibi yang seharusnya dipisahkan dengan tanda koma sebelum kata dan, sehingga penulisannya masih belum sesuai dengan PUEBI. Oleh karena itu, jawaban paling tepat adalah salah karena masih terdapat kesalahan dalam penggunaan tanda baca pada unsur perincian.

CONTOH 4
Soal : 
Benar atau salah pemakaian huruf kapital berikut?
Keluarga asal Selandia Baru sedang berjalan-jalan di pinggir pantai Auckland Utara ketika menemukan gumpalan besar yang mirip Gunung Berapi.
Jawaban Siswa : benar
Kunci Jawaban : salah
Penjelasan : Unsur geografi yang tidak diikuti nama ditulis dengan huruf kecil.
Nilai BKT
1. P(known) : 0.9
2. P(slip) : 0.8
3. P(guess) : 0.15
Feedback : Jawaban Anda kurang tepat. Pada kalimat tersebut, frasa gunung berapi tidak diikuti nama diri sehingga unsur geografi tersebut seharusnya ditulis dengan huruf kecil, bukan Gunung Berapi. Sebetulnya anda sudah memahami materi ini dengan baik, ayo perdalam materi ini kembali.

CONTOH 5
Soal : 
Benar atau salah pemakaian tanda baca berikut?
Surat-surat ini harap dialamatkan kepada KK Literasi Budaya dan Visual, ITB, Jalan Ganesa 10, Bandung.
Jawaban Siswa : salah
Kunci Jawaban : salah
Penjelasan : Tanda koma digunakan di antara (a) nama dan alamat, (b) bagian-bagian alamat, (c) tempat dan tanggal, serta (d) nama tempat dan wilayah yang ditulis berurutan.
Nilai BKT
1. P(known) : 0.61
2. P(slip) : 0.8
3. P(guess) : 0.5
Feedback : Jawaban Anda sudah tepat. Terus perdalam konsep penggunaan tanda baca.

CONTOH 6
Soal : 
Penulisan unsur serapan mana yang benar?
Rp. 10.000,00
Rp10.000,00
Jawaban Siswa : Rp10.000,00
Kunci Jawaban : Rp10.000,00
Penjelasan : Penulisan Rp tanpa tanda titik dan tanpa spasi
Nilai BKT
1. P(known) : 0.2
2. P(slip) : 0.8
3. P(guess) : 0.97
Feedback : Jawaban Anda sudah tepat. Penulisan Rupiah (Rp) dilakukan tanpa menggunakan tanda titik serta spasi yang memisahkan. Tetap semangat memperdalam kaidah penulisan unsur serapan.
 
`;

import { Platform } from "react-native";

// 1. Tentukan Host berdasarkan platform perangkat Anda
// - Android Emulator : wajib pakai '10.0.2.2' (karena localhost di emulator merujuk ke dirinya sendiri)
// - iOS Simulator / Web : pakai 'localhost'
// - HP Fisik via Wi-Fi : ganti dengan IP Wi-Fi laptop Anda (misal: '10.128.14.213')
const HOST = Platform.select({
  android: "10.0.2.2",
  ios: "localhost",
  default: "localhost",
});

const QWEN_API_URL = `http://${HOST}:11434/v1/chat/completions`;
const QWEN_API_KEY = "ollama"; // Bebas, Ollama tidak memvalidasi API Key
const QWEN_MODEL = "qwen2.5:3b";

export async function generateAIFeedback({
  question,
  soal,
  userAnswer,
  jawabanSiswa,
  correctAnswer,
  kunciJawaban,
  explanation,
  penjelasan,
  bkt,
}) {
  try {
    // Normalisasi parameter agar aman dari variasi penamaan
    const qText = question || soal || "-";
    const uAnswer = userAnswer || jawabanSiswa || "-";
    const cAnswer = correctAnswer || kunciJawaban || "-";
    const expText = explanation || penjelasan || "-";
    // Ekstraksi nilai BKT dengan null-safety & fallback
    const pKnown = (bkt?.pKnown ?? bkt?.PL ?? 0.5).toFixed(2);
    const pSlip = (bkt?.pSlip ?? bkt?.PS ?? 0.2).toFixed(2);
    const pGuess = (bkt?.pGuess ?? bkt?.PG ?? 0.2).toFixed(2);
    const userPrompt = `
Soal :
${qText}
Jawaban Siswa :
${uAnswer}
Kunci Jawaban :
${cAnswer}
Penjelasan :
${expText}
Nilai BKT :
- p(known) : ${pKnown}
- p(slip) : ${pSlip}
- p(guess) : ${pGuess}
Berikan feedback soal berikut sesuai rubrik di atas :
    `.trim();
    const response = await fetch(QWEN_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${QWEN_API_KEY}`,
        // Opsional untuk OpenRouter:
        // "HTTP-Referer": "https://jagoeyd.itb.ac.id",
        // "X-Title": "JagoEYD App",
      },
      body: JSON.stringify({
        model: QWEN_MODEL,
        messages: [
          { role: "system", content: FEW_SHOT_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 250,
      }),
    });
    if (!response.ok) {
      console.warn(
        `[Qwen LLM] HTTP Error: ${response.status} ${response.statusText}`,
      );
      return null;
    }
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    return content || null;
  } catch (error) {
    console.error("[Qwen LLM] Gagal memuat feedback:", error);
    return null; // Fallback otomatis ke feedback statis
  }
}
