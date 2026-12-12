import { Platform } from "react-native";
import { settingsDoc } from "./firebase";
import ragKB from "./ragKnowledgeBase.json";

// ============================================================
// Konfigurasi Default
// ============================================================
const HOST = Platform.select({
  android: "10.0.2.2",
  ios: "localhost",
  default: "localhost",
});

const DEFAULT_RAG_SERVER_URL = `http://${HOST}:5000/api/feedback`;
const DEFAULT_CLOUD_LLM_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_CLOUD_LLM_MODEL = "qwen/qwen3.8-27b";
const GROQ_FALLBACK_MODELS = [
  "qwen/qwen3.8-27b",
  "llama-3.3-70b-versatile",
  "openai/gpt-oss-120b",
];
const SIMILARITY_THRESHOLD = ragKB?.similarity_threshold ?? 0.835;

// Cache konfigurasi Firestore (settings/default) selama 60 detik
// Field yang dibaca dari Firestore `settings/default`:
//   1. `llm_api_key`    : API key Groq / OpenRouter (jika diisi -> Mode Serverless RAG aktif 24/7 tanpa laptop!)
//   2. `llm_api_url`    : (opsional) default https://api.groq.com/openai/v1/chat/completions
//   3. `llm_model`      : (opsional) default qwen/qwen3-32b
//   4. `rag_server_url` : (opsional) fallback URL server Python lokal jika `llm_api_key` kosong
let cachedConfig = null;
let lastConfigFetchAt = 0;
const CONFIG_CACHE_TTL_MS = 60 * 1000;

const FEW_SHOT_EXAMPLES = `CONTOH 1
Soal : Benar atau salah pemakaian huruf kapital berikut? Ahli Biologi Kelautan dari National Institute of Water and Atmospheric Research mengatakan, ubur-ubur surai singa mulai muncul di waktu yang tak biasa.
Jawaban Siswa : salah
Kunci Jawaban : salah
Status Jawaban : BENAR
Nilai BKT : P(known) : 0.85 (High Mastery) | P(slip) : 0.10 | P(guess) : 0.05
Feedback : Jawaban Anda sudah benar. Frasa biologi kelautan pada kalimat tersebut tidak ditulis dengan huruf kapital karena bukan nama diri geografi atau instansi resmi.

CONTOH 2
Soal : Penulisan kata mana yang benar? dimanapun / di mana pun
Jawaban Siswa : dimana pun
Kunci Jawaban : di mana pun
Status Jawaban : SALAH
Nilai BKT : P(known) : 0.54 (Medium Mastery) | P(slip) : 0.18 | P(guess) : 0.12
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'di mana pun'. Kata depan 'di' harus dipisah karena menyatakan tempat, dan partikel 'pun' yang bukan kata hubung juga harus ditulis terpisah.

CONTOH 3
Soal : Bedakan penulisan yang benar! Manakah bentuk kata serapan baku penunjuk agenda kegiatan?
Jawaban Siswa : jadual
Kunci Jawaban : jadwal
Status Jawaban : SALAH
Nilai BKT : P(known) : 0.21 (Low Mastery) | P(slip) : 0.15 | P(guess) : 0.20
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'jadwal'. Menurut kaidah EYD V dan KBBI, penulisan kata serapan yang baku adalah 'jadwal' dengan huruf 'w', sedangkan 'jadual' merupakan bentuk tidak baku. Cermati kembali penulisan kata serapan baku agar pemahaman Anda semakin kuat.`;

// ============================================================
// Utilitas Teks & Personalisasi BKT
// ============================================================
function cleanHtml(raw) {
  if (!raw) return "";
  return String(raw)
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .trim();
}

function normalizeText(str) {
  return cleanHtml(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(str) {
  const norm = normalizeText(str);
  if (!norm) return [];
  return norm.split(" ").filter((t) => t.length > 1);
}

function getMasteryLevel(pKnown) {
  if (pKnown >= 0.7) return "High Mastery";
  if (pKnown >= 0.4) return "Medium Mastery";
  return "Low Mastery";
}

function cleanFeedback(text) {
  if (!text) return "";
  let cleaned = String(text)
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^(\**\s*Feedback\s*\**\s*:\s*)+/i, "")
    .trim();
  const bktLeakRegex = /P\s*\(?\s*(known|slip|guess)\s*\)?\s*:?.*/i;
  const lines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !bktLeakRegex.test(l));
  return lines.join(" ");
}

