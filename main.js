// Small bits of interactivity for the portfolio (e.g. click-to-load reel) go here.

// ---------- Hide the menu while the welcome screen is showing ----------
// The welcome screen already has its own yellow buttons, so the top menu
// (and the "Back to the top" tree in the corner) only appear once you scroll past it.
{
  const hero = document.querySelector('.hero');
  const menu = document.querySelector('.site-header');
  const backToTop = document.querySelector('.back-to-top');

  // An "observer" watches the welcome screen and tells us when it's on screen or not
  const watcher = new IntersectionObserver(function (entries) {
    const heroIsShowing = entries[0].isIntersecting;
    menu.classList.toggle('menu-hidden', heroIsShowing);
    backToTop.classList.toggle('is-hidden', heroIsShowing); // the corner tree hides too
  }, { threshold: 0.15 }); // "showing" = at least 15% of it is visible

  watcher.observe(hero);
}

// ---------- Click-to-play YouTube videos ----------
// The page first shows only a small preview picture. The real YouTube player
// (which is big and slow) only loads when someone clicks the picture or the ► button.
// After that, the round button pauses and plays the YouTube video, like on the loop.
// To add a video: copy the Shmil <figure> in index.html and change the video ID.
const YOUTUBE_SITE = 'https://www.youtube-nocookie.com'; // YouTube's more private version

// Makes a YouTube player (an "iframe": a little window showing another website)
function makeYouTubePlayer(id) {
  const player = document.createElement('iframe');
  // enablejsapi=1 lets our buttons talk to the player (pause / play)
  let address = YOUTUBE_SITE + '/embed/' + id + '?autoplay=1&rel=0&enablejsapi=1';
  if (location.origin.startsWith('http')) address += '&origin=' + encodeURIComponent(location.origin);
  player.src = address;
  player.title = 'YouTube video player';
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  player.allowFullscreen = true;
  // YouTube needs to know which website the video is on, or it may refuse to play
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  return player;
}

// Sends a command ("pauseVideo" or "playVideo") to a YouTube player
function tellYouTube(player, command) {
  player.contentWindow.postMessage(JSON.stringify({ event: 'command', func: command, args: [] }), '*');
}

{
  document.querySelectorAll('.video[data-youtube]').forEach(function (box) {
    const id = box.dataset.youtube;
    const figure = box.closest('figure');
    const toggle = figure.querySelector('.video-toggle');
    const name = toggle.getAttribute('aria-label').replace('Play video: ', '');
    let player = null;
    let playing = false;

    function updateButton() {
      toggle.textContent = playing ? '❚❚' : '►';
      toggle.setAttribute('aria-label', (playing ? 'Pause video: ' : 'Play video: ') + name);
    }

    function loadPlayer() {
      player = makeYouTubePlayer(id);
      // Once the player has loaded, ask it to tell us when it plays or pauses
      player.addEventListener('load', function () {
        player.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: id }), '*');
      });
      box.replaceChildren(player); // swap the preview picture for the real player
      playing = true;
      updateButton();
    }

    // YouTube sends messages when the video plays (state 1), pauses (2) or ends (0)
    window.addEventListener('message', function (event) {
      if (!player || event.origin !== YOUTUBE_SITE || event.source !== player.contentWindow) return;
      let data;
      try { data = JSON.parse(event.data); } catch (error) { return; }
      const state = data.info && data.info.playerState;
      if (state === 1) { playing = true; updateButton(); }
      if (state === 2 || state === 0) { playing = false; updateButton(); }
    });

    box.querySelector('.video-play').addEventListener('click', loadPlayer);

    toggle.addEventListener('click', function () {
      if (!player) return loadPlayer();
      tellYouTube(player, playing ? 'pauseVideo' : 'playVideo');
      playing = !playing;
      updateButton();
    });

    // Lets the "see big" button pause this small player first
    figure.pauseSmallVideo = function () {
      if (player && playing) {
        tellYouTube(player, 'pauseVideo');
        playing = false;
        updateButton();
      }
    };
  });
}

