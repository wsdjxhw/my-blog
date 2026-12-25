'use strict';

// 用法 {% bilibili BV1B7411m7LV %}，分 P 可加 p=2。
hexo.extend.tag.register('bilibili', args => {
  const [bvid, pageArg] = args;
  const pageMatch = pageArg && /^p=([1-9]\d{0,3})$/.exec(pageArg);
  if (args.length < 1 || args.length > 2 || !/^BV[0-9A-Za-z]{10}$/.test(bvid || '') || (pageArg && !pageMatch)) {
    throw new Error('B 站视频格式错误。请使用 {% bilibili BV1B7411m7LV %}，分 P 可加 p=2。');
  }
  const page = pageMatch ? Number(pageMatch[1]) : 1;
  const url = 'https://www.bilibili.com/video/' + bvid + '/?p=' + page;
  return '<div class="bili-embed" data-bvid="' + bvid + '" data-page="' + page + '">' +
    '<a class="bili-embed__activate" href="' + url + '" target="_blank" rel="noopener noreferrer">' +
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m8 5 12 7-12 7z"/></svg>' +
    '<span>播放 B 站视频</span></a></div>';
});