// ============================================================
// Retrieval Lokal: Indeks FAISS v2 (MRR 0.6900) + Fallback 28 Kaidah EYD V
// ============================================================
function retrieveKnowledgeLocal(question, userAnswer, correctAnswer) {
  const chunks = ragKB?.chunks || {};
  const faissIndex = ragKB?.faiss_index_v2 || [];

  const qNorm = normalizeText(question);
  const ansNorm = normalizeText(correctAnswer);

  // 1. Pencocokan presisi terhadap indeks FAISS v2 (60 soal tesis)
  let bestEntry = null;
  let bestMatchScore = 0;

  for (const entry of faissIndex) {
    const eQ = normalizeText(entry.q);
    const eAns = normalizeText(entry.ans);
    const eSent = normalizeText(entry.sentence);

    // Kecocokan tepat pada kunci jawaban + teks soal/kalimat
    if (
      ansNorm &&
      eAns &&
      ansNorm === eAns &&
      ((eSent && qNorm.includes(eSent)) ||
        (eQ && (qNorm.includes(eQ) || eQ.includes(qNorm))))
    ) {
      bestEntry = entry;
      bestMatchScore = 1.0;
      break;
    }

    // Skor kemiripan berbasis token gabungan (kunci + soal + kalimat)
    const entryTokens = new Set(tokenize(`${entry.q} ${entry.ans} ${entry.sentence}`));
    const queryTokens = tokenize(`${question} ${correctAnswer} ${userAnswer}`);
    if (entryTokens.size === 0 || queryTokens.length === 0) continue;

    let overlap = 0;
    const seen = new Set();
    for (const tok of queryTokens) {
      if (!seen.has(tok) && entryTokens.has(tok)) {
        overlap += 1;
        seen.add(tok);
      }
    }
    const unionSize = new Set([...entryTokens, ...queryTokens]).size;
    let jaccard = unionSize > 0 ? overlap / unionSize : 0;
    if (ansNorm && eAns && ansNorm === eAns) {
      jaccard += 0.35;
    }

    if (jaccard > bestMatchScore) {
      bestMatchScore = jaccard;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestMatchScore >= 0.45) {
    const topIds = bestEntry.top_3 || [];
    const topScore = Number(bestEntry.top_score || 0);
    const context = topIds
      .map((cid) => chunks[cid]?.text)
      .filter(Boolean)
      .join("\n\n");
    return {
      context,
      topScore,
      topChunks: topIds,
      source: `faiss_v2:${bestEntry.id}`,
    };
  }

  // 2. Fallback keyword retrieval langsung ke 28 dokumen EYD V (jika soal di luar 60 soal)
  const qTokens = new Set(tokenize(`${correctAnswer} ${userAnswer} ${question}`));
  const scoredChunks = Object.entries(chunks).map(([cid, info]) => {
    const cTokens = tokenize(`${info.topic} ${info.text}`);
    let hits = 0;
    for (const tok of cTokens) {
      if (qTokens.has(tok)) hits += 1;
    }
    return { cid, hits, text: info.text };
  });
  scoredChunks.sort((a, b) => b.hits - a.hits);

  const top3 = scoredChunks.slice(0, 3).filter((c) => c.hits > 0);
  return {
    context: top3.map((c) => c.text).join("\n\n"),
    topScore: top3.length > 0 ? 0.85 : 0.5,
    topChunks: top3.map((c) => c.cid),
    source: "keyword_fallback",
  };
}

function buildRagBktPrompt({
  context,
  topScore,
  question,
  userAnswer,
  correctAnswer,
  isCorrect,
  pKnown,
  pSlip,
  pGuess,
}) {
  const mastery = getMasteryLevel(pKnown);
  const mode = topScore >= SIMILARITY_THRESHOLD && context ? "RAG" : "FALLBACK";
  const contextSection =
    mode === "RAG"
      ? `=== KUMPULAN KAIDAH EYD (RETRIEVED KNOWLEDGE) ===\n${context}\n=== AKHIR KUMPULAN KAIDAH EYD ===`
      : "Kaidah EYD V resmi.";
  const statusStr = isCorrect ? "BENAR" : "SALAH";

  const prompt = `Anda adalah tutor evaluasi Bahasa Indonesia untuk aplikasi JagoEYD.
Tuliskan feedback pembelajaran yang akurat dan terpersonalisasi untuk siswa berdasarkan informasi soal, kaidah ejaan, dan nilai BKT berikut.

${contextSection}

=== CONTOH FORMAT (IKUTI STRUKTURNYA) ===
${FEW_SHOT_EXAMPLES}
=== AKHIR CONTOH ===

INFORMASI SOAL:
Soal:
${question}

Jawaban Siswa:
${userAnswer}

Kunci Jawaban:
${correctAnswer}

Status Jawaban:
${statusStr}

NILAI BKT SISWA:
- P(known) : ${pKnown} (${mastery})
- P(slip)  : ${pSlip}
- P(guess) : ${pGuess}

RUBRIK PERSONALISASI BERDASARKAN BKT:
1. Low Mastery (P(known) <= 0.39):
   - Buat feedback dengan penjelasan kaidah yang lebih rinci dan elaboratif (2-3 kalimat) agar siswa memahami konsep dasarnya.
   - Gunakan bahasa yang memotivasi dan berikan arahan untuk memperkuat pemahaman.
2. Medium Mastery (0.40 <= P(known) <= 0.69):
   - Buat feedback dengan penjelasan secukupnya (2 kalimat).
   - Fokus langsung pada bagian konsep atau kata yang masih keliru.
3. High Mastery (P(known) >= 0.70):
   - Buat feedback berupa penjelasan singkat dan padat (1-2 kalimat).
   - Langsung ke inti aturan tanpa perlu mengulang penjelasan dasar dari awal.

ATURAN UMUM PENULISAN FEEDBACK (WAJIB DIIKUTI PERSIS):
1. Format kalimat:
   - Jika Status BENAR: Awali dengan "Jawaban Anda sudah benar." atau "Jawaban Anda sudah tepat." lalu jelaskan alasan kaidahnya sesuai rubrik BKT.
   - Jika Status SALAH: Awali dengan "Jawaban Anda belum tepat. Jawaban yang benar adalah '${correctAnswer}'." lalu jelaskan alasan kaidahnya sesuai rubrik BKT.
2. Penjelasan kaidah HARUS konsisten dan sejalan dengan Kunci Jawaban '${correctAnswer}', jangan pernah membuat penjelasan yang bertentangan dengan kunci jawaban tersebut.
3. JANGAN menggunakan label pembuka/penutup seperti "Feedback:", "Catatan:", "P(known):", atau format bullet points pada teks umpan balik.
4. JANGAN menyalin contoh kata/kalimat di luar soal yang ada di Few-Shot.

Tulis feedback:`;

  return { prompt, mode, mastery };
}

// ============================================================
// Pembacaan Konfigurasi Dinamis dari Firestore `settings/default`
// ============================================================
function normalizeServerUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  return trimmed.endsWith("/api/feedback")
    ? trimmed
    : `${trimmed}/api/feedback`;
}

