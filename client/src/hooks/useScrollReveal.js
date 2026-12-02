import { useEffect } from 'react';

/**
 * Shared scroll-reveal hook.
 * Observes elements with .reveal, .reveal-left, .reveal-right, .reveal-scale
 * and adds the .revealed class when they enter the viewport. Also watches DOM
 * mutations so asynchronously mounted elements are observed and revealed.
 */
const SELECTOR = '.reveal, .reveal-left, .reveal-right, .reveal-scale';

const useScrollReveal = () => {
    useEffect(() => {
        const markVisibleImmediately = (el) => {
            const rect = el.getBoundingClientRect();
            const viewH = window.innerHeight || document.documentElement.clientHeight;
            if (rect.top < viewH + 40) {
                el.classList.add('revealed');
                return true;
            }
            return false;
        };

        const obs = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('revealed');
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
        );

        const observeElement = (el) => {
            if (!el || el.classList.contains('revealed')) return;
            if (!markVisibleImmediately(el)) {
                obs.observe(el);
            }
        };

        document.querySelectorAll(SELECTOR).forEach(observeElement);

        const mut = new MutationObserver((mutations) => {
            for (const m of mutations) {
                for (const node of m.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    if (node.matches && node.matches(SELECTOR)) {
                        observeElement(node);
                    }
                    if (node.querySelectorAll) {
                        node.querySelectorAll(SELECTOR).forEach(observeElement);
                    }
                }
            }
        });

        mut.observe(document.body, { childList: true, subtree: true });

        return () => {
            obs.disconnect();
            mut.disconnect();
        };
    }, []);
};

export default useScrollReveal;
