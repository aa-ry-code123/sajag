// SAJAG Companion content script. Shows at most one practice drill when the service worker has one pending.
// It never reads page text, form values, URLs or titles. Only a coarse site category leaves this script.
(() => {
  if (window.top !== window) return; // never in iframes
  let showing = false;

  async function check() {
    if (showing || document.visibilityState !== 'visible') return;
    const site = await import(chrome.runtime.getURL('lib/site.js'));
    if (site.isSensitivePage({ hostname: location.hostname, protocol: location.protocol, doc: document, isTopFrame: true })) return;
    let res;
    try { res = await chrome.runtime.sendMessage({ type: 'claimDrill' }); } catch { return; }
    if (!res || !res.drillId) return;
    const { getDrill, renderDrill } = await import(chrome.runtime.getURL('lib/drills.js'));
    const drill = getDrill(res.drillId);
    if (!drill) return;
    showing = true;
    const siteCategory = site.categorise(location.hostname);
    const host = document.createElement('sajag-drill');
    const root = host.attachShadow({ mode: 'closed' });
    document.documentElement.appendChild(host);
    const id = crypto.randomUUID();
    const ts = Date.now();
    const handle = renderDrill(root, drill, (r) => {
      chrome.runtime.sendMessage({ type: 'log', log: {
        id, ts, drillId: drill.id, skill: drill.skill, action: r.action,
        recognisedSigns: r.recognisedSigns, siteCategory, responseMs: r.responseMs,
      } }).catch(() => {});
    });
    // Clean up the host element once the drill removes itself.
    const mo = new MutationObserver(() => { if (!root.querySelector('.wrap')) { mo.disconnect(); host.remove(); showing = false; } });
    mo.observe(root, { childList: true });
    void handle;
  }

  chrome.runtime.onMessage.addListener((msg) => { if (msg?.type === 'checkDrill') check(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  // Small random delay so drills don't appear the instant a page loads.
  setTimeout(check, 1500 + Math.random() * 2500);
})();
