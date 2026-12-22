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
  if (e.parameter.code && e.parameter.state) return withingsHandleCallback_(e);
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
  for (const key of ['weight', 'bodyFat', 'steps', 'restingHR', 'hrv', 'sleep', 'workouts', 'activeEnergy', 'totalEnergy', 'distance']) {
    const map = new Map();
    for (const row of [].concat(old[key] || [], normalize_(fresh[key]))) {
      if (!row || !row.date) continue;
      map.set(row.date, row);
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

// ===== WITHINGS (direktno, bez iOS Prečaca) =====
// Script properties: WITHINGS_CLIENT_ID, WITHINGS_SECRET (upisuje Samir), WITHINGS_REFRESH (sprema skripta).
// Callback URL u Withings developer appu = ovaj web app /exec URL.
const WITHINGS_API = 'https://wbsapi.withings.net';

function withingsCallbackUrl_() { return 'https://script.google.com/macros/s/AKfycbyGCqAGwtubJkNuLmKX-MvXik1zXu92vm7pit3UNxmrX4G-YhwgGedGndu951Un00OPnQ/exec'; }

// 1) Pokreni u editoru: u logu dobiješ link, otvori ga i odobri pristup.
function withingsAuthLink() {
  const p = PropertiesService.getScriptProperties();
  const state = Utilities.getUuid().replace(/-/g, '');
  p.setProperty('WITHINGS_STATE', state);
  const url = 'https://account.withings.com/oauth2_user/authorize2?response_type=code' +
    '&client_id=' + encodeURIComponent(p.getProperty('WITHINGS_CLIENT_ID')) +
    '&scope=' + encodeURIComponent('user.info,user.metrics,user.activity') +
    '&redirect_uri=' + encodeURIComponent(withingsCallbackUrl_()) +
    '&state=' + state;
  Logger.log(url);
  return url;
}

// 2) Withings vrati korisnika na /exec?code=…&state=… — doGet to prosljeđuje ovamo.
function withingsHandleCallback_(e) {
  const p = PropertiesService.getScriptProperties();
  if (!e.parameter.state || e.parameter.state !== p.getProperty('WITHINGS_STATE')) {
    return HtmlService.createHtmlOutput('GYMFIT: neispravan state, pokreni withingsAuthLink ponovno.');
  }
  const r = withingsToken_({ grant_type: 'authorization_code', code: e.parameter.code, redirect_uri: withingsCallbackUrl_() });
  p.deleteProperty('WITHINGS_STATE');
  if (!r.ok) return HtmlService.createHtmlOutput('GYMFIT: Withings greška ' + r.error);
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'withingsSync')) {
    ScriptApp.newTrigger('withingsSync').timeBased().everyHours(6).create();
  }
  const n = withingsSync();
  return HtmlService.createHtmlOutput('<h2 style="font-family:sans-serif">GYMFIT ✓ Withings spojen</h2><p style="font-family:sans-serif">Povučeno mjerenja: ' + n + '. Možeš zatvoriti ovu stranicu.</p>');
}

function withingsToken_(extra) {
  const p = PropertiesService.getScriptProperties();
  const payload = Object.assign({ action: 'requesttoken', client_id: p.getProperty('WITHINGS_CLIENT_ID'), client_secret: p.getProperty('WITHINGS_SECRET') }, extra);
  const res = JSON.parse(UrlFetchApp.fetch(WITHINGS_API + '/v2/oauth2', { method: 'post', payload: payload, muteHttpExceptions: true }).getContentText());
  if (res.status !== 0) return { ok: false, error: res.status + ' ' + (res.error || '') };
  p.setProperty('WITHINGS_REFRESH', res.body.refresh_token);
  p.setProperty('WITHINGS_ACCESS', res.body.access_token);
  p.setProperty('WITHINGS_EXPIRES', String(Date.now() + (res.body.expires_in - 300) * 1000));
  return { ok: true };
}

function withingsAccess_() {
  const p = PropertiesService.getScriptProperties();
  if (Number(p.getProperty('WITHINGS_EXPIRES') || 0) > Date.now()) return p.getProperty('WITHINGS_ACCESS');
  if (!p.getProperty('WITHINGS_REFRESH')) throw new Error('Withings nije spojen');
  const r = withingsToken_({ grant_type: 'refresh_token', refresh_token: p.getProperty('WITHINGS_REFRESH') });
  if (!r.ok) throw new Error('Withings refresh: ' + r.error);
  return p.getProperty('WITHINGS_ACCESS');
}

function withingsCall_(path, payload) {
  const res = JSON.parse(UrlFetchApp.fetch(WITHINGS_API + path, {
    method: 'post', payload: payload, muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + withingsAccess_() }
  }).getContentText());
  if (res.status !== 0) throw new Error('Withings ' + path + ' status ' + res.status);
  return res.body;
}

