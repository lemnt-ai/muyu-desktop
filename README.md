# 一念木鱼 · Muyu Desktop

跨平台桌面宠物木鱼，使用 **Tauri 2 + Rust + React + TypeScript**。在 Windows 和 macOS 中，当用户主动启用键盘模式后，每次打字自动敲木鱼。

## 交互

- 透明无边框木鱼，拖动左上角“一念”可移动；默认置顶，设置中可关闭。
- 默认手动模式：点击木鱼或聚焦时按空格。点击“手动模式”切换全局键盘模式（macOS 会询问输入监控权限）。键盘模式下其他应用的键按下通知会触发木鱼。按住键的 OS 自动重复也计数。
- 小沙弥使用原创实时三维模型，以圆角轮廓、明快青蓝和杏橙纯色搭配、平面赛璐珞色块呈现。五官沿三维曲面绘制，轮廓随实际模型视角改变。第一次敲击时先握住槌柄，从鱼身侧边的槌座沿轴抽出，再抬腕落槌；约 0.8 秒后槌头接触木鱼，同时触发音效。打字时连续敲击，输入停止约 1 秒后把槌尾放回座内并松手。收槌途中来新输入直接原路折返。快速输入合并成可见的敲击节拍，实际次数逐笔统计；减少动画时保留静止姿态与声音。无 WebGL 2 时显示可点击的文字替代。
- 连击：相邻敲击间隔小于 900ms 连续累计，第 3 下显示 COMBO；10 / 25 / 50 连击升级提示。暂停后自动回到普通状态。
- 木鱼原创合成敲击音效，音量、静音与减少动画可配置；第一次点击以激活 WebAudio（若 WebView 未自动允许播放）。
- 今天、累计、键盘/手动次数、最高连击、近七天统计。托盘可显示、设置、隐藏并暂停、退出。
- 禁用键盘模式、隐藏、关闭宠物窗口或退出时释放监听器；启动后不自动恢复全局监听。
- 原生监听**仅累加按下通知数量**，不读取键码、字符、窗口标题、剪贴板，不阻塞按键，不发送网络请求。不持久化单次事件时间或键盘内容，仅写日期级统计。macOS 安全输入 / Windows 安全桌面等系统受保护环境可能不产生事件，保持系统保护。

## 开发运行

使用 Node.js 22 (>=22.13)、Rust stable；安装 [Tauri 平台依赖](https://v2.tauri.app/start/prerequisites/)。

- Windows：Visual Studio 2022 Build Tools（Desktop development with C++）、WebView2。
- macOS：Xcode Command Line Tools（`xcode-select --install`），键盘模式需在系统设置 → 隐私与安全性 → 输入监控授权本应用。若更改权限后系统要求重启应用，重启后手动开启。

```sh
npm ci
npm run tauri dev
```

浏览器预览（仅能响应本页面键盘，**不是系统全局监听**）：

```sh
npm run dev
```

本机打包：

```sh
npm run tauri build
```

安装包位于 `src-tauri/target/release/bundle/`（使用 --target 时在目标架构子目录下）。CI 包含 Windows x64、macOS ARM64 / Intel x64；普通 CI 产物仅用于开发测试（Windows 未签名，macOS ad-hoc 签名，未公证）。正式签名与公证请按 [安装包签名指南](docs/signing.md) 配置凭证并手动运行独立流水线。

## 统计数据

文件 `stats.json` 位于 Tauri 的 app_data_dir（与安装目录分开）。Rust 每秒有变更才原子写入，正常隐藏/退出即时落盘；强制终止可能丢失最后一个写入周期未保存的计数。损坏的数据文件不会被自动覆盖，错误在界面显示。

参考：[Tauri Window Customization](https://v2.tauri.app/develop/window-customization/) · [System Tray](https://v2.tauri.app/learn/system-tray/) · [Build & Distribute](https://v2.tauri.app/distribute/)。

## 测试

```sh
npm test
npm run build
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

平台真机验收：开启键盘模式后从其他应用连续输入、停顿超过 900ms、锁屏/安全输入、撤销权限、隐藏/恢复窗口、正常退出重启确认统计、无输入内容持久化、音效、双屏拖动及打包安装。请勿将前端预览或编译检查等同于真机输入监控验收。

## 界面预览

下图为浏览器实现预览，计数是回归测试数据，并不是原生系统监听测试。

[查看 6.64 秒的 3D 敲击与收槌动画（静音 MP4）](docs/screenshots/monk-storybook-motion.mp4)

![闲置收槌](docs/screenshots/pet-storybook-stored.png)
![木鱼连击模式](docs/screenshots/pet-storybook-combo.png)
![设置与统计](docs/screenshots/settings.png)
