---
name: drama-3d
description: Makes vertical 9:16 3D cartoon dialogue dramas (MP4, 1080x1920) purely from code, with outlined chibi characters and word-by-word captions. Use when the user asks for a cartoon drama or gives a story or dialogue to animate, in any language.
---

`<skill-root>` = the folder containing this file (read-only). Work in `/home/claude/job`, deliver from `/mnt/user-data/outputs`.
Runs offline with Python, numpy, Pillow, Playwright/Chromium and ffmpeg. No AI voice: use an attached recording or captions only.

# drama-3d: cara membuat drama kartun 3D dari cerita apa pun (9:16)

Ini **metode**, bukan template. Yang tetap: gaya gambar (toon + garis tepi, tokoh chibi empuk), subtitle kata per kata,
kartu catatan, sinkron suara, render. Yang **dibuat baru untuk setiap cerita**: latar, tokoh, benda, kamera, akting.
Jangan menyalin latar, tokoh, atau susunan contoh.

## Gaya tokoh (WAJIB untuk semua tokoh)
Semua tokoh, utama maupun pendukung, bergaya **chibi empuk** dari `engine/chibi.js`: kepala besar bulat, rambut dari
gumpalan lembut, mata oval hitam, tanpa hidung, mulut sederhana, tangan bulat, celana agak lebar, sepatu bersol putih,
garis tepi gelap. Selalu buat tokoh dengan `hero()` atau `person()`; jangan merakit manusia sendiri dari bola dan silinder.
Jalan, lambaian, dan ekspresi sudah ada di `pose`.

## Tokoh utama
Buat dengan `hero()`: desain netral (rambut pendek cokelat tua, kemeja abu kebiruan, celana abu gelap, sepatu abu muda).
Namanya dari cerita (bila tidak ada, "AKU"). Jaga tampilannya sama sepanjang satu cerita. Sesuaikan bila pengguna
atau adegan memintanya, mis. `hero({shirt:'#...'})`. Beri tokoh lain warna pakaian yang berbeda.

## Masuk akal dan tidak tembus (WAJIB)
Sebelum render, jalankan `build.py <folder>/story.json [--audio f] --cek`. Ulangi perbaikan sampai **CEK BERSIH**,
lalu periksa still dari dekat. Jangan menyerahkan video yang belum bersih. Pemeriksa mengecek badan, kepala, tangan,
kaki, dan benda pegang terhadap benda padat dan tokoh lain tiap 0,25 detik. Ia tidak melihat segalanya (mis. benda
lawan benda, rambut), jadi still tetap wajib dilihat.

- **Memegang benda:** selalu pakai `pose(t,{hold:'...'})`. Benda dan tangannya satu paket sehingga menempel.
  **Jangan pernah membuat jari**: tangan selalu bulat polos yang menempel di permukaan.
  Pilihan: `hp` (satu tangan), `hp2` (mengetik), `gelas`, `mangkuk`, `nampan` (mangkuk + botol obat), `buku`, `kertas`.
  Geser dengan `holdAt:[x,y,z]` (koordinat badan, z minimal 0.33). **Jangan** menaruh benda sendiri di dekat tangan:
  pasti mengambang atau tembus. Butuh benda pegang baru: tambah di `HOLD` pada `engine/chibi.js` (benda + tangan bulat yang
  menyentuh permukaannya), lalu periksa dari dekat.
- **Duduk:** `sit: tinggi permukaan atas dudukan` (mis. 0.47), `edge: jarak dari p ke tepi depan dudukan`.
  Contoh bangku kedalaman 0.5 berpusat z=-0.25: `p:[0,0,-.25], sit:.42, edge:.25`. Di depan dudukan harus kosong untuk kaki.
- **Selimut, meja, bantal** jangan menimpa atau melintasi badan; taruh di samping. Tokoh di belakang meja berjarak
  minimal jari-jari meja + 0.25.
- **Pintu:** `const d=doorway(x,zDinding,{warna}); d.buka(u)` membuat dinding berlubang sungguhan (jangan pasang
  dinding lain di z itu). Tokoh yang datang dari luar baru ditampilkan setelah pintu terbuka, lalu berjalan lurus lewat
  tengah lubang (dari z-0.9 ke z+0.65) sebelum berbelok.
- Benda yang memang boleh ditembus (tirai, asap): `soft(obj)`.

## Gerak yang meyakinkan (wajib diperiksa)
- **Jalan:** pakai `walk(t,dari,ke,t0,t1)` dan sebarkan ke pose: `pose(t,{...walk(...), mood})`. Tokoh menghadap arah
  jalannya (menjauh dari kamera = punggung terlihat). Jangan menggeser posisi dengan `lerp` sambil menghadap depan.
- **Memegang benda** (gagang, gelas, ponsel, tas): beri objek jangkar (`const a=new T.Group()` di benda itu, sumbu x
  searah batang yang digenggam) lalu `pose(t,{gripR:a})`; tangan menggenggam tepat di situ. Untuk sisi belakang pintu,
  jangkar diputar `rotation.y=Math.PI`. Berdirikan tokoh sekitar 0,45 di depan benda (bahu di x +-0,17).
  gripR = tangan di sisi +x lokal tokoh (kiri layar bila ia membelakangi kamera).
- Aksi penting pada benda diberi **insert dekat**: `focus:()=>{const p=jangkar.getWorldPosition(new T.Vector3());return[p.x,p.y,p.z]}`
  (mengikuti benda yang bergerak), h 1,2-1,35, **yaw sekitar -1 untuk gripR (+1 untuk gripL), lift 1,6** supaya tangan dan
  gagang terlihat, tidak tertutup lengan baju; `pose(...,{armOnly:true})` agar badan tidak menutupi. Periksa di still.
