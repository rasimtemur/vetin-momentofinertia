# vetin | Kesit Atalet Momenti — çalışma notları

Kesit çizip alan, ağırlık merkezi, Ix/Iy/Ixy, asal atalet momentleri ve eksen
dönüşümünü hesaplayan, istemci tarafında çalışan PWA. Vetin ekosisteminin parçası
(kardeş proje: `../../torsion/torsion`, açılış ekranı ve uygulama değiştirici oradan
uyarlandı).

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | Kabuk; açılış ekranı (`#startupModal`), uygulama değiştirici (`#appSwitcherMenu`) |
| `script.js` | Hesap, tuval çizimi, arayüz, dosya aç/kaydet, açılış ekranı — tek dosya |
| `script3d.js` | Three.js 3B görünüm |
| `poly_utils.js` | PolyBool ile birleşik çokgen (SVG dışa aktarım) |
| `translations.js` | 33 dil, tek sözlük; `t()`, `setLanguage()`, `languageChanged` olayı |
| `style.css` | Temalar (light / dark / blueprint) |
| `sw.js` | PWA önbelleği; dosya değişince `CACHE_NAME` sürümü artırılır |
| `tests/` | `node tests/run.js` (bkz. Doğrulama) |

three.js ve PolyBool CDN'den gelir (yerel kopya yok).

## Dil ve üslup

- Kod yorumları, arayüz metinleri ve kullanıcıyla iletişim **Türkçe**; `README.md` İngilizce.
- Yorumlar *neden*i anlatır, *ne*yi değil. Mevcut yoğunluğa ve adlandırmaya uy.
- Yeni sabit renk/sayı adlandırılmış sabite gider (ör. `AXIS_X_COLOR`,
  `PRINCIPAL_AXIS_COLOR`, `STARTUP_HIDE_KEY`); aynı değer iki yerde yazılmaz.

## Koordinatlar ve hesap

- Izgara (dünya) koordinatlarında **X SOLA, Y AŞAĞI** büyür (`screenToGrid`), dünya
  2000 × 2000'dir ve elle çizilen kesitler merkeze (1000, 1000) düşer. İki eksen
  birden ters olduğundan Ixy ve φ matematik eksenlerindekiyle (x sağa, y yukarı) aynıdır.
- Yarım/çeyrek daire alt türleri (`half-top`, `quarter-tr`, …) EKRANDAKİ yöne göre adlandırılır.
- `hesaplaAtalet()` 1 mm'lik ızgarada sayısal integral alır: tam sayı köşeli
  dikdörtgenlerde sonuç kapalı formla %0.03 içinde, eğri sınırda %0.1 içinde örtüşür.
- Katı parçalar çakışamaz (`checkIntersectionExists`); bitişik kenarlar serbesttir.
- Kesme (delik) araçları arayüzden kaldırıldı; `holes` yalnız dosyadan gelebilir.

## Tercihler (localStorage)

- Erişim yalnız `prefGet` / `prefSet` üzerinden. Gizli sekmede, gömülü webview'de ve
  site verisi kapalı tarayıcıda `localStorage`'a erişimin KENDİSİ istisna atar; tema
  okuması `init()`'in ilk işi olduğundan sarılmamış bir çağrı uygulamayı hiç açmaz.
  Bu durum `tests/startup.test.js`'te sınanır.
- `theme` ve `selectedLanguage` anahtarları bilerek ön eksizdir: Vetin uygulamaları (ana sayfa, beam,
  planestress, planestrain …) aynı origin'de bu iki tercihi paylaşır; projeye özel anahtarlar
  `momentofinertia` ön ekini taşır (`momentofinertiaHideStartup`).
- Dil: `initLanguage()` `languageChanged` olayını dinleyip `selectedLanguage`'e yazar (panel düğmeleri, ek
  dil menüsü ve açılış ekranı hep `setLanguage`'den geçer); açılışta kayıtlı dil ilgili dil düğmesine
  tıklanarak uygulanır, böylece etkin dil işareti ve ek dil menüsü de güncellenir. Ortak anahtarda Çince
  `cn`'dir, bu uygulamanın sözlüğünde `zh` (`toSharedLang` / `fromSharedLang`). Sözlükte olmayan kod
  sessizce atlanır, Türkçe kalır.
- Tema: kayıtlı tema yoksa işletim sistemi tercihi uygulanır (`systemTheme()`; `matchMedia` yok ya da istisna
  atarsa açık tema) ve KAYDEDİLMEZ (`initTheme` `setTheme(…, false, false)` çağırır). Yalnız kullanıcının
  seçimi yazılır: sistem teması yazılsaydı ilk ziyaret `light`'ı depoya koyar, ana sayfanın ve öteki
  uygulamaların sistem tercihini ezerdi. Menüdeki seçili tema depodan değil `data-theme`'den okunur.

## Dosya açma

- Proje verisi `loadProjectData(data)` ile uygulanır; `handleFileSelect` yalnız dosyayı
  okur. Açılış ekranındaki hazır modeller de AYNI fonksiyondan geçer — ayrı bir
  yükleyici olsaydı dosya biçimine eklenen bir alan orada sessizce unutulurdu.

## Açılış ekranı

- `initStartupModal()` bir seçim ekranı açar: yeni model / dosya aç / hazır örnek.
  "Bir daha gösterme" `momentofinertiaHideStartup` anahtarında.
