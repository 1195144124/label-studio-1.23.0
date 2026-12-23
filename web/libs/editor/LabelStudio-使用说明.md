# LabelStudio 前端实例用法说明

本文说明 `new LabelStudio("label-studio", { ... })` 的构造参数、`config` 标注配置写法、事件与方法，内容对应 `web/libs/editor` 当前代码（含本仓库对关键点工具、`hideTools`、`readOnlyFields` 等的改造）。

---

## 1. 初始化

```js
var ls = new LabelStudio("label-studio", {
  config: "<View>...</View>",
  task: { data: { image: "./public/images/astro-visuals.jpg" } },
  interfaces: ["panel", "update", "submit", "skip", "controls", "topbar", "side-column"],
});

ls.on("labelStudioLoad", (store) => { /* ... */ });
```

- 第一个参数是根元素：元素 id 字符串或 DOM 元素（找不到会抛错 `Root element not found`）。
- 第二个参数是配置对象，会与默认值 `{ interfaces: [...] }` 合并。
- 页面里可同时创建多个实例，`LabelStudio.destroyAll()` 可统一销毁。

---

## 2. 构造参数

### 2.1 数据与配置

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `config` | string | — | 标注配置 XML，见第 3 节 |
| `task` | object | `null` | 任务数据，如 `{ id, data: { image }, annotations: [], predictions: [] }` |
| `project` | object | `null` | 项目信息 |
| `interfaces` | string[] | 见下方 | 控制界面显示哪些区域 |
| `user` | object | `null` | 当前用户 |
| `users` | object[] | `[]` | 用户列表 |
| `keymap` | object | — | 自定义快捷键映射，初始化时写入 `Htx.Hotkey.setKeymap` |
| `explore` | boolean | `false` | 探索模式（只读浏览） |
| `taskHistory` | array | `[]` | `[{ taskId, annotationId }]` 任务历史 |
| `annotationStore` | object | `{ annotations: [], predictions: [], history: [] }` | 预置标注/预测，例如 `annotationStore: { annotations: [...], predictions: [...] }` |
| `instanceOptions` | object | — | `{ reactVersion: "v18" \| "v17" }`，切换 React 渲染版本 |

`interfaces` 可选值（未设置时使用 `defaultOptions` 的全量列表）：

```
panel, update, submit, skip, controls, infobar, topbar, instruction, side-column,
annotations:history, annotations:tabs, annotations:menu, annotations:current,
annotations:add-new, annotations:delete, annotations:view-all, annotations:comments,
annotations:copy-link, annotations:deny-empty, annotations:summary, annotations:hide-info,
predictions:tabs, predictions:menu, auto-annotation, edit-history, debug,
topbar:prevnext, topbar:task-counter
```

常用裁剪示例：

```js
interfaces: ["panel", "controls", "submit"],  // 只保留侧栏标注区 + 提交按钮
```

#### 回显已有标注（`task.annotations`）

把假数据/后端数据直接塞进 `task.annotations[].result` 即可回显，`result` 里每项要带上 `type`、`from_name`（= 控件 `name`）、`to_name`、`original_width/original_height` 和对应形状的 `value`：

```js
task: {
  data: { ocr: "./public/images/astro-visuals.jpg" },
  annotations: [
    {
      id: 1,
      result: [
        // 矩形（RectangleLabels）
        {
          id: "fake-rect-1", from_name: "label", to_name: "image", type: "rectanglelabels",
          original_width: 800, original_height: 600,
          value: { x: 8, y: 10, width: 20, height: 22, rotation: 0, rectanglelabels: ["家具"] },
        },
        // 多边形
        {
          id: "fake-poly-1", from_name: "poly", to_name: "image", type: "polygon",
          original_width: 800, original_height: 600,
          value: { points: [[55, 15], [68, 18], [65, 32], [54, 28]], polygonlabels: [] },
        },
        // 椭圆
        {
          id: "fake-ellipse-1", from_name: "ellipse", to_name: "image", type: "ellipse",
          original_width: 800, original_height: 600,
          value: { x: 80, y: 25, radiusX: 8, radiusY: 6, rotation: 0, ellipselabels: [] },
        },
        // 关键点
        {
          id: "fake-kp-1", from_name: "kp", to_name: "image", type: "keypoint",
          original_width: 800, original_height: 600,
          value: { x: 30, y: 70, width: 1, keypointlabels: [] },
        },
      ],
    },
  ],
},
onLabelStudioLoad: (LS) => {
  // 已有回显标注时直接复用，别再新建空白标注，否则默认选中的是新空白标注
  const existing = LS.annotationStore.annotations[0];
  if (existing) return LS.annotationStore.selectAnnotation(existing.id);

  const c = LS.annotationStore.addAnnotation({ userGenerate: true });
  LS.annotationStore.selectAnnotation(c.id);
},
```

