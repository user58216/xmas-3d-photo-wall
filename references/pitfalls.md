# 踩坑实录（本项目实测，复用时必读）

本模板的每一条都对应一次真实返工。改动交互与 3D 行为前先读对应条目。

## 1. 3D 容器会"挡住"自己的子元素（命中测试）

**症状**：拖动/点击照片完全无反应，`elementFromPoint` 返回 `.stage` 而不是卡片；只有 z>0 的照片能点中。

**原因**：`.space` / `.stage` 容器盒子（铺满视口、z=0 平面）参与 3D 命中测试，负深度照片在它"后面"，指针事件被容器平面截走。

**修法（模板已内置，勿改）**：
```css
.space, .stage { pointer-events: none; }
.fcard { pointer-events: auto; }
```
需要"拖空白处旋转"时，加一个独立的 `orbit-pad`（z-index 介于背景与 .space 之间、pointer-events:auto），不要把 .space 改回 auto。

## 2. 按住拖动被浏览器当成"原生拖拽"，事件被吞

**症状**：照片只能拖出实际距离的一小部分（如只走 1/5），事件流里 `pointerdown → 1 次 pointermove → pointercancel → lostpointercapture`，之后的 pointer 事件全丢（被原生 drag 会话吃掉）。

**修法（模板已内置，勿删）**：
```js
stage.addEventListener('dragstart', e => e.preventDefault());
```
```css
.fcard, .fcard * { -webkit-user-drag: none; user-select: none; }
```
照片 `<img>` 必须 `draggable = false`。排查这类问题直接在 document 上记录 pointer 事件流（capture 阶段），比猜快得多。

## 3. 手势交互不要依赖每帧缓动

**症状**：拖动旋转/滚轮/双击复位出现"慢动作"，两次操作间隙视角还在漂移，像是被谁偷偷复位。

**原因**：旋转/缩放只更新 target，靠 rAF 每帧 lerp 追赶；重度 3D 场景帧率不稳时收敛极慢。

**铁律**：
- 用户手势（拖动旋转、滚轮、复位）**当场写当前值**，不留给 lerp；
- 渲染循环只在数值变化时写 style（缓存上一次字符串再比对）；
- 复位后验证 `getComputedStyle(stage).transform === 'matrix(1, 0, 0, 1, 0, 0)'`，必须是精确相等。

## 4. 照片排版必须等图片加载后再精排

先按估算比例（0.75）出一版布局，每张图 `onload/onerror` 后记录 `ratio = naturalHeight/naturalWidth`，全部加载完 `layout()` 重排一次。懒加载图拿不到尺寸。

## 5. 旋转到背面：相纸背，不是镜像

```css
.frame, .frame img, .frame figcaption { backface-visibility: hidden; }
.back { position:absolute; inset:0; transform: rotateY(180deg); backface-visibility: hidden; }
```
`.back` 放在 `.float` 内、`.frame` 之后。不加 backface-visibility 到 img/figcaption，会看到镜像文字。

## 6. 图片生成（ImageGen）的三个坑

- **一次生成多张不可靠**：请求 n=4 张"不同场景"，实际可能返回一张 2×2 四宫格拼贴。要多个独立场景就**逐张调用**，并事后用视觉模型核验是不是拼贴。
- **水印保留**：生成图右下角有"AI生成"水印，属平台要求，**保留、不要刻意裁掉**；构图取景时可避开右下角。
- **演示图"撞脸"**：从同一原图裁多个区域会互相重复，同列观感差。不同场景的裁切要拉开构图差异，且给足不同长宽比（1:1 / 3:4 / 4:3 / 9:16 混排）才有瀑布/浮空错落感。

## 7. 验收方法（证据，不是感觉）

- **旋转角度**：读 `getComputedStyle(stage).transform`，角度应与拖动量精确一致（系数 dx*0.28）。
- **特效是否真的在画**：`canvas.getContext('2d').getImageData(...)` 采样 alpha>8 的像素比例，>0 即在渲染。
- **照片是否真的加载**：HEAD/fetch 返回 200 且 `img.complete && naturalWidth>0`。
- **命中对象**：`elementFromPoint(x, y)` 应返回 `.frame/.fcard` 而非 `.stage`。
- **干净状态测试**：注意 `saved` 位置是页面加载时从 localStorage 读进内存的，运行中 `localStorage.clear()` 不影响本次已加载的 `saved` 变量——跨页面测试会"带记忆"，属正常设计不是 bug。

## 8. Playwright 禁止直接开 file://

视觉验收时起一个临时本地 HTTP 服务（Node 十行静态服务即可），登记为后台任务、验完即关；交付物本身仍是纯静态离线版。

## 9. 中文路径/文件名

`img.src` 用 `encodeURI(path)`；PowerShell 5.1 读写中文内容脚本时用 here-string + `Invoke-Expression`（工具链已验证可靠），`.cmd` 里中文输出容易乱码，脚本提示一律 ASCII。

> AI生成
