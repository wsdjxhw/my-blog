# 模块路径

- 站点和主题配置在 `_config.yml` 和 `_config.fluid.yml`。项目约定见 `HANDOFF.md`。
- 博文在 `source/_posts/`。文章左栏由 `scripts/post-reading.js` 插入。模板在 `source/_partials/post-reading.ejs`。
- 浏览器脚本和样式在 `source/js/` 和 `source/css/`。文章左栏使用 `post-reading` 同名文件。
- 生成脚本在 `scripts/`。页面数据在 `source/_data/`。构建和检查工具在 `tools/`。