- 坐标都是百分比（0–100）；`type` 与 `<Rectangle>/<Polygon>/<Ellipse>/<KeyPoint>` 的区域模型一一对应。
- 只读场景（`readonly: true`）下这些回显区域可以选中查看，但 Delete 键删不掉，符合预期。

### 2.2 界面与行为开关

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `readOnlyFields` | boolean | `false` | 只锁定详情面板里的区域属性（X/Y/W/H/角度），不影响绘制。<span style="color:#e02020"><strong>（本仓库改造）</strong></span> |
| `readonly` | boolean | `false` | 标注只读：新建与已加载的标注全部 `readonly`，区域不可绘制/移动/编辑/删除，标注工具不再展示。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>实现见 `AppStore.readonly` 字段 + `AnnotationStore.addAnnotation()` 中 `options.readonly ?? self.store.readonly` |
| `hideToolsOnLabelDeselect` | boolean | `false` | 取消选中标签时是否收起全部标注工具（`singleTool()` 选中的工具也会被清空）。默认 `false`：再次点击标签取消选中后，工具保持当前选中，可继续标注。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>实现见 `AppStore.hideToolsOnLabelDeselect` + `Label.setSelected()` / `Labels.afterCreate()` |
| `disableRelations` | boolean | `false` | 关闭关系功能，隐藏关系面板与「创建关系」按钮。<span style="color:#e02020"><strong>（本仓库改造）</strong></span> |
| `hideTools` | string[] | `[]` | 隐藏工具栏工具，可选 `"move"`、`"zoom"`、`"rotate"`、`"brightness"`、`"contrast"`。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>实现于各工具 `viewClass` 中判断 `root.hideTools` 命中则返回 `null` |
| `settings` | object | `{}` | 细分设置，见下表 |

`settings` 常用项：

| 键 | 默认值 | 说明 |
| --- | --- | --- |
| `enableHotkeys` | `true` | 是否启用快捷键 |
| `enablePanelHotkeys` | `true` | 是否启用面板快捷键 |
| `enableTooltips` | `false` | 工具提示 |
| `enableLabelTooltips` | `true` | 标签提示 |
| `fullscreen` | `false` | 全屏 |
| `bottomSidePanel` | `false` | 侧栏放到底部 |
| `forceBottomPanel` | `false` | 强制底部面板 |
| `sidePanelMode` | — | 侧栏模式（`developer` / `annotation` 等） |
| `imageFullSize` | `false` | 图片原始大小 |
| `enableAutoSave` | `false` | 自动保存草稿 |
| `showLabels` | `false` | 显示标签 |
| `showAnnotationsPanel` | `true` | 显示标注面板 |
| `showPredictionsPanel` | `true` | 显示预测面板 |
| `preserveSelectedTool` | `true` | 记住上次选中的工具 |
| `videoHopSize` | `10` | 视频跳帧步长 |
| `invertedZoom` | `false` | 反转缩放方向 |

### 2.3 回调（事件）

构造参数中的所有 `onXxx` 会被自动映射成事件监听（`onSubmitAnnotation` → `"submitAnnotation"`），等价于后面用 `ls.on("submitAnnotation", fn)` 注册：

```js
new LabelStudio("label-studio", {
  onSubmitAnnotation: (store, annotation) => {
    console.log(annotation.serializeAnnotation());
  },
});
```

