const currentUser = requireAuth();
if (currentUser) {
  const welcomeEl = document.getElementById('welcomeText');
  if (welcomeEl) welcomeEl.textContent = `👋 ${currentUser.name}`;

  document.addEventListener('DOMContentLoaded', () => {
    loadDDALogs();
    loadRLPolicy();
  });
}

let flowChartInstance = null;
let actionChartInstance = null;

async function loadRLPolicy() {
  try {
    const metaDoc = await db.collection('dda_config').doc('_metadata').get();
    if (!metaDoc.exists) return;
    const data = metaDoc.data();
    
    document.getElementById('rlModelVersion').textContent = `Versi ${data.model_version || 1}`;
    document.getElementById('rlLastUpdate').textContent = data.trained_at_wib || '-';
    document.getElementById('rlTotalSteps').textContent = (data.training_steps || 0).toLocaleString('id-ID');
    
    if (data.flow_theory_consistency) {
      document.getElementById('rlConsistency').textContent = data.flow_theory_consistency.rate_pct || '-';
    }

    const policy = data.current_policy_snapshot;
    if (policy) {
      const tbody = document.getElementById('rlTableBody');
      tbody.innerHTML = '';
      
      Object.entries(policy).forEach(([state, action]) => {
        const parts = state.split('-');
        if (parts.length !== 3) return;
        
        const mastery = parts[0].replace('_M', '');
        const diff = parts[1].replace('_D', '');
        const flow = parts[2].replace('_Zone', '').replace('_', ' ');
        
        const flowBadge = `<span class="zone-badge zone-${parts[2]}">${flow}</span>`;
        const actionBadge = `<span class="action-badge action-${action}">${action}</span>`;
        
        const tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid #F0F0F0';
        tr.innerHTML = `
          <td style="padding: 10px 12px; font-weight:600;">${mastery}</td>
          <td style="padding: 10px 12px;">${diff}</td>
          <td style="padding: 10px 12px;">${flowBadge}</td>
          <td style="padding: 10px 12px;">${actionBadge}</td>
        `;
        tbody.appendChild(tr);
      });
    }
  } catch (err) {
    console.error('Gagal memuat RL Policy:', err);
  }
}

