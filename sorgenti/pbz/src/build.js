// Monta la guida: unisce i file in data/, applica il glossario, calcola quando sbloccare ogni voce (anti-spoiler)
// Uso: node build.js  → out/artifact/index.html + out/artifact/guide.json + out/phantom-blade-zero-guida.html
const fs = require('fs'), path = require('path');
const SP = path.resolve(__dirname, '..');
const D = path.join(SP, 'data');
const OUT = path.join(SP, 'out');
const rd = f => { try { return JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); } catch (e) { if (fs.existsSync(path.join(D, f))) console.error('JSON ROTTO', f, e.message); return {}; } };

const gl = rd('glossary.json'), s1 = rd('story1.json'), s2 = rd('story2.json'), ta = rd('tales.json'),
  bo = rd('bosses.json'), ge = rd('gear.json'), ex = rd('extra.json'), fix = rd('fixes.json');

// ---------- glossario ----------
const OK = new Set(['alta', 'media']);
const gloss = [];
const seen = new Map();
const gl2 = rd('glossary2.json'), gl3 = rd('glossary3.json');
for (const t of [].concat(gl3.terms || [], gl2.terms || [], gl.terms || [])) {
  if (!t || !t.en) continue;
  const en = t.en.trim();
  const it = t.it && OK.has(String(t.conf || '').toLowerCase()) ? String(t.it).trim() : null;
  const k = en.toLowerCase();
  const prev = seen.get(k);
  if (prev && prev.it) { if (!prev.cat && t.cat) prev.cat = t.cat; continue; }
  const o = { en, it, conf: t.conf || null, cat: t.cat || (prev && prev.cat) || null };
  if (prev) Object.assign(prev, o); else { seen.set(k, o); gloss.push(o); }
}
for (const t of (gl.trophies || [])) {
  if (!t || !t.en || !t.it) continue;
  const k = t.en.trim().toLowerCase();
  if (!seen.has(k)) { const o = { en: t.en.trim(), it: t.it.trim(), conf: 'alta' }; seen.set(k, o); gloss.push(o); }
}
for (const [en, it] of Object.entries(fix.gloss || {})) { // correzioni manuali
  const k = en.toLowerCase(); const o = seen.get(k);
  if (o) o.it = it; else { const n = { en, it, conf: 'manuale' }; seen.set(k, n); gloss.push(n); }
}