可用回调：`onLabelStudioLoad`、`onTaskLoad`、`onSubmitAnnotation`、`onUpdateAnnotation`、`onDeleteAnnotation`、`onSkipTask`、`onUnskipTask`、`onEntityCreate`、`onEntityDelete`、`onLabelClick`、`onGroundTruth`、`onSelectAnnotation`、`onAcceptAnnotation`、`onRejectAnnotation`、`onStorageInitialized`、`onSubmitDraft`、`onNextTask`、`onPrevTask`。

---

## 3. config 标注配置

```xml
<View>
  <Labels name="label" toName="image" strokeWidth="3">
    <Label value="人脸" background="#1373fb" rounded
           meta="id:2113472310019198978,tagSetId:2113473291662495745,name:人脸,color:#1373fb"/>
    <Label value="鼻子" background="#ef172d" rounded
           meta="id:2113472612478849026,tagSetId:2113473291662495745,name:鼻子,color:#ef172d"/>
  </Labels>
  <KeyPoint name="kp-1" toName="image" strokeWidth="5" showToolbar="false"/>
  <Rectangle name="bbox" toName="image" strokeWidth="3" showToolbar="false"/>
  <Image name="image" value="$image" zoom="true"/>
</View>
```

### 3.1 Labels / Label

| 属性 | 说明 |
| --- | --- |
| `name` | 控件名，结果里的 `from_name` |
| `toName` | 绑定的对象标签（这里是 `image`） |
| `choice` | `single`（默认）/ `multiple` |
| `strokeWidth` | 标签色条宽度 |
| `treeStyle` | `true` 时标签以**树形结构**展示（带缩进连接线），支持 `<Label>` 多层嵌套。<span style="color:#e02020"><strong>（本仓库改造）</strong></span> |
| `Label.value` | 标签值，结果里的 `labels` |
| `Label.background` | 颜色 |
| `Label.rounded` | 圆角样式 |
| `Label.alias` | 别名，如 `category:x,code:y` |
| `Label.hotkey` | 快捷键 |
| `Label.meta` | 业务自定义元信息 |

<span style="color:#e02020"><strong>（本仓库改造）</strong></span> 标签与工具的对应关系**不再写在 `meta` 里**，改由数据层维护。可用的工具名：

| 工具名 | 对应标签 |
| --- | --- |
| `RectangleTool` | `<Rectangle>` 两点矩形 |
| `Rectangle3PointTool` | `<Rectangle>` 三点（旋转）矩形 |
| `PolygonTool` | `<Polygon>` 多边形 |
| `EllipseTool` | `<Ellipse>` 椭圆 |
| `KeyPointTool` | `<KeyPoint>` 关键点 |
| `BrushTool` | `<BrushLabels>` 画笔 |

> **<span style="color:#e02020">（本仓库改造）</span>内核行为**：点击标签时内核不再抢选任何工具（避免「先显示一个工具、再跳到目标工具」的闪变）；工具完全由页面在 `labelClick` 里异步请求后决定：命中走 `ls.singleTool(工具名)`，返回空走 `ls.allTool()`（展示全部并选中第一个）。取消选中全部标签时，`Label.setSelected()` 会把 `manager.labelSelected` 置 false 并 `unselectAll()`，工具栏一个工具都不展示。
>
> 对应改动：`Base.jsx` 的工具显隐不再读标签 `meta`，改为「已选中的工具显示 + `showAllSegmentation` 时全部显示 + 无选中标签时全部隐藏」；`Manager.addTool()` 在没有任何选中工具时默认选中第一个分割工具（所有控件 `showToolbar="false"` 时也能有默认工具）；`Label.jsx` 只同步标签选中态与清空工具，不再预选工具；`selectTool()` 保证同一时刻只有一个工具被选中。
>
> ```js
> ls.on("labelClick", async (label, selected) => {
>   if (!selected) return;                       // 只在选中标签时处理
>   const id = String(label.meta || "").match(/id:(\d+)/)?.[1];
>   const tool = await fetch(`/api/label-tool?id=${id}`).then((r) => r.json()).then((d) => d.tool);
>
>   if (tool) ls.singleTool(tool);               // 接口返回工具则切换成该工具
>   else ls.allTool();                           // 返回空则展示全部工具并选中第一个
> });
> ```

