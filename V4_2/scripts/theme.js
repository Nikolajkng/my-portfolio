/* Apply the saved theme before the stylesheet renders; follow the OS in System mode. */
(() => {
    'use strict';
    const key = 'portfolio-theme';
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    let preference = 'system';
    try {
        const saved = localStorage.getItem(key);
        if (['system', 'dark', 'light'].includes(saved)) preference = saved;
    } catch (_) { /* Storage can be blocked by the browser. */ }
    function applyTheme() {
        document.documentElement.dataset.theme = preference === 'system'
            ? (system.matches ? 'dark' : 'light') : preference;
    }
    applyTheme();
    system.addEventListener('change', () => { if (preference === 'system') applyTheme(); });
    document.addEventListener('DOMContentLoaded', () => {
        const select = document.getElementById('theme-select');
        select.value = preference;
        select.addEventListener('change', () => {
            preference = select.value;
            applyTheme();
            try { localStorage.setItem(key, preference); } catch (_) { /* Theme still works. */ }
        });
    });
})();