// nomi propri cinesi: restano uguali in italiano (non vanno in corsivo)
const INI = ['', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
const FIN = ['a', 'o', 'e', 'i', 'u', 'v', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ue', 'ueng'];
const SYL = new Set(); INI.forEach(i => FIN.forEach(f => SYL.add(i + f)));
['ten', 'hen', 'pen', 'men', 'den', 'ken', 'fan', 'man', 'pan', 'can', 'ban', 'tan', 'van', 'sun', 'run', 'gun', 'bun', 'fun', 'hun', 'shin'].forEach(w => { if (!['men', 'fan', 'man', 'pan', 'can', 'ban', 'tan', 'sun', 'run', 'gun', 'hun', 'ken', 'hen', 'pen', 'den', 'ben'].includes(w)) SYL.delete(w); });
function isPinyinWord(w) {
  w = w.toLowerCase().replace(/[’']/g, '');
  if (!/^[a-zü]+$/.test(w)) return false;
  const ok = [true]; for (let i = 1; i <= w.length; i++) { ok[i] = false; for (let j = Math.max(0, i - 6); j < i; j++) if (ok[j] && SYL.has(w.slice(j, i))) { ok[i] = true; break; } }
  return ok[w.length];
}
const ENGLISH = new Set(['the', 'of', 'and', 'man', 'fan', 'ban', 'can', 'pan', 'sun', 'run', 'gun', 'den', 'hen', 'pen', 'ten', 'men', 'me', 'he', 'she', 'we', 'a', 'an', 'on', 'in', 'to', 'go', 'long', 'tang', 'bang', 'gang', 'hang', 'pang', 'sang', 'wang']);
function isChineseName(n) {
  const ws = n.split(/[\s-]+/).filter(Boolean);
  if (!ws.length || ws.length > 4) return false;
  if (ws.every(w => ENGLISH.has(w.toLowerCase()))) return false;
  return ws.every(w => /^[A-Z]/.test(w) && isPinyinWord(w)) && !ws.some(w => ['The', 'Of', 'And'].includes(w));
}

// ---------- storia ----------
let story = [].concat(s1.chapters || [], s2.chapters || []);
// capitoli arricchiti con indicazioni precise (data/dir/*.out.json)
{ const outMap = {}; const dd = path.join(D, 'dir');
  if (fs.existsSync(dd)) for (const f of fs.readdirSync(dd).filter(f => f.endsWith('.out.json')).sort()) {
    try { const o = JSON.parse(fs.readFileSync(path.join(dd, f), 'utf8')); (o.chapters || []).forEach(c => { if (c && c.id && (c.steps || []).length) outMap[c.id] = c; }); } catch (e) { console.error('JSON ROTTO', f, e.message); }
  }
  let used = 0; story = story.map(c => { if (outMap[c.id] && outMap[c.id].steps.length >= (c.steps || []).length) { used++; return outMap[c.id]; } return c; });
  console.log('capitoli con indicazioni nuove', used); }
const unbr = x => String(x || '').replace(/\[\[|\]\]/g, '').trim();
story.forEach(c => { c.en = unbr(c.en); });
(ta.tales || []).forEach(t => { t.en = unbr(t.en); });
(s2.endings || []).forEach(e => { e.en = unbr(e.en); });
story.forEach(c => { let n = 0; (c.steps || []).forEach((st, j) => { if (st.sid == null) st.sid = String(j); else if (st.sid === 'new') st.sid = 'n' + (++n); }); });
const ids = new Set();
story.forEach((c, i) => { if (!c.id || ids.has(c.id)) c.id = 'c' + i; ids.add(c.id); });

// primo capitolo in cui compare ogni nome
const NAME_RE = /\[\[([^\]]+?)\]\]/g;
const names = o => { const s = JSON.stringify(o || ''); const r = []; let m; NAME_RE.lastIndex = 0; while ((m = NAME_RE.exec(s))) r.push(m[1].trim()); return r; };
const first = new Map();
story.forEach((c, i) => names(c).forEach(n => { const k = n.toLowerCase(); if (!first.has(k)) first.set(k, i); }));
const fc = n => { if (!n) return null; const k = String(n).replace(/^\[\[|\]\]$/g, '').trim().toLowerCase(); return first.has(k) ? first.get(k) : null; };
const LAST = story.length - 1;
function atOf(primary, fallbacks, unknownLast) {
  // 1) nome principale; 2) il più tardo tra i nomi noti nei campi di riserva; 3) sconosciuto
  for (const p of [].concat(primary || [])) { const a = fc(p); if (a != null) return a; }
  let best = null;
  for (const f of [].concat(fallbacks || [])) for (const n of names(f)) { const a = fc(n); if (a != null && (best == null || a > best)) best = a; }
  if (best != null) return best;
  return unknownLast ? LAST : null;
}
const strip = s => String(s || '').replace(/^\[\[|\]\]$/g, '').trim();
const firstName = s => { const n = names(s); return n.length ? n[0] : strip(s); };

// ---------- racconti ----------
const tales = (ta.tales || []).map((t, i) => { t.id = t.id || 't' + i; t.at = atOf([strip(t.en)], [t.region, t.giver, t.start], false); return t; });
const order = (ta.order || []).map(o => (o.at = atOf([], [o.when, o.do], false), o));
const missables = (ta.missables || []).map(m => (m.at = atOf([strip(m.en)], [m.deadline], false), m));

// ---------- boss ----------
const bosses = (bo.bosses || []).map((b, i) => { b.id = b.id || 'b' + i; const fin = b.type === 'finale'; b.at = fin ? LAST : atOf([firstName(b.en), firstName(b.epithet)], [b.region, b.where], true); return b; });

// ---------- equipaggiamento ----------
const gear = Object.assign({}, ge);
['weapons', 'edges', 'gear'].forEach(k => { gear[k] = (ge[k] || []).map(w => (w.at = atOf([firstName(w.en)], [w.where, w.how], true), w)); });
gear.progression = (ge.progression || []).map(p => (p.at = atOf([], [p.when, p.use], false), p));
gear.builds = (ge.builds || []).map(b => (b.at = atOf([], [b.weapons, b.edges, b.gear], false), b));

// ---------- extra ----------
const extra = Object.assign({}, ex);
extra.secrets = (ex.secrets || []).map(x => (x.at = atOf([firstName(x.en)], [x.where, x.how], true), x));
extra.collectibles = (ex.collectibles || []).map(c => { c.list = (c.list || []).map(x => (x.at = atOf([firstName(x.en)], [x.where], true), x)); return c; });
extra.trophies = (ex.trophies || []).map(t => (t.at = atOf([], [t.desc, t.how], false), t));

// ---------- abbinamento tollerante dei nomi al glossario ----------
const norm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[“”"«»]/g, '').replace(/[’]/g, "'").replace(/\s+/g, ' ').trim().replace(/^the /, '');
const SYN = [[/\bfragments?\b/g, 'shard'], [/\bshards\b/g, 'shard'], [/\bloong\b/g, 'long']];
const syn = x => SYN.reduce((a, [r, w]) => a.replace(r, w), x);
const keysOf = x => { const k = syn(norm(x)); const out = [k]; if (k.endsWith('s')) out.push(k.slice(0, -1)); return out; };
const stripPar = x => String(x).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
const FZ = new Map();
const putF = (en, it, cat) => { if (!en || !it) return; for (const k of keysOf(en)) if (!FZ.has(k)) FZ.set(k, { it, cat }); };
for (const g of gloss) {
  if (!g.it) continue;
  putF(g.en, g.it, g.cat);
  const itS = stripPar(g.it);
  if (/\(/.test(g.en)) {
    putF(stripPar(g.en), itS, g.cat);
    const inner = (g.en.match(/\(([^)]*)\)/) || [])[1];
    if (inner && /^[A-Z]/.test(inner) && !/[\/:]/.test(inner) && inner.split(' ').length <= 5) putF(inner, itS, g.cat);
  }
  if (/, /.test(g.en) && /,/.test(g.it)) putF(g.en.split(', ')[0], g.it.split(/,\s*/)[0], g.cat);
}
for (const t of (gl.terms || [])) if (t.alt && t.it) putF(t.alt, t.it, t.cat);
const ART = /^(il|lo|la|i|gli|le|l'|un|una|uno|un'|del|della|dei|delle|di|da|nel|nella)\b/i;
const cap = it => (/^[a-zàèéìòù]/.test(it) && !ART.test(it)) ? it[0].toUpperCase() + it.slice(1) : it;
let fuzzyHits = 0;
function resolveName(n) {
  const k = n.toLowerCase();
  const g = seen.get(k);
  if (g && g.it) return;
  for (const key of keysOf(n)) { const f = FZ.get(key); if (f) { const o = { en: n, it: f.it, conf: 'fuzzy', cat: (g && g.cat) || f.cat || null }; if (g) Object.assign(g, o); else { seen.set(k, o); gloss.push(o); } fuzzyHits++; return; } }
}

// glossario: nomi cinesi uguali
const allNames = new Map();
const countNames = o => names(o).forEach(n => allNames.set(n, (allNames.get(n) || 0) + 1));
[story, tales, bosses, gear, extra, s2.endings, order].forEach(countNames);
for (const [n] of allNames) resolveName(n);
for (const g of gloss) if (g.it) g.it = cap(g.it.replace(/\s*\((plurale|verbo|anche|una descrizione|nome usato)[^)]*\)/g, '').trim());
for (const [n] of allNames) { const k = n.toLowerCase(); if (!seen.has(k) && isChineseName(n)) { const o = { en: n, it: null, same: true }; seen.set(k, o); gloss.push(o); } else if (seen.has(k) && !seen.get(k).it && isChineseName(n)) seen.get(k).same = true; }

// nomi degli attacchi dei boss: non sono testo del gioco → testo semplice se non tradotti
const known = n => { const g = seen.get(n.toLowerCase()); return g && (g.it || g.same); };
const unwrap = x => String(x || '').replace(/\[\[([^\]]+?)\]\]/g, (m, n) => known(n.trim()) ? m : n);
bosses.forEach(b => (b.moves || []).forEach(m => { m.n = unwrap(m.n); }));
allNames.clear(); [story, tales, bosses, gear, extra, s2.endings, order].forEach(countNames);
// ---------- tipo di ogni nome (per il colore) ----------
const CAT = { luogo: 'pl', personaggio: 'np', boss: 'bs', nemico: 'bs', arma: 'wp', 'phantom edge': 'wp', equip: 'it', oggetto: 'it', materiale: 'it', racconto: 'qu', capitolo: 'qu', finale: 'qu', 'abilità': 'mc', meccanica: 'mc', trofeo: 'mc' };
const DER = new Map(), STR = new Map();
const derive = (x, c) => names(x).forEach(n => { const k = n.toLowerCase(); if (!DER.has(k)) DER.set(k, c); });
const strong = (x, c) => names(x).forEach(n => { const k = n.toLowerCase(); if (!STR.has(k)) STR.set(k, c); });
['weapons', 'edges'].forEach(k => (gear[k] || []).forEach(w => strong(w.en, 'wp')));
bosses.forEach(b => { strong(b.en, 'bs'); strong(b.epithet, 'bs'); });
(gear.gear || []).forEach(w => strong(w.en, 'it'));
tales.forEach(t => strong('[[' + t.en + ']]', 'qu'));
((gear.upgrades || {}).materials || []).forEach(m => derive(m.en, 'it'));
(((gear.skills || {}).list) || []).forEach(m => derive(m.en, 'mc'));
tales.forEach(t => { derive('[[' + t.en + ']]', 'qu'); derive(t.giver, 'np'); derive(t.region, 'pl'); derive(t.reward, 'it'); });
story.forEach(c => { derive('[[' + c.en + ']]', 'qu'); derive(c.region, 'pl'); (c.steps || []).forEach(st => { derive(st.loot, 'it'); if (st.k === 'shrine') derive(st.title, 'pl'); if (st.k === 'weapon') derive(st.loot, 'wp'); }); });
(s2.endings || []).forEach(e => derive('[[' + e.en + ']]', 'qu'));
(extra.collectibles || []).forEach(c => (c.list || []).forEach(x => derive(x.en, 'it')));
(extra.trophies || []).forEach(t => derive(t.en, 'mc'));
bosses.forEach(b => derive(b.region, 'pl'));
const FCAT = new Map(Object.entries(fix.cat || {}).map(([k, v]) => [k.toLowerCase(), v]));
const catOf = n => { const fx = FCAT.get(n.toLowerCase()); if (fx) return fx; const sc = STR.get(n.toLowerCase()); if (sc) return sc; const g = seen.get(n.toLowerCase()); const c = g && g.cat && CAT[String(g.cat).toLowerCase()]; if (c) return c; const d = DER.get(n.toLowerCase()); if (d) return d; if (isChineseName(n)) return 'np';
  if (/\b(Letter|Report|Log|Notes|Edict|Deed|Diary|Journal|Advice|Invitation|Notice|Decree|Plan|Oath|Pledge|Files|Comments|Reply|Rebellion|Key|Crank|Talisman|Scroll|Blueprint|Memory Flower|Fragment|Shard|Eye|Emblem)\b|^To My|\?$/.test(n)) return 'it';
  if (/\b(Disciple|Beggar|Monk|Shopkeeper|Captain|Thief|Actress|Forge|Jewel|Peddler|Swordsman|Swordswoman|Weaver|Hunter|Master|Sculptor|Brother|Sister|Elder)\b/.test(n)) return 'np';
  if (/\b(Powderkeg|Maskwalker|Brute|Guards?|Warden|Puppet)\b/.test(n)) return 'bs';
  if (/\b(Tower|Ruins|Gate|Door|Pavilion|Hall|Manor|Estate|Village|Valley|Forest|Lake|Courtyard|Rift|Settlement|Cellar|Camp)\b/.test(n)) return 'pl';
  return null; };
const glossOut = [];
for (const [n] of allNames) { const g = seen.get(n.toLowerCase()); const c = catOf(n); glossOut.push({ en: n, it: g && g.it || undefined, same: g && g.same || undefined, c: c || undefined }); }
const usedKeys = new Set(glossOut.map(g => g.en.toLowerCase()));
for (const g of gloss) if ((g.it || g.same) && !usedKeys.has(g.en.toLowerCase())) glossOut.push({ en: g.en, it: g.it || undefined, same: g.same || undefined, c: catOf(g.en) || undefined, x: 1 });
// gruppo inventario per ogni nome
const IVS = new Map();
(gear.weapons || []).forEach(w => names(w.en).forEach(n => IVS.set(n.toLowerCase(), 'arm')));
(gear.edges || []).forEach(w => names(w.en).forEach(n => IVS.set(n.toLowerCase(), 'ete')));
(gear.gear || []).forEach(w => { const c = String(w.cat || ''); const g = /access/.test(c) ? 'acc' : /cura/.test(c) ? 'med' : /materiale/.test(c) ? 'mat' : 'key'; names(w.en).forEach(n => IVS.set(n.toLowerCase(), g)); });
const ivOf = n => {
  const k = n.toLowerCase(); if (IVS.has(k)) return IVS.get(k);
  if (/^remnant dust$|^sha-chi essence$/i.test(n)) return 'cur';
  if (/Memory Flower|Letter|Report|Log\b|Notes|Edict|Deed|Diary|Journal|Advice|Invitation|Notice|Decree|Plan\b|Oath|Pledge|Files|Comments|Reply|Rebellion|Scroll|Blueprint|^To My|\?$|Wulin Tales|Reflections/.test(n)) return 'doc';
  if (/Fragment|Shard|Metal|Amber|Blackstone|Charcoal|Solvent|Wood|Copper|Ingot|Crystal(?! Puppet)|Thread|Silk|Ore|Jade(?! )|Polish|Essence/.test(n)) return 'mat';
  const g = seen.get(k); const c = g && String(g.cat || '').toLowerCase();
  if (c === 'materiale') return 'mat'; if (c === 'equip') return 'acc'; if (c === 'arma') return 'arm'; if (c === 'phantom edge') return 'ete';
  if (/Key|Crank|Talisman|Eye|Emblem|Mask|Token|Seal|Bell(?! )|Tongue|Head|Box|Cube|Pipa|Fan|Comb|Ribbon|Beads|Idol/.test(n)) return 'key';
  if (c === 'oggetto') return 'key';
  return null;
};
glossOut.forEach(g => { const v = ivOf(g.en); if (v) g.iv = v; });
// riserva: passi di raccolta senza elenco → oggetti presi dal titolo
let autoLoot = 0;
story.forEach(c => (c.steps || []).forEach(st => {
  if ((st.loot && st.loot.length) || !['loot', 'rare', 'weapon'].includes(st.k)) return;
  const ns = names(st.title).filter(n => { const c2 = catOf(n); return (c2 === 'it' || c2 === 'wp') && ivOf(n) !== 'cur'; });
  if (ns.length) { st.loot = ns.map(n => '[[' + n + ']]'); autoLoot++; }
}));
console.log('elenchi oggetti ricavati dai titoli', autoLoot);
// posizioni nella storia: dove inizia ogni racconto e quando scade
const POS = []; story.forEach((c, ci) => (c.steps || []).forEach((st, j) => POS.push({ ci, j, k: st.k, tn: names(st.title).map(n => n.toLowerCase()), xn: names([st.text, st.loot]).map(n => n.toLowerCase()) })));
const posKey = p => p ? { c: story[p.ci].id, s: story[p.ci].steps[p.j].sid } : null;
const findPos = (name, kinds, minCi = 0) => { const k = name.toLowerCase();
  return POS.find(p => p.ci >= minCi && (!kinds || kinds.includes(p.k)) && p.tn.includes(k)) || POS.find(p => p.ci >= minCi && (!kinds || kinds.includes(p.k)) && p.xn.includes(k)) || null; };
const regCi = t => { const r = names(t.region)[0]; if (!r) return 0; const i = story.findIndex(c => names(c.region).some(n => n.toLowerCase() === r.toLowerCase())); return i < 0 ? 0 : i; };
let tStart = 0, tDl = 0;
tales.forEach(t => {
  const rc = regCi(t);
  const k0 = t.en.toLowerCase();
  const st = POS.find(p => p.ci >= rc && (p.tn.includes(k0) || p.xn.includes(k0))) || findPos(t.en, null);
  if (st) { t.startAt = posKey(st); tStart++; if (t.at == null || st.ci > t.at) t.at = st.ci; }
  if (t.miss) {
    let best = null;
    for (const n of names(t.deadline)) { const p = findPos(n, ['boss', 'ponr']); if (p && (!best || p.ci < best.ci || (p.ci === best.ci && p.j < best.j))) best = p; }
    if (best && (!st || best.ci > st.ci || (best.ci === st.ci && best.j > st.j))) { t.dlAt = posKey(best); tDl++; }
  }
});
console.log('racconti con inizio trovato', tStart, '/', tales.length, '| con scadenza trovata', tDl, '/', tales.filter(t => t.miss).length);
const lo = rd('loadout.json');
const cc = {}; glossOut.filter(g => !g.x).forEach(g => cc[g.c || '-'] = (cc[g.c || '-'] || 0) + 1); console.log('tipi dei nomi', JSON.stringify(cc));
const G = {
  meta: { sub: 'Guida completa al 100% · aggiornata al ' + (fix.date || '24 novembre 2026'), built: new Date().toISOString() },
  glossary: glossOut,
  story, endings: s2.endings || [], ngplus: s2.ngplus || '', routeNote: s2.order || '', routeAt: atOf([], [s2.order], false),
  order, tales, trueEnding: ta.trueEnding || [], trueAt: atOf([], [ta.trueEnding], false), missables, talesCount: ta.count || '',
  bosses, bossColors: bo.colors || ex.colors || '', bossGeneral: bo.general || [],
  gear, extra, loadout: lo.chapters || {}, loadoutRules: lo.rules || [],
  ratings: (() => { const r = rd('ratings.json'); const o = {}; for (const [k, v] of Object.entries(r.items || {})) o[k.replace(/^\[\[|\]\]$/g, '').trim().toLowerCase()] = v; return o; })(),
  ratingsMethod: rd('ratings.json').method || '',
  phaseOf: { p0: 'early', p1: 'early', c1: 'early', c2: 'early', c3: 'early', c4: 'early', c6: 'mid', c4b: 'mid', c5: 'mid', c7a: 'mid', c10: 'mid', cmanor: 'mid', c7b: 'mid', c4c: 'late', c8: 'late', cfrozen: 'late', c9: 'late' }
};
fs.mkdirSync(path.join(OUT, 'artifact'), { recursive: true });
const json = JSON.stringify(G);
fs.writeFileSync(path.join(OUT, 'artifact', 'guide.json'), json);
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
fs.writeFileSync(path.join(OUT, 'artifact', 'index.html'), tpl.replace('/*DATA*/', ''));
const inline = 'window.GUIDE=' + json.replace(/</g, '\\u003c').replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028').replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029') + ';';
const offline = '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style></head><body>' + tpl.replace('/*DATA*/', inline) + '</body></html>';
fs.writeFileSync(path.join(OUT, 'phantom-blade-zero-guida.html'), offline);
// ---------- versione app installabile (PWA) ----------
{
  const PW = path.join(OUT, 'pwa'); fs.mkdirSync(PW, { recursive: true });
  const ver = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const head = '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>Guida Phantom Blade Zero</title><meta name="description" content="Guida completa al 100% di Phantom Blade Zero, senza spoiler.">'
    + '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png" type="image/png"><link rel="apple-touch-icon" href="apple-touch-icon.png">'
    + '<meta name="theme-color" content="#f8f9f7" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#161a20" media="(prefers-color-scheme: dark)">'
    + '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Guida PBZ">'
    + '<meta name="build" content="' + ver + '"><script>window.PWA=true</script>'
    + '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style></head><body>';
  fs.writeFileSync(path.join(PW, 'index.html'), head + tpl.replace('/*DATA*/', '') + '</body></html>');
  fs.writeFileSync(path.join(PW, 'guide.json'), json);
  fs.writeFileSync(path.join(PW, 'manifest.webmanifest'), JSON.stringify({
    name: 'Guida Phantom Blade Zero', short_name: 'Guida PBZ', description: 'Guida completa al 100% di Phantom Blade Zero, senza spoiler.',
    lang: 'it', start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
    background_color: '#0d0f13', theme_color: '#161a20',
    icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
  }, null, 1));
  fs.writeFileSync(path.join(PW, 'sw.js'), `// Guida PBZ: funziona offline. Rete prima (contenuti sempre aggiornati), copia salvata se manca internet.
const CACHE = 'pbz-guida-${ver}';
const CORE = ['./', './index.html', './guide.json', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html'))));
  } else if (/fonts\\.(googleapis|gstatic)\\.com$/.test(u.host)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res; })));
  }
});
`);
  console.log('app installabile pronta in out/pwa (versione ' + ver + ')');
}

// ---------- rapporto ----------
const miss = [...allNames].filter(([n]) => { const g = seen.get(n.toLowerCase()); return !g || (!g.it && !g.same); }).sort((a, b) => b[1] - a[1]);
const tr = [...allNames].filter(([n]) => { const g = seen.get(n.toLowerCase()); return g && g.it; });
fs.writeFileSync(path.join(OUT, 'missing-names.txt'), miss.map(([n, c]) => c + '\t' + n).join('\n'));
const nSteps = story.reduce((a, c) => a + (c.steps || []).length, 0);
console.log('capitoli', story.length, 'passi', nSteps, '| racconti', tales.length, '| boss', bosses.length, '| armi', (gear.weapons || []).length, 'edge', (gear.edges || []).length, 'oggetti', (gear.gear || []).length, 'build', (gear.builds || []).length, '| segreti', extra.secrets.length, 'trofei', extra.trophies.length);
console.log('nomi usati', allNames.size, '| tradotti', tr.length, '| uguali (cinesi)', [...allNames].filter(([n]) => { const g = seen.get(n.toLowerCase()); return g && !g.it && g.same; }).length, '| senza italiano', miss.length);
const nullAt = [['racconti', tales], ['boss', bosses], ['armi', gear.weapons || []], ['segreti', extra.secrets]].map(([k, L]) => k + ' ' + L.filter(x => x.at == null).length + ' senza capitolo, ' + L.filter(x => x.at === LAST).length + ' all\'ultimo').join(' | ');
console.log(nullAt);
console.log('abbinati per somiglianza', fuzzyHits);
console.log('peso json', (json.length / 1024).toFixed(0) + ' KB');
