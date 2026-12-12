#!/usr/bin/env bash
set -euo pipefail

PUBLIC_IP="${1:-157.20.96.97}"
DOMAIN="${PUBLIC_IP//./-}.sslip.io"
APP_DIR="/opt/jagoeyd"
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "============================================================"
echo "  SETUP VPS JAGOEYD (Ollama qwen2.5:3b + RAG + HTTPS)"
echo "  Public IP : ${PUBLIC_IP}"
echo "  HTTPS URL : https://${DOMAIN}/api/feedback"
echo "============================================================"

# 1. Buat Swap 2 GB sebagai pengaman RAM 4 GB
if ! swapon --show | grep -q '/swapfile'; then
  echo "[1/6] Membuat 2 GB swapfile..."
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
else
  echo "[1/6] Swapfile sudah aktif."
fi

# 2. Install dependensi dasar (curl, python3, caddy)
echo "[2/6] Install curl, python3, dan Caddy (HTTPS otomatis)..."
apt-get update -y
apt-get install -y curl python3 debian-keyring debian-archive-keyring apt-transport-https ca-certificates gnupg
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

# 3. Install Ollama & tarik model qwen2.5:3b
echo "[3/6] Install Ollama & unduh model qwen2.5:3b..."
if ! command -v ollama >/dev/null 2>&1; then
  curl -fsSL https://ollama.com/install.sh | sh
fi

# Jaga model tetap hangat di RAM agar respons siswa cepat (tanpa cold-start)
mkdir -p /etc/systemd/system/ollama.service.d
cat >/etc/systemd/system/ollama.service.d/override.conf <<'EOF'
[Service]
Environment="OLLAMA_KEEP_ALIVE=-1"
Environment="OLLAMA_NUM_PARALLEL=2"
EOF
systemctl daemon-reload
systemctl enable ollama
systemctl restart ollama

# Tunggu Ollama siap
for i in $(seq 1 20); do
  if curl -sf http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

ollama pull qwen2.5:3b

# 4. Salin file aplikasi ke /opt/jagoeyd & buat systemd service
echo "[4/6] Menyiapkan service jagoeyd-rag..."
mkdir -p "${APP_DIR}"
cp "${SRC_DIR}/rag_service_vps.py" "${APP_DIR}/rag_service_vps.py"
cp "${SRC_DIR}/ragKnowledgeBase.json" "${APP_DIR}/ragKnowledgeBase.json"

cat >/etc/systemd/system/jagoeyd-rag.service <<EOF
[Unit]
Description=JagoEYD RAG Feedback Service (Ollama qwen2.5:3b)
After=network.target ollama.service
Requires=ollama.service

[Service]
Type=simple
WorkingDirectory=${APP_DIR}
ExecStart=/usr/bin/python3 -u ${APP_DIR}/rag_service_vps.py
Restart=always
RestartSec=3
Environment="PYTHONUNBUFFERED=1"
Environment="OLLAMA_MODEL=qwen2.5:3b"
Environment="PORT=5000"

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable jagoeyd-rag
systemctl restart jagoeyd-rag

# 5. Konfigurasi Caddy untuk HTTPS otomatis permanen
echo "[5/6] Mengaktifkan HTTPS otomatis di https://${DOMAIN}..."
cat >/etc/caddy/Caddyfile <<EOF
${DOMAIN} {
    reverse_proxy 127.0.0.1:5000
}
EOF

# Buka firewall jika ufw aktif
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp
  ufw allow 443/tcp
fi

systemctl enable caddy
systemctl restart caddy

# 6. Warm-up model & cek status
echo "[6/6] Memanaskan model qwen2.5:3b & mengecek endpoint..."
sleep 5
curl -s http://127.0.0.1:5000/health || true
echo ""
echo "Mengecek HTTPS (tunggu sertifikat SSL terbit)..."
for i in $(seq 1 12); do
  if curl -sf "https://${DOMAIN}/health" >/dev/null 2>&1; then
    echo ""
    echo "============================================================"
    echo "  BERHASIL! SERVER JAGOEYD 24/7 SUDAH AKTIF!"
    echo "  Masukkan URL ini ke Firestore settings/default -> rag_server_url:"
    echo ""
    echo "    https://${DOMAIN}/api/feedback"
    echo ""
    echo "============================================================"
    exit 0
  fi
  sleep 5
done

echo ""
echo "============================================================"
echo "  Service lokal sudah aktif di port 5000, tapi HTTPS Caddy"
echo "  masih menunggu sertifikat SSL. Cek log dengan:"
echo "    sudo journalctl -u caddy -n 30 --no-pager"
echo "  URL target: https://${DOMAIN}/api/feedback"
echo "============================================================"
