# 页面、分享卡片和交互检查

站点可直接由静态服务器提供。以下工具只在维护和检查时使用，浏览网页不需要 Node、Python 或在线字库。设计选型、下载包与许可见[设计来源](design-sources.md)。

## 维护每页的分享信息

1. 在各语言 HTML 的 `<head>` 中修改 `<title>`、`description` 和 `keywords`，保留 `site-meta` 注释边界。维护项目页时，中文、英文和法文使用相同的文件名和相对目录。
2. 在 [artwork.cjs](../_tools/artwork.cjs) 设置封面文件和各语言的画面说明。封面从 `static/resources/` 取用。较长的中文标题可在 [render-social.cjs](../_tools/render-social.cjs) 的 `breaks` 中按词组指定换行。渲染器会检查分行内容与页面标题是否一致。
3. 运行 `node _tools/metadata.cjs`，同步静态 HTML 中的规范网址、语言互链、图标、抓取策略、Open Graph、Twitter Card、JSON-LD 和站点地图。摘要修改后无需重新绘图。新增页面时还要核对 [metadata.cjs](../_tools/metadata.cjs) 中的页面分类。
4. 标题或图片有变时，运行下方渲染命令。指定 HTML 路径可以只更新部分卡片。省略路径时会更新全部。卡片在 `static/resources/social/{zh,en,fr}/` 中，部署时与页面一同提供。
5. 运行 `node --test tests/*.cjs` 和 `git diff --check`。前者包含依赖早期 Git 版本的粒子回归检查。只有静态目录时可独立运行 `node --test tests/portfolio.test.cjs`。

主域名沿用 `https://rayawa.top`。三语首页的规范地址分别为 `/`、`/en/`、`/fr/`。每组语言页面包含自身、另两个语言和默认中文的链接。404 采用 `noindex`，不列入站点地图。独立的 704SDI 查看器只有中文版本。两者都没有生成不存在的翻译链接。保留既有的 `@Rayawa` 分享账号。未推测文章发布日期或更新时间。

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
node _tools/render-social.cjs projects/AstraPlusCar.html en/projects/AstraPlusCar.html fr/projects/AstraPlusCar.html
```

也可以把 `CHROME_PATH` 设为本机 Chrome 可执行文件路径，运行 `node _tools/browser-smoke.cjs chromium`。测试覆盖滚轮停下后的实际位置、跨章节跳转、相册切换与放大、方向键、浏览器返回归位、法语切换、手机导航和减弱动画模式。测试不发送联系表单。

## 中文字体与照片

中文标题与正文的 WOFF2 文件是站点用字子集。新增中文文本后，可将 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 与 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 的可变 TTF 分别保存为同一个目录下的 `NotoSansSC.ttf`、`NotoSerifSC.ttf`。在装有 FontTools 4.60.2 和 Brotli 的 Python 环境中执行 `python3 _tools/subset-fonts.py 字体目录`。检查输出中是否报告缺字，并保留随字体提供的 OFL 文本。

新增摄影作品先在副本上处理方向及色彩空间，再导出无拍摄信息的 WebP 和缩略图。相册主图与缩略图通过 `data-thumb` 配对。检查原件、网页副本和分享图时要分开核对。仓库内的旧照片仍使用历史文件名，此次没有改写 Git 历史。

## 本轮本地验证

|范围|结果|
|---|---|
|静态文档|83 页与 83 张 1200 × 630 JPEG。检查规范地址、互链、结构化数据、图片实测尺寸和相册元数据。站点地图列入 82 页。|
|正文保留|逐页按忽略空白后的文本比对原 82 页，8,520 个非空正文文本片段与 630 个按页去重的原链接或媒体目标均能找到。独立查看器的三段内嵌图片及模型数据与原件一致。|
|响应式|Chrome 159、WebKit 27.2、Firefox 162 各检查 82 页。宽度为 320、375、390、550、768、801、900、1024、1280、1440、1920 像素。2,706 个组合未发现页面横向溢出、意外裁切、图片错误、重复 ID、失效页内锚点或缺失图标。代码块和表格允许在容器内滚动。|
|交互|三语首页在每个引擎的 7 种视口完成 63 组流程。内页在 390 与 1366 像素完成共 174 项检查。表单使用拦截的模拟响应。另测正常和减弱动画模式、快速切图、键盘、Chrome 触控事件、前进后退。|
|独立查看器|三种引擎分别验证 1366、390、320、844 像素下的 WebGL2 三维加载与二维切换，并在 Chrome 模拟 WebGL 不可用时验证静态预览及二维操作。|
|可访问性抽查|对中英文首页、四个项目页、书单、钢琴、致谢和 404 使用 axe-core 检查部分 WCAG 2.0、2.1 A/AA 规则。修正 EN 和 FR 可见标签与可访问名称的对应关系。|

以上结果来自本地无头浏览器和模拟视口。未进行真机、线上社交平台抓取、实际表单投递或发布验证。
