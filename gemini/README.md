# WordRoots Lab — kişisel Gemini bağlantısı

GitHub Pages statik bir site olduğu için Gemini API anahtarı tarayıcıya veya GitHub kaynak koduna **yazılmamalı**.

1. Google AI Studio (https://aistudio.google.com/apikey) üzerinde faturalandırma açılmamış, ücretsiz katmanlı bir proje için API anahtarı oluştur. Gemini 3.1 Flash-Lite erişimini ve kotayı kontrol et. Ücretsiz katmanda veri kullanımı Google'ın koşullarına tabidir; hassas cümleleri göndermemelisin.
2. Cloudflare Workers hesabında ücretsiz bir Worker oluştur, `worker.mjs` dosyasını Worker'ın ES module kodu olarak yayınla. Ücretli plan veya ek hizmet açma.
3. Worker Settings → Variables and Secrets alanında **secret** olarak `GEMINI_API_KEY` ve uzun, rastgele bir `WORDROOTS_ACCESS_TOKEN` tanımla. Bunları kaynak koduna veya GitHub Pages'e koyma.
4. Worker'ı yayınla. Verilen HTTPS adresinin sonuna `/translate` ekle (ör. `https://<worker-adı>.<hesap>.workers.dev/translate`).
5. WordRoots Lab'da bir kelimenin Kendi cümlelerim bölümünde Gemini ayarlarını aç. Worker adresini ve kişisel erişim kodunu (Gemini anahtarı değil) gir. Bağlantıyı test et. Kod sadece tarayıcı belleğinde kalır; yenileme sonrası yeniden girilir.

İstekler yalnızca WordRoots Lab kaynak adresinden ve doğru kişisel erişim koduyla kabul edilir. API anahtarı ve erişim kodu sunucu sırlarıdır. Faturalandırmayı açmazsan ücretsiz kota dolduğunda çeviri durur. Kotalar ve modeller değişebilir; https://ai.google.dev/gemini-api/docs/pricing adresini kontrol et.
