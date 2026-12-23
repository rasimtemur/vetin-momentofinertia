// Uygulamayı başsız Chrome'da GERÇEK DOM ile açar. index.html'in bir kopyasına
// <base> (göreli yollar proje klasörüne çözülsün) ve sayfa betiği enjekte edilir;
// betik sonucunu <pre id="__test"> içine base64 JSON olarak yazar, --dump-dom ile okunur.
//
// script.js 6000 satırı aşkın ve tuvale, DOM'a, 3B'ye her yerden dokunuyor: sahte DOM
// ile yüklemek uygulamanın kendisi yerine sahte DOM'u sınamak olurdu.
// Chrome yolu CHROME ortam değişkeniyle değiştirilebilir; MOI_TEST_DUMP=<dosya> sayfanın
// son DOM'unu oraya yazar (sonuç çıkmadığında ilk bakılacak yer). Bütün betikler yereldir, ağ gerekmez.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');

function findChrome() {
    if (process.env.CHROME) return process.env.CHROME;
    const cands = [
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
        '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    ];
    const hit = cands.find(p => fs.existsSync(p));
    if (!hit) throw new Error('Chrome bulunamadı; CHROME ortam değişkenini ayarlayın.');
    return hit;
}

function fileUrl(p) {
    return 'file:///' + p.replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/')
        .replace(/^([A-Za-z])%3A/, '$1:');
}

// pageScript: tests/browser altındaki betik; query: sayfaya ?… olarak geçer (senaryo seçimi)
// size: pencere boyutu 'genişlik,yükseklik' (başsız Chrome 500 px'ten dar pencere açmaz)
function runPage(pageScript, query, size = '1440,900') {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moi-test-'));
    let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    // Analitik betiği ağ beklemesiyle sanal zamanı tüketmesin
    html = html.replace(/<!-- Google tag[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/, '');
    const script = fs.readFileSync(path.join(ROOT, 'tests', 'browser', pageScript), 'utf8');
    // Sayfa betiği uygulama betiklerinden ÖNCE kurulur ki yükleme hatalarını da yakalasın
    html = html.replace(/<head>/i, `<head>\n<base href="${fileUrl(ROOT)}/">\n<script>${script}</script>`);
    const page = path.join(dir, 'page.html');
    fs.writeFileSync(page, html);
    let out;
    try {
        out = execFileSync(findChrome(), [
            '--headless=new', '--no-sandbox', '--no-first-run', '--disable-extensions',
            '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
            '--window-size=' + size, '--hide-scrollbars',
            '--user-data-dir=' + path.join(dir, 'profile'),
            '--allow-file-access-from-files',
            '--virtual-time-budget=20000', '--dump-dom',
            fileUrl(page) + (query ? '?' + query : '')
        ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    } finally {
        try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* Chrome kilidi */ }
    }
    // Hata ayıklama: MOI_TEST_DUMP=<dosya> sayfanın son DOM'unu oraya yazar
    if (process.env.MOI_TEST_DUMP) fs.writeFileSync(process.env.MOI_TEST_DUMP, out);
    // Öğe gizli olduğundan serileştirmede style özniteliği de taşır
    const m = out.match(/<pre id="__test"[^>]*>([^<]*)<\/pre>/);
    if (!m) throw new Error('Sonuç bulunamadı: sayfa betiği tamamlanmadı.');
    return JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
}

module.exports = { ROOT, runPage };
