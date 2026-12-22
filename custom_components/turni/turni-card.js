// turni-calendar-card: calendario turni di lavoro (Ciclo 6+4, Campagna 3+1, Fuori Campagna 5+2)
// Config opzionale: title. Le impostazioni (turni attivi, inizio/fine, schema) restano salvate nel browser.
(() => {
  if (customElements.get('turni-calendar-card')) return;
  const DAY = 86400000;
  const MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  const GIORNI = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  const SH = {
    '1': {n:'Mattina', h:'06:00–14:00', c:'m'},
    '2': {n:'Pomeriggio', h:'14:00–22:00', c:'p'},
    '3': {n:'Notte', h:'22:00–06:00', c:'n'},
    'R': {n:'Riposo', h:'', c:'r'},
    'RE': {n:'RE', h:'14:00–22:00', c:'re'},
    'MS': {n:'MS', h:'14:00–22:00', c:'ms'},
    'CO': {n:'Congedo', h:'', c:'co'},
    'PE': {n:'Permesso', h:'', c:'pe'},
    'FE': {n:'Festività', h:'', c:'fe'},
    'FER': {n:'Ferie', h:'', c:'fer'},
    'MAL': {n:'Malattia', h:'', c:'mal'},
    'ROL': {n:'ROL', h:'', c:'rol'},
    'ST': {n:'Straordinario', h:'', c:'st'},
    'AS': {n:'Assemblea', h:'', c:'as'},
    'SP': {n:'Spezzato', h:'08:00–12:00 · 13:00–17:00 · pausa 12:00–13:00 (1h)', c:'sp'},
    'COH': {n:'Congedo (ore)', h:'', c:'co'},
    'AR': {n:'Assemblea/Riunione', h:'', c:'ar'},
    'X': {n:'Nessun turno', h:'', c:'none'}
  };
  const TEAMS = {A:4, B:6, C:8, D:2, E:10};
  const DEF = [
    {id:'c64', name:'Ciclo 6+4', on:true, start:'2026-10-05', end:'2026-12-17',
     pattern:'R,R,RE,R,1,1,2,2,3,3,R,R,R,R,1,1,2,2,3,3,R,R,MS,R,1,1,2,2,3,3', day:2, team:'D'},
    {id:'c31', name:'Campagna 3+1', on:false, start:'2026-07-11', end:'2026-10-01', pattern:'222R333R111R', day:1, team:'custom'},
    {id:'c52', name:'Fuori Campagna 5+2', on:false, start:'2026-07-06', end:'2026-12-31', pattern:'11111RR33333RR22222RR', day:1, team:'custom'},
    {id:'c64g', name:'Ciclo 6+4 gennaio', on:false, start:'2027-01-08', end:'2027-04-25', pattern:'R,R,RE,R,1,1,2,2,3,3,R,R,R,R,1,1,2,2,3,3,R,R,MS,R,1,1,2,2,3,3', day:6, team:'custom'}
  ];
  const KEY = 'turni-card-v1';
  const clone = o => JSON.parse(JSON.stringify(o));
  const utc = (y, m, d) => Date.UTC(y, m, d);
  const parse = s => {
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return NaN;
    const p = s.split('-').map(Number); return utc(p[0], p[1] - 1, p[2]);
  };
  const dp = ms => { const d = new Date(ms); return {y:d.getUTCFullYear(), m:d.getUTCMonth(), d:d.getUTCDate(), w:d.getUTCDay()}; };
  const short = s => { const t = parse(s); if (isNaN(t)) return '–'; const p = dp(t); return p.d + ' ' + MESI[p.m].slice(0, 3); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const daysIn = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31),
      da = (h + l - 7 * m + 114) % 31 + 1;
    return utc(y, mo - 1, da);
  }
  const holCache = {};
  function holidays(y) {
    if (holCache[y]) return holCache[y];
    const E = easter(y), h = {};
    h[utc(y,0,1)] = 'Capodanno'; h[utc(y,0,6)] = 'Epifania'; h[E] = 'Pasqua'; h[E + DAY] = "Lunedì dell'Angelo";
    h[utc(y,3,25)] = 'Festa della Liberazione'; h[utc(y,4,1)] = 'Festa del Lavoro'; h[utc(y,5,2)] = 'Festa della Repubblica';
    h[utc(y,7,15)] = 'Assunzione'; h[utc(y,10,1)] = 'Ognissanti'; h[utc(y,11,8)] = 'Immacolata Concezione';
    h[utc(y,11,25)] = 'Natale'; h[utc(y,11,26)] = 'Santo Stefano';
    return (holCache[y] = h);
  }
  const holName = ms => holidays(dp(ms).y)[ms] || '';
  const isFest = ms => dp(ms).w === 0 || !!holName(ms);

  function parsePattern(p) {
    p = String(p || '').trim();
    if (!p) return [];
    const arr = p.indexOf(',') >= 0 ? p.split(',') : p.replace(/\s+/g, '').split('');
    return arr.map(x => x.trim().toUpperCase()).filter(Boolean);
  }
  function sigOpts(c) {
    const pt = parsePattern(c.pattern), cur = pt[(Math.min(Math.max(parseInt(c.day, 10) || 1, 1), pt.length || 1)) - 1], nm = {'1': 'Mattina', '2': 'Pomeriggio', '3': 'Notte', 'R': 'Riposo', 'RE': 'Recupero', 'MS': 'Mancata sosta'}, seen = {}; let h = '';
    const ord = ['1', '2', '3', 'R', 'RE', 'MS'].filter(x => pt.indexOf(x) >= 0).concat(pt.filter(x => ['1', '2', '3', 'R', 'RE', 'MS'].indexOf(x) < 0));
    ord.forEach(x => { if (seen[x]) return; seen[x] = 1; h += '<option value="' + x + '"' + (x === cur ? ' selected' : '') + '>' + (nm[x] ? x + ' · ' + nm[x] : x) + '</option>'; });
    return h;
  }
  function startInfo(c) {
    const pt = parsePattern(c.pattern);
    if (!pt.length) return {code: '', rs: 0, len: 1, ord: 1};
    const d = Math.min(Math.max(parseInt(c.day, 10) || 1, 1), pt.length) - 1, code = pt[d];
    const fm = x => (x === 'RE' || x === 'MS') ? 'R' : x;
    let rs = d; while (rs > 0 && fm(pt[rs - 1]) === fm(code)) rs--;
    let re = rs; while (re + 1 < pt.length && fm(pt[re + 1]) === fm(code)) re++;
    return {code: code, rs: rs, len: re - rs + 1, ord: d - rs + 1};
  }
  function runOf(pt, code) {
    const i = pt.indexOf(code); if (i < 0) return null;
    const fm = x => (x === 'RE' || x === 'MS') ? 'R' : x;
    let rs = i; while (rs > 0 && fm(pt[rs - 1]) === fm(code)) rs--;
    let re = i; while (re + 1 < pt.length && fm(pt[re + 1]) === fm(code)) re++;
    return {rs: rs, len: re - rs + 1};
  }
  function p52(c) {
    const p0 = parsePattern(c.pattern), of = p0.length ? ((Math.max(1, parseInt(c.day, 10) || 1) - 1) % p0.length) : 0, pt = p0.slice(of).concat(p0.slice(0, of)), W = ['1', '2', '3'], s = W.indexOf(pt[0]) >= 0 ? pt[0] : '1', nx = pt.filter(x => x !== s && W.indexOf(x) >= 0)[0], fw = {'1': '2', '2': '3', '3': '1'};
    return {s: s, d: nx && nx !== fw[s] ? 'b' : 'f'};
  }
  function gen52(s, d, n) {
    const ring = d === 'b' ? ['1', '3', '2'] : ['1', '2', '3'], i = ring.indexOf(s);
    return [0, 1, 2].map(k => { const x = ring[(i + k) % 3]; return x.repeat(n || 5) + (n === 3 ? 'R' : 'RR'); }).join('');
  }
  function xoOpts(c) {
    const n = c.id === 'c31' ? 3 : 5, nm = {'1': ['mattina', 'ª'], '2': ['pomeriggio', '°'], '3': ['notte', 'ª']}[p52(c).s] || ['turno', '°'], cur = (c.day >= 1 && c.day <= n) ? Number(c.day) : 1;
    let h = '';
    for (let k = 1; k <= n; k++) h += '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + k + nm[1] + ' ' + nm[0] + '</option>';
    return h;
  }
  function ordOpts(c) {
    const s = startInfo(c); let h = '';
    for (let k = 1; k <= s.len; k++) h += '<option value="' + k + '"' + (k === s.ord ? ' selected' : '') + '>' + k + '° giorno</option>';
    return h;
  }
  function shiftFor(c, ms) {
    const s = parse(c.start), e = parse(c.end), pat = parsePattern(c.pattern);
    if (isNaN(s) || isNaN(e) || !pat.length || e < s || ms < s || ms > e) return null;
    const n = pat.length, off = Math.max(1, parseInt(c.day, 10) || 1) - 1;
    const code = pat[(((Math.round((ms - s) / DAY) + off) % n) + n) % n];
    if ((c.id === 'c64' || c.id === 'c52') && holName(ms)) return 'FE';
    return code;
  }
  const isWork = code => code && !['R','CO','COH','AR','PE','FE','FER','MAL','ROL','X'].includes(code) && SH[code];
  function validate(c) {
    const s = parse(c.start), e = parse(c.end), pat = parsePattern(c.pattern);
    if (isNaN(s) || isNaN(e)) return 'Inserisci la data di inizio e quella di fine.';
    if (e < s) return 'La data di fine è prima di quella di inizio.';
    if (!pat.length) return 'Inserisci lo schema dei turni.';
    const bad = pat.filter(x => !SH[x]).filter((x, i, a) => a.indexOf(x) === i);
    if (bad.length) return 'Codice non riconosciuto: ' + bad.join(', ') + '. Usa 1, 2, 3, R, RE, MS.';
    if (c.id === 'c52' && dp(s).w !== 1) return 'Attenzione: il 5+2 deve partire di lunedì.';
    return '';
  }
  const chip = (code, fw) => {
    const d = SH[code];
    return d ? `<span class="chip ${d.c}${fw ? ' fw' : ''}">${code === 'X' ? '–' : code}</span>` : `<span class="chip u">${esc(code)}</span>`;
  };

  const OVKEY = 'turni-card-ov-v1';
  const SHORT = {'1':'Mattino','2':'Pomerig','3':'Notte','R':'Riposo','RE':'RE','MS':'MS','CO':'Conged','PE':'Permess','FE':'Festività','FER':'Ferie','MAL':'Malattia','ROL':'ROL','ST':'Straord','AS':'Assembl','SP':'Spezz','COH':'Conged','AR':'Riunione'};
  const hrs = code => (code === '1' || code === '2' || code === '3' || code === 'RE' || code === 'SP' || code === 'PE' || code === 'ROL' || code === 'COH' || code === 'AR') ? '8h' : 'TG';
  const OTKEY = 'turni-card-ot-v1';
  const OXKEY = 'turni-card-ox-v1';
  const wh = (id, v) => {
    const p = (v || '00:00').split(':'), hh = Number(p[0]) || 0, mi = Number(p[1]) >= 30 ? 1 : 0;
    let a = '';
    let b2 = '';
    for (let i = 0; i < 48; i++) { a += '<i>' + String(Math.floor(i / 2)).padStart(2, '0') + '</i>'; b2 += '<i>' + (i % 2 ? '30' : '00') + '</i>'; }
    return '<div class="whl" id="' + id + '"><div class="wcol" data-i="' + (hh * 2 + mi) + '">' + a + '</div><b>:</b><div class="wcol" data-i="' + (hh * 2 + mi) + '">' + b2 + '</div><div class="wmid"></div></div>';
  };
  const tsel = (id, v) => {
    const p = (v || '00:00').split(':'), hh = (p[0] || '00').padStart(2, '0'), mm = Number(p[1]) >= 30 ? '30' : '00';
    let o = '';
    for (let i = 0; i < 24; i++) { const t = String(i).padStart(2, '0'); o += '<option value="' + t + '"' + (t === hh ? ' selected' : '') + '>' + t + '</option>'; }
    return '<div class="tsel" id="' + id + '"><select>' + o + '</select><b>:</b><select><option value="00"' + (mm === '00' ? ' selected' : '') + '>00</option><option value="30"' + (mm === '30' ? ' selected' : '') + '>30</option></select></div>';
  };
  const tval = n => { if (n.tagName === 'INPUT') return n.value; const s = n.querySelectorAll('select'); return s[0].value + ':' + s[1].value; };
  const minOf = (s, e) => { const a = s.split(':'), b = e.split(':'); let mi = (Number(b[0]) * 60 + Number(b[1])) - (Number(a[0]) * 60 + Number(a[1])); if (mi <= 0) mi += 1440; return mi; };
  const fmtH = mi => { const h = Math.floor(mi / 60), r = mi % 60; return h + (r ? ',' + String(Math.round(r / 6)).padStart(1, '0') : '') + ' h'; };
  let OT = {};
  const DT = {'1':['06:00','14:00'],'2':['14:00','22:00'],'3':['22:00','06:00'],'RE':['14:00','22:00'],'SP':['08:00','17:00'],'PE':['08:00','16:00'],'ROL':['08:00','16:00'],'COH':['08:00','16:00'],'AR':['09:00','17:00']};
  const DB = {'SP':['12:00','13:00']};
  const durTxt = (s, e, bk) => {
    const a = s.split(':'), b = e.split(':');
    let mi = (Number(b[0]) * 60 + Number(b[1])) - (Number(a[0]) * 60 + Number(a[1]));
    if (mi <= 0) mi += 1440;
    if (bk && bk.bs && bk.be) mi -= minOf(bk.bs, bk.be);
    const h = Math.floor(mi / 60), r = mi % 60;
    return h + 'h' + (r ? ' ' + r + 'm' : '');
  };
  const cchip = (code, fw, ms) => {
    const d = SH[code], t = (ms !== undefined && OT[ms] && DT[code]) ? OT[ms] : null;
    return d ? `<span class="chip ${d.c}${fw ? ' fw' : ''}"><span class="cn">${SHORT[code]}</span><span class="ch">${t ? durTxt(t.s, t.e, t) : hrs(code)}</span></span>` : `<span class="chip u">${esc(code)}</span>`;
  };
  const PCOL = {
    '1': ['#22c55e', 'rgba(34,197,94,.18)'], '2': ['#fb923c', 'rgba(251,146,60,.2)'], '3': ['#3b82f6', 'rgba(59,130,246,.22)'],
    'R': ['#94a3b8', 'rgba(148,163,184,.12)'], 'RE': ['#facc15', 'rgba(250,204,21,.18)'], 'MS': ['#f472b6', 'rgba(244,114,182,.2)']
  };
  function paintPattern(p) {
    p = String(p || '');
    const tok = t => {
      const col = PCOL[t.trim().toUpperCase()];
      return col ? `<span style="color:${col[0]};background:${col[1]};border-radius:3px">${esc(t)}</span>` : `<span style="color:#f87171;text-decoration:underline wavy">${esc(t)}</span>`;
    };
    let out = '';
    if (p.indexOf(',') >= 0) {
      p.split(',').forEach((t, i) => { if (i) out += '<span class="cm">,</span>'; out += t ? tok(t) : ''; });
    } else {
      for (const ch of p) out += ch.trim() ? tok(ch) : esc(ch);
    }
    return out + '​';
  }
  const CSS = `
:host{display:block}
.dwrap,.grid{isolation:isolate}
ha-card{padding:14px;overflow:hidden;--m:#f5b301;--p:#3b8eea;--n:#6a6fe0;--re:#2fb37a;--ms:#d6579a;--fest:var(--error-color,#e45649)}
*{box-sizing:border-box}
button,input,select{font:inherit;color:inherit}
button{cursor:pointer}
h1{font-size:18px;font-weight:600;margin:0 0 2px;color:var(--primary-text-color)}
.sub{margin:0 0 10px;font-size:12px;color:var(--secondary-text-color)}
h2{font-size:15px;font-weight:600;margin:0 0 8px;color:var(--primary-text-color)}
.tg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:10px}
.tgb{display:flex;flex-direction:column;gap:1px;text-align:left;background:transparent;border:1.5px solid var(--divider-color);border-radius:12px;padding:7px 8px;min-width:0}
.tgb b{font-size:13px;line-height:1.2;color:var(--primary-text-color)}
.tgb span{font-size:11px;color:var(--secondary-text-color)}
.tgb[aria-pressed="true"]{border-color:var(--primary-color);background:color-mix(in srgb,var(--primary-color) 14%,transparent)}
.tgb[aria-pressed="true"] b::before{content:"✓ ";color:var(--primary-color)}
#seq{display:flex;flex-direction:column;gap:8px;margin-bottom:10px}
.seq{border:1px solid var(--divider-color);border-radius:12px;padding:8px 10px}
.seq header{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}
.seq header b{font-size:14px;color:var(--primary-text-color)}
.badge{font-size:10px;color:var(--secondary-text-color);border:1px solid var(--divider-color);border-radius:999px;padding:1px 7px;white-space:nowrap}
.dates,.opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.opts{margin-top:6px}
.wide{grid-column:1 / -1}
label.f{display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:600;color:var(--secondary-text-color);min-width:0}
input,select{width:100%;min-width:0;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:9px;padding:7px 8px;color:var(--primary-text-color);color-scheme:light dark}
input:disabled{opacity:.6}
.warn{color:var(--fest);font-size:12px;margin-top:5px}
.warn:empty{display:none}
details{margin-top:6px}
summary{cursor:pointer;font-size:12px;font-weight:600;color:var(--primary-color);padding:3px 0}
.hint{font-size:11px;color:var(--secondary-text-color);margin:0}
.ghost{background:transparent;border:1px solid var(--divider-color);border-radius:9px;padding:6px 10px;font-size:12px;font-weight:600;color:var(--primary-text-color)}
.empty{margin:0;font-size:13px;color:var(--secondary-text-color)}
.nav{display:flex;align-items:center;gap:6px;margin-bottom:8px}
.nav h2{flex:1;text-align:center;margin:0;font-size:16px;text-transform:capitalize}
.nb,.todaybtn{height:36px;border-radius:10px;background:transparent;border:1px solid var(--divider-color);color:var(--primary-text-color)}
.nb{width:36px;font-size:17px}
.todaybtn{padding:0 10px;font-size:12px;font-weight:600}
.dow,.grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
.dow{margin-bottom:3px}
.dow span{text-align:center;font-size:10px;font-weight:700;text-transform:uppercase;color:var(--secondary-text-color)}
.dow span:last-child{color:var(--fest)}
.day{display:flex;flex-direction:column;gap:2px;min-height:58px;padding:2px;background:transparent;border:1px solid var(--divider-color);border-radius:8px;text-align:left;min-width:0}
.dn{font-size:11px;font-weight:700;width:20px;height:20px;display:grid;place-items:center;border-radius:50%;color:var(--primary-text-color)}
.day.fest .dn{color:var(--fest)}
.day.today .dn{background:var(--primary-color);color:var(--text-primary-color,#fff)}
.day.sel{outline:2px solid var(--primary-color);outline-offset:-1px;background:color-mix(in srgb,var(--primary-color) 8%,transparent)}
.day.hol::after{content:"";width:5px;height:5px;border-radius:50%;background:var(--fest);align-self:flex-end;margin-top:auto}
.chip{display:block;font-size:10px;font-weight:700;line-height:16px;border-radius:5px;text-align:center;white-space:nowrap;overflow:hidden;color:var(--primary-text-color)}
.chip.r{background:color-mix(in srgb,var(--divider-color) 60%,transparent);color:var(--secondary-text-color)}
.chip.u{border:1px dashed var(--divider-color);color:var(--secondary-text-color)}
.chip.none{color:var(--divider-color)}
.chip.fw{outline:1.5px solid var(--fest);outline-offset:-1.5px}
.legend{display:flex;flex-wrap:wrap;gap:4px 10px;margin:8px 0 10px;font-size:11px;color:var(--secondary-text-color)}
.legend span{display:inline-flex;align-items:center;gap:4px}
.legend .chip{min-width:24px;padding:0 3px}
.detail{border-top:1px solid var(--divider-color);padding-top:10px;margin-bottom:10px}
.detail h2{text-transform:capitalize}
.tags{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px}
.tag{font-size:11px;font-weight:600;border-radius:999px;padding:2px 8px;color:var(--fest);background:color-mix(in srgb,var(--fest) 14%,transparent)}
.row{display:flex;align-items:center;gap:10px;padding:6px 0}
.row .chip{min-width:34px;padding:0 5px;font-size:12px;line-height:22px;flex:none}
.row .t{display:flex;flex-direction:column;min-width:0}
.row .t b{font-size:13px;color:var(--primary-text-color)}
.row .t span{font-size:12px;color:var(--secondary-text-color)}
.sum{border-top:1px solid var(--divider-color);padding-top:10px}
.sumb+.sumb{margin-top:10px}
.sumb h3{font-size:12px;font-weight:600;color:var(--secondary-text-color);margin:0 0 6px}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}
.tile{border:1px solid var(--divider-color);border-radius:10px;padding:6px 8px}
.tile b{display:block;font-size:20px;line-height:1.1;color:var(--primary-text-color)}
.tile span{font-size:11px;color:var(--secondary-text-color)}
@media (max-width:400px){.tg{grid-template-columns:1fr}.day{min-height:54px}}
ha-card{--primary-text-color:#e2e8f0;--secondary-text-color:#8aa0bd;--divider-color:rgba(148,163,184,.18);--secondary-background-color:rgba(255,255,255,.05);--primary-color:#60a5fa;--text-primary-color:#fff;--error-color:#f87171;--fest:#f87171;color:#e2e8f0;padding:16px;border-radius:22px;border:1px solid rgba(96,165,250,.16);background:linear-gradient(160deg,rgba(18,40,70,.95) 0%,rgba(9,22,40,.97) 60%,rgba(6,14,26,.98) 100%);box-shadow:0 10px 28px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.04)}
h1{font-size:19px;font-weight:800;letter-spacing:.2px;color:#f1f5f9}
.sub{font-size:11px;letter-spacing:1.2px;text-transform:uppercase;font-weight:700;color:#8aa0bd;margin-bottom:12px}
h2{font-weight:800;color:#f1f5f9}
input,select{background:rgba(255,255,255,.05);border:1px solid rgba(148,163,184,.18);color:#e2e8f0;color-scheme:dark;border-radius:10px}
.tgb{background:rgba(255,255,255,.03);border:1px solid rgba(148,163,184,.14);border-radius:14px;padding:9px 10px}
.tgb[aria-pressed="true"]{border-color:#60a5fa;background:rgba(96,165,250,.14);box-shadow:0 0 0 1px rgba(96,165,250,.25)}
.tgb b{font-weight:800;color:#f1f5f9}
.seq{background:rgba(255,255,255,.03);border:1px solid rgba(148,163,184,.12);border-radius:14px}
.seq header b{font-weight:800}
.badge{background:rgba(96,165,250,.1);border-color:rgba(96,165,250,.25);color:#93c5fd}
.nb,.todaybtn,.ghost{background:rgba(255,255,255,.05);border:1px solid rgba(148,163,184,.14);border-radius:12px;color:#cbd5e1}
.nb{width:38px;height:38px}
.dow span{font-weight:800;letter-spacing:.8px}
.day{background:rgba(255,255,255,.03);border:1px solid rgba(148,163,184,.1);border-radius:11px}
.day.sel{outline:0;box-shadow:0 0 0 2px #e2e8f0 inset;background:rgba(96,165,250,.1)}
.day.today{border:1.5px solid #60a5fa;box-shadow:0 0 0 2px rgba(96,165,250,.25),0 0 14px rgba(96,165,250,.3)}
.day.today.sel{box-shadow:0 0 0 2px #e2e8f0 inset,0 0 14px rgba(96,165,250,.3)}
.day.today .dn{background:#3b82f6;color:#fff;border-radius:6px;width:auto;padding:0 5px}
.dn{font-weight:800;color:#cbd5e1}
.chip.r{background:rgba(148,163,184,.12);color:#94a3b8}
.chip.re{background:rgba(45,212,191,.26);color:#99f6e4}
.chip.ms{background:rgba(244,114,182,.28);color:#fbcfe8}
.chip.none{color:rgba(148,163,184,.3)}
.chip.fw{outline-color:#f87171}
.detail{background:rgba(96,165,250,.06);border:1px solid rgba(96,165,250,.2);border-radius:14px;padding:12px}
.sum{border-top:0;padding-top:0}
.sumb{background:rgba(255,255,255,.03);border:1px solid rgba(148,163,184,.12);border-radius:14px;padding:10px}
.sumb+.sumb{margin-top:8px}
.sumb h3{text-transform:uppercase;letter-spacing:1px;font-weight:800;color:#8aa0bd}
.tile{background:rgba(255,255,255,.04);border:1px solid rgba(148,163,184,.12);border-radius:14px}
.tile b{font-weight:800;color:#f1f5f9}
.tile span{text-transform:uppercase;letter-spacing:.6px;font-size:10px;font-weight:700}
.legend{margin:10px 0 12px}
.tag{background:rgba(248,113,113,.14);color:#f87171}
.chip.p{background:rgba(251,146,60,.34);color:#fed7aa}
.chip.n{background:rgba(59,130,246,.5);color:#dbeafe}
.chip.re{background:rgba(250,204,21,.25);color:#fef08a}
.chip.m{background:rgba(34,197,94,.9);color:#032b12}
.chip.n{background:rgba(37,99,235,.98);color:#fff}
.dates{grid-template-columns:repeat(2,minmax(0,150px));gap:8px}
input[type=date]{height:32px;padding:0 8px;font-size:13px;border-radius:9px}
.dates label.f{font-size:10px;min-width:0;overflow:hidden}
.dates input[type=date]{-webkit-appearance:none;appearance:none;display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;text-align:center;line-height:30px;margin:0}
.dates input[type=date]::-webkit-date-and-time-value{text-align:center;min-width:0}
.dates input[type=date]::-webkit-datetime-edit{padding:0;min-width:0}
.dates label.f:nth-child(1){color:#4ade80}
.dates label.f:nth-child(2){color:#f87171}
.dates input[id^="s-"]{background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.55);color:#dcfce7}
.dates input[id^="e-"]{background:rgba(248,113,113,.1);border:1px solid rgba(248,113,113,.55);color:#fee2e2}
.dates{grid-template-columns:repeat(2,minmax(0,172px))}
.dates label.f{font-size:13px;font-weight:700}
.dates input[type=date]{height:40px;font-size:17px;font-weight:700;line-height:38px}
#printbtn{color:#fbbf24;background:rgba(251,191,36,.14);border-color:rgba(251,191,36,.5)}
ha-card{position:relative}
#printbtn{position:absolute;top:14px;right:14px;z-index:2}
h1{padding-right:46px}
.pw{position:relative;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(148,163,184,.18)}
.pm,.pw textarea{font:700 15px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.5px;padding:8px 10px;margin:0;white-space:pre-wrap;word-break:break-all;overflow-wrap:anywhere;box-sizing:border-box;width:100%;min-height:40px}
.pm{color:#e2e8f0;pointer-events:none}
.pm .cm{color:#64748b}
.pw textarea{position:absolute;top:0;left:0;height:100%;resize:none;overflow:hidden;background:transparent;border:0;outline:0;color:transparent;-webkit-text-fill-color:transparent;caret-color:#fff}
.pw:focus-within{border-color:#60a5fa;box-shadow:0 0 0 2px rgba(96,165,250,.25)}
.day{min-height:78px}
.day .chip{flex:1 1 0;min-height:26px;max-height:42px;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:800;line-height:1;border-radius:8px}
.day .chip.none{font-size:14px}
.tile.tc-1{background:rgba(34,197,94,.9);border-color:#22c55e}
.tile.tc-1 b,.tile.tc-1 span{color:#032b12}
.tile.tc-2{background:rgba(251,146,60,.34);border-color:#fb923c}
.tile.tc-2 b,.tile.tc-2 span{color:#fed7aa}
.tile.tc-3{background:rgba(37,99,235,.98);border-color:#3b82f6}
.tile.tc-3 b,.tile.tc-3 span{color:#fff}
.tile.tc-R{background:rgba(148,163,184,.12);border-color:rgba(148,163,184,.4)}
.tile.tc-R b,.tile.tc-R span{color:#cbd5e1}
.tile.tc-RE{background:rgba(250,204,21,.25);border-color:#facc15}
.tile.tc-RE b,.tile.tc-RE span{color:#fef08a}
.tile.tc-MS{background:rgba(244,114,182,.28);border-color:#f472b6}
.tile.tc-MS b,.tile.tc-MS span{color:#fbcfe8}
.day .chip{flex-direction:column;gap:1px;font-size:10px;line-height:1.1;font-weight:800;max-height:46px;padding:0 1px;overflow:hidden}
.chip .cn{display:block;max-width:100%;white-space:nowrap;overflow:hidden;font-size:10px;font-weight:800;letter-spacing:-.2px}
.chip .ch{display:block;font-size:10px;font-weight:600;opacity:.85}
.chip.n{background:#312e81;color:#fff}
.chip.r{background:rgba(59,130,246,.9);color:#fff}
.chip.ms{background:#a855f7;color:#fff}
.chip.re{background:#ec4899;color:#fff}
.chip.co{background:#8b5cf6;color:#fff}
.chip.pe{background:#fde047;color:#422006}
.chip.fe{background:#dc2626;color:#fff}
.tile.tc-3{background:#312e81;border-color:#6366f1}
.tile.tc-3 b,.tile.tc-3 span{color:#fff}
.tile.tc-R{background:rgba(59,130,246,.9);border-color:#60a5fa}
.tile.tc-R b,.tile.tc-R span{color:#fff}
.tile.tc-MS{background:#a855f7;border-color:#c084fc}
.tile.tc-MS b,.tile.tc-MS span{color:#fff}
.tile.tc-RE{background:#ec4899;border-color:#f472b6}
.tile.tc-RE b,.tile.tc-RE span{color:#fff}
.tile.tc-CO{background:#8b5cf6;border-color:#a78bfa}
.tile.tc-CO b,.tile.tc-CO span{color:#fff}
.tile.tc-PE{background:#fde047;border-color:#facc15}
.tile.tc-PE b,.tile.tc-PE span{color:#422006}
.tile.tc-FE{background:#dc2626;border-color:#f87171}
.tile.tc-FE b,.tile.tc-FE span{color:#fff}
.ovs{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px}
.ovs>span{font-size:11px;font-weight:700;color:#8aa0bd;text-transform:uppercase;letter-spacing:.8px;margin-right:2px}
.ovb{background:rgba(255,255,255,.05);border:1px solid rgba(148,163,184,.25);border-radius:999px;padding:5px 11px;font-size:12px;font-weight:700;color:#e2e8f0}
.ovb.on{background:rgba(96,165,250,.25);border-color:#60a5fa}
.chip.n{background:#1a237e;color:#fff}
.chip.r{background:#3b6fd4;color:#fff}
.chip.ms{background:#a24fb5;color:#fff}
.chip.re{background:#ec5fbe;color:#fff}
.chip.co{background:#a855f7;color:#fff}
.chip.pe{background:#f9e45b;color:#422006}
.chip.fe{background:#a52a24;color:#fff}
.chip.fer{background:#f7e85c;color:#4a3b00}
.chip.mal{background:#e06a8e;color:#fff}
.chip.rol{background:#3d82e0;color:#fff}
.tile.tc-3{background:#1a237e;border-color:#3949ab}
.tile.tc-R{background:#3b6fd4;border-color:#6b94e6}
.tile.tc-MS{background:#a24fb5;border-color:#c07ad0}
.tile.tc-RE{background:#ec5fbe;border-color:#f28ad0}
.tile.tc-CO{background:#a855f7;border-color:#c084fc}
.tile.tc-PE{background:#f9e45b;border-color:#fde047}
.tile.tc-FE{background:#a52a24;border-color:#d0504a}
.tile.tc-FER{background:#f7e85c;border-color:#fde047}
.tile.tc-MAL{background:#e06a8e;border-color:#f08fae}
.tile.tc-ROL{background:#3d82e0;border-color:#6aa1ee}
.tile.tc-FER b,.tile.tc-FER span{color:#4a3b00}
.tile.tc-MAL b,.tile.tc-MAL span,.tile.tc-ROL b,.tile.tc-ROL span{color:#fff}
.tmodal{position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:14px}
.tbox{background:#111c2e;border:1px solid rgba(148,163,184,.3);border-radius:18px;width:min(94vw,390px);max-height:90vh;overflow:auto;padding:16px;color:#e2e8f0;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.tbox h3{margin:0;font-size:17px;text-transform:capitalize;color:#f1f5f9}
.tsub{font-size:12px;color:#8aa0bd;margin:4px 0 10px}
.tgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
.tsb{border:2px solid transparent;border-radius:12px;padding:11px 4px;font-size:13px;font-weight:800;color:#fff;background:#334155;min-width:0}
.tsb.tnorm{grid-column:1/-1;background:rgba(255,255,255,.07);border:1px dashed rgba(148,163,184,.5);color:#e2e8f0}
.tsb.m{background:#22c55e;color:#032b12}.tsb.p{background:#fb923c;color:#431407}.tsb.n{background:#1a237e}.tsb.r{background:#3b6fd4}.tsb.re{background:#ec5fbe}.tsb.ms{background:#a24fb5}.tsb.co{background:#a855f7}.tsb.pe{background:#f9e45b;color:#422006}.tsb.fe{background:#a52a24}.tsb.fer{background:#f7e85c;color:#4a3b00}.tsb.mal{background:#e06a8e}.tsb.rol{background:#3d82e0}
.tsb.on{border-color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.25)}
.ttime{display:flex;gap:10px;align-items:flex-end;margin-top:12px}
.ttime label{flex:1;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:#8aa0bd;display:flex;flex-direction:column;gap:4px}
.ttime input{appearance:none;-webkit-appearance:none;width:100%;min-width:0;box-sizing:border-box;background:#0b1424;border:1px solid rgba(148,163,184,.35);border-radius:10px;padding:9px 6px;font-size:18px;font-weight:800;color:#f1f5f9;text-align:center}
.tdur{font-size:15px;font-weight:800;color:#86efac;padding-bottom:10px;white-space:nowrap}
.tact{display:flex;gap:10px;margin-top:16px}
.tact button{flex:1;border:0;border-radius:12px;padding:12px;font-size:15px;font-weight:800}
.tcancel{background:rgba(255,255,255,.08);color:#e2e8f0}
.tsave{background:#2563eb;color:#fff}
@keyframes lbk{0%,100%{opacity:1}50%{opacity:.1}}ha-card .dwrap .dlot b i.lbk{animation:lbk 1s ease-in-out infinite}
details.ig:first-of-type{background:linear-gradient(135deg,rgba(22,163,74,.55),rgba(22,163,74,.18))!important;border-color:#22c55e!important}
ha-card .dwrap #detail .row{position:relative;top:12px}ha-card .dwrap #detail h2:not(.zz):not(.yy){letter-spacing:-.1px!important;word-spacing:-1px!important;white-space:nowrap;font-size:min(18px,3.85vw)!important}@keyframes dglow{0%,100%{box-shadow:inset 0 0 10px rgba(255,255,255,.06),0 0 0 rgba(255,255,255,0)}50%{box-shadow:inset 0 0 38px rgba(255,255,255,.34),0 0 16px rgba(255,255,255,.22)}}ha-card .dwrap #detail:not(.zz):not(.yy):not(.xx):not(.ww):not(.vv){animation:dglow 3.2s ease-in-out infinite}@media (prefers-reduced-motion:reduce){ha-card .dwrap #detail:not(.zz):not(.yy):not(.xx):not(.ww):not(.vv){animation:none}}@keyframes dflash3{0%,100%{opacity:.85;padding:2px}8%{opacity:.85;padding:2px}10%{opacity:1;padding:3px}12%{opacity:.4;padding:2px}14%{opacity:1;padding:3px}18%{opacity:.85;padding:2px}44%{opacity:.85;padding:2px}46%{opacity:1;padding:3px}48%{opacity:.45;padding:2px}50%{opacity:1;padding:3px}54%{opacity:.85;padding:2px}78%{opacity:.85;padding:2px}80%{opacity:1;padding:3px}82%{opacity:.5;padding:2px}84%{opacity:1;padding:3px}88%{opacity:.85;padding:2px}}ha-card div.dwrap:not(.zz):not(.yy):not(.vv):not(.uu):not(.tt):not(.rr):not(.qq)::after{animation:dborder2 3s ease-in-out infinite alternate,dflash3 1.5s linear infinite}ha-card .dwrap #detail .yr{color:#fde047}ha-card .dwrap #detail .row .t span{color:#67e8f9!important;font-weight:800!important}ha-card .dwrap #detail.d-p .row .t span,ha-card .dwrap #detail.d-re .row .t span,ha-card .dwrap #detail.d-pe .row .t span,ha-card .dwrap #detail.d-fer .row .t span,ha-card .dwrap #detail.d-ar .row .t span,ha-card .dwrap #detail.d-sp .row .t span{color:#fde047!important}ha-card .dwrap #detail.d-p .yr,ha-card .dwrap #detail.d-re .yr,ha-card .dwrap #detail.d-pe .yr,ha-card .dwrap #detail.d-fer .yr,ha-card .dwrap #detail.d-ar .yr,ha-card .dwrap #detail.d-sp .yr{color:#67e8f9}ha-card .dwrap img.dimg:not(.zz):not(.yy):not(.xx):not(.ww):not(.vv):not(.uu):not(.tt):not(.ss):not(.rr){top:23%!important;right:6px!important;transform:none!important}ha-card .dwrap .dclock:not(.zz):not(.yy):not(.xx):not(.ww):not(.vv):not(.uu):not(.tt):not(.ss){right:14px!important;top:4px!important;font-size:39px!important}ha-card .dwrap #detail .row .t b{font-size:15px!important}ha-card .dwrap #detail .row .t span{font-size:14px!important}ha-card .dwrap .dlot b{font-size:25px!important}ha-card .dwrap #detail:not(.zz):not(.yy):not(.xx):not(.ww){padding-bottom:86px!important}
ha-card .dwrap .dgreet:not(.zz){pointer-events:none;cursor:default}
ha-card .dwrap .dgreet{position:absolute;top:10px;left:16px;right:120px;z-index:4;font-size:13px;line-height:1.2;color:#d1fae5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;-webkit-tap-highlight-color:transparent}ha-card .dwrap .dgreet b{color:#f2c14e;font-weight:800}ha-card .dwrap #detail:not(.zz):not(.yy):not(.xx){padding-top:38px!important}ha-card .dwrap .dclock:not(.zz):not(.yy):not(.xx):not(.ww):not(.vv):not(.uu){top:24px!important}
ha-card .dwrap .infob:not(.zz){position:absolute;left:calc(50% - 16px);bottom:8px;width:32px;height:32px;border-radius:50%;border:1.5px solid rgba(255,255,255,.55);background:rgba(15,23,42,.6);color:#fff;font:italic 800 18px Georgia,serif;padding:0;margin:0;z-index:4;display:flex;align-items:center;justify-content:center;cursor:pointer}
ha-card .dirb{display:flex;gap:8px;margin-top:6px}ha-card .dirb button{height:32px;padding:0 14px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.06);color:#e2e8f0;font-size:14px;font-weight:800;width:auto}ha-card .dirb button.on{background:#2563eb;border-color:#60a5fa;color:#fff}ha-card .xdw>span{font-size:12px;font-weight:700;color:#94a3b8}
ha-card .dwrap .dlot .lothint{font-size:12px;font-weight:700;line-height:1.2;color:#ff5a4d;white-space:nowrap}
ha-card .dwrap .dlot:not(.zz){pointer-events:auto;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation;z-index:4}
ha-card .dwrap .dlot b i{font-style:normal;color:#ff5a4d;margin-right:3px}ha-card .dwrap .dlot b u{text-decoration:none;color:#f2c14e}
ha-card .dwrap .dlot{position:absolute;left:62px;bottom:50px;height:36px;display:flex;flex-direction:column;justify-content:center;z-index:3;pointer-events:none;line-height:1.05;color:#f2c14e;text-shadow:0 1px 4px rgba(0,0,0,.5)}ha-card .dwrap .dlot small{font-size:11px;font-weight:600;color:#fff;opacity:.8}ha-card .dwrap .dlot b{font-size:20px;font-weight:800;letter-spacing:.5px}
ha-card .dwrap .dclock:not(.zz):not(.yy):not(.xx):not(.ww){display:flex!important;z-index:6!important;left:auto!important;right:16px!important;top:8px!important;height:44px!important;padding:0!important;border:0!important;background:none!important;color:#f2c14e!important;text-shadow:0 1px 6px rgba(0,0,0,.55)!important;font-size:34px!important;line-height:1!important}
ha-card .dwrap .dtools:not(.zz):not(.yy):not(.xx){top:auto!important;bottom:50px!important;left:12px!important;right:auto!important;justify-content:flex-start!important}ha-card .dwrap #detail:not(.zz):not(.yy){padding-bottom:96px!important}
ha-card .dwrap .dclock{position:absolute;top:10px;right:62px;height:36px;display:flex;align-items:center;font-size:21px;font-weight:800;color:#fff;letter-spacing:.5px;font-variant-numeric:tabular-nums;z-index:3;pointer-events:none;text-shadow:0 1px 4px rgba(0,0,0,.4)}
@keyframes dflash2{0%,100%{opacity:.8;padding:2px}4%{opacity:.8;padding:2px}5%{opacity:1;padding:5px}7%{opacity:.1;padding:2px}9%{opacity:1;padding:6px}12%{opacity:.8;padding:2px}55%{opacity:.8;padding:2px}56%{opacity:1;padding:5px}58%{opacity:.1;padding:2px}60%{opacity:1;padding:6px}63%{opacity:.8;padding:2px}}ha-card div.dwrap:not(.zz):not(.yy):not(.vv):not(.uu):not(.tt):not(.rr)::after{animation:dborder2 3s ease-in-out infinite alternate,dflash2 2.4s linear infinite}
@keyframes dflash{0%,100%{opacity:1}6%{opacity:1}7%{opacity:.35}8%{opacity:1}9%{opacity:.6}10%{opacity:1}44%{opacity:1}45%{opacity:.3}46%{opacity:1}47%{opacity:.7}48%{opacity:1}78%{opacity:1}79%{opacity:.45}80%{opacity:1}}ha-card div.dwrap:not(.zz):not(.yy):not(.vv):not(.uu):not(.tt)::after{animation:dborder2 3s ease-in-out infinite alternate,dflash 2.6s linear infinite}@media (prefers-reduced-motion:reduce){ha-card div.dwrap:not(.zz):not(.yy):not(.vv):not(.uu):not(.tt):not(.ss)::after{animation:none}}
ha-card div.dwrap:not(.zz):not(.yy):not(.vv):not(.uu)::after{top:0;bottom:0;left:0;right:0}
ha-card div.dwrap:not(.zz):not(.yy):not(.vv)::after{z-index:1}ha-card .dwrap>#todaybtn:not(.zz):not(.yy):not(.xx):not(.ww):not(.vv){z-index:3}ha-card .dwrap>#seqbtn:not(.zz):not(.yy):not(.xx){z-index:3}ha-card .dwrap .dtools:not(.zz){z-index:3}
ha-card.sm #calw,ha-card.sm #smow,ha-card:not(.sm) #sum{display:none}ha-card #smow .ghost{width:100%;height:44px;font-size:15px;color:#e2e8f0;background:rgba(255,255,255,.06);border-color:rgba(148,163,184,.3)}ha-card .smx{text-align:right;margin-bottom:6px}ha-card .smc{width:38px;height:34px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.08);color:#fff;font-size:18px;font-weight:800;padding:0}ha-card .bkw{margin-top:10px;text-align:center}ha-card .bkw .ghost{height:34px;padding:0 14px;font-size:12px;font-weight:700;color:#94a3b8;background:transparent;border:1px solid rgba(148,163,184,.25);border-radius:10px}
ha-card div.dwrap:not(.zz):not(.yy)::after{animation-duration:3s}
@keyframes dborder2{0%{background-position:-60% 0}100%{background-position:160% 0}}ha-card div.dwrap:not(.zz)::after{animation:dborder2 5s ease-in-out infinite alternate}@media (prefers-reduced-motion:reduce){ha-card div.dwrap:not(.zz)::after{animation:none}}
@keyframes dborder{0%{background-position:160% 0}100%{background-position:-60% 0}}ha-card div.dwrap::after{box-sizing:border-box;padding:2px;box-shadow:none;background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.85) 50%,transparent 65%);background-size:300% 100%;background-repeat:no-repeat;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:dborder 5s linear infinite}@media (prefers-reduced-motion:reduce){ha-card div.dwrap::after{animation:none}}
@keyframes dsheen{0%{background-position:160% 0}100%{background-position:-60% 0}}@keyframes dbreath{0%,100%{box-shadow:inset 0 0 6px rgba(255,255,255,.04)}50%{box-shadow:inset 0 0 22px rgba(255,255,255,.16)}}ha-card .dwrap::after{content:"";position:absolute;left:0;right:0;top:4px;bottom:12px;border-radius:14px;pointer-events:none;z-index:2;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.10) 50%,transparent 62%);background-size:260% 100%;background-repeat:no-repeat;animation:dsheen 9s linear infinite,dbreath 4.5s ease-in-out infinite}@media (prefers-reduced-motion:reduce){ha-card .dwrap::after{animation:none}}
ha-card .dwrap>#todaybtn:not(.zz):not(.yy):not(.xx):not(.ww){bottom:5px}ha-card .dwrap>#seqbtn:not(.zz):not(.yy){bottom:5px}ha-card .dwrap img.dimg:not(.zz):not(.yy):not(.xx):not(.ww):not(.vv):not(.uu):not(.tt){top:28%;width:32%;height:41%}
ha-card .dwrap #detail .ovb[data-edit]{display:none!important}ha-card .dwrap>#todaybtn:not(.zz):not(.yy):not(.xx){width:auto;padding:0 16px;font-size:15px;white-space:nowrap}
ha-card .dwrap #detail .ovs{min-height:0!important;padding-right:0!important}ha-card .dwrap #detail .ovb[data-edit]{position:absolute;right:84px;bottom:12px;height:38px;padding:0 10px;margin:0;font-size:0;line-height:1;white-space:nowrap;z-index:3}ha-card .dwrap #detail .ovb[data-edit]::after{content:"✎ Modifica";font-size:14px;font-weight:800}ha-card .dwrap>#todaybtn:not(.zz):not(.yy){height:38px;width:64px;padding:0;font-size:15px}ha-card .dwrap>#seqbtn:not(.zz){height:38px;padding:0 9px;font-size:12px}
ha-card .grid button.day.today:not(.zz):not(.yy):not(.xx){z-index:0!important}
ha-card .dwrap img.dimg:not(.zz):not(.yy):not(.xx):not(.ww):not(.vv):not(.uu){top:30%;width:29%;height:37%;right:18px}
ha-card .dwrap #detail #todaybtn,ha-card .dwrap>#todaybtn:not(.zz){bottom:12px;right:12px}
ha-card .dwrap .dtools{left:auto;justify-content:flex-end}ha-card .dwrap #detail{padding-top:16px!important;padding-bottom:62px!important}ha-card .dwrap #todaybtn{bottom:66px}ha-card .dwrap>#seqbtn{position:absolute;left:12px;bottom:12px;z-index:3;width:auto;height:38px;margin:0;padding:0 14px;background:rgba(15,23,42,.55);border:1px solid rgba(255,255,255,.35);color:#fff;font-size:13px}ha-card .dwrap img.dimg:not(.zz):not(.yy):not(.xx):not(.ww):not(.vv){top:22%;height:34%}
ha-card .dwrap img.dimg:not(.zz):not(.yy):not(.xx):not(.ww){right:11px}
ha-card .dwrap img.dimg:not(.zz):not(.yy):not(.xx){right:9px}
ha-card .dwrap img.dimg:not(.zz):not(.yy){right:6px;transform:none}
ha-card .dwrap img.dimg:not(.zz){right:0;transform:translateX(10px)}
ha-card .dwrap img.dimg{right:12px;object-position:right center}
ha-card .dwrap img.dimg{right:7%;top:31%;width:26%;height:40%}
ha-card .dwrap .dimg{position:absolute;right:4%;top:27%;width:32%;height:49%;object-fit:contain;object-position:center;pointer-events:none;z-index:1;filter:none}
ha-card .grid button.day.today:not(.a1):not(.a2):not(.a3){border-color:#fff!important;animation:tzoom 3s ease-in-out infinite!important;z-index:5}@keyframes tzoom{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}@media (prefers-reduced-motion:reduce){ha-card .grid button.day.today:not(.a1):not(.a2):not(.a3){animation:none!important}}
ha-card .grid button.day.today:not(.zz):not(.yy){animation-duration:3s}
@keyframes tglow2{0%,100%{transform:scale(1);filter:drop-shadow(0 0 1px rgba(255,255,255,.2))}50%{transform:scale(1.07);filter:drop-shadow(0 0 7px #fff) drop-shadow(0 0 16px rgba(255,255,255,.95))}}ha-card .grid button.day.today:not(.zz){animation-name:tglow2;z-index:5}
ha-card .grid button.day.today:not(.zz){animation-duration:1.5s}
@keyframes tglow{0%,100%{filter:drop-shadow(0 0 2px rgba(255,255,255,.35))}50%{filter:drop-shadow(0 0 9px rgba(255,255,255,.95))}}ha-card .grid button.day.today{animation:tglow 2.2s ease-in-out infinite}@media (prefers-reduced-motion:reduce){ha-card .grid button.day.today{animation:none}}
ha-card .grid button.day.today,ha-card .grid button.day.today.sel{border:2px solid #fff!important;box-shadow:0 0 10px rgba(255,255,255,.35)!important}ha-card .grid button.day.today .dn{color:#fff!important;text-shadow:0 0 8px rgba(255,255,255,.5)!important}
ha-card .dtools{position:absolute;top:10px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:center;z-index:3}ha-card .dtools .seqbtn{width:auto;height:36px;margin:0;padding:0 14px;background:rgba(15,23,42,.55);border:1px solid rgba(255,255,255,.35);color:#fff;font-size:13px}ha-card .dtools #printbtn{position:static;width:40px;height:36px;margin:0}ha-card .dwrap .detail{padding-top:54px!important}ha-card .dwrap{margin-bottom:10px}
ha-card .tiles .tile .tn,ha-card .tiles .tile>span{font-size:11px!important;letter-spacing:-.4px!important;white-space:nowrap!important}
ha-card .tile .tn,ha-card .tile>span{white-space:nowrap!important;font-size:9.5px!important;letter-spacing:0!important;min-width:0}ha-card .tile .tr{flex:none}
ha-card .tile.tt-ore{background:#0e7490!important;border-color:#22d3ee!important}ha-card .tile.tt-fw{background:#a16207!important;border-color:#facc15!important}ha-card .tile.tt-ore,ha-card .tile.tt-ore *,ha-card .tile.tt-fw,ha-card .tile.tt-fw *{color:#fff!important}
ha-card .grid button.day:not(.fest):not(.today) .dn{font-size:12px!important}
ha-card .grid button.day.today .dn{font-size:19px!important}
ha-card .grid .day.today,ha-card .grid .day.today.sel{border:2px solid #fb923c!important;background:rgba(251,146,60,.16)!important;box-shadow:0 0 12px rgba(251,146,60,.4)!important;outline:0!important}ha-card .grid .day.today .dn{color:#ff9f1a!important;font-size:20px!important;text-align:center!important;padding:3px 0 2px!important;text-shadow:0 0 8px rgba(255,159,26,.55)!important}
.grid .day.today,.grid .day.today.sel{border:2px solid #fb923c!important;background:rgba(251,146,60,.16)!important;box-shadow:0 0 12px rgba(251,146,60,.4)!important}.grid .day.today .dn{color:#ff9f1a!important;text-shadow:0 0 8px rgba(255,159,26,.55)!important}
.grid .day.sel::before{display:none!important}.grid .day.sel:not(.today){border-color:rgba(203,213,225,.32)!important;background:rgba(203,213,225,.16)!important}
.grid .day.sel:not(.today){box-shadow:none!important}.grid .day.sel::before{content:"";position:absolute;inset:0;border:2px solid #e2e8f0;border-radius:inherit;pointer-events:none;z-index:3}.grid .day.hol::after{z-index:4}
ha-card{padding:16px 6px!important}.grid{padding:4px!important;gap:3px}
.grid .day.today .dn{font-size:20px!important}
.grid .day.today,.grid .day.today.sel{border:2px solid #60a5fa!important;background:rgba(96,165,250,.14)!important;box-shadow:0 0 12px rgba(96,165,250,.35)!important;outline:0!important}.grid .day.today .dn{text-align:center!important;padding:3px 0 2px!important;text-shadow:0 0 8px rgba(147,197,253,.6)}
.grid .day .chip.fw{box-shadow:none!important;outline:0!important}.grid .day.fest:not(.today) .dn{color:#ff3b30!important;font-size:17px!important;font-weight:900!important;line-height:1.1}
.grid .day{position:relative}.grid .day.hol::after{position:absolute;top:7px;right:6px;margin:0;align-self:auto}
.grid .day{min-height:66px!important}.grid .day.today .dn{font-size:21px!important}
.cdl{display:flex;flex-direction:column;gap:3px;margin-top:6px}.cdl u{text-decoration:none;font-size:12px;font-weight:800;white-space:nowrap;padding:2px 8px;border-radius:6px;align-self:flex-start}.cdl .cs{color:#fde68a;background:rgba(251,191,36,.22)}.cdl .cu{color:#fecaca;background:rgba(248,113,113,.25)}
.grid .day .chip .cn{font-size:11px!important}
.grid .day.today .dn{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;width:auto!important;padding:2px 6px 1px!important;font-size:22px!important;font-weight:900!important;line-height:1.1;color:#93c5fd!important}
.grid .day{padding:0!important;gap:0!important;overflow:hidden;align-items:stretch}
.grid .day .dn{padding:4px 6px 3px;text-align:left}
.grid .day .chip{width:100%;max-width:none;margin:0!important;border-radius:0!important;max-height:none!important;flex:1 1 0}
.grid .day .chip:last-child{border-radius:0 0 9px 9px!important}
.grid .day .chip.fw{box-shadow:inset 0 0 0 2px #f87171}
.grid{background:rgba(148,163,184,.12);border-radius:16px;padding:6px;margin-bottom:10px}
.day{background:rgba(203,213,225,.16)}
.day:not(.sel){border-color:rgba(203,213,225,.32)}
.day:not(.fest):not(.hol) .dn{color:#f1f5f9}
.dow span{color:#cbd5e1;font-weight:700}
.chip.p,.day .chip.p{background:#fb923c!important;color:#431407!important}
.tile.tc-2{background:#fb923c!important;border-color:#fdba74!important}
.tile.tc-2 .tn,.tile.tc-2 .tr b,.tile.tc-2 i,.tile.tc-2 span,.tile.tc-2 b{color:#431407!important}
.detail.d-p{background:linear-gradient(135deg,rgba(251,146,60,.6),rgba(251,146,60,.14))!important;border-color:#fb923c!important}
.ttime .tdur{flex:0 0 82px!important;width:82px;min-width:82px!important;text-align:right;white-space:nowrap;font-size:18px}
.wcol{-webkit-mask-image:linear-gradient(rgba(0,0,0,.2) 0,rgba(0,0,0,.2) 31%,#000 36%,#000 64%,rgba(0,0,0,.2) 69%,rgba(0,0,0,.2) 100%)!important;mask-image:linear-gradient(rgba(0,0,0,.2) 0,rgba(0,0,0,.2) 31%,#000 36%,#000 64%,rgba(0,0,0,.2) 69%,rgba(0,0,0,.2) 100%)!important}
.wcol i{font-weight:700}
.whl{position:relative;display:flex;align-items:center;justify-content:center;gap:2px;height:132px}
.whl b{color:#fff;font-size:24px;z-index:1}
.wcol{flex:1;min-width:0;height:132px;overflow-y:auto;box-sizing:border-box;padding:44px 0;scroll-snap-type:y mandatory;scroll-padding-top:44px;-webkit-overflow-scrolling:touch;scrollbar-width:none;overscroll-behavior:contain;-webkit-mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent);mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent)}
.wcol::-webkit-scrollbar{display:none}
.wcol i{display:block;height:44px;line-height:44px;text-align:center;font-style:normal;font-size:24px;font-weight:800;color:#f1f5f9;scroll-snap-align:start}
.wmid{position:absolute;left:0;right:0;top:44px;height:44px;border-radius:10px;pointer-events:none}
.ttime label:nth-child(1) .wmid{border:1px solid rgba(74,222,128,.7);background:rgba(74,222,128,.12)}
.ttime label:nth-child(2) .wmid{border:1px solid rgba(248,113,113,.7);background:rgba(248,113,113,.12)}
.tsel{display:flex;align-items:center;gap:6px;height:58px}
.tsel b{color:#fff;font-size:22px}
.tsel select{flex:1;min-width:0;height:58px;font-size:22px;font-weight:800;text-align:center;text-align-last:center;border-radius:10px;appearance:none;-webkit-appearance:none;padding:0 4px}
.ttime label:nth-child(1) .tsel select{background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.55);color:#dcfce7}
.ttime label:nth-child(2) .tsel select{background:rgba(248,113,113,.1);border:1px solid rgba(248,113,113,.55);color:#fee2e2}
.ttime .stp input{grid-column:1;grid-row:1/3;height:58px;min-width:0;width:100%;box-sizing:border-box}
#tmodal{padding:0!important;align-items:stretch;justify-content:stretch;background:#0b1424}
#tmodal .tbox{width:100%!important;max-width:none!important;height:100%;max-height:none!important;border-radius:0;border:0;box-shadow:none;box-sizing:border-box;padding:calc(18px + env(safe-area-inset-top)) 18px calc(18px + env(safe-area-inset-bottom));overflow:auto;-webkit-overflow-scrolling:touch}
.ttime .stp{grid-template-columns:minmax(0,1fr) 54px!important;grid-template-rows:1fr 1fr;gap:3px 6px}
.ttime .stp b{grid-column:1;grid-row:1/3;line-height:58px}
.ttime .stp .stb{width:54px!important;max-width:54px;height:auto!important;min-height:0;font-size:22px;line-height:1;border-radius:10px;grid-column:2}
.ttime .stp .stb[data-st="1"]{grid-row:1}
.ttime .stp .stb[data-st="-1"]{grid-row:2}
.ttime .stp{display:grid!important;grid-template-columns:48px minmax(0,1fr) 48px;gap:6px;align-items:stretch;width:100%;height:58px}
.ttime .stp .stb{width:48px!important;min-width:0!important;max-width:48px;height:58px;flex:none;padding:0;font-size:28px}
.ttime .stp b{min-width:0!important;width:auto!important;display:block;text-align:center;font-size:20px;line-height:56px;overflow:hidden;white-space:nowrap}
.stp{display:flex;align-items:center;gap:8px;height:58px}
.stb{width:54px;height:58px;flex:none;border-radius:12px;border:1px solid rgba(248,113,113,.55);background:rgba(248,113,113,.12);color:#fee2e2;font-size:30px;font-weight:900;line-height:1;padding:0}
.stp b{flex:1;min-width:0;text-align:center;font-size:22px;color:#fee2e2;background:rgba(248,113,113,.1);border:1px solid rgba(248,113,113,.55);border-radius:10px;line-height:56px;letter-spacing:0;text-transform:none}
.ttime label{flex:1 1 0;min-width:0}
.ttime input{height:58px;min-height:58px;display:block}
.ttime .tdur{min-width:34px;text-align:right}

.tile.tc-AR{grid-column:1/-1}
.chip.ar{background:#8e8e93;color:#fff}.tsb.ar{background:#8e8e93}
.tile.tc-AR{background:#8e8e93;border-color:#b4b4b9}
.tile.tc-AR .tn,.tile.tc-AR .tr b,.tile.tc-AR i{color:#fff}
.detail.d-ar{background:linear-gradient(135deg,rgba(142,142,147,.55),rgba(142,142,147,.12));border-color:#b4b4b9}
.tcn-ar{color:#cbd5e1}
.tile.tc-COH{background:#a855f7;border-color:#c084fc}
.tile.tc-COH .tn,.tile.tc-COH .tr b,.tile.tc-COH i{color:#fff}
.txb[data-rt]{border-radius:12px;padding:11px 14px;font-size:15px;border:2px solid transparent}
.txb[data-rt="1"]{background:#22c55e;color:#032b12}
.txb[data-rt="2"]{background:#fb923c;color:#431407}
.txb[data-rt="3"]{background:#1a237e;color:#fff}
.txb[data-rt="1"],.txb[data-rt="1"].on{background:#22c55e!important;color:#032b12!important}
.txb[data-rt="2"],.txb[data-rt="2"].on{background:#fb923c!important;color:#431407!important}
.txb[data-rt="3"],.txb[data-rt="3"].on{background:#1a237e!important;color:#fff!important}
.txb[data-rt].on{border-color:#fff!important;box-shadow:0 0 0 2px rgba(255,255,255,.25)}
.txb[data-rt]:not(.on){opacity:.7}
.chip.sp{background:#b5558b;color:#fff}.tsb.sp{background:#b5558b}
.tile.tc-SP{background:#b5558b;border-color:#d68ab5}
.tile.tc-SP .tn,.tile.tc-SP .tr b,.tile.tc-SP i{color:#fff}
.detail.d-sp{background:linear-gradient(135deg,rgba(181,85,139,.6),rgba(181,85,139,.14));border-color:#d68ab5}
.tcn-sp{color:#e39bc2}
.tbrk{margin-top:8px}
.tbrk label,.tbrk label:nth-child(1),.tbrk label:nth-child(2){color:#fbbf24}
.tbrk input{background:rgba(251,191,36,.1)!important;border:1px solid rgba(251,191,36,.55)!important;color:#fef3c7!important}
.tbrk .tdur{color:#fbbf24}
.chip.st{background:#e5533d;color:#fff}.chip.as{background:#8b87e8;color:#fff}
.tile.tc-ST{background:#e5533d;border-color:#f08a78}.tile.tc-AS{background:#8b87e8;border-color:#b0adf0}
.tile.tc-ST .tn,.tile.tc-ST .tr b,.tile.tc-ST i,.tile.tc-AS .tn,.tile.tc-AS .tr b,.tile.tc-AS i{color:#fff}
.txr{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.txb{border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.06);color:#e2e8f0;border-radius:999px;padding:8px 14px;font-size:14px;font-weight:800}
.txb.on{background:rgba(250,204,21,.25);border-color:#facc15;color:#fef08a}
.day .chip.xchip{min-height:20px}
ha-card h1,#title{font-size:25px;font-weight:900;letter-spacing:.2px;margin:0 0 4px;padding:2px 56px 2px 12px;border-left:4px solid #60a5fa;color:#f8fafc;line-height:1.15}
ha-card .sub{text-transform:none;letter-spacing:0;font-size:14px;font-weight:600;color:#94a3b8;margin:0 0 12px;padding:0 56px 0 16px;display:flex;flex-direction:column;gap:2px}
.sub .sd{color:#fbbf24;font-weight:800;text-transform:capitalize}
.sub .sq b{color:#7dd3fc;font-weight:800}
.seqbtn{width:100%;height:40px;margin:8px 0;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(148,163,184,.28);color:#cbd5e1;font-size:14px;font-weight:700}
#prev,#next,.smb{color:#fff;font-size:30px;font-weight:900;line-height:1;-webkit-text-stroke:1.2px #fff;padding:0 0 3px}
#prev,#next{width:42px}
.dwrap{position:relative}
.dwrap .todaybtn{position:absolute;right:12px;bottom:12px;height:40px;padding:0 20px;font-size:16px;font-weight:800;border-radius:12px;background:rgba(15,23,42,.65);border:1px solid rgba(255,255,255,.45);color:#fff}
.detail .ovs{padding-right:96px;min-height:40px}
.tprev .tpbox{background:#fff;border-radius:14px;width:96vw;height:92vh;display:flex;flex-direction:column;overflow:hidden}
.tpbar{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#111c2e;color:#fff;gap:6px;flex-wrap:wrap}
.tpbar b{font-size:16px}
.tpbar span{display:flex;gap:6px}
.tpbar button{border:0;border-radius:10px;padding:9px 14px;font-size:15px;font-weight:800;background:rgba(255,255,255,.12);color:#fff}
.tpbar .tpgo{background:#2563eb}
.tpwrap{flex:1;overflow:auto;background:#e5e7eb}
.tpf{width:794px;height:1123px;border:0;background:#fff;display:block;transform-origin:0 0}
.tpwrap{display:flex;align-items:center;justify-content:center;overflow:hidden}
.tpin{overflow:hidden;background:#fff;box-shadow:0 4px 18px rgba(0,0,0,.3)}
.chip.rol{background:#64748b;color:#fff}
.tsb.rol{background:#64748b;color:#fff}
.tile.tc-ROL{background:#64748b;border-color:#94a3b8}
.tile.tc-ROL b,.tile.tc-ROL span,.tile.tc-ROL .tn,.tile.tc-ROL .tr b,.tile.tc-ROL i{color:#fff}
.detail.d-rol{background:linear-gradient(135deg,rgba(100,116,139,.6),rgba(100,116,139,.14));border-color:#94a3b8}
.tcn-rol{color:#cbd5e1}
.chip.fer{background:#14b8a6;color:#042f2e}
.tsb.fer{background:#14b8a6;color:#042f2e}
.tile.tc-FER{background:#14b8a6;border-color:#5eead4}
.tile.tc-FER b,.tile.tc-FER span,.tile.tc-FER .tn,.tile.tc-FER .tr b,.tile.tc-FER i{color:#042f2e}
.detail.d-fer{background:linear-gradient(135deg,rgba(20,184,166,.55),rgba(20,184,166,.12));border-color:#2dd4bf}
.tcn-fer{color:#2dd4bf}
.tbox h3 .hw{color:#38bdf8}.tbox h3 .hw.hs{color:#f87171}.tbox h3 .hd{color:#fbbf24;font-size:26px;font-weight:900}.tbox h3 .hm{color:#c084fc}.tbox h3 .hy{color:#94a3b8}
.tcn{font-size:16px;font-weight:800}
.tcn-m{color:#4ade80}.tcn-p{color:#fb923c}.tcn-n{color:#818cf8}.tcn-r{color:#60a5fa}.tcn-re{color:#f472b6}.tcn-ms{color:#c084fc}.tcn-co{color:#c084fc}.tcn-pe,.tcn-fer{color:#fde047}.tcn-fe{color:#f87171}.tcn-mal{color:#f08fae}.tcn-rol{color:#60a5fa}
.ttime label:nth-child(1){color:#4ade80}
.ttime label:nth-child(2){color:#f87171}
.ttime #tms{background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.55);color:#dcfce7}
.ttime #tme{background:rgba(248,113,113,.1);border:1px solid rgba(248,113,113,.55);color:#fee2e2}
.tbox h3{font-size:21px}
.tsub{font-size:14px}
.tsb{font-size:14px;padding:5px 4px;min-height:0}.tgrid .tsb:not(:nth-last-child(-n+3)){padding-top:8px;padding-bottom:8px}
.ttime label{font-size:13px}
.ttime input{font-size:22px;padding:11px 6px}
.tdur{font-size:19px}
.tact button{font-size:18px;padding:14px}
.detail{margin-top:4px;margin-bottom:12px;border-width:1px;transition:background .2s}
.detail h2{font-size:18px}
.detail.d-m{background:linear-gradient(135deg,rgba(34,197,94,.55),rgba(34,197,94,.12));border-color:#22c55e}
.detail.d-p{background:linear-gradient(135deg,rgba(251,146,60,.55),rgba(251,146,60,.12));border-color:#fb923c}
.detail.d-n{background:linear-gradient(135deg,rgba(49,46,180,.85),rgba(26,35,126,.25));border-color:#6366f1}
.detail.d-r{background:linear-gradient(135deg,rgba(59,111,212,.65),rgba(59,111,212,.15));border-color:#6b94e6}
.detail.d-re{background:linear-gradient(135deg,rgba(236,95,190,.55),rgba(236,95,190,.12));border-color:#f28ad0}
.detail.d-ms{background:linear-gradient(135deg,rgba(162,79,181,.6),rgba(162,79,181,.14));border-color:#c07ad0}
.detail.d-co{background:linear-gradient(135deg,rgba(168,85,247,.55),rgba(168,85,247,.12));border-color:#c084fc}
.detail.d-pe,.detail.d-fer{background:linear-gradient(135deg,rgba(249,228,91,.4),rgba(249,228,91,.08));border-color:#facc15}
.detail.d-fe{background:linear-gradient(135deg,rgba(165,42,36,.7),rgba(165,42,36,.15));border-color:#d0504a}
.detail.d-mal{background:linear-gradient(135deg,rgba(224,106,142,.55),rgba(224,106,142,.12));border-color:#f08fae}
.detail.d-rol{background:linear-gradient(135deg,rgba(61,130,224,.6),rgba(61,130,224,.14));border-color:#6aa1ee}
.tile i{display:block;font-style:normal;font-size:13px;font-weight:800;margin-top:3px;opacity:.95;color:inherit}
.tile[class*="tc-"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:6px}
.tile .tn{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.4px;text-align:left;min-width:0;overflow-wrap:anywhere;color:inherit}
.tile .tr{display:flex;flex-direction:column;align-items:flex-end;flex:none}
.tile .tr b{font-size:24px;line-height:1.05;color:inherit}
.tile.tc-PE,.tile.tc-FER,.tile.tc-PE .tn,.tile.tc-FER .tn,.tile.tc-PE i,.tile.tc-FER i{color:#422006}
.tile.tc-1 .tn,.tile.tc-1 .tr b,.tile.tc-1 i{color:#032b12}
.tile.tc-2 .tn,.tile.tc-2 .tr b,.tile.tc-2 i{color:#fed7aa}
.tile.tc-3 .tn,.tile.tc-3 .tr b,.tile.tc-3 i,.tile.tc-R .tn,.tile.tc-R .tr b,.tile.tc-R i,.tile.tc-RE .tn,.tile.tc-RE .tr b,.tile.tc-RE i,.tile.tc-MS .tn,.tile.tc-MS .tr b,.tile.tc-MS i,.tile.tc-CO .tn,.tile.tc-CO .tr b,.tile.tc-CO i,.tile.tc-FE .tn,.tile.tc-FE .tr b,.tile.tc-FE i,.tile.tc-MAL .tn,.tile.tc-MAL .tr b,.tile.tc-MAL i,.tile.tc-ROL .tn,.tile.tc-ROL .tr b,.tile.tc-ROL i{color:#fff}
.smh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.smh h2{margin:0;flex:1;text-align:center}
.smb{width:38px;height:34px;border-radius:10px;border:1px solid rgba(148,163,184,.3);background:rgba(255,255,255,.06);color:#e2e8f0;font-size:24px;font-weight:800;line-height:1;padding:0}

ha-card .dwrap .dmeteo{position:absolute;right:14px;top:calc(22% + 34% + 2px);z-index:3;text-align:right;font-size:14px;font-weight:800;color:#e2e8f0;text-shadow:0 1px 4px rgba(0,0,0,.6);pointer-events:none;line-height:1.2}
`;

  class TurniCalendarCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({mode: 'open'});
      this._built = false;
    }
    setConfig(c) {
      this._cfg = Object.assign({title: 'Calendario turni'}, c || {});
      if (!this._built) this._init();
      this._title.textContent = this._cfg.title;
    }
    set hass(h) { this._hass = h; this._paintMeteo(); if (h && h.states['calendar.turni'] && !this._sy2 && !localStorage.getItem('turni-card-sync2-v1')) { this._sy2 = true; try { localStorage.setItem('turni-card-sync2-v1', '1'); } catch (e) {} const now = new Date(), firstMs = utc(now.getFullYear(), now.getMonth(), 1); setTimeout(() => { Object.keys(this.ov).forEach(k => { const ms = +k; if (ms >= firstMs && this.ov[ms]) this._saveDayHA(ms); }); }, 3000); } if (false && h && h.states['calendar.turni'] && !this._mig && !localStorage.getItem('turni-card-mig-v1')) { this._mig = true; const ks = Object.keys(localStorage).filter(k => k.indexOf('turni-card') === 0); Promise.all(ks.map(k => h.callService('calendar', 'create_event', { entity_id: 'calendar.turni', summary: 'copia-browser ' + k, description: localStorage.getItem(k), start_date: '2026-12-11', end_date: '2026-12-12' }))).then(() => { try { localStorage.setItem('turni-card-mig-v1', new Date().toISOString()); } catch (e) {} }).catch(() => { this._mig = false; }); } }
    getCardSize() { return 11; }
    getGridOptions() { return {columns: 12, min_columns: 6}; }
    static getStubConfig() { return {title: 'Calendario turni'}; }

    _$(id) { return this.shadowRoot.getElementById(id); }

    _saveDayHA(ms) {
      const h = this._hass; if (!h || !h.callApi || !h.callService) return;
      const code = this.ov[ms]; if (!code) return;
      const d = new Date(ms), k = d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
      const k2 = new Date(ms + DAY), k2s = k2.getUTCFullYear() + '-' + String(k2.getUTCMonth() + 1).padStart(2, '0') + '-' + String(k2.getUTCDate()).padStart(2, '0');
      const frozen = ms < this.todayMs;
      const ent = frozen ? 'calendar.storico_turni' : 'calendar.turni';
      const rec = {c: code};
      const t = this.ot[ms]; if (t) { rec.s = t.s; rec.e = t.e; if (t.bs && t.be) { rec.bs = t.bs; rec.be = t.be; } }
      const x = this.ox[ms]; if (x && x.c && x.s && x.e) rec.x = {c: x.c, s: x.s, e: x.e};
      const description = JSON.stringify(rec), summary = (frozen ? 'turno-' : 'turno-') + k;
      h.callApi('GET', 'calendars/' + ent + '?start=' + k + 'T00:00:00&end=' + k2s + 'T00:00:00').then(evs => {
        const ex = (evs || []).filter(e => String(e.summary || '').indexOf('turno-' + k) === 0 || String(e.summary || '').indexOf('storico-' + k) === 0);
        if (ex.length && ex[0].uid && h.callWS) {
          return h.callWS({type: 'calendar/event/update', entity_id: ent, uid: ex[0].uid, event: {summary: summary, dtstart: k, dtend: k2s, description: description}});
        }
        return h.callService('calendar', 'create_event', {entity_id: ent, summary: summary, description: description, start_date: k, end_date: k2s});
      }).catch(() => {});
    }
    _fileLoad() {
      fetch('/local/turni_dati.json?ts=' + Date.now(), {cache: 'no-store'}).then(r => r.json()).then(j => {
        const g = j && j.giorni; if (!g) return; let n = 0;
        Object.keys(g).forEach(k => {
          const p = k.split('-').map(Number); if (p.length !== 3) return;
          const ms = utc(p[0], p[1] - 1, p[2]), v = g[k] || {};
          if (this.ov[ms] && v.codice && this.ov[ms] !== v.codice) return;
          if (v.ore && v.ore.s && v.ore.e) {
            this.ot[ms] = {s: v.ore.s, e: v.ore.e, bs: v.ore.bs || '', be: v.ore.be || ''};
            if (v.codice) this.ov[ms] = v.codice;
            n++;
          }
          if (v.extra && v.extra.c && v.extra.s && v.extra.e) this.ox[ms] = {c: v.extra.c, s: v.extra.s, e: v.extra.e};
        });
        try { localStorage.setItem(OTKEY, JSON.stringify(this.ot)); localStorage.setItem(OVKEY, JSON.stringify(this.ov)); localStorage.setItem(OXKEY, JSON.stringify(this.ox)); } catch (e) {}
        if (n && this._built) { this._cal(); this._detail(); this._sum(); }
      }).catch(() => {});
    }
    _init() {
      this._built = true;
      this.cycles = clone(DEF);
      try {
        const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (saved && saved.length) this.cycles.forEach(c => {
          const s = saved.filter(x => x.id === c.id)[0];
          if (s) Object.assign(c, s);
        });
      } catch (e) {}
      const now = new Date();
      this.todayMs = utc(now.getFullYear(), now.getMonth(), now.getDate());
      this.ov = {};
      try { this.ov = JSON.parse(localStorage.getItem(OVKEY) || '{}') || {}; } catch (e) {}
      this.ot = {};
      try { this.ot = JSON.parse(localStorage.getItem(OTKEY) || '{}') || {}; } catch (e) {}
      OT = this.ot;
      this.ox = {};
      try { this.ox = JSON.parse(localStorage.getItem(OXKEY) || '{}') || {}; } catch (e) {}
      this.view = {y: now.getFullYear(), m: now.getMonth()};
      this.selected = this.todayMs;
      setTimeout(() => this._fileLoad(), 0);
      this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card>
        <h1 id="title" style="display:none"></h1>
        <p class="sub" id="sub" style="display:none"></p>
        <div class="dwrap"><div class="detail" id="detail"></div><img class="dimg" src="/local/foto-pkg/mutti-small.webp" loading="eager" decoding="sync" alt="" onerror="this.style.display='none'"><div class="dmeteo" id="dmeteo"></div><button class="todaybtn" id="todaybtn">✎ Turno oggi ▾</button><button type="button" class="seqbtn" id="seqbtn">⚙ Turnazioni e date ▾</button><span class="dclock" id="dclock"></span><div class="dgreet" id="dgreet"></div><span class="dlot" id="dlot"></span><button type="button" class="infob" id="infob" aria-label="Guida all'uso" title="Guida all'uso">i</button></div>
        <div class="tg" id="tg" style="display:none"></div>
        <div id="seq" style="display:none"></div>
        <div id="calw"><div class="nav">
          <button class="nb" id="prev" aria-label="Mese precedente">‹</button>
          <h2 id="mlabel"></h2>
          <button class="nb" id="next" aria-label="Mese successivo">›</button>
        </div>
        <div class="dow"><span>Lu</span><span>Ma</span><span>Me</span><span>Gi</span><span>Ve</span><span>Sa</span><span>Do</span></div>
        <div class="grid" id="grid"></div></div>
        <div class="bkw" id="smow"><button type="button" class="ghost" id="smopen">📊 Riepilogo del mese</button></div>
        <div class="sum" id="sum"></div>
        <div class="bkw"><button type="button" class="ghost" id="bkbtn">⚙ Esporta / Importa dati</button></div>
      </ha-card>`;
      this._title = this._$('title');
      this._$('prev').addEventListener('click', () => { this.view.m--; if (this.view.m < 0) { this.view.m = 11; this.view.y--; } this.so = 0; this._cal(); this._sum(); });
      this._$('next').addEventListener('click', () => { this.view.m++; if (this.view.m > 11) { this.view.m = 0; this.view.y++; } this.so = 0; this._cal(); this._sum(); });
      this._$('todaybtn').addEventListener('click', () => {
        const n = new Date(); this.view = {y: n.getFullYear(), m: n.getMonth()}; this.so = 0; this.selected = this.todayMs;
        this._cal(); this._detail(); this._sum(); this._popup(this.todayMs);
      });
      this._$('bkbtn').addEventListener('click', () => this._bk());
      this._$('infob').addEventListener('click', () => this._info());
      { const g = this._$('dgreet'), gk = 'turni-card-name-v1';
        const nm = () => { try { return (localStorage.getItem(gk) || '').trim(); } catch (e) { return ''; } };
        const paintG = () => { const n = nm(); g.innerHTML = n ? '<b style="color:' + this._nameCol() + ';font-size:' + this._nameSz() + 'px;' + this._nameSt() + '">' + esc(n) + '</b>' : '<span style="font-size:11px;color:#94a3b8;font-weight:600">Premi <b>i</b> per impostare il nome</span>'; };
        paintG(); this._paintG = paintG;
        clearInterval(this._gk); this._gk = setInterval(() => { if (!this.isConnected) { clearInterval(this._gk); return; } paintG(); }, 60000);
      }
      { const ck = this._$('dclock'), tick = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); { const t0 = utc(d.getFullYear(), d.getMonth(), d.getDate()), nk = d.getHours() < 6 ? 1 : 0; if (t0 !== this.todayMs) { const was = this.selected === this.todayMs; this.todayMs = t0; this._nk = nk; if (was) { this.selected = t0; this.view = {y: d.getFullYear(), m: d.getMonth()}; this.so = 0; } this._cal(); this._detail(); this._sum(); } else if (this._nk === undefined) this._nk = nk; else if (this._nk !== nk) { this._nk = nk; this._detail(); } } ck.textContent = p(d.getHours()) + ':' + p(d.getMinutes()); const lt = this._$('dlot'); if (lt) { const doy = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5); const lL = this._lotL(d.getFullYear()); const lq = lL === '?' ? this._lotL(d.getFullYear() - 1) : lL; lt.innerHTML = lq === '?' ? '<span class="lothint">Tieni premuto per cambiare<br>la lettera del lotto</span>' : '<small>' + (lL === '?' ? 'Tieni premuto per cambiare' : 'Lotto di oggi') + '</small><b><i' + (lL === '?' ? ' class="lbk"' : '') + '>' + lq + '</i><u>' + doy + '</u></b>'; } }; tick(); clearInterval(this._clk); this._clk = setInterval(() => { if (!this.isConnected) { clearInterval(this._clk); return; } tick(); }, 5000); this._tick = tick; const lt0 = this._$('dlot'); if (lt0) { let tm = null, held = false; const stop = () => { if (tm) { clearTimeout(tm); tm = null; } }; lt0.addEventListener('pointerdown', () => { held = false; stop(); tm = setTimeout(() => { tm = null; held = true; this._lotEdit(); }, 600); }); lt0.addEventListener('click', () => { if (held) { held = false; return; } this._lotCal(); }); ['pointerup', 'pointerleave', 'pointercancel', 'pointermove'].forEach(ev => lt0.addEventListener(ev, stop)); lt0.addEventListener('contextmenu', e => e.preventDefault()); } }
      this._$('seqbtn').addEventListener('click', () => {
        const sq = this._$('seq'), open = sq.style.display === 'none';
        sq.style.display = open ? '' : 'none';
        this._$('tg').style.display = open ? '' : 'none';
        this._$('seqbtn').textContent = '⚙ Turnazioni e date ' + (open ? '▴' : '▾');
      });
      this._$('smopen').addEventListener('click', () => { this.so = 0; this._sum(); this.shadowRoot.querySelector('ha-card').classList.add('sm'); });
      this._$('sum').addEventListener('click', ev => {
        if (ev.target.closest && ev.target.closest('[data-sc]')) { this.shadowRoot.querySelector('ha-card').classList.remove('sm'); this.so = 0; this._sum(); return; }
        const b = ev.target.closest ? ev.target.closest('[data-sm]') : null;
        if (!b) return;
        this.so = (this.so || 0) + Number(b.getAttribute('data-sm'));
        this._sum();
      });
      this._all();
      this._paintMeteo();
    }

    _print() {
      const {y, m} = this.view, act = this._active(), n = daysIn(y, m);
      if (!act.length) return;
      const lead = (dp(utc(y, m, 1)).w + 6) % 7, multi = act.length > 1;
      const tag = c => c.name.replace(/^.*?(\d\+\d)$/, '$1');
      const cells = [];
      for (let i = 0; i < lead; i++) cells.push('<td class="e"></td>');
      for (let d = 1; d <= n; d++) {
        const ms = utc(y, m, d), fest = isFest(ms), hol = holName(ms);
        let body = ''; const o = this.ov[ms];
        if (o && SH[o]) {
          body = '<div class="s ' + SH[o].c + '">' + SH[o].n + '<small>' + (DT[o] ? (this.ot[ms] ? this.ot[ms].s + '-' + this.ot[ms].e : DT[o][0] + '-' + DT[o][1]) + (DB[o] ? ' pausa ' + ((this.ot[ms] && this.ot[ms].bs) ? this.ot[ms].bs + '-' + this.ot[ms].be : DB[o][0] + '-' + DB[o][1]) : '') : 'TG') + '</small></div>';
          const xo = this.ox[ms];
          if (xo && SH[xo.c]) body += '<div class="s ' + SH[xo.c].c + '">' + SH[xo.c].n + '<small>' + xo.s + '-' + xo.e + '</small></div>';
        }
        act.forEach(c => {
          const code = shiftFor(c, ms);
          if (!code || (o && SH[o])) return;
          const s = SH[code];
          body += `<div class="s ${s ? s.c : 'u'}">${multi ? '<i>' + esc(tag(c)) + '</i> ' : ''}${s ? esc(s.n) : esc(code)}${s && s.h ? '<small>' + s.h.replace(/:00/g, '') + '</small>' : ''}</div>`;
        });
        cells.push(`<td class="${fest ? 'f' : ''}"><b>${d}</b>${hol ? '<em>' + esc(hol) + '</em>' : ''}${body}</td>`);
      }
      while (cells.length % 7) cells.push('<td class="e"></td>');
      let rows = '';
      for (let i = 0; i < cells.length; i += 7) rows += '<tr>' + cells.slice(i, i + 7).join('') + '</tr>';
      const info = act.map(c => esc(c.name) + ': dal ' + esc(c.start.split('-').reverse().join('/')) + ' al ' + esc(c.end.split('-').reverse().join('/'))).join(' · ');
      const sumH = act.map(c => {
        const cnt = {}, mn = {}; let fw = 0;
        for (let d = 1; d <= n; d++) {
          const ms = utc(y, m, d), code = (this.ov[ms] && SH[this.ov[ms]]) ? this.ov[ms] : shiftFor(c, ms);
          if (!code || code === 'X') continue;
          cnt[code] = (cnt[code] || 0) + 1;
          if (isWork(code) && isFest(ms)) fw++;
          if (DB[code]) mn[code] = (mn[code] || 0) - ((this.ov[ms] && this.ot[ms] && this.ot[ms].bs) ? minOf(this.ot[ms].bs, this.ot[ms].be) : minOf(DB[code][0], DB[code][1]));
          if (DT[code]) {
            const tt = (this.ov[ms] && this.ot[ms]) ? this.ot[ms] : {s: DT[code][0], e: DT[code][1]};
            const a = tt.s.split(':'), b = tt.e.split(':');
            let mi = (Number(b[0]) * 60 + Number(b[1])) - (Number(a[0]) * 60 + Number(a[1]));
            if (mi <= 0) mi += 1440;
            mn[code] = (mn[code] || 0) + mi;
          }
        }
        for (let d = 1; d <= n; d++) { const ms = utc(y, m, d), xo = this.ox[ms]; if (xo && SH[xo.c] && this.ov[ms] && shiftFor(c, ms)) { cnt[xo.c] = (cnt[xo.c] || 0) + 1; mn[xo.c] = (mn[xo.c] || 0) + minOf(xo.s, xo.e); } }
        for (let d = 1; d <= n; d++) { const k2 = this.ov[utc(y, m, d)]; if (k2 === 'PE' || k2 === 'ROL') mn[k2] = (mn[k2] || 0) + 0; }
        const parts = ['1','2','3','R','RE','MS','CO','PE','FE','FER','MAL','ROL','ST','AS','SP','COH','AR'].filter(k => cnt[k]).map(k => { const ho = (k === 'PE' || k === 'ROL' || k === 'ST' || k === 'AS' || k === 'COH' || k === 'AR'), dy = ['R','MS','FE','FER','MAL'].includes(k); return `<span class="s ${SH[k].c}">${SH[k].n}: ${ho ? '<b>' + fmtH(mn[k] || 0) + '</b>' : '<b>' + cnt[k] + '</b>' + (dy ? ' gg' : (mn[k] ? ' · ' + fmtH(mn[k]) : ''))}</span>`; });
        parts.push(`<span class="s tot">Ore totali (turni 1, 2, 3): <b>${fmtH((mn['1'] || 0) + (mn['2'] || 0) + (mn['3'] || 0) + (mn['SP'] || 0) + (mn['ST'] || 0))}</b></span>`);
        parts.push(`<span class="s tot">Festivi lavorati: <b>${fw}</b></span>`);
        return `<div class="sm"><h4>Riepilogo ${esc(c.name)}</h4>${parts.join('')}</div>`;
      }).join('');
      const legend = ['1','2','3','R','RE','MS','CO','PE','FE','FER','MAL','ROL','ST','AS','SP','AR'].map(k => `<span class="s ${SH[k].c}">${SH[k].n}</span>`).join('');
      const html = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Turni ${MESI[m]} ${y}</title><style>
@page{size:A4 portrait;margin:10mm}
@media screen{body{padding:10mm}}
*{box-sizing:border-box}
body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font-size:20px;margin:0 0 2px;text-transform:capitalize}
p{margin:0 0 8px;font-size:11px;color:#444}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th{font-size:11px;text-transform:uppercase;padding:4px;border:1px solid #999;background:#eee}
th:last-child{color:#c00}
td{border:1px solid #999;height:26mm;vertical-align:top;padding:3px;font-size:10px;overflow:hidden}
td.e{background:#f7f7f7}
td b{font-size:13px}
td.f b{color:#c00}
td em{display:block;font-style:normal;font-size:9px;color:#c00}
.s{margin-top:2px;padding:2px 3px;border-radius:3px;font-weight:700;font-size:10px}
.s small{display:block;font-weight:400;font-size:9px}
.s i{font-style:normal;font-weight:400}
.m{background:#86efac}.p{background:#fdba74}.n{background:#312e81;color:#fff}.r{background:#93c5fd}.re{background:#f9a8d4}.ms{background:#d8b4fe}.co{background:#c4b5fd}.pe{background:#fde047}.fe{background:#fca5a5}.fer{background:#99f6e4}.mal{background:#f9a8d4}.rol{background:#cbd5e1}.u{background:#fff;border:1px dashed #999}
.leg{margin-top:8px;display:flex;gap:6px;flex-wrap:wrap}.leg .s{margin:0}
.sm{margin-top:8px;display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:auto}.sm h4{margin:0 0 2px;font-size:12px;text-transform:capitalize}.sm .s{margin:0;font-size:10.5px;padding:2px 8px;display:block;width:auto;min-width:44mm}.tot{background:#e5e7eb}
.m{background:rgba(74,222,128,.22)}.p{background:rgba(251,146,60,.22)}.n{background:rgba(99,102,241,.2);color:#111}.r{background:rgba(59,130,246,.2)}.re{background:rgba(236,72,153,.2)}.ms{background:rgba(168,85,247,.2)}.co{background:rgba(139,92,246,.2)}.pe{background:rgba(250,204,21,.28)}.fe{background:rgba(239,68,68,.2)}.fer{background:rgba(20,184,166,.2)}.mal{background:rgba(244,114,182,.2)}.rol{background:rgba(100,116,139,.2)}.st{background:rgba(229,83,61,.22)}.as{background:rgba(139,135,232,.24)}.sp{background:rgba(181,85,139,.22)}.ar{background:rgba(142,142,147,.25)}
@media print{.m,.p,.n,.r,.re,.ms,.co,.pe,.fe,.fer,.mal,.rol,.st,.as,.sp,.ar,.u,.tot{background:none!important;color:#000!important;border:0!important}
th:last-child,td.f b,td em{color:#000!important}
td.f{background:#eee}
.s{padding:1px 2px!important}
.sm .s{border-bottom:1px dotted #999!important;padding:2px 0!important}
.leg .s{border:1px solid #888!important;padding:1px 6px!important}/*ENDBW*/}
</style></head><body><h1>Turni di ${MESI[m]} ${y}</h1><p>${info}</p>
<table><thead><tr><th>Lun</th><th>Mar</th><th>Mer</th><th>Gio</th><th>Ven</th><th>Sab</th><th>Dom</th></tr></thead><tbody>${rows}</tbody></table>
${sumH}<div class="leg">${legend}</div></body></html>`;
      const root = this.shadowRoot, oldp = root.getElementById('tprev');
      if (oldp) oldp.remove();
      const pv = document.createElement('div');
      pv.id = 'tprev'; pv.className = 'tmodal tprev';
      pv.innerHTML = '<div class="tpbox"><div class="tpbar"><b>Anteprima stampa</b><span><button type="button" class="tpgo">Stampa</button><button type="button" class="tpnew">Condividi</button><button type="button" class="tpx">Chiudi</button></span></div><div class="tpwrap"><div class="tpin"><iframe class="tpf"></iframe></div></div></div>';
      root.appendChild(pv);
      const fr = pv.querySelector('.tpf');
      fr.srcdoc = html;
      requestAnimationFrame(() => {
        const wr = pv.querySelector('.tpwrap'), tin = pv.querySelector('.tpin');
        const sc = Math.min((wr.clientWidth - 8) / 794, (wr.clientHeight - 8) / 1123);
        fr.style.transform = 'scale(' + sc + ')';
        tin.style.width = Math.floor(794 * sc) + 'px';
        tin.style.height = Math.floor(1123 * sc) + 'px';
      });
      pv.querySelector('.tpx').addEventListener('click', () => pv.remove());
      pv.querySelector('.tpgo').addEventListener('click', () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} });
      const fname = 'turni-' + MESI[m] + '-' + y;
      const saveBlob = (bl, name) => {
        const file = new File([bl], name, {type: bl.type});
        if (navigator.canShare && navigator.canShare({files: [file]})) { navigator.share({files: [file], title: 'Turni'}).catch(() => {}); return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = name; a.click();
      };
      const shareHtml = () => saveBlob(new Blob([html], {type: 'text/html'}), fname + '.html');
      pv.querySelector('.tpnew').addEventListener('click', () => {
        try {
          const W = 794, H = 1123, SC = 2;
          const dd = new DOMParser().parseFromString(html, 'text/html');
          const css = dd.querySelector('style').textContent.replace(/@page\{[^}]*\}/, '').replace(/@media screen\{body\{[^}]*\}\}/, 'body{padding:10mm}').replace('@media print{', '').replace('/*ENDBW*/}', '');
          const body = new XMLSerializer().serializeToString(dd.body);
          const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:' + W + 'px;height:' + H + 'px;background:#fff"><style>' + css + '</style>' + body + '</div></foreignObject></svg>';
          const img = new Image();
          img.onload = () => {
            try {
              const cv = document.createElement('canvas'); cv.width = W * SC; cv.height = H * SC;
              const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.scale(SC, SC); cx.drawImage(img, 0, 0, W, H);
              cv.toBlob(bl => { if (bl) saveBlob(bl, fname + '.png'); else shareHtml(); }, 'image/png');
            } catch (e) { shareHtml(); }
          };
          img.onerror = shareHtml;
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        } catch (e) { shareHtml(); }
      });
    }
    _save() { try { localStorage.setItem(KEY, JSON.stringify(this.cycles)); } catch (e) {} }
    _nc() { const a = this._active(); if (!a.length || new Date().getHours() >= 6) return null; const pv = this.todayMs - DAY, o = this.ov[pv], c = (o && SH[o]) ? o : shiftFor(a[0], pv); return c === '3' ? pv : null; }
    _active() { return this.cycles.filter(c => c.on); }
    _all() { this._toggles(); this._seq(); this._cal(); this._detail(); this._sum(); }

    _toggles() {
      const box = this._$('tg');
      { const on1 = this.cycles.filter(x => x.on); if (on1.length > 1) { on1.slice(1).forEach(x => { x.on = false; }); this._save(); } }
      box.innerHTML = this.cycles.map(c =>
        `<button class="tgb" type="button" data-id="${c.id}" aria-pressed="${c.on}"><b>${esc(c.name)}</b><span>${short(c.start)} → ${short(c.end)}</span></button>`).join('');
      box.querySelectorAll('.tgb').forEach(b => b.addEventListener('click', () => {
        const c = this.cycles.filter(x => x.id === b.getAttribute('data-id'))[0];
        this.cycles.forEach(x => { x.on = (x === c); }); this._save(); this._all();
      }));
    }

    _seq() {
      const box = this._$('seq'), act = this._active();
      if (!act.length) { box.innerHTML = '<p class="empty">Seleziona almeno una turnazione per vedere il calendario.</p>'; return; }
      box.innerHTML = act.map((c, i) => {
        const n = parsePattern(c.pattern).length || 1;
        const team = c.id === 'c64'
          ? `<label class="f wide">Squadra<select id="t-${c.id}">
              <option value="base"${c.team === 'base' ? ' selected' : ''}>Calendario base (come nel foglio)</option>` +
              Object.keys(TEAMS).map(k => `<option value="${k}"${c.team === k ? ' selected' : ''}>Squadra ${k}</option>`).join('') +
              `<option value="custom"${c.team === 'custom' ? ' selected' : ''}>Giorno personalizzato</option></select></label>`
          : '';
        return `<div class="seq"><header><b>${esc(c.name)}</b><span class="badge">Riga ${i + 1}</span></header>
          <div class="dates">
            <label class="f">Inizio sequenza<input type="date" id="s-${c.id}" value="${esc(c.start)}"></label>
            <label class="f">Fine sequenza<input type="date" id="e-${c.id}" value="${esc(c.end)}"></label>
          </div>
          <div class="warn" id="w-${c.id}"></div>
          <details><summary>Altre opzioni</summary><div class="opts">${team}
            ${(c.id === 'c52' || c.id === 'c31') ? `<input type="hidden" id="d-${c.id}" value="1"><label class="f">Turno con cui inizi<select id="xs-${c.id}">${[['1', 'Mattina'], ['2', 'Pomeriggio'], ['3', 'Notte']].map(o => `<option value="${o[0]}"${p52(c).s === o[0] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></label><label class="f">Giorno del turno<select id="xo-${c.id}">${xoOpts(c)}</select></label><div class="f xdw" id="xb-${c.id}"><span>Direzione dei turni</span><div class="dirb"><button type="button" data-d="f">1 · 2 · 3</button><button type="button" data-d="b">1 · 3 · 2</button></div><select id="xd-${c.id}" style="display:none"><option value="f"${p52(c).d === 'f' ? ' selected' : ''}>Avanti: Mattina → Pomeriggio → Notte</option><option value="b"${p52(c).d === 'b' ? ' selected' : ''}>Indietro: Mattina → Notte → Pomeriggio</option></select></div>` : `<label class="f">Turno con cui inizia la sequenza<select id="d-${c.id}">${sigOpts(c)}</select></label><label class="f">Quale giorno di quel turno<select id="o-${c.id}">${ordOpts(c)}</select></label>`}
            <label class="f">Lunghezza ciclo<input type="text" id="l-${c.id}" value="${n} giorni" disabled></label>
            <label class="f wide">Schema (1 Mattina, 2 Pomeriggio, 3 Notte, R Riposo, RE, MS)<div class="pw"><div class="pm" id="pm-${c.id}" aria-hidden="true"></div><textarea id="p-${c.id}" rows="1" spellcheck="false" autocapitalize="characters" autocorrect="off">${esc(c.pattern)}</textarea></div></label>
            <p class="hint wide">Codici di seguito (112233RRRR) oppure separati da virgola (R,1,1,RE,MS). Lo schema si ripete dalla data di inizio a quella di fine.</p>
            <div class="wide"><button type="button" class="ghost" id="r-${c.id}">Ripristina i valori del foglio</button></div>
          </div></details></div>`;
      }).join('');
      act.forEach(c => { this._wire(c); this._warn(c); });
    }
    _warn(c) { const w = this._$('w-' + c.id); if (w) w.textContent = validate(c); }
    _wire(c) {
      const q = p => this._$(p + '-' + c.id);
      const changed = () => {
        const n = parsePattern(c.pattern).length || 1;
        q('d').max = n; q('l').value = n + ' giorni';
        this._warn(c); this._save(); this._toggles(); this._cal(); this._detail(); this._sum();
      };
      q('s').addEventListener('input', e => {
        c.start = e.target.value;
        const t = parse(c.start);
        if (!isNaN(t)) { const p = dp(t); this.view = {y: p.y, m: p.m}; this.so = 0; this.selected = t; }
        changed();
      });
      q('e').addEventListener('input', e => { c.end = e.target.value; changed(); });
      const paint = () => { q('pm').innerHTML = paintPattern(c.pattern); };
      paint();
      q('p').addEventListener('input', e => {
        const v = e.target.value.replace(/[\r\n]+/g, '');
        if (v !== e.target.value) e.target.value = v;
        c.pattern = v; paint(); changed();
        if (q('xs')) { const o = p52(c); q('xs').value = o.s; q('xd').value = o.d; q('xo').innerHTML = xoOpts(c); if (this['_sy' + c.id]) this['_sy' + c.id](); }
      });
      if (q('xs')) { const g = () => { c.pattern = gen52(q('xs').value, q('xd').value, c.id === 'c31' ? 3 : 5); c.day = Math.min(Number(q('xo').value) || 1, c.id === 'c31' ? 3 : 5); q('p').value = c.pattern; paint(); changed(); q('xo').innerHTML = xoOpts(c); }; q('xo').addEventListener('change', () => { c.day = Number(q('xo').value) || 1; changed(); q('xo').innerHTML = xoOpts(c); }); q('xs').addEventListener('change', g); q('xd').addEventListener('change', g); const bx = this._$('xb-' + c.id), sy = () => bx.querySelectorAll('button[data-d]').forEach(b => b.classList.toggle('on', b.dataset.d === q('xd').value)); bx.querySelectorAll('button[data-d]').forEach(b => b.addEventListener('click', () => { q('xd').value = b.dataset.d; sy(); g(); })); sy(); this['_sy' + c.id] = sy; }
      q('p').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
      q('d').addEventListener('change', () => { const pt = parsePattern(c.pattern); q('d').value = pt[(parseInt(c.day, 10) || 1) - 1] || c.day; });
      if (q('o')) q('o').addEventListener('change', e => { const s = startInfo(c); c.day = s.rs + (parseInt(e.target.value, 10) || 1); if (q('t')) { c.team = 'custom'; q('t').value = 'custom'; } changed(); });
      q('d').addEventListener('input', e => {
        const v = String(e.target.value).trim().toUpperCase(), pt = parsePattern(c.pattern), ix = v ? pt.indexOf(v) : -1;
        if (ix >= 0) { const rn = runOf(pt, v); c.day = (v === 'RE' || v === 'MS') ? ix + 1 : rn.rs + 1; } else if (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= pt.length) c.day = Number(v); else return;
        if (q('o')) q('o').innerHTML = ordOpts(c);
        if (q('t')) { c.team = 'custom'; q('t').value = 'custom'; }
        changed();
      });
      if (q('t')) q('t').addEventListener('change', e => {
        const v = e.target.value; c.team = v;
        if (v === 'base') c.day = 1; else if (TEAMS[v]) c.day = TEAMS[v];
        q('d').value = parsePattern(c.pattern)[(parseInt(c.day, 10) || 1) - 1] || c.day; if (q('o')) q('o').innerHTML = ordOpts(c); changed();
      });
      q('r').addEventListener('click', () => {
        const d = DEF.filter(x => x.id === c.id)[0], on = c.on;
        Object.assign(c, clone(d)); c.on = on; this._save(); this._all();
      });
    }

    _cal() {
      const {y, m} = this.view, act = this._active();
      this._$('mlabel').textContent = MESI[m] + ' ' + y;
      { const t = dp(this.todayMs);
        this._$('sub').innerHTML = '<span class="sd">Oggi · ' + GIORNI[t.w] + ' ' + t.d + ' ' + MESI[t.m] + '</span>' + (act.length ? act.map(c => '<span class="sq"><b>' + esc(c.name) + '</b> dal ' + short(c.start) + ' al ' + short(c.end) + '</span>').join('') : '<span class="sq">Nessuna turnazione selezionata</span>'); }
      const lead = (dp(utc(y, m, 1)).w + 6) % 7, n = daysIn(y, m);
      let html = '<div></div>'.repeat(lead);
      for (let d = 1; d <= n; d++) {
        const ms = utc(y, m, d), fest = isFest(ms), hol = holName(ms);
        let chips = '', label = GIORNI[dp(ms).w] + ' ' + d + ' ' + MESI[m]; const ovc = this.ov[ms];
        if (ovc && SH[ovc]) { chips = ovc === 'X' ? '' : cchip(ovc, false, ms); label += ', ' + SH[ovc].n;
          const xo = this.ox[ms];
          if (xo && SH[xo.c]) { chips += `<span class="chip ${SH[xo.c].c} xchip"><span class="cn">${SHORT[xo.c]}</span><span class="ch">${durTxt(xo.s, xo.e)}</span></span>`; label += ', ' + SH[xo.c].n + ' ' + xo.s + '-' + xo.e; } }
        act.forEach(c => {
          const code = shiftFor(c, ms);
          if (ovc && SH[ovc]) return;
          if (code) { chips += cchip(code, fest && isWork(code)); label += ', ' + c.name + ' ' + (SH[code] ? SH[code].n : code); }
          else if (act.length > 1) chips += '<span class="chip none">·</span>';
        });
        html += `<button type="button" class="day${fest ? ' fest' : ''}${hol ? ' hol' : ''}${ms === this.todayMs ? ' today' : ''}${ms === this.selected ? ' sel' : ''}" data-ms="${ms}" aria-label="${esc(label + (hol ? ', ' + hol : ''))}"><span class="dn">${d}</span>${chips}</button>`;
      }
      const grid = this._$('grid');
      grid.innerHTML = html;
      grid.querySelectorAll('.day').forEach(b => b.addEventListener('click', () => {
        this.selected = Number(b.getAttribute('data-ms'));
        grid.querySelectorAll('.day.sel').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel'); this._detail(); this._popup(this.selected);
      }));
    }

    _popup(ms) {
      const root = this.shadowRoot, old = root.getElementById('tmodal');
      if (old) old.remove();
      const p = dp(ms), act = this._active();
      const base = act.length ? (shiftFor(act[0], ms) || '') : '';
      const order = ['1','2','3','SP','R','RE','MS','CO','PE','FE','FER','MAL','ROL','AR','X'];
      let sel = this.ov[ms] || '', ct = this.ot[ms] || null;
      const xo0 = this.ox[ms] || null;
      let xc = xo0 ? xo0.c : '', xs = xo0 ? xo0.s : '', xe2 = xo0 ? xo0.e : '';
      let s = ct ? ct.s : '', e = ct ? ct.e : '';
      let bs = ct && ct.bs ? ct.bs : '', be = ct && ct.be ? ct.be : '';
      const el = document.createElement('div');
      el.id = 'tmodal'; el.className = 'tmodal';
      root.appendChild(el);
      const eff = () => sel || base;
      const nz = t => { const a = (t || '').split(':'); return (a[0] || '00').padStart(2, '0') + ':' + (Number(a[1]) >= 30 ? '30' : '00'); };
      const addm = (t, m) => { const a = t.split(':'); let x = Number(a[0]) * 60 + Number(a[1]) + m; if (x > 1410) x = 1410; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
      const render = () => {
        const code = eff(), dt = DT[code];
        const vs = s || (dt ? dt[0] : ''), ve = e || (dt ? dt[1] : '');
        const db = DB[code], vbs = bs || (db ? db[0] : ''), vbe = be || (db ? db[1] : '');
        let h = `<div class="tbox"><h3><span class="hw${p.w === 0 ? ' hs' : ''}">${GIORNI[p.w]}</span> <span class="hd">${p.d}</span> <span class="hm">${MESI[p.m]}</span> <span class="hy">${p.y}</span></h3>`;
        h += `<div class="tsub">Da turnazione: ${base && SH[base] ? '<b class="tcn tcn-' + SH[base].c + '">' + SH[base].n + '</b>' : 'nessuno'}${act.length > 1 ? ' (' + esc(act[0].name) + ')' : ''}</div>`;
        h += '<div class="tgrid">';
        h += order.map(k => `<button type="button" class="tsb ${SH[k].c}${(sel === k || (k === 'CO' && sel === 'COH')) ? ' on' : ''}" data-k="${k}">${k === 'AR' ? 'Assemblea<br>Riunione' : SH[k].n}</button>`).join('') + '</div>';
        if (sel === 'CO' || sel === 'COH') h += '<div class="txr" style="margin-bottom:8px">' + [['CO', 'Giorno intero'], ['COH', 'A ore']].map(a => `<button type="button" class="txb${sel === a[0] ? ' on' : ''}" data-cm="${a[0]}">${a[1]}</button>`).join('') + '</div>';
        if (dt) h += `<div class="ttime"><label>Inizio${wh('tms', vs)}</label><label>Fine${wh('tme', ve)}</label><div class="tdur">${durTxt(vs, ve, db ? {bs: vbs, be: vbe} : null)}</div></div>${db ? '<div class="ttime tbrk"><label>Pausa dalle' + wh('tbs', vbs) + '</label><label>alle' + wh('tbe', vbe) + '</label><div class="tdur">' + durTxt(vbs, vbe) + '</div></div>' : ''}`;
        else h += '<div class="tsub" style="margin-top:10px">Giornata intera: nessun orario.</div>';
        if (code === 'RE') h += '<div class="tsub" style="margin-top:12px">Recupero in turno (scelto dall\'azienda)</div><div class="txr">' + [['1', 'Mattina'], ['2', 'Pomeriggio'], ['3', 'Notte']].map(a => `<button type="button" class="txb${(vs === DT[a[0]][0] && ve === DT[a[0]][1]) ? ' on' : ''}" data-rt="${a[0]}">${a[1]}</button>`).join('') + '</div>';
        if (dt && code !== 'PE' && code !== 'ROL' && code !== 'COH' && code !== 'AR') {
          h += '<div class="tsub" style="margin-top:14px">Aggiungi ore extra o assenze</div><div class="txr">' + [['', 'Nessuna'], ['PE', 'Permesso'], ['ROL', 'ROL'], ['MAL', 'Malattia'], ['CO', 'Congedo'], ['ST', 'Straordinario'], ['AS', 'Assemblea'], ['AR', 'Riunione']].map(a => `<button type="button" class="txb${xc === a[0] ? ' on' : ''}" data-x="${a[0]}">${a[1]}</button>`).join('') + '</div>';
          if (xc === 'ST') h += `<div class="ttime"><label>Dalle${wh('txs', xs)}</label><label>Alle${wh('txe', xe2 || xs)}</label><div class="tdur">${(xs && xe2 && xe2 > xs) ? durTxt(xs, xe2) : '0h'}</div></div>`;
          else if (xc) h += `<div class="ttime"><label>Dalle${wh('txs', xs)}</label><label>Alle${wh('txe', xe2 || xs)}</label><div class="tdur">${xs && xe2 ? durTxt(xs, xe2) : ''}</div></div>`;
        }
        h += '<div class="tact"><button type="button" class="tcancel">Annulla</button><button type="button" class="tsave">Salva</button></div></div>';
        const bx0 = el.querySelector('.tbox'), sc0 = bx0 ? bx0.scrollTop : 0;
        el.innerHTML = h;
        { const bx1 = el.querySelector('.tbox'); if (bx1) { bx1.scrollTop = sc0; requestAnimationFrame(() => { bx1.scrollTop = sc0; }); } }
        el.querySelectorAll('.wcol').forEach(c => { c.scrollTop = Number(c.getAttribute('data-i')) * 44; });
        el.querySelectorAll('.whl').forEach(w => {
          let tm = null;
          w.querySelectorAll('.wcol').forEach(c => c.addEventListener('scroll', () => {
            const oc = Array.from(w.querySelectorAll('.wcol')).find(x => x !== c);
            if (oc && Math.abs(oc.scrollTop - c.scrollTop) > 1) oc.scrollTop = c.scrollTop;
            clearTimeout(tm);
            tm = setTimeout(() => {
              const cs = w.querySelectorAll('.wcol');
              const sl = Math.max(0, Math.min(47, Math.round(cs[0].scrollTop / 44)));
              const hh = String(Math.floor(sl / 2)).padStart(2, '0');
              const mm = sl % 2 ? '30' : '00';
              const v = hh + ':' + mm;
              if (w.id === 'txs') { if (v === nz(xs)) return; xs = v; if (xc === 'ST') { if (!xe2 || xe2 < xs) xe2 = xs; } else if (!xe2 || xe2 <= xs) xe2 = addm(xs, 60); render(); }
              else if (w.id === 'txe') { if (v === nz(xe2 || xs)) return; xe2 = v; if (!xs) xs = vs; render(); }
              else if (w.id === 'tms') { if (v === nz(vs)) return; s = v; render(); }
              else if (w.id === 'tme') { if (v === nz(ve)) return; const dd = DT[eff()]; if (dd && eff() !== 'PE' && eff() !== 'ROL' && eff() !== 'COH' && eff() !== 'AR' && dd[0] < dd[1] && v > dd[1] && (!xc || xc === 'ST')) { xc = 'ST'; xs = dd[1]; xe2 = v; e = ''; } else e = v; render(); }
              else if (w.id === 'tbs') { if (v === nz(vbs)) return; bs = v; render(); }
              else if (w.id === 'tbe') { if (v === nz(vbe)) return; be = v; render(); }
            }, 160);
          }));
        });
        el.querySelectorAll('.tsb').forEach(b => b.addEventListener('click', () => {
          sel = b.getAttribute('data-k'); s = ''; e = ''; bs = ''; be = '';
          if (sel === 'PE' || sel === 'ROL' || sel === 'COH' || sel === 'AR') { xc = ''; xs = ''; xe2 = ''; }
          render();
        }));
        const ti = el.querySelector('#tms'), te = el.querySelector('#tme');
        if (ti) ti.addEventListener('change', () => { s = ti.value; render(); });
        if (te) te.addEventListener('change', () => {
          const dd = DT[eff()];
          if (dd && eff() !== 'PE' && eff() !== 'ROL' && eff() !== 'COH' && eff() !== 'AR' && dd[0] < dd[1] && te.value > dd[1] && (!xc || xc === 'ST')) { xc = 'ST'; xs = dd[1]; xe2 = te.value; e = ''; }
          else e = te.value;
          render();
        });
        el.querySelectorAll('.txb').forEach(b => b.addEventListener('click', () => {
          const pc = xc; xc = b.getAttribute('data-x'); if (xc !== pc) { xs = ''; xe2 = ''; }
          if (!xc) { xs = ''; xe2 = ''; }
          else if (!xs) {
            const dd = DT[eff()], me = e || (dd ? dd[1] : '');
            if (xc === 'ST') { xs = me; xe2 = me; } else if (xc === 'AS' || xc === 'AR') { xs = s || (dd ? dd[0] : '08:00'); xe2 = addm(xs, 60); } else if (dd && me < dd[1]) { xs = me; xe2 = dd[1]; }
          }
          render();
        }));
        const xi = el.querySelector('#txs'), xj = el.querySelector('#txe');
        if (xi) xi.addEventListener('change', () => { xs = tval(xi); if (xc === 'ST' && (!xe2 || xe2 < xs)) xe2 = xs; render(); });
        el.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => {
          const toM = t => { const a = t.split(':'); return Number(a[0]) * 60 + Number(a[1]); };
          let mi = toM(xe2 || xs) + Number(b.getAttribute('data-st')) * 30;
          if (mi < toM(xs)) mi = toM(xs);
          if (mi > 1439) mi = 1439;
          xe2 = String(Math.floor(mi / 60)).padStart(2, '0') + ':' + String(mi % 60).padStart(2, '0');
          render();
        }));
        if (xj) xj.addEventListener('change', () => { xe2 = tval(xj); render(); });
        const bi = el.querySelector('#tbs'), bj = el.querySelector('#tbe');
        if (bi) bi.addEventListener('change', () => { bs = bi.value; render(); });
        if (bj) bj.addEventListener('change', () => { be = bj.value; render(); });
        el.querySelectorAll('[data-cm]').forEach(b => b.addEventListener('click', () => { sel = b.getAttribute('data-cm'); s = ''; e = ''; xc = ''; xs = ''; xe2 = ''; render(); }));
        el.querySelectorAll('[data-rt]').forEach(b => b.addEventListener('click', () => { const dd = DT[b.getAttribute('data-rt')]; s = dd[0]; e = dd[1]; render(); }));
        el.querySelector('.tcancel').addEventListener('click', () => el.remove());
        el.querySelector('.tsave').addEventListener('click', () => {
          const c2 = eff(), d2 = DT[c2];
          const fs = s || (d2 ? d2[0] : ''), fe = e || (d2 ? d2[1] : '');
          const db2 = DB[c2], fbs = bs || (db2 ? db2[0] : ''), fbe = be || (db2 ? db2[1] : '');
          const custom = d2 && (fs !== d2[0] || fe !== d2[1] || (db2 && (fbs !== db2[0] || fbe !== db2[1])));
          const hasX = !!(d2 && xc && xs && xe2 && !(xc === 'ST' && xe2 <= xs));
          if (sel) this.ov[ms] = sel;
          else if ((custom || hasX) && base) this.ov[ms] = base;
          else delete this.ov[ms];
          if (custom && this.ov[ms]) this.ot[ms] = {s: fs, e: fe, bs: db2 ? fbs : '', be: db2 ? fbe : ''}; else delete this.ot[ms];
          if (hasX && this.ov[ms]) this.ox[ms] = {c: xc, s: xs, e: xe2}; else delete this.ox[ms];
          try { localStorage.setItem(OVKEY, JSON.stringify(this.ov)); localStorage.setItem(OTKEY, JSON.stringify(this.ot)); localStorage.setItem(OXKEY, JSON.stringify(this.ox)); } catch (x) {}
          this._saveDayHA(ms);
          el.remove(); this._cal(); this._detail(); this._sum();
        });
      };
      el.addEventListener('click', ev => { if (ev.target === el) el.remove(); });
      render();
    }

    _detail() {
      const act = this._active(), sel = this.todayMs, hol = holName(sel), p = dp(sel), tags = [];
      if (hol) tags.push(hol);
      let html = `<h2>${GIORNI[p.w]} ${p.d} ${MESI[p.m]} <span class="yr">${p.y}</span></h2>`;
      if (tags.length) html += '<div class="tags">' + tags.map(t => `<span class="tag">${esc(t)}</span>`).join('') + '</div>';
      if (!act.length) { this._$('detail').innerHTML = html + '<p class="empty">Nessuna turnazione selezionata.</p>'; return; }
      html += act.map(c => {
        const nc = this._nc(), rs = nc !== null ? nc : sel, code0 = shiftFor(c, rs), ovx = !!(this.ov[rs] && SH[this.ov[rs]]), code = nc !== null ? '3' : (ovx ? this.ov[rs] : code0);
        if (!code) return `<div class="row"><span class="chip none">–</span><div class="t"><b>${esc(c.name)}</b><span>Fuori dal periodo (dal ${short(c.start)} al ${short(c.end)})</span></div></div>`;
        const d = SH[code], fw = isFest(rs) && isWork(code), ot = (ovx && this.ot[rs] && DT[code]) ? this.ot[rs] : null;
        return `<div class="row">${d ? d.n.toUpperCase() : esc(code)}${ovx && nc === null ? ' ✎<button type="button" class="ovb" data-ov="" style="padding:0 7px;height:18px;line-height:16px;margin:-4px 0 -4px 6px">↺</button>' : ''}</b><span>${ot ? (ot.bs ? ot.s + ' – ' + ot.bs + ' · ' + ot.be + ' – ' + ot.e + ' · pausa ' + durTxt(ot.bs, ot.be) + ' · tot ' + durTxt(ot.s, ot.e, ot) : ot.s + ' – ' + ot.e + ' · ' + durTxt(ot.s, ot.e)) : (d && d.h ? d.h : (code === 'R' ? 'Giorno libero' : ''))}${fw ? (d && d.h ? ' · ' : '') + '<i style="color:#ff5a4d;font-style:normal">Festivo</i>' : ''}${(() => { const xo = this.ox[rs]; return (xo && SH[xo.c]) ? ' <i style="font-style:normal;font-weight:800;color:#fbbf24;background:rgba(251,191,36,.15);border-radius:6px;padding:0 5px">+' + durTxt(xo.s, xo.e) + ' ' + SH[xo.c].n.slice(0, 4) + '.</i>' : ''; })()}</span></div></div>`;
      }).join('');
      const cur = this.ov[sel] || '';
      html += '<div class="ovs"><button type="button" class="ovb on" data-edit="1">Modifica turno / orari</button></div>';
      this._$('detail').innerHTML = html;
      { const c0 = act[0], pv = sel - DAY, kv = x => (this.ov[x] && SH[this.ov[x]]) ? this.ov[x] : shiftFor(c0, x), k0 = this._nc() !== null ? '3' : kv(sel); this._$('detail').className = 'detail' + (k0 && SH[k0] ? ' d-' + SH[k0].c : ''); }
      const eb = this._$('detail').querySelector('[data-edit]');
      if (eb) eb.addEventListener('click', () => this._popup(sel));
      this._$('detail').querySelectorAll('[data-ov]').forEach(b => b.addEventListener('click', () => {
        const k = b.getAttribute('data-ov');
        if (!k || this.ov[sel] === k) { delete this.ov[sel]; delete this.ot[sel]; delete this.ox[sel]; } else { this.ov[sel] = k; delete this.ot[sel]; delete this.ox[sel]; }
        try { localStorage.setItem(OTKEY, JSON.stringify(this.ot)); localStorage.setItem(OXKEY, JSON.stringify(this.ox)); } catch (e) {}
        try { localStorage.setItem(OVKEY, JSON.stringify(this.ov)); } catch (e) {}
        this._cal(); this._detail(); this._sum();
      }));
    }

    _bk() {
      const host = this.shadowRoot.querySelector('ha-card');
      const old = this.shadowRoot.getElementById('bkov'); if (old) old.remove();
      let data = {};
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('turni-card') === 0) data[k] = localStorage.getItem(k); } } catch (e) {}
      const ov = document.createElement('div'); ov.id = 'bkov';
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
      const bs = 'flex:1;height:44px;border-radius:12px;font-size:14px;font-weight:800;border:1px solid rgba(148,163,184,.35);background:transparent;color:#cbd5e1';
      ov.innerHTML = '<div style="width:100%;max-width:360px;background:#0f1b2e;border:1px solid rgba(96,165,250,.3);border-radius:18px;padding:18px;color:#e2e8f0;font-family:inherit"><div style="font-size:18px;font-weight:900;margin-bottom:6px">Esporta / Importa dati</div><div style="font-size:12px;color:#94a3b8;margin-bottom:10px">Copia il codice per salvare le tue impostazioni, oppure incollane uno e premi Importa.</div><textarea id="bkta" spellcheck="false" style="width:100%;box-sizing:border-box;height:140px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.07);color:#f1f5f9;font:12px ui-monospace,monospace;padding:8px;margin-bottom:6px"></textarea><div id="bkmsg" style="font-size:12px;min-height:16px;color:#86efac;margin-bottom:8px"></div><div style="display:flex;gap:8px;margin-bottom:8px"><button id="bkcp" type="button" style="' + bs + '">Copia</button><button id="bkim" type="button" style="' + bs + ';background:#2563eb;color:#fff;border:0">Importa</button></div><button id="bkno" type="button" style="width:100%;height:40px;border-radius:12px;border:0;background:transparent;color:#94a3b8;font-size:14px;font-weight:700">Chiudi</button></div>';
      host.appendChild(ov);
      const q = id => ov.querySelector('#' + id), ta = q('bkta'), msg = q('bkmsg');
      ta.value = JSON.stringify(data);
      q('bkno').addEventListener('click', () => ov.remove());
      ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
      q('bkcp').addEventListener('click', () => {
        ta.focus(); ta.select();
        let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
        if (!ok) { try { navigator.clipboard.writeText(ta.value); ok = true; } catch (e) {} }
        msg.style.color = ok ? '#86efac' : '#fca5a5'; msg.textContent = ok ? 'Copiato negli appunti.' : 'Seleziona il testo e copialo a mano.';
      });
      q('bkim').addEventListener('click', () => {
        let o = null; try { o = JSON.parse(ta.value); } catch (e) {}
        if (!o || typeof o !== 'object') { msg.style.color = '#fca5a5'; msg.textContent = 'Codice non valido.'; return; }
        let n = 0; try { Object.keys(o).forEach(k => { if (k.indexOf('turni-card') === 0 && typeof o[k] === 'string') { localStorage.setItem(k, o[k]); n++; } }); } catch (e) {}
        if (!n) { msg.style.color = '#fca5a5'; msg.textContent = 'Nessun dato da importare.'; return; }
        msg.style.color = '#86efac'; msg.textContent = 'Importato. Ricarico...'; setTimeout(() => location.reload(), 600);
      });
    }
    _cd() {
      let v = {sa: 20, su: 60};
      try { const s = JSON.parse(localStorage.getItem('turni-card-cd-v1') || 'null'); if (s && isFinite(s.sa) && isFinite(s.su)) v = {sa: Number(s.sa), su: Number(s.su)}; } catch (e) {}
      return v;
    }
    _lotL(y) {
      try { const m = JSON.parse(localStorage.getItem('turni-card-lot-v1') || '{}'); if (m[y] && /^[A-Z]$/.test(m[y])) return m[y]; } catch (e) {}
      return y === 2026 ? 'K' : (y === 2025 ? 'R' : '?');
    }
    _nameCol() {
      try { const c = localStorage.getItem('turni-card-namecol-v1') || ''; if (/^#[0-9a-f]{6}$/i.test(c)) return c; } catch (e) {}
      return '#f2c14e';
    }
    _nameSz() {
      try { const n = parseInt(localStorage.getItem('turni-card-namesz-v1'), 10); if (n >= 12 && n <= 28) return n; } catch (e) {}
      return 16;
    }
    _nameStL() { return [['Classico', 'font-weight:800'], ['Elegante', "font-family:Georgia,serif;font-style:italic;font-weight:700"], ['Macchina', "font-family:'Courier New',monospace;font-weight:800"], ['Maiuscolo', 'text-transform:uppercase;letter-spacing:2px;font-weight:800'], ['Corsivo', "font-family:'Snell Roundhand','Brush Script MT',cursive;font-weight:400"], ['Tondo', "font-family:'Arial Rounded MT Bold','Trebuchet MS',sans-serif;font-weight:800"]]; }
    _nameSt() { let i = 0; try { i = parseInt(localStorage.getItem('turni-card-namest-v1'), 10) || 0; } catch (e) {} const L = this._nameStL(); return (L[i] || L[0])[1]; }
    _paintMeteo() {
      const el = this._$('dmeteo'), st = this._hass && this._hass.states['weather.forecast_casa'];
      if (!el) return;
      if (!st) { el.textContent = ''; return; }
      const icone = {'cloudy':'☁️','sunny':'☀️','clear-night':'🌙','partlycloudy':'⛅','rainy':'🌧️','pouring':'🌧️','snowy':'❄️','fog':'🌫️','windy':'💨','lightning-rainy':'⛈️'};
      const t = st.attributes.temperature;
      el.innerHTML = (icone[st.state] || '🌡️') + ' ' + esc(st.state) + '<br>' + (t !== undefined ? Math.round(t) + '°' : '');
    }
    _nameEdit() { const f = window.__turniName; if (f) f.call(this); }
    _info() {
      const host = this.shadowRoot.querySelector('ha-card');
      const old = this.shadowRoot.getElementById('infov'); if (old) old.remove();
      const ov = document.createElement('div'); ov.id = 'infov';
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:12px';
      const sec = (ic, col, t, body, open) => `<details class="ig"${open ? ' open' : ''}><summary><span class="ii" style="background:${col}">${ic}</span><b>${t}</b><i></i></summary><div class="ib">${body}</div></details>`;
      const li = a => '<ul>' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>';
      let nmv = ''; try { nmv = (localStorage.getItem('turni-card-name-v1') || '').trim(); } catch (e) {}
      const nameRow = '<div class="inm"><span>Nome: <b id="infonmv" style="color:' + this._nameCol() + '">' + (nmv ? esc(nmv) : 'non impostato') + '</b></span><button id="infonm" type="button">Cambia nome</button></div>';
      const ol = a => '<ol>' + a.map(x => '<li>' + x + '</li>').join('') + '</ol>';
      const body = [
        sec('🚀', '#16a34a', 'Come impostare il calendario', ol(['Premi <b>⚙ Turnazioni e date</b> nella card verde.', 'Tocca la turnazione che fai: <b>Ciclo 6+4</b>, <b>Campagna 3+1</b> oppure <b>Fuori Campagna 5+2</b> (una alla volta).', 'Imposta <b>Inizio sequenza</b> e <b>Fine sequenza</b>: la data da cui parte il tuo ciclo e quella in cui finisce. Il 5+2 deve iniziare di lunedì.', 'Apri <b>Altre opzioni</b>.', '<b>6+4</b>: scegli la tua <b>Squadra</b> (A–E). Se non c’è, scegli il <b>turno con cui inizia</b> la sequenza e <b>quale giorno</b> di quel turno.', '<b>3+1 e 5+2</b>: scegli il <b>turno con cui inizi</b> (Mattina, Pomeriggio o Notte) e la direzione: <b>1 · 2 · 3</b> oppure <b>1 · 3 · 2</b>.', 'Controlla lo <b>schema</b> sotto: si aggiorna da solo e puoi correggerlo a mano (1, 2, 3, R, RE, MS). <b>Ripristina</b> riporta la turnazione ai valori originali.', 'Guarda il calendario: il primo giorno deve mostrare il turno giusto. Se è sbagliato, cambia il turno di inizio o la direzione.', 'Per ferie, permessi o cambi turno tocca il giorno e modificalo.', 'Alla fine usa <b>⚙ Esporta / Importa dati</b> per fare un backup.']), false),
        sec('✎', '#ea580c', 'Modificare un giorno', li(['Tocca un giorno oppure <b>✎ Turno oggi</b>.', 'Cambia il turno (ferie, malattia, permesso, recupero…) e, se serve, gli orari di inizio e fine.', 'Con <b>Aggiungi ore extra o assenze</b> inserisci straordinario, assemblea, riunione, permesso.', '<b>Da turnazione</b> annulla la modifica e rimette il turno previsto.'])),
        sec('🎨', '#0891b2', 'Legenda dei turni', '<div class="legend" style="margin:0;font-size:13px;gap:8px 14px;color:#cbd5e1">' + ['1','2','3','R','RE','MS','CO','PE','FE','FER','MAL','ROL','ST','AS','SP','AR'].map(k => `<span>${chip(k, false)}${SH[k].n}</span>`).join('') + '</div>'),
        sec('✨', '#db2777', 'Personalizza app', li(['<b>Nome</b>: usa il pulsante <b>Cambia nome</b> in cima a questa guida. Puoi scegliere colore, grandezza e stile del testo.', '<b>Orologio</b>: tocca l’ora in alto a destra per cambiare colore, grandezza e stile. <b>Ripristina predefinito</b> torna ai valori originali.', '<b>Meteo</b>: in basso a destra nella card verde, con icona e temperatura. Segue la tua posizione e si aggiorna ogni 20 minuti circa.', 'Nome e orologio si sincronizzano su tutti i tuoi dispositivi con lo stesso account Home Assistant.'])),
        sec('🏷️', '#ca8a04', 'Lotto di produzione', li(['Il codice è formato dalla <b>lettera dell’anno</b> e dal <b>numero del giorno dell’anno</b> (1° gennaio = 1).', '<b>Tocca</b> il lotto per aprire il calendario dei 12 mesi con il numero di ogni giorno.', '<b>Tieni premuto</b> per scegliere la lettera dell’anno: va impostata una volta all’inizio di ogni anno.'])),
        sec('💾', '#0d9488', 'Salvataggio e backup', li(['Le impostazioni e le modifiche restano salvate su questo dispositivo, in questo browser o app.', 'Per fare un backup o spostare i dati su un altro dispositivo usa <b>⚙ Esporta / Importa dati</b> in fondo alla pagina.', 'Se cancelli i dati del browser o disinstalli l’app, i dati salvati vanno persi: esporta prima.'])),
        sec('📲', '#4f46e5', 'Installare sul telefono', li(['<b>iPhone</b>: apri la pagina in Safari → Condividi → <b>Aggiungi alla schermata Home</b>.', '<b>Android</b>: apri la pagina in Chrome → menu ⋮ → <b>Installa app</b> (o Aggiungi a schermata Home).', 'Poi si apre dall’icona come una normale app.']))
      ].join('');
      ov.innerHTML = '<style>#infov .ip{width:100%;max-width:440px;max-height:92vh;display:flex;flex-direction:column;background:#0f1b2e;border:1px solid rgba(96,165,250,.3);border-radius:20px;color:#e2e8f0;font-family:inherit;overflow:hidden}#infov .ih{display:flex;align-items:center;gap:12px;padding:16px 16px 12px;border-bottom:1px solid rgba(148,163,184,.18);background:linear-gradient(135deg,#14532d,#0f3d2e)}#infov .ih .lg{width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;font:italic 800 22px Georgia,serif;color:#fff;flex:none}#infov .ih h2{margin:0;font-size:18px;font-weight:900;color:#fff;line-height:1.15}#infov .ih p{margin:2px 0 0;font-size:12px;color:#bbf7d0}#infov .ih button{margin-left:auto;height:34px;padding:0 14px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(15,23,42,.45);color:#fff;font-size:14px;font-weight:700;flex:none}#infov .iw{overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 6px}#infov details.ig{margin-bottom:8px;border:1px solid rgba(148,163,184,.2);border-radius:14px;background:rgba(255,255,255,.04);overflow:hidden}#infov details.ig[open]{border-color:rgba(96,165,250,.4);background:rgba(255,255,255,.06)}#infov summary{list-style:none;display:flex;align-items:center;gap:10px;padding:11px 12px;cursor:pointer;font-size:15px}#infov summary::-webkit-details-marker{display:none}#infov summary b{font-weight:800;color:#f1f5f9;flex:1}#infov .ii{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:16px;flex:none}#infov summary i{width:8px;height:8px;border-right:2px solid #94a3b8;border-bottom:2px solid #94a3b8;transform:rotate(45deg);margin:0 4px 3px 0;transition:transform .2s}#infov details[open] summary i{transform:rotate(225deg);margin-bottom:-3px}#infov .ib{padding:0 14px 12px 14px}#infov .ib ul{margin:0;padding:0 0 0 18px}#infov .ib ol{margin:0;padding:0 0 0 22px}#infov .ib ol li::marker{color:#4ade80;font-weight:800}#infov .ib li{font-size:14px;line-height:1.45;color:#cbd5e1;margin:5px 0}#infov .ib li b{color:#fde68a;font-weight:800}#infov .if{padding:6px 16px 14px;text-align:center;font-size:12px;color:#94a3b8}#infov .ia{margin-top:10px;padding-top:10px;border-top:1px solid rgba(148,163,184,.18);font-size:13px;color:#cbd5e1}#infov .ia b{color:#f2c14e;font-weight:800;letter-spacing:.3px}#infov .inm{display:flex;align-items:center;gap:10px;padding:10px 12px;margin-bottom:10px;border:1px solid rgba(148,163,184,.2);border-radius:14px;background:rgba(255,255,255,.04);font-size:14px;color:#cbd5e1}#infov .inm span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#infov .inm b{color:#f2c14e}#infov .inm button{height:34px;padding:0 14px;border-radius:10px;border:1px solid rgba(96,165,250,.5);background:rgba(37,99,235,.35);color:#fff;font-size:14px;font-weight:800;flex:none}</style><div class="ip"><div class="ih"><span class="lg">i</span><div><h2>Guida all’uso</h2><p>Calendario turni di lavoro</p></div><button id="infox" type="button">Chiudi</button></div><div class="iw">' + nameRow + body + '<div class="if">Tocca un argomento per aprirlo o chiuderlo.<div class="ia">Ideato e creato da <b>Igor Papusa</b><div style="margin-top:4px;font-size:12px;color:#94a3b8">Versione 1.0 · novembre 2026</div></div></div></div></div>';
      host.appendChild(ov);
      ov.querySelector('#infox').addEventListener('click', () => ov.remove());
      ov.querySelector('#infonm').addEventListener('click', () => this._nameEdit());
      ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    }
    _lotCal() {
      const host = this.shadowRoot.querySelector('ha-card'), now = new Date(), y = now.getFullYear(), L = this._lotL(y);
      const old = this.shadowRoot.getElementById('lotcal'); if (old) old.remove();
      const ov = document.createElement('div'); ov.id = 'lotcal';
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:10px';
      const MN = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
      const doy = (m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 0)) / 864e5);
      let rows = '';
      for (let m = 0; m < 12; m++) {
        const dim = new Date(y, m + 1, 0).getDate();
        let tds = '';
        for (let d = 1; d <= 31; d++) {
          if (d > dim) { tds += '<td style="min-width:40px"></td>'; continue; }
          const td = (m === now.getMonth() && d === now.getDate()), wd = new Date(y, m, d).getDay(), past = new Date(y, m, d) < new Date(y, now.getMonth(), now.getDate());
          const bg = td ? '#ff5a4d' : wd === 0 ? 'rgba(255,90,77,.16)' : wd === 6 ? 'rgba(242,193,78,.13)' : (m % 2 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.03)');
          const c1 = td ? '#fff' : wd === 0 ? '#ff7b70' : '#94a3b8', c2 = td ? '#fff' : wd === 0 ? '#ff9a90' : '#e2e8f0';
          tds += '<td' + (td ? ' id="lottd"' : '') + ' style="min-width:40px;text-align:center;padding:5px 0;border-radius:10px;background:' + bg + ';' + (past ? 'opacity:.5;' : '') + (td ? 'box-shadow:0 0 0 2px #fff,0 0 14px rgba(255,90,77,.8);' : '') + '"><div style="font-size:11px;font-weight:500;color:' + c1 + ';line-height:1.1">' + d + '</div><div style="font-size:14px;font-weight:600;color:' + c2 + ';line-height:1.25">' + doy(m, d) + '</div></td>';
        }
        rows += '<tr><th style="position:sticky;left:0;background:#0f1b2e;z-index:1;padding:0 6px 0 0"><div style="background:hsla(' + (m * 30 + 200) % 360 + ',45%,55%,.35);color:#e2e8f0;font-size:13px;font-weight:600;text-align:center;padding:10px 0;border-radius:10px;min-width:44px">' + MN[m] + '</div></th>' + tds + '</tr>';
      }
      ov.innerHTML = '<div style="width:100%;max-width:560px;max-height:92vh;display:flex;flex-direction:column;background:#0f1b2e;border:1px solid rgba(96,165,250,.3);border-radius:18px;padding:14px;color:#e2e8f0;font-family:inherit"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><div style="font-size:18px;font-weight:900">Calendario lotti <span style="color:#ff5a4d">' + L + '</span> · ' + y + '</div><button id="lotcx" type="button" style="height:34px;padding:0 14px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:transparent;color:#cbd5e1;font-size:14px;font-weight:700">Chiudi</button></div><div id="lotsc" style="overflow:auto;-webkit-overflow-scrolling:touch"><table style="border-collapse:separate;border-spacing:3px 4px">' + rows + '</table></div></div>';
      host.appendChild(ov);
      ov.querySelector('#lotcx').addEventListener('click', () => ov.remove());
      ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
      const sc = ov.querySelector('#lotsc'), t = ov.querySelector('#lottd');
      if (sc && t) { sc.scrollLeft = Math.max(0, t.offsetLeft - sc.clientWidth / 2); sc.scrollTop = Math.max(0, t.offsetTop - sc.clientHeight / 2); }
    }
    _lotEdit() {
      const host = this.shadowRoot.querySelector('ha-card'), y = new Date().getFullYear();
      const old = this.shadowRoot.getElementById('lotov'); if (old) old.remove();
      let sel = this._lotL(y);
      const ov = document.createElement('div'); ov.id = 'lotov';
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
      const bs = 'height:40px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.07);color:#f1f5f9;font-size:18px;font-weight:800;padding:0';
      ov.innerHTML = '<div style="width:100%;max-width:340px;background:#0f1b2e;border:1px solid rgba(96,165,250,.3);border-radius:18px;padding:18px;color:#e2e8f0;font-family:inherit"><div style="font-size:18px;font-weight:900;margin-bottom:4px">Lettera del lotto</div><div style="font-size:13px;color:#94a3b8;margin-bottom:12px">Anno ' + y + '</div><div id="lotg" style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:14px">' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => '<button type="button" data-l="' + l + '" style="' + bs + '">' + l + '</button>').join('') + '</div><div style="display:flex;gap:10px"><button id="lotno" type="button" style="flex:1;height:44px;border-radius:12px;border:1px solid rgba(148,163,184,.35);background:transparent;color:#cbd5e1;font-size:15px;font-weight:700">Annulla</button><button id="lotok" type="button" style="flex:1;height:44px;border-radius:12px;border:0;background:#2563eb;color:#fff;font-size:15px;font-weight:800">Salva</button></div></div>';
      host.appendChild(ov);
      const paint = () => ov.querySelectorAll('#lotg button').forEach(b => { const on = b.dataset.l === sel; b.style.background = on ? '#ff5a4d' : 'rgba(255,255,255,.07)'; b.style.color = on ? '#fff' : '#f1f5f9'; b.style.borderColor = on ? '#ff5a4d' : 'rgba(148,163,184,.35)'; });
      paint();
      ov.querySelectorAll('#lotg button').forEach(b => b.addEventListener('click', () => { sel = b.dataset.l; paint(); }));
      ov.querySelector('#lotno').addEventListener('click', () => ov.remove());
      ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
      ov.querySelector('#lotok').addEventListener('click', () => {
        try { const m = JSON.parse(localStorage.getItem('turni-card-lot-v1') || '{}'); m[y] = sel; localStorage.setItem('turni-card-lot-v1', JSON.stringify(m)); } catch (e) {}
        ov.remove(); if (this._tick) this._tick();
      });
    }
    _cdEdit() {
      const host = this.shadowRoot.querySelector('ha-card'), cd = this._cd();
      const old = this.shadowRoot.getElementById('cdov'); if (old) old.remove();
      const ov = document.createElement('div'); ov.id = 'cdov';
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
      const fs = 'width:100%;box-sizing:border-box;height:46px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.07);color:#f1f5f9;font-size:20px;font-weight:800;text-align:center;margin:4px 0 12px';
      ov.innerHTML = '<div style="width:100%;max-width:320px;background:#0f1b2e;border:1px solid rgba(96,165,250,.3);border-radius:18px;padding:18px;color:#e2e8f0;font-family:inherit"><div style="font-size:18px;font-weight:900;margin-bottom:12px">Buoni Cadoc</div><label style="font-size:13px;font-weight:700;color:#fde68a">Importo sabato (€)</label><input id="cdsa" type="number" inputmode="decimal" step="0.5" value="' + cd.sa + '" style="' + fs + '"><label style="font-size:13px;font-weight:700;color:#fecaca">Importo domenica (€)</label><input id="cdsu" type="number" inputmode="decimal" step="0.5" value="' + cd.su + '" style="' + fs + '"><div style="display:flex;gap:10px"><button id="cdno" type="button" style="flex:1;height:44px;border-radius:12px;border:1px solid rgba(148,163,184,.35);background:transparent;color:#cbd5e1;font-size:15px;font-weight:700">Annulla</button><button id="cdok" type="button" style="flex:1;height:44px;border-radius:12px;border:0;background:#2563eb;color:#fff;font-size:15px;font-weight:800">Salva</button></div></div>';
      host.appendChild(ov);
      const q = id => ov.querySelector('#' + id);
      q('cdno').addEventListener('click', () => ov.remove());
      ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
      q('cdok').addEventListener('click', () => {
        const sa = parseFloat(String(q('cdsa').value).replace(',', '.')), su = parseFloat(String(q('cdsu').value).replace(',', '.'));
        try { localStorage.setItem('turni-card-cd-v1', JSON.stringify({sa: isFinite(sa) && sa >= 0 ? sa : 20, su: isFinite(su) && su >= 0 ? su : 60})); } catch (e) {}
        ov.remove(); this._sum();
      });
    }
    _sum() {
      const tm = this.view.y * 12 + this.view.m + (this.so || 0), y = Math.floor(tm / 12), m = tm % 12, act = this._active(), n = daysIn(y, m);
      const cdv = this._cd(), fm = v => (Math.round(v * 100) / 100).toString().replace('.', ',');
      let html = `<div class="smx"><button type="button" class="smc" data-sc="1" aria-label="Chiudi">✕</button></div><div class="smh"><button type="button" class="smb" data-sm="-1" aria-label="Mese precedente">‹</button><h2 style="text-transform:capitalize">Riepilogo di ${MESI[m]} ${y}</h2><button type="button" class="smb" data-sm="1" aria-label="Mese successivo">›</button></div>`;
      if (!act.length) { this._$('sum').innerHTML = html + '<p class="empty">Seleziona una turnazione per vedere i conteggi.</p>'; return; }
      html += act.map(c => {
        const cnt = {}, mn = {}; let fw = 0, any = false;
        for (let d = 1; d <= n; d++) {
          const ms = utc(y, m, d), code = (this.ov[ms] && SH[this.ov[ms]]) ? this.ov[ms] : shiftFor(c, ms);
          if (!code || code === 'X') continue;
          any = true; cnt[code] = (cnt[code] || 0) + 1;
          if (DB[code]) mn[code] = (mn[code] || 0) - ((this.ov[ms] && this.ot[ms] && this.ot[ms].bs) ? minOf(this.ot[ms].bs, this.ot[ms].be) : minOf(DB[code][0], DB[code][1]));
          if (DT[code]) {
            const tt = (this.ov[ms] && this.ot[ms]) ? this.ot[ms] : {s: DT[code][0], e: DT[code][1]};
            const a = tt.s.split(':'), b = tt.e.split(':');
            let mi = (Number(b[0]) * 60 + Number(b[1])) - (Number(a[0]) * 60 + Number(a[1]));
            if (mi <= 0) mi += 1440;
            mn[code] = (mn[code] || 0) + mi;
          }
          if (isWork(code) && isFest(ms)) fw++;
        }
        const head = `<div class="sumb"><h3>${esc(c.name)}</h3>`;
        for (let d = 1; d <= n; d++) { const ms = utc(y, m, d), xo = this.ox[ms]; if (xo && SH[xo.c] && this.ov[ms] && shiftFor(c, ms)) { cnt[xo.c] = (cnt[xo.c] || 0) + 1; mn[xo.c] = (mn[xo.c] || 0) + minOf(xo.s, xo.e); } }
        for (let d = 1; d <= n; d++) { const k2 = this.ov[utc(y, m, d)]; if (k2 === 'PE' || k2 === 'ROL') mn[k2] = (mn[k2] || 0) + 0; }
        if (!any) return head + '<p class="empty">Nessun turno in questo mese per questa sequenza.</p></div>';
        const tiles = [['1','Mattine'],['2','Pomeriggi'],['3','Notti'],['R','Riposi'],['RE','RE'],['MS','MS'],['CO','Congedi'],['PE','Permessi'],['FE','Festività'],['FER','Ferie'],['MAL','Malattia'],['ROL','ROL'],['ST','Straordinario'],['AS','Assemblea'],['SP','Spezzati'],['COH','Congedo a ore'],['AR','Assemblea/Riunione']]
          .filter(t => cnt[t[0]]).map(t => {
            const k = t[0], ho = (k === 'PE' || k === 'ROL' || k === 'ST' || k === 'AS' || k === 'COH' || k === 'AR'), dy = ['R','MS','FE','FER','MAL'].includes(k);
            const big = ho ? fmtH(mn[k] || 0) : cnt[k];
            const sub = (!ho && !dy && mn[k]) ? '<i>' + fmtH(mn[k]) + '</i>' : (dy && cnt[k] ? '<i>' + (cnt[k] === 1 ? 'giorno' : 'giorni') + '</i>' : '');
            return `<div class="tile tc-${k}"><span class="tn">${t[1]}</span><span class="tr"><b>${big}</b>${sub}</span></div>`;
          });
        tiles.push(`<div class="tile tt-ore"><b>${fmtH((mn['1'] || 0) + (mn['2'] || 0) + (mn['3'] || 0) + (mn['SP'] || 0) + (mn['ST'] || 0))}</b><span>Ore totali</span></div>`);
        tiles.push(`<div class="tile tt-fw"><b>${fw}</b><span>Festivi lav.</span></div>`);
        if (c.id === 'c64') {
          let sa = 0, su = 0;
          for (let d = 1; d <= n; d++) {
            const ms = utc(y, m, d), code = (this.ov[ms] && SH[this.ov[ms]]) ? this.ov[ms] : shiftFor(c, ms);
            if (['1','2','3','SP','RE'].indexOf(code) < 0) continue;
            const wd = new Date(ms).getUTCDay();
            if (wd === 6) sa++; else if (wd === 0) su++;
          }
          tiles.push(`<div class="tile cdt" style="user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation"><span class="tn">Buoni Cadoc</span><span class="tr"><b>${fm(sa * cdv.sa + su * cdv.su)} €</b></span><span class="cdl"><u class="cs">${sa} SAB · ${fm(sa * cdv.sa)}€</u><u class="cu">${su} DOM · ${fm(su * cdv.su)}€</u></span></div>`);
        }
        return head + '<div class="tiles">' + tiles.join('') + '</div></div>';
      }).join('');
      this._$('sum').innerHTML = html;
      const ct = this.shadowRoot.querySelector('.cdt');
      if (ct) {
        let tm = null; const stop = () => { if (tm) { clearTimeout(tm); tm = null; } };
        ct.addEventListener('pointerdown', () => { stop(); tm = setTimeout(() => { tm = null; this._cdEdit(); }, 600); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => ct.addEventListener(ev, stop));
        ct.addEventListener('contextmenu', e => e.preventDefault());
      }
    }
  }

  customElements.define('turni-calendar-card', TurniCalendarCard);
  window.customCards = window.customCards || [];
  window.customCards.push({type: 'turni-calendar-card', name: 'Calendario turni', description: 'Calendario dei turni di lavoro: scegli le turnazioni, inizio e fine, squadra, festività e riepilogo del mese.'});
})();
