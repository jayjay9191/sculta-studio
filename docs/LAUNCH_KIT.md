# Sculta Studio — High-Star Launch & Promotion Kit

睡醒后想把这个仓库推上 **GitHub Trending**，按下面这套验证过的节奏和现成文案直接发车即可（无需重想文案）。

---

## 第一步：推上 GitHub 并一键开启在线试玩（5 分钟）

> **铁律**：带**免安装在线 Live Demo 链接 + 顶部 15 秒高清录屏 GIF** 的前端/3D 仓库，Star 转化率是纯代码仓库的 **8–12 倍**。

```bash
cd C:\Users\Administrator\.gemini\antigravity\scratch\sculta-studio
git init -b main
git add .
git commit -m "feat: initial release of Sculta Studio (OpenCode-styled browser 3D CAD workbench)"

# 用 GitHub CLI 一键创建公开仓库并推送
gh repo create sculta-studio --public --source=. --remote=origin --push
```

推送后打开 GitHub 仓库 `Settings -> Pages -> Build and deployment -> Source` 选 **GitHub Actions**，内置的 `.github/workflows/deploy.yml` 会自动跑完 WASM 极值水密测试并发布你的在线地址 `https://<你的用户名>.github.io/sculta-studio/`！

记得在仓库右上角 **About（齿轮图标）** 填上：
- **Website**: 你的 GitHub Pages 在线体验地址
- **Topics**: `3d` `cad` `webassembly` `rust` `threejs` `parametric-design` `3d-printing` `ai-agents` `mcp` `csg` `sculta`

---

## 第二步：录一条 15 秒「一眼封神」的 README 置顶动图 / 视频

我们已经在 3D 视口底部工具栏内置了 **`Record 360° Clip`（摄像机右侧录像图标）**，可以一键导出 60fps 旋转 WebM！
如果想录完整界面操作 GIF（推荐用 ScreenToGif 或 OBS 录 1440×900，控制在 12–15 秒）：

1. **0s–4s（第一眼钩子）**：默认 OpenCode 暖炭黑主题下的 **行星齿轮系 (`Planetary Gearset`)**，开启底部 **`Dims`（实时 3D 尺寸标尺）**，鼠标拖动 `Sun Teeth` 或 `Module mm` 滑块——齿轮和 3D 毫米标尺丝滑同步生长变形！
2. **4s–8s（机械结构暴击）**：切到 **十字滑块联轴器 (`Oldham Shaft Coupling`)** 或 **放射状紫铜芯散热器 (`Radial Aluminum Heatsink`)**，点开 **`Explode`** 拉到 50%，多材质零件优雅悬空拆解！
3. **8s–11s（硬核工程背书）**：点顶栏 **`Blueprint`** 秒出 1200×900 矢量工程三视图，再点右侧 **`Audit`** 展示 `PLA / 6061 铝合金` 克重估算与水密 `WT OK`！
4. **11s–15s（审美收尾）**：切回 `3D View`，点右上角太阳图标秒切 **OpenCode 暖纸白浅色主题**，按 `⌘K` 闪现命令面板收尾。

---

## 第三步：全渠道首发文案（直接复制替换 `https://jayjay9191.github.io/sculta-studio/` 和 `https://github.com/jayjay9191/sculta-studio`）

