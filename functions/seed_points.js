// seed_points.js
// Gunakan Firestore REST API dengan token dari firebase-tools config
// Jalankan: node seed_points.js

const https = require('https');
const fs    = require('fs');
const path  = require('path');

const PROJECT = 'puebi-dev';
const BASE    = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

// ---- Baca access token dari firebase-tools config ----
const configPath = path.join(process.env.USERPROFILE || process.env.HOME, '.config', 'configstore', 'firebase-tools.json');
const config     = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const tokens     = config.tokens;
const ACCESS_TOKEN = tokens?.access_token;

if (!ACCESS_TOKEN) {
  console.error('Tidak dapat membaca access token. Coba jalankan: firebase login ulang.');
  process.exit(1);
}

// ---- Aturan Poin ----
const POINT_RULES = {
  cognitive_levels: {
    C1: 10,
    C2: 15,
    C3: 25,
    C4: 40,
    C5: 60,
    C6: 80
  },
  activities: {
    read_material: 5,
    watch_video: 5,
    menyelam_bonus: 100,
    decay_recovery_bonus: 50
  }
};

// Ubah JSON biasa menjadi format tipe data Firestore REST API
function toFirestoreValue(val) {
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  } else if (typeof val === 'string') {
    return { stringValue: val };
  } else if (typeof val === 'boolean') {
    return { booleanValue: val };
  } else if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  } else if (typeof val === 'object' && val !== null) {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { nullValue: null };
}

function toFirestoreDoc(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    fields[k] = toFirestoreValue(v);
  }
  return { fields };
}

// Upload document menggunakan PATCH agar document otomatis dibuat jika belum ada
function patchDoc(docPath, firestorePayload) {
  return new Promise((resolve, reject) => {
    const urlStr = `${BASE}/${docPath}`;
    const url = new URL(urlStr);

    const options = {
      hostname: url.hostname,
      port: 443,
      path: url.pathname,
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(data);
        } else {
          console.error(`\n[ERROR] HTTP ${res.statusCode} pada ${docPath}`);
          console.error('Response:', data);
          reject(new Error(`HTTP ${res.statusCode}`));
        }
      });
    });

    req.on('error', (e) => reject(e));
    req.write(JSON.stringify(firestorePayload));
    req.end();
  });
}

(async () => {
  try {
    console.log('[1/1] Upload dda_config/point_rules...');
    await patchDoc('dda_config/point_rules', toFirestoreDoc(POINT_RULES));

    console.log('\nBerhasil mengupload point rules!');
  } catch (error) {
    console.error('\nGagal:', error);
  }
})();
