<div align="center">

# `sculta/studio`

**基于 [Sculta](https://github.com/wrong-nebula/sculta) 纯 Rust WASM 内核的零安装、纯浏览器 3D 参数化 CAD 工作台。**

*致敬 OpenCode 极简工业美学 · ~15ms WebAssembly 布尔建模 · 实时参数滑块 · PBR 影棚视口 · 矢量工程三视图 · BYOK AI 建模副驾*

[English](README.md) · **简体中文**

[![在线试玩](https://img.shields.io/badge/▶%20浏览器零安装在线试玩-sculta%2Fstudio-f59e0b?style=for-the-badge&labelColor=141212)](https://jayjay9191.github.io/sculta-studio/)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0--or--later-141212?style=for-the-badge&labelColor=262323)](LICENSE)
[![Engine: Sculta 0.5.0 WASM](https://img.shields.io/badge/engine-sculta--3d%200.5.0%20WASM-30d158?style=for-the-badge&labelColor=262323)](https://github.com/wrong-nebula/sculta)

<br/>

<a href="https://jayjay9191.github.io/sculta-studio/">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/hero-light.png">
    <img src="docs/assets/hero-dark.png" alt="Sculta Studio — 致敬 OpenCode 的浏览器 3D 参数化 CAD 工作台" width="100%" />
  </picture>
</a>

</div>

## 板宽改了，孔位跟着变了吗？

安装板从 60 mm 加宽到 80 mm，两个文件都能打开，但只有一个保持了 8 mm 的孔心边距。[在线体验 Fit Check](https://jayjay9191.github.io/sculta-studio/fit.html) 或[下载离线版](https://github.com/jayjay9191/sculta-studio/raw/refs/heads/main/public/fit.html)，切换三份 STL，查看孔心偏差并保存 JSON 报告。也可以[从命令行核对几何尺寸](fit/README.md)。

![孔位复核](docs/assets/fit-zh.png)

---

## 项目亮点

[wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) 是新一代纯 Rust 无头 3D 建模内核（约 3 MB SIMD128 WASM），毫秒级即可生成严格水密的实体几何。**Sculta Studio** 将这颗引擎完整搬进浏览器，无需任何后端服务器，配合致敬 **OpenCode** 的暖炭黑 / 暖纸白双主题设计语言，打造开箱即用的参数化造物工作台：

| 核心模块 | 体验细节 |
| :--- | :--- |
| **实时参数化滑块 + 光标微调** | 自动解析脚本顶部的数值变量与 `# @range(min, max, step) @label(...)` 注释生成精密滑块；拖动时在独立 Web Worker 内通过 `requestAnimationFrame` 合并计算并零拷贝传输 GLB；编辑器内支持 `Alt + ↑/↓` 直接步进微调光标下的数字。 |
| **专业 CAD 级 3D 视口与四分屏** | Three.js ACES 影棚光照、4 套 HDR 光照预设、**2×2 同步工程四分屏 (`Q`)**（`TOP / ISO / FRONT / RIGHT`）、交互式 **3D ViewCube**、28° **CAD 刀锋折线轮廓**、**实时 3D 尺寸标尺 (`Dims`)**、点对点卡尺测距、**45° 悬垂热力图 + 256×256mm 打印热床**、多级比例**爆炸视图 (`Explode`)**、带琥珀色导引框的 **X/Y/Z 实时截面剖切**、以及一键录制 4 秒高清旋转短片 (`.webm`)。 |
| **1200×900 工程蓝图与剖切诊断** | 一键从 3D 交互视口切到带尺寸标注与图框的 **矢量 SVG 工程三视图**，或纯 Rust 诊断渲染模式（`Shaded / Section / Wire / Scale`）。 |
| **工程质检、耗材克重估算与 BOM** | 实时检测水密性 (`WT OK`)、非流形边、欧拉示性数、最小壁厚、孔/凸台尺寸与零件装配干涉 (`Intersecting`)；内置 **PLA / PETG-CF / 树脂 / 6061 铝合金 / 黄铜 / 不锈钢 / 钛合金** 真实克重与材料成本估算，支持一键复制 Markdown 或导出 CSV **BOM 物料表**。 |
| **7 种工业格式直出 + 本地模型挂载** | 纯前端本地导出 `.glb`、解析 B-Rep `.step`（直进 SolidWorks / Fusion 360）、`.3mf`（直进拓竹 Bambu Studio / PrusaSlicer）、`.stl`、`.obj`、`.svg`、`.png`；支持直接把本地 `.stl / .glb / .obj` 拖入画布供 `load("...")` 布尔运算。 |
| **可视化画廊、双向材质编辑与可嵌入 3D 挂件** | 内置 **20 套缩略图可视化作品画廊弹窗**、**双向同步可视化 PBR 材质编辑器**（调色盘/金属度/粗糙度实时回写 `| mat(...)`）、**`?embed=1` 可嵌入博客/文档的交互式 3D `<iframe>` 挂件**（含可折叠参数滑块与 README 徽章一键生成）、**OpenSCAD → Sculta-Pipe 零后端即时转换器**、**1600×1000 瑞士工业风展示海报卡片直出**、行级快照 Diff、离线可用 **PWA Service Worker**、以及 `EN / 中文` 一键双语切换。 |
| **BYOK AI 建模副驾** | 纯前端直连 DeepSeek / OpenAI / OpenRouter / 本地 Ollama（API Key 仅保存在浏览器 `localStorage`），自动注入实时 `sculta spec` 并在生成后执行最多 2 轮 WASM 严格水密自愈校验。 |

---

## 内置 20 套全水密、零干涉参数化作品库

所有内置预设均通过 Vitest 接入真实 `sculta-3d` WASM 内核测试——不仅校验默认参数下的**零装配干涉 (`Intersecting = 0`)**，还对**每一个滑块的最小值与最大值边界**做了全自动极值压测，确保怎么拖都 100% 水密零破面：

| [▶ CNC 涡轮增压多叶片叶轮](https://jayjay9191.github.io/sculta-studio/?preset=turbo-impeller) | [▶ 行星齿轮传动系](https://jayjay9191.github.io/sculta-studio/?preset=planetary-gears) | [▶ 马耳他十字间歇机构](https://jayjay9191.github.io/sculta-studio/?preset=geneva-drive) |
| :---: | :---: | :---: |
| ![涡轮叶轮](docs/gallery/turbo-impeller-iso.png) | ![行星齿轮传动系](docs/gallery/planetary-gears-iso.png) | ![马耳他十字机构](docs/gallery/geneva-drive-iso.png) |
| **[▶ 十字滑块联轴器三件套](https://jayjay9191.github.io/sculta-studio/?preset=oldham-coupling)** | **[▶ 放射状紫铜芯铝散热器](https://jayjay9191.github.io/sculta-studio/?preset=radial-heatsink)** | **[▶ 建筑扭转雕塑花器](https://jayjay9191.github.io/sculta-studio/?preset=twisted-vase)** |
| ![十字滑块联轴器](docs/gallery/oldham-coupling-iso.png) | ![放射状散热器](docs/gallery/radial-heatsink-iso.png) | ![建筑扭转花器](docs/gallery/twisted-vase-iso.png) |

此外还内置 14 套工业与创意作品：[偏心凸轮配顶杆机构](https://jayjay9191.github.io/sculta-studio/?preset=cam-follower)、[三轴同心陀螺仪万向环](https://jayjay9191.github.io/sculta-studio/?preset=gyro-gimbal)、[双材质啮合正齿轮组](https://jayjay9191.github.io/sculta-studio/?preset=spur-gears)、[阳极氧化 CNC 仪器机箱](https://jayjay9191.github.io/sculta-studio/?preset=anodized-enclosure)、[MX 机械键盘个性键帽](https://jayjay9191.github.io/sculta-studio/?preset=artisan-keycap)、[博朗风多孔音箱面板](https://jayjay9191.github.io/sculta-studio/?preset=acoustic-grille)、[五孔工业拉丝法兰](https://jayjay9191.github.io/sculta-studio/?preset=steel-flange)、[钛合金螺旋六角螺栓](https://jayjay9191.github.io/sculta-studio/?preset=titanium-bolt)、[NEMA-17 步进电机加强支架](https://jayjay9191.github.io/sculta-studio/?preset=stepper-bracket)、[立体浮雕金属铭牌](https://jayjay9191.github.io/sculta-studio/?preset=embossed-badge)、[紫铜方转八角过渡风道](https://jayjay9191.github.io/sculta-studio/?preset=copper-duct)、[指数扩张声学号角](https://jayjay9191.github.io/sculta-studio/?preset=acoustic-horn)、[陶土手作弧柄马克杯](https://jayjay9191.github.io/sculta-studio/?preset=terracotta-mug)、[包豪斯极简桌面收纳坞](https://jayjay9191.github.io/sculta-studio/?preset=bauhaus-organizer)。

---

## 快速启动

```bash
git clone https://github.com/jayjay9191/sculta-studio.git
cd sculta-studio
npm install
npm run dev
```

### 测试与静态打包

```bash
# 运行单元测试 + 20 套预设零干涉、OpenSCAD 转换器与全滑块极值 WASM 水密压测
npm test

# 使用 Sculta WASM 批量生成 docs/gallery/ 官方级渲染图
npm run gallery

# 零告警代码分包静态构建（输出 dist/ 可直接部署 GitHub Pages / Vercel / Cloudflare Pages）
npm run build
```

---

## 致谢与开源协议

- 几何内核由 [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) (`sculta-3d`) 强力驱动。
- 界面视觉体系致敬 [OpenCode](https://opencode.ai)。
- 遵循与上游一致的 **GNU General Public License v3.0 or later** ([LICENSE](LICENSE)) 开源协议。