**<span style="color:#e02020">（本仓库改造）</span>树形（多级）标签**：给 `<Labels>` 加 `treeStyle="true"`，并把子级 `<Label>` 直接嵌套在父级 `<Label>` 里即可：

```xml
<Labels name="labels" toName="image" treeStyle="true" choice="multiple">
  <Label value="建筑" background="green">
    <Label value="住宅" background="lightgreen">
      <Label value="独栋" background="#a8e6a8"/>
      <Label value="公寓" background="#78ca78"/>
    </Label>
    <Label value="工厂" background="olive"/>
  </Label>
  <Label value="车辆" background="blue">
    <Label value="汽车" background="lightblue"/>
  </Label>
  <Label value="行人" background="orange"/>
</Labels>
```

- 只有开启 `treeStyle` 才使用树形容器样式（`.labels_tree`）：层级左侧连接线、固定宽度 200px、最大高度 500px 超出滚动；关闭时嵌套结构仍可展开，但按普通列表布局展示。
- 嵌套层级不受限制，父子节点都可被选中，选中的节点值会作为该区域的 `labels`。
- 常与 `choice="multiple"` 搭配，允许一条区域同时带上多级标签。

### 3.2 区域标签

| 标签 | 关键属性 | 说明 |
| --- | --- | --- |
| `<Rectangle>` | `strokeWidth`、`showToolbar` | 矩形，供 `RectangleTool` / `Rectangle3PointTool` 使用 |
| `<Polygon>` | `strokeWidth`、`showToolbar` | 多边形，供 `PolygonTool` 使用 |
| `<Ellipse>` | `strokeWidth`、`showToolbar` | 椭圆，供 `EllipseTool` 使用。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>`showToolbar` 属性为本仓库新增 |
| `<KeyPoint>` | `strokeWidth`、`showToolbar`、`snap` | 关键点，供 `KeyPointTool` 使用。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>`showToolbar` 属性与 `KeyPointTool` 均为本仓库新增 |
| `<BrushLabels>` | — | 画笔/掩码 |
| `<Image>` | `value`（如 `$image`）、`zoom` | 图片对象 |

- `showToolbar="false"`：不在工具栏展示该工具图标，只能通过点击标签激活（工具归属由数据层决定）。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>
- 关闭 `showToolbar` 后仍可用 `ls.singleTool("KeyPointTool")` 以代码方式激活。<span style="color:#e02020">（本仓库改造）</span>
- 区域被锁定（`isReadOnly()`）时，画笔/橡皮擦工具自动隐藏且不允许继续绘制。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>

### 3.3 行为约束<span style="color:#e02020">（本仓库改造）</span>

未选中任何标签时**不能**开始标注：`Image.checkLabels()` 现在要求至少选中一个标签才允许画区域；只有当图片对象上完全没有带标签的控件（如只有 `<Rectangle>` 没有 `<Labels>`）时才放行。

工具栏显隐规则：

- 初始加载或全部取消选中标签（仅 `hideToolsOnLabelDeselect: true` 时）→ **一个标注工具都不展示**（`Label.setSelected()` 同步 `Manager.labelSelected = false`，同时 `showAllSegmentation = false` 并 `unselectAll()` 清空工具选中态；`Base.jsx` 对该对象的工具直接返回 null）
- 选中/切换标签 → 由 `labelClick` 里异步获取结果后切换：命中工具走 `singleTool()`，返回空走 `allTool()`（展示全部并选中第一个）；内核不再在点击瞬间抢选第一个工具，避免「先显示一个工具、再跳到目标工具」的闪变
- `ls.allTool()` → 展示全部工具并选中第一个；`ls.singleTool(工具名)` → 只展示并选中该工具
- 只读模式（`readonly: true`）→ 标注工具全部隐藏（`Base.jsx` 中 `annotation.isReadOnly()` 返回 null），绘制/编辑/删除同时失效

---

## 4. 事件

注册方式两种，效果相同：

```js
// 1) 构造参数
new LabelStudio("label-studio", { onSubmitAnnotation: (store, ann) => {} });

// 2) 实例方法
ls.on("submitAnnotation", (store, ann) => {});
ls.off("submitAnnotation", handler);
```

