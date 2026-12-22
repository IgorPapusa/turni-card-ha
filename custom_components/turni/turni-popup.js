// turni-calendar-card: popup nome (colore, grandezza, stile) - modulo aggiuntivo
(() => {
  let syncPush = null;
  window.__turniName = function () {
    const host = this.shadowRoot.querySelector('ha-card'), gk = 'turni-card-name-v1', L = this._nameStL();
    const old = this.shadowRoot.getElementById('nameov'); if (old) old.remove();
    let cur = ''; try { cur = localStorage.getItem(gk) || ''; } catch (e) {}
    const ov = document.createElement('div'); ov.id = 'nameov';
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML = '<div style="width:100%;max-width:340px;max-height:92vh;overflow:auto;background:#0f1b2e;border:1px solid rgba(96,165,250,.3);border-radius:18px;padding:18px;color:#e2e8f0;font-family:inherit"><div style="font-size:18px;font-weight:900;margin-bottom:4px">Come ti chiami?</div><div style="font-size:13px;color:#94a3b8;margin-bottom:12px">Il nome comparirà in alto nella card.</div><input id="nmin" type="text" maxlength="24" autocomplete="given-name" placeholder="Il tuo nome"><div id="nmx"></div><div style="display:flex;gap:10px"><button id="nmno" type="button" style="flex:1;height:44px;border-radius:12px;border:1px solid rgba(148,163,184,.35);background:transparent;color:#cbd5e1;font-size:15px;font-weight:700">Annulla</button><button id="nmok" type="button" style="flex:1;height:44px;border-radius:12px;border:0;background:#2563eb;color:#fff;font-size:15px;font-weight:800">Salva</button></div></div>';
    host.appendChild(ov);
    const inp = ov.querySelector('#nmin'), bx = ov.querySelector('#nmx');
    const ib = 'width:100%;box-sizing:border-box;height:50px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.07);padding:0 12px;margin-bottom:14px;';
    inp.value = cur;
    let col = this._nameCol(), sz = this._nameSz(), st = 0;
    try { st = parseInt(localStorage.getItem('turni-card-namest-v1'), 10) || 0; } catch (e) {}
    if (!L[st]) st = 0;
    const lab = t => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'font-size:13px;font-weight:700;color:#94a3b8;margin:0 0 8px'; return d; };
    const grid = (cols, gap) => { const d = document.createElement('div'); d.style.cssText = 'display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:' + gap + 'px;margin-bottom:16px'; return d; };
    const bs = 'height:36px;border-radius:10px;border:1px solid rgba(148,163,184,.35);color:#fff;padding:0;';
    const pv = () => {
      inp.style.cssText = ib + 'color:' + col + ';font-size:' + sz + 'px;' + L[st][1];
      rc.querySelectorAll('[data-c]').forEach(b => { b.style.boxShadow = b.dataset.c === col ? '0 0 0 2px #0f1b2e,0 0 0 4px #fff' : 'none'; });
      rs.querySelectorAll('button').forEach(b => { b.style.background = +b.dataset.s === sz ? '#2563eb' : 'rgba(255,255,255,.07)'; });
      rt.querySelectorAll('button').forEach(b => { b.style.background = +b.dataset.t === st ? '#2563eb' : 'rgba(255,255,255,.07)'; });
    };
    const rc = grid(6, 8), rs = grid(4, 8), rt = grid(3, 8);
    ['#f2c14e', '#ffffff', '#ff5a4d', '#fb923c', '#4ade80', '#22d3ee', '#38bdf8', '#a78bfa', '#f472b6', '#fde68a', '#94a3b8'].forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.style.cssText = 'height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.25);padding:0;background:' + c; b.addEventListener('click', () => { col = c; pv(); }); rc.appendChild(b); });
    const cp = document.createElement('input'); cp.type = 'color'; cp.value = col; cp.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;padding:0;border:0'; cp.addEventListener('input', () => { col = cp.value; pv(); }); { const wh = document.createElement('div'); wh.style.cssText = 'position:relative;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.35);overflow:hidden;background:conic-gradient(#ff0000,#ff8000,#ffff00,#80ff00,#00ff00,#00ff80,#00ffff,#0080ff,#0000ff,#8000ff,#ff00ff,#ff0080,#ff0000)'; wh.appendChild(cp); rc.appendChild(wh); }
    [16, 19, 22, 26].forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = n; b.textContent = 'Aa'; b.style.cssText = bs + 'font-weight:800;height:38px;font-size:' + n + 'px'; b.addEventListener('click', () => { sz = n; pv(); }); rs.appendChild(b); });
    L.forEach((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.t = i; b.textContent = x[0]; b.style.cssText = bs + 'font-size:15px;' + x[1]; b.addEventListener('click', () => { st = i; pv(); }); rt.appendChild(b); });
    bx.append(lab('Colore del nome'), rc, lab('Grandezza del carattere'), rs, lab('Stile del testo'), rt);
    inp.before(); bx.before(inp);
    pv();
    ov.querySelector('#nmno').addEventListener('click', () => ov.remove());
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    const save = () => {
      let v = '';
      try { v = inp.value.trim(); if (v) localStorage.setItem(gk, v); else localStorage.removeItem(gk); localStorage.setItem('turni-card-namecol-v1', col); localStorage.setItem('turni-card-namesz-v1', sz); localStorage.setItem('turni-card-namest-v1', st); } catch (e) {}
      ov.remove(); if (this._paintG) this._paintG(); if (syncPush) syncPush(this);
      const l = this.shadowRoot.getElementById('infonmv'); if (l) { l.textContent = v || 'non impostato'; l.style.color = col; }
    };
    ov.querySelector('#nmok').addEventListener('click', save);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
    setTimeout(() => { try { inp.focus(); } catch (e) {} }, 50);
  };
  // meteo nella card verde (weather.forecast_casa)
  const WX = { 'clear-night': '🌙', sunny: '☀️', partlycloudy: '⛅', cloudy: '☁️', rainy: '🌧️', pouring: '🌧️', snowy: '❄️', 'snowy-rainy': '🌨️', fog: '🌫️', hail: '🌨️', lightning: '⚡', 'lightning-rainy': '⛈️', windy: '💨', 'windy-variant': '💨', exceptional: '⚠️' };
  let wxD = null, wxAt = 0, wxB = false;
  const WL = { sunny: 'Sereno', 'clear-night': 'Sereno', partlycloudy: 'Poco nuvoloso', cloudy: 'Nuvoloso', rainy: 'Pioggia', snowy: 'Neve', fog: 'Nebbia', 'lightning-rainy': 'Temporale' };
  const wC = '<path d="M9 22h13a5 5 0 0 0 .5-9.97A7 7 0 0 0 9.2 11.5 5.3 5.3 0 0 0 9 22z" fill="#e2e8f0"/>';
  const wS = '<circle cx="16" cy="16" r="6" fill="#fbbf24"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2 2M22.5 22.5l2 2M7.5 24.5l2-2M22.5 9.5l2-2" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/>';
  const wV = b => '<svg viewBox="0 0 32 32" width="30" height="30" style="flex:none;filter:drop-shadow(0 1px 3px rgba(0,0,0,.5))">' + b + '</svg>';
  const SV0 = { sunny: wV(wS), 'clear-night': wV('<path d="M20 5a11 11 0 1 0 7 19A9 9 0 0 1 20 5z" fill="#fde68a"/>'), partlycloudy: wV('<circle cx="12" cy="11" r="5" fill="#fbbf24"/><g transform="translate(2,3)">' + wC + '</g>'), cloudy: wV('<g transform="translate(0,2)">' + wC + '</g>'), rainy: wV(wC + '<path d="M11 25l-1 3M17 25l-1 3M23 25l-1 3" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>'), snowy: wV(wC + '<g fill="#fff"><circle cx="11" cy="26" r="1.6"/><circle cx="17" cy="28" r="1.6"/><circle cx="23" cy="26" r="1.6"/></g>'), fog: wV('<g transform="translate(0,-3)">' + wC + '</g><path d="M5 24h22M9 29h14" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>'), 'lightning-rainy': wV('<path d="M9 20h13a5 5 0 0 0 .5-9.97A7 7 0 0 0 9.2 9.5 5.3 5.3 0 0 0 9 20z" fill="#94a3b8"/><path d="M17 17l-5 8h4l-2 6 7-9h-4l2-5z" fill="#fde047"/>') };
  const wO = b => '<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="flex:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))">' + b + '</svg>';
  const wK = 'M9 23h13a5 5 0 0 0 .5-9.97A7 7 0 0 0 9.2 12.5 5.3 5.3 0 0 0 9 23z';
  const wU = '<path d="' + wK + '" transform="translate(0,-4)"/>';
  const SV = { sunny: wO('<circle cx="16" cy="16" r="5.5"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.1 2.1M22.4 22.4l2.1 2.1M7.5 24.5l2.1-2.1M22.4 9.6l2.1-2.1"/>'), 'clear-night': wO('<path d="M21 5a11 11 0 1 0 7 19 9 9 0 0 1-7-19z"/>'), partlycloudy: wO('<circle cx="11" cy="11" r="4"/><path d="M11 3v2M3 11h2M5.3 5.3l1.4 1.4M16.7 5.3l-1.4 1.4"/><path d="' + wK + '" transform="translate(2,3)"/>'), cloudy: wO('<path d="' + wK + '" transform="translate(0,1)"/>'), rainy: wO(wU + '<path d="M11 24l-1.5 4M17 24l-1.5 4M23 24l-1.5 4"/>'), snowy: wO(wU + '<path d="M11 24v4M9.2 26h3.6M17 24v4M15.2 26h3.6M23 24v4M21.2 26h3.6"/>'), fog: wO('<path d="M5 8h22M8 14h19M5 20h22M9 26h14"/>'), 'lightning-rainy': wO(wU + '<path d="M17 18l-4 6h5l-3 6"/>') };
  const wxKey = (code, day) => code === 0 ? (day ? 'sunny' : 'clear-night') : code <= 2 ? (day ? 'partlycloudy' : 'cloudy') : code === 3 ? 'cloudy' : code <= 48 ? 'fog' : code <= 67 ? 'rainy' : code <= 77 ? 'snowy' : code <= 82 ? 'rainy' : code <= 86 ? 'snowy' : 'lightning-rainy';
  const wxGo = h => {
    if (wxB || Date.now() - wxAt < 1200000 || !h) return;
    wxB = true;
    (async () => {
      let ll = null;
      try {
        const me = Object.keys(h.states).filter(k => k.indexOf('person.') === 0).map(k => h.states[k]).find(s => h.user && s.attributes.user_id === h.user.id);
        if (me && me.attributes.latitude != null && me.attributes.longitude != null) ll = [me.attributes.latitude, me.attributes.longitude];
      } catch (e) {}
      if (!ll) { try { const j = await (await fetch('https://ipwho.is/')).json(); if (j && j.success) ll = [j.latitude, j.longitude]; } catch (e) {} }
      if (!ll) { const z = h.states['zone.home']; if (z) ll = [z.attributes.latitude, z.attributes.longitude]; }
      let ok = false;
      if (ll) {
        try {
          const j = await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + ll[0].toFixed(2) + '&longitude=' + ll[1].toFixed(2) + '&current=temperature_2m,weather_code,is_day&timezone=auto')).json();
          if (j && j.current) { wxD = { state: wxKey(j.current.weather_code, j.current.is_day), attributes: { temperature: j.current.temperature_2m, temperature_unit: '°C' } }; ok = true; }
        } catch (e) {}
      }
      wxAt = ok ? Date.now() : Date.now() - 1140000;
      wxB = false;
    })();
  };
  const CK = ['turni-card-clkc-v1', 'turni-card-clks-v1', 'turni-card-clkt-v1'];
  const lsg = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const SK = ['turni-card-name-v1', 'turni-card-namecol-v1', 'turni-card-namesz-v1', 'turni-card-namest-v1'].concat(CK, ['turni-card-lotc-v1']);
  syncPush = c => {
    const h = c._hass; if (!h || !h.callWS) return;
    const v = {}; SK.forEach(k => { const x = lsg(k); if (x != null) v[k] = x; });
    h.callWS({ type: 'frontend/set_user_data', key: 'turni-prefs', value: v }).catch(() => {});
  };
  const syncPull = (c, h) => {
    if (c.__pl || !h || !h.callWS) return; c.__pl = 1;
    h.callWS({ type: 'frontend/get_user_data', key: 'turni-prefs' }).then(r => {
      const v = r && r.value;
      if (v && typeof v === 'object' && Object.keys(v).length) {
        SK.forEach(k => { try { if (v[k] != null && lsg(k) == null) localStorage.setItem(k, v[k]); } catch (e) {} });
        syncPush(c);
        if (c._paintG) c._paintG(); clkApply(c); lotApply(c);
      } else syncPush(c);
    }).catch(() => {});
  };
  const clkApply = c => {
    const el = c.shadowRoot && c.shadowRoot.getElementById('dclock'); if (!el) return;
    if (!c.__clkHook) {
      c.__clkHook = 1;
      c.shadowRoot.addEventListener('click', e => {
        if (c.shadowRoot.getElementById('clkov')) return;
        const d = c.shadowRoot.getElementById('dclock'); if (!d) return;
        const r = d.getBoundingClientRect();
        if (e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8) window.__turniClock.call(c);
      });
    }
    el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer'; el.style.touchAction = 'manipulation'; 
    const col = lsg(CK[0]), sz = parseInt(lsg(CK[1]), 10), st = parseInt(lsg(CK[2]), 10), L = c._nameStL();
    ['font-family', 'font-style', 'text-transform', 'letter-spacing', 'font-weight'].forEach(p => el.style.removeProperty(p));
    if (col && /^#[0-9a-f]{6}$/i.test(col)) { el.style.setProperty('color', col, 'important'); el.querySelectorAll('*').forEach(x => x.style.setProperty('color', col, 'important')); } else el.style.removeProperty('color');
    if (!c.__clkCss) { c.__clkCss = 1; const cs = document.createElement('style'); cs.id = 'clkcss'; cs.textContent = '#dclock, #dclock *{color:var(--turni-clk-c,inherit)!important}'; c.shadowRoot.appendChild(cs); }
    if (col && /^#[0-9a-f]{6}$/i.test(col)) c.shadowRoot.host.style.setProperty('--turni-clk-c', col);
    if (sz >= 20 && sz <= 60) el.style.setProperty('font-size', sz + 'px', 'important'); else el.style.removeProperty('font-size');
    if (L[st] && st > 0) L[st][1].split(';').forEach(x => { const i = x.indexOf(':'); if (i > 0) el.style.setProperty(x.slice(0, i).trim(), x.slice(i + 1).trim(), 'important'); });
  };
  window.__turniClock = function () {
    const c = this, host = c.shadowRoot.querySelector('ha-card'), L = c._nameStL();
    const old = c.shadowRoot.getElementById('clkov'); if (old) old.remove();
    let col = lsg(CK[0]); if (!(col && /^#[0-9a-f]{6}$/i.test(col))) col = '#f2c14e';
    let sz = parseInt(lsg(CK[1]), 10); if (!(sz >= 20 && sz <= 60)) sz = 39;
    let st = parseInt(lsg(CK[2]), 10) || 0; if (!L[st]) st = 0;
    const ov = document.createElement('div'); ov.id = 'clkov';
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML = '<div style="width:100%;max-width:340px;max-height:92vh;overflow:auto;background:#0f1b2e;border:1px solid rgba(96,165,250,.3);border-radius:18px;padding:18px;color:#e2e8f0;font-family:inherit"><div style="font-size:18px;font-weight:900;margin-bottom:12px">Orologio</div><div id="ckpv" style="text-align:center;height:62px;line-height:62px;border-radius:12px;background:rgba(255,255,255,.07);margin-bottom:14px">20:21</div><div id="ckx"></div><div style="display:flex;gap:10px"><button id="ckno" type="button" style="flex:1;height:44px;border-radius:12px;border:1px solid rgba(148,163,184,.35);background:transparent;color:#cbd5e1;font-size:15px;font-weight:700">Annulla</button><button id="ckok" type="button" style="flex:1;height:44px;border-radius:12px;border:0;background:#2563eb;color:#fff;font-size:15px;font-weight:800">Salva</button></div><div id="ckdf" style="text-align:center;margin-top:12px;font-size:13px;color:#94a3b8;text-decoration:underline;cursor:pointer">Ripristina predefinito</div></div>';
    c.shadowRoot.appendChild(ov);
    const pvw = ov.querySelector('#ckpv'), bx = ov.querySelector('#ckx');
    const lab = t => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'font-size:13px;font-weight:700;color:#94a3b8;margin:0 0 8px'; return d; };
    const grid = (n, g) => { const d = document.createElement('div'); d.style.cssText = 'display:grid;grid-template-columns:repeat(' + n + ',1fr);gap:' + g + 'px;margin-bottom:16px'; return d; };
    const bs = 'height:36px;border-radius:10px;border:1px solid rgba(148,163,184,.35);color:#fff;padding:0;';
    const rc = grid(6, 8), rs = grid(4, 8), rt = grid(3, 8);
    const pv = () => {
      pvw.style.cssText = 'text-align:center;height:62px;line-height:62px;border-radius:12px;background:rgba(255,255,255,.07);margin-bottom:14px;color:' + col + ';font-size:' + sz + 'px;font-weight:800;' + L[st][1];
      rc.querySelectorAll('[data-c]').forEach(b => { b.style.boxShadow = b.dataset.c === col ? '0 0 0 2px #0f1b2e,0 0 0 4px #fff' : 'none'; });
      rs.querySelectorAll('button').forEach(b => { b.style.background = +b.dataset.s === sz ? '#2563eb' : 'rgba(255,255,255,.07)'; });
      rt.querySelectorAll('button').forEach(b => { b.style.background = +b.dataset.t === st ? '#2563eb' : 'rgba(255,255,255,.07)'; });
    };
    ['#f2c14e', '#ffffff', '#ff5a4d', '#fb923c', '#4ade80', '#22d3ee', '#38bdf8', '#a78bfa', '#f472b6', '#fde68a', '#94a3b8'].forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = x; b.style.cssText = 'height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.25);padding:0;background:' + x; b.addEventListener('click', () => { col = x; pv(); }); rc.appendChild(b); });
    { const cp = document.createElement('input'); cp.type = 'color'; cp.value = col; cp.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;padding:0;border:0'; cp.addEventListener('input', () => { col = cp.value; pv(); }); const wh = document.createElement('div'); wh.style.cssText = 'position:relative;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.35);overflow:hidden;background:conic-gradient(#ff0000,#ff8000,#ffff00,#80ff00,#00ff00,#00ff80,#00ffff,#0080ff,#0000ff,#8000ff,#ff00ff,#ff0080,#ff0000)'; wh.appendChild(cp); rc.appendChild(wh); }
    [28, 34, 39, 46].forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = n; b.textContent = n; b.style.cssText = bs + 'font-weight:800;font-size:15px'; b.addEventListener('click', () => { sz = n; pv(); }); rs.appendChild(b); });
    L.forEach((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.t = i; b.textContent = x[0]; b.style.cssText = bs + 'font-size:15px;' + x[1]; b.addEventListener('click', () => { st = i; pv(); }); rt.appendChild(b); });
    bx.append(lab('Colore'), rc, lab('Grandezza'), rs, lab('Stile'), rt);
    pv();
    ov.querySelector('#ckno').addEventListener('click', () => ov.remove());
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    ov.querySelector('#ckdf').addEventListener('click', () => { try { CK.forEach(k => localStorage.removeItem(k)); } catch (e) {} ov.remove(); clkApply(c); syncPush(c); });
    ov.querySelector('#ckok').addEventListener('click', () => { try { localStorage.setItem(CK[0], col); localStorage.setItem(CK[1], sz); localStorage.setItem(CK[2], st); } catch (e) {} ov.remove(); clkApply(c); syncPush(c); });
  };
  const lotApply = c => {
    const r = c.shadowRoot; if (!r) return;
    let s = r.getElementById('lotcss'); const col = lsg('turni-card-lotc-v1');
    if (!(col && /^#[0-9a-f]{6}$/i.test(col))) { if (s) s.remove(); return; }
    if (!s) { s = document.createElement('style'); s.id = 'lotcss'; r.appendChild(s); }
    s.textContent = 'ha-card .dwrap .dlot b i{color:' + col + '!important}';
  };
  const layApply = c => {
    const r = c.shadowRoot; if (!r || r.getElementById('lay2')) return;
    const st = document.createElement('style'); st.id = 'lay2';
    st.textContent = 'ha-card .dwrap #detail .row{display:block!important;text-align:left!important;position:static!important;top:auto!important;margin:4px 0 0!important;font-size:17px!important;font-weight:800!important;color:#fbbf24!important;letter-spacing:.3px}' +
      'ha-card .dwrap .dlot:not(.zz){align-items:flex-start!important;text-align:left!important;left:16px!important}' +
      'ha-card .dwrap #detail .row span{display:block!important;margin:2px 0 0!important;font-size:14px!important;font-weight:500!important;color:#cbd5e1!important}';
    r.appendChild(st);
  };
  const fileMsg = t => {
    let d = document.getElementById('filemsg');
    if (!d) { d = document.createElement('div'); d.id = 'filemsg'; d.style.cssText = 'position:fixed;bottom:4px;right:4px;z-index:99999;font:11px monospace;background:#000;color:#ff0;padding:2px 6px;border-radius:4px'; document.body.appendChild(d); }
    d.textContent = t;
  };
  let fileJ = null, fileT = 0, fileB = false;
  const fileApply = c => {
    const apply = j => {
      const g = j && j.giorni; if (!g) return;
      let n = 0, changed = false;
      Object.keys(g).forEach(k => {
        const p = k.split('-').map(Number); if (p.length !== 3) return;
        const ms = Date.UTC(p[0], p[1] - 1, p[2]), v = g[k] || {};
        if (v.ore && v.ore.s && v.ore.e) {
          const want = { s: v.ore.s, e: v.ore.e, bs: v.ore.bs || '', be: v.ore.be || '' };
          if (JSON.stringify(c.ot[ms] || null) !== JSON.stringify(want)) { c.ot[ms] = want; changed = true; }
          if (!c.ov[ms] && v.codice) { c.ov[ms] = v.codice; changed = true; }
          n++;
        }
        if (v.extra && v.extra.c && v.extra.s && v.extra.e) {
          const wx = { c: v.extra.c, s: v.extra.s, e: v.extra.e };
          if (JSON.stringify(c.ox[ms] || null) !== JSON.stringify(wx)) { c.ox[ms] = wx; changed = true; }
        }
      });
      if (changed) { try { localStorage.setItem('turni-card-ot-v1', JSON.stringify(c.ot)); localStorage.setItem('turni-card-ox-v1', JSON.stringify(c.ox)); localStorage.setItem('turni-card-ov-v1', JSON.stringify(c.ov)); } catch (e) {} if (c._cal) c._cal(); if (c._detail) c._detail(); if (c._sum) c._sum(); }
      fileMsg('file ore: ' + n + ' giorni, 9-nov ' + (c.ot[Date.UTC(2026, 10, 9)] ? 'ok' : 'NO'));
    };
    const nw = Date.now();
    if (fileJ && nw - fileT < 60000) { apply(fileJ); return; }
    if (fileB) return; fileB = true;
    fetch('/local/turni_dati.json?ts=' + nw, { cache: 'no-store' }).then(r => r.json()).then(j => { fileJ = j; fileT = Date.now(); fileB = false; apply(j); }).catch(e => { fileB = false; fileMsg('file ERRORE: ' + (e && e.message || e)); });
  };
  const stoSub = (c, h) => { if (!h || !h.callApi || !h.states || !h.states['calendar.storico_turni']) return; const nw = Date.now(); if (c.__stoAt && nw - c.__stoAt < 120000) return; c.__stoAt = nw; const apply = m => { try { const ev = Array.isArray(m) ? m : ((m && m.events) || []); const ov = c.ov || (c.ov = {}); ev.forEach(e => { const s = String(e.summary || ''); const k = s.indexOf('storico-') === 0 ? 8 : (s.indexOf('turno-') === 0 ? 6 : -1); if (k < 0) return; const p = s.slice(k).split('-').map(Number); if (p.length !== 3 || !p[0]) return; const code = String(e.description || '').trim(); if (code) ov[Date.UTC(p[0], p[1] - 1, p[2])] = code; }); if (c._cal) c._cal(); if (c._detail) c._detail(); if (c._sum) c._sum(); } catch (x) {} }; h.callApi('GET', 'calendars/calendar.storico_turni?start=2015-01-01T00:00:00Z&end=2040-01-01T00:00:00Z').then(apply).catch(() => { c.__stoAt = 0; }); };
  const wxPaint = (c, h) => {
    stoSub(c, h); fileApply(c); wxGo(h); clkApply(c); lotApply(c); syncPull(c, h); const w = wxD, dw = c.shadowRoot && c.shadowRoot.querySelector('.dwrap');
    if (!dw) return;
    let el = dw.querySelector('#wx');
    if (!w || w.state === 'unavailable' || w.state === 'unknown') { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'wx'; el.style.cssText = 'position:absolute;right:16px;bottom:48px;z-index:5;display:flex;align-items:center;gap:6px;color:#fff;font-weight:800;font-size:22px;line-height:1;text-shadow:0 1px 5px rgba(0,0,0,.55);pointer-events:none'; dw.appendChild(el); }
    const t = w.attributes.temperature, u = w.attributes.temperature_unit || '°C';
    const txt = (WX[w.state] || '🌡️') + '<span>' + (t != null ? Math.round(t) + '°' : '') + '</span>';
    if (el.dataset.k !== txt) { el.dataset.k = txt; el.innerHTML = '<span style="font-size:12px;font-weight:700;opacity:.9;white-space:nowrap">' + (WL[w.state] || '') + '</span>' + (SV[w.state] || SV.cloudy) + '<span>' + (t != null ? Math.round(t) + '°' : '') + '</span>'; el.title = w.state + ' ' + (t != null ? t + u : ''); }
  };
  customElements.whenDefined('turni-calendar-card').then(C => {
    const d = Object.getOwnPropertyDescriptor(C.prototype, 'hass');
    if (!d || !d.set || C.prototype.__wxp) return;
    C.prototype.__wxp = 1;
    { const scf = C.prototype.setConfig; C.prototype.setConfig = function () { const r = scf.apply(this, arguments); try { if (this.shadowRoot && !this.shadowRoot.getElementById('lay')) { const s = document.createElement('style'); s.id = 'lay'; s.textContent = 'ha-card .dwrap .dlot:not(.zz){left:16px!important}ha-card .dwrap #detail .row{position:static!important;top:auto!important}ha-card .dwrap #detail .row>.chip{display:none!important;position:absolute!important;right:18px!important;left:auto!important;top:64%!important;width:auto!important;min-width:40px!important;margin:0!important;z-index:4}'; this.shadowRoot.appendChild(s); } const el = this.shadowRoot && this.shadowRoot.getElementById('dclock'); if (el && !el.__tk) { el.__tk = 1; let lt = 0; const go = () => { const t = Date.now(); if (t - lt < 400) return; lt = t; window.__turniClock.call(this); }; el.addEventListener('click', go); el.addEventListener('pointerup', go); el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer'; } } catch (e) {} { const pc = lsg(CK[0]), ps = parseInt(lsg(CK[1]), 10), pt = parseInt(lsg(CK[2]), 10) || 0; let pcss = ''; const PL = this._nameStL ? this._nameStL() : null; const pstyle = PL && PL[pt] && pt > 0 ? PL[pt][1] : '';
      const decl = []; if (pc && /^#[0-9a-f]{6}$/i.test(pc)) decl.push('color:' + pc); if (ps >= 20 && ps <= 60) decl.push('font-size:' + ps + 'px');
      pstyle.split(';').forEach(x => { const i = x.indexOf(':'); if (i > 0) decl.push(x.slice(0, i).trim() + ':' + x.slice(i + 1).trim()); });
      if (decl.length) pcss = '#dclock,#dclock *{' + decl.map(d => d + ' !important').join(';') + '}';
      if (pcss) { let ps2 = this.shadowRoot && this.shadowRoot.getElementById('clkpre'); if (!ps2 && this.shadowRoot) { ps2 = document.createElement('style'); ps2.id = 'clkpre'; this.shadowRoot.appendChild(ps2); } if (ps2) ps2.textContent = pcss; } }
    [400, 1200, 2500, 5000].forEach(t => setTimeout(() => { try { clkApply(this); lotApply(this); } catch (e) {} }, t)); try { if (!this.__stoI) { this.__stoI = setInterval(() => { try { stoSub(this, this._hass); } catch (x) {} }, 15000); stoSub(this, this._hass); } } catch (e) {} return r; }; }
    C.prototype._lotCal = function () {
      const c = this, host = c.shadowRoot.querySelector('ha-card'), now = new Date(), y = now.getFullYear(), LT = c._lotL(y);
      const old = c.shadowRoot.getElementById('lotcal'); if (old) old.remove();
      const MN = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
      const doy = (m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 0)) / 864e5);
      let m = now.getMonth();
      const ov = document.createElement('div'); ov.id = 'lotcal';
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0f1b2e;display:flex;align-items:stretch;justify-content:center;padding:0';
      ov.innerHTML = '<div style="width:100%;max-width:520px;height:100%;box-sizing:border-box;overflow:auto;background:#0f1b2e;border:0;border-radius:0;padding:14px;padding-top:max(14px,env(safe-area-inset-top));color:#e2e8f0;font-family:inherit"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><div style="font-size:18px;font-weight:800">Calendario lotti <span style="color:#ff5a4d">' + LT + '</span> · ' + y + '</div><button id="lotcx" type="button" style="height:34px;padding:0 14px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:transparent;color:#cbd5e1;font-size:14px;font-weight:700">Chiudi</button></div><div id="lotmn" style="display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;margin-bottom:8px;scrollbar-width:none"></div><div id="lotgr"></div></div>';
      host.appendChild(ov);
      const mn = ov.querySelector('#lotmn'), gr = ov.querySelector('#lotgr');
      const chips = MN.map((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.style.cssText = 'flex:none;height:36px;padding:0 14px;border-radius:999px;border:1px solid rgba(148,163,184,.3);color:#e2e8f0;font-size:14px;font-weight:600'; b.addEventListener('click', () => { m = i; draw(); }); mn.appendChild(b); return b; });
      const draw = () => {
        chips.forEach((b, i) => { b.style.background = i === m ? '#2563eb' : 'rgba(255,255,255,.06)'; b.style.borderColor = i === m ? '#2563eb' : 'rgba(148,163,184,.3)'; });
        try { chips[m].scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
        const dim = new Date(y, m + 1, 0).getDate(), lead = (new Date(y, m, 1).getDay() + 6) % 7;
        let h = '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px">' + ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map((d, i) => '<div style="text-align:center;font-size:11px;font-weight:600;color:' + (i === 6 ? '#ff7b70' : '#94a3b8') + ';padding:2px 0">' + d + '</div>').join('');
        for (let i = 0; i < lead; i++) h += '<div></div>';
        for (let d = 1; d <= dim; d++) {
          const wd = new Date(y, m, d).getDay(), td = m === now.getMonth() && d === now.getDate();
          h += '<div style="text-align:center;padding:6px 0 7px;border-radius:12px;background:' + (td ? '#ff5a4d' : wd === 0 ? 'rgba(255,90,77,.12)' : 'rgba(255,255,255,.04)') + (td ? ';box-shadow:0 0 0 2px #fff' : '') + '"><div style="font-size:11px;font-weight:500;color:' + (td ? '#fff' : wd === 0 ? '#ff7b70' : '#94a3b8') + '">' + d + '</div><div style="font-size:17px;font-weight:600;line-height:1.3;color:' + (td ? '#fff' : '#e2e8f0') + '">' + doy(m, d) + '</div></div>';
        }
        gr.innerHTML = h + '</div>';
      };
      ov.querySelector('#lotcx').addEventListener('click', () => ov.remove());
      ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
      draw();
    };
    const lc = C.prototype._lotEdit;
    if (lc) C.prototype._lotEdit = function () {
      lc.apply(this, arguments);
      try {
        const c = this, ov = c.shadowRoot.getElementById('lotov'), sc = ov && ov.querySelector('#lotg'); if (!sc) return;
        const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0 0 10px';
        const lb = document.createElement('span'); lb.textContent = 'Colore della lettera'; lb.style.cssText = 'width:100%;font-size:13px;font-weight:700;color:#94a3b8;margin-bottom:2px'; row.appendChild(lb);
        const pick = col => { try { localStorage.setItem('turni-card-lotc-v1', col); } catch (e) {} lotApply(c); syncPush(c); mark(); };
        const sw = [];
        const mark = () => { const cur = lsg('turni-card-lotc-v1') || '#ff5a4d'; sw.forEach(b => { b.style.boxShadow = b.dataset.c === cur ? '0 0 0 2px #0f1b2e,0 0 0 4px #fff' : 'none'; }); };
        ['#f2c14e', '#ffffff', '#ff5a4d', '#fb923c', '#4ade80', '#22d3ee', '#38bdf8', '#a78bfa', '#f472b6', '#fde68a', '#94a3b8'].forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = x; b.style.cssText = 'width:26px;height:26px;border-radius:50%;border:1px solid rgba(255,255,255,.25);padding:0;background:' + x; b.addEventListener('click', () => pick(x)); sw.push(b); row.appendChild(b); });
        { const cp = document.createElement('input'); cp.type = 'color'; cp.value = lsg('turni-card-lotc-v1') || '#ff5a4d'; cp.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;padding:0;border:0'; cp.addEventListener('input', () => pick(cp.value)); const wh = document.createElement('div'); wh.style.cssText = 'position:relative;width:26px;height:26px;border-radius:50%;border:1px solid rgba(255,255,255,.35);overflow:hidden;background:conic-gradient(#ff0000,#ff8000,#ffff00,#80ff00,#00ff00,#00ff80,#00ffff,#0080ff,#0000ff,#8000ff,#ff00ff,#ff0080,#ff0000)'; wh.appendChild(cp); row.appendChild(wh); }
        row.style.marginBottom = '16px'; mark(); sc.parentNode.insertBefore(row, sc.nextSibling);
      } catch (e) {}
    };
    Object.defineProperty(C.prototype, 'hass', { configurable: true, get: d.get, set(h) { d.set.call(this, h); try { clkApply(this); lotApply(this); layApply(this); } catch (e) {} try { wxPaint(this, h); } catch (e) {} } });
  });
})();
