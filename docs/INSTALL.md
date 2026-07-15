# Windows 与 macOS 安装运行指南

本项目是基于浏览器运行的 Web 应用，不需要安装桌面客户端。开发运行需要 Git、Node.js 和 npm。

## 环境要求

- Windows 10/11 或当前仍受支持的 macOS
- Git
- Node.js `20.19+` 或 `22.12+`
- npm（安装 Node.js 时会一并安装）
- 支持 WebGL 的现代浏览器，推荐最新版 Chrome 或 Edge；macOS 也可使用 Safari

安装完成后可以运行以下命令检查版本：

```bash
git --version
node --version
npm --version
```

## Windows 安装与运行

### 1. 安装基础环境

1. 从 [Git for Windows](https://git-scm.com/download/win) 安装 Git。
2. 从 [Node.js](https://nodejs.org/) 安装满足版本要求的 Node.js。
3. 安装时保持默认选项，并允许安装程序把 Git、Node.js 和 npm 加入系统 `PATH`。
4. 安装完成后重新打开 PowerShell。

### 2. 下载项目

在准备存放项目的目录中打开 PowerShell：

```powershell
git clone https://github.com/helty2024/zhongkangshenzhi.git
cd zhongkangshenzhi
```

### 3. 安装依赖并启动

```powershell
npm install
npm run dev
```

终端显示 `Local` 地址后，在浏览器打开：

```text
http://127.0.0.1:5173/
```

如果 PowerShell 提示 `npm.ps1` 无法运行，可以直接使用：

```powershell
npm.cmd install
npm.cmd run dev
```

## macOS 安装与运行

Intel Mac 和 Apple Silicon（M 系列芯片）使用相同步骤，不需要单独修改项目代码。

### 1. 安装基础环境

可以从以下官方网站安装：

1. 从 [Git](https://git-scm.com/download/mac) 安装 Git。
2. 从 [Node.js](https://nodejs.org/) 安装满足版本要求的 Node.js。

也可以在已经安装 Homebrew 的情况下运行：

```bash
brew install git node
```

### 2. 下载项目

打开“终端”应用：

```bash
git clone https://github.com/helty2024/zhongkangshenzhi.git
cd zhongkangshenzhi
```

### 3. 安装依赖并启动

```bash
npm install
npm run dev
```

然后在浏览器打开：

```text
http://127.0.0.1:5173/
```

## 局域网访问

如果需要用同一局域网内的另一台电脑或平板访问，在运行项目的电脑上执行：

```bash
npm run dev -- --host 0.0.0.0
```

查询运行电脑的局域网 IP：

Windows：

```powershell
ipconfig
```

macOS Wi-Fi：

```bash
ipconfig getifaddr en0
```

假设局域网 IP 是 `192.168.1.10`，其他设备访问：

```text
http://192.168.1.10:5173/
```

如果无法访问，请确认两台设备位于同一网络，并允许系统防火墙放行 Node.js 的本地网络访问。

## 检查与生产构建

执行完整检查：

```bash
npm run check
```

单独生成生产文件：

```bash
npm run build
```

构建结果位于 `dist` 目录。可以本地预览生产版本：

```bash
npm run preview
```

## 更新项目

进入项目目录后执行：

```bash
git pull origin main
npm install
npm run dev
```

当 `package-lock.json` 更新时，重新执行 `npm install` 可以保证本地依赖与项目一致。

## 常见问题

### 端口 5173 被占用

Vite 通常会自动选择下一个可用端口，请使用终端实际显示的 `Local` 地址。

### 页面空白或 3D 场景不显示

- 更新浏览器并确认硬件加速已开启。
- 优先使用最新版 Chrome 或 Edge 验证。
- 关闭可能拦截 WebGL 或本地脚本的浏览器扩展后重试。

### 安装依赖失败

确认 Node.js 版本满足要求，然后删除未完成的 `node_modules` 目录并重新执行 `npm install`。
