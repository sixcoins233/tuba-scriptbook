# 📖 Tuba Scriptbook（DM 台词本副屏提词器）

> **面向跑团 DM 副屏（竖屏优先 · 兼容横屏）的独立台词本编辑器与场景跟随提词器**  
> **与 [TubaTable VTT (`dnd-5e-2024-vtt`)](https://github.com/sixcoins233/dnd-5e-2024-vtt) 完全解耦的只读伴侣应用，也可离线独立用于任何跑团或面团**

[![Version](https://img.shields.io/badge/version-0.1.0-amber)](https://github.com/sixcoins233/tuba-scriptbook)
[![Companion](https://img.shields.io/badge/VTT%20Companion-TubaTable-blue)](https://github.com/sixcoins233/dnd-5e-2024-vtt)
[![Node](https://img.shields.io/badge/Node.js-20%2B-green)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-MIT-brightgreen)](./LICENSE)

---

## 🔗 配套跑团平台

本项目是 **[🎲 TubaTable — D&D 5e 2024 中文轻量跑团平台与 DM 指挥台](https://github.com/sixcoins233/dnd-5e-2024-vtt)** 的官方解耦伴侣工具：

- **零侵入只读接入**：无需修改 TubaTable 任何源码或数据库，直接通过现有 API 与 Socket.IO 订阅当前激活场景、NPC 名单与 PC 被动察觉/调查/洞悉；
- **完全独立运行**：独立进程（默认端口 `:3002`）与独立本地 JSON 数据目录（`data/`），不开 VTT 也能随时离线写剧本、建草稿、备团。

---

## ✨ 核心特性

- **🗺️ 场景实时跟随 & 防打断保护**
  - 主屏在 TubaTable 切换场景时，副屏自动切到该场景绑定的默认主台本，并在顶栏列出同场景的所有共享台本标签；
  - 支持 **`🔗 跟随中 / 📌 已锁定`** 一键切换；**编辑中或锁定时**切场景绝不强行跳走打断打字，仅在顶部弹出温和的跳转提示条；
  - 切到尚未绑定台本的场景时，直接提供「套模板新建并绑定」或「从预备台本库中一键绑定」。
- **🌐 台本 ↔ 场景多对多绑定（跨场景共享 & 提前预建）**
  - **1 份台本绑定多个场景**：通用话术、公共线索池改一处全部关联场景同步生效；
  - **1 个场景挂载多份台本**：主线台本 + NPC 常驻台词 + 公共情报池顶栏标签秒切，支持指定 `★ 默认主本`；
  - **提前预建草稿**：备团时可先不绑场景自由编写，等在 VTT 建好场景后再一键勾选绑定。
- **🧩 6 大结构化板块 + 临场速记**
  1. **🎭 场景描写 / 朗读框**：高对比暗色方框文本、感官/BGM 氛围标签、DM 内部备注、`已读` 勾选与一键复制；
  2. **💬 角色台词**：按 NPC 分组、顶部 NPC 快速筛选胶囊、演绎提示条（声线/口癖/动机）、情绪标签与 `已说` 勾选（连上 VTT 时支持快速引入人物志 NPC）；
  3. **⚡ 事件逻辑与分支**：`WHEN` 触发条件 → 检定 DC 徽章 → `✅ 成功` / `❌ 失败` / 任意条 `🔀 IF → THEN` 额外分支 + `未触发 / 进行中 / 已触发 / 已跳过` 状态切换 + **关联台本一键跳转**；
  4. **🔍 秘密与线索池**：不绑死地点的关键情报清单，附投放来源建议与 `已给出` 开关；
  5. **⚔️ 遭遇与场面速查**：敌方伏兵提醒、怪物战术意图/撤退阈值、场景机关与常用 DC 便签；
  6. **📄 自由笔记 & 📝 临场速记**：轻量 Markdown 自由板块（支持 `**加粗**`、`==高亮==`、`*斜体*`、`- 列表`）+ 带时间戳与当前场景名的临场速记条（结团一键复制整理复盘）。
- **📱 竖屏优先 · 横屏兼容 · 顺手直写**
  - 竖屏副屏默认单栏排版 + 顶部吸顶**板块快跳栏** + 抽屉式台本库 + 4 档字号调节（`紧凑 / 标准 / 大字 / 超大`）；
  - 横屏大屏自动（或手动）切换**双栏演播布局**（左栏描写与台词，右栏事件逻辑、线索与速记）；
  - **演播 / 编辑**一键切换，演播模式下各板块右上角仍可直接点 **「微调」** 就地编辑，输入自动防抖保存；
  - 顺带展示可折叠的 **全队 PC 被动察觉 / 调查 / 洞悉速查条**，并支持局域网内用 iPad/平板打开作副屏。

---

## ⚡ 快速开始

### 环境要求
- [Node.js](https://nodejs.org/) `20+`（无需任何外部数据库）

### Windows 一键启动
1. 首次克隆后安装依赖并构建：
   ```powershell
   npm install
   npm run build
   ```
2. 双击根目录下的 **[start-scriptbook.bat](./start-scriptbook.bat)**（或运行 `npm start`），浏览器打开 **`http://localhost:3002`** 即可使用！
   - 同一 Wi-Fi 下的 iPad / 平板 / 副机可直接访问终端打印的局域网 IP 链接。

### macOS / Linux 启动
```bash
npm install
npm run build
npm start
```

### 连接 TubaTable VTT
1. 启动你的 [TubaTable VTT](https://github.com/sixcoins233/dnd-5e-2024-vtt)（默认 `http://localhost:3001`）；
2. 在台词本顶栏点击 VTT 状态按钮，确认 VTT 地址 → 点击 **「拉取战役」** → 填入 DM 密钥（默认 `dm2024`）→ **「保存并连接 VTT」**。

---

## ⌨️ 常用快捷键 & 数据存储

- `Ctrl + S`：立即保存当前台本（平时输入后 0.55 秒也会自动保存）
- `Ctrl + E`：在「演播阅读」与「备团编辑」模式之间切换
- `Ctrl + K`：打开 / 收起台本库抽屉

所有个人台本、场景绑定与临场进度均以人类可读的 JSON 文件保存在本地 `data/` 目录（已被 `.gitignore` 忽略，避免误传剧透）：
- `data/scripts/*.json` — 各台本正文
- `data/bindings.json` — 台本 ↔ 场景多对多绑定关系
- `data/runtime-state.json` — 本次跑团已读/触发勾选与临场速记（与正文分离，支持一键重置进度）
- `data/settings.json` — VTT 连接与副屏排版偏好

设置面板内同时提供 **一键导出 / 恢复完整 JSON 备份**。

---

## 🛠️ 开发命令

```bash
npm run dev       # 同时启动本地数据服务 (:3002) 与 Vite 热更新前端 (:5174)
npm run typecheck # TypeScript 严格类型检查
npm run build     # 生成生产前端产物 (dist/)
npm start         # 启动生产模式单端口服务 (:3002)
```

---

## 📜 协议

本项目基于 **[MIT License](./LICENSE)** 开源。  
**Author / Maintainer**：[@sixcoins233](https://github.com/sixcoins233)
