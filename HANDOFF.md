# 博客项目

## 全站动效

- 首页齿轮提供正常、减弱和关闭三档。默认正常。选择保存在 `localStorage`，同站标签页会同步。宽屏齿轮在右下角。宽度小于 1320 像素时，齿轮移到横幅左侧。音乐按钮跟随齿轮，始终在它上方。
- 站内档位独立于系统动效设置。正常档播放完整动效。减弱档降低位移或速度。关闭档停止装饰动画。
- 首页横幅始终显示上一张、播放或暂停、下一张。关闭动效时默认停止自动换图。点击中间按钮可单独播放轮播，不影响其他动效。内页保留下一张按钮。
- `scripts/motion-settings.js` 注入设置。`source/js/motion-settings.js` 在页面内容绘制前恢复档位。其他脚本读取 `window.blogMotion`，并监听 `blog:motion-change`。
- CSS 使用根元素的 `data-motion`。新增循环动画时检查减弱档的时长和关闭档的静止状态。运行 `node --test tools/test-motion-settings.cjs` 检查设置逻辑。

- 使用 Hexo 和 Fluid 生成静态博客。
- 主题配置放在 `_config.fluid.yml`。
- 顶部导航也在 `_config.fluid.yml` 的 `navbar.menu` 中配置。归档、标签和分类放在“文章”的 `submenu` 下。各页面地址保持不变。
- 「起源之地」位于 `source/origin/`。布局由 `scripts/origin.js` 注册，模板为 `source/_partials/origin.ejs`，脚本和样式使用 `origin` 同名文件。构建时从本地依赖输出 Marked 和 DOMPurify，预览内容经过过滤后再插入页面。
- 编辑时按篇保存到当前站点的 `localStorage`。本机预览和正式域名的草稿各自独立。清理站点数据前可下载 `.md` 备份，导入会新建草稿。文档名用于草稿箱和下载文件名，正文按原文导出。构建后运行 `node --test tools/test-origin.cjs` 检查草稿和预览。
- 留言板位于 `source/message/`。`scripts/community.js` 使用 utterances 将留言保存到 GitHub Issues。仓库需启用 Issues 并安装 utterances GitHub App。访客需登录 GitHub 留言。
- 顶部「项目」指向 `source/projects/`。个人作品按 `source/_data/projects.yml` 的顺序展示，按 `group` 筛选。卡片的 `link` 填站内路径，`doc` 填 GitHub 仓库中的分支名和文件路径。模板在 `source/_partials/projects.ejs`，样式在 `source/css/projects.css`，筛选与开源推荐页共用 `source/js/recommendations.js`。
- 开源项目推荐位于 `source/recommendations/`。在 `source/_data/recommendations.yml` 中维护名称、作用和项目网址。
- 推荐页按 `category` 提供分类筛选。筛选逻辑在 `source/js/recommendations.js`。禁用 JavaScript 时仍显示全部项目。
- 推荐卡片在桌面端每行两张。窄屏每行一张。点击卡片可打开项目网址。
- 推荐页采用漫画特刊，模板为 `source/_partials/recommendations.ejs`，由 `scripts/community.js` 注册。构建时读取 `source/_data/recommendation_images.json` 中的 README 配图地址。新增的 GitHub 仓库如果没有快照，生成时会尝试查询，最多等待 5 秒。
- 运行 `npm run sync:recommendations` 可刷新并保存 README 配图地址。脚本优先选项目截图、横幅或标志，跳过徽章和赞助商广告。快照用项目 URL 作键，`null` 表示没有合适的图片。查询失败会保留上次的记录。
- 推荐卡片样式在 `source/css/recommendations.css`。预览脚本监听 CSS 和数据目录，变化后重启 Hexo，避免静态资源缓存过期。
- 推荐卡片使用 `category`、`tone` 和 `tags`。色系可用 `violet`、`teal`、`rose`、`blue`，同时决定漫画底纹和缺图时使用的插画。卡片支持深浅色模式。
- 个人项目和社区导航图标使用本地 SVG。样式在 `source/css/community-nav.css`。
- 留言列表从公开 GitHub Issue 读取。仓库和编号在 `_config.yml` 的 `message_board` 下配置。列表脚本在 `source/js/message-board.js`，样式在 `source/css/message-board.css`。
- 从发表页返回或切回留言页时，脚本会重新读取第一页留言。
- GitHub 公共接口按访问者 IP 限流。限流或断网时，页面优先显示浏览器缓存，再读取 `source/message/comments.json` 快照。缓存可能不是最新留言。
- 发布前可运行 `node tools/sync-message-board.mjs` 更新快照。可通过环境变量 `GITHUB_TOKEN` 提高接口额度。令牌只在同步进程中使用，不写入站点文件。同步失败时保留原快照。
- 发表入口位于 `source/message/write/`。utterances 使用固定 Issue 编号。发表页显示历史记录和输入框。跨站 iframe 不做裁切。
- “精神世界”包含游戏、音乐、动漫和书架。页面放在 `source/world/`。
- 动漫海报墙和书架分别按 `source/_data/anime.yml` 和 `source/_data/books.yml` 的顺序展示。必填 `title`、`category`、`cover`、`intro`，动漫另填 `year`，书籍另填 `author`。可用 `progress` 写进度、`note` 写感想。分类多于一个时自动显示筛选。布局由 `scripts/collection.js` 注册，模板在 `source/_partials/collection.ejs`，样式和交互使用 `collection` 同名文件。
- 动漫和书架共用原位展开的详情卡。正常档封面绕底边倒下，详情卡回弹，减弱档仅淡入，关闭档直接切换。按 Esc 或点击右上角收起，也可点其他作品切换。修改时一起检查 `source/js/collection.js` 的倒下时长和 `source/css/collection.css` 中的出场延迟。
- 动漫海报和详情图单独存放在 `source/images/anime/`，避免与站内横幅等图片重复。可用 `position` 调整横图的水平取景，`detail` 指定详情图。发布前确认图片使用许可。
- 图片来源有《京剧猫》的[海报](https://www.themoviedb.org/tv/89104/images/posters?language=zh-CN)和[插画](https://i2.hdslb.com/bfs/archive/7fcda8cd802acb624ac67e6fcfa19579fda7c315.jpg)、《恋人不行》的[海报](https://www.watanare-anime.com/news/post-21)和[第一集剧照](https://www.watanare-anime.com/story/post-1)，以及[辉夜大小姐想让我告白](https://bangumi.tv/subject/248175)、[喜欢本大爷的竟然只有你一个？](https://gnn.gamer.com.tw/detail.php?sn=187012)和[纳米神兵](https://baike.so.com/gallery/list?eid=7471545&ghid=first&pic_idx=1&sid=24850281)的海报。
- 书架的 `jianghu.webp` 是 imagegen 生成的双联画，`panel` 选 `left` 或 `right`。新增书目可直接使用独立的 2:3 竖版底图，省略 `panel`，右上角给书名留白。
- 《哑舍》的底图为 `source/images/books/yashe.svg`，使用铜镜图案。动漫新增海报来自各条目的 Bangumi 作品页。发布前确认海报使用许可。
- 音乐页使用 `scripts/music.js` 中的 `music` 布局。歌单在 `source/_data/music-playlists.yml`。歌曲在 `source/_data/music.yml`。用 `playlist` 填歌单 ID，省略时归入测试歌单。默认按文件顺序播放。
- 首页漂流瓶只在当前歌单抽一首，不改变播放模式。齿轮上方的音乐按钮可选歌单和播放模式。歌单和模式保存在 `localStorage`。随机播放每轮不重复。切换歌单会清空播放历史。
- 首页歌单滚轮读取 `music-playlists.yml`，跳过没有音频的歌单。滚轮停稳后才切换。正在播放时按当前模式接着播，暂停时保持暂停。音乐页切换歌单仍会暂停。水流和漩涡用画布绘制菜单，改滚轮时同步检查 `music-home.js` 的 `texture`。
- 漂流瓶与前浪共用 `--cycle` 和 `--sail-angle`。顺序和随机菜单分别用水流和漩涡收起。减弱时轻微下移或旋转，关闭时立即收起。只在选择时创建画布。检查正常档时也要测试系统开启“减少动态效果”的情况。
- 每首填写 `title` 和 `artist`。可选填 `cover`、`audio`、`album` 和 `genre`。没有音频的曲目只显示信息。没有封面时使用曲库默认图。添加音频前确认使用许可。
- 曲库使用 `playlist: library`。寒冰之声使用 `playlist: ice`。歌单为空时保留入口。
- 导入 `.aac` 前先检查文件头。如果是 M4A 容器，复制时用 `.m4a` 后缀，无需转码。裸 AAC 不能直接改后缀。
- 首页和音乐页共用 `source/js/music-player.js`。首页点击漂流瓶后才加载音频。首次播放后，`source/js/music-navigation.js` 用同源 iframe 显示站内页面。内页复用外层的 `window.blogMusic`，不要新开音频。左下角可切歌或暂停，点封面或歌名回音乐页。刷新或离开站点会结束播放。部署时需允许同源页面嵌入。构建后运行 `node --test tools/test-music-player.cjs` 检查播放规则。
- 音频和方形封面放在 `source/media/music/`。本机预览通过 `scripts/dev-fresh-assets.js` 处理这个目录的分段请求。Hexo 默认动态路由会使拖动进度条后跳回开头。上线后也要检查音频的 Range 请求能否返回 206。
- 唱片旋转表示正在播放。正常模式每圈 5 秒，减弱时每圈 10 秒。关闭时唱片静止。暂停时保留角度。检查各档位的实际转角。
- 游戏影集按 `source/media/games/游戏名/` 下的 `images/` 和 `videos/` 自动分组。可用 `covers/` 存视频封面，用 `thumbs/` 存图片缩略图。标题和文案放在 `source/_data/game-gallery.yml`。渲染脚本为 `scripts/game-gallery.js`，交互脚本为 `source/js/game-gallery.js`。
- 游戏目录即使没有素材，也会显示筛选入口。空目录用 `.gitkeep` 保留。
- 游戏按钮的悬停图标放在 `source/media/games/游戏名/` 下。用 `icon.svg`、`icon.webp` 或 `icon.png`，每个游戏只放一个。建议用透明背景。图标保留 `data-no-lazyload`，避免 Fluid 把它换成加载占位图。
- 游戏横幅放在游戏目录下。文件名用 `banner.webp`、`banner.jpg`、`banner.png` 或 `banner.svg`，每个游戏只放一个。没有专用横幅时使用 `images/` 中的第一张图片。点“全部”或加载失败时恢复默认横幅。切换时保留 Fluid 的原背景样式，主题靠它识别内页。
- 自定义样式放在 `source/css/custom.css`。
- 导航字标使用 `source/images/brand-wsdjxhw.svg`。名称在 `_config.fluid.yml` 的 `navbar.blog_title` 中设置。更换字标时同步修改自定义样式中的图片地址。
- 导航滚动逻辑在 `source/js/navbar-scroll.js`。导航下沿离开横幅后，下滑隐藏，上滑显示磨砂底板。样式在 `source/css/theme-pink-ink.css`。首页较短时，可缩小窗口高度测试。
- 字标悬停会放大和倾斜。站内动效设为减弱时，字标使用较小幅度的过渡。
- 字标右上角的黄色竖线使用 `source/images/brand-spark.svg`。悬停样式在 `source/css/theme-pink-ink.css`。
- 导航字标和阅读完成共用 `source/audio/brand-hover.wav`。首页横幅中央的字标保持静音。导航字标在电脑上悬停播放，在手机上点击播放。手机点击后稍等再跳转，避免页面卸载打断铃声。`source/js/brand-hover-sound.js` 监听 `blog:reading-complete` 事件播放一次。
- 全站粉色墨线主题放在 `source/css/theme-pink-ink.css`。主题颜色和横幅配置在 `_config.fluid.yml`。首页和普通内页共用 `source/js/banner-slides.js`。每次加载打乱顺序，每 8 秒换图。`localStorage` 记录上一张图，再次进入时避开它。`sessionStorage` 保留当前标签页的暂停状态。减少动态效果时直接换图。
- 默认首图为 `source/images/theme-hero.webp` 和 `source/images/theme-banner.webp`。两张图来自みんちりえ的[樱花街道](https://min-chi.material.jp/fm/bg_c/street_in_spring/)和[黄昏天台](https://min-chi.material.jp/fm/bg_c/school_rooftop/)。不要单独作为素材分发。游戏页保留 `theme-banner.svg`。游戏影集的邮票仍用 `theme-hero.svg`。
- 首页和普通内页共用 24 张轮播图。22 张动漫和游戏插画放在 `source/images/banner/`。本机预览和正式构建读取相同资源。图片列表和取景位置在 `source/js/banner-slides.js`。缺图时自动跳过。增减图片时同步更新 `tools/test-banner-slides.cjs` 和 `tools/verify.mjs`。
- 《第五人格》使用 [烟花祭](https://wall.alphacoders.com/big.php?i=1400193)。《火影忍者》使用 [人柱力与尾兽](https://wallhaven.cc/w/gpjo87) 和 [宇智波鼬](https://wallhaven.cc/w/l8z682)。《明日方舟：终末地》使用 [小队](https://wallhaven.cc/w/dp1v6g) 和 [草地](https://wallhaven.cc/w/rq6e7j)。
- 樱花、海边和冬日插画来自 Wallhaven 的 [sakura](https://wallhaven.cc/w/6kyjq7)、[seagulls](https://wallhaven.cc/w/jekke5)、[rain](https://wallhaven.cc/w/mdyqpm)、[lantern](https://wallhaven.cc/w/ogjg3l)、[peninsula](https://wallhaven.cc/w/vqevd8) 和 [frost](https://wallhaven.cc/w/x68kg3)。
- 4K 横图使用 3840×2160 的 WebP。来源为 Wallhaven 的 [rooftop](https://wallhaven.cc/w/gwve7e)、[neon](https://wallhaven.cc/w/ogw8p7)、[meadow](https://wallhaven.cc/w/8gpwmy)、[violet](https://wallhaven.cc/w/7jmvm9) 和 [hydrangeas](https://wallhaven.cc/w/1qwjg1)。公开发布前需确认画师授权。
- 手机端完整显示动漫图。背景用同图模糊填充。左右滑动横幅可切图。竖向滑动仍可滚动页面。
- 京剧猫图 `cats-ink.jpg` 使用[墨紫插画](https://i2.hdslb.com/bfs/archive/485b47639801bfeb96a61fef04b29e0848be4810.jpg)，尺寸为 1728×1080。`cats-dinner.jpg` 使用[白糖插画](https://i0.hdslb.com/bfs/archive/34ab25d377026c2617594207df00d07ca5c3579e.jpg)，尺寸为 1920×1082。文件名沿用旧配置。发布前确认各图片的使用许可。
- 主题支持浅色和深色模式。修改主题颜色时，同时检查导航、文章卡片、游戏影集和移动端菜单。
- 主题扩散动画在 `source/js/theme-wave.js`。脚本在快照更新时触发 Fluid 原有的点击处理。升级 Fluid 后检查桌面和移动端按钮的事件绑定位置。
- 窄屏时，主题按钮移到导航折叠按钮旁。脚本保留原按钮并在宽屏时移回。移动菜单隐藏重复入口。
- 主题按钮在正常档播放海浪动画。减弱、关闭或浏览器不支持视图过渡时直接切换。首页插画在亮暗主题下相同，需检查浪尖经过插画时是否可见。
- 横幅标题由 `source/js/banner-typewriter.js` 循环输入和删除。光标样式在主题 CSS 中。Fluid 自带打字效果保持关闭，避免重复运行。
- Fluid 内容区铺满展示图下方。正文仍使用主题的阅读宽度。相关样式在 `source/css/custom.css` 的内容区规则中。
- 波浪和小船通过 Fluid 的 `header` 插入，独立于轮播和游戏换图。前浪每个 `--cycle` 移动一个波长。小船每四个周期往返一次。`--phase` 根据船的位置和波浪进度计算起伏。修改浪形或航线后，检查船底是否贴合水面，掉头时船身是否可见。
- 手机出现三行黑浪和整屏小船，或轮播按钮消失时，检查脚本和样式缓存。`scripts/banner-sea.js` 在渲染后给 `theme-pink-ink.css` 和 `banner-slides.js` 加内容版本号。保留波浪模板上的 `hidden`。样式未加载时，装饰不占空间。
- 文章放在 `source/_posts/`。
- 归档页不分页。文章按日期倒序排列。分页配置在 `_config.yml` 的 `archive_generator` 下。
- 「文章 → 分类」首页由 `scripts/learning-map.js` 和 `source/_partials/learning-map.ejs` 生成技能树，样式在 `source/css/learning-map.css`。下方保留 Fluid 的分类列表，各分类地址不变。
- 在 `source/_data/learning-map.yml` 的 `topics` 中按阅读顺序填写 `posts`，使用相对 `source/_posts/` 的文件名，省略 `.md`。有已发布文章的节点自动点亮，未分配的文章进入「其他文章」。`labels` 可单独指定地图中的文章标题。暂无文章的知识点可设 `status: learning` 或 `status: planned`，用 `note` 填写展开后的笔记。
- 归档页使用 `scripts/archive-timeline.js` 渲染年份列表和写作日历。日历按月统计，点击有文章的月份可跳到该月首篇。样式在 `source/css/archive-timeline.css`。
- 写作日历按年份分列，月份从上到下排列。宽屏放在文章列表右侧。窄屏放在列表上方。
- 年份列用标题和竖线区分。年份较多时可横向滚动，月份标签固定在左侧。
- 文章主体在页面中央。写作日历独立放在右侧。宽度不足时，日历移到主体上方。左侧预留空间。
- Fluid 文章底部的版权信息框已在 `_config.fluid.yml` 中关闭。迁移文章末尾仍保留原文和许可链接。
- 首次运行 `./tools/setup.ps1`。缺少 Node.js 或 npm 时，脚本会安装便携版到 `.tools/node`。
- 使用 `./tools/blog.ps1 dev` 预览。使用 `./tools/blog.ps1 build` 生成 `public/`。
- Windows 下可双击项目根目录的 `启动博客.cmd` 打开预览。双击 `.ps1` 可能会打开文本编辑器。
- 本地预览由 `tools/dev.mjs` 启动。它监听站点配置和 `scripts/*.js`，变化后重启 Hexo。`scripts/dev-live-reload.js` 在预览中通知浏览器刷新。正式构建不启用此功能。
- 预览同时监听 `source/`。资源直接从源码读取，响应禁用缓存。使用 `npm run check:preview -- http://localhost:4000/` 检查预览资源和自动刷新。修改 `tools/dev.mjs` 后需重新启动预览脚本。
- 使用 `npm run check` 构建并检查静态输出。Hexo 会加载 `scripts/` 内的文件，因此辅助脚本放在 `tools/`。
- Fluid 默认使用外部 CDN。上线前检查目标网络的资源访问情况。
- 上线前将 `_config.yml` 中的 `url` 改为正式域名。

- 关于页使用 Fluid 的 `about` 布局。在 `_config.fluid.yml` 的 `about` 下设置浏览器标题 `title`、横幅标题 `subtitle`、头像和昵称。导航名称单独设置。
- 欢迎语和 GitHub 链接在 `source/about/index.md`。保留 `lazyload: false` 让首屏头像直接加载。骑士和单字共用 `source/css/about.css` 的 `--step` 宽度。`source/js/about.js` 根据字数计算落点。
- 小骑士的身体在 `source/images/about-knight.svg`。骨钉、弧光和火花在关于页的内联 SVG 中。两者共用 80 × 72 的坐标系。骨钉绕手心 (49, 52) 下劈，刀尖落在 (40, 94)。保留 SVG 的 `overflow: visible`，避免裁掉刀尖。
- 动效设为减弱时，小骑士降低反弹高度和速度，隐藏弧光和火花，文字只变色。关闭时骑士静止。点击欢迎语可暂停或继续。

## 文章目录和阅读进度

- 保持 `_config.fluid.yml` 的 `post.toc.enable` 为 `false`。否则 Fluid 会再加载一份目录。
- `scripts/post-reading.js` 通过 Fluid 的 `postLeft` 插入 `source/_partials/post-reading.ejs`。水龙头和小狗的 SVG 都在模板里。
- 样式和交互在 `source/css/post-reading.css` 和 `source/js/post-reading.js`。Fluid 用标题伪元素预留了 5rem。升级主题后检查目录跳转和高亮位置。
- 迁移文章常用唯一的二级标题作总标题。下面有多个同级章节时，目录直接列出这些章节。文章设置 `toc: false` 时只显示进度条。
- 目录和水滴共用一条 SVG 路径。路径按可见标题的位置绘制。改动目录缩进、行高或插画尺寸后，检查 `drawRoute` 中的转弯位置和末端对齐。
- 进度按正文末尾计算。手机按可视区域判断文末，页底允许 2 像素误差。图片加载会改变正文高度。正文高度稳定后才触发洗澡。每次打开文章只触发一次。浏览器禁止自动播放时，保留动画，跳过铃声。

## CSDN 文章迁移

- 迁移文章放在 `source/_posts/csdn-*.md`。每篇文章保留原文链接、日期、分类和标签。
- 图片和图表放在 `source/images/csdn/`。图表使用 SVG 文件。
- `tools/import-csdn.mjs` 可导入包含标题、日期、正文、图片和图表的 JSON。已有文章会跳过，下载失败的图片保留原地址。
- 导入数据可放在被 Git 忽略的 `.tools/` 下。修改文章后运行 `./tools/blog.ps1 check`。

## 首页封面

- 首页第一页横幅占约八成屏高。首屏下方露出部分内容。横幅高度样式在 `source/css/theme-pink-ink.css`，生成配置在 `_config.fluid.yml` 的 `index` 下。

- 首页第一页由 `scripts/home.js` 和 `source/_partials/home.ejs` 渲染。手机端按最近更新、我的近况、精神世界、我的作品、最近的碎碎念排列。海风画册样式位于 `source/css/home.css`。其他分页仍使用 Fluid 的 `.index-card`。
- 在 `source/_data/home.yml` 中编辑横幅标语、四条近况和一条碎碎念。最近更新取前三篇文章，摘要复用 `scripts/post-preview.js` 的 `post_summary`。我的作品取 `source/_data/projects.yml` 的前三项，点击直达对应 GitHub 仓库。
- 首页拍立得由 `scripts/game-gallery.js` 中的 `gallery_postcard` 选图。它取首个有图片的游戏目录中的第一张图。优先使用同名缩略图。
- 首页最近更新优先使用文章的 `index_img`、`cover`、`image` 或 `photos` 首图，然后查找正文首张配图。`source/images/covers/` 下的分类 SVG 仍用于归档等列表，不占用首页的配图位置。
- 首页和开源推荐分别使用 `source/images/cards/coast.webp` 和 `comics.webp` 作为默认插画。`source/js/card-images.js` 仅在原图成功加载后显示它。图片缺失或加载失败时保留本地插画。
- 归档和分类的文章预览由 `scripts/post-preview.js` 在生成时写入列表。简介依次取 `description`、`excerpt` 和正文开头。交互和样式在 `source/js/post-preview.js` 和 `source/css/post-preview.css`。升级 Fluid 后检查文章链接是否仍能匹配。
- 预览在文章链接内部展开，整行都能打开文章。字数和阅读时间使用 Fluid 的 `wordcount` 和 `min2read`。不要在预览里嵌套链接。

## B 站视频嵌入

- 文章使用 `{% bilibili BV号 %}` 嵌入视频。分 P 可加 `p=2`。
- 标签由 `scripts/bilibili-embed.js` 注册。交互脚本和样式位于 `source/js/bilibili-embed.js` 和 `source/css/bilibili-embed.css`。
- 点击后才加载 B 站播放器。`blog:video` 提供点击和框架加载事件。跨站播放器的实际播放进度无法直接读取。

## 游戏影集中的 B 站视频

- 在游戏的 `videos/` 目录下放置 `.bilibili` 文本文件。内容为 BV 号或 B 站视频网址。
- 可在 `covers/` 下放同名封面。文案配置使用 `游戏名/videos/文件名.bilibili` 作为键。
- 游戏弹窗复用文章播放器。`blog:video` 事件的 `source` 为 `gallery`。
- `tools/test-game-bilibili.cjs` 检查影集渲染和弹窗。构建检查会运行这些测试。
