# Zhongkangshenzhi 3D Designer

Zhongkangshenzhi 3D Designer 是一款 Web 端 3D 交互式设计软件。第一版目标是完成一个可运行、可编辑、可保存、可导出的 MVP，让用户可以在浏览器中完成基础 3D 场景搭建。

## MVP 目标

- 在浏览器中打开 3D 设计器。
- 添加基础几何体：立方体、球体、圆柱体。
- 导入 GLB/GLTF 3D 模型。
- 选中场景中的物体。
- 对选中物体进行移动、旋转、缩放。
- 修改物体颜色、材质、金属度、粗糙度。
- 调整灯光和相机视角。
- 保存项目为 JSON。
- 从 JSON 重新加载项目。
- 导出当前视图为 PNG 图片。

## 技术栈

- Vite
- React
- TypeScript
- Three.js
- React Three Fiber
- @react-three/drei
- Zustand

## 第一版原则

- 先做可用的设计器，不做复杂建模器。
- 先支持基础几何体和 GLB/GLTF 导入，不做 CAD、布尔运算、骨骼动画编辑。
- 先完成单用户本地编辑和本地 JSON 保存，不做账号系统、云端同步、多人协作。
- 先保证状态结构清晰、模块边界稳定，后续再扩展高级材质、历史记录、资源库等能力。

## 文档

- [开发路线图](docs/ROADMAP.md)
- [文件夹结构规划](docs/STRUCTURE.md)
- [核心模块说明](docs/MODULES.md)

## 预期开发流程

1. 初始化 Vite + React + TypeScript 项目。
2. 接入 Three.js、React Three Fiber、@react-three/drei。
3. 建立 Zustand 全局状态。
4. 实现基础 3D 画布和默认场景。
5. 逐步加入物体创建、选中、变换、材质编辑、导入导出等 MVP 功能。

