// seed_qmatrix_rest.js
// Gunakan Firestore REST API dengan token dari firebase-tools config
// Jalankan: node seed_qmatrix_rest.js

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

// ---- Q-Matrix Colab (format array [Increase, Decrease, Maintain]) ----
const COLAB_Q_MATRIX = {
  "Low_M-Easy_D-Anxiety_Zone":      [334.6133388650977,  456.5926776385068,  340.4181916234463],
  "Low_M-Easy_D-Bored_Zone":        [432.1967910313905,  357.38852419827117, 370.88641689666986],
  "Low_M-Easy_D-In_Flow_Zone":      [340.7057363446053,  342.16897871732874, 447.38153687398204],
  "Low_M-Normal_D-Anxiety_Zone":    [290.5269341474916,  462.0325807027523,  354.3924404385953],
  "Low_M-Normal_D-Bored_Zone":      [154.16598596246493, 173.9696290396118,  372.60237541172603],
  "Low_M-Normal_D-In_Flow_Zone":    [287.3926878576067,  269.3726263768196,  419.71903054475894],
  "Low_M-Hard_D-Anxiety_Zone":      [73.46715954379832,  407.3313665792997,  145.06698790687992],
  "Low_M-Hard_D-Bored_Zone":        [376.3390458487566,  4.120938459915755,  57.36381982606777],
  "Low_M-Hard_D-In_Flow_Zone":      [7.048845027843417,  -4.962668000000001, 377.6357534985839],
  "Medium_M-Easy_D-Anxiety_Zone":   [364.96833563799476, 466.69213561873164, 393.3928167966591],
  "Medium_M-Easy_D-Bored_Zone":     [511.631257368477,   372.40424350151983, 438.94129336673114],
  "Medium_M-Easy_D-In_Flow_Zone":   [415.32326934916046, 399.3769904044056,  463.6958374635357],
  "Medium_M-Normal_D-Anxiety_Zone": [408.1868456555581,  475.8586503533951,  428.0264920358076],
  "Medium_M-Normal_D-Bored_Zone":   [459.1240368845354,  371.7503907475592,  413.6783003283045],
  "Medium_M-Normal_D-In_Flow_Zone": [433.10607867190424, 413.3715297131616,  499.1745913739763],
  "Medium_M-Hard_D-Anxiety_Zone":   [379.0063564259353,  491.2437742617833,  455.62212649216485],
  "Medium_M-Hard_D-Bored_Zone":     [453.7199252047476,  267.4201610971665,  105.3536427349824],
  "Medium_M-Hard_D-In_Flow_Zone":   [418.17017426061057, 431.40167663437694, 469.60114380884204],
  "High_M-Easy_D-Anxiety_Zone":     [168.7409138895884,  475.09222628173063, 188.91947555625924],
  "High_M-Easy_D-Bored_Zone":       [508.2836397254407,  399.5121796573015,  435.31667968555126],
  "High_M-Easy_D-In_Flow_Zone":     [372.3764084857641,  357.45512923528213, 478.5127025849288],
  "High_M-Normal_D-Anxiety_Zone":   [424.8216418688394,  476.9430073274217,  445.9565667645844],
  "High_M-Normal_D-Bored_Zone":     [585.6484859528011,  400.0657675650511,  458.8603794294152],
  "High_M-Normal_D-In_Flow_Zone":   [461.863080570438,   408.7505643328378,  517.4281836962787],
  "High_M-Hard_D-Anxiety_Zone":     [471.3887751044644,  531.7195214387457,  480.58383155677114],
  "High_M-Hard_D-Bored_Zone":       [550.0130043080437,  441.8109515452232,  502.3695117616845],
  "High_M-Hard_D-In_Flow_Zone":     [463.92731341019083, 458.6854686612917,  559.6040963412652],
};

// ---- Derive policy (argmax) ----
const ACTION_LABELS = ['Increase', 'Decrease', 'Maintain'];
const Q_TABLE = {};
for (const [state, vals] of Object.entries(COLAB_Q_MATRIX)) {
  Q_TABLE[state] = ACTION_LABELS[vals.indexOf(Math.max(...vals))];
}

// ---- Convert ke Firestore REST value format ----
function toFirestoreDoc(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (Array.isArray(v)) {
      fields[k] = { arrayValue: { values: v.map(n => ({ doubleValue: n })) } };
    } else if (typeof v === 'string') {
      fields[k] = { stringValue: v };
    } else if (typeof v === 'number') {
      fields[k] = { doubleValue: v };
    } else if (typeof v === 'object' && v !== null) {
      fields[k] = { mapValue: { fields: toFirestoreDoc(v).fields } };
    }
  }
  return { fields };
}

// ---- PATCH dokumen ke Firestore REST ----
function patchDoc(docPath, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const url     = new URL(`${BASE}/${docPath}`);
    const options = {
      hostname: url.hostname,
      path:     url.pathname,
      method:   'PATCH',
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'Content-Type':  'application/json',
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

// ---- Metadata doc ----
const METADATA = {
  model_version:           { integerValue: '1' },
  source:                  { stringValue: 'colab_20000_episodes' },
  trained_at_iso:          { stringValue: '2026-08-08T17:05:45.217598' },
  trained_at_wib:          { stringValue: '8/8/2026 17.05.45 WIB (Colab seed)' },
  num_episodes:            { integerValue: '20000' },
  policy_alignment_pct:    { stringValue: '96.3%' },
  total_inferences_served: { integerValue: '0' },
  note:                    { stringValue: 'Q-Matrix dari 20.000 episode Google Colab. Warm start untuk Cloud Function retraining.' },
};

async function main() {
  console.log('Memulai seed Q-Matrix Colab ke Firestore (via REST API)...\n');

  console.log('[1/3] Upload dda_config/q_matrix...');
  await patchDoc('dda_config/q_matrix', toFirestoreDoc(COLAB_Q_MATRIX));
  console.log('     ✅ q_matrix tersimpan (27 state x array[3])');

  console.log('[2/3] Upload dda_config/q_table...');
  await patchDoc('dda_config/q_table', toFirestoreDoc(Q_TABLE));
  console.log('     ✅ q_table tersimpan (27 state x policy string)');

  console.log('[3/3] Update dda_config/_metadata...');
  await patchDoc('dda_config/_metadata', { fields: METADATA });
  console.log('     ✅ _metadata tersimpan');

  console.log('\n🎉 Seed selesai!\n');
  console.log('Policy yang di-seed dari Colab:');
  for (const [state, action] of Object.entries(Q_TABLE)) {
    console.log(`  ${state.padEnd(38)} → ${action}`);
  }
}

main().catch((err) => { console.error('\n❌ Error:', err.message); process.exit(1); });
