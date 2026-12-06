(function () {
  'use strict';

  // Only adapts the page's emphasis. It never forwards visitors or hides options.
  function detectPlatform(device) {
    var userAgent = device.userAgent || '';
    var platform = device.platform || '';
    var touchPoints = Number(device.maxTouchPoints) || 0;
    if (/iPhone|iPad|iPod/i.test(userAgent) || (/Mac/i.test(platform) && touchPoints > 1)) {
      return 'ios';
    }
    if (/Android/i.test(userAgent)) {
      return 'android';
    }
    return 'desktop';
  }

  var platform = detectPlatform(navigator);
  document.body.setAttribute('data-platform', platform);
  var note = document.getElementById('device-note');
  if (note) {
    note.textContent = {
      android: 'On Android? Get Funny Room from Google Play.',
      ios: 'On iPhone or iPad? This version is not available yet.',
      desktop: 'For Android phones and tablets · Google Play'
    }[platform];
  }

  var share = document.getElementById('share-download');
  var shareFeedback = document.getElementById('share-feedback');
  var webShare = typeof navigator.share === 'function';
  var clipboard = navigator.clipboard && typeof navigator.clipboard.writeText === 'function';
  if (share && shareFeedback && (webShare || clipboard)) {
    share.hidden = false;
    share.addEventListener('click', async function () {
      var canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) return;
      var url = canonical.href + '#download';
      shareFeedback.textContent = '';
      try {
        if (webShare) await navigator.share({ title: 'Funny Room · Download the app', url: url });
        else {
          await navigator.clipboard.writeText(url);
          shareFeedback.textContent = 'Download link copied.';
        }
      } catch (error) {
        if (error.name !== 'AbortError') shareFeedback.textContent = 'Could not share. Use your browser’s Share option.';
      }
    });
  }
}());