- Tokoh yang memegang benda bergerak harus ikut bergerak; lepas genggaman bila benda menjauh lebih dari jangkauan lengan.
- Urutan aksi masuk akal: mendekat, raih, pegang, gerakkan, lepas. Benda bergerak bersama tangan.

## Alur
1. **Bedah cerita.** Catat: tiap adegan (tempat, waktu), tokoh (umur, peran, sifat, pakaian), benda yang disebut dialog,
   momen penting (rahasia, kejutan, ancaman, pembalikan).
2. **Tulis `story.json`** di `/home/claude/job/`: title, badge, cast {id:{name, colors?}}, lines [{who, text, think?,
   card?{label,text}, start?, end?}], cards? [{at,end,label,text}], ending?{label,text}, file? (nama video).
   Teks dialog persis dari pengguna.
3. **Waktu dulu:** `python3 <skill-root>/build.py job/story.json --audio suara.mp3 --timing`
   (scene.js boleh masih kosong). Waktu ini dasar semua kamera dan akting.
4. **Tulis `scene.js`** di folder yang sama. `example/` hanya menunjukkan struktur.
5. **Still:** `... --snap 1,6,12,...` satu atau dua per adegan, baca `video.sheet.jpg`, perbaiki, ulangi.
6. **Render:** tanpa `--snap`; ulangi selama `LANJUT` (sekitar 0,4 detik per frame). `--draft` untuk pratinjau.
7. Kirim MP4 dari `/mnt/user-data/outputs` (bila terlalu besar: ffmpeg `-crf 22`).

## Isi scene.js
`export default async function(api){ ...; return { shots:[...], update(t,ctx){...} } }`

api: `T` (three.js), `box(w,h,d,warna,[x,y,z],induk?)`, `ball(r,warna,pos,induk?,garis?,skala?)`,
`cyl(rAtas,rBawah,tinggi,warna,pos,induk?)`, `mesh(geometri,warna,pos)`, `flat(lebar,dalam,warna,x,y,z)`,
`label(w,h,gambar,pos)` + `sign(teks,latar,huruf,tepi)`, `group(fn)`, `person(look)`, `place(benda,x,z,opsi)`,
`segment(mesh,a,b)`, `hero(look?)`, `walk(t,dari,ke,t0,t1)`, `lines`, `dur`, `cut(i)` (waktu pindah ke baris i), `ramp(t,a,b)`, `lerp`, `cl`.

- **Latar:** satu `group()` per tempat; di `update` tampilkan hanya yang dipakai (`g.visible=...`). Susun sendiri dari
  bentuk dasar; `engine/props.js` hanya pemercepat untuk perabot umum (baca daftar namanya di sana).
- **Tokoh:** `person({skin,hair,hairStyle,outfit,top,inner,pants,shoes,scale,acc})`.
  hairStyle: side long bob bun hijab bald cap. outfit: shirt jacket dress (rok: pants = warna kulit kaki).
  Warna hijab: `hijab:'#...'` (bawaan: senada baju).
  acc: blush glasses mustache goatee greybrows shades earring quiff apron stripe tie chain watch.
  Ciri khas lain ditempel ke `.body`, atau ke `.head` (titik nol = tengah kepala, jari-jari sekitar 0,36; puncak rambut
  sekitar y 0,45, jadi topi buatan sendiri dipasang pada tokoh `hairStyle:'bald'`). Anak: scale .72.
  Hewan atau makhluk lain: buat sendiri dengan bentuk dasar, gaya bulat yang sama.
- **pose(t,o):** p, ry, v (tampil), walk, sit, talk (dari `ctx.talk(id)`), mood (calm happy=mata tertawa joy=tertawa lebar smirk angry worry sad shock),
  look (-1..1), turn, nod, hl/hr (posisi tangan kiri/kanan), gripL/gripR (jangkar yang digenggam), phase, lean, sweat.
- **shots:** {at, focus:[x,y,z] atau fungsi t, h (tinggi pandang; angka atau [awal,akhir]), y (posisi fokus dari atas,
  0..1), yaw, lift, time (pagi siang sore malam), fade}.
- **update harus fungsi murni dari t** (tanpa Math.random atau penambahan tiap frame); render bisa dilanjutkan.

## Resep penyutradaraan
- Buka dengan wide yang langsung memperlihatkan tempat (h 6-7, y .6).
- Pembicara: close (h 2.3, y .38) berselang dengan medium (h 3) dan dua orang (h 4); yaw kecil ke arah lawan bicara.
- Potong kamera di `cut(i)`; baris di atas 5 detik dibagi dua potongan. Kamera selalu bergerak pelan.
- Benda yang disebut dialog diperlihatkan (insert) tepat saat disebut.
- Pendengar ikut bereaksi (mood, menoleh). Tokoh baru berjalan masuk, tidak muncul tiba-tiba.
- Isi hati: `think` (ungu, mulut diam). Fakta penting: kartu catatan. Tutup dengan pertanyaan atau pembalikan.
- Pindah tempat atau waktu: `fade:true` dan kartu judul adegan.

## Periksa sebelum render
Kartu ada di y 230-420 dan subtitle di y 1320-1480: jaga wajah di antaranya. Wajah pembicara tidak tertutup tiang atau
benda, tidak terpotong; tidak ada benda menembus tokoh; latar mengisi seluruh bingkai di setiap potongan.
Waktu dialog diperkirakan dari jeda rekaman, jadi minta pengguna mengecek sinkronisasi.
