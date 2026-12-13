# 部署与分发（按需选一种）

相册是纯静态网页，三种分发形态：本地 / 局域网 / 公网。

## 形态一：本机或拷贝到别的电脑

- 打开：双击 `index.html` 或 `打开相册.cmd`（认相对路径，挪到哪都好使）；终端用
  `start "" "路径\圣诞相册\index.html"`（CMD）。
- 拷贝：整个文件夹或打成 zip。**看相册零依赖**；只有跑 `重建相册.cmd` 才需要 Node.js ≥ 22。

## 形态二：局域网（同一 WiFi 零拷贝）

在相册目录起临时静态服务（Node 十行 http 服务即可），对方浏览器访问 `http://本机IP:端口`。
首次启动 Windows 防火墙弹窗需点"允许"。缺点：本机关机即失效。

## 形态三：GitHub Pages（公网链接，发谁都能看）

**隐私红线**：公开仓库 = 照片对所有人可见。放真实私密照片前先加口令门，且如实告知用户"口令门只挡路人，挡不住技术拆解"。当前模板默认放的应是 AI 演示图。

本机（Windows）实测可用的完整流程：

1. 建仓库：用 GitHub MCP 的 create_repository（public、不 autoInit）。
2. **二进制文件（照片/背景图）绝不能走 MCP 的 push_files/create_or_update_file**——JSON 字符串会损坏二进制字节。必须本地 git push。
3. 准备仅含网页文件的部署目录（index.html + assets/ + photos/，剔除 tools/cmd/txt），然后：
   ```
   git init -b main && git add -A && git commit -m "..."
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```
4. **推送被掐断时的修复序列**（本机网络对 github.com 的 TLS 有间歇性干扰，依次尝试）：
   - `git config http.sslBackend schannel`（本机 schannel 可通而 OpenSSL 不行）；
   - `git config http.version HTTP/1.1` + `http.postBuffer 524288000`（治 HTTP/2 sideband 断流）；
   - 重试 2-3 次，间隔几秒（408/EOF 多为瞬时故障）。
5. 开启 Pages（MCP 无此接口，用 API）：
   - 凭据：`git credential fill`（输入 `protocol=https\nhost=github.com\n`）取回令牌；
   - **令牌只在内存使用：不打印、不落盘、不进命令行参数**。header 用 `curl -K -` 从 stdin 传，或 PowerShell 变量 + Invoke-RestMethod；
   - `POST https://api.github.com/repos/<user>/<repo>/pages`，body 写临时文件 `{"source":{"branch":"main","path":"/"}}` 用 `-d @文件` 传（PowerShell 内联 JSON 会被引号转义弄坏），期望 HTTP 201，返回 html_url。
6. 约 60 秒后验证：标题正确、`.fcard` 数量与照片数一致、照片 HEAD 200 且 naturalWidth>0。

更新线上照片：本地 photos 换图 → 跑重建 → 同一部署目录 `git add -A && git commit && git push`（沿用已配置的 schannel/HTTP1.1），地址不变。

## 口令门（可选，公开分享私密照片前用）

- `config.js` 增加口令哈希字段；`album.js` 内嵌纯 JS sha256（不要依赖 crypto.subtle，file:// 非安全上下文）。
- 全屏不透明 gate 层（z-index 高于灯箱与手机拦截页），输入命中后 `sessionStorage` 记忆本标签页。
- 挡路人级别：gallery.js 与 photos 直链仍可被拿到。

> AI生成
