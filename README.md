# WordRoots Lab

Etimoloji temelli İngilizce kelime öğrenme uygulaması. Kelimeleri birbirinden bağımsız ezberlemek yerine ortak kökleri, tarihsel anlam gelişimleri ve güncel kullanım biçimleri üzerinden anlamayı hedefler.

**[Uygulamayı keşfet](https://bzydnli.github.io/WordRootsLab/)**

## Öğrenme deneyimi

- Kök ailelerinin tarihsel gelişimi ve kelimeler arasındaki etimolojik bağlantılar.
- Etkileşimli kök haritaları ve adım adım ilerleyen öğrenme ekranları.
- Türkçe açıklamalar, İngilizce karşılıkları, doğal örnek cümleler ve kullanım kalıpları.
- İngilizce telaffuz, kelime arama ve kişisel cümle çalışmaları.
- Açık/koyu tema, tarayıcıda saklanan notlar ve öğrenme ilerlemesi.

## Kök kütüphanesi

| Kök ailesi | Temel anlam | Örnek kelimeler |
| --- | --- | --- |
| spec / spect | Bakmak, görmek | Perspective, Respect, Inspect |
| tend / tens / tent | Uzatmak, germek | Extend, Tension, Intention |
| tract | Çekmek | Attract, Contract, Extract |
| vert / vers | Dönmek, çevirmek | Convert, Reverse, Diverse |
| pon / pos / posit | Koymak, yerleştirmek | Compose, Position, Postpone |

Kütüphane, yeni kök ailelerinin eklenmesine uygun veri odaklı bir yapıya sahiptir.

## Teknik yapı

Uygulama HTML, CSS ve JavaScript ile geliştirilmiştir. İngilizce telaffuz için tarayıcının Web Speech API desteği kullanılır. Temel öğrenme özellikleri herhangi bir API anahtarı veya hesap gerektirmez.

| Dosya | İşlev |
| --- | --- |
| `index.html` | Uygulama iskeleti |
| `styles.css` | Duyarlı arayüz ve tema sistemi |
| `app.js` | Sayfa yönlendirme, öğrenme akışları, arama ve ilerleme |
| `data.js`, `family-*.js` | Kök aileleri ve iki dilli öğrenme içerikleri |
| `vm-smoke.cjs` | Temel uygulama davranışlarının otomatik testi |

## Yerel geliştirme

Python 3 ile proje dizininde bir yerel web sunucusu başlatın:

```bash
python -m http.server 8000
```

Tarayıcıda `http://localhost:8000` adresini açın.

Node.js ile temel uygulama testlerini çalıştırabilirsiniz:

```bash
node vm-smoke.cjs
```

## Yayınlama

GitHub Actions, `main` dalındaki değişiklikleri doğrular ve statik uygulamayı GitHub Pages üzerinden yayınlar.
