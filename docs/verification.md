# Rayawa.top 本轮验收记录

本记录对应 `redesign/projects-preview` 分支合入 `master`（PR #16）前的最新三语改版与校验结果。原用于早期 PR #15 对照的 `_review/` 临时截图目录已随本轮定稿清理，避免在主分支保留与现行首页不一致的大体积对照图。

## 现行首页结构与验收重点

- **个人总览（`#overview`）**：三语首页统一使用身份定位行替代原三个跳转链接，下方 `25 / 4 / 12` 统计项改为居中且可点击的快捷入口（分别跳往 `#projects`、`#about`、`#gallery`），配居中短细线悬停动效。右侧名片将头像、星标与常驻「致谢」气泡整体右置，昵称与格言右对齐并沉入前景暗部，气泡内置于链接中可直接点击且避免读屏重复与原生 `title` 重叠。
- **关于我（`#about`）与个人自述（`#aboutTextBlock`）**：第一屏采用与总览同轴的瑞士编辑版式，上半部分左右顶边对齐（左 `01 ABOUT ME / 关于我`，右「技术栈与其他经历」词组不折行清单），下方四列展示「当前专注 01–04」。完整个人自述拆为紧随其后的独立 `<section id="aboutTextBlock">`，接入整屏翻页并保留全部 `bio-01`–`bio-13` 与 `bio-closing` 段落锚点。
- **项目列表（`#projects`）**：01–14 主要项目均补充三语小字一句话简介（桌面并排目录视图展示，网格与窄屏隐藏以避免与完整简介重复）。右侧列表悬浮与滚动仲裁改为：常规滚动时跟随光标下方条目，末屏步进时锁止指针微抖动并抑制静止光标处的悬停高亮，同时忽略触屏合成事件。
- **摄影与生活（`#gallery`）**：全屏按钮移至底部操作栏替换原播放按钮位置，轮播默认自动播放（悬停、键盘聚焦、全屏灯箱与 `prefers-reduced-motion` 下自动暂停，恢复后重置计时）。
- **主页页脚（`.ray-home .footer`）**：仅针对三个首页收紧上下留白、列间距与操作栏高度，并在触屏设备上保持 44px 点击热区。
- **色彩**：海报斜体和数字使用 `#b6ddfa`，导航、正文链接和页脚强调使用 `#b5d6dc`，正文与次要文字分别使用 `#c8cfd4`、`#a0a9b1`。保留项目封面和各项目专有的状态颜色。

## 自动化检查与脚本同步

- `node _tools/metadata.cjs --check`：83 份静态 HTML 文档与 `sitemap.xml` 元数据、规范地址、语言互链、JSON-LD 校验通过。
- `node --test tests/*.cjs`：全部 23 项静态与粒子回归测试通过（涵盖三语首页结构、12 张专属相册图、14 项一句话简介、致谢链接与气泡结构、脚本语法、图标与资源完整性、响应图尺寸与无元数据检查）。
- 中文字体子集校验：所有新增中文文案均命中仓库现有 `home-text-sc.woff2`，无缺字回退。
- 浏览器回归脚本已同步最新结构与交互：
  - [browser-smoke.cjs](../_tools/browser-smoke.cjs)
  - [poster-smoke.cjs](../_tools/poster-smoke.cjs)
  - [section-smoke.cjs](../_tools/section-smoke.cjs)
  - [projects-smoke.cjs](../_tools/projects-smoke.cjs)
  - [navigation-smoke.cjs](../_tools/navigation-smoke.cjs)
  - [reading-smoke.cjs](../_tools/reading-smoke.cjs)

运行方式见[站点维护](site-maintenance.md)。各链接分享平台的预览边界见[分享说明](sharing.md)。本地自动化检查不发送真实联系表单，也不替代真机与外部社交应用的公开链接验收。
