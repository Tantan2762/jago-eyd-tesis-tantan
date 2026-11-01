import random
import requests
import json
import csv
import time

FEW_SHOT_PROMPT = """INSTRUKSI:
Buatlah umpan balik (feedback) pembelajaran untuk soal berikut berdasarkan jawaban siswa, kunci jawaban, penjelasan kunci jawaban, dan rubrik yang ditentukan.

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
"""

# menetapkan nilai seed pada saat pengulangan
random.seed(42)

def generate_experiment(item, is_correct):
    c = item['content']
    q_type = item.get('type', '')
    correct = c.get('correct') or c.get('correct_sentence') or ''


    #menentukan status jawaban siswa
    if is_correct:
        student_answer = correct
    else:
        # Untuk soal deng tipe jawaban  true/false, quiz-mc, fill in blank dan choose best version
        answers = c.get('answers',[])
        if answers:
            wrong_options = [a for a in answers if str(a).lower() != str(correct).lower()] 
            student_answer = wrong_options[0] if wrong_options else "Jawaban Salah"

        # Untuk soal highlight error
        elif q_type == 'highlight_error':
            tokens = c.get('tokens',[])
            correct_idx = c.get('correct_token_index',0)
             # Siswa salah memilih token lain yang sebenarnya sudah benar
            wrong_tokens = [t for i, t in enumerate(tokens) if i != correct_idx and len(t) > 2]
            student_answer = f"Menyorot kata '{wrong_tokens[0]}'" if wrong_tokens else "Menyorot kata lain"
        
        # Untuk soal susun kalimat
        elif q_type == 'construct_from_tokens':
            # contoh susunan yang salah memakai distraktor
            student_answer = "Susunan kalimat belum tepat (masih menggunakan kata tidak baku)"
        else:
            student_answer = "Jawaban kurang tepat"

    #menentukan nilai BKT secara random
    p_known = round(random.uniform(0.10, 0.95), 2)
    p_slip = round(random.uniform(0.05, 0.30), 2)
    p_guess = round(random.uniform(0.05, 0.30), 2)

    #menentukan level masterynya
    if p_known >= 0.7:
        mastery_level = "High Mastery"
    elif p_known >= 0.4:
        mastery_level = "Medium Mastery"
    else:
        mastery_level = "Low Mastery"

    return student_answer, p_known, p_slip, p_guess, mastery_level



def call_qwen(soal, jawaban_siswa, kunci, penjelasan, p_known, p_slip, p_guess, mastery):
    user_prompt = f"""Soal :
{soal}
Jawaban Siswa :
{jawaban_siswa}
Kunci Jawaban :
{kunci}
Penjelasan :
{penjelasan}
Nilai BKT:
- p(known) : {p_known} ({mastery})
- p(slip) : {p_slip}
- p(guess) : {p_guess}

Berikan feedback soal di atas sesuai rubrik :"""

    # Kirim ke Ollama lokal
    response = requests.post(
        "http://localhost:11434/v1/chat/completions",
        json={
            "model": "qwen2.5:3b",
            "messages": [
                {"role": "system", "content": FEW_SHOT_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.3,
            "max_tokens": 250
        },
        timeout=60
    )
    return response.json()["choices"][0]["message"]["content"].strip()

def main():
    print("|| Read dataset untuk 60 soal ||")
    with open('dataset_soal_ejaan60.json', 'r', encoding='utf-8') as f:
        dataset = json.load(f)

    soal_list = dataset["soal"]
    total = len(soal_list)
    results = []

    print(f"|| Memproses eksperimen untuk {total} soal ||")

    for idx, item in enumerate(soal_list, start=1):
        # proporsi status jawaban benar 40% dan jawaban salah 60%
        is_correct = (random.random() < 0.4)

        # Tahap 1 generate simulasi jawaban serta BKT nya
        student_answer, p_known, p_slip, p_guess, mastery = generate_experiment(item, is_correct)   

        c = item['content']
        soal_text = c.get('question') or c.get('instruction') or c.get('sentence') or ''
        kunci =  c.get('correct') or c.get('correct_sentence') or ''
        penjelasan = c.get('feedback_lv3') or ''

        status_label = "BENAR" if is_correct else "SALAH"
        print(f"[{idx:02d}/{total}] {item['id']:<10} | {status_label:<5} | {mastery:<14} ...", end=" ", flush=True)

        # Tahap 2 memanggil model Qwen untuk menghasilkan feedback
        t0 = time.time()
        feedback = call_qwen(soal_text, student_answer, kunci, penjelasan, p_known, p_slip, p_guess, mastery)
        elapsed = time.time() - t0
        print(f"Selesai dalam {elapsed:.2f} s")

        # Simpan hasil ke dalam list
        results.append({
            "no": idx,
            "id": item['id'],
            "module": item.get('module_name', ''),
            "bloom_level": f"C{item.get('bloom_level')}",
            "question": soal_text,
            "student_answer": student_answer,
            "correct_answer": kunci,
            "ground_truth_ref": penjelasan,
            "status_jawaban": status_label,
            "bkt_pKnown": p_known,
            "bkt_pSlip": p_slip,
            "bkt_pGuess": p_guess,
            "bkt_mastery": mastery,
            "baseline_feedback": feedback,
            "latency": elapsed
        })

    # Simpan hasil ke file CSV
    csv_file = "hasil_baseline_60_soal_ejaan.csv"
    fieldnames = list(results[0].keys())
    with open(csv_file, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(results)
        
    print(f"\nSelesai! Hasil tersimpan di: {csv_file}")

if __name__ == "__main__":
    main()