// ---------- Short looping videos ----------
// Videos marked  data-autoloop  start playing (silently, on repeat) when you scroll to them,
// and pause when you scroll away, so they don't use up phone data or battery for nothing.
// If someone has "reduce motion" turned on in their settings, nothing plays by itself:
// they can press play when they want.
// The round ❚❚/► button pauses and plays. If you pause it, it stays paused.
{
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('video[data-autoloop]').forEach(function (video) {
    const toggle = video.closest('figure').querySelector('.video-toggle');
    let pausedByVisitor = false;

    // Keep the button's picture and label in step with the video
    function updateButton() {
      const playing = !video.paused;
      toggle.textContent = playing ? '❚❚' : '►'; // plain symbols, so phones don't swap them for emoji
      toggle.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
    }
    video.addEventListener('play', updateButton);
    video.addEventListener('pause', updateButton);

    toggle.addEventListener('click', function () {
      if (video.paused) {
        pausedByVisitor = false;
        video.play().catch(function () {});
      } else {
        pausedByVisitor = true;
        video.pause();
      }
    });

    if (!reduceMotion) {
      const loopWatcher = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !pausedByVisitor) {
            video.play().catch(function () {}); // ignore if the browser says no
          } else if (!entry.isIntersecting) {
            video.pause();
          }
        });
      }, { threshold: 0.5 }); // "on screen" = at least half of the video is visible
      loopWatcher.observe(video);
    }
  });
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

// ---------- Click the tree: it shakes and leaves fall ----------
{
  const treeButton = document.querySelector('.mascot-button');
  const tree = treeButton.querySelector('.mascot');

  // Leaf colours: the site's sage, mustard and rose, plus the red from the site icon
  const colours = ['#9AA58B', '#C8A95B', '#C9A39A', '#C8443A'];

  // A small leaf shape with a charcoal outline and a line down the middle
  function leafDrawing(colour) {
    return '<svg viewBox="0 0 24 32" aria-hidden="true">' +
      '<path d="M12 1 C3 9 3 22 12 30 C21 22 21 9 12 1 Z" fill="' + colour + '" stroke="#3B3A36" stroke-width="1.6"/>' +
      '<path d="M12 5 V29" stroke="#3B3A36" stroke-width="1.2" fill="none"/>' +
      '</svg>';
  }

  // A random number between min and max
  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  treeButton.addEventListener('click', function () {
    // Shake the tree (remove the class first, so it can shake again on the next click)
    treeButton.classList.remove('shaking');
    void treeButton.offsetWidth; // tiny trick that lets the animation restart
    treeButton.classList.add('shaking');

    // Don't let the screen fill up if someone clicks a lot
    if (document.querySelectorAll('.leaf').length > 60) return;

    // Leaves start somewhere in the top part of the tree (the leafy branches)
    const box = tree.getBoundingClientRect();

    for (let i = 0; i < 16; i++) {
      const leaf = document.createElement('span');
      leaf.className = 'leaf';
      leaf.innerHTML = leafDrawing(colours[i % colours.length]);

      const startX = box.left + random(0.1, 0.9) * box.width;
      const startY = box.top + random(0.05, 0.55) * box.height;
      leaf.style.left = startX + 'px';
      leaf.style.top = startY + 'px';

      // Every leaf is a bit different: size, speed, how far it swings
      leaf.style.setProperty('--size', random(14, 24) + 'px');
      leaf.style.setProperty('--time', random(3, 5) + 's');
      leaf.style.setProperty('--swing', random(0.8, 1.6) + 's');
      leaf.style.setProperty('--sway', random(10, 30) + 'px');
      leaf.style.setProperty('--drop', (window.innerHeight - startY + 40) + 'px');
      leaf.style.animationDelay = random(0, 0.6) + 's';

      // When the leaf has finished falling, remove it from the page
      leaf.addEventListener('animationend', function (event) {
        if (event.target === leaf) leaf.remove();
      });

      document.body.appendChild(leaf);
    }
  });
}

