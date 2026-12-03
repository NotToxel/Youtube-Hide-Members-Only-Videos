// ==UserScript==
// @name         Hide Members Videos & Playables
// @namespace    http://tampermonkey.net/
// @version      2.1
// @description  Hides YouTube members-only/first videos and Playables shelves across modern layouts
// @author       Caleb Lim
// @match        https://www.youtube.com/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // Selectors for video cards/containers
    const VIDEO_SELECTORS = [
        'ytd-rich-item-renderer',
        'ytd-video-renderer',
        'ytd-grid-video-renderer',
        'yt-lockup-view-model',
        'ytd-compact-video-renderer',
        'yt-compact-lockup-view-model'
    ].join(', ');

    // Selectors specifically used by YouTube to render the Playables shelf and cards
    const PLAYABLES_SELECTORS = [
        'ytd-rich-section-renderer:has(a[href*="/playables"])',
        'ytd-rich-section-renderer:has([title*="Playables"])',
        'ytd-rich-item-renderer:has(a[href*="/playables"])',
        'ytd-reel-shelf-renderer:has(a[href*="/playables"])',
        'yt-lockup-view-model:has(a[href*="/playables"])'
    ].join(', ');

    const TARGET_REGEX = /\bmembers\s*(only|first)\b/i;

    function isMembersVideo(container) {
        // Check visible text
        if (TARGET_REGEX.test(container.textContent || '')) {
            return true;
        }

        // Check aria-labels and badge components
        const labeledElements = container.querySelectorAll('[aria-label], yt-badge-view-model, .badge-shape-wiz');
        for (let i = 0; i < labeledElements.length; i++) {
            const el = labeledElements[i];
            const aria = el.getAttribute('aria-label') || '';
            const text = el.textContent || '';
            if (TARGET_REGEX.test(aria) || TARGET_REGEX.test(text)) {
                return true;
            }
        }

        return false;
    }

    function removePlayables() {
        // Modern browsers support :has(), but fall back to link scans if unsupported
        try {
            const shelves = document.querySelectorAll(PLAYABLES_SELECTORS);
            shelves.forEach(el => el.style.setProperty('display', 'none', 'important'));
        } catch (e) {
            // Fallback for older browsers lacking full :has() selector support
            const playableLinks = document.querySelectorAll('a[href*="/playables"]');
            playableLinks.forEach(link => {
                const section = link.closest('ytd-rich-section-renderer, ytd-rich-item-renderer, ytd-reel-shelf-renderer');
                if (section) {
                    section.style.setProperty('display', 'none', 'important');
                }
            });
        }
    }

    function processVideos() {
        // 1. Remove Playables
        removePlayables();

        // 2. Hide Members-Only / Members-First Videos
        const containers = document.querySelectorAll(VIDEO_SELECTORS);
        for (let i = 0; i < containers.length; i++) {
            const item = containers[i];
            if (isMembersVideo(item)) {
                item.style.setProperty('display', 'none', 'important');
            }
        }
    }

    let rafId;
    const scheduleRun = () => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(processVideos);
    };

    const observer = new MutationObserver(scheduleRun);
    observer.observe(document.body, { childList: true, subtree: true });

    // Handle initial load and single-page navigation
    scheduleRun();
    window.addEventListener('load', scheduleRun);
    window.addEventListener('yt-navigate-finish', scheduleRun);
})();
