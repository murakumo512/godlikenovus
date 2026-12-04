# Godlike Novus Esports — Official Web Platform & Deployment Guide

Platform web resmi **Godlike Novus Esports** berbasis **Next.js 16 (App Router + Turbopack)**, **React 19**, **Tailwind CSS v4**, dan **Framer Motion**. Seluruh konten (Roster, Divisi Game, Turnamen, Bracket, Store, Scrim Request, Management, Sponsor, dan Form Builder) dikelola langsung dari panel **`/admin`** dengan penyimpanan file JSON & media lokal yang ringan tanpa database eksternal.

> **Versi PDF Tutorial Lengkap:** [docs/SETUP-GUIDE-GODLIKENOVUS.pdf](./docs/SETUP-GUIDE-GODLIKENOVUS.pdf)

---

## 1. Struktur Halaman & Data Persistent

| Route | Fungsi |
|---|---|
| `/` | Landing page utama (Hero, Divisions Grid, Horizontal Scroll Events, Store Preview, Scrim, Sponsor) |
| `/games` & `/games/[slug]` | Direktori All Teams & halaman detail per divisi game (Roster, Coach, Sub-Team) |
| `/tournaments` | Halaman pendaftaran turnamen (Solo & Tim 5v5, Dynamic Form Builder + Upload SS) |
| `/bracket` | Bagan pertandingan (Bracket Tree) horizontal kiri-ke-kanan |
| `/store` & `/store/[id]` | Katalog merchandise & halaman detail produk + checkout WhatsApp |
| `/status` | Pusat Cek Status (Scrim Request + Public Scrim History, Status Pre Order, Status Tournament) |
| `/management` | Halaman struktur Management Godlike Novus |
| `/admin` | Panel CMS lengkap (CRUD Form Builder, Produk, Turnamen, Bracket, Order, Scrim, Analytics) |

### 3 Folder Wajib Persistent (Jangan Pernah Dihapus Saat Update!)
Aplikasi berjalan di container `node:22-alpine` pada port internal **`8080`** (di-publish ke host **`8088`**) dan membutuhkan 3 folder persistent:

1. `/home/godlikenovus/app` → di-mount ke `/app` (source code & hasil build `.next`)
2. `/home/godlikenovus/data` → di-mount ke `/app/data` (seluruh data JSON: `site-data.json`, order, scrim, pendaftar turnamen, akun admin, log)
3. `/home/godlikenovus/uploads` → di-mount ke `/app/public/uploads` (seluruh foto/video upload dari Admin & screenshot pendaftaran)

---

## 2. Bingung Pilih Setup untuk 1 PC Proxmox? (Baca Ini Dulu!)

Jika kamu hanya punya **1 PC yang diinstall Proxmox**, kamu **TIDAK HARUS membuat 2 VM** dan bahkan **TIDAK WAJIB pakai NFS**. Berikut perbandingan 3 opsi agar tidak bingung:

| Opsi | Arsitektur di Proxmox | Butuh NFS? | Cocok Untuk | Kelebihan & Catatan |
|---|---|---|---|---|
| **Opsi B1 (Rekomendasi 1 PC)** | **1 VM Ubuntu** (Docker + Portainer + Local Bind Mount) | **Tidak perlu** | 1 PC Proxmox, 1 node Docker | Paling simpel, paling cepat (disk langsung, 0 latency jaringan), paling hemat RAM/CPU. |
| **Opsi B2 (1 VM + NFS)** | **1 VM Ubuntu** (Docker + Portainer + NFS Server di VM yang sama) | Ya (di VM yang sama) | 1 PC yang rencananya nanti mau ditambah VM worker ke-2 | **Bisa banget langsung di 1 VM yang sama!** Tinggal export NFS dari VM itu lalu mount ke dirinya sendiri (`127.0.0.1` / IP LAN). |
| **Opsi A (NFS Terpisah)** | **2 VM / 2 Mesin Terpisah** (VM 1: Storage/NFS/CasaOS + VM 2: Docker Swarm/Portainer) | Ya (terpisah) | Multi-node Docker Swarm atau ingin pisah VM Storage & Compute | Storage aman terpisah saat VM compute di-rebuild; lebih mudah scale ke banyak worker node. |

