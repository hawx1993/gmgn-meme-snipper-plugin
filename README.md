# MemeScout

[English README](./README.en.md)

MemeScout 是一个面向 Meme Coin 的链上情报浏览器插件。它可以在网页中识别代币合约地址，并把常用的行情、链上追踪、聪明钱、雷达监控等能力集中到浏览器侧边栏里，帮助你在 Twitter/X、资讯站点、聊天页面或任意网页中更快完成代币初筛与进一步研究。

> 当前项目是浏览器扩展前端工程，使用 Vite + React 构建，目标运行环境为 Chrome / Chromium 系浏览器的 Manifest V3 插件。

## 功能亮点

- **网页合约识别**：在任意网页中发现或选中代币合约地址后，快速进入分析流程。
- **Twitter/X 工具栏入口**：面向 Twitter/X 场景提供快捷分析入口，减少来回复制合约地址的操作。
- **侧边栏情报面板**：通过浏览器 Side Panel 展示分析内容，不打断当前网页阅读或交易研究流程。
- **雷达监控**：聚合可疑异动、热度变化和关键链上信号，适合作为早期发现入口。
- **聪明钱线索**：围绕聪明钱行为、资金流向和潜在跟随信号，辅助判断代币是否值得继续研究。
- **移动端适配思路**：图片素材中包含移动端使用场景，可作为后续响应式布局和跨端体验的设计参考。

## 界面预览

### Twitter/X 工具栏

![Twitter/X 工具栏入口](./public/tuite-toolbar.png)

在社交媒体信息流中直接提供快捷入口，适合看到热门合约、KOL 提及或项目线索时立即分析。

### 雷达监控

![雷达监控](./public/leida.png)

用于集中展示代币异动和潜在线索，帮助快速定位值得进一步观察的目标。

### 潜力分析

![潜力分析](./public/qianli.png)

面向链上地址、交易路径和相关行为的追踪场景，辅助理解资金与地址之间的关联。

### 聪明钱分析

![聪明钱分析](./public/congming-money.png)

围绕聪明钱、资金流向和链上行为构建分析视角，为 Meme Coin 的初筛和复盘提供更多参考。

### 异动分析

![异动分析](./public/yidong.png)

展示代币的异动情况，帮助你快速定位值得进一步观察的目标。

### 收藏

![收藏](./public/shoucang.png)

收藏你喜欢的代币，方便你快速回顾。

### 钱包

## 技术栈

- [React](https://react.dev/)
- [Vite](https://vite.dev/)
- TypeScript
- Chrome Extension Manifest V3
- `@crxjs/vite-plugin`

## 本地开发

### 环境要求

- Node.js 18+（建议使用当前 LTS 版本）
- npm 或 pnpm
- Chrome / Chromium 浏览器

### 安装依赖

```bash
npm install
```

如果你更习惯 pnpm，也可以使用：

```bash
pnpm install
```

### 启动开发服务

```bash
npm run dev
```

### 构建插件

```bash
npm run build
```

构建产物会输出到 `dist/` 目录。

## 在 Chrome 中加载插件

1. 执行 `npm run build`。
2. 打开 Chrome，进入 `chrome://extensions/`。
3. 打开右上角的「开发者模式」。
4. 点击「加载已解压的扩展程序」。
5. 选择项目生成的 `dist/` 目录。
6. 在任意网页中选中或发现代币合约地址，打开 MemeScout 开始分析。

## 项目结构

```text
.
├── manifest.json          # 浏览器扩展 Manifest V3 配置
├── public/                # README 预览图与静态资源
├── src/                   # 插件前端源码
├── vite.config.ts         # Vite / CRX 构建配置
├── package.json           # 项目脚本与依赖
└── README.en.md           # English README
```

## 常用脚本

```bash
npm run dev      # 启动本地开发
npm run build    # 构建浏览器插件
npm run preview  # 预览构建结果
```

## 免责声明

MemeScout 仅用于信息聚合与研究辅助，不构成任何投资建议。Meme Coin 风险极高，请务必自行核验合约、安全性、流动性、持币分布和项目背景，并根据自身风险承受能力做出决策。
