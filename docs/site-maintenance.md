# 页面、分享卡片和交互检查

站点可直接由静态服务器提供。以下工具只在维护和检查时使用，浏览网页不需要 Node、Python 或在线字库。设计选型、下载包与许可见[设计来源](design-sources.md)。

## 共用导航与页脚

编辑 [_tools/layout.cjs](../_tools/layout.cjs) 后运行 `node _tools/metadata.cjs`。命令会同时更新各页的 `site-navigation`、`site-directory` 和 `site-meta` 注释区间。保留这些边界，不要手改区间里的生成结果。主内容区须有唯一的 ID 和 `tabindex="-1"`，以便跳过导航。独立查看器和 404 保留原有入口。全屏互动课保留自己的底部操作栏。

桌面端的侧栏和图片跟随文档滚动。可悬停的精确指针在宽度至少 960 px、高度至少 680 px 时采用并排项目预览。触屏或短屏仍在每条标题旁显示封面。900 px 及以下的自述改为单列，800 px 及以下使用折叠菜单，700 px 及以下的项目网格改为单列。分类控件以各语言的实际文字宽度决定是否使用系统选单。

## 快捷消息

三个首页共用 [表单脚本](../static/js/index.js)。脚本就绪前保留邮件链接。一次只发送一条消息，收到成功响应后，仅当用户未继续编辑时重置表单。20 秒仍未收到确认会停止等待并保留输入，避免自动重发。刷新或离开页面前请自行保留需要的内容，站点不把草稿写入本地存储。

[离线检查](../_tools/contact-smoke.cjs)替换了收件地址和路由标记，并拦截所有 POST 请求。覆盖空白内容、重复提交、发送中编辑、返回错误、网络中断、超时、两种成功回执及脚本不可用时的邮件入口。不会向真实收件人发送消息。

## 双人问卷

[题库和关键词](../_tools/questions.cjs)与[界面模板](../_tools/quiz.cjs)修改后运行 `node _tools/metadata.cjs`。每个语言版本在静态页面中保留介绍与返回链接。脚本会从 23 道题中选出 19 道，两人按同一顺序作答。交接时移除第一轮表单，页面只在内存中保留比较所需的数据。出结果后清除两轮答案，不写入存储或地址栏。

[计分](../static/js/xxh.js)沿用三个维度的 40、40、20 分权重，各维度内的主题均分权重。按未舍入的得分汇总，界面最多显示两位小数。三等分的显示值相加可能与总数相差 0.01 分。比例差在 10 以内按一致计算，超过 10 则按原比例折算。[浏览器检查](../_tools/quiz-smoke.cjs)包含这两种情况以及漏答定位、信息交接、重试和无脚本时的入口。

## 积分计算器

[三语模板](../_tools/planner.cjs)提供赛季默认值、段位分界和界面文字，修改后运行 `node _tools/metadata.cjs`。页面脚本沿用 `idvRankHistory` 数组，新建的清零记录可单独删除。有效赛季设置存入 `idvRankPlan`。禁用存储或无法读取旧数据时只在内存计算，不覆盖原记录。天数按本地日历计算，保留原版起止日期，结束当天记为 0 天。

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

设置 `SITE_DIR` 后，浏览器检查改用指定目录，例如本地 `jekyll build --safe --strict_front_matter` 输出的 `_site`。项目区检查分别验证 16 个视口下的目录和网格、六种分类、简介开合、宽屏预览高度以及缩放前后的键盘焦点。互动检查覆盖空格、方向键、翻页键、细小滚轮增量和 Chromium 模拟触摸。响应式检查可在引擎名后添加一个或多个相对路径，默认对除独立查看器外的 82 页逐一检查 21 个视口。

[手势识别演示](../projects/RockPaperScissors.html)保留 [原始 GIF](../static/resources/rps/rps.gif)。浏览器优先播放 894 × 480、112 帧、8.96 秒的静音 H.264 版本，并提供 VP9 回退。使用带字节范围响应的本地 HTTP 服务器复核播放。减弱动画时须手动播放，用户暂停后滚出再滚入应保留暂停状态。