function cleanApiKey(rawKey) {
  if (typeof rawKey !== "string") return "";
  return rawKey
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .replace(/^Bearer\s+/i, "")
    .trim();
}

async function getRemoteConfig() {
  const now = Date.now();
  if (cachedConfig && now - lastConfigFetchAt < CONFIG_CACHE_TTL_MS) {
    return cachedConfig;
  }

  try {
    let snap;
    try {
      snap = await settingsDoc.get({ source: "server" });
    } catch (_) {
      snap = await settingsDoc.get();
    }
    const d = snap?.data?.() || {};
    const cleanedKey = cleanApiKey(d.llm_api_key);
    cachedConfig = {
      llmApiKey: cleanedKey,
      llmApiUrl:
        typeof d.llm_api_url === "string" && d.llm_api_url.trim()
          ? d.llm_api_url.trim()
          : DEFAULT_CLOUD_LLM_URL,
      llmModel:
        typeof d.llm_model === "string" && d.llm_model.trim()
          ? d.llm_model.trim()
          : DEFAULT_CLOUD_LLM_MODEL,
      ragServerUrl: normalizeServerUrl(d.rag_server_url) || DEFAULT_RAG_SERVER_URL,
    };
    console.log(
      `[RAG Config] Key: ${cleanedKey ? cleanedKey.slice(0, 6) + "... (len=" + cleanedKey.length + ")" : "(kosong -> pakai Server RAG)"} | Server URL: ${cachedConfig.ragServerUrl}`,
    );
    lastConfigFetchAt = now;
    return cachedConfig;
  } catch (err) {
    console.warn(
      "[RAG Service] Gagal membaca settings/default dari Firestore:",
      err?.message,
    );
    return (
      cachedConfig || {
        llmApiKey: "",
        llmApiUrl: DEFAULT_CLOUD_LLM_URL,
        llmModel: DEFAULT_CLOUD_LLM_MODEL,
        ragServerUrl: DEFAULT_RAG_SERVER_URL,
      }
    );
  }
}

