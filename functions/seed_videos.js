const https = require('https');
const fs    = require('fs');
const path  = require('path');

const PROJECT = 'puebi-dev';
const BASE    = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

// ---- Baca access token dari firebase-tools config ----
const configPath = path.join(process.env.USERPROFILE || process.env.HOME, '.config', 'configstore', 'firebase-tools.json');
let config;
try {
  config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
} catch (e) {
  console.error('Tidak dapat membaca firebase-tools config:', configPath);
  process.exit(1);
}
const tokens     = config.tokens;
const ACCESS_TOKEN = tokens?.access_token;

if (!ACCESS_TOKEN) {
  console.error('Tidak dapat membaca access token. Coba jalankan: firebase login ulang.');
  process.exit(1);
}

const VIDEO_MAPPING = {
  '74130': [
    { type: 'video', title: 'Pengantar Ejaan Bahasa Indonesia', url: 'https://youtu.be/aKjOcklsxL8', video_id: 'aKjOcklsxL8', duration: '02:57', segment: 'segmen 1' },
    { type: 'video', title: 'Penulisan huruf kapital. Huruf miring, dan tebal', url: 'https://youtu.be/iBD-zpM4nak', video_id: 'iBD-zpM4nak', duration: '06:23', segment: 'segmen 2' },
    { type: 'video', title: 'pemakaian huruf kapital 2', url: 'https://youtu.be/hjpT8gP_4js', video_id: 'hjpT8gP_4js', duration: '07:38', segment: 'segmen 3' },
    { type: 'video', title: 'Pemakaian huruf miring dan tebal', url: 'https://youtu.be/TBBBm8a62mE', video_id: 'TBBBm8a62mE', duration: '05:18', segment: 'segmen 4' },
  ],
  '74131': [
    { type: 'video', title: 'Penulisan imbuhan, kata depan, dan partikel', url: 'https://youtu.be/Oi8xSvDCZ7w', video_id: 'Oi8xSvDCZ7w', duration: '10:57', segment: 'segmen 5' },
    { type: 'video', title: 'Penulisan kata (unsur terikat)', url: 'https://youtu.be/jdl_uvRcUiQ', video_id: 'jdl_uvRcUiQ', duration: '04:15', segment: 'segmen 6' },
    { type: 'video', title: 'Penulisan kata majemuk, kata ulang, angka, dan kata bilangan', url: 'https://youtu.be/Cm-lw9RbKxQ', video_id: 'Cm-lw9RbKxQ', duration: '06:31', segment: 'segmen 7' },
  ],
  '74132': [
    { type: 'video', title: 'Penulisan unsur serapan', url: 'https://youtu.be/bgA5EgM-B9U', video_id: 'bgA5EgM-B9U', duration: '04:59', segment: 'segmen 8' }
  ],
  '74133': [
    { type: 'video', title: 'Pemakaian Tanda Baca 1', url: 'https://youtu.be/Ljr42qNJ0-8', video_id: 'Ljr42qNJ0-8', duration: '08:47', segment: 'segmen 9' },
    { type: 'video', title: 'Pemakaian Tanda Baca 2', url: 'https://youtu.be/3BubG7sRsRs', video_id: '3BubG7sRsRs', duration: '09:03', segment: 'segmen 10' }
  ],
  '74134': [
    { type: 'video', title: 'Pengantar Tata Kata', url: 'https://youtu.be/UCQ5pJoWznQ', video_id: 'UCQ5pJoWznQ', duration: '04:19', segment: 'segmen 1' },
    { type: 'video', title: 'Kaidah pembentukan Kata', url: 'https://youtu.be/GMY2Gp6uOBM', video_id: 'GMY2Gp6uOBM', duration: '09:47', segment: 'segmen 2' },
  ],
  '74135': [
    { type: 'video', title: 'Pemakaian Bentukan kata dalam kalimat', url: 'https://youtu.be/2Rbsl7LWhZU', video_id: '2Rbsl7LWhZU', duration: '04:54', segment: 'segmen 3' },
    { type: 'video', title: 'Kata yg sering salah Penggunaannya', url: 'https://youtu.be/CLKdmffTlAY', video_id: 'CLKdmffTlAY', duration: '03:45', segment: 'segmen 4' },
  ],
  '74136': [
    { type: 'video', title: 'Pengantar Materi Kalimat', url: 'https://youtu.be/2RR6m5RFKf0', video_id: '2RR6m5RFKf0', duration: '04:26', segment: 'segmen 1' },
    { type: 'video', title: 'kalimat ragam ilmiah I (kalimat terpengaruh bahasa daerah dan bahasa asing, kalimat rancu)', url: 'https://youtu.be/vof0n1e3qDU', video_id: 'vof0n1e3qDU', duration: '10:55', segment: 'segmen 2' },
  ],
  '74137': [
    { type: 'video', title: 'kalimat ragam ilmiah I (kalimat terpengaruh bahasa daerah dan bahasa asing, kalimat rancu)', url: 'https://youtu.be/vof0n1e3qDU', video_id: 'vof0n1e3qDU', duration: '10:55', segment: 'segmen 2' },
  ],
  '74138': [
    { type: 'video', title: 'Kalimat taksa', url: 'https://youtu.be/DY75Um_sD14', video_id: 'DY75Um_sD14', duration: '06:08', segment: 'segmen 3' },
  ],
  '74139': [
    { type: 'video', title: 'kalimat ragam ilmiah I (kalimat terpengaruh bahasa daerah dan bahasa asing, kalimat rancu)', url: 'https://youtu.be/vof0n1e3qDU', video_id: 'vof0n1e3qDU', duration: '10:55', segment: 'segmen 2' },
  ],
  '74140': [
    { type: 'video', title: 'kalimat nirlengkap', url: 'https://youtu.be/RVWFkKqNGrA', video_id: 'RVWFkKqNGrA', duration: '07:03', segment: 'segmen 3' },
  ],
  '74141': [
    { type: 'video', title: 'kalimat nirlogis', url: 'https://youtu.be/Ty6dfHKCCBg', video_id: 'Ty6dfHKCCBg', duration: '07:25', segment: 'segmen 2' },
  ],
  '74142': [
    { type: 'video', title: 'kalimat mubazir', url: 'https://youtu.be/evW3BopOw7k', video_id: 'evW3BopOw7k', duration: '06:07', segment: 'segmen 1' },
  ],
  '74143': [
    { type: 'video', title: 'kalimat tak sejajar (paralel)', url: 'https://youtu.be/UkHiqZxhSoY', video_id: 'UkHiqZxhSoY', duration: '04:43', segment: 'segmen 4' },
  ]
};