- Ekran tuval ÖLÇÜLDÜKTEN sonra açılır (`init` içindeki 50 ms'lik setTimeout'un
  sonunda): hazır model seçilince `fitToScreen()` doğru canvas boyutuyla çalışsın.
- Hazır model akışı: `presetProjectData(p)` → `loadProjectData` → `resizeCanvas` →
  `fitToScreen`.
- `STARTUP_PRESETS` parçaları **matematik eksenlerinde** (x sağa, y yukarı, mm) ve
  sınırlayıcı kutu orijinde ortalanarak yazılır; ızgaraya `presetProjectData` çevirir.
  Yalnız KATI parçalar kullanılır (delikli örnek kullanıcıca düzenlenemezdi).
- Örnekler birbirinden AYRI bir kavram gösterir, yalnız ölçü değişikliği değil:
  dikdörtgen (h³, Ix = 4·Iy), T (kayan ağırlık merkezi), I (güçlü/zayıf eksen, verim),
  L köşebent (Ixy ≠ 0, φ = 19.65°), yarım daire (ȳ = 4r/3π). Yeni örnek eklerken
  mevcutların tekrarı olmamalı; "Z profil" ve "ayrık iki levha" L ve I ile örtüştüğü
  için alınmadı.
- **Kart görselleri SVG'dir ve modelin kendi geometrisinden üretilir** (`presetThumbSVG`):
  elle çizilmiş resim ölçü değişince sessizce yalan söylerdi. Kesit renkleri
  `getCanvasColors()`'tan, eksen renkleri tuvaldeki sabitlerden gelir; ağırlık merkezi
  ve asal eksenler `presetSectionProps` ile kapalı formdan hesaplanır (asal eksenler
  yalnız Ixy ≠ 0 ise çizilir). Tema değişince kartlar yeniden çizilir (`setTheme`).
- Kart metinleri `preset_<id>` / `presetDesc_<id>` anahtarlarındadır; `presetText()`
  anahtar yoksa modeldeki Türkçe `name`/`desc`'e düşer (t() anahtarın kendisini
  döndürür, kartta "preset_rect" yazmasın diye). Kartlar JS ile kurulduğundan
  `applyTranslations()` onlara dokunmaz: `languageChanged` dinleyicisi ekran açıkken
  `renderStartupPresets()`'i yeniden çağırır.
- Ölçü/formül açıklamaları (`100 × 200 · Ix = 4·Iy`) her dilde aynıdır; sözcük içeren
  metinler çevrilir.

## Çok dillilik

- Tek sözlük `translations.js`; yeni metin anahtara girer ve 33 dile birden yazılır.
  `t()` yedek zinciri YOK: eksik anahtar anahtarın kendisini döndürür.
- JS'te kurulan içerik (`applyTranslations` dokunmaz) `languageChanged` dinleyip
  kendini yeniden kurmalıdır.
- Dzongkha (dz) ve bazı diğer dillerde yeni eklenen metinler makine çevirisi
  güveniyle yazıldı; anadili konuşan biri gözden geçirmedi.
- Bilinen sorun: Ermenice (hy) sözlükte karışık alfabeli bozuk değerler var
  (ör. `showGeometricCenter`, `showPrincipalAxes`, `btnCancel`, `footerTitle`).

## Doğrulama

- `node tests/run.js` (süzgeç: `node tests/run.js "hazır model"`). Bağımlılık yok;
  tarayıcı testleri yerel Chrome ister (`CHROME` ortam değişkeni), three.js CDN'den
  geldiği için ağ gerekir.
- `tests/startup.test.js`: uygulamayı başsız Chrome'da GERÇEK DOM ile açar
  (`tests/lib/browser.js` index.html kopyasına `tests/browser/startup.page.js`'i
  enjekte eder, sonuç `<pre id="__test">` içinde base64 JSON). Her hazır modelin
  kartına tıklanır; `loadProjectData` yolundan geçtiği, çakışma olmadığı, A, x̄, ȳ,
  Ix, Iy, Ixy (L'de I1, I2, φ) değerlerinin KAPALI FORMLA %0.2 içinde örtüştüğü ve
  görünümün kesite sığdırıldığı sınanır. Beklenen değerler uygulamadan alınmadı;
  türetilişleri test dosyasının başında yazılıdır.
- `tests/translations.test.js`: açılış ekranının bütün anahtarları 33 dilde var mı,
  sözcük içeren metinler İngilizce kopya olarak bırakılmış mı.
- `tests/prefs.test.js` (sayfa betiği `tests/browser/prefs.page.js`): dil/tema sözleşmesi GERÇEK
  uygulamada. Sayfa betiği uygulamadan ÖNCE çalışıp depoyu tohumlar ve `matchMedia`'yı değiştirir; açılış
  mantığı sayfada bir kez çalıştığından her başlangıç durumu ayrı bir Chrome açılışıdır. Sınananlar:
  ortak anahtardan geri yükleme, cn↔zh, sözlükte olmayan dil, ortak anahtara yazma (panel / açılış ekranı /
  ek dil menüsü), sistem temasının kaydedilmemesi, kayıtlı blueprint'in korunması, depo istisna atarken açılış.
- Sonuç çıkmazsa `MOI_TEST_DUMP=<dosya>` sayfanın son DOM'unu yazar.
- 6000 satırlık `script.js` için sahte DOM kurulmadı: sahte DOM'u sınamak olurdu.
