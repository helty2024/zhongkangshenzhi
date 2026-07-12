# 核心模块说明

本文档描述 MVP 中主要模块的职责和边界。

## 1. 设计器应用壳 `AppShell`

职责：

- 组织整体页面布局。
- 放置顶部工具栏、左侧资源栏、右侧属性栏和 3D 画布。
- 不直接处理 Three.js 细节。

主要组件：

- `TopToolbar`
- `LeftSidebar`
- `RightInspector`
- `DesignerCanvas`

## 2. 3D 画布 `DesignerCanvas`

职责：

- 创建 React Three Fiber 的 `Canvas`。
- 渲染场景对象。
- 渲染灯光、相机、网格、控制器。
- 接收全局状态并映射为 Three.js 场景。

MVP 依赖：

- `Canvas`
- `OrbitControls`
- `TransformControls`
- `Environment` 或基础灯光组件

## 3. 场景对象模型 `SceneObject`

职责：

- 统一描述场景中的可编辑对象。
- 支持基础几何体和导入模型。
- 保存变换、材质、资源引用等信息。

建议数据结构：

```ts
type SceneObjectType = 'cube' | 'sphere' | 'cylinder' | 'model';

type SceneObject = {
  id: string;
  name: string;
  type: SceneObjectType;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  material: SceneMaterial;
  source?: ModelSource;
};
```

## 4. Zustand 设计器状态 `designerStore`

职责：

- 保存项目的核心状态。
- 提供对象增删改查方法。
- 管理选中对象。
- 管理当前变换模式。
- 管理灯光和相机配置。
- 提供保存和加载项目所需的数据入口。

核心状态：

```ts
type TransformMode = 'translate' | 'rotate' | 'scale';

type DesignerState = {
  objects: SceneObject[];
  selectedObjectId: string | null;
  transformMode: TransformMode;
  camera: CameraState;
  lights: LightState[];
};
```

核心动作：

- `addPrimitive(type)`
- `addModel(source)`
- `selectObject(id)`
- `updateObject(id, patch)`
- `removeObject(id)`
- `setTransformMode(mode)`
- `updateMaterial(id, materialPatch)`
- `loadProject(project)`
- `resetProject()`

## 5. 几何体模块 `geometry`

职责：

- 定义基础几何体类型。
- 创建基础对象的默认数据。
- 保持几何体创建逻辑独立于 UI。

MVP 支持：

- cube
- sphere
- cylinder

## 6. 材质模块 `materials`

职责：

- 定义 MVP 材质数据结构。
- 将普通 JSON 材质数据转换为 Three.js 可用参数。
- 为属性面板提供默认值和更新规则。

建议数据结构：

```ts
type SceneMaterial = {
  color: string;
  metalness: number;
  roughness: number;
};
```

MVP 使用 `meshStandardMaterial` 即可。

## 7. 变换模块 `transforms`

职责：

- 管理 translate、rotate、scale 三种编辑模式。
- 封装与 `TransformControls` 相关的状态同步。
- 在用户拖拽后更新 Zustand 中的对象数据。

注意事项：

- 拖拽变换控件时需要暂时禁用 `OrbitControls`。
- 变换结束后要把 Three.js 对象的 position、rotation、scale 同步回状态。

## 8. GLB/GLTF 导入模块 `import-export/gltfImport`

职责：

- 读取用户选择的 `.glb` 或 `.gltf` 文件。
- 加载模型并加入场景。
- 为模型对象记录来源信息。

MVP 限制：

- 优先支持单文件 `.glb`。
- `.gltf` 可能依赖外部 bin 或贴图，第一版可以标记为有限支持。

## 9. 项目 JSON 模块 `projectSerializer`

职责：

- 将当前设计器状态导出为 JSON。
- 从 JSON 恢复设计器状态。
- 控制项目文件版本号，便于后续兼容升级。

建议格式：

```ts
type ProjectFile = {
  version: 1;
  name: string;
  objects: SceneObject[];
  camera: CameraState;
  lights: LightState[];
};
```

## 10. PNG 导出模块 `pngExport`

职责：

- 从当前 WebGL canvas 导出 PNG。
- 触发浏览器下载。

实现方向：

- 配置 R3F canvas 保留绘图缓冲区。
- 使用 `canvas.toDataURL('image/png')`。
- 通过临时 `a` 标签下载图片。

## 11. 属性面板 `RightInspector`

职责：

- 显示选中对象信息。
- 编辑位置、旋转、缩放。
- 编辑颜色、金属度、粗糙度。
- 未来扩展灯光和相机参数。

MVP 优先级：

1. 对象名称和类型。
2. 位置、旋转、缩放。
3. 颜色、金属度、粗糙度。

## 12. 工具栏 `TopToolbar`

职责：

- 添加基础几何体。
- 切换变换模式。
- 导入模型。
- 保存 JSON。
- 加载 JSON。
- 导出 PNG。

工具栏按钮应尽量保持直接、明确，不承载复杂配置。

