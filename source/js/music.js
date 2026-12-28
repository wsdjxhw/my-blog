(() => {
  const root = document.querySelector('.music');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const audio = find('audio');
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
  let index = 0;
  let playlist = playlists[0]?.dataset.playlist;

  function playlistTracks() {
    return tracks.filter(track => track.dataset.playlist === playlist);
  }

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

  function failed() {
    syncPlayback();
    error.textContent = '无法播放这首歌，请重试或切换歌曲。';
  }

  function start() {
    if (!tracks[index].dataset.audio) return;
    error.textContent = '';
    if (audio.error) audio.load();
    audio.play().catch(reason => {
      // 快速切歌或暂停会中断上一次 play()。
      if (reason.name !== 'AbortError') failed();
    });
  }

  function toggle() {
    if (audio.paused || audio.error) start();
    else audio.pause();
  }

  function select(next, autoplay = true) {
    audio.pause();
    tracks[index].setAttribute('aria-current', 'false');
    index = next;
    const track = tracks[index];
    track.setAttribute('aria-current', 'true');
    const { artist, album, audio: src } = track.dataset;
    external.hidden = !track.dataset.link;
    if (track.dataset.link) external.href = track.dataset.link;
    else external.removeAttribute('href');
    find('.music-info strong').textContent = track.querySelector('strong').textContent;
    find('.music-info span').textContent = artist + (album ? '《' + album + '》' : '');
    const cover = track.querySelector('img').src;
    sleeve.querySelector('img').src = cover;
    record.querySelector('img').src = cover;
    error.textContent = src || track.dataset.link ? '' : '尚未配置音频。';
    play.disabled = record.disabled = !src;
    if (src) audio.src = src;
    else {
      audio.removeAttribute('src');
      audio.load();
    }
    setDuration();
    if (autoplay && src) start();
  }

  function step(direction) {
    const visible = playlistTracks();
    if (!visible.length) return;
    const position = visible.indexOf(tracks[index]);
    const next = visible[(position + direction + visible.length) % visible.length];
    select(tracks.indexOf(next));
  }

  playlists.forEach(button => {
    button.addEventListener('click', () => {
      if (playlist === button.dataset.playlist) return;
      playlist = button.dataset.playlist;
      playlists.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      tracks.forEach(track => { track.hidden = track.dataset.playlist !== playlist; });
      const visible = playlistTracks();
      empty.hidden = !!visible.length;
      player.hidden = !visible.length;
      audio.pause();
      if (visible.length) select(tracks.indexOf(visible[0]), false);
    });
  });

  tracks.forEach((track, i) => {
    track.addEventListener('click', () => i === index ? toggle() : select(i));
  });
  play.addEventListener('click', toggle);
  record.addEventListener('click', toggle);
  find('.music-prev').addEventListener('click', () => step(-1));
  find('.music-next').addEventListener('click', () => step(1));
  audio.addEventListener('ended', () => step(1));
  audio.addEventListener('play', syncPlayback);
  audio.addEventListener('pause', syncPlayback);
  audio.addEventListener('error', () => { if (tracks[index].dataset.audio) failed(); });
  audio.addEventListener('durationchange', setDuration);
  audio.addEventListener('timeupdate', progress);
  seek.addEventListener('input', () => {
    audio.currentTime = Number(seek.value);
    progress();
  });
  setDuration();
  if (audio.error) failed();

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
