# 三语搜索和分享预览

**本轮在本地验证了 83 页和 83 张分享图，八个平台均未实测。** 没有向社交应用或在线调试工具提交网址。公网抓取、缓存、裁切、搜索收录和真实分享效果均未验证。

## 搜索和分享信息

27 组页面各有中、英、法三个版本。每页的规范网址指向自身，`hreflang` 包含三个版本，`x-default` 指向同一内容的中文页。独立的 704SDI 查看器只有中文版。站点地图列出以上 82 个网址，另有一个标为 `noindex` 的 404 页。核对依据见 Google 的[多语言页面](https://developers.google.com/search/docs/specialty/international/localized-versions?hl=zh-cn)和[站点地图](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=zh-cn)说明。

标题、摘要、[Open Graph](https://ogp.me/)、X 卡片和 [JSON-LD](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data?hl=zh-cn) 都在首份 HTML 中。每页的主图使用独立的 HTTPS 地址，`image_src` 和 `thumbnail` 也指向该图。法文积分计算器已同步修正搜索和分享摘要，去掉了“表单为英文”的过期说明。

| 平台 | 本地核对的内容 | 尚未验证 |
| --- | --- | --- |
| 微信 | 标题、摘要和缩略图。本站未接入微信 JS-SDK 或签名服务。 | 好友转发和朋友圈的标题、选图 |
| QQ | 规范网址、标题、摘要、`image_src` 和 `thumbnail` | 聊天、空间及不同来源的转发效果 |
| 微博 | 规范网址、标题、摘要和分享图 | 粘贴链接时是否生成卡片及如何选图 |
| X | `summary_large_image`、标题、摘要、图片、替代文字和既有的 `@Rayawa` 标注 | [发帖时](https://help.x.com/en/using-x/how-to-post-a-link)的预览、裁切和账号归属 |
| Facebook | [Open Graph 标记](https://developers.facebook.com/documentation/sharing/webmasters)、语言、图片尺寸和类型 | 线上爬虫读到的版本和缓存 |
| LinkedIn | 标题、摘要、网址、图片。图片满足[分享模块](https://www.linkedin.com/help/linkedin/answer/a521928)的 1200 × 627 最小尺寸和 5 MB 文件上限。 | 抓取结果和动态中的实际版式 |
| Telegram | 标题、摘要和图片 | [预览](https://telegram.org/blog/reply-revolution#adjustable-link-previews)中的图片大小和多链接选择 |
| Discord | 标题、摘要和图片 | [Discordbot](https://support.discord.com/hc/en-us/articles/42500550752919-About-Discord-Link-Previews-and-the-Discordbot) 对线上页面的访问和聊天中的嵌入效果 |

微信、QQ 和微博三行仅列本站提供的信息，不假定客户端采用特定字段。[Web Share 标准](https://www.w3.org/TR/web-share/)将可选的分享目标交给浏览器决定。

## 复查方法

在仓库根目录运行以下命令。第二条检查 Jekyll 的输出文件，省略 `SITE_DIR` 时直接检查源码。两条命令都不联网。

```sh
node --test tests/portfolio.test.cjs
SITE_DIR=_site node _tools/sharing-smoke.cjs
```

[产物检查](../_tools/sharing-smoke.cjs)按文件名大小写核对页面和图片，比较源码与输出的标签、结构化数据和 JPEG 文件，并检查抓取规则、站点地图和语言互链。更新步骤见[维护指南](site-maintenance.md)。

本轮另用本机 HTTP 服务读取 Jekyll 产物。按 [Meta 的分段请求示例](https://developers.facebook.com/documentation/sharing/webmasters/web-crawlers)请求 `bytes=0-524288`，用 parse5 解析，无需执行脚本。83 页都能读到完整的 `<head>`，包括只返回开头一段的独立查看器。所有 Open Graph 标签都在前 2,860 字节内。用 sharp 解码的 83 张 JPEG 均为 1200 × 630，像素内容互不相同，最大文件为 280,415 字节。

本轮还在 Chromium 161、WebKit 27.2 和 Firefox 162 中模拟系统分享和剪贴板，合计 360 组检查通过。每种引擎都核对了 78 个页脚按钮传入的标题和不带查询参数或片段的规范网址。三语首页和积分计算器还各测了 7 种情况，包括用户取消、权限被拒和接口不可用。

按[维护指南](site-maintenance.md)准备好 Playwright 后，可运行[分享按钮检查](../_tools/share-buttons-smoke.cjs)。命令末尾可加 `chromium`、`webkit` 或 `firefox` 单独检查一个引擎。

```sh
SITE_DIR=_site node _tools/share-buttons-smoke.cjs
```
