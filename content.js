/* Chat Bubbles for AI - content script
 * 1) Finds user/assistant messages with a per-site adapter and tags them
 *    with data-cm-role="user|assistant".
 * 2) content.css turns tagged elements into WhatsApp / Messenger bubbles.
 * If a site changes its markup, only the ADAPTER functions below need edits.
 */
(() => {
  'use strict';
  if (window.__cmBubblesLoaded) return;
  window.__cmBubblesLoaded = true;

  const DEFAULTS = { enabled: true, style: 'whatsapp', mode: 'auto', timestamps: true, width: 78 };
  let settings = { ...DEFAULTS };
  const root = document.documentElement;
  const host = location.hostname.replace(/^www\./, '');

  const qa = (sel, ctx = document) => { try { return Array.from(ctx.querySelectorAll(sel)); } catch (e) { return []; } };
  const first = (el, sel) => { try { return el.querySelector(sel); } catch (e) { return null; } };

  /* ---------------- Site adapters: return [{el, role}] ---------------- */

  function chatgpt() {
    const out = [];
    qa('[data-message-author-role="user"]').forEach(el => out.push({ el, role: 'user' }));
    qa('[data-message-author-role="assistant"]').forEach(el => out.push({ el, role: 'assistant' }));
    return out;
  }

  function gemini() {
    const out = [];
    qa('user-query').forEach(q => {
      const t = first(q, '.user-query-bubble-with-background, .query-text') || q;
      out.push({ el: t, role: 'user' });
    });
    let ai = qa('model-response message-content');
    if (!ai.length) ai = qa('model-response');
    ai.forEach(el => out.push({ el, role: 'assistant' }));
    return out;
  }

  function claude() {
    const out = [];
    qa('[data-testid="user-message"]').forEach(el => out.push({ el, role: 'user' }));
    qa('.font-claude-response, .font-claude-message, [data-testid="assistant-message"]')
      .forEach(el => out.push({ el, role: 'assistant' }));
    return out;
  }

  function grok() {
    const out = [];
    qa('.message-bubble').forEach(el => {
      let role = null, p = el;
      for (let i = 0; i < 6 && p && !role; i++, p = p.parentElement) {
        if (p.classList.contains('items-end')) role = 'user';
        else if (p.classList.contains('items-start')) role = 'assistant';
      }
      out.push({ el, role: role || 'assistant' });
    });
    return out;
  }

  function deepseek() {
    const out = [];
    const msgs = qa('.ds-message');
    if (msgs.length) {
      msgs.forEach(el => out.push({ el, role: first(el, '.ds-markdown') ? 'assistant' : 'user' }));
      return out;
    }
    qa('.ds-markdown').forEach(el => out.push({ el, role: 'assistant' }));
    return out;
  }

  function perplexity() {
    const out = [];
    qa('[class*="group/query"]').forEach(el => out.push({ el, role: 'user' }));
    let ai = qa('[id^="markdown-content-"]');
    if (!ai.length) ai = qa('div.prose');
    ai.forEach(el => out.push({ el, role: 'assistant' }));
    return out;
  }

  const ADAPTERS = {
    'chatgpt.com': chatgpt,
    'chat.openai.com': chatgpt,
    'gemini.google.com': gemini,
    'claude.ai': claude,
    'grok.com': grok,
    'chat.deepseek.com': deepseek,
    'perplexity.ai': perplexity
  };

  /* ---------------- Helpers ---------------- */

  const timeStr = () => {
    try { return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
    catch (e) { return ''; }
  };

  const isOpaque = c => !!c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)' && !/\/\s*0(\.0+)?\s*\)$/.test(c);

  function detectDark() {
    const tokens = el => Array.from((el && el.classList) || []);
    const all = tokens(root).concat(tokens(document.body));
    if (all.some(t => /^(dark|dark-theme|dark-mode|theme-dark)$/.test(t))) return true;
    if (all.some(t => /^(light|light-theme|light-mode|theme-light)$/.test(t))) return false;
    const dt = (root.getAttribute('data-theme') || root.getAttribute('data-mode') || root.getAttribute('data-color-scheme') || '').toLowerCase();
    if (dt.includes('dark')) return true;
    if (dt.includes('light')) return false;
    if (document.body) {
      const col = getComputedStyle(document.body).color;
      if (col && col.startsWith('rgb')) {
        const m = col.match(/[\d.]+/g);
        if (m && m.length >= 3) {
          const lum = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255;
          return lum > 0.55;
        }
      }
    }
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function updateTheme() {
    const t = settings.mode === 'auto' ? (detectDark() ? 'dark' : 'light') : settings.mode;
    if (root.getAttribute('data-cm-theme') !== t) root.setAttribute('data-cm-theme', t);
  }

  function findScroller(el) {
    let p = el.parentElement;
    while (p && p !== document.body && p !== document.documentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') &&
          p.clientHeight > innerHeight * 0.5 && p.clientWidth > innerWidth * 0.4) return p;
      p = p.parentElement;
    }
    return null;
  }

  let scroller = null;
  function setScroller(el) {
    const s = findScroller(el) || document.body;
    if (s === scroller && s.hasAttribute('data-cm-scroll')) return;
    if (scroller && scroller !== s) scroller.removeAttribute('data-cm-scroll');
    s.setAttribute('data-cm-scroll', '1');
    scroller = s;
  }

  // Remove the site's own bubble background on wrappers hugging our bubble (avoids double bubbles).
  function ensureExtras(el) {
    if (el.getAttribute('data-cm-x') === '1') return;
    if (!el.offsetWidth && !el.offsetHeight) return; // not laid out yet, retry next scan
    if (getComputedStyle(el).display === 'inline') el.setAttribute('data-cm-block', '1');
    let p = el.parentElement;
    for (let i = 0; i < 4 && p && p !== document.body && p !== document.documentElement; i++, p = p.parentElement) {
      if (p.offsetWidth > el.offsetWidth + 160 || p.offsetHeight > el.offsetHeight + 140) break;
      const c = getComputedStyle(p);
      if (isOpaque(c.backgroundColor) || (c.boxShadow && c.boxShadow !== 'none') || parseFloat(c.borderTopWidth) > 0) {
        p.setAttribute('data-cm-clear', '1');
      }
    }
    el.setAttribute('data-cm-x', '1');
  }

  /* ---------------- Scan ---------------- */

  function scan() {
    if (!settings.enabled) return;
    updateTheme();
    const adapter = ADAPTERS[host];
    if (!adapter) return;
    let items = [];
    try { items = adapter(); } catch (e) { items = []; }
    items.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);

    let last = null;
    for (const { el, role } of items) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.getAttribute('data-cm-role')) {
        if (el.getAttribute('data-cm-role') !== role) el.setAttribute('data-cm-role', role);
        last = el;
        ensureExtras(el);
        continue;
      }
      if (el.parentElement && el.parentElement.closest('[data-cm-role]')) continue;
      if (el.querySelector('[data-cm-role]')) continue;
      el.setAttribute('data-cm-role', role);
      el.setAttribute('data-cm-time', timeStr());
      last = el;
      ensureExtras(el);
    }
    if (last) setScroller(last);
  }

  let timer = null;
  function schedule() {
    if (timer) return;
    timer = setTimeout(() => { timer = null; scan(); }, 200);
  }

  /* ---------------- Settings ---------------- */

  function applyRoot() {
    root.setAttribute('data-cm-on', settings.enabled ? '1' : '0');
    root.setAttribute('data-cm-style', settings.style === 'messenger' ? 'messenger' : 'whatsapp');
    root.setAttribute('data-cm-time-on', settings.timestamps ? '1' : '0');
    root.style.setProperty('--cm-width', String(Math.min(95, Math.max(50, Number(settings.width) || 78))));
    updateTheme();
  }

  function init() {
    applyRoot();
    scan();
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
    setInterval(scan, 2500);
    window.addEventListener('resize', schedule);
  }

  try {
    chrome.storage.sync.get(DEFAULTS, s => {
      settings = { ...DEFAULTS, ...(s || {}) };
      init();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      for (const k in changes) settings[k] = changes[k].newValue;
      applyRoot();
      scan();
    });
  } catch (e) {
    init();
  }
})();
