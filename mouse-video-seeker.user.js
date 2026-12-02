// ==UserScript==
// @name         Mouse Side-Button Video Seeker
// @namespace    https://github.com/KULLANICI_ADIN/mouse-button-video-seeker
// @version      1.5.0
// @description  Seek HTML5 videos with mouse back/forward buttons while preventing accidental browser navigation in video contexts and fullscreen.
// @match        *://*/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  const CONFIG = {
    seekSeconds: 10,
    seekSecondsCtrl: 30,
    minDurationSec: 60,
    minWidthPx: 200,
    minHeightPx: 100,
    stickyMs: 60000,
    seekInFullscreen: true,
    pendingWindowMs: 3000,
    toastDurationMs: 700
  };

  const BACK_BUTTON = 3;
  const FORWARD_BUTTON = 4;

  let lastVideo = null;
  let lastUsedAt = 0;
  let pendingTarget = null;
  let pendingTime = 0;
  let activePointerSeek = false;
  let toastEl = null;
  let toastTimer = null;

  const blockedUntil = {
    [BACK_BUTTON]: 0,
    [FORWARD_BUTTON]: 0
  };

  function isFullscreen() {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      return true;
    }
    return (
      window.innerWidth >= screen.width * 0.98 &&
      window.innerHeight >= screen.height * 0.9
    );
  }

  function hasAnyVideo() {
    return Boolean(document.querySelector('video'));
  }

  function isRecentlyUsed() {
    return Date.now() - lastUsedAt < CONFIG.stickyMs;
  }

  function isVisibleSized(video) {
    const rect = video.getBoundingClientRect();
    if (rect.width < CONFIG.minWidthPx || rect.height < CONFIG.minHeightPx) {
      return false;
    }
    const style = getComputedStyle(video);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function getArea(video) {
    const rect = video.getBoundingClientRect();
    return rect.width * rect.height;
  }

  function findTargetVideo() {
    const candidates = [...document.querySelectorAll('video')].filter((video) => {
      if (!isVisibleSized(video)) return false;
      if (
        Number.isFinite(video.duration) &&
        video.duration > 0 &&
        video.duration < CONFIG.minDurationSec
      ) {
        return false;
      }
      return true;
    });

    if (candidates.length > 0) {
      const playing = candidates.filter((video) => !video.paused && !video.ended);
      const pool = playing.length > 0 ? playing : candidates;
      if (lastVideo && pool.includes(lastVideo)) {
        return lastVideo;
      }
      return pool.sort((a, b) => getArea(b) - getArea(a))[0];
    }

    if (lastVideo && isRecentlyUsed()) {
      if (lastVideo.isConnected) {
        return lastVideo;
      }
      const fallback = [...document.querySelectorAll('video')].sort(
        (a, b) => getArea(b) - getArea(a)
      )[0];
      if (fallback) return fallback;
    }

    return null;
  }

  function showToast(text) {
    try {
      const fsElement = document.fullscreenElement;
      if (fsElement && fsElement.tagName === 'VIDEO') return;

      const parent = fsElement || document.body || document.documentElement;
      if (!parent) return;

      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.style.cssText =
          'position:fixed;top:12%;left:50%;transform:translateX(-50%);' +
          'padding:8px 16px;background:rgba(0,0,0,.78);color:#fff;' +
          'font:600 18px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;' +
          'border-radius:8px;z-index:2147483647;pointer-events:none;transition:opacity .2s;';
      }

      if (toastEl.parentNode !== parent) {
        parent.appendChild(toastEl);
      }

      toastEl.textContent = text;
      toastEl.style.opacity = '1';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toastEl.style.opacity = '0';
      }, CONFIG.toastDurationMs);
    } catch {
      // Ignore overlay errors on restricted elements
    }
  }

  function seekVideo(video, button, withCtrl) {
    const step = withCtrl ? CONFIG.seekSecondsCtrl : CONFIG.seekSeconds;
    const direction = button === BACK_BUTTON ? -1 : 1;
    const now = Date.now();

    lastVideo = video;
    lastUsedAt = now;

    try {
      let baseTime = video.currentTime;
      if (pendingTarget !== null && now - pendingTime < CONFIG.pendingWindowMs) {
        baseTime = pendingTarget;
      }
      if (!Number.isFinite(baseTime)) {
        baseTime = pendingTarget || 0;
      }

      const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
      const targetTime = Math.min(Math.max(0, baseTime + direction * step), duration - 0.1);

      video.currentTime = targetTime;
      pendingTarget = targetTime;
      pendingTime = now;

      const sign = direction < 0 ? '⏪ -' : '⏩ +';
      showToast(`${sign}${step}s`);
    } catch {
      // Ignore seek errors when media metadata is not ready
    }
  }

  function isSideButton(event) {
    return event.button === BACK_BUTTON || event.button === FORWARD_BUTTON;
  }

  function shouldBlockNavigation(event) {
    if (isFullscreen()) return true;
    if (event.shiftKey) return false;
    return hasAnyVideo() || isRecentlyUsed();
  }

  function handleMouseEvent(event) {
    if (!isSideButton(event)) return;

    const isDown = event.type === 'pointerdown' || event.type === 'mousedown';
    const now = Date.now();

    if (!shouldBlockNavigation(event) && now >= blockedUntil[event.button]) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();

    if (isDown) {
      blockedUntil[event.button] = now + 2000;

      const shouldTriggerSeek =
        event.type === 'pointerdown' || (event.type === 'mousedown' && !activePointerSeek);

      if (event.type === 'pointerdown') {
        activePointerSeek = true;
      }

      if (shouldTriggerSeek && (!isFullscreen() || CONFIG.seekInFullscreen)) {
        const video = findTargetVideo();
        if (video) {
          seekVideo(video, event.button, event.ctrlKey);
        }
      }
    } else {
      blockedUntil[event.button] = now + 500;
      if (event.type === 'mouseup' || event.type === 'pointerup') {
        activePointerSeek = false;
      }
    }
  }

  const listenerOptions = { capture: true, passive: false };
  const eventTypes = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'auxclick', 'click'];

  eventTypes.forEach((type) => {
    window.addEventListener(type, handleMouseEvent, listenerOptions);
    document.addEventListener(type, handleMouseEvent, listenerOptions);
  });
})();
