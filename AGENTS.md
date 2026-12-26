# 模块路径

- 站点和主题配置在 `_config.yml` 和 `_config.fluid.yml`。项目约定见 `HANDOFF.md`。
- 横幅轮播在 `source/js/banner-slides.js`。本机预览图片由 `scripts/dev-banner-preview.js` 提供。
- 关于页在 `source/about/index.md`。欢迎语动画在 `source/js/about.js` 和 `source/css/about.css`。头像和骑士在 `source/images/about-*`。
- 音乐页在 `source/world/music/`。歌单在 `source/_data/music.yml`，音频和封面在 `source/media/music/`。模板在 `scripts/music.js`，交互和样式用 `music` 同名文件。
- 博文在 `source/_posts/`。文章左栏由 `scripts/post-reading.js` 插入。模板在 `source/_partials/post-reading.ejs`。
- 浏览器脚本和样式在 `source/js/` 和 `source/css/`。文章左栏使用 `post-reading` 同名文件。
- 生成脚本在 `scripts/`。页面数据在 `source/_data/`。构建和检查工具在 `tools/`。
