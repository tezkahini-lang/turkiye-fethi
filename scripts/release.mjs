#!/usr/bin/env node
/**
 * Türkiye Fethi · Akın — Tek Komutlu Sürüm Güncelleme & Google Play Yayın Hattı
 *
 * Kullanım:
 *   npm run release
 *     -> release.json içindeki mevcut sürümü doğrular, testleri çalıştırır ve imzalı .aab + .apk üretir.
 *
 *   npm run release:bump
 *     -> versionCode +1, versionName +0.01 (örn. 0.48 -> 0.49) artırır, tüm dosyaları eşitler ve sürümü derler.
 *
 *   npm run release -- --bump --version 1.0.0 --note "Yeni sefer haritası" --note "Performans iyileştirmesi"
 *     -> Özel sürüm adı ve sürüm notları ile sürüm yükseltip derler.
 *
 *   npm run release -- --dry-run
 *     -> Derleme yapmadan sürüm, AdMob, Play Games ve imzalama ön kontrollerini çalıştırır.
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const RELEASE_JSON = path.join(ROOT, 'release.json')
const PKG_JSON = path.join(ROOT, 'package.json')
const TAURI_JSON = path.join(ROOT, 'src-tauri', 'tauri.conf.json')
const WORKER_INDEX = path.join(ROOT, 'cloud-worker', 'src', 'index.ts')
const WORKER_PKG = path.join(ROOT, 'cloud-worker', 'package.json')
const GRADLE_PROPS = path.join(ROOT, 'android', 'gradle.properties')
const GAMES_XML = path.join(ROOT, 'android', 'phone', 'src', 'main', 'res', 'values', 'games.xml')
const KEYSTORE = path.join(ROOT, '.local', 'akin.p12')
const KEYPASS = path.join(ROOT, '.local', 'akin-key.txt')
const RELEASES_DIR = path.join(ROOT, 'releases')

const args = process.argv.slice(2)
const hasFlag = (f) => args.includes(f)
function getArgValues(flag) {
  const out = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && args[i + 1]) out.push(args[++i])
  }
  return out
}

const doBump = hasFlag('--bump')
const dryRun = hasFlag('--dry-run')
const skipTests = hasFlag('--skip-tests')
const customVersion = getArgValues('--version')[0]
const customNotes = getArgValues('--note')

function bumpVersionName(v) {
  const parts = String(v).split('.').map((n) => Number(n))
  if (parts.length === 2 && parts.every(Number.isFinite)) {
    const nextMinor = parts[1] + 1
    return `${parts[0]}.${nextMinor < 10 && String(v).split('.')[1].length === 2 ? '0' + nextMinor : nextMinor}`
  }
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return `${parts[0]}.${parts[1]}.${parts[2] + 1}`
  }
  throw new Error(`Otomatik artırılamayan versionName formatı: ${v} (--version ile belirtin)`)
}

function toSemver(v) {
  const parts = String(v).split('.')
  while (parts.length < 3) parts.push('0')
  return parts.slice(0, 3).join('.')
}

function run(cmd, cmdArgs, cwd = ROOT, extraEnv = {}) {
  console.log(`\n▶ ${cmd} ${cmdArgs.join(' ')}`)
  const isWinBatch = process.platform === 'win32' && /\.(cmd|bat)$/i.test(cmd)
  const spawnBin = isWinBatch ? 'cmd.exe' : cmd
  const spawnArgs = isWinBatch ? ['/d', '/s', '/c', cmd, ...cmdArgs] : cmdArgs
  const res = spawnSync(spawnBin, spawnArgs, {
    cwd,
    stdio: 'inherit',
    shell: false,
    env: { ...process.env, ...extraEnv },
  })
  if (res.status !== 0) {
    throw new Error(`Komut başarısız oldu (${res.status}): ${cmd} ${cmdArgs.join(' ')}`)
  }
}

function sha256(filePath) {
  const hash = crypto.createHash('sha256')
  hash.update(fs.readFileSync(filePath))
  return hash.digest('hex')
}

function parseProps(text) {
  const map = {}
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx > 0) map[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim()
  }
  return map
}

function buildPlayReleaseNotes(meta) {
  const header = `Türkiye Fethi · Akın v${meta.versionName} güncellemesi:`
  const bullets = (meta.notes || []).map((n) => `• ${n}`).join('\n')
  const body = `${header}\n${bullets}`.trim()
  if (body.length > 500) {
    throw new Error(`Google Play sürüm notu 500 karakter sınırını aşıyor (${body.length} karakter)! release.json notlarını kısaltın.`)
  }
  return `<tr-TR>\n${body}\n</tr-TR>\n`
}

// 1. Load & optionally bump release.json
const meta = JSON.parse(fs.readFileSync(RELEASE_JSON, 'utf8'))
if (doBump || customVersion || customNotes.length) {
  if (doBump) {
    meta.versionCode = Number(meta.versionCode) + 1
    meta.versionName = customVersion || bumpVersionName(meta.versionName)
  } else if (customVersion) {
    meta.versionName = customVersion
  }
  if (customNotes.length) {
    meta.notes = customNotes
  }
  meta.releaseDate = new Date().toISOString().slice(0, 10)
  if (!dryRun) {
    fs.writeFileSync(RELEASE_JSON, JSON.stringify(meta, null, 2) + '\n', 'utf8')
  }
}

const semver = toSemver(meta.versionName)
console.log(`\n════════════════════════════════════════════════════════`)
console.log(` Türkiye Fethi · Akın — Sürüm Yayın Hattı`)
console.log(` Sürüm: v${meta.versionName} (versionCode: ${meta.versionCode}, semver: ${semver})`)
console.log(` Tarih: ${meta.releaseDate}`)
console.log(`════════════════════════════════════════════════════════`)

// 2. Pre-flight production checks
const props = parseProps(fs.readFileSync(GRADLE_PROPS, 'utf8'))
const pubId = props.ADMOB_PUBLISHER_ID || ''
const appId = props.ADMOB_APP_ID || ''
const unitId = props.ADMOB_UNIT_ID || ''
if (!/^pub-\d{16}$/.test(pubId)) throw new Error(`Geçersiz ADMOB_PUBLISHER_ID: ${pubId}`)
if (!/^ca-app-pub-\d{16}~\d{10}$/.test(appId) || !appId.startsWith(`ca-app-${pubId}~`)) {
  throw new Error(`Geçersiz veya yayıncıyla eşleşmeyen ADMOB_APP_ID: ${appId}`)
}
if (!/^ca-app-pub-\d{16}\/\d{10}$/.test(unitId) || !unitId.startsWith(`ca-app-${pubId}/`)) {
  throw new Error(`Geçersiz veya yayıncıyla eşleşmeyen ADMOB_UNIT_ID: ${unitId}`)
}
if (!fs.existsSync(KEYSTORE) || !fs.existsSync(KEYPASS)) {
  throw new Error('İmzalama anahtarı (.local/akin.p12 veya .local/akin-key.txt) bulunamadı! Play Store güncellemesi aynı anahtarla imzalanmalıdır.')
}
const gamesXml = fs.existsSync(GAMES_XML) ? fs.readFileSync(GAMES_XML, 'utf8') : ''
const gamesIdMatch = gamesXml.match(/game_services_project_id[^>]*>(\d+)</)
const gamesProjectId = gamesIdMatch ? gamesIdMatch[1] : ''
const playNotes = buildPlayReleaseNotes(meta)

console.log(`✓ Yayıncı: ${pubId}`)
console.log(`✓ AdMob App ID: ${appId}`)
console.log(`✓ AdMob Rewarded Unit: ${unitId}`)
console.log(`✓ Play Games Project ID: ${gamesProjectId || '(tanımsız)'}`)
console.log(`✓ İmzalama Anahtarı: .local/akin.p12 (hazır)`)
console.log(`✓ Sürüm Notu Uzunluğu: ${playNotes.length - 16} / 500 karakter`)

if (dryRun) {
  console.log('\n[DRY-RUN] Ön kontroller geçti. Çıkılıyor.')
  process.exit(0)
}

// 3. Sync package.json & tauri.conf.json
const pkg = JSON.parse(fs.readFileSync(PKG_JSON, 'utf8'))
if (pkg.version !== semver) {
  pkg.version = semver
  fs.writeFileSync(PKG_JSON, JSON.stringify(pkg) + '\n', 'utf8')
}
if (fs.existsSync(TAURI_JSON)) {
  const tauri = JSON.parse(fs.readFileSync(TAURI_JSON, 'utf8'))
  if (tauri.version !== semver) {
    tauri.version = semver
    fs.writeFileSync(TAURI_JSON, JSON.stringify(tauri, null, 2) + '\n', 'utf8')
  }
}
if (fs.existsSync(WORKER_INDEX)) {
  const wSrc = fs.readFileSync(WORKER_INDEX, 'utf8')
  const wNext = wSrc.replace(
    /(service:\s*'turkiye-fethi-cloud',\s*version:\s*')[^']+(')/,
    `$1${meta.versionName}$2`
  )
  if (wNext !== wSrc) fs.writeFileSync(WORKER_INDEX, wNext, 'utf8')
}
if (fs.existsSync(WORKER_PKG)) {
  const wPkg = JSON.parse(fs.readFileSync(WORKER_PKG, 'utf8'))
  if (wPkg.version !== semver) {
    wPkg.version = semver
    fs.writeFileSync(WORKER_PKG, JSON.stringify(wPkg, null, 2) + '\n', 'utf8')
  }
}

// 4. Web + Standalone App builds & PHP test suite
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm'
run(npmCmd, ['run', 'build'])
run(npmCmd, ['run', 'build:app'])
if (!skipTests) {
  run('php', ['artisan', 'test'])
}

// 5. Android signed AAB + APK build
const javaHome =
  process.env.JAVA_HOME && fs.existsSync(process.env.JAVA_HOME)
    ? process.env.JAVA_HOME
    : 'C:\\Program Files\\Eclipse Adoptium\\jdk-21.0.11.10-hotspot'
const androidHome =
  process.env.ANDROID_HOME && fs.existsSync(process.env.ANDROID_HOME)
    ? process.env.ANDROID_HOME
    : path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk')
const gradlew = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew'

run(gradlew, [':phone:bundleRelease', ':phone:assembleRelease', '--no-daemon'], path.join(ROOT, 'android'), {
  JAVA_HOME: javaHome,
  ANDROID_HOME: androidHome,
})

// 6. Verify merged release manifest & BuildConfig
const mergedManifest = fs.readFileSync(
  path.join(ROOT, 'android', 'phone', 'build', 'intermediates', 'merged_manifest', 'release', 'processReleaseMainManifest', 'AndroidManifest.xml'),
  'utf8'
)
const buildConfig = fs.readFileSync(
  path.join(ROOT, 'android', 'phone', 'build', 'generated', 'source', 'buildConfig', 'release', 'tr', 'fetih', 'akin', 'BuildConfig.java'),
  'utf8'
)
if (!mergedManifest.includes(`android:versionCode="${meta.versionCode}"`)) {
  throw new Error(`Merged manifest içinde versionCode="${meta.versionCode}" bulunamadı!`)
}
if (!mergedManifest.includes(appId)) {
  throw new Error(`Merged manifest içinde AdMob App ID (${appId}) bulunamadı!`)
}
if (!buildConfig.includes('TEST_ADS = false') || !buildConfig.includes(unitId)) {
  throw new Error('BuildConfig canlı AdMob doğrulaması başarısız!')
}

// 7. Package into releases/v<versionName>-vc<versionCode>/ and releases/latest/
const tag = `v${meta.versionName}-vc${meta.versionCode}`
const outDir = path.join(RELEASES_DIR, tag)
const latestDir = path.join(RELEASES_DIR, 'latest')
fs.mkdirSync(outDir, { recursive: true })
fs.mkdirSync(latestDir, { recursive: true })

const aabSrc = path.join(ROOT, 'android', 'phone', 'build', 'outputs', 'bundle', 'release', 'phone-release.aab')
const apkSrc = path.join(ROOT, 'android', 'phone', 'build', 'outputs', 'apk', 'release', 'phone-release.apk')
const aabName = `Turkiye-Fethi-${meta.versionName}-vc${meta.versionCode}-play.aab`
const apkName = `Turkiye-Fethi-${meta.versionName}-vc${meta.versionCode}-live.apk`
const aabDst = path.join(outDir, aabName)
const apkDst = path.join(outDir, apkName)

fs.copyFileSync(aabSrc, aabDst)
fs.copyFileSync(apkSrc, apkDst)
fs.writeFileSync(path.join(outDir, 'play-release-notes.txt'), playNotes, 'utf8')

// Update releases/latest/ cleanly
for (const old of fs.readdirSync(latestDir)) fs.rmSync(path.join(latestDir, old), { force: true })
fs.copyFileSync(aabDst, path.join(latestDir, aabName))
fs.copyFileSync(apkDst, path.join(latestDir, apkName))
fs.writeFileSync(path.join(latestDir, 'play-release-notes.txt'), playNotes, 'utf8')

const manifest = {
  applicationId: 'tr.fetih.akin',
  versionName: meta.versionName,
  versionCode: meta.versionCode,
  releaseDate: meta.releaseDate,
  builtAt: new Date().toISOString(),
  admob: { publisherId: pubId, appId, rewardedUnitId: unitId, testAds: false },
  playGamesProjectId: gamesProjectId,
  artifacts: {
    aab: { file: aabName, bytes: fs.statSync(aabDst).size, sha256: sha256(aabDst) },
    apk: { file: apkName, bytes: fs.statSync(apkDst).size, sha256: sha256(apkDst) },
  },
  notes: meta.notes,
}
fs.writeFileSync(path.join(outDir, 'release-manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
fs.writeFileSync(path.join(latestDir, 'release-manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')

console.log('\n✅ SÜRÜM GÜNCELLEMESİ HAZIR!')
console.log(`   Google Play AAB : ${aabDst} (${(manifest.artifacts.aab.bytes / 1048576).toFixed(2)} MB)`)
console.log(`   Android APK     : ${apkDst} (${(manifest.artifacts.apk.bytes / 1048576).toFixed(2)} MB)`)
console.log(`   Sürüm Notları   : ${path.join(outDir, 'play-release-notes.txt')}`)
console.log(`   Son Sürüm Klasör: ${latestDir}`)