> **Kesimpulan cepat untuk 1 PC Proxmox:**
> - Kalau hanya jalankan di **1 VM** → pakai **Opsi B1 (Local Bind Mount, tanpa NFS)**.
> - Kalau memang ingin ada **NFS di 1 VM yang sama** → bisa pakai **Opsi B2**, **tidak perlu bikin VM baru khusus NFS**.
> - Buat **2 VM (Opsi A)** hanya jika kamu memang ingin memisahkan server Storage/NAS (seperti CasaOS/TrueNAS) dari server Docker/Portainer.

---

## 3. Skenario A — Setup dengan NFS Terpisah + Portainer (Docker Swarm / Multi-Node)

Cocok untuk arsitektur 2 mesin/VM terpisah, misalnya:
- **Server Storage / NFS**: `192.168.200.2` (Ubuntu / CasaOS)
- **Server Compute / Portainer / Swarm**: `192.168.100.100` (Ubuntu Server)

### Langkah A1 — Setup NFS Server (`192.168.200.2`)

1. Install paket NFS Server dan Git:
```bash
sudo apt update && sudo apt install -y nfs-kernel-server git
```

2. Buat direktori persistent dan clone repository:
```bash
sudo mkdir -p /home/godlikenovus/app /home/godlikenovus/data /home/godlikenovus/uploads
sudo git clone https://github.com/murakumo512/godlikenovus.git /home/godlikenovus/app
sudo chmod -R 775 /home/godlikenovus/data /home/godlikenovus/uploads
```

3. Daftarkan folder ke `/etc/exports` (ganti `192.168.100.0/24` dengan subnet node Portainer kamu, atau `*` khusus jaringan internal lab):
```bash
sudo tee -a /etc/exports <<'EOF'
/home/godlikenovus/app      192.168.100.0/24(rw,sync,no_subtree_check,no_root_squash)
/home/godlikenovus/data     192.168.100.0/24(rw,sync,no_subtree_check,no_root_squash)
/home/godlikenovus/uploads  192.168.100.0/24(rw,sync,no_subtree_check,no_root_squash)
EOF

sudo exportfs -ra
sudo systemctl enable --now nfs-kernel-server
sudo exportfs -v
```

4. Build Next.js pertama kali langsung di server NFS (menggunakan Docker `node:22-alpine` agar tidak perlu install Node.js di host):
```bash
sudo docker run --dns 8.8.8.8 --dns 1.1.1.1 --rm \
  -v /home/godlikenovus/app:/app \
  -v /home/godlikenovus/data:/app/data \
  -v /home/godlikenovus/uploads:/app/public/uploads \
  -w /app node:22-alpine \
  sh -c "npm ci && npm run build"
```

### Langkah A2 — Setup Node Portainer / Docker Swarm (`192.168.100.100`)

1. Install Docker & `nfs-common` (wajib agar Docker bisa mount volume NFS):
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
sudo apt update && sudo apt install -y nfs-common
```

2. Uji koneksi ke NFS Server:
```bash
showmount -e 192.168.200.2
```
Pastikan ketiga path (`/home/godlikenovus/app`, `/data`, `/uploads`) muncul.

3. (Opsional untuk Swarm) Inisialisasi Swarm & buat network `proxy-net`:
```bash
sudo docker swarm init --advertise-addr 192.168.100.100
sudo docker network create --driver overlay --attachable proxy-net
```
*(Jika tidak pakai Swarm / pakai Docker standalone biasa, cukup: `sudo docker network create proxy-net`)*

4. Install **Portainer CE**:
```bash
sudo docker volume create portainer_data
sudo docker run -d -p 8000:8000 -p 9443:9443 \
  --name portainer --restart=always \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v portainer_data:/data \
  portainer/portainer-ce:latest
```
Buka Portainer di `https://192.168.100.100:9443` dan buat akun admin Portainer.

### Langkah A3 — Deploy Stack di Portainer (NFS Terpisah)

