// Dil ve tema tercihi — başsız Chrome'da gerçek uygulama ile (tests/browser/prefs.page.js).
//
// Sözleşme (vetin uygulamaları aynı origin'de aynı localStorage'ı paylaşır):
//   dil   : ortak anahtar `selectedLanguage`, değer dil kodu; Çince ortak anahtarda 'cn',
//           bu uygulamanın sözlüğünde 'zh'. Sözlükte olmayan kod sessizce atlanır (Türkçe kalır).
//   tema  : ortak anahtar `theme` ('light' | 'dark' | 'blueprint'). Kayıtlı tema yoksa işletim
//           sistemi tercihi uygulanır ve KAYDEDİLMEZ; yalnız kullanıcının seçimi kaydedilir.
//
// Neden gerçek tarayıcı: script.js tuvale, DOM'a ve 3B'ye her yerden dokunuyor; sahte DOM'la
// yüklemek uygulamanın kendisi yerine sahte DOM'u sınamak olurdu (bkz. tests/lib/browser.js).
// Bedeli: açılış mantığı sayfa başına bir kez çalışır, her başlangıç durumu ayrı bir Chrome açılışıdır.
'use strict';
const { test, assert } = require('./lib/harness');
const { runPage } = require('./lib/browser');

// Senaryo başına bir kez çalıştırılır, sonuç önbelleğe alınır
const cache = {};
function scenario(name, { seed = {}, mm = 'light', act = false, storage } = {}) {
    if (!cache[name]) {
        const params = [`seed=${encodeURIComponent(JSON.stringify(seed))}`, `mm=${mm}`];
        if (act) params.push('act=1');
        if (storage) params.push(`storage=${storage}`);
        cache[name] = runPage('prefs.page.js', params.join('&'));
    }
    const r = cache[name];
    assert.ok(!r.fatal, r.fatal);
    assert.deepEqual(r.pageErrors, [], 'sayfa hataları');
    assert.ok(r.opened, 'açılış ekranı açılmadı');
    return r;
}

// Kayıtlı Çince ('cn') + sistem koyu; ardından bütün dil yollarıyla seçim yapılır
const S_CN = { seed: { selectedLanguage: 'cn' }, mm: 'dark', act: true };
// Bu sözlükte olmayan dil + kayıtlı blueprint + sistem koyu
const S_UNKNOWN = { seed: { selectedLanguage: 'xx', theme: 'blueprint' }, mm: 'dark' };
// Ek dil menüsündeki bir dil + sistem açık
const S_ES = { seed: { selectedLanguage: 'es' }, mm: 'light' };
// Hiçbir tercih yok; sistem teması okunamıyor
const S_THROW = { mm: 'throw' };
const S_NONE = { mm: 'none' };
// Depo erişimi istisna atıyor; sistem koyu
const S_DENIED = { storage: 'denied', mm: 'dark', act: true };

// --- Dil ---

test('dil: kayıtlı ortak anahtar açılışta uygulanır; Çince cn → zh (ve depo bozulmaz)', () => {
    const r = scenario('cn', S_CN).initial;
    assert.equal(r.lang, 'zh', 'cn okununca zh uygulanır');
    assert.equal(r.title, r.titleOfLang, 'çeviriler uygulandı');
    assert.ok(r.title !== r.titleTr, 'başlık Türkçe kalmadı');
    assert.deepEqual(r.activeLang, ['zh'], 'panelde etkin dil işareti');
    assert.deepEqual(r.activeStartupLang, ['zh'], 'açılış ekranında etkin dil işareti');
    assert.equal(r.storedLang, 'cn', 'geri yükleme ortak anahtara zh yazmaz');
});

test('dil: ek dil menüsündeki kayıtlı dil de geri yüklenir ve menüde işaretlenir', () => {
    const r = scenario('es', S_ES).initial;
    assert.equal(r.lang, 'es');
    assert.equal(r.title, r.titleOfLang);
    assert.deepEqual(r.activeLang, ['es'], 'ek menüdeki düğme etkin');
    assert.equal(r.storedLang, 'es');
});

test('dil: sözlükte olmayan kayıtlı dil sessizce atlanır, Türkçe kalır, depo değişmez', () => {
    const r = scenario('unknown', S_UNKNOWN).initial;
    assert.equal(r.lang, 'tr');
    assert.deepEqual(r.activeLang, ['tr']);
    assert.equal(r.storedLang, 'xx', 'başka uygulamanın değeri ezilmez');
});

