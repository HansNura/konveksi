/* =========================================================================
   Konveksi ERP — Shell prototipe
   Menyuntik topbar + rail, lalu mengikat interaksi bersama:
   tema, command palette, notifikasi, modal, tab, filter tabel, toast.
   ========================================================================= */
(function () {
    'use strict';

    var MODULES = [
        { key: 'dashboard', label: 'Dashboard', icon: 'layout-grid', href: 'index.html', group: 1 },
        { key: 'presensi', label: 'Presensi', icon: 'calendar-check', href: 'presensi.html', group: 1 },
        { key: 'payroll', label: 'Payroll', icon: 'wallet', href: 'payroll.html', group: 1 },
        { key: 'pegawai', label: 'Pegawai', icon: 'users', href: 'pegawai.html', group: 1 },
        { key: 'inventori', label: 'Inventori', icon: 'boxes', href: 'inventori.html', group: 2 },
        { key: 'pengadaan', label: 'Pengadaan', icon: 'shopping-cart', href: 'pengadaan.html', group: 2 },
        { key: 'opname', label: 'Stock Opname', icon: 'clipboard-check', href: 'opname.html', group: 2 },
        { key: 'produksi', label: 'Produksi', icon: 'scissors', href: 'produksi.html', group: 3 },
        { key: 'pengiriman', label: 'Pengiriman', icon: 'truck', href: 'pengiriman.html', group: 3 },
        { key: 'audit', label: 'Jejak Audit', icon: 'shield-check', href: 'audit.html', group: 4 },
    ];

    var page = document.body.dataset.page || 'dashboard';
    var root = document.documentElement;

    function icon(name, cls) {
        return '<i data-lucide="' + name + '" class="' + (cls || 'w-4 h-4') + '" aria-hidden="true"></i>';
    }

    /* ---------------- Rail ---------------- */

    function railNav() {
        var html = '';
        var lastGroup = 0;
        MODULES.forEach(function (m) {
            if (m.group !== lastGroup) {
                if (lastGroup !== 0) html += '<span class="rail-sep" aria-hidden="true"></span>';
                lastGroup = m.group;
            }
            var active = m.key === page;
            html +=
                '<a href="' + m.href + '" class="nav-item rail-link ' + (active ? 'active' : '') + '"' +
                ' data-label="' + m.label + '" aria-label="' + m.label + '"' +
                (active ? ' aria-current="page"' : '') + '>' +
                icon(m.icon, 'nav-icon w-4 h-4') +
                '<span class="md:hidden text-[11px] font-medium">' + m.label + '</span>' +
                '</a>';
        });
        return html;
    }

    /* ---------------- Header ---------------- */

    function headerHTML() {
        return '' +
            '<div class="pill flex items-center gap-2.5 px-3 py-2 sm:pr-4">' +
                '<a href="index.html" class="flex items-center gap-2.5" aria-label="Konveksi ERP — beranda">' +
                    '<span class="w-9 h-9 rounded-full grid place-items-center text-white shadow-sm shrink-0" style="background:linear-gradient(135deg,#E64819,#FF7648)">' +
                        icon('scissors', 'w-4 h-4') +
                    '</span>' +
                    '<span class="leading-none">' +
                        '<span class="display block font-bold text-[17px] tracking-tight t-strong">Konveksi</span>' +
                        '<span class="block text-[10px] t-muted mt-0.5">ERP Operasional</span>' +
                    '</span>' +
                '</a>' +
            '</div>' +

            '<button type="button" data-open-modal="cmdModal" class="pill hidden md:flex order-2 w-full md:w-auto md:flex-1 md:max-w-md items-center gap-2.5 px-3.5 py-2 text-left">' +
                icon('search', 'w-4 h-4 t-muted') +
                '<span class="flex-1 text-[13px] t-muted">Cari pegawai, SPK, PO…</span>' +
                '<span class="hidden sm:inline-flex kbd">Ctrl</span>' +
                '<span class="hidden sm:inline-flex kbd">K</span>' +
            '</button>' +

            '<div class="order-2 md:order-3 ml-auto flex items-center gap-2">' +
                '<button type="button" data-open-modal="cmdModal" class="icon-btn md:hidden" aria-label="Cari">' +
                    icon('search', 'w-4 h-4') +
                '</button>' +

                '<button type="button" data-theme-toggle class="icon-btn sm:hidden" aria-label="Ganti tema" aria-pressed="false">' +
                    icon('sun', 'w-4 h-4 theme-icon-sun') +
                    icon('moon', 'w-4 h-4 theme-icon-moon') +
                '</button>' +

                '<div class="pill hidden sm:flex items-center gap-0.5 p-1.5 relative">' +
                    '<button type="button" id="notifBtn" class="icon-btn relative" aria-label="Notifikasi" aria-haspopup="true" aria-expanded="false">' +
                        icon('bell', 'w-4 h-4') +
                        '<span class="absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full dot-pulse" style="background:var(--brand)"></span>' +
                    '</button>' +
                    '<button type="button" class="icon-btn" data-toast="Pusat bantuan Konveksi ERP" aria-label="Bantuan">' +
                        icon('info', 'w-4 h-4') +
                    '</button>' +
                    '<button type="button" data-theme-toggle class="icon-btn" aria-label="Ganti tema" aria-pressed="false">' +
                        icon('sun', 'w-4 h-4 theme-icon-sun') +
                        icon('moon', 'w-4 h-4 theme-icon-moon') +
                    '</button>' +

                    '<div id="notifMenu" class="menu" role="menu" aria-label="Notifikasi" style="min-width:19rem">' +
                        '<div class="flex items-center justify-between px-2.5 py-1.5">' +
                            '<span class="text-[11px] font-bold uppercase tracking-wide t-muted">Notifikasi</span>' +
                            '<span class="chip chip-brand">3 baru</span>' +
                        '</div>' +
                        '<div class="menu-sep"></div>' +
                        '<button type="button" class="menu-item items-start" data-toast="Membuka PO-2026-0147">' +
                            '<span class="w-7 h-7 rounded-full grid place-items-center shrink-0" style="background:var(--warn-bg);color:var(--warn)">' + icon('receipt', 'w-3.5 h-3.5') + '</span>' +
                            '<span><span class="block font-semibold t-strong">PO menunggu approval</span><span class="block text-[11px] t-muted mt-0.5">PT Sinar Tekstil · Rp 42,8 jt</span></span>' +
                        '</button>' +
                        '<button type="button" class="menu-item items-start" data-toast="Membuka SPK-2026-0891">' +
                            '<span class="w-7 h-7 rounded-full grid place-items-center shrink-0" style="background:var(--info-bg);color:var(--info)">' + icon('scissors', 'w-3.5 h-3.5') + '</span>' +
                            '<span><span class="block font-semibold t-strong">Selisih kain terdeteksi</span><span class="block text-[11px] t-muted mt-0.5">SPK-2026-0891 · +2,4 m</span></span>' +
                        '</button>' +
                        '<button type="button" class="menu-item items-start" data-toast="Membuka daftar stok menipis">' +
                            '<span class="w-7 h-7 rounded-full grid place-items-center shrink-0" style="background:var(--bad-bg);color:var(--bad)">' + icon('alert-circle', 'w-3.5 h-3.5') + '</span>' +
                            '<span><span class="block font-semibold t-strong">2 item stok kritis</span><span class="block text-[11px] t-muted mt-0.5">Benang jahit & kancing</span></span>' +
                        '</button>' +
                        '<div class="menu-sep"></div>' +
                        '<button type="button" class="menu-item justify-center font-semibold" style="color:var(--brand)" data-toast="Membuka semua notifikasi">Lihat semua</button>' +
                    '</div>' +
                '</div>' +

                '<div class="relative">' +
                    '<button type="button" id="profileBtn" class="pill flex items-center gap-2 pl-1.5 pr-2.5 sm:pr-3 py-1.5" aria-haspopup="true" aria-expanded="false">' +
                        '<span class="avatar avatar-brand w-8 h-8">DI</span>' +
                        '<span class="hidden md:block text-left leading-tight">' +
                            '<span class="block text-[12px] font-bold t-strong">Pak Direksi</span>' +
                            '<span class="block text-[10px] t-muted">direksi@konveksi.id</span>' +
                        '</span>' +
                        icon('chevron-down', 'w-3.5 h-3.5 t-muted') +
                    '</button>' +
                    '<div id="profileMenu" class="menu" role="menu" aria-label="Menu akun">' +
                        '<div class="px-2.5 py-2">' +
                            '<p class="text-[12px] font-bold t-strong">Pak Direksi</p>' +
                            '<p class="text-[11px] t-muted">Peran: DIREKSI</p>' +
                        '</div>' +
                        '<div class="menu-sep"></div>' +
                        '<a class="menu-item" href="#" data-toast="Membuka profil">' + icon('users', 'w-4 h-4') + 'Profil saya</a>' +
                        '<a class="menu-item" href="#" data-toast="Membuka pengaturan akun">' + icon('settings', 'w-4 h-4') + 'Pengaturan</a>' +
                        '<a class="menu-item" href="#" data-toast="Membuka pusat bantuan">' + icon('info', 'w-4 h-4') + 'Bantuan</a>' +
                        '<button type="button" class="menu-item" data-motion-toggle aria-pressed="true">' + icon('sparkles', 'w-4 h-4') + 'Animasi</button>' +
                        '<div class="menu-sep"></div>' +
                        '<a class="menu-item" href="login.html" style="color:var(--bad)">' + icon('log-out', 'w-4 h-4') + 'Keluar</a>' +
                    '</div>' +
                '</div>' +
            '</div>';
    }

    /* ---------------- Overlays ---------------- */

    function dockHTML() {
        var primary = MODULES.filter(function (m) {
            return ['dashboard', 'presensi', 'payroll', 'inventori'].indexOf(m.key) !== -1;
        });

        var items = primary.map(function (m) {
            var active = m.key === page;
            return '<a href="' + m.href + '" class="dock-item' + (active ? ' active' : '') + '" aria-label="' + m.label + '"' +
                (active ? ' aria-current="page"' : '') + '>' +
                icon(m.icon) + '<span>' + m.label + '</span></a>';
        }).join('');

        var moreActive = primary.every(function (m) { return m.key !== page; });
        items += '<button type="button" class="dock-item' + (moreActive ? ' active' : '') + '" data-open-sheet="mobileMenu" aria-label="Menu modul lainnya" aria-haspopup="dialog">' +
            icon('menu') + '<span>Lainnya</span></button>';

        return '<nav class="dock no-print" aria-label="Navigasi seluler">' + items + '</nav>';
    }

    function sheetHTML() {
        var links = MODULES.map(function (m) {
            var active = m.key === page;
            return '<a href="' + m.href + '" class="sheet-link' + (active ? ' is-active' : '') + '"' +
                (active ? ' aria-current="page"' : '') + '>' +
                '<span class="sheet-icon">' + icon(m.icon) + '</span>' +
                '<span class="text-[12px] font-semibold t-strong">' + m.label + '</span></a>';
        }).join('');

        return '<div id="mobileMenu" class="sheet no-print" role="dialog" aria-modal="true" aria-label="Semua modul">' +
            '<div class="sheet-panel">' +
                '<div class="flex items-start justify-between gap-3 mb-4">' +
                    '<div><h2 class="display text-lg font-bold t-strong">Semua Modul</h2><p class="text-xs t-muted mt-0.5">Navigasi cepat Konveksi ERP</p></div>' +
                    '<button type="button" class="icon-btn" data-close-sheet aria-label="Tutup">' + icon('x') + '</button>' +
                '</div>' +
                '<div class="grid grid-cols-2 gap-2">' + links + '</div>' +
                '<div class="grid grid-cols-3 gap-2 mt-4">' +
                    '<button type="button" data-theme-toggle class="btn btn-soft btn-sm">Tema</button>' +
                    '<button type="button" data-motion-toggle class="btn btn-soft btn-sm">Animasi</button>' +
                    '<button type="button" data-open-modal="cmdModal" data-close-sheet class="btn btn-soft btn-sm">Cari</button>' +
                '</div>' +
                '<p class="text-[10px] t-muted mt-3">Prototipe · data dummy</p>' +
            '</div>' +
        '</div>';
    }

    function overlaysHTML() {
        var items = MODULES.map(function (m) {
            return '<a href="' + m.href + '" class="cmd-item menu-item" data-label="' + m.label.toLowerCase() + '">' +
                icon(m.icon, 'w-4 h-4') + m.label +
                icon('chevron-right', 'w-3.5 h-3.5 ml-auto t-muted') + '</a>';
        }).join('');

        return '' +
            '<div id="cmdModal" class="modal" role="dialog" aria-modal="true" aria-label="Pencarian cepat">' +
                '<div class="modal-panel" style="max-width:32rem;padding:1rem">' +
                    '<div class="flex items-center gap-2.5 px-3 py-2 rounded-2xl" style="background:var(--surface-2);border:1px solid var(--border)">' +
                        icon('search', 'w-4 h-4 t-muted') +
                        '<input id="cmdInput" type="text" class="flex-1 bg-transparent border-0 outline-none text-sm t-strong" placeholder="Cari modul, dokumen, pegawai…" autocomplete="off">' +
                        '<span class="kbd">Esc</span>' +
                    '</div>' +
                    '<div class="mt-2 max-h-[60vh] overflow-y-auto no-scrollbar" id="cmdList">' +
                        '<p class="px-3 py-2 text-[11px] font-bold uppercase tracking-wide t-muted">Navigasi</p>' +
                        items +
                    '</div>' +
                    '<p class="px-3 pt-2 pb-1 text-[11px] t-muted">Tekan Enter untuk membuka hasil pertama.</p>' +
                '</div>' +
            '</div>' +
            sheetHTML() +
            dockHTML() +
            '<div id="toastStack" class="fixed bottom-5 right-5 z-[90] flex flex-col items-end gap-2 no-print" aria-live="polite" aria-atomic="false"></div>';
    }

    /* ---------------- Theme ---------------- */

    function syncThemeButton() {
        var dark = root.classList.contains('dark');
        document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
            btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
        });
    }

    function toggleTheme() {
        var dark = !root.classList.contains('dark');
        root.classList.toggle('dark', dark);
        try {
            localStorage.setItem('konveksi-theme', dark ? 'dark' : 'light');
        } catch (e) { /* ignore */ }
        syncThemeButton();
        showToast(dark ? 'Mode gelap aktif' : 'Mode terang aktif');
    }

    /* ---------------- Toast ---------------- */

    function showToast(message, kind) {
        var stack = document.getElementById('toastStack');
        if (!stack) return;
        var el = document.createElement('div');
        el.className = 'toast';
        el.setAttribute('role', 'status');
        if (kind) el.setAttribute('data-kind', kind);
        el.innerHTML = '<span class="dot"></span><span>' + message + '</span>';
        stack.appendChild(el);
        window.setTimeout(function () {
            el.classList.add('out');
            window.setTimeout(function () { el.remove(); }, 220);
        }, 3200);
    }

    /* ---------------- Modal ---------------- */

    function openModal(id) {
        var modal = document.getElementById(id);
        if (!modal) return;
        modal.classList.add('open');
        document.body.classList.add('modal-open');
        var focusable = modal.querySelector('input, select, textarea, button');
        if (focusable) window.setTimeout(function () { focusable.focus(); }, 60);
    }

    function closeModal(modal) {
        if (!modal || typeof modal === 'string') {
            modal = document.getElementById(modal);
        }
        if (!modal) return;
        modal.classList.remove('open');
        if (!document.querySelector('.modal.open, .sheet.open')) {
            document.body.classList.remove('modal-open');
        }
    }

    /* ---------------- Sheet ---------------- */

    function openSheet(id) {
        var sheet = document.getElementById(id);
        if (!sheet) return;
        sheet.classList.add('open');
        document.body.classList.add('modal-open');
    }

    function closeSheet(sheet) {
        if (!sheet) return;
        sheet.classList.remove('open');
        if (!document.querySelector('.modal.open, .sheet.open')) {
            document.body.classList.remove('modal-open');
        }
    }

    /* ---------------- Tabs ---------------- */

    function activateTab(group, key) {
        document.querySelectorAll('[data-tabs="' + group + '"] [data-tab]').forEach(function (btn) {
            var on = btn.dataset.tab === key;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        document.querySelectorAll('[data-panel^="' + group + ':"]').forEach(function (panel) {
            var show = panel.dataset.panel === group + ':' + key;
            panel.hidden = !show;
            if (show && motionEnabled()) {
                panel.classList.remove('panel-anim');
                void panel.offsetWidth;
                panel.classList.add('panel-anim');
            }
        });

        window.setTimeout(markScrollableTables, 80);
    }

    function bindTabs() {
        document.querySelectorAll('[data-tabs]').forEach(function (bar) {
            var group = bar.dataset.tabs;
            bar.querySelectorAll('[data-tab]').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    activateTab(group, btn.dataset.tab);
                    try {
                        history.replaceState(null, '', '#' + btn.dataset.tab);
                    } catch (e) { /* file:// bisa menolak */ }
                });
            });

            var initial = (location.hash || '').replace('#', '');
            if (initial && bar.querySelector('[data-tab="' + initial + '"]')) {
                activateTab(group, initial);
            }
        });

        document.querySelectorAll('[data-goto-tab]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var parts = btn.dataset.gotoTab.split(':');
                var group = parts[0];
                var key = parts[1];
                activateTab(group, key);
                var target = document.querySelector('[data-tabs="' + group + '"]');
                if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });
    }

    /* ---------------- Table filter ---------------- */

    function bindFilters() {
        document.querySelectorAll('[data-filter]').forEach(function (input) {
            var target = document.querySelector(input.dataset.filter);
            if (!target) return;
            var rows = Array.prototype.slice.call(target.querySelectorAll('tbody tr'));
            input.addEventListener('input', function () {
                var q = input.value.trim().toLowerCase();
                rows.forEach(function (row) {
                    row.style.display = !q || row.innerText.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
                });
            });
        });
    }

    /* ---------------- Mobile table hints ---------------- */

    function markScrollableTables() {
        document.querySelectorAll('.table-wrap').forEach(function (wrap) {
            var prev = wrap.previousElementSibling;
            var hasHint = prev && prev.classList.contains('table-hint');
            var scrollable = wrap.scrollWidth - wrap.clientWidth > 4;

            if (scrollable && !hasHint) {
                var hint = document.createElement('p');
                hint.className = 'table-hint';
                hint.textContent = 'Geser ke samping untuk kolom lain →';
                wrap.parentNode.insertBefore(hint, wrap);
            } else if (!scrollable && hasHint) {
                prev.remove();
            }
        });
    }

    /* ---------------- Row selection ---------------- */

    function bindRowSelect() {
        document.querySelectorAll('table[data-select]').forEach(function (table) {
            var all = table.querySelector('[data-select-all]');
            var rows = Array.prototype.slice.call(table.querySelectorAll('[data-select-row]'));
            var counter = table.dataset.selectCount ? document.querySelector(table.dataset.selectCount) : null;

            function sync() {
                var picked = rows.filter(function (box) { return box.checked; }).length;
                rows.forEach(function (box) {
                    var tr = box.closest('tr');
                    if (tr) tr.classList.toggle('is-selected', box.checked);
                });
                if (counter) {
                    counter.textContent = picked + ' dipilih';
                    counter.classList.toggle('hidden', picked === 0);
                }
                if (all) {
                    all.checked = picked === rows.length && picked > 0;
                    all.indeterminate = picked > 0 && picked < rows.length;
                }
            }

            if (all) {
                all.addEventListener('change', function () {
                    rows.forEach(function (box) { box.checked = all.checked; });
                    sync();
                });
            }
            rows.forEach(function (box) { box.addEventListener('change', sync); });
            sync();
        });
    }

    /* ---------------- Motion ---------------- */

    function motionEnabled() {
        return root.classList.contains('motion');
    }

    function updateMotionButtons() {
        var on = motionEnabled();
        document.querySelectorAll('[data-motion-toggle]').forEach(function (btn) {
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }

    function toggleMotion() {
        var on = !motionEnabled();
        root.classList.toggle('motion', on);
        try {
            localStorage.setItem('konveksi-motion', on ? 'on' : 'off');
        } catch (e) { /* ignore */ }
        updateMotionButtons();
        if (on) {
            setupChart();
            setupReveal();
            setupCounters();
            setupProgress();
        }
        showToast(on ? 'Animasi aktif' : 'Animasi nonaktif');
    }

    function setupReveal() {
        if (!motionEnabled() || !('IntersectionObserver' in window)) return;

        var cards = Array.prototype.slice.call(document.querySelectorAll('main .card, main .card-brand'));
        if (!cards.length) return;

        cards.forEach(function (el) {
            el.classList.add('reveal');
            var siblings = Array.prototype.filter.call(el.parentElement.children, function (child) {
                return child.classList && child.classList.contains('reveal');
            });
            var index = siblings.indexOf(el);
            var delay = Math.min(Math.max(index, 0), 6) * 45;
            el.style.transitionDelay = delay + 'ms';
            el.dataset.revealDelay = delay;
        });

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var el = entry.target;
                var delay = parseInt(el.dataset.revealDelay || '0', 10);
                el.classList.add('reveal-in');
                io.unobserve(el);
                window.setTimeout(function () {
                    el.classList.remove('reveal', 'reveal-in');
                    el.style.transitionDelay = '';
                    delete el.dataset.revealDelay;
                }, 700 + delay);
            });
        }, { threshold: 0.06, rootMargin: '0px 0px -10px 0px' });

        cards.forEach(function (el) { io.observe(el); });
    }

    function setupCounters() {
        var counters = document.querySelectorAll('[data-count]');
        if (!counters.length || !motionEnabled()) return;

        function render(el, value) {
            var raw = String(el.dataset.count);
            var decimals = el.dataset.decimals !== undefined
                ? parseInt(el.dataset.decimals, 10)
                : (raw.indexOf(',') !== -1 ? 1 : 0);
            var text = value.toLocaleString('id-ID', {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            });
            el.textContent = (el.dataset.prefix || '') + text + (el.dataset.suffix || '');
        }

        function run(el) {
            var target = parseFloat(String(el.dataset.count).replace(',', '.'));
            if (isNaN(target)) return;
            var duration = 950;
            var start = null;

            function frame(now) {
                if (start === null) start = now;
                var step = Math.min(1, (now - start) / duration);
                var eased = 1 - Math.pow(1 - step, 3);
                render(el, target * eased);
                if (step < 1) requestAnimationFrame(frame);
            }

            render(el, 0);
            requestAnimationFrame(frame);
        }

        if (!('IntersectionObserver' in window)) {
            counters.forEach(run);
            return;
        }

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                io.unobserve(entry.target);
                run(entry.target);
            });
        }, { threshold: 0.4 });

        counters.forEach(function (el) {
            render(el, 0);
            io.observe(el);
        });
    }

    function setupProgress() {
        if (!motionEnabled()) return;

        var bars = document.querySelectorAll('.progress > i');
        if (!bars.length) return;

        function run(bar) {
            var target = bar.dataset.target || '0%';
            bar.style.width = '0%';
            requestAnimationFrame(function () {
                requestAnimationFrame(function () { bar.style.width = target; });
            });
        }

        bars.forEach(function (bar) {
            bar.dataset.target = bar.style.width || '0%';
            bar.style.width = '0%';
        });

        if (!('IntersectionObserver' in window)) {
            bars.forEach(run);
            return;
        }

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                io.unobserve(entry.target);
                run(entry.target);
            });
        }, { threshold: 0.3 });

        bars.forEach(function (bar) { io.observe(bar); });
    }

    function setupChart() {
        if (!motionEnabled()) return;
        document.querySelectorAll('.chart-col').forEach(function (col, index) {
            col.style.setProperty('--bar-delay', index * 55 + 'ms');
        });
    }

    function setupMotion() {
        setupChart();
        setupReveal();
        setupCounters();
        setupProgress();
    }

    /* ---------------- Mount ---------------- */

    function mount() {
        var topbar = document.getElementById('topbar');
        if (topbar) topbar.innerHTML = headerHTML();

        var rail = document.getElementById('rail');
        if (rail) {
            rail.innerHTML = '' +
                '<div class="pill p-1.5 hidden md:flex md:flex-col gap-1.5">' +
                    '<button type="button" data-theme-toggle class="nav-item rail-link" data-label="Mode gelap / terang" aria-label="Ganti tema">' +
                        icon('sun', 'nav-icon w-4 h-4 theme-icon-sun') +
                        icon('moon', 'nav-icon w-4 h-4 theme-icon-moon') +
                        '<span class="md:hidden text-[11px] font-medium">Tema</span>' +
                    '</button>' +
                    '<button type="button" data-motion-toggle class="nav-item rail-link" data-label="Animasi" aria-label="Animasi" aria-pressed="true">' +
                        icon('sparkles', 'nav-icon w-4 h-4') +
                        '<span class="md:hidden text-[11px] font-medium">Animasi</span>' +
                    '</button>' +
                    '<button type="button" data-open-modal="cmdModal" class="nav-item rail-link" data-label="Pencarian cepat" aria-label="Pencarian cepat">' +
                        icon('command', 'nav-icon w-4 h-4') +
                        '<span class="md:hidden text-[11px] font-medium">Cari</span>' +
                    '</button>' +
                '</div>' +
                '<nav class="pill p-1.5 w-full md:w-auto flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible no-scrollbar" aria-label="Navigasi modul">' +
                    railNav() +
                '</nav>' +
                '<div class="pill p-1.5 hidden md:flex md:flex-col gap-1.5">' +
                    '<button type="button" class="nav-item rail-link" data-label="Pengaturan" aria-label="Pengaturan" data-toast="Membuka pengaturan sistem">' +
                        icon('settings', 'nav-icon w-4 h-4') +
                        '<span class="md:hidden text-[11px] font-medium">Setelan</span>' +
                    '</button>' +
                    '<a href="login.html" class="nav-item rail-link" data-label="Keluar" aria-label="Keluar" style="color:var(--bad)">' +
                        icon('log-out', 'nav-icon w-4 h-4') +
                        '<span class="md:hidden text-[11px] font-medium">Keluar</span>' +
                    '</a>' +
                '</div>';
        }

        document.body.insertAdjacentHTML('beforeend', overlaysHTML());

        if (document.querySelector('.dock')) {
            document.body.classList.add('has-dock');
        }

        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }

        syncThemeButton();
        updateMotionButtons();
        bindTabs();
        bindFilters();
        bindRowSelect();
        setupMotion();
        window.setTimeout(markScrollableTables, 160);
        window.addEventListener('resize', function () {
            window.setTimeout(markScrollableTables, 120);
        });

        /* Delegated actions */
        document.addEventListener('click', function (e) {
            var toastEl = e.target.closest('[data-toast]');
            if (toastEl) {
                if (toastEl.tagName === 'A') e.preventDefault();
                showToast(toastEl.dataset.toast, toastEl.dataset.toastKind);
                var menu = toastEl.closest('.menu');
                if (menu) menu.classList.remove('open');
                if (toastEl.hasAttribute('data-close-modal')) {
                    closeModal(toastEl.closest('.modal'));
                }
                return;
            }

            var opener = e.target.closest('[data-open-modal]');
            if (opener) {
                if (opener.hasAttribute('data-close-sheet')) {
                    closeSheet(opener.closest('.sheet'));
                }
                openModal(opener.dataset.openModal);
                return;
            }

            var sheetOpener = e.target.closest('[data-open-sheet]');
            if (sheetOpener) {
                openSheet(sheetOpener.dataset.openSheet);
                return;
            }

            var sheetCloser = e.target.closest('[data-close-sheet]');
            if (sheetCloser) {
                closeSheet(sheetCloser.closest('.sheet'));
                if (!sheetCloser.hasAttribute('data-open-modal')) return;
            }

            if (e.target.classList && e.target.classList.contains('sheet')) {
                closeSheet(e.target);
                return;
            }

            var closer = e.target.closest('[data-close-modal]');
            if (closer) {
                closeModal(closer.closest('.modal'));
                return;
            }

            if (e.target.classList && e.target.classList.contains('modal')) {
                closeModal(e.target);
                return;
            }

            if (e.target.closest('[data-theme-toggle]')) {
                toggleTheme();
                return;
            }

            if (e.target.closest('[data-motion-toggle]')) {
                toggleMotion();
                document.querySelectorAll('.menu.open').forEach(function (m) { m.classList.remove('open'); });
                return;
            }

            if (e.target.closest('[data-print]')) {
                window.print();
                return;
            }

            if (e.target.closest('#notifBtn')) {
                var nm = document.getElementById('notifMenu');
                document.getElementById('profileMenu').classList.remove('open');
                nm.classList.toggle('open');
                document.getElementById('notifBtn').setAttribute('aria-expanded', nm.classList.contains('open') ? 'true' : 'false');
                return;
            }

            if (e.target.closest('#profileBtn')) {
                var pm = document.getElementById('profileMenu');
                document.getElementById('notifMenu').classList.remove('open');
                pm.classList.toggle('open');
                document.getElementById('profileBtn').setAttribute('aria-expanded', pm.classList.contains('open') ? 'true' : 'false');
                return;
            }

            if (!e.target.closest('.menu') && !e.target.closest('#profileBtn') && !e.target.closest('#notifBtn')) {
                document.querySelectorAll('.menu.open').forEach(function (m) { m.classList.remove('open'); });
            }
        });

        document.addEventListener('keydown', function (e) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                openModal('cmdModal');
                return;
            }
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal.open').forEach(closeModal);
                document.querySelectorAll('.sheet.open').forEach(closeSheet);
                document.querySelectorAll('.menu.open').forEach(function (m) { m.classList.remove('open'); });
            }
        });

        var cmdInput = document.getElementById('cmdInput');
        if (cmdInput) {
            cmdInput.addEventListener('input', function () {
                var q = cmdInput.value.toLowerCase();
                document.querySelectorAll('.cmd-item').forEach(function (item) {
                    item.style.display = item.dataset.label.indexOf(q) !== -1 ? '' : 'none';
                });
            });
            cmdInput.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    var first = Array.prototype.find.call(document.querySelectorAll('.cmd-item'), function (el) {
                        return el.style.display !== 'none';
                    });
                    if (first) window.location.href = first.getAttribute('href');
                }
            });
        }

        var activeNav = document.querySelector('.nav-item.active');
        if (activeNav) {
            activeNav.setAttribute('aria-current', 'page');
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }

    /* Ekspor helper untuk pemakaian inline di halaman */
    window.showToast = showToast;
    window.openModal = openModal;
    window.closeModal = closeModal;
})();