async function loadDDALogs() {
  const tableBody = document.getElementById('logTableBody');
  const logCountSpan = document.getElementById('logCount');
  const loadingOverlay = document.getElementById('loadingOverlay');

  loadingOverlay.style.display = 'flex';

  const CACHE_KEY = 'dda_logs_data_v2';
  const CACHE_TIME_KEY = 'dda_logs_time_v2';
  const CACHE_DURATION = 12 * 60 * 60 * 1000; // 12 jam
  const now = Date.now();
  const cachedTime = localStorage.getItem(CACHE_TIME_KEY);

  let logsData = [];

  const TEST_EMAILS = [
    'jagoeydtesting@gmail.com',
    'eydeydeyd@gmail.com',
    'putri.atina@gmail.com',
    '33222314@std.stei.itb.ac.id',
    'moreatina23@gmail.com'
  ];

  try {
    let excludedUids = [];
    try {
      const snap = await db.collection('user').where('email', 'in', TEST_EMAILS).get();
      snap.forEach(doc => excludedUids.push(doc.id));
      console.log("[DDA] Excluded UIDs:", excludedUids);
    } catch (e) {
      console.warn("Gagal fetch excluded UIDs:", e);
    }

    // Gunakan cache jika belum 12 jam
    if (cachedTime && (now - parseInt(cachedTime)) < CACHE_DURATION) {
      const allCached = JSON.parse(localStorage.getItem(CACHE_KEY));
      // filter excluded UIDs
      logsData = allCached.filter(log => !excludedUids.includes(log.user_id));
    } else {
      // Jika sudah kedaluwarsa, tarik data baru dari server (tidak realtime)
      const snapshot = await db.collection('dda_logs')
        .orderBy('timestamp', 'desc')
        .limit(500)
        .get();
        
      const allLogsToCache = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        allLogsToCache.push({
          flow_zone: d.flow_zone,
          action_taken: d.action_taken,
          mastery_level: d.mastery_level,
          next_difficulty: d.next_difficulty,
          user_id: d.user_id,
          source: d.source,
          timestamp_ms: d.timestamp ? d.timestamp.toMillis() : null
        });
      });

      logsData = allLogsToCache.filter(log => !excludedUids.includes(log.user_id));
      localStorage.setItem(CACHE_KEY, JSON.stringify(logsData));
      localStorage.setItem(CACHE_TIME_KEY, now.toString());
    }

    loadingOverlay.style.display = 'none';

    if (logsData.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 20px;">Belum ada log DDA yang terekam.</td></tr>';
      logCountSpan.textContent = `0 log`;
      return;
    }

    logCountSpan.textContent = `${logsData.length} log (Cached 12h)`;
    tableBody.innerHTML = '';

    let flowCounts = { In_Flow_Zone: 0, Bored_Zone: 0, Anxiety_Zone: 0 };
    let actionCounts = { Maintain: 0, Increase: 0, Decrease: 0 };

    let count = 0;
    for (const data of logsData) {
      const flowZone = data.flow_zone;
      const action = data.action_taken;
      
      if (flowCounts[flowZone] !== undefined) flowCounts[flowZone]++;
      if (actionCounts[action] !== undefined) actionCounts[action]++;
      
      if (count < 100) {
        let timeString = '-';
        if (data.timestamp_ms) {
            const date = new Date(data.timestamp_ms);
            timeString = date.toLocaleString('id-ID', {
                year: 'numeric', month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit', second: '2-digit'
            });
        }
  
        const fzRender = String(flowZone || '-');
        const flowBadge = `<span class="zone-badge zone-${fzRender}">${fzRender.replace('_Zone', '').replace('_', ' ')}</span>`;
  
        const actRender = String(action || '-');
        const actionBadge = `<span class="action-badge action-${actRender}">${actRender}</span>`;
  
        const mastery = data.mastery_level ? String(data.mastery_level).replace('_M', '') : '-';
        const nextDiff = data.next_difficulty ? String(data.next_difficulty).replace('_D', '') : '-';
        const userIdText = String(data.user_id || 'Unknown').substring(0,8);
  
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${timeString}</td>
          <td><span style="font-family:monospace; font-size:12px; color:var(--text-muted)">${userIdText}</span></td>
          <td style="font-weight:600;">${mastery}</td>
          <td>${flowBadge}</td>
          <td>${actionBadge}</td>
          <td style="font-weight:700; color:var(--primary)">${nextDiff}</td>
          <td style="font-size:12px;">${data.source || '-'}</td>
        `;
        tableBody.appendChild(tr);
      }
      count++;
    }

    renderCharts(flowCounts, actionCounts);

  } catch (error) {
    console.error('Error memuat DDA Logs:', error);
    tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color:red;">Gagal memuat log. Periksa koneksi.</td></tr>';
    loadingOverlay.style.display = 'none';
  }
}

function renderCharts(flowCounts, actionCounts) {
  const ctxFlow = document.getElementById('flowChart').getContext('2d');
  const ctxAction = document.getElementById('actionChart').getContext('2d');

  if (flowChartInstance) flowChartInstance.destroy();
  if (actionChartInstance) actionChartInstance.destroy();

  flowChartInstance = new Chart(ctxFlow, {
    type: 'doughnut',
    data: {
      labels: ['In Flow', 'Boredom', 'Anxiety'],
      datasets: [{
        data: [flowCounts.In_Flow_Zone, flowCounts.Bored_Zone, flowCounts.Anxiety_Zone],
        backgroundColor: ['#4CAF50', '#FFC107', '#F44336'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } }
    }
  });

  actionChartInstance = new Chart(ctxAction, {
    type: 'bar',
    data: {
      labels: ['Maintain', 'Increase', 'Decrease'],
      datasets: [{
        label: 'Frekuensi Tindakan',
        data: [actionCounts.Maintain, actionCounts.Increase, actionCounts.Decrease],
        backgroundColor: ['#2196F3', '#F44336', '#FF9800'],
        borderRadius: 6
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } }
    }
  });
}

