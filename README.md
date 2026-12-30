<div align="center">

# 魔塔 · HD-2D

**经典策略回合制魔塔的现代 HD-2D 重制网页版**

[![Version](https://img.shields.io/badge/version-1.1.0-d4a040?style=flat-square)](https://github.com/luopc1218/magic-tower/releases)
[![Play Online](https://img.shields.io/badge/Play-GitHub%20Pages-2ea44f?style=flat-square)](https://luopc1218.github.io/magic-tower/)
[![Three.js](https://img.shields.io/badge/Three.js-HD--2D-000000?style=flat-square&logo=threedotjs)](https://threejs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)

**简体中文** · [English](./README.en.md) · [日本語](./README.ja.md)

</div>

---

## 简介

**魔塔 · HD-2D** 是一款基于 **Three.js + React + TypeScript** 构建的现代 HD-2D 像素风策略地牢游戏。项目融合了 3D 立体景深、移轴虚化、动态火炬光影与经典像素精灵演出，支持桌面端与移动端浏览器直接游玩，并提供开箱即用的单文件离线分发版。

## 实机截图

| 主菜单界面 | HD-2D 地牢探索 |
| :---: | :---: |
| ![主菜单界面](./docs/screenshots/title.jpg) | ![HD-2D 地牢探索](./docs/screenshots/exploration.jpg) |

| 回合制战斗演出 | 移动端触屏适配 |
| :---: | :---: |
| ![回合制战斗演出](./docs/screenshots/battle.jpg) | <img src="./docs/screenshots/mobile.jpg" alt="移动端触屏适配" width="240" /> |

## 核心特性

- **HD-2D 实时渲染**：基于 Three.js 打造的立体石砖场景、动态火光与辉光后处理，支持视角旋转与多档画质调节。
- **双端无缝适配**：桌面端支持全键盘畅玩；移动端提供精准十字方向键、点格自动寻路与触控优化界面。
- **原声与改编双音轨**：支持经典原声与 JRPG 改编音轨自由切换，内置无缝循环与启动预热解码。
- **多语言支持**：原生内置 **简体中文 / English / 日本語**，首次启动自动匹配浏览器语言，支持局内即时切换。
- **便捷系统与离线运行**：支持 5 档本地手动存档、实时自动存档、多步撤回、图鉴显伤与楼层传送；支持打包为单个独立 HTML 文件离线分享游玩。

## 快速开始

### 在线游玩

直接通过 GitHub Pages 访问（支持 PC 与手机浏览器）：

👉 **[https://luopc1218.github.io/magic-tower/](https://luopc1218.github.io/magic-tower/)**

### 离线单文件版

前往 [Releases](https://github.com/luopc1218/magic-tower/releases) 下载 `MagicTower-HD2D-v1.1.html`，无需安装任何运行环境或本地服务，直接用现代浏览器打开即可离线游玩。

## 操作说明

| 功能 | 桌面端（PC） | 移动端（触屏） |
|---|---|---|
| 移动 / 交互 / 战斗 | `↑ ↓ ← →` 或 `W A S D` | 左下角十字键 / 点击地图格寻路 |
| 加速战斗演出 | 按住 `Space` | 按住屏幕任意位置 |
| 怪物图鉴 | `L` | 底部「图鉴」按钮 |
| 楼层传送 | `G` | 底部「传送」按钮 |
| 撤回上一步 | `Z` | 底部「撤回」按钮 |
| 旋转 3D 视角 | `Q` / `E` | 底部「视角」按钮 |
| 存读档 / 设置 | `F` / `O` | 底部「存档」/「设置」按钮 |
| 静音 / 返回主菜单 | `M` / `Esc` | 顶部静音 / 主菜单按钮 |

## 本地开发与构建

环境要求：Node.js `>= 18`

```bash
# 安装依赖
npm install

# 启动本地开发服务器
npm run dev

# 类型检查与生产构建（输出至 dist/）
npm run build

# 打包单文件离线版（输出至 release/MagicTower-HD2D-v1.1.html）
npm run build:singlefile
```

## 技术栈

- **渲染引擎**：Three.js（WebGL、UnrealBloomPass、自定义移轴后处理）
- **前端框架**：React 19、TypeScript 5、Vite 6
- **音频系统**：Web Audio API（无缝循环、实时音轨切换与预解码缓存）
- **数据存储**：Browser `localStorage`（自动存档与多槽位持久化）
