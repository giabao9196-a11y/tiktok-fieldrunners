'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const STORE_URL = 'https://apps.microsoft.com/detail/9N7KKZVQ5J6L';
const PAGES_BASE = 'https://giabao9196-a11y.github.io/tiktok-fieldrunners';

function copyFileEnsure(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDirFiles(srcDir, destDir, filterFn) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirFiles(srcPath, destPath, filterFn);
    } else if (!filterFn || filterFn(entry.name)) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function buildDemo() {
  // 1. Clean docs/
  if (fs.existsSync(DOCS)) {
    fs.rmSync(DOCS, { recursive: true, force: true });
  }
  fs.mkdirSync(DOCS, { recursive: true });

  // 2. Copy static assets
  copyFileEnsure(path.join(ROOT, 'style.css'), path.join(DOCS, 'style.css'));
  copyDirFiles(path.join(ROOT, 'src'), path.join(DOCS, 'src'), (f) => f.endsWith('.js'));
  copyFileEnsure(path.join(ROOT, 'assets', 'icon-192.png'), path.join(DOCS, 'assets', 'icon-192.png'));
  copyFileEnsure(path.join(ROOT, 'assets', 'icon-512.png'), path.join(DOCS, 'assets', 'icon-512.png'));
  copyDirFiles(path.join(ROOT, 'assets', 'maps'), path.join(DOCS, 'assets', 'maps'), (f) => /\.(jpg|jpeg|png|webp)$/i.test(f));

  const ogSrc = path.join(ROOT, 'dist', 'Live-Gift-Field-Defense-FB-Promo.png');
  if (fs.existsSync(ogSrc)) {
    copyFileEnsure(ogSrc, path.join(DOCS, 'og-preview.png'));
  }

  // 3. Transform index.html -> docs/index.html
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  // Update title + inject Open Graph & Twitter tags
  const ogTags = [
    '<title>Live Gift Field Defense — Chơi Thử Trình Duyệt (Web Demo)</title>',
    '<meta name="description" content="Chơi thử miễn phí game thủ thành xếp mê cung lưới mở 18x11 ngay trên trình duyệt — 10 Wave đối đầu Boss Sư Tử!" />',
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${PAGES_BASE}/" />`,
    '<meta property="og:title" content="Live Gift Field Defense — Chơi Thử Ngay Trên Trình Duyệt" />',
    '<meta property="og:description" content="Thủ thành xếp mê cung lưới mở kiểu cổ điển. Chơi thử 10 Wave ngay trên web, tải bản đầy đủ miễn phí trên Microsoft Store!" />',
    `<meta property="og:image" content="${PAGES_BASE}/og-preview.png" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    '<meta name="twitter:title" content="Live Gift Field Defense — Web Demo" />',
    '<meta name="twitter:description" content="Chơi thử 10 Wave game thủ thành xếp mê cung lưới mở ngay trên trình duyệt!" />',
    `<meta name="twitter:image" content="${PAGES_BASE}/og-preview.png" />`
  ].join('\n  ');
  html = html.replace(/<title>[^<]*<\/title>/, ogTags);

  // Remove manifest link (optional on demo) and SW registration
  html = html.replace(/\s*<link rel="manifest" href="manifest\.webmanifest" \/>/, '');
  html = html.replace(/<script>\s*if \('serviceWorker' in navigator[\s\S]*?<\/script>/, '');

  // Update brand subtitle & start overlay badge
  html = html.replace(
    '<span class="brand-tag">OPEN-GRID TOWER DEFENSE</span>',
    '<span class="brand-tag">WEB DEMO • 10 WAVE</span>'
  );
  html = html.replace(
    '<div class="overlay-badge">LIVE GIFT × MAZE DEFENSE</div>',
    '<div class="overlay-badge">BẢN CHƠI THỬ TRÌNH DUYỆT • 10 WAVE</div>'
  );

  // Mark crossroads & studio cards as FULL on demo
  html = html.replace(
    '<button type="button" class="map-card" data-map="crossroads">',
    '<button type="button" class="map-card dlc-locked" data-map="crossroads">\n                <span class="dlc-tag">FULL</span>'
  );
  html = html.replace(
    '<button type="button" class="map-card" data-map="studio">',
    '<button type="button" class="map-card dlc-locked" data-map="studio">\n                <span class="dlc-tag">FULL</span>'
  );

  // Add Store CTA beside CHƠI NGAY button on Start Overlay
  html = html.replace(
    '<button id="btnStartPlay" type="button" class="btn btn-go btn-lg">\r\n              CHƠI NGAY ▶\r\n            </button>',
    '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">\n              <button id="btnStartPlay" type="button" class="btn btn-go btn-lg">CHƠI NGAY ▶</button>\n              <a id="btnStartStore" href="' + STORE_URL + '" target="_blank" rel="noopener noreferrer" class="btn btn-cyan btn-lg" style="text-decoration:none;">Tải Bản Full (Store) ↗</a>\n            </div>'
  );
  html = html.replace(
    '<button id="btnStartPlay" type="button" class="btn btn-go btn-lg">\n              CHƠI NGAY ▶\n            </button>',
    '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">\n              <button id="btnStartPlay" type="button" class="btn btn-go btn-lg">CHƠI NGAY ▶</button>\n              <a id="btnStartStore" href="' + STORE_URL + '" target="_blank" rel="noopener noreferrer" class="btn btn-cyan btn-lg" style="text-decoration:none;">Tải Bản Full (Store) ↗</a>\n            </div>'
  );

  // Update Wave stat initial text
  html = html.replace('<strong id="statWave">0 / 30</strong>', '<strong id="statWave">0 / 10</strong>');

  // Add Store CTA inside Victory / Game Over actions
  html = html.replace(
    '<button id="btnContinueEndless" type="button" class="btn btn-cyan hidden">',
    '<a id="btnDemoEndStore" href="' + STORE_URL + '" target="_blank" rel="noopener noreferrer" class="btn btn-cyan hidden" style="text-decoration:none;">Tải Bản Full Miễn Phí (Store) ↗</a>\n              <button id="btnContinueEndless" type="button" class="btn btn-cyan hidden">'
  );

  // Insert #demoStoreModal right before <script src="src/config.js">
  const demoModalHtml = `
  <!-- WEB DEMO FULL VERSION MODAL -->
  <div id="demoStoreModal" class="modal hidden" role="dialog" aria-modal="true" aria-label="Tải bản đầy đủ miễn phí">
    <div class="modal-card modal-card-sm">
      <div class="modal-header">
        <div>
          <h3>Mở Khóa Bản Đầy Đủ (Miễn Phí) <span class="dlc-badge owned">WINDOWS</span></h3>
          <p id="demoModalMsg">Nội dung này nằm trong bản đầy đủ miễn phí trên Microsoft Store.</p>
        </div>
        <button id="btnCloseDemoModal" type="button" class="btn btn-steel btn-sm">Đóng</button>
      </div>
      <ul class="dlc-list">
        <li><b>Đủ 3 bản đồ gốc miễn phí:</b> Sân Cỏ Cổ Điển, Ngã Tư Live &amp; Sân Khấu PK</li>
        <li><b>30 Wave đầy đủ + Chế độ Vô Tận:</b> Đấu Boss Sư Tử &amp; Mega Boss Vũ Trụ Neon</li>
        <li><b>Toàn bộ 3 chương cốt truyện</b> kèm âm thanh &amp; hiệu ứng đầy đủ</li>
        <li><b>Tùy chỉnh ảnh (Custom Skins)</b> lưu thẳng trên máy, chạy offline cực nhẹ</li>
        <li><b>Không quảng cáo rác, không thu thập dữ liệu cá nhân</b></li>
      </ul>
      <div class="dlc-actions">
        <a href="${STORE_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-go" style="text-decoration:none;">Tải Miễn Phí trên Microsoft Store ↗</a>
        <button id="btnContinueDemo" type="button" class="btn btn-steel">Chơi tiếp Demo</button>
      </div>
    </div>
  </div>

  <script>
    window.TFR_DEMO_MODE = true;
    window.TFR_STORE_URL = '${STORE_URL}';
    window.addEventListener('DOMContentLoaded', function () {
      var m = document.getElementById('demoStoreModal');
      var closeBtn = document.getElementById('btnCloseDemoModal');
      var contBtn = document.getElementById('btnContinueDemo');
      function hide() { if (m) m.classList.add('hidden'); }
      if (closeBtn) closeBtn.addEventListener('click', hide);
      if (contBtn) contBtn.addEventListener('click', hide);
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && m && !m.classList.contains('hidden')) hide();
      });
    });
  </script>
  <script src="src/config.js"></script>`;

  html = html.replace('<script src="src/config.js"></script>', demoModalHtml);

  // Subtle demo footer note under button if needed
  fs.writeFileSync(path.join(DOCS, 'index.html'), html, 'utf8');

  // 4. Create .nojekyll for GitHub Pages
  fs.writeFileSync(path.join(DOCS, '.nojekyll'), '', 'utf8');

  console.log('Built Web Demo successfully into:', DOCS);
}

buildDemo();
