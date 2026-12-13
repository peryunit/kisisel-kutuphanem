# Ücretsiz Bulut Kurulumu ve Yayınlama Rehberi (Supabase + Cloudflare Pages)

Bu rehber, **Kişisel Kütüphanem** uygulamasını ücretsiz planlar kullanarak buluta bağlamanız ve telefonunuzdan da erişebileceğiniz şekilde internette yayınlamanız için adım adım hazırlanmıştır.

> Uygulama, bu adımları yapmadan da **Yerel Mod**da (verileriniz tarayıcıda saklanarak) çalışmaya devam eder.

---

## Bölüm 1 — Ücretsiz Supabase Veritabanı ve Hesap Sistemi

1. [Supabase](https://supabase.com) sitesine gidip ücretsiz hesap oluşturun ve **New Project** butonuna tıklayın.
2. Proje adını `kisisel-kutuphanem` yazın, güçlü bir veritabanı şifresi belirleyin ve bölge olarak size yakın bir Avrupa bölgesi (ör. Frankfurt) seçin.
3. Proje hazır olduğunda sol menüden **SQL Editor** bölümünü açın ve **New query** diyerek projedeki şu dosyanın içeriğini kopyalayıp yapıştırın, ardından **Run** butonuna basın:
   - `supabase/migrations/001_initial_schema.sql`
4. Sol menüden **Project Settings → API** (veya **Data API / API Keys**) bölümüne girip şu iki bilgiyi kopyalayın:
   - **Project URL** (`https://...supabase.co`)
   - **anon / public key** *(Uyarı: `service_role` anahtarını asla kullanmayın ve paylaşmayın.)*
5. Proje klasörünüzdeki `.env.example` dosyasını `.env.local` adıyla kopyalayın ve içine bu iki değeri yazın:
   ```env
   VITE_SUPABASE_URL=https://PROJE-ID.supabase.co
   VITE_SUPABASE_ANON_KEY=BURAYA_ANON_KEY_GELECEK
   ```
6. Geliştirme sunucusunu yeniden başlattığınızda (`npm.cmd run dev`) sağ üstteki **Hesap / Yedek** butonundan giriş yapabilir, kayıt olabilir ve mevcut yerel kitaplarınızı **Yerel Verileri Buluta Aktar** butonuyla buluta taşıyabilirsiniz.

### Ücretsiz Plan Sınırları (Supabase Free)
- 500 MB PostgreSQL veritabanı
- 1 GB dosya depolama (kitap kapakları için `book-covers` alanı; uygulama yüklenen görselleri 2 MB sınırıyla kontrol eder)
- 50.000 aylık aktif kullanıcı

---

## Bölüm 2 — Ücretsiz İnternet Yayınlama (Cloudflare Pages)

Bilgisayarınız kapalıyken bile telefonunuzdan ve başka cihazlardan erişmek için:

1. Projeyi kendi GitHub deponuza yükleyin (`.env.local` dosyası `.gitignore` içinde olduğu için gizli kalır ve GitHub'a gönderilmez).
2. [Cloudflare Dashboard](https://dash.cloudflare.com) üzerinden ücretsiz hesap açıp sol menüden **Compute (Workers) → Workers & Pages** (veya **Workers & Pages**) bölümüne girin ve **Create** (veya **Create application**) butonuna tıklayın.
   - Açılan ekranda varsayılan olarak **Workers** sekmesi gelebilir. Üstteki **Pages** sekmesine tıklayın (veya sayfanın altındaki **"Looking to deploy Pages? Get started"** bağlantısını seçin), ardından **Import an existing Git repository / Connect to Git** diyerek `kisisel-kutuphanem` deponuzu seçin.
3. Kurulum ayarlarını şu şekilde girin:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. **Environment variables** bölümüne Supabase bilgilerinizi ekleyin:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. **Save and Deploy** butonuna basın. Kısa sürede size `https://kisisel-kutuphanem.pages.dev` gibi ücretsiz bir HTTPS adresi verilecektir.
6. Son olarak Supabase panelinde **Authentication → URL Configuration** bölümüne gidip Cloudflare Pages adresinizi **Site URL** ve **Redirect URLs** listesine ekleyin.
