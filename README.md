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

## 游戏影集

在 `source/media/games/` 下按游戏名称建文件夹。将图片和视频分别放入 `images/` 和 `videos/`。例如

```text
source/media/games/艾尔登法环/
  images/湖区.png
  videos/城堡.mp4
  covers/城堡.jpg
  thumbs/湖区.png
```

图片支持 JPG、PNG、WebP、GIF 和 AVIF。视频支持 MP4 和 WebM。`covers/` 用于视频封面，文件名需与视频同名，扩展名可以不同。`thumbs/` 用于图片缩略图，文件名需与原图完全一致。封面和缩略图均可省略。

页面会自动扫描文件。默认使用文件名作为标题。可在 `source/_data/game-gallery.yml` 中添加标题和文案。例如

```yaml
艾尔登法环/images/湖区.png:
  title: 湖区远景
  description: 傍晚经过湖区时的截图。
艾尔登法环/videos/城堡.mp4:
  title: 城堡探索
  description: 从城门走到庭院。
```

填写条目时，用上面的内容替换整个 `{}`。不要在条目前后保留花括号。没有文案时可省略条目。没有条目时保留 `{}`。修改渲染脚本后需要重启预览。部署时需上传构建出的 `public/` 内容。媒体文件也会包含在其中，请留意托管空间和流量额度。

## 项目路径

- `source/_posts/` 存放 Markdown 文章。
- `_config.yml` 存放站点配置。
- `_config.fluid.yml` 存放 Fluid 主题配置。
- `source/css/custom.css` 存放自定义样式。
- `tools/` 存放本地环境和构建检查脚本。

依赖版本记录在 `package-lock.json`。使用 npm 时，可运行 `npm run check` 重新构建并检查输出。Fluid 默认从外部 CDN 加载部分前端资源。上线前需检查目标网络能否访问这些资源。
