# 页面、分享卡片和交互检查

站点可直接由静态服务器提供。以下工具只在维护和检查时使用，浏览网页不需要 Node、Python 或在线字库。设计选型、下载包与许可见[设计来源](design-sources.md)，各平台检查范围见[三语搜索和分享预览](sharing.md)。

## 共用导航与页脚

编辑 [_tools/layout.cjs](../_tools/layout.cjs) 后运行 `node _tools/metadata.cjs`。命令会同时更新各页的 `site-navigation`、`site-directory` 和 `site-meta` 注释区间，以及手册、积分计算器和双人问卷的模板区域。保留这些边界，不要手改区间里的生成结果。用 `node _tools/metadata.cjs --check` 可以只检查同步状态，发现差异时命令会列出相应文件并返回非零退出码。主内容区须有唯一的 ID 和 `tabindex="-1"`，以便跳过导航。独立查看器和 404 保留原有入口。全屏互动课保留自己的底部操作栏。

总览左侧的三个数字排在个人自述、项目和联系方式下方，四项兴趣横跨下方整行。致谢链接和昵称放在一起。关于我用四格展示当前专注，成长轨迹按时间排列，技术栈与其他经历直接显示在时间轴下方。自述直接从第一节开始，保留 `bio-01` 至 `bio-13` 的段落锚点。中文正文和结语首行缩进两字，签名右对齐。

项目标题、筛选和布局按钮共用吸顶栏。脚本测量整栏高度，为图文预览、键盘翻页和焦点定位留出空间。可悬停的精确指针在宽度至少 960 px、高度至少 680 px 时采用并排项目预览，左侧显示当前项目的完整简介与技术栈，右侧列出序号和项目链接。触屏、短屏和网格视图直接列出封面、简介和技术栈。课程与创作区每项显示三个标签，已有详情页的条目整行可点击。800 px 及以下使用折叠菜单，700 px 及以下的项目网格改为单列。分类控件以各语言的实际文字宽度决定是否使用系统选单。

## 快捷消息

三个首页共用 [表单脚本](../static/js/index.js)。脚本就绪前保留邮件链接。一次只发送一条消息，收到成功响应后，仅当用户未继续编辑时重置表单。20 秒仍未收到确认会停止等待并保留输入，避免自动重发。刷新或离开页面前请自行保留需要的内容，站点不把草稿写入本地存储。

[离线检查](../_tools/contact-smoke.cjs)替换了收件地址和路由标记，并拦截所有 POST 请求。覆盖空白内容、重复提交、发送中编辑、返回错误、网络中断、超时、两种成功回执及脚本不可用时的邮件入口。不会向真实收件人发送消息。

## 双人问卷

[题库和关键词](../_tools/questions.cjs)与[界面模板](../_tools/quiz.cjs)修改后运行 `node _tools/metadata.cjs`。每个语言版本在静态页面中保留介绍与返回链接。脚本会从 23 道题中选出 19 道，两人按同一顺序作答。交接时移除第一轮表单，页面只在内存中保留比较所需的数据。出结果后清除两轮答案，不写入存储或地址栏。

[计分](../static/js/xxh.js)沿用三个维度的 40、40、20 分权重，各维度内的主题均分权重。按未舍入的得分汇总，界面最多显示两位小数。三等分的显示值相加可能与总数相差 0.01 分。比例差在 10 以内按一致计算，超过 10 则按原比例折算。排序题按三个位置逐项比较，社会议题先匹配常见否定表达，再匹配关键词。[浏览器检查](../_tools/quiz-smoke.cjs)覆盖三语计分、漏答定位、信息交接、重试和无脚本时的入口。

## 积分计算器

[三语模板](../_tools/planner.cjs)提供赛季默认值、段位分界和界面文字，修改后运行 `node _tools/metadata.cjs`。页面脚本沿用 `idvRankHistory` 数组，新建的清零记录可单独删除。有效赛季设置存入 `idvRankPlan`。禁用存储或无法读取旧数据时只在内存计算，不覆盖原记录。天数按本地日历计算，保留原版起止日期，结束当天记为 0 天。

同一浏览器的多个标签页通过 `storage` 事件同步记录，恢复缓存页面和记账前会重读最新数据。支持 Web Locks 的浏览器会依次处理同时提交的记录。删除按记录身份匹配，重置确认期间有新记录时会保留最新数据。

## 维护每页的分享信息

