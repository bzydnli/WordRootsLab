# WordRoots Lab — Etimoloji Playground

İngilizce kelimeleri ortak kökleri, anlam hikâyeleri ve doğal kullanım kalıpları üzerinden öğrenmek için etkileşimli, sesli bir uygulama.

**Canlı uygulama:** https://bzydnli.github.io/etymology-based-vocabulary-learning/

## Öğrenme akışı

- Kök kütüphanesi: kökleri ve kelimeleri arama, kelime ailelerini keşfetme
- Kök dersi: bağlantı haritası, Latince köken, tarihsel açıklama, anlam ve diğer türevler
- Kelime dersi: İngilizce telaffuz, köken parçaları, anlam hikâyesi, kullanım kalıpları, bağlantılı kelimeler ve kişisel cümle çalışması
- Aşamalı sesli anlatım: her bölüm ortaya çıktıkça seslendirilir; önceki metinler kaybolmaz. Tüm metin de istenildiği zaman gösterilebilir.

Seslendirme Web Speech API üzerinden cihazın ücretsiz seslerini kullanır. Türkçe anlatıcı, İngilizce telaffuz ve hız seçilebilir. Latince telaffuz yaklaşıktır. Cümle notları ve ilerleme tarayıcıda yerel olarak saklanır; sunucuya gönderilmez.

## Çalıştırma

Herhangi bir paket veya API anahtarı gerekmez. Yerel geliştirme için:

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
