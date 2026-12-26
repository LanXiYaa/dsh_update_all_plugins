# 一键更新（dsh_update_all_plugins）

DSH 插件页里的一个「一键更新」标签页：自动检查所有可升级插件，点一次就把兼容的新版全部装上。

仓库：<https://github.com/LanXiYaa/dsh_update_all_plugins>

![发现有可更新插件](docs/screenshot-available.png)

## 使用

1. 打开 **插件** 页，切到 **一键更新**。
2. 页面会自动检查已安装的插件，并列出可更新、需留意、已是最新的项目。
3. 点 **一键更新**。插件会依次更新所有可更新的插件，显示进度和每一项的结果。
4. 全部执行完后会再检查一遍，失败的项目会留在列表里并显示原因，可以重新检查后再试。

更新成功后，这一项会直接显示新装上的版本（例如「已装 v0.4.14」），旧版本只作为「原 v0.4.13」的弱提示保留；不会再把旧版本当成当前版本显示。

![批量更新完成](docs/screenshot-after.png)

## 规则

- 数据来自 DSH 内置 `pluginManager` Remote 的 `listBundles`、`listVersions`、`updateBundle`，与插件页的「升级」使用同一套兼容性判断和安装流程。
- 只选择同时满足以下条件的新版：来自插件市场、`bundle === true`、未标记不兼容、未标记弃用、不是预发布版。
- 已停用但可更新的插件也会更新，列表中会带「已停用」标签；更新不会主动启用它。
- 不会自动批准安装脚本（`pendingBuilds`）。遇到时这一项记为失败并展示原因，可在插件页确认后手动重试。
- Git 来源的插件不在自动检查范围内，页面底部会单独提示。
- 更新任务状态保存在插件前端模块里：切到别的标签页再回来，仍能看到进度和结果；但关闭 DSH 页面或重启 Host 会中断尚未提交的队列。
- 更新顺序固定为列表顺序，逐项执行，避免同时对同一个 registry 发起大量请求。
- 需要重启才生效时，结果会标注「已更新 · 重启生效」。

## 文件

| 文件 | 作用 |
| --- | --- |
| `package.json` | DSH bundle 清单，注册服务端入口、Web 客户端入口、locale 和图标 |
| `index.js` | Host 入口（空实现，所有逻辑在前端） |
| `client.js` | 标签页、检查/更新队列、样式和文案 |
| `cordis.patch.yml` | 把 `dsh_update_all_plugins` 插入 profile 的插件列表 |
| `locale/zh.json`、`locale/en.json` | 插件页展示的名称、介绍和详情文件 |
| `docs/DETAIL.md` | 插件详情页里的说明 |
| `icon.svg` | 插件图标（原始 SVG） |
| `assets/icon-180.png` | 插件目录收录用的 180×180 PNG 图标 |
| `screenshots.json` | 插件市场详情页使用的截图清单（2 张，路径相对仓库根） |

## 开发与安装

这个仓库本身就是一个可安装的 DSH bundle。开发时直接改 `client.js`（内联样式和文案也在这里），然后在 DSH 里安装/更新本地目录即可。也可以在插件页里用仓库地址安装：

```text
git@github.com:LanXiYaa/dsh_update_all_plugins.git
```

安装后无需单独的宿主服务；前端 `inject` 声明了对 `@deepseek-ai/dsh-client-ui-plugin-manager` 的依赖，因此只有插件页所在的前端包存在时才会加载。

## 已知限制

- 不能单独取消队列里的某一项；按钮在批量更新期间会禁用，避免重复提交。
- 检查更新是串行请求 registry 的，插件较多或网络较慢时需要等一会儿；期间会显示已完成/总数。
- 如果 Host 的 `updateBundle` 长时间不返回，页面只显示「正在更新」并保持禁用，不会自动放弃这一项。
- 非插件市场来源（Git、本地路径、官方内置）不参与自动更新。

## 许可证

[MIT](LICENSE) © 2026 LanXiYaa
