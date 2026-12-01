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

### 2.2 界面与行为开关

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `readOnlyFields` | boolean | `false` | 只读模式：区域属性（X/Y/W/H/角度）锁定，标签不可再切换，新建区域也按只读处理。<span style="color:#e02020"><strong>（本仓库改造）</strong></span> |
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
           meta="id:2113472310019198978,tagSetId:2113473291662495745,name:人脸,color:#1373fb,tool:RectangleTool"/>
    <Label value="鼻子" background="#ef172d" rounded
           meta="id:2113472612478849026,tagSetId:2113473291662495745,name:鼻子,color:#ef172d,tool:KeyPointTool"/>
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

<span style="color:#e02020"><strong>（本仓库改造）</strong></span> `meta` 中可带 `tool:工具名`，与下列工具一一对应（`Base.jsx` 会按 meta 决定工具栏是否显示该工具；工具切换逻辑现已改为「选中标签即选中第一个工具」，见下方说明）：

| 工具名 | 对应标签 |
| --- | --- |
| `RectangleTool` | `<Rectangle>` 两点矩形 |
| `Rectangle3PointTool` | `<Rectangle>` 三点（旋转）矩形 |
| `PolygonTool` | `<Polygon>` 多边形 |
| `EllipseTool` | `<Ellipse>` 椭圆 |
| `KeyPointTool` | `<KeyPoint>` 关键点 |
| `BrushTool` | `<BrushLabels>` 画笔 |

> **<span style="color:#e02020">（本仓库改造）</span>工具切换与显示逻辑内置在 `Label.jsx`**：选中带 `meta.tool` 的标签时，工具栏**只显示并选中该工具**；选中未配置 `tool` 的标签时，**展示全部工具并选中第一个工具**。逻辑不依赖页面是否监听 `labelClick`。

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
| `<Ellipse>` | `strokeWidth`、`showToolbar` | 椭圆 |
| `<KeyPoint>` | `strokeWidth`、`showToolbar`、`snap` | 关键点，供 `KeyPointTool` 使用。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>`showToolbar` 属性与 `KeyPointTool` 均为本仓库新增 |
| `<BrushLabels>` | — | 画笔/掩码 |
| `<Image>` | `value`（如 `$image`）、`zoom` | 图片对象 |

- `showToolbar="false"`：不在工具栏展示该工具图标，只能通过点击标签激活（配合 `meta.tool`）。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>
- 关闭 `showToolbar` 后仍可用 `ls.singleTool("KeyPointTool")` 以代码方式激活。<span style="color:#e02020">（本仓库改造）</span>
- 区域被锁定（`isReadOnly()`）时，画笔/橡皮擦工具自动隐藏且不允许继续绘制。<span style="color:#e02020"><strong>（本仓库改造）</strong></span>

### 3.3 行为约束<span style="color:#e02020">（本仓库改造）</span>

未选中任何标签时**不能**开始标注：`Image.checkLabels()` 现在要求至少选中一个标签才允许画区域；只有当图片对象上完全没有带标签的控件（如只有 `<Rectangle>` 没有 `<Labels>`）时才放行。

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

// 代码切换工具（等价于点击带 meta.tool 的标签）
ls.singleTool("KeyPointTool");
ls.allTool();
```

---

## 6. 完整示例

```js
localStorage.removeItem("panelState");

var ls = new LabelStudio("label-studio", {
  readOnlyFields: true,
  hideTools: ["move"],
  disableRelations: true,
  config: `<View>
    <Labels name="label" toName="image" strokeWidth="3">
      <Label value="人脸" background="#1373fb" rounded meta="id:1,tagSetId:2,name:人脸,color:#1373fb,tool:RectangleTool"/>
      <Label value="鼻子" background="#ef172d" rounded meta="id:3,tagSetId:2,name:鼻子,color:#ef172d,tool:KeyPointTool"/>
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

// 工具显示/切换已内置：带 meta.tool 的标签只显示该工具，未配置的标签展示全部工具并选中第一个
ls.on("labelClick", (label, selected) => {
  console.log(label.value, label.meta);
});
```

如需按标签固定工具，在 `labelClick` 里覆盖即可：

```js
ls.on("labelClick", (label) => {
  const tool = String(label.meta || "").match(/tool:(\w+)/)?.[1];
  if (tool) ls.singleTool(tool);
});
```

## 7. 注意事项

1. `readOnlyFields: true` 会锁定区域属性并禁止改标签，仅用于纯查看/校验场景。
2. `hideTools` 只影响工具栏显示，不影响快捷键与代码调用。
3. 同一页面多次初始化时建议先 `LabelStudio.destroyAll()`，避免事件与工具管理器残留。
4. `localStorage.removeItem("panelState")` 用于清掉侧栏布局缓存，改动面板布局后若界面错乱可加上。
5. 标签 `meta` 是字符串键值对（逗号分隔），本项目的解析约定为 `key:value`，值里不要包含逗号与冒号。
6. 示例页 `web/libs/editor/public/index.html` 组合了上述本仓库改造：`readOnlyFields` + `hideTools` + `disableRelations` + `meta.tool` + `labelClick` 调 `singleTool/allTool`，可直接对照参考。
7. 同一对象字面量里不要重复写 `hideTools`（index.html 中曾出现两处），后者会覆盖前者。