// ---------- Click to see big ----------
// Paintings in Art References, and the videos' ⤢ buttons, open the pop-up window
// (the <dialog> in index.html) with a big copy.
// ❮ and ❯ (or the arrow keys) move to the previous or next one without closing:
// paintings move between paintings, videos move between videos.
{
  const lightbox = document.querySelector('.lightbox');
  const bigImage = lightbox.querySelector('.lightbox-img');
  const bigVideo = lightbox.querySelector('.lightbox-video');
  const bigYouTube = lightbox.querySelector('.lightbox-youtube');
  const bigCaption = lightbox.querySelector('.lightbox-caption');
  const closeButton = lightbox.querySelector('.lightbox-close');
  const prevButton = lightbox.querySelector('.lightbox-prev');
  const nextButton = lightbox.querySelector('.lightbox-next');

  const paintings = []; // { type: 'image', src, alt, caption }
  const videos = [];    // { type: 'file' or 'youtube', ..., caption }
  let group = paintings; // which list is showing
  let current = 0;       // which item in that list is showing

  // Stops whatever is playing in the pop-up
  function stopBigVideos() {
    bigVideo.pause();
    bigYouTube.replaceChildren(); // removing the YouTube player stops it
  }

  // Shows item number "index" from the current list
  function showItem(index) {
    // Wrap around: after the last one comes the first again
    current = (index + group.length) % group.length;
    const item = group[current];
    stopBigVideos();
    bigImage.hidden = item.type !== 'image';
    bigVideo.hidden = item.type !== 'file';
    bigYouTube.hidden = item.type !== 'youtube';
    bigCaption.textContent = item.caption;

    if (item.type === 'image') {
      bigImage.src = item.src;
      bigImage.alt = item.alt;
    } else if (item.type === 'file') {
      bigVideo.src = item.src;
      bigVideo.poster = item.poster;
      bigVideo.setAttribute('aria-label', item.label);
      bigVideo.play().catch(function () {});
    } else {
      bigYouTube.replaceChildren(makeYouTubePlayer(item.id));
    }
  }

  // Opens the pop-up on one item of a list
  function open(list, index) {
    group = list;
    const several = list.length > 1;
    prevButton.hidden = !several;
    nextButton.hidden = !several;
    prevButton.setAttribute('aria-label', list === videos ? 'Previous video' : 'Previous picture');
    nextButton.setAttribute('aria-label', list === videos ? 'Next video' : 'Next picture');
    if (!lightbox.open) lightbox.showModal(); // the Esc key closes it by itself
    showItem(index);
  }

  // The paintings: wrap each picture in a button, so mouse, finger and keyboard can open it
  document.querySelectorAll('.gallery .art-card img').forEach(function (img) {
    const caption = img.closest('figure').querySelector('figcaption');
    const captionText = caption ? caption.textContent.trim() : '';
    const index = paintings.length;
    paintings.push({ type: 'image', src: img.src, alt: img.alt, caption: captionText });

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'art-zoom';
    button.setAttribute('aria-label', 'See bigger: ' + (captionText || img.alt));
    img.parentNode.insertBefore(button, img);
    button.appendChild(img);

    button.addEventListener('click', function () { open(paintings, index); });
  });

  // The videos: each ⤢ button opens its video big
  document.querySelectorAll('.video-big').forEach(function (button) {
    const figure = button.closest('figure');
    const smallVideo = figure.querySelector('video');         // the loop (a video file)
    const youTubeBox = figure.querySelector('[data-youtube]'); // Shmil (a YouTube video)
    // The caption text, without the buttons and the "Watch on YouTube" link
    const captionText = figure.querySelector('.video-caption span').textContent
      .replace(/\s+/g, ' ').replace(' · Watch on YouTube', '').trim();
    const index = videos.length;

    if (youTubeBox) {
      videos.push({ type: 'youtube', id: youTubeBox.dataset.youtube, caption: captionText });
    } else {
      videos.push({
        type: 'file',
        src: smallVideo.currentSrc || smallVideo.src,
        poster: smallVideo.poster,
        label: smallVideo.getAttribute('aria-label'),
        caption: captionText
      });
    }

    button.addEventListener('click', function () {
      // Pause the small videos, so you don't see or hear them twice
      document.querySelectorAll('#reel figure').forEach(function (fig) {
        if (fig.pauseSmallVideo) fig.pauseSmallVideo();
      });
      if (smallVideo) smallVideo.pause();
      open(videos, index);
    });
  });

  prevButton.addEventListener('click', function () { showItem(current - 1); });
  nextButton.addEventListener('click', function () { showItem(current + 1); });

  // Arrow keys on the keyboard do the same
  lightbox.addEventListener('keydown', function (event) {
    if (nextButton.hidden) return;
    if (event.key === 'ArrowRight') showItem(current + 1);
    if (event.key === 'ArrowLeft') showItem(current - 1);
  });

  // Close with the ✕ button...
  closeButton.addEventListener('click', function () {
    lightbox.close();
  });

  // ...or by clicking the dark area around the picture
  lightbox.addEventListener('click', function (event) {
    if (event.target === lightbox) lightbox.close();
  });

  // When the pop-up closes, stop the big videos so they don't keep playing hidden
  lightbox.addEventListener('close', stopBigVideos);
}