// 3) Svakih 6 h: zadnjih 30 dana mjerenja s vage + korake/kalorije → gymfit-health.json
function withingsSync() {
  // Prvi put povuci 400 dana povijesti (graf trenda u appu), poslije samo zadnjih 30.
  const props = PropertiesService.getScriptProperties();
  const days = props.getProperty('WITHINGS_BACKFILLED') === '2' ? 30 : 400, now = Math.floor(Date.now() / 1000), start = now - days * 86400;
  const fresh = { weight: [], bodyFat: [], restingHR: [], steps: [], activeEnergy: [], totalEnergy: [], distance: [], workouts: [] };
  const typeKey = { 1: 'weight', 6: 'bodyFat', 11: 'restingHR' };
  let offset = 0, more = 1;
  while (more) {
    const body = withingsCall_('/measure', Object.assign({ action: 'getmeas', meastypes: '1,6,11', category: 1, startdate: start, enddate: now }, offset ? { offset: offset } : {}));
    for (const g of body.measuregrps || []) {
      const date = new Date(g.date * 1000).toISOString();
      for (const m of g.measures) if (typeKey[m.type]) fresh[typeKey[m.type]].push({ date: date, value: Math.round(m.value * Math.pow(10, m.unit) * 100) / 100, source: 'Withings' });
    }
    more = body.more ? 1 : 0; offset = body.offset || 0;
  }
  const ymd = d => Utilities.formatDate(d, 'Europe/Zagreb', 'yyyy-MM-dd');
  offset = 0; more = 1;
  while (more) {
    const body = withingsCall_('/v2/measure', Object.assign({ action: 'getactivity', startdateymd: ymd(new Date(start * 1000)), enddateymd: ymd(new Date()), data_fields: 'steps,calories,totalcalories,distance' }, offset ? { offset: offset } : {}));
    for (const a of body.activities || []) {
      const date = a.date + 'T12:00:00+01:00';
      if (a.steps != null) fresh.steps.push({ date: date, value: a.steps, source: 'Withings' });
      if (a.calories != null) fresh.activeEnergy.push({ date: date, value: Math.round(a.calories), source: 'Withings' });
      if (a.totalcalories != null) fresh.totalEnergy.push({ date: date, value: Math.round(a.totalcalories), source: 'Withings' });
      if (a.distance != null) fresh.distance.push({ date: date, value: Math.round(a.distance), source: 'Withings' });
    }
    more = body.more ? 1 : 0; offset = body.offset || 0;
  }
  // Treninzi koje Withings vidi (sat, aplikacija ili uvoz iz Apple Healtha).
  const wType = { 1: 'Hodanje', 2: 'Trčanje', 3: 'Planinarenje', 6: 'Bicikl', 7: 'Plivanje', 12: 'Tenis', 13: 'Stolni tenis', 14: 'Squash', 15: 'Badminton', 16: 'Trening snage', 17: 'Fitness', 18: 'Eliptični trenažer', 19: 'Pilates', 20: 'Košarka', 21: 'Nogomet', 24: 'Odbojka', 28: 'Joga', 29: 'Ples', 30: 'Boks', 33: 'Borilački sport', 34: 'Skijanje', 35: 'Snowboard', 36: 'Aktivnost', 187: 'Veslanje', 188: 'Zumba', 195: 'Penjanje', 272: 'Multisport', 306: 'Hodanje na traci', 307: 'Trčanje na traci', 308: 'Sobni bicikl', 456: 'Padel' };
  try {
    offset = 0; more = 1;
    while (more) {
      const body = withingsCall_('/v2/measure', Object.assign({ action: 'getworkouts', startdateymd: ymd(new Date(start * 1000)), enddateymd: ymd(new Date()), data_fields: 'calories,distance,steps,hr_average' }, offset ? { offset: offset } : {}));
      for (const w of body.series || []) {
        fresh.workouts.push({ date: new Date(w.startdate * 1000).toISOString(), type: wType[w.category] || 'Aktivnost', minutes: Math.round((w.enddate - w.startdate) / 60), kcal: w.data && w.data.calories != null ? Math.round(w.data.calories) : null, km: w.data && w.data.distance ? Math.round(w.data.distance / 10) / 100 : null, hr: w.data && w.data.hr_average || null, source: 'Withings' });
      }
      more = body.more ? 1 : 0; offset = body.offset || 0;
    }
  } catch (err) { Logger.log('Withings treninzi: ' + err); }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = Object.assign(mergeHealth_(read_(PARTS.health)?.data, fresh), { updatedAt: new Date().toISOString(), withingsAt: new Date().toISOString() });
    write_(PARTS.health, data);
  } finally { lock.releaseLock(); }
  props.setProperty('WITHINGS_BACKFILLED', '2');
  const n = fresh.weight.length + fresh.steps.length;
  Logger.log('Withings: težina ' + fresh.weight.length + ', masnoća ' + fresh.bodyFat.length + ', dani koraka ' + fresh.steps.length);
  return n;
}
