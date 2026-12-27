# 二维码生成器图标重新回归地址栏

一款 Chrome 扩展程序，将二维码生成器功能重新带回到浏览器地址栏，支持生成 Chromium 风格的二维码，并在中心位置显示标志性的 Chrome 恐龙图标。核心功能免费，另提供一次性买断的 QR Pro 升级。

## 🌟 功能特色

- **Chromium 风格二维码**：生成与 Chrome 原生实现完全相同样式的二维码
- **Chrome 恐龙中心图案**：在二维码中心显示深受喜爱的 Chrome 恐龙图标（也可上传自定义 Logo 或隐藏）
- **即时生成**：自动为当前页面 URL 生成二维码
- **自定义文本支持**：为任何文本或 URL 创建二维码
- **样式自定义**：可选择模块形状（圆形/方形）、定位角样式（圆角/直角）、前景色与背景色，以及自定义中心 Logo
- **一键复制**：将二维码作为高质量 PNG 图像复制到剪贴板
- **便捷下载**：智能文件名生成，轻松下载二维码；Pro 支持原生渲染的 PNG 2×/4× 与 SVG 导出
- **完美尺寸**：匹配 Chrome 精确的二维码尺寸和样式
- **二维码解码**：上传图片或直接解码当前页面中的二维码
- **生成历史**：搜索、回看、复制和重新下载最近生成的二维码（免费版 50 条，Pro 版 500 条）
- **快捷入口与集成**：右键页面/选中文本、在地址栏输入 `qr`，或按下 `Alt+Shift+Q`
- **QR Pro**：一次性买断 $9.99 —— SVG 导出、高清 PNG（2×/4×）、批量生成（ZIP）、联系人（vCard）与日历事件二维码、500 条历史记录
- **深色模式支持**：与浏览器主题无缝集成
- **隐私优先**：二维码生成与解码完全在设备本地完成；无统计、无追踪、无账号
- **7 种语言**：English、简体中文、繁體中文、日本語、Português (Brasil)、Français、हिन्दी

## 💎 免费版 vs Pro

| 功能                               | 免费版 | Pro（一次性 $9.99） |
| ---------------------------------- | ------ | ------------------- |
| 为当前页面或任意文本生成二维码     | ✅     | ✅                  |
| 复制与下载 PNG（1×）               | ✅     | ✅                  |
| 样式自定义与自定义中心 Logo        | ✅     | ✅                  |
| 二维码解码（上传图片 + 当前页面）  | ✅     | ✅                  |
| 快捷键、右键菜单与地址栏 `qr` 命令 | ✅     | ✅                  |
| 生成历史                           | 50 条  | 500 条              |
| 高清 PNG 导出（2× / 4×）           | —      | ✅                  |
| SVG 矢量导出                       | —      | ✅                  |
| 批量生成（每行一项 → ZIP）         | —      | ✅                  |
| 联系人（vCard）与日历事件二维码    | —      | ✅                  |

