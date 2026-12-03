# WordRoots Lab — Etimoloji Playground

İngilizce kelimeleri ortak kökleri, anlam hikâyeleri ve doğal kullanım kalıpları üzerinden öğrenmek için etkileşimli, sesli bir uygulama.

**Canlı uygulama:** https://bzydnli.github.io/WordRootsLab/

## Öğrenme akışı

- Kök kütüphanesi: kökleri ve kelimeleri arama, kelime ailelerini keşfetme
- Kök dersi: bağlantı haritası, Latince köken, tarihsel açıklama, anlam ve diğer türevler
- Kelime dersi: İngilizce telaffuz, köken parçaları, anlam hikâyesi, kullanım kalıpları, bağlantılı kelimeler ve kişisel cümle çalışması
- Aşamalı sesli anlatım: her bölüm ortaya çıktıkça seslendirilir; önceki metinler kaybolmaz. Tüm metin de istenildiği zaman gösterilebilir.

Türkçe anlatım GitHub Actions sırasında önceden üretilir. Azure Speech F0 kaynağı hazır olduğunda Ahmet Neural kullanılır; erişim bilgileri tanımlanana kadar önceki Türkçe anlatıcı (Piper Antalia) korunur. Latince terimler yalnız yazıyla ve yaklaşık Türkçe okunuşlarıyla gösterilir, seslendirilmez. İngilizce telaffuz Web Speech API sesleriyle yapılır. Anlatım hızı ve İngilizce sesi seçilebilir. Cümle notları ve ilerleme tarayıcıda yerel olarak saklanır; sunucuya gönderilmez.

## Çalıştırma

Canlı uygulamada herhangi bir API anahtarı gerekmez. Yerel ses dosyalarını üretmek için GitHub Actions'taki ses üretim adımlarını kullan. Yerel geliştirme için:

```sh
python -m http.server 8000
```

Tarayıcıda http://localhost:8000 adresini aç.

## Yapı

- `index.html`: Ana sayfa iskeleti ve ses ayarları
- `styles.css`: Mobil uyumlu tasarım sistemi
- `app.js`: Hash tabanlı sayfa yönlendirme, dinamik ders üretimi, ses ve ilerleme yönetimi
- `data.js`: Kök aileleri, kelimeler, tam ders metinleri ve kullanım kalıpları
- `.github/workflows/deploy-pages.yml`: GitHub Pages otomatik yayınlama

Yeni bir kök eklemek için `data.js` içindeki `families` dizisine aynı veri yapısında (benzersiz id, isim, Latince köken, anlam, tarihçe, kelimeler, diğer türevler ve çalışma metinleri) yeni bir öğe ekle. Her kelimeye benzersiz id, yön, telaffuz, köken, tam açıklama, kullanım kalıpları ve bağlantılı terimleri gir. Ana sayfa, arama, kök haritası, menüler ve ders ekranları otomatik oluşturulur. `main` branch'ine yapılan her commit GitHub Actions ile yayınlanır.

## Ses kaynakları / atıf

Türkçe ses yapaydır. Antalia (Patientdesk.ai), [Antalia Turkish single-speaker scripted speech corpus](https://huggingface.co/datasets/cloud0day3/antalia-voice-corpus) (CC BY 4.0); [ozgurguler/piper-tr-antalia-medium](https://huggingface.co/ozgurguler/piper-tr-antalia-medium), CC BY 4.0. Eğitim verisi 24 kHz'den 22.05 kHz'e dönüştürülmüş, metinler trnorm ile normalleştirilmiş, uyuşmayan kayıtlar çıkarılmıştır. Model, Bryce Beattie'nin MIT lisanslı Piper LJ medium checkpoint'inden ince ayarlıdır (LJ Speech, Keith Ito ve Linda Johnson, public domain). Bu uygulamada ders anlatımları sentezlenir ve MP3'e dönüştürülür; gerçek kişi kaydı veya kişi taklidi değildir. Kaynaklar: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [Piper](https://github.com/OHF-Voice/piper1-gpl).


## Ahmet Neural (Azure Speech F0)

Azure portalında yalnız ücretsiz **F0** Speech kaynağı oluştur. GitHub Actions repository secrets altında `AZURE_SPEECH_KEY` ve `AZURE_SPEECH_REGION` değerlerini tanımla. Workflow'u yeniden çalıştır. Anahtar hiçbir zaman yayımlanan dosyalara konmaz. Üretilen sesler sonraki yayınlarda cache üzerinden yeniden kullanılır. Bir çalıştırmada 50.000 karakter sınırı uygulanır; Azure kaynağının F0 olduğundan emin olun. [Azure Speech fiyatlandırması](https://azure.microsoft.com/en-us/pricing/details/speech/).
