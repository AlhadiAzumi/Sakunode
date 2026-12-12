# Maintenance Sakunode

Checklist ini dipakai untuk menjaga website dan bot tetap sehat. Jalankan dari root repo kecuali disebutkan lain.

## Setiap perubahan

```bash
npm test
npm run build
cd bot
npm test
npm run build
```

Pastikan semua tes lulus dan build selesai sebelum push.

## Setiap deploy

1. Deploy website dan bot dari branch `main` yang sama.
2. Buka `https://sakunode.web.id/` lalu cek bahwa aset `assets/index-*.js` berubah sesuai build terbaru.
3. Buka `https://botsakuflow.vercel.app/health`, harus membalas `{"ok":true,"mode":"live","botMode":"meta-cloud"}`.
4. Buka aplikasi, klik **Perbarui** kalau banner versi baru muncul.
5. Kirim satu transaksi dari WhatsApp, lalu cek lonceng dan notifikasi HP.

## Setiap bulan

- Jalankan `npm audit` di root dan `bot/`. Audit production harus bersih.
- Perbarui dependency minor dan patch dengan `npm update`, lalu ulangi tes dan build.
- Cek **Vercel → Functions → Logs** untuk `[Webhook Signature Ditolak]`, `[Meta Outbound Blocked]`, atau `[Web Push]` yang berulang.
- Cek masa berlaku token WhatsApp di Meta. Temporary token hanya 24 jam.
- Cek kuota Supabase, jumlah baris `notifications`, dan ukuran database.
- Pastikan `supabase/setup.sql` versi terbaru sudah dijalankan setelah ada perubahan skema.
- Cek halaman `/privacy` dan `/terms` masih membalas 200 dan informasinya masih benar.

## Setiap kuartal

- Review RLS dan grant di Supabase. Pastikan `service_role` tidak pernah masuk kode web.
- Rotasi `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, dan token WhatsApp bila perlu.
- Cek `push_subscriptions` yang menumpuk. Langganan mati dihapus otomatis saat push gagal 404 atau 410.
- Review ukuran bundle. Saat ini chunk utama sekitar 597 kB dan masih memicu peringatan Vite.
- Uji install PWA di Android dan desktop, termasuk notifikasi dan badge.
- Review akses GitHub dan Vercel untuk anggota yang sudah tidak aktif.

## Catatan audit saat ini

- Dependency production root dan bot bersih dari kerentanan.
- `npm audit` root masih menemukan 4 kerentanan moderate di dependency build `vite-plugin-pwa` dan `workbox-build` (`glob`, `minimatch`). Ini hanya dipakai saat build, bukan saat aplikasi berjalan. Jangan paksa override tanpa menguji build PWA.
- Update minor dan patch sudah dijalankan. Update major yang perlu diuji terpisah: `vite` 8, `@vitejs/plugin-react` 6, `vite-plugin-pwa` 2, `web-push` 4.
