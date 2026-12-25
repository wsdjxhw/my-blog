# 个人博客

使用 Hexo 和 Fluid 生成静态网站。

## 本地使用

在 PowerShell 中进入项目目录。首次运行以下命令。

```powershell
./tools/setup.ps1
```

脚本优先使用可用的 Node.js 和 npm。缺少合适版本时，会从 Node.js 官网下载便携版到 `.tools/node`，并校验 SHA-256。首次安装需要联网。

启动本地预览。

```powershell
./tools/blog.ps1 dev
```

预览会监听文章、样式和图片的变化，并自动刷新浏览器。修改站点或 Fluid 配置后，预览服务会自动重启。首次使用新预览方式时，请先停止旧服务。也可使用 `npm run dev` 启动预览。端口被占用时，可使用 `npm run dev -- -p 4001`。

生成静态文件。

```powershell
./tools/blog.ps1 build
```

输出目录为 `public/`。将目录内的文件上传到静态托管平台即可。上线前修改 `_config.yml` 中的 `url`。如果部署在子目录，还需设置 `root`。

## 游戏视频

将视频放到 `source/videos/`，封面放到 `source/images/`。在 `source/_data/game-videos.yml` 中填写条目。例如

```yaml
- title: 游戏片段
  video: /videos/clip.mp4
  cover: /images/cover.jpg
```

也可以用 `url` 代替 `video`，链接到视频播放页。`cover` 可省略。没有条目时保留 YAML 的空列表 `[]`。

## 项目路径

- `source/_posts/` 存放 Markdown 文章。
- `_config.yml` 存放站点配置。
- `_config.fluid.yml` 存放 Fluid 主题配置。
- `source/css/custom.css` 存放自定义样式。
- `tools/` 存放本地环境和构建检查脚本。

依赖版本记录在 `package-lock.json`。使用 npm 时，可运行 `npm run check` 重新构建并检查输出。Fluid 默认从外部 CDN 加载部分前端资源。上线前需检查目标网络能否访问这些资源。