Di Portainer, buka **Stacks → Add stack**, beri nama **`godlikenovus`**, lalu tempel YAML berikut (sesuaikan IP `192.168.200.2` & hostname node):

```yaml
version: "3.8"

services:
  web:
    image: node:22-alpine
    working_dir: /app
    command: sh -c "if [ ! -d node_modules/next ]; then npm install --include=dev; fi && if [ ! -f .next/BUILD_ID ]; then npm run build; fi && npx next start -H 0.0.0.0 -p 8080"
    stop_grace_period: 30s
    environment:
      TZ: "Asia/Jakarta"
      PORT: "8080"
      HOSTNAME: "0.0.0.0"
    ports:
      - target: 8080
        published: 8088
        protocol: tcp
        mode: ingress
    volumes:
      - /etc/localtime:/etc/localtime:ro
      - godlike_app_nfs:/app
      - godlike_uploads_nfs:/app/public/uploads
      - godlike_data_nfs:/app/data
    networks:
      - proxy-net
    deploy:
      replicas: 1
      placement:
        constraints:
          - node.hostname == ubuntu-swarm1
      restart_policy:
        condition: any

networks:
  proxy-net:
    external: true

volumes:
  godlike_app_nfs:
    driver: local
    driver_opts:
      type: "nfs"
      o: "addr=192.168.200.2,nfsvers=4,rw,tcp,hard,timeo=600,retrans=2,noatime,nodiratime,rsize=1048576,wsize=1048576,actimeo=60"
      device: ":/home/godlikenovus/app"

  godlike_uploads_nfs:
    driver: local
    driver_opts:
      type: "nfs"
      o: "addr=192.168.200.2,nfsvers=4,rw,tcp,hard,timeo=600,retrans=2,noatime,nodiratime,rsize=1048576,wsize=1048576,actimeo=60"
      device: ":/home/godlikenovus/uploads"

  godlike_data_nfs:
    driver: local
    driver_opts:
      type: "nfs"
      o: "addr=192.168.200.2,nfsvers=4,rw,tcp,hard,timeo=600,retrans=2,noatime,nodiratime,rsize=1048576,wsize=1048576,actimeo=60"
      device: ":/home/godlikenovus/data"
```

Klik **Deploy the stack**. Aplikasi langsung aktif di `http://192.168.100.100:8088`.

---

## 4. Skenario B — Setup di 1 PC Proxmox / Baremetal yang Sama (1 VM Saja)

### Persiapan VM di Proxmox VE
Buat **1 VM Ubuntu Server 24.04 LTS** di Proxmox dengan rekomendasi minimal:
- **CPU**: 2–4 Cores (tipe `host`)
- **RAM**: 4–8 GB (minimal 4 GB agar `next build` lancar)
- **Disk**: 40 GB+ (VirtIO SCSI, SSD Emulation)
- **Network**: `vmbr0` (Bridge LAN, beri IP static mis. `192.168.1.50`)

Masuk SSH ke VM tersebut, lalu install Docker + Git + Portainer:
```bash
sudo apt update && sudo apt install -y git curl ca-certificates
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
# Logout & login ulang agar grup docker aktif

sudo docker volume create portainer_data
sudo docker run -d -p 8000:8000 -p 9443:9443 \
  --name portainer --restart=always \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v portainer_data:/data \
  portainer/portainer-ce:latest
```

Siapkan folder & build awal aplikasi:
```bash
sudo mkdir -p /home/godlikenovus/app /home/godlikenovus/data /home/godlikenovus/uploads
sudo git clone https://github.com/murakumo512/godlikenovus.git /home/godlikenovus/app
sudo chmod -R 775 /home/godlikenovus/data /home/godlikenovus/uploads

sudo docker run --dns 8.8.8.8 --dns 1.1.1.1 --rm \
  -v /home/godlikenovus/app:/app \
  -v /home/godlikenovus/data:/app/data \
  -v /home/godlikenovus/uploads:/app/public/uploads \
  -w /app node:22-alpine \
  sh -c "npm ci && npm run build"
```