## 维护三语导航和项目表格

- 普通内页在对应段落上加 `data-reading-anchor`。三种语言使用相同的 `id` 和阅读顺序。切换语言时，[公共脚本](../static/js/common.js)按当前阅读位置选取目标，读者滚过原链接所指的章节后仍能跳到相应段落。
- 长文的 `.pe-toc-inner` 中按顺序放置对应的章节链接，引入 [chapters.js](../static/js/chapters.js)。目录宽度不足时自动增加原生选单。Hi3861 手册的目录在 Markdown 加载后生成，修改二级标题时同步更新 [hi3861-readme.js](../static/js/hi3861-readme.js) 中的标题、锚点和译名。
- 首页在当前标签页切换语言时，通过 `sessionStorage` 一次性传递项目筛选、展开项、相册和播放状态。目标网址须完全匹配，超过 30 秒失效。表单内容不参与传递。禁用存储时仍可通过锚点跳转。
- 从详情页点击“项目”回首页时，仅在同一标签页、来源项目匹配且不超过 30 分钟时恢复筛选和布局。浏览器返回另用当前历史条目恢复离开时的位置。目录和网格的样式在 [work.css](../static/css/work.css)，筛选、编号、折叠和图文联动在 [work.js](../static/js/work.js)，跨页位置恢复在 [home.js](../static/js/home.js)。
- 首页保留浏览器原生滚动。滚轮或触摸滚动停止 180 毫秒后，若同方向移动至少 72 像素且接近章节入口，最多补齐 48 像素、视口高度的 6% 和本次位移的三分之一中的最小值。键盘、缩放、表单、弹窗和减弱动画模式不触发对齐。带锚点的跳转和历史返回优先恢复阅读位置，常规转场由 [route.js](../static/js/route.js) 和 [common.css](../static/css/common.css) 管理。
- 需要在窄屏逐条阅读的表格使用 `<table data-stack>`。请用单行表头，保持每行列数相同，避免合并单元格。脚本从原表头提取字段名，窄屏显示名称、状态及其余字段，宽屏沿用原表格。短数值表无需加此属性。

## 中文字体与照片

中文使用本地 WOFF2 子集。中文首页只需加载自己的正文和标题文件，目前合计约 267 KiB。普通英法页面使用约 14 KiB 的中文标签字体，保留中文原稿的 Hi3861 手册使用完整正文子集。首页首次从顶部进入时，浏览器可在字体就绪前跳过远处章节的排版。带锚点的链接、返回操作和读者主动操作均使用实际章节高度。

改动中文、样式中的字体选择器或动态界面文字后，运行 `python3 _tools/subset-fonts.py --check`。只检查覆盖范围时无需下载源字体。缺字时将 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 与 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 的可变 TTF 分别保存为同一目录下的 `NotoSansSC.ttf`、`NotoSerifSC.ttf`，运行 `python3 _tools/subset-fonts.py 字体目录`。保留两个 OFL 许可文件。更改标题选择器时，同步更新脚本中的标题范围。

图标使用仓库中原有的 Font Awesome Free 6.4.0。新增图标时，在完成模板同步后运行 `python3 _tools/subset-icons.py`。脚本根据三语 HTML、页面脚本和样式里的字符编码生成 [icons.css](../static/css/icons.css) 和三份改名的 WOFF2，保留[原始字体、样式和许可](../static/vendor/fontawesome/LICENSE.txt)。使用 FontTools 4.60.2 与 Brotli 1.2.0 或更新的 1.2.x 版本。提交前检查生成的字形是否覆盖新增的类名。

页面插图或应用图标改动后，使用 Node 与 `sharp@0.35.6` 执行 `node _tools/images.cjs`。脚本补充固有尺寸，为选定的大图生成 [WebP 副本](../static/resources/responsive/)，同时保留原有 `src`。若替换了宽高比不同的图片，还应修改已声明的尺寸。相册原图和电路图保持原有分辨率。测试会核对副本的实际宽度、引用及元数据。

