# Kök — Etimoloji Playground

İngilizce kelimeleri ortak kökleri ve anlam hikâyeleri üzerinden öğrenmek için kişisel, sesli bir mikro ders uygulaması.

## Çalıştırma

Projeyi klonladıktan sonra `index.html` dosyasını tarayıcıda aç. Alternatif olarak yerel sunucu başlat:

```sh
python -m http.server 8000
```

Tarayıcıda `http://localhost:8000` adresine git.

## Özellikler

- SPEC / SPECT kök ailesi ve beş günlük ders
- Türkçe anlatım, İngilizce telaffuz ve kullanım kalıpları
- Otomatik veya elle ekran geçişi
- Ses hızı ayarı ve tekrar dinleme
- Cümle notları ve ders konumunun cihazda saklanması
- Mobil uyumlu tasarım

Seslendirme tarayıcının Web Speech API özelliğini kullanır. Kullanılabilir sesler cihaz ve tarayıcıya göre değişir; Latince telaffuz yaklaşık olarak üretilir. Notlar tarayıcıda yerel olarak saklanır.

## Dosyalar

- `index.html`: Uygulamanın HTML yapısı
- `styles.css`: Görsel tasarım
- `app.js`: Ekran akışı, seslendirme ve yerel kayıt
- `data.js`: Birinci haftanın ders içeriği

Yeni kök aileleri ve haftalık dersler ileride veri yapısı genişletilerek eklenebilir. Proje harici bir servis, API anahtarı veya paket kurulumu gerektirmez.
