# Ember Archive — Souls Save Analyzer

Tarayıcıda çalışan, bağımlılık gerektirmeyen bir HTML, CSS ve JavaScript uygulaması.
Kayıt dosyaları (save files) sunucuya gönderilmez ve değiştirilmez.

## VS Code ile başlatma

1. ZIP dosyasını bir klasöre çıkart.
2. VS Code'da `ember-archive` klasörünü aç.
3. Live Server eklentisi yüklüyse `index.html` üzerinde sağ tıkla ve **Open with Live Server** seç.
4. Alternatif: Python yüklüyse VS Code terminalinde `python -m http.server 8000` çalıştır ve http://localhost:8000 adresine git.

Not: JavaScript ES modülleri ve Web Crypto kullanıldığı için dosyayı çift tıklayıp file:// ile açmak yerine localhost veya HTTPS kullan.

## Yapı

- index.html — Arayüz
- style.css — Tasarım, oyun temaları ve animasyonlar
- app.mjs — Dosya seçimi, arayüz ve JSON dışa aktarma
- games.mjs — Oyun algılama ve oyunlara özel kayıt çözümleyicileri
- parser.mjs — Dark Souls Remastered çözümleyicisi
- art/ — Yedi oyuna özel özgün arka plan görselleri

## Durum

- Dark Souls Remastered: bir gerçek kayıtla test edildi. Ölüm tahmini doğrulanmış değildir.
- Dark Souls II: Scholar of the First Sin, Dark Souls III, Sekiro ve Elden Ring: ön destek, gerçek dosyalarla henüz doğrulanmadı.
- Bloodborne ve Demon's Souls: sadece görsel tema; çözümleyici henüz yok.
- Oyun seçimi otomatik algılama veya elle tema seçimi şeklinde çalışır.
- Kayıt yapıları için teknik kaynak: https://elden-ring-save-manager.readthedocs.io/en/main/technical/save-format/

Bir sonraki adım: oyunlara ait gerçek kayıtlarla salt okunur analiz ve ölüm istatistiklerini doğrulamak.
