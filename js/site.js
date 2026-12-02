// Site chrome shared by every page built from src/templates/shared/_site.html:
// theme toggle, mobile menu, hide-on-scroll header, and the figure viewer.
// Content never depends on this file — every page is fully rendered at build
// time, and every figure link still opens the full-size image without it.
(function () {
    function init() {
        var root = document.documentElement;
        var themeToggle = document.getElementById('theme-toggle');
        var menuBtn = document.getElementById('mobile-menu-btn');
        var menu = document.getElementById('mobile-menu');
        var header = document.getElementById('header');

        // ---- Theme (icons switch through CSS `dark:` classes) ----
        function setThemeState(theme) {
            if (!themeToggle) return;
            themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
            themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
        }
        var saved = 'light';
        try { saved = localStorage.getItem('theme') || 'light'; } catch (e) {}
        root.classList.toggle('dark', saved === 'dark');
        setThemeState(saved);
        if (themeToggle) {
            themeToggle.addEventListener('click', function () {
                var theme = root.classList.toggle('dark') ? 'dark' : 'light';
                try { localStorage.setItem('theme', theme); } catch (e) {}
                setThemeState(theme);
            });
        }

        // ---- Mobile menu ----
        function setMenu(open, restoreFocus) {
            if (!menu || !menuBtn) return;
            var wasOpen = !menu.classList.contains('hidden');
            menu.classList.toggle('hidden', !open);
            menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            menuBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
            if (!open && wasOpen && restoreFocus) menuBtn.focus();
        }
        if (menuBtn && menu) {
            menuBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                setMenu(menu.classList.contains('hidden'));
            });
            menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
            document.addEventListener('click', function (e) {
                if (!menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
            });
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && !menu.classList.contains('hidden')) { setMenu(false, true); e.preventDefault(); }
            });
            window.addEventListener('resize', function () { if (window.innerWidth >= 768) setMenu(false); });
        }

        // ---- Header hides while scrolling down ----
        if (header) {
            var last = 0;
            window.addEventListener('scroll', function () {
                var cur = window.pageYOffset;
                var interacting = header.contains(document.activeElement) || (menu && !menu.classList.contains('hidden'));
                header.style.transform = (!interacting && cur > last && cur > 120) ? 'translateY(-100%)' : 'translateY(0)';
                last = cur;
            }, { passive: true });
        }

        // ---- Figure viewer ----
        var viewer = null, viewerImg = null, viewerTitle = null, viewerToggle = null, opener = null;
        function buildViewer() {
            viewer = document.createElement('dialog');
            viewer.className = 'figure-viewer';
            viewer.setAttribute('aria-label', 'Figure viewer');
            viewer.innerHTML =
                '<div class="figure-viewer__bar">' +
                    '<p class="figure-viewer__title min-w-0 truncate"></p>' +
                    '<div class="flex shrink-0 gap-2">' +
                        '<button type="button" class="figure-viewer__button" data-viewer-toggle>Actual size</button>' +
                        '<a class="figure-viewer__button" data-viewer-open target="_blank" rel="noopener">Open image</a>' +
                        '<button type="button" class="figure-viewer__button" data-viewer-close>Close</button>' +
                    '</div>' +
                '</div>' +
                '<div class="figure-viewer__stage"><img alt=""></div>';
            document.body.appendChild(viewer);
            viewerImg = viewer.querySelector('img');
            viewerTitle = viewer.querySelector('.figure-viewer__title');
            viewerToggle = viewer.querySelector('[data-viewer-toggle]');
            function toggleSize() {
                var actual = viewer.classList.toggle('is-actual');
                viewerToggle.textContent = actual ? 'Fit to screen' : 'Actual size';
            }
            viewerToggle.addEventListener('click', toggleSize);
            viewerImg.addEventListener('click', toggleSize);
            viewer.querySelector('[data-viewer-close]').addEventListener('click', function () { viewer.close(); });
            viewer.addEventListener('click', function (e) { if (e.target === viewer) viewer.close(); });
            viewer.addEventListener('close', function () {
                viewer.classList.remove('is-actual');
                document.body.style.overflow = '';
                if (opener) opener.focus();
            });
        }
        function openViewer(link) {
            if (typeof HTMLDialogElement !== 'function') return false;
            if (!viewer) buildViewer();
            var figure = link.closest('figure');
            var img = figure && figure.querySelector('img');
            var caption = figure && figure.querySelector('figcaption p');
            opener = link;
            viewerImg.src = link.getAttribute('href');
            viewerImg.alt = img ? img.alt : '';
            viewerTitle.textContent = caption ? caption.textContent.trim() : '';
            viewer.querySelector('[data-viewer-open]').href = link.getAttribute('href');
            viewer.classList.remove('is-actual');
            viewerToggle.textContent = 'Actual size';
            document.body.style.overflow = 'hidden';
            viewer.showModal();
            viewer.querySelector('[data-viewer-close]').focus();
            return true;
        }
        document.addEventListener('click', function (e) {
            var link = e.target.closest && e.target.closest('[data-figure-zoom]');
            if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
            if (openViewer(link)) e.preventDefault();
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