1. 在各语言 HTML 的 `<head>` 中修改 `<title>`、`description` 和 `keywords`，保留 `site-meta` 注释边界。维护项目页时，中文、英文和法文使用相同的文件名和相对目录。
2. 在 [artwork.cjs](../_tools/artwork.cjs) 设置封面文件和各语言的画面说明。封面从 `static/resources/` 取用。较长的中文标题可在 [render-social.cjs](../_tools/render-social.cjs) 的 `breaks` 中按词组指定换行。渲染器会检查分行内容与页面标题是否一致。
3. 运行 `node _tools/metadata.cjs`，同步静态 HTML 中的规范网址、语言互链、图标、抓取策略、Open Graph、Twitter Card、JSON-LD 和站点地图。摘要修改后无需重新绘图。新增页面时还要核对 [metadata.cjs](../_tools/metadata.cjs) 中的页面分类。
4. 标题或图片有变时，运行下方渲染命令。指定 HTML 路径可以只更新部分卡片。省略路径时会更新全部。卡片在 `static/resources/social/{zh,en,fr}/` 中，部署时与页面一同提供。论文页取分组标题及篇数，手册页取原始 README 的章节名，改动这些内容也需重新制图。首页项目、书单、钢琴和论文的 JSON-LD 列表由正文生成。没有详情链接的作品只记录标题和位置。
5. 运行 `node --test tests/*.cjs` 和 `git diff --check`。前者包含依赖早期 Git 版本的粒子回归检查。只有静态目录时可独立运行 `node --test tests/portfolio.test.cjs`。

主域名沿用 `https://rayawa.top`。三语首页的规范地址分别为 `/`、`/en/`、`/fr/`。每组语言页面包含自身、另两个语言和默认中文的链接。404 采用 `noindex`，不列入站点地图。独立的 704SDI 查看器只有中文版本。两者都没有生成不存在的翻译链接。保留既有的 `@Rayawa` 分享账号。未推测文章发布日期或更新时间。

各页将同一张 1200 × 630 的 JPEG 作为 Open Graph、X 卡片、缩略图和结构化数据的主图。摘要和绝对网址都出现在首份 HTML 中，抓取时无需执行脚本。微信、QQ、微博、Facebook、LinkedIn、Telegram、Discord 和 X 仍可能因客户端、裁切、访问策略或缓存显示不同效果。未接入需要服务端签名的分享接口。上线后可用 [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) 和 [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) 检查公开链接。

页脚按钮只使用本页的 canonical 地址，不带查询参数或片段。支持 [Web Share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share) 的设备可从系统面板选择应用，主动取消后不触碰剪贴板。其他浏览器使用 [Clipboard.writeText](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)，无权限时显示可选中的链接。导航回归检查使用模拟接口，不会发送分享或改动本机剪贴板。

