// 首次播放所在的页面负责音频。站内跳转后，内页只接管界面。
(() => {
  if (window !== window.parent) {
    try {
      if (window.parent.blogMusic) {
        window.blogMusic = window.parent.blogMusic;
        return;
      }
    } catch { /* 外站嵌入时独立播放。 */ }
  }

  const { tracks, playlists } = JSON.parse(document.getElementById('music-catalog').textContent);
  const audio = document.querySelector('.music audio, .home-audio');
  if (!audio || !playlists.length) return;
  const events = new EventTarget();
  const notify = () => events.dispatchEvent(new Event('change'));
  const modeKey = 'blog:music:mode', listKey = 'blog:music:playlist';
  function read(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch {} }

  let random = read(modeKey) === 'random';
  let playlist, current, playable, error = '';
  let started = false;
  let remaining = [], previous = [], forward = [];
  const sample = items => Math.floor(Math.random() * items.length);

  function setMode(value) {
    if (random === value) return;
    random = value;
    save(modeKey, value ? 'random' : 'order');
    remaining = playable.filter(t => !started || t !== current);
    forward = [];
    notify();
  }

  function failed() {
    if (!current?.audio) return;
    error = '无法播放这首歌，请重试或切换歌曲。';
    notify();
  }
  function start() {
    if (!current?.audio) return;
    if (!started) {
      started = true;
      remaining = remaining.filter(t => t !== current);
    }
    error = '';
    if (audio.error) audio.load();
    audio.play().catch(reason => {
      if (reason.name !== 'AbortError') failed();
    });
  }
  function toggle() {
    if (audio.paused || audio.error) start();
    else audio.pause();
  }
  function select(track, autoplay = true) {
    audio.pause();
    started = false;
    current = track;
    error = '';
    if (track?.audio) audio.src = track.audio;
    else if (audio.hasAttribute('src')) {
      audio.removeAttribute('src');
      audio.load();
    }
    notify();
    if (autoplay) start();
  }
  function choosePlaylist(id, { initial = false, fromHome = false } = {}) {
    if (playlist?.id === id) return;
    playlist = playlists.find(p => p.id === id) || playlists[0];
    if (!initial) save(listKey, playlist.id);
    const list = tracks.filter(t => t.playlist === playlist.id);
    playable = list.filter(t => t.audio);
    previous = [];
    forward = [];
    remaining = playable.slice();
    // 首页只改歌单时不提前下载音频。正在听歌时按当前模式接着播。
    const idle = audio.classList.contains('home-audio') && (initial || (fromHome && !current));
    const resume = fromHome && !audio.paused && playable.length > 0;
    const first = fromHome ? (random && resume ? draw() : playable[0]) : list[0];
    select(idle ? null : first, resume);
  }
  function remember() {
    if (started) previous.push(current);
    if (previous.length > 100) previous.shift();
  }
  function chooseTrack(i) {
    const track = tracks[i];
    if (track.playlist !== playlist.id) return;
    if (track === current) return toggle();
    remember();
    forward = [];
    select(track);
  }
  function draw() {
    if (!remaining.length) remaining = playable.slice();
    // 新一轮的第一首避开上一轮的末曲，但保留它供本轮后续抽取。
    const choices = remaining.length > 1 ? remaining.filter(t => t !== current) : remaining;
    return choices[sample(choices)];
  }
  function adjacent(direction) {
    const pos = playable.indexOf(current);
    if (pos === -1) return direction > 0 ? playable[0] : playable.at(-1);
    return playable[(pos + direction + playable.length) % playable.length];
  }
  function step(direction, bottle = false) {
    if (!playable.length) return;
    let next;
    if (direction < 0) {
      if (current?.audio) forward.push(current);
      if (forward.length > 100) forward.shift();
      next = previous.pop() || adjacent(-1);
    } else {
      remember();
      if (bottle) forward = [];
      // 回退后再按下一首，先沿着刚才的播放历史走。
      next = forward.pop();
      if (!next && random) next = draw();
      if (!next && bottle) {
        const choices = playable.filter(t => t !== current);
        next = choices.length ? choices[sample(choices)] : playable[0];
      }
      if (!next) next = adjacent(1);
    }
    select(next);
  }
  audio.addEventListener('ended', () => step(1));
  audio.addEventListener('play', notify);
  audio.addEventListener('pause', notify);
  audio.addEventListener('error', failed);
  choosePlaylist(read(listKey), { initial: true });
  window.blogMusic = {
    audio, events, toggle, step, choosePlaylist, chooseTrack, setMode,
    get random() { return random; },
    get playlist() { return playlist; },
    get current() { return current; },
    get index() { return tracks.indexOf(current); },
    get available() { return !!playable.length; },
    get error() { return error; }
  };
})();
