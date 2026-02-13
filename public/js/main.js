/* ╔══════════════════════════════════════════════════════════╗
   ║  InventiSync — Client-Side Engine                      ║
   ║  Animations, Interactions, Theme, Toast System         ║
   ╚══════════════════════════════════════════════════════════╝ */

document.addEventListener('DOMContentLoaded', () => {
    // ═══ THEME PERSISTENCE ═══
    const themeBtn = document.querySelector('#themeToggle');
    const body = document.body;
    const themeIcon = document.querySelector('#theme-icon');
    const themeText = document.querySelector('#theme-text');

    const applyTheme = (theme) => {
        if (theme === 'light') {
            body.classList.add('light-mode');
            if (themeIcon) themeIcon.setAttribute('data-lucide', 'sun');
            if (themeText) themeText.textContent = 'Light';
        } else {
            body.classList.remove('light-mode');
            if (themeIcon) themeIcon.setAttribute('data-lucide', 'moon');
            if (themeText) themeText.textContent = 'Dark';
        }
        lucide.createIcons();
    };

    // Load saved theme
    applyTheme(localStorage.getItem('theme') || 'dark');

    const toggleThemeFn = () => {
        const isLight = body.classList.toggle('light-mode');
        const newTheme = isLight ? 'light' : 'dark';
        localStorage.setItem('theme', newTheme);
        applyTheme(newTheme);
    };

    if (themeBtn) themeBtn.addEventListener('click', toggleThemeFn);

    const sidebarThemeBtn = document.getElementById('themeToggleSidebar');
    if (sidebarThemeBtn) sidebarThemeBtn.addEventListener('click', toggleThemeFn);

    // ═══ SIDEBAR TOGGLE ═══
    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle) {
        // Load saved state
        if (localStorage.getItem('sidebarCollapsed') === 'true') {
            body.classList.add('sidebar-collapsed');
        }

        sidebarToggle.addEventListener('click', () => {
            body.classList.toggle('sidebar-collapsed');
            localStorage.setItem('sidebarCollapsed', body.classList.contains('sidebar-collapsed'));

            // Rotate toggle icon
            const icon = sidebarToggle.querySelector('.toggle-icon');
            if (icon) {
                gsap.to(icon, {
                    rotation: body.classList.contains('sidebar-collapsed') ? 180 : 0,
                    duration: 0.4,
                    ease: 'power2.inOut'
                });
            }
        });
    }

    // ═══ KPI COUNTER ANIMATION ═══
    const counters = document.querySelectorAll('.counter');
    const animateCounter = (el) => {
        const target = parseInt(el.getAttribute('data-target')) || 0;
        const duration = 1500;
        const start = performance.now();
        const initial = 0;

        const update = (now) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(initial + (target - initial) * eased);
            el.textContent = current.toLocaleString();
            if (progress < 1) requestAnimationFrame(update);
        };

        requestAnimationFrame(update);
    };

    // Intersection Observer for counters
    if (counters.length > 0) {
        const counterObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    counterObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.3 });

        counters.forEach(c => counterObserver.observe(c));
    }

    // ═══ FADE-UP ANIMATIONS ═══
    if (typeof gsap !== 'undefined') {
        const fadeElements = document.querySelectorAll('[data-animate="fade-up"]');
        if (fadeElements.length > 0) {
            gsap.from(fadeElements, {
                opacity: 0,
                y: 30,
                duration: 0.8,
                stagger: 0.1,
                ease: 'power3.out',
                delay: 0.2
            });
        }
    } else {
        // Fallback if GSAP fails to load
        document.querySelectorAll('[data-animate="fade-up"]').forEach(el => {
            el.style.opacity = 1;
            el.style.transform = 'none';
        });
    }

    // Safety net: Force visibility after 1s
    setTimeout(() => {
        document.querySelectorAll('[data-animate="fade-up"]').forEach(el => {
            el.style.opacity = 1;
        });
    }, 1000);

    // ═══ LUCIDE ICONS REFRESH ═══
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
});

// ═══ TOAST NOTIFICATION SYSTEM ═══
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed; top: 2rem; left: 50%; transform: translateX(-50%);
        padding: 0.85rem 2rem; border-radius: 50px;
        background: ${type === 'success' ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)'};
        color: white; font-weight: 700; z-index: 10000; font-size: 0.9rem;
        box-shadow: 0 15px 40px ${type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'};
        border: 1px solid rgba(255,255,255,0.2);
        backdrop-filter: blur(10px);
        font-family: 'Inter', sans-serif;
    `;
    const icon = type === 'success' ? 'check-circle' : 'alert-circle';
    toast.innerHTML = `<div style="display: flex; align-items: center; gap: 10px;"><i data-lucide="${icon}" style="width:18px;height:18px;"></i> ${message}</div>`;
    document.body.appendChild(toast);

    if (typeof lucide !== 'undefined') lucide.createIcons();

    if (typeof gsap !== 'undefined') {
        gsap.from(toast, { y: -50, opacity: 0, duration: 0.5, ease: 'back.out(1.7)' });
        gsap.to(toast, { y: -50, opacity: 0, duration: 0.4, delay: 3.5, onComplete: () => toast.remove() });
    } else {
        setTimeout(() => toast.remove(), 4000);
    }
}

// ═══ GLOBAL SYNC ═══
async function triggerSync() {
    try {
        const res = await fetch('/sync');
        const result = await res.json();
        showToast(result.message, result.success ? 'success' : 'error');
    } catch (err) {
        showToast('Sync failed. Check connection.', 'error');
    }
}
