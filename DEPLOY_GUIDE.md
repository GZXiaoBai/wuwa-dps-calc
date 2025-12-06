# 鸣潮 DPS 计算器 - 免费云端部署指南

您提到希望能利用 "GitHub 这种" 免费部署到云端。对于本项目（基于 Next.js 开发），**Vercel** 是最佳的免费选择。
Vercel 是 Next.js 的官方开发团队推出的云平台，它能直接连接您的 GitHub 仓库，提供永久免费的 HTTPS 域名，并且完美支持我们刚刚优化的“图片加速”功能（而 GitHub Pages 不支持动态图片优化）。

以下是保姆级操作步骤：

## 第一步：将代码上传到 GitHub

您需要将本地代码推送到您的个人 GitHub 仓库。

1.  **登录 GitHub**：
    访问 [GitHub](https://github.com/) 并登录，点击右上角的 "+" 号 -> "New repository"。
2.  **创建仓库**：
    *   Repository name: `wuwa-dps-calc` (或任意名字)
    *   选择 **Public** (公开) 或 **Private** (私有) 均可（Vercel 都支持）。
    *   点击 "Create repository"。
3.  **推送本地代码**：
    在您的项目根目录 (`/Users/zhoujunjie/PersonalProjects/WuwaDPS/wuwa-dps-calc`) 打开终端，依次执行以下命令（替换 `your-username` 为您的 GitHub 用户名）：

    ```bash
    # 初始化 Git (如果尚未初始化)
    git init
    git add .
    git commit -m "Initial commit: Wuwa DPS Calculator v1.0"

    # 关联远程仓库
    git branch -M main
    git remote add origin https://github.com/your-username/wuwa-dps-calc.git

    # 推送代码
    git push -u origin main
    ```

## 第二步：在 Vercel 上一键部署

1.  **注册/登录 Vercel**：
    访问 [Vercel官网](https://vercel.com/signup)，选择 **"Continue with GitHub"** 进行登录。
2.  **导入项目**：
    *   登录后，在 Dashboard 点击 **"Add New..."** -> **"Project"**。
    *   在左侧 "Import Git Repository" 列表中，找到您刚刚创建的 `wuwa-dps-calc` 仓库，点击 **"Import"**。
3.  **配置并部署**：
    *   Framework Preset: 默认会自动识别为 `Next.js`。
    *   Root Directory: 保持默认 `./`。
    *   点击 **"Deploy"** 按钮。
4.  **等待完成**：
    等大约 1-2 分钟，部署完成后，屏幕上撒花，并会给您一个免费的访问链接（例如 `https://wuwa-dps-calc.vercel.app`）。

## 为什么选择 Vercel 而不是 GitHub Pages？

虽然 GitHub Pages 也是免费的，但它仅支持“纯静态”网页。
本项目使用了 Next.js 的 **高性能图片优化 (Image Optimization)** 技术，将原本 20MB+ 的 GIF 图片自动转换为极小的 WebP 格式，这需要 Vercel 的云端服务器支持。
如果强行部署到 GitHub Pages，图片加载速度会变慢，且需要修改大量代码配置。

## 后续更新

以后如果您想更新网站，只需在本地修改代码后，再次执行：
```bash
git add .
git commit -m "更新说明"
git push
```
Vercel 会自动检测到 GitHub 的代码变动，并自动重新部署最新版本。