// ============================================================
// Fungsi Utama: Generate AI Feedback (Serverless RAG -> Local RAG -> Fallback BKT)
// ============================================================
export async function generateAIFeedback({
  question,
  soal,
  userAnswer,
  jawabanSiswa,
  correctAnswer,
  kunciJawaban,
  isCorrect = false,
  bkt = null,
}) {
  let timeoutId = null;
  try {
    const cfg = await getRemoteConfig();

    const qText = cleanHtml(question || soal || "-");
    const uAnswer = cleanHtml(userAnswer || jawabanSiswa || "-");
    const cAnswer = cleanHtml(correctAnswer || kunciJawaban || "-");
    const pKnown = Number(bkt?.pKnown ?? bkt?.PL ?? 0.5);
    const pSlip = Number(bkt?.pSlip ?? bkt?.PS ?? 0.2);
    const pGuess = Number(bkt?.pGuess ?? bkt?.PG ?? 0.2);

    // ── JALUR 1 (UTAMA - SERVERLESS RAG): Langsung dari HP ke Cloud LLM (Groq/OpenRouter) ──
    if (cfg.llmApiKey) {
      const retrieval = retrieveKnowledgeLocal(qText, uAnswer, cAnswer);
      const { prompt, mode, mastery } = buildRagBktPrompt({
        context: retrieval.context,
        topScore: retrieval.topScore,
        question: qText,
        userAnswer: uAnswer,
        correctAnswer: cAnswer,
        isCorrect: Boolean(isCorrect),
        pKnown,
        pSlip,
        pGuess,
      });

      // Susun daftar model kandidat: utamakan model dari Firestore/default,
      // jika 404/429 di Groq otomatis coba model fallback agar APK tidak pernah macet
      const modelsToTry = cfg.llmApiUrl.includes("api.groq.com")
        ? [
            cfg.llmModel,
            ...GROQ_FALLBACK_MODELS.filter((m) => m !== cfg.llmModel),
          ]
        : [cfg.llmModel];

      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), 30000);

      for (const activeModel of modelsToTry) {
        const bodyPayload = {
          model: activeModel,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.1,
          top_p: 0.8,
          max_tokens: 600,
        };

        const response = await fetch(cfg.llmApiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${cfg.llmApiKey}`,
            "HTTP-Referer": "https://jagoeyd.itb.ac.id",
            "X-Title": "JagoEYD App",
          },
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          console.warn(
            `[Serverless RAG] HTTP Error ${response.status} (${activeModel}):`,
            errText.slice(0, 200),
          );
          // Jika model tidak ditemukan (404) atau rate limit (429), lanjut ke model cadangan
          if (response.status === 404 || response.status === 429) {
            continue;
          }
          cachedConfig = null;
          return null;
        }

        const data = await response.json();
        const rawContent = data?.choices?.[0]?.message?.content;
        const feedback = cleanFeedback(rawContent);
        if (feedback) {
          console.log(
            `[Serverless RAG] Mode: ${mode} | Source: ${retrieval.source} | Score: ${retrieval.topScore} | BKT: ${mastery} | Model: ${activeModel}`,
          );
          return feedback;
        }
      }
      cachedConfig = null;
      return null;
    }

    // ── JALUR 2 (CADANGAN - SERVER PYTHON LOKAL): jika llm_api_key kosong ──
    const payload = {
      question: qText,
      userAnswer: uAnswer,
      correctAnswer: cAnswer,
      isCorrect: Boolean(isCorrect),
      bkt: {
        pKnown,
        pSlip,
        pGuess,
      },
    };

    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 90000);

    console.log(`[RAG Service] Mengirim request ke: ${cfg.ragServerUrl}`);
    const response = await fetch(cfg.ragServerUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.warn(
        `[RAG Service] HTTP Error (${cfg.ragServerUrl}): ${response.status} ${response.statusText}`,
      );
      cachedConfig = null;
      return null;
    }

    const data = await response.json();
    if (data.status === "success" && data.feedback) {
      console.log(
        `[RAG Service] Mode: ${data.mode} (Score: ${data.top_score}) via ${cfg.ragServerUrl}`,
      );
      return data.feedback;
    }
    return null;
  } catch (error) {
    cachedConfig = null;
    console.warn(
      "[RAG Service] Gagal menghasilkan feedback AI, menggunakan fallback BKT statis:",
      error.message,
    );
    return null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
