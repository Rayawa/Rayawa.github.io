# Ray Chen 个人网站设计与源码出处

本次对照了 21 个下载包。以下 12 个示例影响了站点的布局或交互，9 个仅供对照。三语页面的可见署名位于[中文致谢](../thanks.html#design-credits)、[英文致谢](../en/thanks.html#design-credits)和[法文致谢](../fr/thanks.html#design-credits)。[下载包校验清单](design-archives.sha256)中的文件名为本次本地别名。仓库只保留本站实现、所需许可和校验值。

## 取舍与适配

原首页的海港航拍、英文标语、深色背景和末尾粒子决定了整站的视觉基调。首页下方以作品目录为主，技术报告延用相同的排版与图注。长文在目录和段落中展开，首页用标签、折叠和两组照片控制阅读量。保留原有三套独立 HTML 与各项目特有的演示控件。

|下载名与作者页面|查看的源码|本站如何调整|
|---|---|---|
|luther · [StyleShout Luther](https://styleshout.com/free-templates/luther/)|`Luther_1_0_0/index.html` 的 `.s-about`、`.folio-list`|把履历与作品清单改成左侧章节、右侧条目，沿用到个人自述与钢琴曲目。|
|hudson · [StyleShout Hudson](https://styleshout.com/free-templates/hudson/)|`Hudson_1_0_0/index.html` 的 `.s-about__list`、`.entry__thumb`|总览先显示 Ray 的原文，四组兴趣共用一块版面，选择时同步换图。|
|monica · [StyleShout Monica](https://styleshout.com/free-templates/monica/)|`Monica_1_0_0/single.html` 的文章头部、正文、`.post-nav`|项目页拆分题头与长文，前后项目继续使用三语的相对链接。|
|story · [AJ / HTML5 UP Story](https://html5up.net/story)|`index.html` 的 `.banner`、`.spotlight`|个人介绍、项目题头共用图文分栏，手机先读文字。图表保留完整比例。|
|lens · [AJ / HTML5 UP Lens](https://html5up.net/lens)|`#thumbnails`、`assets/js/main.js`|相册把缩略图与主图分开，保留原作品链接，支持触摸、键盘、放大和返回焦点。|
|hyperspace · [AJ / HTML5 UP Hyperspace](https://html5up.net/hyperspace)|`assets/js/main.js` 的侧栏、`active-locked`|改为顶部导航。点击远处章节时锁定目标高亮，滚动结束后由实际阅读位置接管。大图属于下一章节。|
|compression · [TemplateMo Compression](https://templatemo.com/tm-620-compression)|`templatemo_620_compression/index.html` 的 `.panel` 与背景|三个摄影入口在桌面随焦点展开，窄屏堆叠，文字和链接始终可用。|
|folio · [TemplateMo Folio Slideshow](https://templatemo.com/tm-625-folio-slideshow)|`templatemo_625_folio_slideshow/index.html` 的索引、跨页和尾注|采用编号、作品索引、图注与联系区，移除整页幻灯限制，支持直接进入章节。|
|menu · [Manoela Ilic / Codrops Menu to Grid](https://tympanus.net/codrops/2022/09/19/menu-to-grid-layout-animation/) · [源码](https://github.com/codrops/MenuToGrid/tree/f94d1dadf23b7991a2f2d4921628b00ead223584)|`src/index.html`、`src/css/base.css` 的图片单元和预览|将悬停预览收敛为小图、箭头与原位展开，让长项目名与技术栈能在同一行组阅读。|
|stack · [Codrops Content Layout Transition](https://github.com/codrops/ContentLayoutTransition/tree/ef96cdc22f1d7b8b426f73283c6c70e163eb9b29)|`src/js/slideshow.js` 中记录几何位置、移动节点和还原布局的流程|相册放大前测量照片实际可见区域，沿用同一个相册节点和占位，按成图比例过渡。项目筛选只对列表做短过渡。未引入 GSAP。|
|brittany · [Brittany Chiang](https://brittanychiang.com/) · [Portfolio v4 源码](https://github.com/bchiang7/v4/tree/539cef0bf60cad438499a69d76dba2c27cc16c9a)|`src/components/nav.js`、`src/hooks/useScrollDirection.js`、`src/styles/TransitionStyles.js`|参考编号标题和按方向调整导航的做法。仅在高度紧张且没有章节栏时收起，向上滚动、键盘聚焦可恢复。|
|hamish · [Hamish Williams](https://hamishw.com/) · [Portfolio 源码](https://github.com/HamishMW/portfolio/tree/b7444bc16216f38c64f4afb8d2f53b8c4cbb2bda)|`app/routes/home/home.jsx`、`project-summary.module.css`、`app/components/transition`|将图文出现时机与视口关联，首屏和锚点直接可读，离屏滚动提示停用。用浏览器原生过渡连接页面，导航保持稳定。|

实现集中在 [common.css](../static/css/common.css)、[common.js](../static/js/common.js)、[home.css](../static/css/home.css)、[index.js](../static/js/index.js)、[home.js](../static/js/home.js)、[portfolio.css](../static/css/portfolio.css) 与 [project-editorial.js](../static/js/project-editorial.js)。没有复用示例中的照片、个人履历、品牌或项目介绍。浏览器支持时使用[跨文档 View Transitions](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)，其他情况沿用普通链接。网站不接管滚轮和触控板的纵向滚动。

## 仅作比较

|下载名与来源|查看内容与取舍|
|---|---|
|amber · [TemplateMo Amber Folio](https://templatemo.com/tm-615-amber-folio)|`index.html`、`templatemo-amber-script.js` 的暖色作品展示与筛选，Ray 的冷色航拍更适合现有色板。|
|bigpicture · [HTML5 UP Big Picture](https://html5up.net/big-picture)|整屏摄影分镜。在项目密度较高的页面保留自然文档高度。|
|multiverse · [HTML5 UP Multiverse](https://html5up.net/multiverse)|满屏图墙与弹层。两套相册需要固定的选中态和图注。|
|forty · [HTML5 UP Forty](https://html5up.net/forty)|`landing.html` 的交替图文。技术长文更适合连续的同侧阅读轴线。|
|read-only · [HTML5 UP Read Only](https://html5up.net/read-only)|常驻个人侧栏与长文。为宽表格和实拍图保留横向空间。|
|prologue · [HTML5 UP Prologue](https://html5up.net/prologue)|`assets/js/main.js` 的导航追踪。比较纵向侧栏和现有顶栏所占空间。|
|transitions · [Codrops Page Transitions](https://github.com/codrops/PageTransitions/tree/d608c934d683cab9558608409a912ef864bba2e8)|`css/animations.css` 的多种全屏转场。排除了大范围翻转、堆叠和定时换页。|
|shift · [FreeHTML5.co Shift](https://freehtml5.co/shift-free-html5-bootstrap-template-for-portfolio/)|`shift/portfolio_detail.html` 对比作品详情与图库的组织方式。|
|pigra · [HTML Codex Pigra](https://htmlcodex.com/personal-portfolio-website-template/)|`Pigra/index.html` 对照常驻个人资料面板和履历分区。|

## 许可与素材

- [StyleShout 模板许可](https://styleshout.com/template-license/)要求可见署名和站点链接。本站在三语致谢中保留对应链接。
- AJ 的 [HTML5 UP 许可](https://html5up.net/license)为 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。分栏、图片浏览和导航已为本站改编。
- [TemplateMo 使用说明](https://templatemo.com/about)适用于上述三套模板。模板原包和样例图片不随站点分发。
- Codrops 的 [示例许可说明](https://tympanus.net/codrops/licensing/)与 [MIT 文本](licenses/Codrops-MIT.txt)。Menu to Grid 和 Content Layout Transition 下载包的 LICENSE 一致。Page Transitions 的 README 指向平台条款。
- 两位作者源码的 MIT 许可分别见 [Brittany Chiang](licenses/Brittany-Chiang-MIT.txt) 和 [Hamish Williams](licenses/Hamish-Williams-MIT.txt)。本站保留作者链接，未使用他们的作品素材。
- Shift 下载包的 README 标注 FreeHTML5.co 与第三方资源，未单列免费版完整许可。Pigra 下载包的 LICENSE.txt 标注 CC BY 4.0 和保留署名要求。两套均仅对照，未引入代码和素材。
- 中文标题采用 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 的 600 字重，正文采用 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 可变字重。[字体许可](../static/vendor/chinese-fonts/)与 [Inter](../static/vendor/inter/LICENSE)、[Font Awesome](../static/vendor/fontawesome/LICENSE.txt)、[Marked](../static/vendor/marked/LICENSE.md)、[Tailwind CSS](../static/vendor/tailwindcss/LICENSE) 和 [particles.js](../static/vendor/particles.js/LICENSE.md) 一同保留。
- 摄影使用 Ray 提供的作品。新增照片使用中性文件名、WebP 网页副本与独立小图，导出时移除拍摄信息。原有照片的站内链接继续有效。