| 事件 | 回调参数 | 触发时机 |
| --- | --- | --- |
| `labelStudioLoad` | `(store)` | 实例初始化完成（常在这里 `addAnnotation`） |
| `storageInitialized` | `(store)` | 存储初始化完成 |
| `taskLoad` | `(store, task)` | 任务加载 |
| `submitAnnotation` | `(store, annotation)` | 提交新标注 |
| `updateAnnotation` | `(store, annotation, extraData)` | 更新已有标注 |
| `beforeSaveAnnotation` | `(store, annotation, { event })` | 保存前，返回 `false` 可阻止保存 |
| `deleteAnnotation` | `(store, annotation)` | 删除标注 |
| `selectAnnotation` | `(annotation, selected, options)` | 切换标注 |
| `selectHistory` | `(store, annotation, historyItem)` | 切换历史版本 |
| `skipTask` / `unskipTask` | `(store, extraData)` | 跳过 / 取消跳过任务 |
| `nextTask` / `prevTask` | `(taskId, annotationId?)` | 下一篇 / 上一篇 |
| `entityCreate` | `(region)` | 新建区域 |
| `entityDelete` | `(region)` | 删除区域 |
| `regionClicked` | `(region)` | 点击区域 |
| `regionLabelChanged` | `(region)` | 区域标签变更 |
| `regionFinishedDrawing` | `(region, connectedRegions)` | 区域绘制完成 |
| `labelClick` | `(labelInfo, selected)` | 点击标签（面板中的 Label）。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>`labelInfo` 为含 `value/id/meta/alias/background/hotkey` 的普通对象，`selected` 为点击后的状态 |
| `choiceSelected` | `(choice, isSelected, value)` | 勾选 Choice |
| `groundTruth` | `(store, annotation, value)` | 设为 ground truth |
| `acceptAnnotation` | `(store, { isDirty, entity })` | 点击 Accept |
| `rejectAnnotation` | `(store, { isDirty, entity, comment })` | 点击 Reject |
| `customButton` | `(store, buttonName, { isDirty, entity, button })` | 自定义按钮点击 |

示例：

```js
ls.on("entityCreate", (region) => {
  region.labeling?.selectedLabels?.forEach((label) => {
    console.log(label.value, label.meta);
  });
});
```

点击区域（`regionClicked`）取 `meta`：事件参数是区域模型（Area），而 `meta` 挂在 `Label` 上，需要经 `region.labeling.selectedLabels` 反查：

```js
ls.on("regionClicked", (region) => {
  // region.type: rectangleregion / polygonregion / ellipseregion / keypointregion
  const labels = region.labeling?.selectedLabels ?? []; // Label 模型数组

  labels.forEach((label) => {
    console.log("标签值:", label.value);
    console.log("meta:", label.meta); // "id:2095471647700369409,tagSetId:...,name:家具,color:#33d481"
  });

  const businessId = (String(labels[0]?.meta || "").match(/id:(\d+)/) || [])[1];
  console.log("业务 id:", businessId);
});
```

> - `regionClicked` 在画布区域点击和侧栏大纲区域项点击时都会触发；双击在 Konva 区域上走 `onDoubleClickRegion`，不会触发该事件。
> - 未登记在 `External.js` 里的回调只能写成 `ls.on("regionClicked", fn)`，没有 `onRegionClicked` 构造选项。
> - 只有「带 Label 子标签」的区域才有 `meta`；单独的 `<Rectangle>/<Polygon>/<Ellipse>/<KeyPoint>` 创建的区域 `selectedLabels` 为空。
> - `region.toJSON()` 只包含标签字符串数组，不含 `meta`。

---

## 5. 实例方法 / 属性

| 成员 | 说明 |
| --- | --- |
| `ls.on(event, cb)` / `ls.off(event, cb)` | 事件监听 / 移除 |
| `ls.singleTool(toolName)` | 只激活指定工具（同时关闭「显示全部工具」），返回是否找到。<span style="color:#e02020"><strong>（本仓库改造）</strong></span> |
| `ls.allTool()` | 打开「显示全部工具」，并默认选中第一个分割工具（每次调用都会重新选中）。<span style="color:#e02020"><strong>（本仓库改造）</strong></span> |
| `ls.store` | AppStore 实例（可访问 `annotationStore` 等） |
| `ls.events` | 事件分发器 |
| `ls.root` / `ls.options` | 根元素 / 合并后的配置 |
| `ls.destroy()` | 销毁当前实例 |
| `LabelStudio.destroyAll()` | 销毁所有实例 |
| `LabelStudio.Component` | React 组件形式（`<LabelStudio />`） |

