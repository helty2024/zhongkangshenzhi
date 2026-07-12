# 文件夹结构规划

以下结构面向 Vite + React + TypeScript + React Three Fiber 的 MVP。后续可以随功能扩展继续拆分。

```text
zhongkangshenzhi/
├─ docs/
│  ├─ ROADMAP.md
│  ├─ STRUCTURE.md
│  └─ MODULES.md
├─ public/
│  └─ models/
├─ src/
│  ├─ app/
│  │  ├─ App.tsx
│  │  └─ App.css
│  ├─ assets/
│  ├─ components/
│  │  ├─ layout/
│  │  │  ├─ AppShell.tsx
│  │  │  ├─ TopToolbar.tsx
│  │  │  ├─ LeftSidebar.tsx
│  │  │  └─ RightInspector.tsx
│  │  ├─ scene/
│  │  │  ├─ DesignerCanvas.tsx
│  │  │  ├─ SceneObject.tsx
│  │  │  ├─ SceneLights.tsx
│  │  │  ├─ SceneCamera.tsx
│  │  │  └─ TransformGizmo.tsx
│  │  └─ ui/
│  ├─ features/
│  │  ├─ geometry/
│  │  │  ├─ geometryFactory.ts
│  │  │  └─ geometryTypes.ts
│  │  ├─ materials/
│  │  │  ├─ materialTypes.ts
│  │  │  └─ materialUtils.ts
│  │  ├─ import-export/
│  │  │  ├─ gltfImport.ts
│  │  │  ├─ projectSerializer.ts
│  │  │  └─ pngExport.ts
│  │  └─ transforms/
│  │     └─ transformTypes.ts
│  ├─ store/
│  │  ├─ designerStore.ts
│  │  └─ storeTypes.ts
│  ├─ types/
│  │  └─ scene.ts
│  ├─ utils/
│  │  ├─ ids.ts
│  │  └─ file.ts
│  ├─ main.tsx
│  └─ vite-env.d.ts
├─ index.html
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
└─ README.md
```

## 目录职责

### `docs/`

项目文档，包括路线图、结构规划和核心模块说明。

### `public/models/`

用于放置示例模型或公开静态模型资源。用户导入的本地模型不一定会进入该目录，MVP 阶段优先通过浏览器文件读取。

### `src/app/`

应用入口层，负责组合整体应用，而不是承载具体业务逻辑。

### `src/components/layout/`

页面布局组件，例如顶部工具栏、左侧资源栏、右侧属性面板和整体壳层。

### `src/components/scene/`

直接和 3D 画布相关的 React Three Fiber 组件。这里负责渲染场景、灯光、相机、对象和变换控件。

### `src/components/ui/`

通用 UI 组件。MVP 阶段可以先保持轻量，后续再沉淀按钮、输入框、滑块、颜色选择器等组件。

### `src/features/`

业务能力模块。每个子目录对应一类独立能力，例如几何体、材质、导入导出、变换。

### `src/store/`

Zustand 状态管理。保存场景对象、选中对象、变换模式、灯光、相机和项目状态。

### `src/types/`

跨模块共享的类型定义，尤其是场景对象、材质、灯光、相机、项目 JSON 结构。

### `src/utils/`

通用工具函数，例如 ID 生成、文件下载、文件读取、数值转换等。