新增摄影作品先在副本上处理方向及色彩空间，再导出无拍摄信息的 WebP 和缩略图。相册主图与缩略图通过 `data-thumb` 配对。检查原件、网页副本和分享图时要分开核对。仓库内的旧照片仍使用历史文件名，此次没有改写 Git 历史。

首页的 11 张项目和生活封面使用同名 WebP，文件合计从 6,994,258 字节降到 521,140 字节，减少约 92.5%。原始 PNG 继续留在 `static/resources/main_page/`，供分享图渲染和旧链接使用。这个比例只统计这 11 张封面。

## 改版前的本地验证记录

|范围|结果|
|---|---|
|静态文档|17 项 Node 测试通过。检查 83 页的规范地址、语言互链、Open Graph、Twitter Card、结构化数据和 83 张独立的 1200 × 630 JPEG，核对相册和封面副本中的元数据。站点地图列入 82 页。|
|正文保留|对照最初的 82 页，忽略空白后，8,520 个非空正文片段都能在相应页面找到。630 个按页去重的链接或媒体目标中，616 个地址不变，14 处改用同名 WebP。对照更换封面后的检查点，9,254 个正文片段、952 个链接或媒体目标与 809 个原有 ID 均保留。|
|响应式|Chrome 159、WebKit 27.2、Firefox 162 各检查 82 页，宽度为 320、375、390、550、667、768、801、844、900、932、959、960、1024、1280、1440、1920 像素，含三种手机横屏。3,936 个组合未发现页面横向溢出、意外裁切、图片错误、重复 ID、失效页内锚点或缺失图标。|
|项目目录|三语首页 × 三种引擎 × 13 个宽度 × 两种布局 × 六个筛选项 × 展开和收起两种状态，共 2,808 组检查通过。逐项核对了标题、技术栈、简介与原有链接。|
|真实入口|从首页提示进入自述、切换语言、浏览项目、打开详情、分别使用历史返回与项目链接、进入相册和页尾。桌面与手机视口分别检查正常及减弱动画，三种引擎共 12 组流程、192 个检查点。另复测快速进入内页章节后切换语言 66 次。|
|滚动与动画|三种引擎的正常和减弱动画回归流程共 6 组均通过。Chrome 模拟触控另完成 16 项测试，含按住、松开、反向拖动、正文滚动及相册手势。实测距离入口还剩 32 像素时只在松手后对齐，减弱动画下位置不变。|
|可访问性|Chrome 中对 82 页的初始状态分别在 390 和 1280 像素运行 axe-core。164 个组合在所选 WCAG 2.0、2.1 A/AA 自动规则下均未报告违规。|
|来源|按[校验清单](design-archives.sha256)核对 36 份下载包，SHA-256 全部匹配。采用和仅供比较的示例分别列于[设计来源](design-sources.md)。|

## 先前检查点

此前针对 7 组三语长文检查了 756 次章节跳转。Chrome 两次连续运行分别完成 250 次和 243 次跳转后提前关闭。按文章分两批重跑后，108 次与 144 次跳转均通过。统计仅计入两批完整结果。WebKit 和 Firefox 各连续完成 252 次。同期还完成 48 次返回归位、300 次表格布局检查和 60 次粒子状态检查。

上一轮另检查过 63 组三语首页流程、174 项内页交互和独立查看器。三种引擎分别验证了 1366、390、320、844 像素下的 WebGL2 加载与二维切换，并在 Chrome 模拟 WebGL 不可用时验证了静态预览和二维操作。本轮仅更新查看器头部的站点和分享信息，已逐字节核对 `</head>` 后的内容及模型数据与检查点一致。

以上结果来自本地文件、无头浏览器和模拟视口。浏览器脚本覆盖主要回归流程，完整的多尺寸统计来自单独的批量检查。未进行真机、人工读屏、线上社交平台抓取、实际表单投递或发布验证。
