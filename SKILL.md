---
name: xmas-3d-photo-wall
description: "Build a zero-dependency, Christmas-themed 3D floating photo-wall album as static HTML — photos floating in 3D space, drag-to-reposition with persistence, orbit the whole scene by dragging empty space, wheel dolly zoom, double-click lightbox with paper backs, CSS particle Christmas tree and beating 3D heart, mobile blocked by design. Trigger when the user wants to make/build/generate a 圣诞相册、3D 照片墙、立体照片空间、浮空照片墙、节日相册网页, or wants to customize text/theme, add photos, fix interactions (拖不动/旋转/点不开), or deploy such an album (本地/局域网/GitHub Pages 公网链接)."
name_cn: "圣诞 3D 浮空照片墙"
description_cn: "生成可环绕旋转、照片可拖动摆位的 3D 浮空照片墙相册（圣诞风格模板，零依赖，支持本地与 GitHub Pages 部署）"
create_source: super-agent-skill-creator
---

# 圣诞 3D 浮空照片墙

把 assets/template 复制出来就是一个完整相册；scripts/scaffold_album.py 一条命令生成目标目录。产出是纯静态网页（HTML/CSS/JS 单文件夹，零依赖、离线可用），默认文件输出到用户偏好的 D:\TeleAgent输出\<相册名>\。

## 快速流程

1. **生成**：
   ```powershell
   python <skill>/scripts/scaffold_album.py "D:\TeleAgent输出\<相册名>" --title "标题" --footer "页脚一句"
   ```
   （--kicker 小英文、--subtitle 副标题可选；用户没提就先不填，模板有默认值）
2. **照片**：用户已有照片→直接请用户提供并放进 photos\；还没有→用图像生成做演示图（见下）。
3. **重建**：`node tools/build-gallery.mjs`（或双击 重建相册.cmd），生成 assets/gallery.js（文件清单+标题）。照片张数不限，模板自动缩放排版塞进一屏。
4. **打开**：双击 打开相册.cmd / index.html；终端用 `start "" "路径\index.html"`。
5. **验收**：按 references/pitfalls.md 第 7 条做实测（矩阵、canvas 采样、照片 200+naturalWidth），不要只看"没报错"。

## 文件约定

- 照片放 `photos\`，支持 jpg/png/webp/gif/bmp；按文件名自然排序。
- 排序前缀写法 `01-标题.jpg`：序号只管排序，页面显示为「标题」（build 脚本自动剥掉前缀）。
- 标题 = 去扩展名去前缀的文件名。

## 定制地图（用户会提的需求 → 改哪里）

| 需求 | 位置 |
|---|---|
| 标题 / 小英文 / 副标题 / 页脚 | `assets/config.js` 四个字段，改完刷新即生效 |
| 换背景 | 同名替换 `assets/bg.jpg`（横向 ≈2560×1440） |
| 配色 / 间距 / 卡片质感 | `assets/album.css` 顶部 `:root` 变量与 `.frame` |
| 圣诞树/爱心粒子数量与位置 | `assets/album.js` 的 `fx` 模块（foliage/lights/heartPts 数量、cx/cy） |
| 旋转灵敏度 / 俯仰限制 | album.js 里 `dx * 0.28`、`-72, 72` |
| 滚轮步长 | `e.deltaY * 0.45` 与 clamp(-800, 520) |
| 心跳频率/幅度 | `time * 6.0` 与 `0.13 * beat` |
| 手机拦截文案 | index.html `.mobile-block`（拦截本身是刻意设计，不要"顺手"做响应式） |
| 加口令门 | 见 references/deploy.md 末节 |

## 演示图生成注意（坑多，务必照做）

- **逐张调用**图像生成，不要一次请求多张——n>1 可能返回一张 2×2 拼贴。
- 长宽比混排（1:1 / 3:4 / 4:3 / 9:16）才有浮空错落感；避免同一原图裁太多相似区域。
- 生成图右下角的「AI生成」水印按平台要求**保留**，构图避开右下角即可。
- 生成后用视觉模型核验一遍内容（是不是拼贴、爱心是否倒置等）。

## 交互规格（模板已实现，验收对照）

- 拖动照片：改位置，localStorage 持久化（换浏览器/清缓存会丢，属正常）；拖动量与位移 1:1 精确一致。
- 拖动空白处：整个 3D 空间环绕旋转（水平 360°，垂直 ±72°）；**立即跟手，不做缓动**。
- 滚轮：整体推拉（-800~520px）。
- 双击照片：大图（← → 切换，Esc 关闭）；**单击不开**。
- 双击空白：视角+远近瞬时复位，矩阵应精确等于 `matrix(1, 0, 0, 1, 0, 0)`。
- 旋转超过 90°：照片显示相纸背面（非镜像）。

## 参考文档（按需读，不必全读）

- **改交互 / 修 bug / 加 3D 效果前**：读 [references/pitfalls.md](references/pitfalls.md)——9 条实测踩坑（3D 命中遮挡、原生拖拽吞事件、帧率无关手势、生成图拼贴等），模板里的对应代码是解药，勿删。
- **要分发/部署时**：读 [references/deploy.md](references/deploy.md)——本地 / 局域网 / GitHub Pages 三种形态完整步骤，含本机 TLS 掐断的修复序列、令牌安全规则与隐私红线。
- 视觉验收需临时 HTTP 服务时（Playwright 禁 file://），按平台后台命令模板登记任务，验完即关。