---

### Sub-Opsi B1 — 1 VM Tanpa NFS (Local Bind Mount — PALING DIREKOMENDASIKAN)

Buka Portainer (`https://<IP_VM>:9443`) → **Stacks → Add stack** → nama **`godlikenovus`** → tempel YAML ini:

```yaml
services:
  web:
    image: node:22-alpine
    container_name: godlikenovus_web
    working_dir: /app
    command: sh -c "if [ ! -d node_modules/next ]; then npm install --include=dev; fi && if [ ! -f .next/BUILD_ID ]; then npm run build; fi && npx next start -H 0.0.0.0 -p 8080"
    restart: unless-stopped
    stop_grace_period: 30s
    environment:
      TZ: "Asia/Jakarta"
      PORT: "8080"
      HOSTNAME: "0.0.0.0"
    ports:
      - "8088:8080"
    volumes:
      - /etc/localtime:/etc/localtime:ro
      - /home/godlikenovus/app:/app
      - /home/godlikenovus/data:/app/data
      - /home/godlikenovus/uploads:/app/public/uploads
```

> **Kenapa Opsi B1 terbaik untuk 1 PC?** Tidak perlu service NFS, tidak ada risiko *stale NFS handle* saat reboot, I/O disk 100% native, dan mudah di-backup via Proxmox VM Snapshot!

---

### Sub-Opsi B2 — 1 VM dengan Portainer + NFS Server di VM yang Sama

Jika kamu tetap ingin menjalankan **NFS Server + Portainer di 1 VM yang sama** (misalnya agar nanti bisa langsung tambah VM Worker ke-2 di Proxmox tanpa memindah storage):

1. Install NFS Server & Client di VM tersebut:
```bash
sudo apt update && sudo apt install -y nfs-kernel-server nfs-common
```

2. Export folder ke localhost & subnet LAN (misal `192.168.1.0/24`):
```bash
sudo tee -a /etc/exports <<'EOF'
/home/godlikenovus/app      127.0.0.1(rw,sync,no_subtree_check,no_root_squash) 192.168.1.0/24(rw,sync,no_subtree_check,no_root_squash)
/home/godlikenovus/data     127.0.0.1(rw,sync,no_subtree_check,no_root_squash) 192.168.1.0/24(rw,sync,no_subtree_check,no_root_squash)
/home/godlikenovus/uploads  127.0.0.1(rw,sync,no_subtree_check,no_root_squash) 192.168.1.0/24(rw,sync,no_subtree_check,no_root_squash)
EOF

sudo exportfs -ra
sudo systemctl enable --now nfs-kernel-server
```

3. Pastikan service `docker` menunggu `nfs-server` saat VM reboot (agar tidak gagal mount setelah mati lampu):
```bash
sudo mkdir -p /etc/systemd/system/docker.service.d
sudo tee /etc/systemd/system/docker.service.d/wait-nfs.conf <<'EOF'
[Unit]
After=nfs-server.service
Wants=nfs-server.service
EOF
sudo systemctl daemon-reload
```

4. Deploy Stack di Portainer dengan `addr=192.168.1.50` (IP LAN VM itu sendiri, agar nanti siap dipakai VM worker lain juga):
```yaml
services:
  web:
    image: node:22-alpine
    container_name: godlikenovus_web
    working_dir: /app
    command: sh -c "if [ ! -d node_modules/next ]; then npm install --include=dev; fi && if [ ! -f .next/BUILD_ID ]; then npm run build; fi && npx next start -H 0.0.0.0 -p 8080"
    restart: unless-stopped
    environment:
      TZ: "Asia/Jakarta"
      PORT: "8080"
      HOSTNAME: "0.0.0.0"
    ports:
      - "8088:8080"
    volumes:
      - /etc/localtime:/etc/localtime:ro
      - godlike_app_nfs:/app
      - godlike_uploads_nfs:/app/public/uploads
      - godlike_data_nfs:/app/data

volumes:
  godlike_app_nfs:
    driver: local
    driver_opts:
      type: "nfs"
      o: "addr=192.168.1.50,nfsvers=4,rw,tcp,hard,timeo=600,retrans=2"
      device: ":/home/godlikenovus/app"
  godlike_uploads_nfs:
    driver: local
    driver_opts:
      type: "nfs"
      o: "addr=192.168.1.50,nfsvers=4,rw,tcp,hard,timeo=600,retrans=2"
      device: ":/home/godlikenovus/uploads"
  godlike_data_nfs:
    driver: local
    driver_opts:
      type: "nfs"
      o: "addr=192.168.1.50,nfsvers=4,rw,tcp,hard,timeo=600,retrans=2"
      device: ":/home/godlikenovus/data"
```

