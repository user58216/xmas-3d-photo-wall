# Xmas 3D Photo Wall / 圣诞 3D 浮空照片墙

一个可复用的 AI 助手技能（Skill）：一条命令生成**圣诞风格的 3D 浮空照片墙相册**——纯静态网页，零依赖，离线可用。

A reusable AI-agent skill that builds a Christmas-themed 3D floating photo-wall album: pure static HTML/CSS/JS, zero dependencies, works offline.

## 效果与交互

- 照片悬浮在 3D 空间中，近大远小、错落排布
- 拖动照片改变位置（自动记住，存于本机浏览器）
- **拖动空白处环绕旋转整个立体空间**（水平 360°、垂直 ±72°），转到背面显示相纸背
- 滚轮整体推拉远近；双击照片看大图（← → 切换，Esc 关闭）
- CSS 粒子圣诞树（自转 + 彩灯闪烁）与跳动的 3D 爱心
- 分层视差背景、飘雪、灯串、悬浮圣诞球
- 手机打开显示「请使用电脑打开」（刻意设计）
- 中文界面，文字集中在一个 config.js 里改

## 用法（给任何 AI 助手）

把本文件夹放进你的助手技能目录（或直接把 SKILL.md 交给它），然后说：

> 帮我做一个圣诞 3D 照片墙相册

助手会运行 `scripts/scaffold_album.py` 生成相册目录，放入照片后跑一次 `重建相册.cmd` 即可打开。

## 目录结构

```
├── SKILL.md                  # 技能说明与工作流（给 AI 读）
├── scripts/scaffold_album.py # 一条命令生成相册目录
├── references/pitfalls.md    # 9 条实测踩坑实录（3D 命中/原生拖拽/帧率等）
├── references/deploy.md      # 本地 / 局域网 / GitHub Pages 部署指南
└── assets/template/          # 完整相册模板（零依赖静态网页）
```

## 生态

已在 TeleAgent（星辰超级智能体）上作为原生技能测试通过；SKILL.md 与资源组织遵循通用 Skill 结构，任何支持 SKILL.md 的 AI 助手均可复用。

## License

[MIT](LICENSE)

> AI生成
