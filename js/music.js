(() => {
  const root = document.querySelector('.music');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const music = window.blogMusic;
  if (!music) return;
  const { audio } = music;
  const tracks = [...root.querySelectorAll('.music-track')];
  const playlists = [...root.querySelectorAll('.music-playlists button')];
  const player = find('.music-player');
  const empty = find('.music-empty');
  const sleeve = find('.music-sleeve');
  const record = find('.music-record');
  const play = find('.music-play');
  const seek = find('input');
  const elapsed = find('.music-elapsed');
  const duration = find('.music-duration');
  const error = find('.music-error');
  const external = find('.music-external');

  function time(seconds) {
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  }

  function progress() {
    const current = audio.currentTime;
    seek.value = current;
    seek.style.setProperty('--played', (current / (Number(seek.max) || 1)) * 100 + '%');
    elapsed.textContent = time(current);
    seek.setAttribute('aria-valuetext', time(current) + ' / ' + duration.textContent);
  }

  function setDuration() {
    const ready = Number.isFinite(audio.duration) && audio.duration > 0;
    seek.disabled = !ready;
    seek.max = ready ? audio.duration : 0;
    duration.textContent = ready ? time(audio.duration) : '–:––';
    progress();
  }

  function syncPlayback() {
    const playing = !audio.paused && !audio.error;
    root.classList.toggle('is-playing', playing);
    const action = playing ? '暂停' : '播放';
    play.setAttribute('aria-label', action);
    record.setAttribute('aria-label', action + '唱片');
  }

  function syncTrack() {
    const track = tracks[music.index];
    for (const button of playlists) {
      button.setAttribute('aria-pressed', String(button.dataset.playlist === music.playlist.id));
    }
    for (const item of tracks) {
      item.hidden = item.dataset.playlist !== music.playlist.id;
      item.setAttribute('aria-current', String(item === track));
    }
    empty.hidden = !!track;
    player.hidden = !track;
    if (!track) return;
    const { artist, album, link, audio: src } = track.dataset;
    external.hidden = !link;
    if (link) external.href = link;
    else external.removeAttribute('href');
    find('.music-info strong').textContent = music.current.title;
    find('.music-info span').textContent = artist + (album ? '《' + album + '》' : '');
    const cover = track.querySelector('img').src;
    for (const image of [sleeve.querySelector('img'), record.querySelector('img')]) {
      if (image.src !== cover) image.src = cover;
    }
    error.textContent = music.error || (src || link ? '' : '尚未配置音频。');
    play.disabled = record.disabled = !src;
    syncPlayback();
    setDuration();
  }

  playlists.forEach(button => {
    button.addEventListener('click', () => music.choosePlaylist(button.dataset.playlist));
  });
  tracks.forEach((track, i) => track.addEventListener('click', () => music.chooseTrack(i)));
  play.addEventListener('click', music.toggle);
  record.addEventListener('click', music.toggle);
  find('.music-prev').addEventListener('click', () => music.step(-1));
  find('.music-next').addEventListener('click', () => music.step(1));
  const controller = new AbortController();
  const { signal } = controller;
  music.events.addEventListener('change', syncTrack, { signal });
  audio.addEventListener('durationchange', setDuration, { signal });
  audio.addEventListener('timeupdate', progress, { signal });
  window.addEventListener('pagehide', event => {
    if (!event.persisted) controller.abort();
  });
  seek.addEventListener('input', () => {
    audio.currentTime = Number(seek.value);
    progress();
  });
  syncTrack();

  function reveal(open) {
    sleeve.setAttribute('aria-expanded', String(open));
  }
  sleeve.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') reveal(true);
  });
  sleeve.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') reveal(false);
  });
  sleeve.addEventListener('click', e => {
    if (e.pointerType !== 'mouse') reveal(sleeve.getAttribute('aria-expanded') !== 'true');
  });
  sleeve.addEventListener('blur', () => reveal(false));
  sleeve.addEventListener('keydown', e => {
    if (e.key === 'Escape') reveal(false);
  });
})();