test('dil: seçim ortak anahtara yazılır (panel, açılış ekranı, ek dil menüsü); zh → cn', () => {
    const s = scenario('cn', S_CN).steps;
    assert.equal(s.panelDe.lang, 'de');
    assert.equal(s.panelDe.storedLang, 'de', 'panel düğmesi');
    assert.deepEqual(s.panelDe.activeLang, ['de']);
    assert.equal(s.startupZh.lang, 'zh');
    assert.equal(s.startupZh.storedLang, 'cn', 'zh depoya cn yazılır');
    assert.deepEqual(s.startupZh.activeStartupLang, ['zh']);
    assert.equal(s.moreJa.lang, 'ja');
    assert.equal(s.moreJa.storedLang, 'ja', 'ek dil menüsü');
    assert.deepEqual(s.moreJa.activeLang, ['ja']);
    assert.equal(s.panelTr.storedLang, 'tr', 'Türkçeye dönüş de bilinçli seçimdir, kaydedilir');
});

// --- Tema ---

test('tema: kayıtlı tema yokken sistem tercihi uygulanır ve depoya yazılmaz', () => {
    const dark = scenario('cn', S_CN).initial;
    assert.equal(dark.theme, 'dark', 'sistem koyuysa koyu');
    assert.deepEqual(dark.activeTheme, ['dark'], 'menüde seçili tema sayfadan okunur');
    assert.equal(dark.storedTheme, null, 'türetilen tema kaydedilmez');

    const light = scenario('es', S_ES).initial;
    assert.equal(light.theme, 'light');
    assert.deepEqual(light.activeTheme, ['light']);
    assert.equal(light.storedTheme, null);
});

test('tema: kayıtlı blueprint sistem tercihine üstündür ve korunur', () => {
    const r = scenario('unknown', S_UNKNOWN).initial;
    assert.equal(r.theme, 'blueprint', 'sistem koyu olsa da kayıtlı tema');
    assert.deepEqual(r.activeTheme, ['blueprint']);
    assert.equal(r.storedTheme, 'blueprint');
});

test('tema: kullanıcının seçimi kaydedilir (sistem temasından farklı olsa da)', () => {
    const s = scenario('cn', S_CN).steps;
    assert.equal(s.themeLight.theme, 'light');
    assert.equal(s.themeLight.storedTheme, 'light', 'sistem koyuyken seçilen açık tema kalıcı');
    assert.deepEqual(s.themeLight.activeTheme, ['light']);
    assert.equal(s.themeBlueprint.storedTheme, 'blueprint');
    assert.deepEqual(s.themeBlueprint.activeTheme, ['blueprint']);
    assert.equal(s.themeDark.storedTheme, 'dark');
});

test('tema: sistem tercihi okunamazsa (matchMedia yok ya da istisna atar) açık tema, depo boş', () => {
    [['throw', S_THROW], ['none', S_NONE]].forEach(([name, s]) => {
        const r = scenario(name, s).initial;
        assert.equal(r.theme, 'light', name);
        assert.deepEqual(r.activeTheme, ['light'], name);
        assert.equal(r.storedTheme, null, name + ': açılış tema yazmaz');
        assert.equal(r.lang, 'tr', name);
        assert.equal(r.storedLang, null, name + ': açılış dil yazmaz');
    });
});

// --- Depo erişimi ---

test('tercih: depo istisna atsa da açılış, dil ve tema seçimi oturumda çalışır', () => {
    const r = scenario('denied', S_DENIED);
    assert.equal(r.initial.theme, 'dark', 'sistem teması depo olmadan da uygulanır');
    assert.equal(r.initial.lang, 'tr');
    assert.equal(r.steps.panelDe.lang, 'de', 'dil yazma başarısız olsa da değişir');
    assert.equal(r.steps.moreJa.lang, 'ja');
    assert.equal(r.steps.themeLight.theme, 'light');
    // Seçili tema işareti depoya değil sayfaya bakar: depo kapalıyken de doğru
    assert.deepEqual(r.steps.themeLight.activeTheme, ['light']);
    assert.deepEqual(r.steps.themeBlueprint.activeTheme, ['blueprint']);
});