相关规范见 [Open Graph](https://ogp.me/)、[多语言版本](https://developers.google.com/search/docs/specialty/international/localized-versions)、[结构化数据](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data) 和 [站点地图](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)。

## 可选的离线浏览器检查与制图

在仓库根目录执行。以下示例把可选依赖装到临时目录，浏览器检查和制图时只读取本地文件。已有 Playwright 环境时可直接使用对应的模块和浏览器路径。

```sh
TOOLS_DIR="$(mktemp -d)"
npm install --prefix "$TOOLS_DIR" playwright-core@1.66.1
export NODE_PATH="$TOOLS_DIR/node_modules"
export PLAYWRIGHT_BROWSERS_PATH="$TOOLS_DIR/browsers"
"$TOOLS_DIR/node_modules/.bin/playwright-core" install chromium webkit firefox
node _tools/browser-smoke.cjs
node _tools/input-smoke.cjs
node _tools/section-smoke.cjs
node _tools/thanks-smoke.cjs
node _tools/poster-smoke.cjs
node _tools/reading-smoke.cjs
node _tools/sharing-smoke.cjs
node _tools/share-buttons-smoke.cjs
node _tools/navigation-smoke.cjs
node _tools/font-smoke.cjs
node _tools/contact-smoke.cjs
node _tools/quiz-smoke.cjs
node _tools/planner-smoke.cjs
node _tools/projects-smoke.cjs
node _tools/responsive.cjs chromium
node _tools/responsive.cjs webkit
node _tools/responsive.cjs firefox
node _tools/render-social.cjs projects/AstraPlusCar.html en/projects/AstraPlusCar.html fr/projects/AstraPlusCar.html
```

也可以把 `CHROME_PATH` 设为本机 Chrome 可执行文件路径，运行 `node _tools/browser-smoke.cjs chromium`。脚本分别用正常和减弱动画偏好打开网页，覆盖滚轮停下后的位置、章节跳转、相册切换与放大、浏览器返回归位、切换语言、手机导航、代码横向滚动、表格和积分操作。测试会在页面打开时切换动画偏好，检查粒子是否真正暂停和恢复，不发送联系表单。

设置 `SITE_DIR` 后，浏览器检查改用指定目录，例如本地 `jekyll build --safe --strict_front_matter` 输出的 `_site`。项目区检查分别验证 16 个视口下的目录和网格、六种分类、简介与标签、宽屏预览高度以及缩放前后的键盘焦点。互动检查覆盖空格、方向键、翻页键、细小滚轮增量和 Chromium 模拟触摸。响应式检查可在引擎名后添加一个或多个相对路径，默认对除独立查看器外的 82 页逐一检查 21 个视口。

[手势识别演示](../projects/RockPaperScissors.html)保留 [原始 GIF](../static/resources/rps/rps.gif)。浏览器优先播放 894 × 480、112 帧、8.96 秒的静音 H.264 版本，并提供 VP9 回退。使用带字节范围响应的本地 HTTP 服务器复核播放。减弱动画时须手动播放，用户暂停后滚出再滚入应保留暂停状态。

## 维护三语导航和项目表格

- 普通内页在对应段落上加 `data-reading-anchor`。三种语言使用相同的 `id` 和阅读顺序。切换语言时，[公共脚本](../static/js/common.js)按当前阅读位置选取目标，读者滚过原链接所指的章节后仍能跳到相应段落。
- 长文的 `.pe-toc-inner` 中按顺序放置对应的章节链接，引入 [chapters.js](../static/js/chapters.js)。目录宽度不足时自动增加原生选单。Hi3861 的三语页面都在首份 HTML 中提供同一份中文手册和本地化目录。更改 [Markdown 源文档](../static/resources/openharmony/README.md) 的二级标题时，同步更新 [handbook.cjs](../_tools/handbook.cjs) 的标题、锚点和译名，然后执行 `node _tools/metadata.cjs`。标记正文语言的 `lang="zh-CN"` 和中文正文字体须保留。
- 首页在当前标签页切换语言时，通过 `sessionStorage` 一次性传递项目筛选、布局、相册和播放状态。目标网址须完全匹配，超过 30 秒失效。表单内容不参与传递。禁用存储时仍可通过锚点跳转。
- [开场脚本](../_tools/opening.js)由 [布局工具](../_tools/layout.cjs)内联到三个首页的 `site-opening` 区域，独立于异步加载的表单和粒子脚本。修改后运行 `node _tools/metadata.cjs`。首次进入首页、从其他页面返回首页或切换首页语言时播放 `rayawa.top` 开场。浏览器前进或后退到首页时同样播放，并保留原有阅读位置。刷新、直接打开章节书签、页内跳转和回到顶部都不触发。开启减弱动画时跳过开场。
- 开场自动播完，期间点击、触摸、按键和滚轮不能跳过动画或操作下方内容。浏览器仍可恢复阅读位置。首页顶部最多等首图 1.4 秒，动画异常时 2.1 秒后解除遮罩。开场结束后保留隐藏的动画元素，供浏览器从前进后退缓存恢复页面时复用。
- 桌面首页的[滚动滑块](../static/js/common.js)浮在照片上方，滚动或悬停时显示，支持拖动。触屏设备和系统强制颜色模式沿用原生滚动条。各章节共用文档滚动位置。
- 从详情页点击“项目”回首页时，仅在同一标签页、来源项目匹配且不超过 30 分钟时恢复筛选和布局。浏览器返回另用当前历史条目恢复离开时的位置。目录和网格的样式在 [work.css](../static/css/work.css)，筛选、编号和图文联动在 [work.js](../static/js/work.js)，跨页位置恢复在 [home.js](../static/js/home.js)。
- 首页只有一个文档滚动条。[home.js](../static/js/home.js) 以板块顶端和末屏为边界。自述、项目和相册里先逐像素阅读，超过本板的滚动量停在边缘。同方向继续滚动，有效输入累计 48 像素后进入下一板，反向返回上一板末屏。转场中允许反向，触控板的惯性尾段不应触发第二次翻页。切换项目布局、换语言和窗口缩放后使用实际内容高度。
- 宽屏图文目录在主要项目末行进入可视区时停住。触控板的连续滚动按实际行高移动右侧高亮，跨过行边界就切换左侧预览。手指停下后高亮回到行中心，已累计的距离保留。单次大幅滚轮输入或翻页键每次切换一项。滚到最后一项的中心后，剩余距离用于浏览课程与创作，反向滚动按相反次序回看。整屏翻页的惯性保护只在章节边界生效。网格和触屏列表按文档正常滚动。
- 空格和翻页键按阅读方向逐屏移动，停靠时还可以用上下方向键切换项目。触屏保留系统原生拖拽、惯性与缩放；滚动停稳在板块过渡区间内时，按滑动方向和跨度平滑吸附到相邻板块边界，长文中段保持自由滚动，地址栏伸缩不触发拉回。联系区、页脚、表单、打开的菜单和灯箱保留原生操作。减弱动画时保留宽屏目录的逐项浏览，其他板块使用自由滚动。
- [转场脚本](../static/js/route.js) 在首次绘制前注册。由[元数据工具](../_tools/metadata.cjs)把受动画偏好控制的 `@view-transition` 写进文档头，避免外部样式尚未加载时浏览器跳过转场。带片段的链接和浏览器后退、前进优先恢复阅读位置。
- 需要在窄屏逐条阅读的表格使用 `<table data-stack>`。请用单行表头，保持每行列数相同，避免合并单元格。脚本从原表头提取字段名，窄屏显示名称、状态及其余字段，宽屏沿用原表格。短数值表无需加此属性。

## 中文字体与照片

中文使用本地 WOFF2 子集。中文首页的中文正文和标题文件合计约 267 KiB。普通英法页面使用约 14 KiB 的中文标签字体，保留中文原稿的 Hi3861 手册使用完整正文子集。首页首次从顶部进入时，浏览器可在字体就绪前跳过远处章节的排版。带锚点的链接、返回操作和读者主动操作均使用实际章节高度。

三联入口、项目海报和摄影海报共用 `.home-bridge-stage::before` 的单色遮罩。中文海报使用现有的 Noto Sans SC 可变字重。序号和英法文共用约 8.5 KiB 的 [Archivo](https://github.com/google/fonts/tree/main/ofl/archivo) 子集。若这些文字缺字，下载原始可变字体并运行 `python3 _tools/subset-fonts.py --poster 'Archivo[wdth,wght].ttf'`，保留[字体许可](../static/vendor/archivo/OFL.txt)。海港首屏沿用独立的字体和遮罩。

改动中文、样式中的字体选择器或动态界面文字后，运行 `python3 _tools/subset-fonts.py --check`。只检查覆盖范围时无需下载源字体。缺字时将 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 与 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 的可变 TTF 分别保存为同一目录下的 `NotoSansSC.ttf`、`NotoSerifSC.ttf`，运行 `python3 _tools/subset-fonts.py 字体目录`。保留两个 OFL 许可文件。更改标题选择器时，同步更新脚本中的标题范围。

图标使用仓库中原有的 Font Awesome Free 6.4.0。新增图标时，在完成模板同步后运行 `python3 _tools/subset-icons.py`。脚本根据三语 HTML、页面脚本和样式里的字符编码生成 [icons.css](../static/css/icons.css) 和三份改名的 WOFF2，保留[原始字体、样式和许可](../static/vendor/fontawesome/LICENSE.txt)。使用 FontTools 4.60.2 与 Brotli 1.2.0 或更新的 1.2.x 版本。提交前检查生成的字形是否覆盖新增的类名。

页面插图或应用图标改动后，使用 Node 与 `sharp@0.35.6` 执行 `node _tools/images.cjs`。脚本补充固有尺寸，为选定的大图生成 [WebP 副本](../static/resources/responsive/)，同时保留原有 `src`。若替换了宽高比不同的图片，还应修改已声明的尺寸。相册原图和电路图保持原有分辨率。测试会核对副本的实际宽度、引用及元数据。

首页相册收录 12 张照片，三种语言的顺序一致。替换照片时，核对首页封面、章节海报、其他页面及分享卡片的用图，同一画面的裁切版和不同格式也算重复。先在副本上处理方向及色彩空间，再导出无拍摄信息的 WebP 和缩略图。主图与缩略图通过 `data-thumb` 配对。

首页的 11 张项目和生活封面使用同名 WebP，文件合计从 6,994,258 字节降到 521,140 字节，减少约 92.5%。原始 PNG 继续留在 `static/resources/main_page/`，供分享图渲染和旧链接使用。这个比例只统计这 11 张封面。

## 验证与交接

结构重点、脚本同步与本地检查范围见[本轮验收记录](verification.md)。上述脚本不会向外部网站发送表单或调用真实的系统分享面板。浏览器模拟不能替代真实设备和社交应用的验收。
