// Sözlük bütünlüğü (Node, tarayıcısız): açılış ekranının bütün metinleri her dilde var mı.
// Eksik anahtar t()'de anahtarın kendisine düşer ve ekranda "startupTitle" görünür.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, assert } = require('./lib/harness');

const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

function loadTranslations() {
    const ctx = vm.createContext({ document: { addEventListener() {}, querySelectorAll: () => [] }, window: {} });
    vm.runInContext(read('translations.js') + ';globalThis.__t = translations;', ctx);
    return ctx.__t;
}

// Hazır model kimlikleri script.js'teki STARTUP_PRESETS'ten okunur: yeni bir model
// eklenip çevirisi unutulursa bu test kırılır
function presetIds() {
    const src = read('script.js');
    const block = src.slice(src.indexOf('const STARTUP_PRESETS = ['), src.indexOf('];', src.indexOf('const STARTUP_PRESETS = [')));
    return [...block.matchAll(/^\s*id: '([a-z0-9_]+)'/gm)].map(m => m[1]);
}

// Açılış ekranının HTML'deki data-i18n / data-i18n-title anahtarları
function startupHtmlKeys() {
    const html = read('index.html');
    const a = html.indexOf('<div id="startupModal"');
    const b = html.indexOf('<script src="./script.js">', a);
    return [...html.slice(a, b).matchAll(/data-i18n(?:-title)?="([^"]+)"/g)].map(m => m[1]);
}

test('çeviri: hazır model kimlikleri okunabiliyor', () => {
    assert.deepEqual(presetIds(), ['rect', 'tee', 'ibeam', 'angle', 'half']);
});

test('çeviri: açılış ekranı metinleri 33 dilin hepsinde var', () => {
    const tr = loadTranslations();
    const langs = Object.keys(tr);
    assert.equal(langs.length, 33, 'dil sayısı');
    const keys = [...new Set(startupHtmlKeys())];
    assert.ok(keys.includes('startupTitle') && keys.includes('startupClose'), 'HTML anahtarları okunamadı');
    presetIds().forEach(id => keys.push('preset_' + id, 'presetDesc_' + id));
    const missing = [];
    langs.forEach(l => keys.forEach(k => {
        if (typeof tr[l][k] !== 'string' || !tr[l][k].trim()) missing.push(l + '.' + k);
    }));
    assert.deepEqual(missing, [], 'eksik anahtarlar');
});

test('çeviri: sözcük içeren metinler İngilizce kopya olarak bırakılmamış', () => {
    const tr = loadTranslations();
    // Ölçü/formül açıklamaları (100 × 200 · Ix = 4·Iy gibi) dilden bağımsızdır
    const keys = ['startupTitle', 'startupSubtitle', 'startupNew', 'startupHide', 'startupClose',
        'preset_rect', 'preset_tee', 'presetDesc_tee', 'presetDesc_ibeam', 'preset_half'];
    const copies = [];
    Object.keys(tr).filter(l => l !== 'en').forEach(l => keys.forEach(k => {
        if (tr[l][k] === tr.en[k]) copies.push(l + '.' + k);
    }));
    assert.deepEqual(copies, [], 'İngilizceyle aynı');
});

test('çeviri: örtüşme uyarısı ve hesap tablosu metinleri 33 dilde var, İngilizce kopya değil', () => {
    const tr = loadTranslations();
    const keys = ['statusOverlap', 'calcTable', 'calcPart', 'calcCentroid', 'calcOriginNote', 'calcSteinerNote', 'calcNoParts'];
    const bad = Object.keys(tr).flatMap(l => keys.filter(k => !tr[l][k] || (l !== 'en' && tr[l][k] === tr.en[k])).map(k => l + '.' + k));
    assert.deepEqual(bad, [], 'eksik ya da çevrilmemiş');
});