---

## 5. Menghubungkan ke Domain (`https://godlike.web.id`)

### Cara 1 — Cloudflare Tunnel (Paling Aman, Tanpa Port Forwarding Router)
1. Buka **Cloudflare Zero Trust → Networks → Tunnels → Create a tunnel**.
2. Jalankan container `cloudflared` di Portainer atau langsung di VM.
3. Tambahkan **Public Hostname**:
   - Domain: `godlike.web.id`
   - Service Type: `HTTP`
   - URL: `192.168.1.50:8088` (atau `godlikenovus_web:8080` jika satu network Docker).

### Cara 2 — Nginx Proxy Manager (Reverse Proxy)
- Forward Hostname/IP: `192.168.1.50`
- Forward Port: `8088`
- Aktifkan **Block Common Exploits**, **WebSockets Support**, dan **Force SSL (Let's Encrypt)**.

---

## 6. Cara Update Aplikasi (Tanpa Menghapus Data & Upload)

Saat ada update baru di GitHub:

```bash
# 1. Tarik kode terbaru di mesin tempat /home/godlikenovus/app berada
cd /home/godlikenovus/app
sudo git pull origin main

# 2. Rebuild Next.js via Docker (data & uploads tetap aman)
sudo docker run --dns 8.8.8.8 --dns 1.1.1.1 --rm \
  -v /home/godlikenovus/app:/app \
  -v /home/godlikenovus/data:/app/data \
  -v /home/godlikenovus/uploads:/app/public/uploads \
  -w /app node:22-alpine \
  sh -c "npm ci && npm run build"

# 3. Restart container / service
# Jika Docker Standalone / Portainer biasa:
sudo docker restart godlikenovus_web

# Jika Docker Swarm:
sudo docker service update --force godlikenovus_web
```

---

## 7. Backup & Restore Data

Cukup backup 2 folder ini secara berkala (misalnya via cron harian):
```bash
sudo tar -czf /home/backup-godlike-$(date +%F).tar.gz \
  /home/godlikenovus/data \
  /home/godlikenovus/uploads
```
Untuk restore di server baru:
```bash
sudo tar -xzf /home/backup-godlike-YYYY-MM-DD.tar.gz -C /
```

---

## 8. Troubleshooting Umum

| Masalah | Penyebab | Solusi |
|---|---|---|
| `npm run build` gagal download Google Fonts | DNS host/Docker tidak bisa resolve internet | Tambahkan `--dns 8.8.8.8 --dns 1.1.1.1` pada perintah `docker run`. |
| `Permission denied` saat upload foto di `/admin` | Permission folder `uploads` / `data` terlalu ketat | Jalankan `sudo chmod -R 775 /home/godlikenovus/data /home/godlikenovus/uploads`. |
| Portainer gagal start stack dengan error NFS | Paket `nfs-common` belum terinstall di node Docker | Jalankan `sudo apt install -y nfs-common` lalu redeploy stack. |
| Container gagal mount NFS setelah VM reboot (Opsi B2) | Docker start lebih cepat dari `nfs-server` | Tambahkan systemd drop-in `After=nfs-server.service` (lihat Langkah B2 no. 3). |
| Halaman masih menampilkan versi lama setelah deploy | Browser cache atau container belum di-restart | Jalankan `docker restart godlikenovus_web` (atau `docker service update --force godlikenovus_web`) lalu hard refresh (`Ctrl+Shift+R`). |
