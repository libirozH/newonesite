// Small bits of interactivity for the portfolio (e.g. click-to-load reel) go here.

// ---------- Hide the menu while the welcome screen is showing ----------
// The welcome screen already has its own yellow buttons, so the top menu
// only slides in once you scroll past it.
{
  const hero = document.querySelector('.hero');
  const menu = document.querySelector('.site-header');

  // An "observer" watches the welcome screen and tells us when it's on screen or not
  const watcher = new IntersectionObserver(function (entries) {
    const heroIsShowing = entries[0].isIntersecting;
    menu.classList.toggle('menu-hidden', heroIsShowing);
  }, { threshold: 0.15 }); // "showing" = at least 15% of it is visible

  watcher.observe(hero);
}

// ---------- Click-to-play YouTube videos ----------
// The page first shows only a small preview picture. The real YouTube player
// (which is big and slow) only loads when someone clicks it.
// To add a video: give a box  class="video" data-youtube="VIDEO-ID"  (see index.html).
{
  const videoBoxes = document.querySelectorAll('.video[data-youtube]');

  videoBoxes.forEach(function (box) {
    const button = box.querySelector('.video-play');

    button.addEventListener('click', function () {
      const id = box.dataset.youtube;
      const player = document.createElement('iframe');
      // "youtube-nocookie" is YouTube's more private version: no tracking until you press play
      player.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      player.title = 'YouTube video player';
      player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      player.allowFullscreen = true;
      // YouTube needs to know which website the video is on, or it may refuse to play
      player.referrerPolicy = 'strict-origin-when-cross-origin';
      box.replaceChildren(player); // swap the preview picture for the real player
    });
  });
}

// ---------- Short looping videos ----------
// Videos marked  data-autoloop  start playing (silently, on repeat) when you scroll to them,
// and pause when you scroll away, so they don't use up phone data or battery for nothing.
// If someone has "reduce motion" turned on in their settings, nothing plays by itself:
// they can press play when they want.
{
  const loops = document.querySelectorAll('video[data-autoloop]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!reduceMotion) {
    const loopWatcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.play().catch(function () {}); // ignore if the browser says no
        } else {
          entry.target.pause();
        }
      });
    }, { threshold: 0.5 }); // "on screen" = at least half of the video is visible

    loops.forEach(function (video) {
      loopWatcher.observe(video);
    });
  }
}

// ---------- Before / after slider ----------
// When you drag (or use the arrow keys), we move the line by changing --pos,
// which the CSS uses to decide how much of the "before" picture to show.
{
  document.querySelectorAll('.compare').forEach(function (box) {
    const slider = box.querySelector('.compare-range');
    slider.addEventListener('input', function () {
      box.style.setProperty('--pos', slider.value + '%');
    });
  });
}
