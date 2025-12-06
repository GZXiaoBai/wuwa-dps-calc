# 鸣潮 DPS 计算器 (WuWa DPS Calculator)

这是一个基于 Web 的《鸣潮》(Wuthering Waves) 角色伤害计算器。旨在帮助玩家通过直观的界面，快速计算角色在不同等级、装备不同武器和声骸时的理论伤害收益。

## 功能特性

*   **全角色数据支持**：内置所有已上线角色的基础数据。
*   **精准武器成长**：基于 Wiki 数据，支持 1-90 级武器主/副词条的精确插值计算。
*   **声骸系统完全模拟**：
    *   收录 23 套声骸套装（包含最新的 1.1-1.4 版本套装）。
    *   支持自定义声骸主词条与副词条。
    *   自动计算套装效果收益。
*   **本地化支持**：全界面汉化，并尽量使用游戏内官方术语（如“凌冽决断之心”）。
*   **极速体验**：所有资源本地化并经过极致压缩，无网络加载延迟。

## 快速开始 (本地开发)

确保你的电脑已安装 [Node.js](https://nodejs.org/) (推荐 v18 或 v20+)。

1.  **安装依赖**：
    ```bash
    npm install
    # 或者
    npm ci
    ```

2.  **启动开发服务器**：
    ```bash
    ./start_dev.sh
    # 或者直接运行
    npm run dev
    ```

3.  **访问应用**：
    打开浏览器访问 `http://localhost:3000`。

## 部署上线

该项目基于 Next.js 构建，支持多种部署方式。

### 方式一：Docker 部署 (推荐 - 云服务器/VPS)

项目已内置 `Dockerfile`，可直接一键容器化部署。

1.  **构建镜像**：
    ```bash
    docker build -t wuwa-dps-calc .
    ```

2.  **运行容器**：
    ```bash
    docker run -d -p 3000:3000 --name wuwa-calc wuwa-dps-calc
    ```

访问 `http://你的服务器IP:3000` 即可。

### 方式二：Vercel (推荐 - 免费/个人)

1.  将本项目推送至 GitHub/GitLab。
2.  在 [Vercel](https://vercel.com/) 上导入该仓库。
3.  Vercel 会自动识别 Next.js 并完成构建部署。

### 方式三：传统部署 (PM2)

1.  **构建**：
    ```bash
    npm run build
    ```
2.  **启动**：
    ```bash
    npm start
    ```
    (建议配合 pm2 使用: `pm2 start npm --name "wuwa-calc" -- start`)

## 数据维护指南

项目自带数据抓取脚本，用于从 Wiki 同步最新数据（位于 `scripts/` 目录）。

*   `node scripts/fetch_characters.js`: 更新角色数据和头像。
*   `node scripts/fetch_weapons.js`: 更新武器数据和图标。
*   `node scripts/fetch_all_sets.js`: 抓取最新声骸套装数据。

注意：抓取后的 JSON 文件需在 `src/data/dataSources.ts` 中引入并整合。

## 项目结构

```
wuwa-dps-calc/
├── src/
│   ├── app/              # 页面逻辑 (Next.js App Router)
│   ├── components/       # UI 组件 (WeaponCard, EchoGroup 等)
│   ├── data/             # 数据源 (dataSources.ts 管理所有游戏数据)
│   ├── types/            # TypeScript 类型定义
│   └── utils/            # 核心计算引擎 (calculator.ts)
├── public/
│   └── assets/           # 本地静态资源 (武器/角色图标)
├── scripts/              # 数据爬虫脚本
├── Dockerfile            # Docker 部署配置
└── next.config.ts        # Next.js 配置
```

## 常见问题

*   **图片显示不出来？**
    请确保运行了 `npm run build`，并且 `public/assets` 目录下有通过脚本下载的资源。
*   **计算数值有误差？**
    本计算器基于 Wiki 理论数值插值，可能与游戏内面板存在 0.1% 的浮点误差，属于正常现象。

---
Created by [Your Name/Antigravity]