Pro 为一次性买断（无订阅、不自动续费），由 Waffo Pancake 作为记录商户处理支付。购买后，在[激活页面](https://add-qr-code-generator-icon-back-to-address-bar.dev/activate.html)输入结账邮箱获取授权码，然后在 **选项 → Pro 授权** 中输入并点击**激活**。每个授权最多可在 3 台设备上激活；停用设备会释放名额。

## 🚀 安装方法

### 从 Chrome 网上应用店安装

您可以直接从 [Chrome 网上应用店](https://chromewebstore.google.com/detail/add-qr-code-generator-ico/kacblhilkacgfnkjfodalohcnllcgmjd) 安装扩展。

### 手动安装（开发版本）

1. **克隆仓库**

   ```bash
   git clone https://github.com/chromium-style-qrcode/add-qrcode-generator-icon-back-to-address-bar.git
   cd add-qrcode-generator-icon-back-to-address-bar
   ```

2. **安装依赖**

   ```bash
   pnpm install
   ```

3. **构建扩展**

   ```bash
   pnpm build
   ```

4. **在 Chrome 中加载**
   - 打开 Chrome 并导航到 `chrome://extensions/`
   - 在右上角启用"开发者模式"
   - 点击"加载已解压的扩展程序"并选择 `.output/chrome-mv3` 文件夹

## 🎯 使用方法

1. **打开弹窗**：点击工具栏图标、按下 `Alt+Shift+Q`、右键页面或选中文本，或在地址栏输入 `qr` 后回车。
2. **自动填充当前 URL**：扩展程序自动加载当前页面的 URL（在 `chrome://` 等受限页面上无法读取，会显示提示，手动输入文本即可）。
3. **编码任意内容**：将输入替换为您想要转换的任何文本或 URL。Pro 版可切换内容类型，生成联系人（vCard）或日历事件二维码。
4. **自定义样式**：打开扩展选项，调整模块形状、定位角样式、颜色以及中心 Logo（默认小恐龙、自定义上传或隐藏）。
5. **复制 / 下载**：点击**复制**复制 PNG，或点击**下载**按智能文件名保存。下载菜单提供 PNG 1×（免费），以及原生渲染的 PNG 2×/4× 和 SVG（Pro）。
6. **解码二维码**：在**解码**标签中，从上传的图片或直接在当前页面读取二维码。
7. **历史与批量**：**历史**标签列出最近生成的二维码（支持搜索；免费版 50 条 / Pro 版 500 条）。**批量**标签可将每行一项的内容打包为 ZIP（Pro）。
8. **激活 Pro（可选）**：在[定价页面](https://add-qr-code-generator-icon-back-to-address-bar.dev/pricing.html)购买授权，在[激活页面](https://add-qr-code-generator-icon-back-to-address-bar.dev/activate.html)使用结账邮箱获取授权码，然后在 **选项 → Pro 授权** 中粘贴授权码并点击**激活**。

## 🛠️ 技术栈

- **框架**：[WXT](https://wxt.dev/) - 现代 Web 扩展框架
- **前端**：React 19 + TypeScript
- **样式**：Tailwind CSS 4 + Radix UI 组件
- **二维码生成**：WebAssembly 模块（`@chromium-style-qrcode/generator`），实现 Chromium 精确的二维码生成
- **二维码解码**：浏览器 `BarcodeDetector`，回退到本地 `jsQR`
- **批量导出**：`JSZip`（Pro）
- **国际化**：`@wxt-dev/i18n`，支持 7 种语言
- **测试**：Vitest（单元测试）+ Playwright（端到端测试与商店截图）
- **Pro 后端**：Cloudflare Worker + KV 授权服务器（`backend/worker.ts`）与静态落地页（`backend/site/worker.ts`）
- **构建系统**：Vite + Rollup
- **包管理器**：pnpm

## 🔧 开发指南

### 环境要求

- Node.js ≥ 22.18.0
- pnpm ≥ 12.31.0

### 环境变量

项目从根目录的 `.env` 读取以下变量（默认值已提交到仓库）：

- `VITE_QRCODE_COMMAND_ID` — 快捷键命令 ID（`show-qrcode`）
- `VITE_QRCODE_SHORTCUT` — 建议的快捷键（`Alt+Shift+Q`）
- `VITE_LICENSE_API` — Pro 授权服务器地址（`https://license.add-qr-code-generator-icon-back-to-address-bar.dev`）
- `VITE_PRICING_URL` — Pro 定价页面地址（`https://add-qr-code-generator-icon-back-to-address-bar.dev/pricing.html`）

### 开发命令

```bash
# 启动开发服务器
pnpm dev

# 生产环境构建
pnpm build

# 创建分发压缩包
pnpm zip

# 类型检查
pnpm compile

# 单元测试（Vitest）
pnpm test:unit

# 端到端测试（Playwright；会先自动构建扩展）
pnpm test:e2e

# 全部测试
pnpm test

# 代码格式化
pnpm format

# 依据 Conventional Commits 重新生成 CHANGELOG.md（完整历史）
pnpm changelog

# 重新生成英文 + 中文商店截图与两张推广图（需先构建）
pnpm screenshots

# 重新捕获英文 UI 并重新合成推广图
pnpm promo
```

商店截图脚本需要先安装一次 Playwright Chromium：`pnpm exec playwright install chromium`。

### 项目结构

```tree
src/
├── background.ts          # 右键菜单、地址栏命令、快捷键、卸载反馈地址
├── qr-scan.content.ts     # 按需解码当前页面二维码的内容脚本
├── configuration/         # 选项页入口
├── popup/                 # 弹窗入口与主 App 组件
├── components/ui/         # 二维码画布、解码、历史、批量、授权、选项等 UI
├── hooks/                 # use-qrcode.ts、use-dark-mode.ts
├── lib/                   # export、history、license、pro、qr-decode、wasm loader、utils、types
├── providers/             # 主题提供者
├── constant/              # 默认二维码样式配置
├── styles/                # 全局样式
└── types/                 # TypeScript 类型定义
locales/                   # 7 种语言（en、zh_CN、zh_TW、ja、pt_BR、fr、hi）
landing/                   # 定价、激活、隐私政策、服务条款页面
backend/                   # Cloudflare Worker 授权服务器 + 落地页 worker
scripts/                   # Playwright 商店截图与推广图合成脚本
tests/                     # Vitest 单元测试与 Playwright 端到端测试
promo/                     # 商店截图与推广图
public/                    # 扩展图标
```

## 🎨 功能详解

### Chromium 精确二维码生成

扩展使用 WebAssembly 模块复制 Chrome 的原生二维码生成算法，确保：

- 与 Chrome 内置二维码完全相同的视觉外观
- 相同的模块样式（圆形 vs 方形）
- 圆角定位图案
- 精确的尺寸和边距

### 样式自定义

打开扩展选项页可自定义：

- **模块形状**：圆形（Chromium 默认）或方形
- **定位角样式**：圆角（Chromium 默认）或直角定位图案
- **颜色**：前景色与背景色
- **中心 Logo**：Chrome 小恐龙（默认）、上传自定义 Logo 或隐藏

### 二维码解码

**解码**标签支持读取：

- 上传的图片文件
- 当前页面（按需触发；仅在点击**解码当前页面**后扫描图片与画布）

解码优先使用浏览器内置的 `BarcodeDetector`，不可用时回退到本地 `jsQR` 库，全程在本地完成。

### 历史与批量

- **历史**：在本地（`chrome.storage.local`）保存最近生成的二维码，支持搜索与清空。免费版保留 50 条，Pro 版最多 500 条。
- **批量（Pro）**：每行输入一项，导出包含多个 PNG 二维码的 ZIP（`qrcodes.zip`）。

### QR Pro 与授权

- **价格**：一次性买断 $9.99（无订阅、不自动续费），由 Waffo Pancake 作为记录商户处理支付。
- **激活**：在[激活页面](https://add-qr-code-generator-icon-back-to-address-bar.dev/activate.html)使用结账邮箱获取授权码，然后在 **选项 → Pro 授权** 中激活。
- **设备数**：每个授权最多 3 台设备；停用当前设备会释放名额。
- **授权服务器**：`backend/worker.ts`（Cloudflare Worker + KV）提供激活/校验/停用/查询接口，并通过 Waffo webhook 签发授权码。

### 隐私与数据

- 二维码生成与解码（文本、URL、上传图片、页面图片）全程不离开设备。
- `chrome.storage.sync` 保存外观偏好与 Pro 授权状态；生成历史与随机设备标识仅保存在 `chrome.storage.local`。
- Pro 激活只向授权服务器发送授权码与随机设备标识。详情请查看[隐私政策](https://add-qr-code-generator-icon-back-to-address-bar.dev/privacy.html)。

### 智能文件名生成

下载的二维码自动获得有意义的文件名：

- 域名：`qrcode_example.com.png`（IP 地址会回退为 `qrcode_chrome.png`）
- 其他文本内容：`qrcode_chrome.png`
- 联系人（vCard）：`qrcode_contact.png`；日历事件：`qrcode_event.png`
- 高清下载会在文件名后附加倍率：`qrcode_example.com@2x.png`、`qrcode_example.com@4x.png`
- 批量导出会生成 `qrcodes.zip`，内含 `qrcode_001.png`、`qrcode_002.png` 等

### 国际化

界面与扩展名称/描述支持 7 种语言：English、简体中文、繁體中文、日本語、Português (Brasil)、Français、हिन्दी。

### 无障碍支持

- 完整的键盘导航支持
- 屏幕阅读器兼容
- 高对比度模式支持
- 正确的 ARIA 标签和描述

## 🚀 发布

这个项目使用 GitHub Actions 自动化发布。

### 创建一个发布

```bash
# 稳定版本（发布到商店）
pnpm version 1.0.0
git push origin main
git push origin 1.0.0

# 预发布版本（仅 GitHub）
pnpm version prerelease --preid='[alpha｜beta|rc]'
git push origin main
git push origin 1.0.0-alpha.0
```

### 版本类型

- **稳定版本**（1.0.0）：创建 GitHub Release 并自动发布到 Chrome 扩展商店
- **预发布版本**（1.0.0-alpha.0）：仅创建 GitHub Release，适合测试和开发

商店元数据记录在 [CHROMEWEBSTORE.md](./CHROMEWEBSTORE.md) 中。发布工作流只上传扩展 ZIP；商店文案、截图和推广素材需在 Chrome Web Store 后台手动更新。

## 🤝 贡献指南

欢迎贡献！请随时提交 Pull Request。对于重大更改，请先打开 issue 讨论您想要更改的内容。

### 开发指南

1. 遵循现有代码风格（`pnpm format`）
2. 为新功能添加 TypeScript 类型
3. 为新行为补充测试并运行 `pnpm test`
4. 在 Chrome 上进行测试
5. 根据需要更新文档（README、README-zh-CN，涉及商店信息时同步更新 CHROMEWEBSTORE.md）

## 📄 许可证

本项目基于 MIT 许可证 - 详情请参见 [LICENSE](LICENSE) 文件。

## 🙏 致谢

- Chrome 团队提供原始二维码实现
- [WXT](https://wxt.dev/) 提供优秀的扩展框架
- [Radix UI](https://www.radix-ui.com/) 提供无障碍组件
- [Tailwind CSS](https://tailwindcss.com/) 提供样式工具
- `@chromium-style-qrcode/generator` 提供内置的 Chromium 风格二维码渲染器
- [jsQR](https://github.com/cozmo/jsQR) 与 [JSZip](https://stuk.github.io/jszip/) 用于本地解码与批量导出

## 📞 支持

如果您遇到任何问题或有疑问：

- 在 [GitHub](https://github.com/chromium-style-qrcode/add-qrcode-generator-icon-back-to-address-bar/issues) 上开启 issue
