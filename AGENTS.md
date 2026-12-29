# 模块路径

- 仓库介绍在 `README.md`。预览截图在 `docs/readme/`。

- 站点和主题配置在 `_config.yml` 和 `_config.fluid.yml`。项目约定见 `HANDOFF.md`。
- 横幅轮播在 `source/js/banner-slides.js`。轮播图片在 `source/images/` 和 `source/images/banner/`。
- 横幅波浪和小船由 `scripts/banner-sea.js` 插入。图形在 `source/_partials/banner-sea.ejs`。动画在 `source/css/theme-pink-ink.css`。
- 关于页在 `source/about/index.md`。欢迎语动画在 `source/js/about.js` 和 `source/css/about.css`。头像和骑士在 `source/images/about-*`。
- 音乐页在 `source/world/music/`。歌曲和歌单分别在 `source/_data/music.yml` 和 `source/_data/music-playlists.yml`。音频和封面在 `source/media/music/`。模板在 `scripts/music.js`，交互和样式用 `music` 同名文件。
- 首页和音乐页共用 `source/_partials/music-shared.ejs` 和 `source/js/music-player.js`。漂流瓶图形在 `source/_partials/banner-sea.ejs`，首页音乐交互和样式用 `music-home` 同名文件。
- 音乐播放后的站内跳转和迷你播放器在 `source/js/music-navigation.js` 和 `source/css/music-dock.css`。
- 博文在 `source/_posts/`。文章左栏由 `scripts/post-reading.js` 插入。模板在 `source/_partials/post-reading.ejs`。
- 浏览器脚本和样式在 `source/js/` 和 `source/css/`。文章左栏使用 `post-reading` 同名文件。
- 全站动效设置由 `scripts/motion-settings.js` 注入。逻辑和样式在 `source/js/motion-settings.js` 和 `source/css/motion-settings.css`。
- 生成脚本在 `scripts/`。页面数据在 `source/_data/`。构建和检查工具在 `tools/`。