### 1. Upstream 官方借势（最精准的第一批种子 Star！）
去 [`wrong-nebula/sculta`](https://github.com/wrong-nebula/sculta) 的 Issues / Discussions（或者给作者发个友善的 Showcase 帖）：

> **Title:** Built an open-source, zero-install browser CAD workbench for `sculta-3d` WASM (`sculta/studio`)
>
> Huge fan of Sculta v0.5.0 and the pure-Rust WASM build! Since `sculta-3d/edge` runs cleanly in a Web Worker with zero backend, I built **Sculta Studio** (GPL-3.0) — a minimalist, OpenCode-inspired browser 3D CAD workbench on top of it.
>
> - **Live Demo:** `https://jayjay9191.github.io/sculta-studio/`
> - **Repo:** `https://github.com/jayjay9191/sculta-studio`
>
> Highlights:
> - Auto-extracts top-level numeric variables (`# @range(...)`) into 60fps live parametric sliders
> - Three.js ACES PBR viewport with CAD crease edges, live 3D bounding-box dimension callouts, X/Y/Z section clipping, exploded assembly view, and 1-click 360° WebM turntable capture
> - 1-click switch to Sculta's 1200×900 SVG engineering blueprints & pure-Rust diagnostic modes (`section`, `wire`, `scale`)
> - DFM manifold audit + 3D print / CNC mass estimator & Markdown/CSV BOM export
> - 14 watertight parametric presets fuzz-tested in Vitest across min/max slider extremes
> - BYOK AI Copilot injecting live `sculta spec` with strict WASM self-healing
>
> Would love your feedback!

---

### 2. Hacker News (`Show HN`) — 建议北京时间晚上 21:30–23:30 发

> **Title:** Show HN: Sculta Studio – Zero-install browser parametric 3D CAD powered by 3MB Rust WASM
>
> **Text:**
> Hi HN, I built Sculta Studio (`https://github.com/jayjay9191/sculta-studio`), an open-source (GPL-3.0), zero-backend parametric 3D CAD workbench running entirely in the browser via `sculta-3d`'s pure-Rust WebAssembly kernel.
>
> Live playground (no login, loads directly into a meshing spur gear assembly): `https://jayjay9191.github.io/sculta-studio/`
>
> Why I built it:
> Code-CAD tools like OpenSCAD are awesome for version-controlled mechanical parts and LLM generation, but traditional CSG kernels often stall for seconds on booleans or lack analytic `.step` / `.3mf` exports and modern viewport tooling. Sculta evaluates watertight polyhedral CSG in ~10-30ms in WASM, but only had a CLI/MCP interface.
>
> What's inside:
> - Top-level scalar variables automatically become live sliders; dragging coalesces Worker evaluations via `requestAnimationFrame` and transfers `.glb` buffers zero-copy to Three.js.
> - CAD viewport features: 28° crease-edge outlines, live 3D dimension callouts, exploded assembly slider, X/Y/Z section plane, and 1200×900 dimensioned SVG blueprints.
> - DFM inspector: Euler/genus invariants, wall-thickness sampling, assembly collision detection (`Intersecting` vs `FlushContact`), 3D-print filament / CNC metal mass estimator, and `.step` / `.3mf` / `.stl` / `.glb` local exports.
> - UI inspired by OpenCode's warm-charcoal monospace aesthetic (with light paper mode and `Cmd+K` palette).
>
> Happy to answer any questions about the Web Worker WASM pipeline or parametric slider parser!

---

### 3. X (Twitter) 爆款贴（配上面录的 15 秒视频！）

> Built **sculta/studio** — a zero-install browser 3D parametric CAD studio powered by a 3MB pure-Rust WASM kernel, styled after @opencode's warm charcoal aesthetic.
>
> - Drag sliders -> watertight 3D gears, threads & enclosures deform in ~15ms
> - Exploded views, section cuts & live 3D dimensions
> - 1-click `.STEP`, `.3MF`, `.STL`, `.GLB` & 1200x900 SVG blueprints
> - 100% client-side, open-source
>
> Try it live in browser: `https://jayjay9191.github.io/sculta-studio/`
> GitHub: `https://github.com/jayjay9191/sculta-studio`

---

### 4. Reddit 高转化社区（分开发，标题贴合各版块痛点）
- **`r/3Dprinting`**：*I built a free, zero-install browser parametric CAD tool (exports watertight .3MF, .STEP & .STL locally with live sliders & filament gram estimator)*
- **`r/rust` / `r/WebAssembly`**：*Minimalist browser 3D CAD workbench powered by Sculta's 3MB SIMD128 Rust WASM kernel (~15ms CSG booleans in a Web Worker)*
- **`r/LocalLLaMA`**：*Open-source browser 3D CAD studio with local Ollama Copilot + strict WASM watertight self-healing loop*

---

### 5. 国内社区（V2EX `/go/create` 分享创造 · 掘金 · 小红书）

> **标题**：做了一个零安装纯浏览器 3D 参数化 CAD 工作台 Sculta Studio（致敬 OpenCode 极简工业风，15ms 实时变形 + 直出 STEP/3MF 3D 打印）
>
> **正文**：
> 最近迷上了 GitHub 上爆火的纯 Rust 3D 几何内核 `sculta`（WASM 只有约 3MB，布尔运算只要十几毫秒），但它官方只有命令行和 MCP，没有交互界面。
>
> 于是顺手搓了一个纯前端、零后端的开源 Web 3D 建模工作台 **Sculta Studio**，UI 视觉致敬了 OpenCode 的暖炭黑 + 暖纸白双主题和全等宽排版：
> - **自动参数滑块**：代码顶部写 `z1 = 12 # @range(8, 22, 1)` 自动变成精密滑块，拖动滑块 60fps 实时改齿轮齿数、螺纹圈数、机箱圆角；
> - **专业 CAD 视口**：PBR 影棚光 + 28° 刀锋折线轮廓 + 实时 3D 毫米尺寸标尺 + 多零件**爆炸视图** + X/Y/Z 实时剖切面 + 一键录制 4 秒 360° 旋转展示短片；
> - **工程蓝图与造物闭环**：一键切 1200×900 尺寸标注 SVG 三视图；内置水密性检测、装配干涉告警、**PLA 3D 打印耗材 / 6061 铝合金 CNC 克重估算**与 BOM 导出；支持本地直出 `.step`（可进 SolidWorks/Fusion 360）、`.3mf`（直接进拓竹 Bambu Studio 切片）、`.stl`、`.glb`；
> - **内置 14 套工业与建筑级预设 + BYOK AI 建模副驾**（支持 DeepSeek / OpenAI / 本地 Ollama，纯本地存储 Key，自动跑 WASM 水密自愈校验），支持中英双语一键切换。
>
> 在线直接玩（免登录）：`https://jayjay9191.github.io/sculta-studio/`
> GitHub 开源地址（求个 Star 支持！）：`https://github.com/jayjay9191/sculta-studio`
