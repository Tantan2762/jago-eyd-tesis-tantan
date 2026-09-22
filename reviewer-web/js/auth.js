// ============================================================
// Autentikasi Reviewer Panel via Firebase Firestore
// Collection: reviewer_accounts
// ============================================================

const SESSION_KEY = 'jago_eyd_reviewer_v1';

/**
 * Login function yang membaca langsung dari Firestore collection 'reviewer_accounts'
 * @param {string} username 
 * @param {string} password 
 * @returns {Promise<{success: boolean, message?: string, user?: object}>}
 */
async function login(username, password) {
  const u = username.trim().toLowerCase();
  const p = password.trim();

  if (!u || !p) {
    return { success: false, message: 'Username dan password wajib diisi.' };
  }

  try {
    if (typeof db === 'undefined' || !db) {
      throw new Error('Koneksi database Firestore belum siap.');
    }

    // 1. Coba cari document dengan ID = u (misal: 'admin_01')
    let docSnap = await db.collection('reviewer_accounts').doc(u).get();

    // 2. Jika tidak ditemukan via docId, coba query where('username', '==', u)
    if (!docSnap.exists) {
      const qSnap = await db.collection('reviewer_accounts').where('username', '==', u).limit(1).get();
      if (!qSnap.empty) {
        docSnap = qSnap.docs[0];
      }
    }

    if (!docSnap.exists) {
      return { success: false, message: 'Username atau password salah.' };
    }

    const data = docSnap.data() || {};
    if (String(data.password).trim() !== p) {
      return { success: false, message: 'Username atau password salah.' };
    }

    const session = {
      username: data.username || u,
      name: data.name || data.username || u,
      loginAt: Date.now()
    };

    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { success: true, user: session };

  } catch (err) {
    console.error('Error saat login Firestore:', err);
    return { success: false, message: `Gagal autentikasi: ${err.message}` };
  }
}

// ============================================================
// UI Utils: Sidebar Toggle
// ============================================================

function initSidebarState() {
  const layout = document.getElementById('appLayout');
  if (!layout) return;
  
  // Di layar HP, selalu sembunyikan sidebar saat pertama load. Di PC, ikuti last state.
  let isMinimized = window.innerWidth <= 768 ? true : (localStorage.getItem('sidebar_minimized') === 'true');
  
  if (isMinimized) {
    layout.classList.add('minimized');
  } else {
    layout.classList.remove('minimized');
  }
}

function toggleSidebar() {
  const layout = document.getElementById('appLayout');
  if (layout) {
    layout.classList.toggle('minimized');
    localStorage.setItem('sidebar_minimized', layout.classList.contains('minimized'));
  }
}

// Jalankan saat load
document.addEventListener('DOMContentLoaded', initSidebarState);

function logout() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch (_) {}
  window.location.href = 'index.html';
}

function getUser() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function requireAuth() {
  const user = getUser();
  if (!user) {
    window.location.href = 'index.html';
    return null;
  }
  // Auto-sync nama terbaru dari Firestore di background
  refreshUserProfile();
  return user;
}

/**
 * Mengambil nama terbaru dari collection 'reviewer_accounts' di Firestore
 * dan memperbarui tampilan header secara otomatis
 */
async function refreshUserProfile() {
  const user = getUser();
  if (!user || !user.username) return;

  try {
    if (typeof db !== 'undefined' && db) {
      const u = user.username.trim().toLowerCase();
      let docSnap = await db.collection('reviewer_accounts').doc(u).get();
      if (!docSnap.exists) {
        const qSnap = await db.collection('reviewer_accounts').where('username', '==', u).limit(1).get();
        if (!qSnap.empty) docSnap = qSnap.docs[0];
      }

      if (docSnap.exists) {
        const data = docSnap.data() || {};
        const freshName = data.name || data.username || u;
        if (user.name !== freshName) {
          user.name = freshName;
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
        }
        const welcomeEl = document.getElementById('welcomeText');
        if (welcomeEl) {
          welcomeEl.textContent = `👋 ${freshName}`;
        }
      }
    }
  } catch (err) {
    console.warn('Gagal memuat profil nama terbaru:', err);
  }
}
