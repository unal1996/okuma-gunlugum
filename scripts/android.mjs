// Bilgisayarda Android Studio ile çalışmak için: npm run android
// Windows, Mac ve Linux'ta çalışır.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const run = cmd => { console.log('\n> ' + cmd); execSync(cmd, { stdio: 'inherit' }); };

// 1) Web dosyalarını www/ klasörüne kopyala
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of ['index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'icons']) cpSync(f, `www/${f}`, { recursive: true });
cpSync('node_modules/@capacitor/core/dist/capacitor.js', 'www/capacitor.js');
const html = readFileSync('www/index.html', 'utf8').replace('<script src="app.js"></script>', '<script src="capacitor.js"></script>\n<script src="app.js"></script>');
writeFileSync('www/index.html', html);

// 2) Android projesi yoksa oluştur, simgeleri üret, dosyaları eşitle
if (!existsSync('android')) {
  run('npx cap add android');
  run('npx capacitor-assets generate --android');
}
run('npx cap sync android');

// 3) Android Studio'yu aç (yalnızca "npm run android" ile)
if (process.argv.includes('--open')) run('npx cap open android');
console.log('\nHazır.');