常用操作：

```js
// 创建并选中一个空白标注
ls.on("labelStudioLoad", (LS) => {
  const c = LS.annotationStore.addAnnotation({ userGenerate: true });
  LS.annotationStore.selectAnnotation(c.id);
});

// 代码切换工具（等价于点击标签后数据层返回的结果）
ls.singleTool("KeyPointTool");
ls.allTool();
```

---

## 6. 完整示例

```js
localStorage.removeItem("panelState");

var ls = new LabelStudio("label-studio", {
  readOnlyFields: true,
  readonly: false, // 设为 true 则标注只读：不可绘制/编辑/删除，标注工具失效
  hideTools: ["move"],
  disableRelations: true,
  config: `<View>
    <Labels name="label" toName="image" strokeWidth="3">
      <Label value="人脸" background="#1373fb" rounded meta="id:1,tagSetId:2,name:人脸,color:#1373fb"/>
      <Label value="鼻子" background="#ef172d" rounded meta="id:3,tagSetId:2,name:鼻子,color:#ef172d"/>
    </Labels>
    <KeyPoint name="kp-1" toName="image" strokeWidth="5" showToolbar="false"/>
    <Rectangle name="bbox" toName="image" strokeWidth="3" showToolbar="false"/>
    <Image name="image" value="$image" zoom="true"/>
  </View>`,
  interfaces: ["panel", "update", "submit", "skip", "controls", "topbar", "side-column"],
  task: { data: { image: "./public/images/astro-visuals.jpg" } },
  onLabelStudioLoad: (LS) => {
    const c = LS.annotationStore.addAnnotation({ userGenerate: true });
    LS.annotationStore.selectAnnotation(c.id);
  },
  onSubmitAnnotation: (store, annotation) => {
    console.log(JSON.stringify(annotation.serializeAnnotation()));
  },
});

// 点击标签时异步获取该标签对应的工具，再切换工具
ls.on("labelClick", async (label, selected) => {
  if (!selected) return; // 取消选中不处理，内核会自动收起全部工具

  const id = String(label.meta || "").match(/id:(\d+)/)?.[1];
  const tool = await fetchLabelToolFromServer(id); // 返回工具名或 null

  if (tool) ls.singleTool(tool);
  else ls.allTool();
});
```

## 7. 注意事项

1. `readOnlyFields: true` 只锁定详情面板的区域属性（X/Y/W/H/角度），**不影响绘制**；要让标注工具整体进入只读状态请用 `readonly: true`。
2. `readonly: true` 会作用于所有标注（含 `task.annotations` 回显的标注与用户新建的标注），区域可选中查看、可点 Delete 但删不掉。
3. `hideTools` 只影响工具栏显示，不影响快捷键与代码调用。
4. 同一页面多次初始化时建议先 `LabelStudio.destroyAll()`，避免事件与工具管理器残留。
5. `localStorage.removeItem("panelState")` 用于清掉侧栏布局缓存，改动面板布局后若界面错乱可加上。
6. 标签 `meta` 是字符串键值对（逗号分隔），本项目的解析约定为 `key:value`，值里不要包含逗号与冒号。
7. 示例页 `web/libs/editor/public/index.html` 组合了上述本仓库改造：`readOnlyFields` + `readonly` + `hideTools` + `disableRelations` + `task.annotations` 回显 + `labelClick` 中异步取工具后调 `singleTool()/allTool()`，可直接对照参考。
8. 同一对象字面量里不要重复写 `hideTools`（index.html 中曾出现两处），后者会覆盖前者。
9. 回显数据里的 `from_name` 必须和 config 中控件的 `name` 完全一致，`type` 要和区域标签对应（`rectanglelabels` / `polygon` / `ellipse` / `keypoint`），否则区域不显示。
