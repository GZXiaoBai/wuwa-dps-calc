# 鸣潮 (Wuthering Waves) DPS 计算器

## 项目概述

本项目是一个基于 [Next.js](https://nextjs.org) (React) 和 TypeScript 构建的鸣潮 DPS (Damage Per Second) 计算器。它允许用户自由选择角色、武器和声骸组合，调节等级和共鸣链，并计算出当前配置下的角色 DPS。

## 项目功能

1.  **自由选择角色、武器、声骸组合。**
2.  **自由调节** 角色等级及共鸣链等级、武器等级及共鸣链等级、声骸等级、声骸主词条副词条及具体数值。
3.  能显示选择了的角色、武器、声骸等**图片**。
4.  能计算出当前选择下的**角色 DPS**。
5.  其他功能可自由扩展。

## 技术栈

*   **框架**: Next.js (App Router)
*   **语言**: TypeScript
*   **UI**: React
*   **样式**: Tailwind CSS
*   **图标**: Lucide React
*   **数据抓取**: Puppeteer (用于 `scripts/` 目录下的数据抓取脚本)
*   **代码质量**: ESLint

## 快速开始

### 1. 安装依赖

在 `wuwa-dps-calc` 目录下运行以下命令安装项目依赖：

```bash
npm install
# 或者
yarn install
# 或者
pnpm install
# 或者
bun install
```

### 2. 运行开发服务器

安装完成后，在 `wuwa-dps-calc` 目录下运行以下命令启动开发服务器：

```bash
npm run dev
```

应用程序将在 `http://localhost:3000` 启动。

### 3. 构建生产版本

```bash
npm run build
```

### 4. 启动生产服务器

```bash
npm run start
```

### 5. 运行代码检查 (ESLint)

```bash
npm run lint
```

## 文件结构概述 (`src/` 目录)

项目的核心逻辑位于 `src/` 目录中：

*   **`src/app/`**: 包含 Next.js App Router 的根级路由文件。
    *   `layout.tsx`: 应用程序的根布局。
    *   `page.tsx`: 应用程序的主页面，负责集成各个组件、管理状态和数据流。
    *   `globals.css`: 全局样式。
    *   `favicon.ico`: 网站图标。
*   **`src/components/`**: 包含可重用的 React UI 组件，例如：
    *   `CharacterCard.tsx`: 角色选择和配置卡片。
    *   `WeaponCard.tsx`: 武器选择和配置卡片。
    *   `EchoGroup.tsx`: 声骸选择和配置组。
    *   `StatsPanel.tsx`: 显示计算出的角色属性和 DPS。
*   **`src/data/`**: 包含应用程序所需的数据文件。
    *   `crawled_*.json`: 从游戏数据源抓取到的原始数据（例如角色、武器、声骸的详细信息）。这些文件通常由 `scripts/` 目录下的脚本生成。
    *   `dataSources.ts`: 负责导入这些 JSON 文件，并进行必要的预处理和转换，以供应用程序使用。
*   **`src/types/`**: 包含所有 TypeScript 类型定义和接口，确保代码的类型安全和可维护性。
    *   `index.ts`: 集中定义了 `CharacterData`, `WeaponData`, `Echo`, `StatType`, `UserConfiguration`, `CalculatedStats` 等核心类型。
*   **`src/utils/`**: 包含通用工具函数和业务逻辑。
    *   `calculator.ts`: 实现了核心的 DPS 和属性计算逻辑。

## 调试说明

1.  **浏览器开发者工具**: 使用浏览器的开发者工具检查组件状态、网络请求和控制台输出。
2.  **ESLint 提示**: 遵循 `npm run lint` 的输出，修复任何警告和错误，以确保代码质量。
3.  **TypeScript 类型检查**: 确保所有类型定义都正确应用，可以在代码编辑时获得实时反馈。
4.  **数据来源**: 如果计算结果不符合预期，首先检查 `src/data/dataSources.ts` 中数据导入和转换的逻辑，以及 `crawled_*.json` 文件的内容。
5.  **计算逻辑**: 核心计算逻辑在 `src/utils/calculator.ts` 中。在需要调试时，可以在关键计算步骤中添加 `console.log` 语句来追踪变量值。
6.  **组件状态**: 使用 React 开发者工具检查 `page.tsx` 和其他组件的状态 (`useState`, `useMemo`)，以了解数据流和组件渲染。

## 贡献与扩展

欢迎对本项目进行扩展和改进。您可以：

*   优化计算逻辑，使其更精确。
*   添加更多角色、武器、声骸数据。
*   实现更丰富的 UI 和用户体验。
*   增加数据导入自动化脚本的健壮性。

## 许可证

ISC License