// ---- Convert JS Object ke Firestore REST value format ----
function toFirestoreValue(v) {
  if (Array.isArray(v)) {
    return { arrayValue: { values: v.map(item => toFirestoreValue(item)) } };
  } else if (typeof v === 'string') {
    return { stringValue: v };
  } else if (typeof v === 'number') {
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  } else if (typeof v === 'boolean') {
    return { booleanValue: v };
  } else if (v === null) {
    return { nullValue: null };
  } else if (typeof v === 'object') {
    const fields = {};
    for (const [key, val] of Object.entries(v)) {
      fields[key] = toFirestoreValue(val);
    }
    return { mapValue: { fields } };
  }
}

function fromFirestoreValue(val) {
  if (val.stringValue !== undefined) return val.stringValue;
  if (val.integerValue !== undefined) return parseInt(val.integerValue, 10);
  if (val.doubleValue !== undefined) return val.doubleValue;
  if (val.booleanValue !== undefined) return val.booleanValue;
  if (val.nullValue !== undefined) return null;
  if (val.mapValue !== undefined) {
    const obj = {};
    if (val.mapValue.fields) {
      for (const [k, v] of Object.entries(val.mapValue.fields)) {
        obj[k] = fromFirestoreValue(v);
      }
    }
    return obj;
  }
  if (val.arrayValue !== undefined) {
    if (!val.arrayValue.values) return [];
    return val.arrayValue.values.map(v => fromFirestoreValue(v));
  }
  return null;
}

// ---- GET document ----
function getDoc(docPath) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${BASE}/${docPath}`);
    const options = {
      hostname: url.hostname,
      path: url.pathname,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(JSON.parse(data));
        else if (res.statusCode === 404) resolve(null); // Document not found
        else reject(new Error(`HTTP ${res.statusCode}: ${data}`));
      });
    });
    req.on('error', reject);
    req.end();
  });
}

// ---- PATCH document ----
function patchDoc(docPath, body, updateMask = []) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    let urlStr = `${BASE}/${docPath}`;
    if (updateMask.length > 0) {
      const qs = updateMask.map(m => `updateMask.fieldPaths=${encodeURIComponent(m)}`).join('&');
      urlStr += `?${qs}`;
    }
    const url = new URL(urlStr);
    const options = {
      hostname: url.hostname,
      path: url.pathname + url.search,
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.statusCode);
        else reject(new Error(`HTTP ${res.statusCode}: ${data}`));
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

async function main() {
  console.log('Memulai injeksi video ke materials...\n');
  
  for (const [submoduleId, videos] of Object.entries(VIDEO_MAPPING)) {
    const docPath = `materials/${submoduleId}`;
    console.log(`Processing ${docPath}...`);
    
    try {
      const doc = await getDoc(docPath);
      if (!doc) {
        console.log(`  -> Dokumen tidak ditemukan, dilewati.`);
        continue;
      }
      
      let contentBlocks = [];
      if (doc.fields && doc.fields.content_blocks) {
        contentBlocks = fromFirestoreValue(doc.fields.content_blocks);
      }
      
      // Filter out existing videos to avoid duplicates
      const existingVideoUrls = new Set(
        contentBlocks.filter(b => b.type === 'video').map(b => b.url)
      );
      
      const newVideos = videos.filter(v => !existingVideoUrls.has(v.url));
      
      if (newVideos.length === 0) {
        console.log(`  -> Semua video sudah ada, tidak perlu update.`);
        continue;
      }
      
      // Insert new videos at the beginning of the content blocks
      const updatedBlocks = [...newVideos, ...contentBlocks];
      
      const payload = {
        name: doc.name,
        fields: {
          content_blocks: toFirestoreValue(updatedBlocks)
        }
      };
      
      await patchDoc(docPath, payload, ['content_blocks']);
      console.log(`  ✅ Berhasil menambahkan ${newVideos.length} video.`);
      
    } catch (e) {
      console.error(`  ❌ Error processing ${docPath}:`, e.message);
    }
  }
  
  console.log('\nSelesai!');
}

main().catch(err => { console.error('Unhandled error:', err); process.exit(1); });
