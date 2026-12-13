# Kişisel Kütüphanem

Evdeki fiziksel kitaplığınızı dijital ortama taşıyan, okuma alışkanlıklarınızı takip etmenizi sağlayan modern web uygulaması.

## Mevcut Sürüm (Aşama 5 — Bulut Altyapısı ve Yedekleme)

Bu sürümde aşağıdakiler kurulmuş ve doğrulanmıştır:
- React + TypeScript + Vite geliştirme altyapısı
- **Görsel kitaplık görünümü (varsayılan):** Açılışta boş ahşap kitaplık; kitap eklendikçe raflarda yan yana dizilen kitap sırtları, fare ile üzerine gelindiğinde ayrıntılı künye popup'ı ve rafa tıklandığında o raftaki kitapların listelenmesi (ayrıca Kart, Liste ve Tablo görünümleri)
- **Kompakt arama, Filtrele ve Sırala araç çubuğu**
- **Üç kitap ekleme yöntemi:** Ücretsiz ISBN araması, katalog araması ve manuel giriş
- **Fiziksel raf sistemi:** Oda, kitaplık ve raf tanımlama; kitap eklemede tanımlı raflardan seçim
- **Okuma takibi, notlar, alıntılar ve yıllık okuma hedefi**
- **Bulut altyapısı (Supabase ücretsiz planı):**
  - E-posta / şifre ile kullanıcı hesapları
  - Satır düzeyinde güvenlik (RLS) ile izole PostgreSQL şeması (`supabase/migrations/001_initial_schema.sql`)
  - Kitap kapakları için bulut depolama (`book-covers`)
  - Yerel verileri tek tıkla buluta aktarma
- **Yedekleme ve dışa aktarma:** JSON tam yedek indirme/yükleme ve Excel uyumlu CSV dışa aktarma
- **Ücretsiz yayınlama hazırlığı:** Cloudflare Pages yönlendirme dosyası (`public/_redirects`) ve adım adım kurulum rehberi (`docs/BULUT_VE_YAYINLAMA.md`)

## Kurulum ve Çalıştırma

Komutları proje klasörü içinde çalıştırın:

```powershell
cd C:\Users\yasin\.gemini\antigravity\scratch\kisisel-kutuphanem
```

1. Bağımlılıkları yükleyin:

```powershell
npm.cmd install
```

2. Geliştirme sunucusunu başlatın:

```powershell
npm.cmd run dev
```

Tarayıcıda terminalde görünen adresi (genellikle `http://localhost:5173`) açın.

3. Testleri ve üretim derlemesini çalıştırın:

```powershell
npm.cmd test
npm.cmd run build
```

> Bulut hesabını etkinleştirmek ve internette ücretsiz yayınlamak için [docs/BULUT_VE_YAYINLAMA.md](docs/BULUT_VE_YAYINLAMA.md) dosyasını izleyin.
