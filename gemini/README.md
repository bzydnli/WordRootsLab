# WordRoots Lab — kişisel Gemini bağlantısı

Kelime kütüphanesi herkese açık kalır. Çeviri düğmesi yalnızca doğrulanan kişisel cihazlarda görünür; Worker doğrulama olmadan çeviri isteklerini reddeder. Gemini API anahtarı GitHub'a veya tarayıcıya yazılmaz.

## Bir defalık kurulum

1. [Google AI Studio](https://aistudio.google.com/apikey) üzerinde faturalandırması açılmamış, ücretsiz katmanlı bir proje için API anahtarı oluştur. Gemini 3.1 Flash-Lite erişimini ve kotayı kontrol et; anahtarı paylaşma.
2. [Cloudflare](https://dash.cloudflare.com/) → Workers & Pages → Create application → Create Worker (Hello World) → Deploy. Ardından Edit code ile varsayılan kodu bu klasördeki [worker.mjs](worker.mjs) içeriğiyle değiştirip Deploy yap. Ücretli plan açma.
3. Worker → Settings → Variables and Secrets → Add alanında iki **Secret** ekle:
   - `GEMINI_API_KEY`: Google AI Studio'da oluşturduğun anahtar.
   - `WORDROOTS_ACCESS_TOKEN`: Parola yöneticinle ürettiğin en az 24 karakterlik rastgele kişisel erişim kodu.
   Kaydet/yayınla. İki değeri de kaynak koduna ekleme.
4. Worker'ın HTTPS adresini kopyala (ör. `https://worker-adin.hesabin.workers.dev`).
5. [Kişisel bağlantı](https://bzydnli.github.io/WordRootsLab/#/personal) sayfasını aç. Worker adresini ve kişisel erişim kodunu gir; **Bu kişisel cihazı hatırla** işaretli kalsın. Bağlantıyı doğrula, ardından örnek çeviriyi dene.

## Günlük kullanım

Doğrulanmış cihazda kelime sayfalarındaki Kendi cümlelerim bölümünde çeviri düğmesi belirir. Aynı tarayıcıda yeniden açtığında tekrar kod girmen gerekmez. Cihazda API anahtarı veya kişisel erişim kodu değil, imzalı oturum anahtarı saklanır. Oturum 90 gün geçerlidir; son 30 gününde siteyi tekrar açarsan otomatik yenilenir. Başka cihaz veya temizlenmiş tarayıcı verileri için tekrar giriş gerekir. Paylaşılan bilgisayarlarda hatırlamayı kapat. Kişisel sayfadan bu cihazın oturumunu silebilirsin; bütün cihazları iptal etmek için Worker'daki erişim kodunu değiştir.

Kişisel bağlantı adresinin bilinmesi erişim yetkisi vermez; Worker geçerli imzalı oturumu sunucuda kontrol eder. Ücretsiz kota dolduğunda, faturalandırma açılmamışsa çeviri durur. Ücretsiz katmanda verilerin kullanımı Google'ın koşullarına tabidir; hassas metin gönderme. Güncel kota/model bilgisi: https://ai.google.dev/gemini-api/docs/pricing
