# 极简包装 3D 预览工具

一个面向包装盒产品图预览的 Web 端 MVP。当前版本聚焦单个包装盒的快速预览：上传六个面的包装设计图，调整尺寸、基础材质、灯光、背景和视角，然后导出高清 PNG。

## 当前支持

- 默认产品：包装盒 `packageBox`
- 六面贴图：正面、背面、左侧、右侧、顶部、底部
- 图片格式：PNG、JPG
- 贴图模式：`contain`、`cover`
- 包装尺寸：宽度、高度、厚度
- 一键按正面图比例调整包装宽高
- 基础材质：木质、金属、纸板
- 写实材质：光滑哑光、无反光纸板、环境反射金属和木质
- 基础颜色调整
- 摄影棚灯光：环境光、半球光、主光、补光和轮廓光
- 灯光预设：标准柔光、左侧主光、右侧主光、金属高光
- 整体亮度调节
- ACES 色调映射与程序化摄影棚环境反射
- 背景预设：白色、浅灰、深灰、黑色、透明
- 视角按钮：正面、左 45 度、右 45 度、顶部轻俯视、适应产品
- 高清导出：2048 x 2048 PNG
- 导出背景：白色 PNG、透明 PNG

## 高级功能

以下功能仍保留在折叠的“高级功能”区域，主要用于内部验证和后续扩展：

- 添加基础几何体
- 导入 GLB/GLTF 模型
- 多对象选择、隐藏、删除
- 移动、旋转、缩放控制
- 项目 JSON 保存和加载

## 当前限制

- JSON 保存暂不持久化上传的包装贴图文件。
- JSON 保存暂不持久化外部 GLB/GLTF 文件内容。
- 旧的自由贴花底层代码仍保留，但普通产品贴图不再使用这套流程。
- 当前只支持包装盒主贴图，不支持瓶体贴图。
- 当前只支持固定 2048 x 2048 导出，不支持自定义尺寸、4K 或批量导出。
- 透明背景导出不包含网格和地面阴影。

## 技术栈

- Vite
- React
- TypeScript
- Three.js
- React Three Fiber
- @react-three/drei
- Zustand

## 安装与运行

运行环境：

- Windows 10/11 或 macOS
- Git
- Node.js `20.19+` 或 `22.12+`
- 推荐使用最新版 Chrome、Edge 或 Safari

Windows PowerShell：

```powershell
git clone https://github.com/helty2024/zhongkangshenzhi.git
cd zhongkangshenzhi
npm install
npm run dev
```

macOS 终端：

```bash
git clone https://github.com/helty2024/zhongkangshenzhi.git
cd zhongkangshenzhi
npm install
npm run dev
```

启动后浏览器打开：

```text
http://127.0.0.1:5173/
```

更完整的环境安装、局域网访问、生产构建和故障排查请查看 [Windows 与 macOS 安装运行指南](docs/INSTALL.md)。

## 检查与构建

```bash
npm run typecheck
npm run build
npm run check
```

## 文档

- [Windows 与 macOS 安装运行指南](docs/INSTALL.md)
- [开发路线图](docs/ROADMAP.md)
- [文件夹结构规划](docs/STRUCTURE.md)
- [核心模块说明](docs/MODULES.md)
