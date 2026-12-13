# DepoMetre — Mobil Uygulama Rehberi (Android & iOS)

DepoMetre artık **Vite + Tailwind CSS (çevrimdışı) + Capacitor 7** tabanlı gerçek bir Android & iOS mobil uygulaması projesine dönüştürülmüştür.

## Neler Eklendi?
- **%100 Çevrimdışı Çalışma**: Tailwind CSS, Lucide ikonları ve Inter fontu proje içine gömüldü (CDN bağımlılığı kaldırıldı).
- **Android & iOS Native Projeleri**: `android/` ve `ios/` klasörleri oluşturuldu (`com.depometre.app`).
- **Uygulama İkonu & Açılış Ekranı**: DepoMetre logosundan tüm Android/iOS boyutlarında ikon ve splash screen üretildi.
- **Native Mobil Özellikler (`src/native.js`)**:
  - Koyu/Açık tema değişiminde yerel durum çubuğu (StatusBar) renk senkronizasyonu
  - Android donanım geri tuşu desteği (açık pencereyi kapatır -> Özet sekmesine döner -> çıkış yapar)
  - Fiş tarama için yerel Kamera / Galeri seçici (`@capacitor/camera`) ve gerekli Android/iOS izinleri
  - iPhone çentik (Dynamic Island) ve alt çubuk (Safe Area) uyumu

---

## 1) Kodu Değiştirdikten Sonra Güncelleme
`index.html` veya `src/` içinde değişiklik yaptıktan sonra Android ve iOS projelerini güncellemek için:

```bash
npm run cap:sync
```

Tarayıcıda / telefon tarayıcısında aynı Wi-Fi üzerinden anlık test etmek için:

```bash
npm run dev
```

---

## 2) Android Telefona Kurulum (APK Oluşturma)

### Seçenek A — Android Studio Kurmadan Bulutta Ücretsiz APK Almak (En Kolay)
Projeye hazır GitHub Actions iş akışı (`.github/workflows/build-mobile.yml`) eklendi:
1. Bu klasörü GitHub'da yeni (gizli veya açık) bir repoya yükleyin.
2. GitHub'da **Actions** sekmesine girin -> **Build DepoMetre Mobile Apps** -> **Run workflow** butonuna basın.
3. ~3 dakika sonra **Artifacts** altından `DepoMetre-Android-APK` dosyasını indirip telefonunuza kurun.

### Seçenek B — Kendi Bilgisayarınızda APK Derlemek
1. [Android Studio](https://developer.android.com/studio) kurun (SDK ve JDK otomatik gelir).
2. Terminalde şu komutu çalıştırın:
   ```bash
   npm run cap:android
   ```
3. Açılan Android Studio'da:
   - Telefonunuzu USB ile bağlayıp **Run (▶)** tuşuna basarak doğrudan kurabilir, veya
   - **Build -> Build Bundle(s) / APK(s) -> Build APK(s)** ile `.apk` dosyası üretebilirsiniz.

---

## 3) iPhone'a Kurulum (iOS)

Windows üzerinde Xcode çalışmadığı için iki seçeneğiniz var:

### Seçenek A — Mac Bilgisayar ile (Xcode)
1. Projeyi Mac'e kopyalayıp `npm install` ve `npm run cap:sync` çalıştırın.
2. `cd ios/App && pod install` komutunu çalıştırın.
3. `npm run cap:ios` ile Xcode'u açın, Apple ID'nizle ücretsiz **Signing & Capabilities** seçip iPhone'u kabloyla bağlayarak **Run (▶)** deyin.

### Seçenek B — Mac Olmadan Windows'tan Test (Sideloadly / AltStore)
1. GitHub Actions'taki **Build DepoMetre Mobile Apps** iş akışı, macOS sunucusunda otomatik olarak `DepoMetre-iOS-Unsigned-IPA` dosyası da üretir.
2. İndirdiğiniz `.ipa` dosyasını Windows'ta [Sideloadly](https://sideloadly.io/) veya AltStore ile kendi Apple ID'nizle imzalayıp iPhone'unuza kurabilirsiniz.

---

## Önemli Not (Yapay Zeka Fiş Tarama)
`index.html` içindeki AI fiş okuma ve fabrika verisi arama özellikleri şu an boş `apiKey = ""` ile tanımlı. Bu iki özelliği aktif kullanmak isterseniz bir Gemini API anahtarı veya küçük bir backend proxy bağlamanız gerekir; diğer tüm özellikler (garaj, yakıt kayıtları, tüketim analizi, grafikler, karşılaştırmalar) **tamamen ücretsiz ve çevrimdışı** çalışır.
