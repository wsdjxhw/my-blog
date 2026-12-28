[![橘子饼的小站首页，樱花树下的小船](docs/readme/home.webp)](https://wsdjxhw.icu/)

<h1 align="center">橘子饼的小站</h1>
<p align="center">写代码，也记录喜欢的世界。</p>
<p align="center">
  <a href="https://wsdjxhw.icu/">访问博客</a>　
  <a href="https://wsdjxhw.icu/archives/">文章归档</a>　
  <a href="https://wsdjxhw.icu/world/games/">游戏影集</a>　
  <a href="https://wsdjxhw.icu/world/music/">音乐</a>
</p>

<p align="center">
  <a href="https://wsdjxhw.icu/world/games/"><img src="docs/readme/games.webp" width="49%" alt="游戏影集中的空洞骑士截图"></a>
  <a href="https://wsdjxhw.icu/world/music/"><img src="docs/readme/music.webp" width="49%" alt="音乐页的歌单和黑胶唱片播放器"></a>
</p>

## 本地使用

本站使用 Hexo 和 Fluid 生成静态页面。在 PowerShell 中进入项目目录，按需运行以下命令。

| 操作 | 命令 |
| --- | --- |
| 首次安装 | `./tools/setup.ps1` |
| 启动预览 | `./tools/blog.ps1 dev` |
| 生成静态文件 | `./tools/blog.ps1 build` |

<details>
<summary>安装环境和预览设置</summary>

脚本优先使用可用的 Node.js 和 npm。缺少合适版本时，会从 Node.js 官网下载便携版到 `.tools/node`，并校验 SHA-256。首次安装需要联网。

预览会监听文章、样式和图片的变化，并自动刷新浏览器。修改站点或 Fluid 配置后，预览服务会自动重启。首次使用新预览方式时，请先停止旧服务。也可使用 `npm run dev` 启动预览。端口被占用时，可使用 `npm run dev -- -p 4001`。

启动本地预览时会从 GitHub 的 `master` 分支读取一次 Steam 游戏摘要，最多等待 4 秒。预览会比较 `.tools/steam-preview.json` 和 `source/_data/steam.json` 的更新时间，优先显示较新的数据。断网时仍可预览，无需在本机配置 Steam 密钥。热重载不会重复请求，正式构建只使用仓库中的摘要。

</details>

### 部署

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

## 游戏影集中的 B 站视频

在游戏的 `videos/` 目录下新建 `城堡.bilibili`。文件用 UTF-8 保存，内容写 BV 号或完整的 B 站视频网址。

```text
https://www.bilibili.com/video/BV1B7411m7LV/?p=2
```

例如文件放在 `source/media/games/空洞骑士/videos/城堡.bilibili`。可将同名图片放在 `covers/城堡.jpg` 作为封面。标题和描述仍可写在 `source/_data/game-gallery.yml` 中。

```yaml
空洞骑士/videos/城堡.bilibili:
  title: 城堡探索
```

游戏影集会同时显示图片、本地视频和 B 站视频。点击 B 站视频卡片后，弹窗才加载播放器。关闭弹窗会停止播放。统计事件的 `source` 为 `gallery`。文章中的事件使用 `article`。

## 文章中的 B 站视频嵌入

在 Markdown 文章中插入标签。将 BV 号换成视频网址中的编号。

```text
{% bilibili BV1B7411m7LV %}
```

分 P 视频可指定集数。

```text
{% bilibili BV1B7411m7LV p=2 %}
```

访客点击后才加载播放器。视频由 B 站提供。视频无法嵌入时，可通过播放器下方的链接打开 B 站页面。此功能不读取本地媒体目录。

浏览器会在 `window` 上发出 `blog:video` 事件。`detail` 包含 `provider`、`action`、`bvid`、`page`、`source` 和 `path`。点击时的动作是 `activate`。播放器框架加载时的动作是 `iframe_load`。框架加载不代表视频已经播放。站点不会自动上传或保存统计数据。

```js
window.addEventListener('blog:video', event => {
  console.log(event.detail);
});
```

## 项目路径

- `source/_posts/` 存放 Markdown 文章。
- `_config.yml` 存放站点配置。
- `_config.fluid.yml` 存放 Fluid 主题配置。
- `source/css/custom.css` 存放自定义样式。
- `tools/` 存放本地环境和构建检查脚本。

依赖版本记录在 `package-lock.json`。使用 npm 时，可运行 `npm run check` 重新构建并检查输出。Fluid 默认从外部 CDN 加载部分前端资源。上线前需检查目标网络能否访问这些资源。
