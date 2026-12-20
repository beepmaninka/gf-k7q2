/**
 * GYMFIT sync — Google Apps Script web app na tvom osobnom Google računu.
 * Drži datoteke u Drive folderu "GYMFIT":
 *   gymfit-health.json  ← iOS Prečac (Apple Health: Withings, Huawei, koraci…)
 *   gymfit-diary.json   ← Gymfit app (treninzi, profil, katalog za trenera)
 *   gymfit-plan.json    ← Claude trener (tjedni plan)
 *   gymfit-uvoz.json    ← (jednom) tvoji stari podaci, app ih uveze pri prvom syncu
 *   kod/gymfit-kod-zadnji.zip ← backup zadnje verzije izvornog koda (svaku noć s GitHuba)
 * Svaki zahtjev mora imati tajni token (Script Properties → TOKEN).
 */
const FOLDER = 'GYMFIT';
const PARTS = { health: 'gymfit-health.json', diary: 'gymfit-diary.json', plan: 'gymfit-plan.json', seed: 'gymfit-uvoz.json' };
const WRITABLE = ['health', 'diary'];
const REPO_ZIP = 'https://codeload.github.com/beepmaninka/gf-k7q2/zip/refs/heads/main';

function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('TOKEN')) props.setProperty('TOKEN', Utilities.getUuid().replace(/-/g, ''));
  folder_();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'backupCode')) {
    ScriptApp.newTrigger('backupCode').timeBased().everyDays(1).atHour(3).create();
  }
  backupCode();
  Logger.log('TOKEN: ' + props.getProperty('TOKEN'));
}

// Backup izvornog koda: svaku noć skine zadnju verziju s GitHuba i spremi u GYMFIT/kod.
// Zadnja verzija se prepisuje, a jednom tjedno (nedjeljom) ostaje i datirana kopija.
function backupCode() {
  const res = UrlFetchApp.fetch(REPO_ZIP, { muteHttpExceptions: true, followRedirects: true });
  if (res.getResponseCode() !== 200) { Logger.log('Backup koda nije uspio: ' + res.getResponseCode()); return; }
  const parent = folder_();
  const it = parent.getFoldersByName('kod');
  const dir = it.hasNext() ? it.next() : parent.createFolder('kod');
  const blob = res.getBlob().setName('gymfit-kod-zadnji.zip');
  const old = dir.getFilesByName('gymfit-kod-zadnji.zip');
  while (old.hasNext()) old.next().setTrashed(true);
  dir.createFile(blob);
  if (new Date().getDay() === 0) {
    dir.createFile(blob.copyBlob().setName('gymfit-kod-' + Utilities.formatDate(new Date(), 'Europe/Zagreb', 'yyyy-MM-dd') + '.zip'));
    const dated = [];
    const all = dir.getFiles();
    while (all.hasNext()) { const f = all.next(); if (/^gymfit-kod-\d{4}/.test(f.getName())) dated.push(f); }
    dated.sort((a, b) => a.getName() < b.getName() ? 1 : -1).slice(8).forEach(f => f.setTrashed(true));
  }
}

function folder_() {
  const it = DriveApp.getFoldersByName(FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER);
}

function file_(name) {
  const it = folder_().getFilesByName(name);
  if (it.hasNext()) return it.next();
  // Claude trener može spremiti plan i izvan foldera: uzmi najnoviji s tim imenom.
  let newest = null;
  const all = DriveApp.getFilesByName(name);
  while (all.hasNext()) { const f = all.next(); if (!f.isTrashed() && (!newest || f.getLastUpdated() > newest.getLastUpdated())) newest = f; }
  return newest;
}

function read_(name) {
  const f = file_(name);
  if (!f) return null;
  try { return { data: JSON.parse(f.getBlob().getDataAsString('UTF-8')), updated: f.getLastUpdated().toISOString() }; }
  catch (e) { return { error: 'Neispravan JSON u ' + name }; }
}

function write_(name, obj) {
  const text = JSON.stringify(obj);
  const it = folder_().getFilesByName(name);
  if (it.hasNext()) it.next().setContent(text);
  else folder_().createFile(name, text, 'application/json');
}

function ok_(token) { return token && token === PropertiesService.getScriptProperties().getProperty('TOKEN'); }
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e) {
  if (!ok_(e.parameter.token)) return out_({ ok: false, error: 'token' });
  const want = (e.parameter.parts || 'health,plan,seed').split(',');
  const res = { ok: true, at: new Date().toISOString() };
  for (const p of want) if (PARTS[p]) res[p] = read_(PARTS[p]);
  return out_(res);
}

// Tijelo zahtjeva šalje se kao text/plain (bez CORS preflighta): {"token":"…","part":"diary","data":{…}}
function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'json' }); }
  if (!ok_(body.token)) return out_({ ok: false, error: 'token' });
  if (!WRITABLE.includes(body.part)) return out_({ ok: false, error: 'part' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    let data = body.data;
    if (body.part === 'health' && !data) {
      // Ravni oblik iz Prečaca: weightDates/weightValues, stepsDates/stepsValues...
      data = {};
      for (const k of ['weight', 'bodyFat', 'steps', 'restingHR', 'activeEnergy']) {
        if (body[k + 'Dates'] != null) data[k] = { dates: body[k + 'Dates'], values: body[k + 'Values'] };
      }
    }
    if (body.part === 'health') data = mergeHealth_(read_(PARTS.health)?.data, data);
    data = Object.assign({}, data, { updatedAt: new Date().toISOString() });
    write_(PARTS[body.part], data);
  } finally { lock.releaseLock(); }
  return out_({ ok: true });
}

// Prečac šalje zadnjih 7 dana; čuvamo 400 dana povijesti bez duplikata.
function mergeHealth_(old, fresh) {
  old = old || {};
  const merged = {};
  for (const key of ['weight', 'bodyFat', 'steps', 'restingHR', 'hrv', 'sleep', 'workouts', 'activeEnergy']) {
    const map = new Map();
    for (const row of [].concat(old[key] || [], normalize_(fresh[key]))) {
      if (!row || !row.date) continue;
      map.set(key === 'workouts' ? row.date + '|' + (row.type || '') : row.date, row);
    }
    const cutoff = Date.now() - 400 * 864e5;
    merged[key] = [...map.values()].filter(r => Date.parse(r.date) >= cutoff).sort((a, b) => a.date < b.date ? 1 : -1);
  }
  return merged;
}

// Prečaci ponekad šalju vrijednosti kao tekst odvojen novim redovima; ovo ih pretvara u [{date,value}].
function normalize_(v) {
  if (Array.isArray(v)) return v;
  if (v && typeof v === 'object' && v.dates && v.values) {
    const d = String(v.dates).split('\n'), x = String(v.values).split('\n');
    return d.map((date, i) => ({ date: date.trim(), value: parseFloat(String(x[i]).replace(',', '.')) })).filter(r => r.date && isFinite(r.value));
  }
  return [];
}
