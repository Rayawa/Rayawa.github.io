# Ray Chen 个人网站设计与源码出处

## 本轮对照与实际操作

- 从 [Hamish Williams 的首页](https://hamishw.com/) 进入 Projects，观察序号、导航高亮和项目图片何时切换，阅读 [project-summary.jsx](https://github.com/HamishMW/portfolio/blob/master/app/routes/home/project-summary.jsx) 和[项目样式](https://github.com/HamishMW/portfolio/blob/master/app/routes/home/project-summary.module.css)。本站将短屏预览限制在可读高度，标题、当前行和详情链接同步，焦点停在预览链接时保留其目的地。
- 在 [GUI Challenges 轮播](https://gui-challenges.web.app/carousel/dist/)点选第二张缩略图，检查图片位置、选中态和键盘焦点，对照 [carousel.js](https://github.com/argyleink/gui-challenges/blob/main/carousel/carousel.js)。本站把上下方向键映射到缩略图实际所在行，适应手机横排与桌面双列。图注和序号跟随选图，纵向手势可以继续阅读。
- 参考 [VitePress 的文档](https://vitepress.dev/guide/markdown)及其 [outline.ts](https://github.com/vuejs/vitepress/blob/main/src/client/theme-default/composables/outline.ts) 处理目录偏移的做法，对照 [Starlight 文档](https://starlight.astro.build/guides/authoring-content/)及其[移动目录组件](https://github.com/withastro/starlight/blob/main/packages/starlight/src/components/MobileTableOfContents.astro)。长篇自述在手机上提供四个直达链接。开发手册在 HTML 内列出六个章节，以样式预留目录高度，脚本可用时再测量实际遮挡范围。
- 按照 [Chrome 跨文档转场说明](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)检查两端是否及时声明转场。延迟外部样式复现了进入详情页时浏览器跳过转场的现象。把偏好判断和声明提前到 HTML 头部，保留锚点直达及减弱动画时的原生导航。
- 参照 [web.dev 关于跳过屏外内容排版的说明](https://web.dev/articles/content-visibility)，在首屏跳过导航索引对远处标题的测量。项目分类同时观察按钮和容器的宽度，避免在字体加载回调里强制计算整片项目区的布局。

## 延续的版式与交互参考

- 对照 [Anthony Fu 的项目页](https://antfu.me/projects)、[内容清单](https://github.com/antfu/antfu.me/blob/main/pages/projects.md)和[顶栏](https://github.com/antfu/antfu.me/blob/main/src/components/NavBar.vue)。本站继续用静态正文维护作品顺序，直接从卡片生成搜索引擎可读的项目列表，避免单独维护另一份目录。
- 对照 [Brittany Chiang 的个人网站](https://brittanychiang.com/)和[项目区源码](https://github.com/bchiang7/v4/blob/master/src/components/sections/projects.js)。本站的网格和目录可切换，减弱动画时仍可筛选项目和使用键盘浏览。
- 对照 [Tania Rascia 的项目页](https://www.taniarascia.com/projects/)和[卡片源码](https://github.com/taniarascia/taniarascia.com/blob/eb61b7f11a2d32dac73db123fd072b9e6a3641e7/src/pages/projects.js)。横向比较时，统一的操作行位置有助于快速找到入口。本站在多列视图中用 [CSS 子网格](https://web.dev/articles/css-subgrid)对齐标题、可选奖项和简介，让不同长度的简介自然换行。
- 对照 [Adam Argyle 的轮播示例](https://gui-challenges.web.app/carousel/dist/)、[样式](https://github.com/argyleink/gui-challenges/blob/main/carousel/carousel.css)和[脚本](https://github.com/argyleink/gui-challenges/blob/main/carousel/carousel.js)。本站只让当前缩略图进入 Tab 顺序，用方向键、Home 和 End 选择照片，纵向滑动仍滚动文档。没有将横向轮播的强制吸附用在整页。
- [Lee Robinson 的个人简介](https://leerob.com/)提供了长短介绍并存的阅读例子。本站的总览用四组兴趣和三项数据介绍个人情况。读者可以从总览直接进入完整自述，按四个小节连续阅读。

对照 [WAI 的展开式导航示例](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)与 [Adam Argyle 的导航示例](https://web.dev/articles/codelab-building-a-sidenav-component)、[按键处理](https://github.com/argyleink/gui-challenges/blob/main/sidenav/app/js/index.js)和[窄屏样式](https://github.com/argyleink/gui-challenges/blob/main/sidenav/app/css/sidenav.css)。本站使用普通导航链接与一个展开按钮，Escape 关闭后回到按钮，打开菜单不增加历史条目。

留言反馈参考 [WAI 的表单通知示例](https://www.w3.org/WAI/tutorials/forms/notifications/)和 [ARIA22 状态区域](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22)。提交结果显示在表单旁，读屏软件能收到状态变化，读者可以继续编辑。

双人问卷对照 [GOV.UK 单选示例](https://design-system.service.gov.uk/components/radios/)、[组件模板](https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/components/radios/template.njk)和 [WAI 的表单分组说明](https://www.w3.org/WAI/tutorials/forms/grouping/)。选择题和比例题使用字段组及题干，错误提示关联到输入框。进度区可直接跳到未作答的题目。

本轮仅对照版面和实现思路，未引入上述项目的新代码、图片或运行依赖。旧版本的下载包及许可记录如下。

## 既有设计来源

此前对照了 36 个下载包。以下 22 个示例影响了站点的布局或交互，14 个仅供对照。模板署名、原作链接及适配说明集中在下表，许可见[许可与素材](#许可与素材)。[下载包校验清单](design-archives.sha256)中的文件名为本次本地别名。仓库只保留本站实现、所需许可和校验值。

## 取舍与适配

原首页的海港航拍、英文标语、深色背景和末尾粒子决定了整站的视觉基调。个人总览保留原有的四组兴趣与配图，链接直达完整自述。13 段自述按原顺序铺开，另保留结语、签名和日期。项目区用同一份内容提供图文目录和网格。三种语言继续使用独立 HTML，各项目保留原有演示控件。

|下载名与作者页面|查看的源码|本站如何调整|
|---|---|---|
|luther · [StyleShout Luther](https://styleshout.com/free-templates/luther/)|`Luther_1_0_0/index.html` 的 `.s-about`、`.folio-list`|当前专注、技术轨迹与钢琴曲目采用左侧章节、右侧条目。个人自述通栏排版。|
|hudson · [StyleShout Hudson](https://styleshout.com/free-templates/hudson/)|`Hudson_1_0_0/index.html` 的 `.s-about__list`、`.entry__thumb`|总览先显示 Ray 的原文，四组兴趣共用一块版面，选择时同步换图。|
|monica · [StyleShout Monica](https://styleshout.com/free-templates/monica/)|`Monica_1_0_0/single.html` 的文章头部、正文、`.post-nav`|项目页拆分题头与长文，前后项目继续使用三语的相对链接。|
|waldo · [StyleShout Waldo](https://styleshout.com/free-templates/waldo/)|`Waldo_1_0_0/js/main.js` 的 `ssScrollSpy` 和移动端菜单|切换语言前，根据实际滚动位置和固定导航的高度寻找对应段落。三种语言内容长短不同，以共同锚点配对。|
|tocbot · [Tim Scanlin 的 Tocbot 示例及源码](https://github.com/tscanlin/tocbot/tree/e50da5fe0c7bad4bf2224c8967f34b71508dd5a1)|`src/components/Template/Tocbot/index.js`、`src/js/update-toc-scroll.js` 与 `src/scss/_tocbot-responsive.scss`|在[章节脚本](../static/js/chapters.js)中将侧栏对应到站点横向目录。窄屏使用原生选单，保留滑动与跳转链接。Hi3861 手册按实际标题生成静态目录。|
|tablesaw · [Filament Group 的 Tablesaw 示例](https://www.filamentgroup.com/lab/tablesaw.html) · [源码](https://github.com/filamentgroup/tablesaw/tree/01814b2e139224f7330fe098e87b664d472b77b2)|`demo/stack.html`、`src/tables.stack.js` 和 `src/tables.stack-mixin.scss`|在窄屏按条目展示硬件与平台对照表，列名取自原始表头，状态与名称同行。保留同一份表格及列标题，简短的数值表继续按列对照。|
|story · [AJ / HTML5 UP Story](https://html5up.net/story)|`index.html` 的 `.banner`、`.spotlight`|个人介绍、项目题头共用图文分栏，手机先读文字。图表保留完整比例。|
|lens · [AJ / HTML5 UP Lens](https://html5up.net/lens)|`#thumbnails`、`assets/js/main.js`|相册把缩略图与主图分开，保留原作品链接，支持触摸、键盘、放大和返回焦点。|
|hyperspace · [AJ / HTML5 UP Hyperspace](https://html5up.net/hyperspace)|`assets/js/main.js` 的侧栏、`active-locked`|改为顶部导航。点击远处章节时锁定目标高亮，滚动结束后由实际阅读位置接管。大图属于下一章节。|
|compression · [TemplateMo Compression](https://templatemo.com/tm-620-compression)|`templatemo_620_compression/index.html` 的 `.panel` 与背景|三个摄影入口在桌面随焦点展开，窄屏堆叠，文字和链接始终可用。|
|folio · [TemplateMo Folio Slideshow](https://templatemo.com/tm-625-folio-slideshow)|`templatemo_625_folio_slideshow/index.html` 的索引、跨页和尾注|采用编号、作品索引、图注与联系区，移除整页幻灯限制，支持直接进入章节。|
|menu · [Manoela Ilic / Codrops Menu to Grid](https://tympanus.net/codrops/2022/09/19/menu-to-grid-layout-animation/) · [源码](https://github.com/codrops/MenuToGrid/tree/f94d1dadf23b7991a2f2d4921628b00ead223584)|`src/index.html`、`src/css/base.css` 的图片单元和预览|在宽屏目录中用标题切换预览，课程和创作保留作品名称、标签和已有链接。|
|stack · [Codrops Content Layout Transition](https://github.com/codrops/ContentLayoutTransition/tree/ef96cdc22f1d7b8b426f73283c6c70e163eb9b29)|`src/js/slideshow.js` 中记录几何位置、移动节点和还原布局的流程|相册放大前测量照片实际可见区域，沿用同一个相册节点和占位，按成图比例过渡。项目筛选只对列表做短过渡。未引入 GSAP。|
|brittany · [Brittany Chiang](https://brittanychiang.com/) · [Portfolio v4 源码](https://github.com/bchiang7/v4/tree/539cef0bf60cad438499a69d76dba2c27cc16c9a)|`src/components/nav.js`、`src/hooks/useScrollDirection.js`、`src/styles/TransitionStyles.js`|参考编号标题和按方向调整导航的做法。仅在高度紧张且没有章节栏时收起，向上滚动、键盘聚焦可恢复。|
|hamish · [Hamish Williams](https://hamishw.com/) · [Portfolio 源码](https://github.com/HamishMW/portfolio/tree/b7444bc16216f38c64f4afb8d2f53b8c4cbb2bda)|`app/routes/home/home.jsx`、`project-summary.module.css`、`app/components/transition`|将图文出现时机与视口关联，首屏和锚点直接可读，离屏滚动提示停用。用浏览器原生过渡连接页面，导航保持稳定。|
|simplefolio · [Jacobo Martínez 的 Simplefolio](https://github.com/cobiwave/simplefolio/tree/b46fb2c53dc2e23f0236a8c1a378d2f3e7dc2591)|`index.html` 的 `#projects`、`src/styles.css` 和 `src/scripts/scrollAnimations.js`|提取编号、主图、项目名称和工具清单的层级。将逐项交替排版改为固定阅读轴线，网格保留 16:10 图片比例。|
|rapid · [Codrops Rapid Image Hover Menu Effects](https://github.com/codrops/RapidImageHoverMenuEffects/tree/16efa4884dffd30d6bc1cdee6702f2528f3354dc)|`src/index3.html`、`src/js/demo3/menuItem.js` 的条目与图片关联|把跟随光标的图片移到固定的预览位置。鼠标、键盘焦点与滚动均能触发预览。触屏时图片始终跟着对应项目。|
|switch · [Codrops On-Scroll Animation and View Switch](https://github.com/codrops/OnScrollViewSwitch/tree/dd8941a1ea08d5892010fcf9bc7470607b024fc6)|`src/js/index.js` 的网格切换与复位、`src/css/base.css`|切换布局时将同一批图片链接放入预览区或归还各自的条目，保留筛选条件。站内不加载示例的 Lenis、GSAP 或 Flip。|
|mdn · [MDN CSS Scroll Snap 示例](https://github.com/mdn/css-examples/tree/51c8a0a871c4f1bbfba92403b491f897d968d2d8/scroll-snap)|`mandatory-proximity.html`、`scroll-padding-sticky.html`、`scroll-margin.html`|比较根容器的强制与邻近吸附，采用顶部留白和章节边距计算对齐点。测试中较小的反向滚动会被原生邻近吸附拉回，本站只在滚动结束且仍朝向章节入口时做一次短距离对齐。|
|bramus · [Bramus Van Damme 的 View Transitions Demos](https://github.com/bramus/view-transitions-demos/tree/ece40d4f68968eca6f56e33f3120bb2d2a892cea/src/stack-navigator/mpa)|`stack-navigator/mpa/scripts.js`、`mpa.css` 与 `profiles/mpa/scripts.js`|根据目标与来源页面区分进入、返回、换页和语言切换。保留真实链接、浏览器历史与固定导航。语言切换时淡入淡出，带章节锚点的内页直接定位。|
|scrollama · [Russell Samora 的 Scrollama](https://github.com/russellsamora/scrollama/tree/afab8ab2509a7e0112bee4bd7c131eafc50ffc3a)|`docs/sticky-side/index.html`、`src/entry.js` 的观察区域与激活条目|宽屏目录按吸顶栏下方的首个可读标题同步预览。末行进入视口后，左右两栏停在原处，滚动逐项切换剩余预览。|
|avana · [Avana Vana 的 Selected Work](https://github.com/avanavana/selected-work/tree/6d8697a0c0989cde1131c6ad1277f957e610d2f1)|`src/components/Gallery.tsx` 的分类、浏览位置与回访状态|从项目详情的“项目”链接返回时，恢复原筛选和布局。仅在同标签页、来源匹配、30 分钟内有效，不保存项目图片或联系表单。|

实现集中在 [common.css](../static/css/common.css)、[common.js](../static/js/common.js)、[home.css](../static/css/home.css)、[work.css](../static/css/work.css)、[index.js](../static/js/index.js)、[home.js](../static/js/home.js)、[portfolio.css](../static/css/portfolio.css) 与 [project-editorial.js](../static/js/project-editorial.js)。没有复用示例中的照片、个人履历、品牌或项目介绍。浏览器支持时使用[跨文档 View Transitions](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)，其他情况沿用普通链接。首页在板块边界处理滚轮与触控板的翻板手势，联系、页脚和内页使用原生滚动。

## 仅作比较

|下载名与来源|查看内容与取舍|
|---|---|
|amber · [TemplateMo Amber Folio](https://templatemo.com/tm-615-amber-folio)|`index.html`、`templatemo-amber-script.js` 的暖色作品展示与筛选，Ray 的冷色航拍更适合现有色板。|
|bigpicture · [HTML5 UP Big Picture](https://html5up.net/big-picture)|整屏摄影分镜。在项目密度较高的页面保留自然文档高度。|
|multiverse · [HTML5 UP Multiverse](https://html5up.net/multiverse)|满屏图墙与弹层。相册在放大和退出时保留当前照片与图注。|
|forty · [HTML5 UP Forty](https://html5up.net/forty)|`landing.html` 的交替图文。技术长文更适合连续的同侧阅读轴线。|
|read-only · [HTML5 UP Read Only](https://html5up.net/read-only)|常驻个人侧栏与长文。为宽表格和实拍图保留横向空间。|
|prologue · [HTML5 UP Prologue](https://html5up.net/prologue)|`assets/js/main.js` 的导航追踪。比较纵向侧栏和现有顶栏所占空间。|
|parallelism · [HTML5 UP Parallelism](https://html5up.net/parallelism)|`assets/js/main.js` 的横向浏览、相片切换和移动断点。长文章保留原生纵向滚动，仅目录和相册响应横向手势。|
|transitions · [Codrops Page Transitions](https://github.com/codrops/PageTransitions/tree/d608c934d683cab9558608409a912ef864bba2e8)|`css/animations.css` 的多种全屏转场。排除了大范围翻转、堆叠和定时换页。|
|shift · [FreeHTML5.co Shift](https://freehtml5.co/shift-free-html5-bootstrap-template-for-portfolio/)|`shift/portfolio_detail.html` 对比作品详情与图库的组织方式。|
|pigra · [HTML Codex Pigra](https://htmlcodex.com/personal-portfolio-website-template/)|`Pigra/index.html` 对照常驻个人资料面板和履历分区。|
|bedim · [Bedimcode Portfolio Responsive Complete](https://github.com/bedimcode/portfolio-responsive-complete/tree/210f13bfad502742a67ba94a2aa9b9e47b74517f)|`assets/css/styles.css`、`assets/js/main.js` 的图片网格和滚动定位。纯图片网格难以呈现长项目名，包中未见独立许可证。|
|starter · [Benjamin Mullins 的 Portfolio Starter](https://github.com/mullinsben/Portfolio-Starter/tree/d0cfdf7c1949fa14fff451bc077c680116fbfb80)|`index.html` 的案例列表与 `work/case-study.html`。模板采用 MIT 许可。本站保留公开的原始项目入口。|
|ram · [Ram Maheshwari 的 Dopefolio](https://github.com/rammcodes/Dopefolio/tree/4734cb2c742ee9d849fdc5c1f05e1cbe13359a73)|`css/style.css` 中的双栏项目和 `project-1.html` 的详情。原包为 GPL v3。逐张铺满图片会拉长 25 项的浏览路径。|
|atelier · [Kaisei Sadatoki / Codrops Atelier North](https://github.com/codrops/atelier-north/tree/6703fc3f15ec92979964070814a99855d0baa38f)|`ProjectCard.astro`、`top.scss` 和章节间的 Canvas 动效。README 标注 MIT，包中未见独立 LICENSE。本站已有粒子层，未引入第二层全屏动效。|

## 许可与素材

- [StyleShout 模板许可](https://styleshout.com/template-license/)要求可见署名和站点链接。Luther、Hudson、Monica 和 Waldo 均来自 [StyleShout](https://styleshout.com/)，各自的原作链接与适配说明见上表。
- AJ 的 [HTML5 UP 许可](https://html5up.net/license)为 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。分栏、图片浏览和导航已为本站改编。
- [TemplateMo 使用说明](https://templatemo.com/about)适用于上述三套模板。模板原包和样例图片不随站点分发。
- Codrops 的 [示例许可说明](https://tympanus.net/codrops/licensing/)与 [MIT 文本](licenses/Codrops-MIT.txt)。Menu to Grid、Content Layout Transition 和 On-Scroll Animation and View Switch 下载包的 LICENSE 一致。Rapid Image Hover Menu Effects 另附 [2020 版 MIT 文本](licenses/Codrops-2020-MIT.txt)。Page Transitions 的 README 指向平台条款。
- [Simplefolio 的 MIT 许可](licenses/Simplefolio-MIT.txt)、[MDN 示例的 CC0 声明](licenses/MDN-CC0.txt)与 [Bramus 示例的 Apache 2.0 许可](licenses/Bramus-Apache-2.0.txt)随附于本站。上述比较项未引入源文件或素材。
- [Scrollama 的 MIT 许可](licenses/Scrollama-MIT.txt)和 [Selected Work 的 MIT 许可](licenses/Selected-Work-MIT.txt)保留原始版权声明。Selected Work 的 README 对作品图片另列 CC BY-NC-ND 4.0，本站未使用这些图片。
- 两位作者源码的 MIT 许可分别见 [Brittany Chiang](licenses/Brittany-Chiang-MIT.txt) 和 [Hamish Williams](licenses/Hamish-Williams-MIT.txt)。本站保留作者链接，未使用他们的作品素材。
- Tablesaw 示例采用 [Filament Group 的 MIT 许可](licenses/Tablesaw-MIT.txt)。响应式排版在本站脚本和样式中实现。
- Tocbot 示例使用 [Tim Scanlin 的 MIT 许可](licenses/Tocbot-MIT.txt)。站内目录由本地 JavaScript 实现，无运行时框架依赖。
- Shift 下载包的 README 标注 FreeHTML5.co 与第三方资源，未单列免费版完整许可。Pigra 下载包的 LICENSE.txt 标注 CC BY 4.0 和保留署名要求。两套均仅对照，未引入代码和素材。
- 常规中文标题采用 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 的 600 字重，正文与三张章节海报采用 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 可变字重。海报序号和英法文采用 [Archivo](https://github.com/google/fonts/tree/main/ofl/archivo) 2.001 的本地子集。[Archivo 许可](../static/vendor/archivo/OFL.txt)、[中文字体许可](../static/vendor/chinese-fonts/)与 [Inter](../static/vendor/inter/LICENSE)、[Font Awesome](../static/vendor/fontawesome/LICENSE.txt)、[Marked](../static/vendor/marked/LICENSE.md)、[Tailwind CSS](../static/vendor/tailwindcss/LICENSE) 和 [particles.js](../static/vendor/particles.js/LICENSE.md) 一同保留。
- 致谢页的 Ray Chen 落款使用 [Ms Madi](https://github.com/google/fonts/tree/main/ofl/msmadi) 手写体，仅在本地保留姓名所需的字形和 [SIL OFL 许可](../static/vendor/ms-madi/OFL.txt)。
- 摄影使用 Ray 提供的作品。新增照片使用中性文件名、WebP 网页副本与独立小图，导出时移除拍摄信息。原有照片的站内链接继续有效。
- 智慧大棚插画和手机控制画面来自仓库中[智慧大棚演示文稿](../static/resources/openharmony/smartshed.pptx)的 `ppt/media/image4.png` 与 `image15.png`。网页使用去除元数据后的 WebP 副本。视频工作区的分享卡片采用站内样例的两帧静态画面。
