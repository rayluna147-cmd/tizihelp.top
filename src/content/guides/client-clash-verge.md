---
title: "Clash Verge (Rev) 使用教程：安装、内核切换、TUN 服务模式与覆写配置"
description: "详尽介绍 Clash Verge Rev 桌面客户端的 Tauri 架构优势、Windows/macOS/Linux 安装要点、Mihomo 内核管理、系统服务与 TUN 模式配置，以及全局覆写规则实战。"
section: "clients"
categoryLabel: "客户端百科"
contentType: "教程"
directAnswer: "Clash Verge Rev 是原 Clash Verge 的社区持续维护版本，基于 Rust + Tauri 构建，内置 Mihomo（Clash.Meta）内核，支持 Windows、macOS 与 Linux。相比传统 Electron 客户端，它内存占用更低、启动更快，原生支持 VLESS Reality 与 Hysteria2，并可通过「服务模式」稳定启用 TUN 虚拟网卡接管全系统流量。"
keywords:
  - "Clash Verge"
  - "Clash Verge Rev"
  - "Clash Verge 教程"
  - "Mihomo 桌面客户端"
  - "TUN 模式"
  - "Clash 覆写配置"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "20 分钟"
manualCode: "CL-02"
featured: true
order: 12
draft: false
schemaType: "TechArticle"
faqs:
  - q: "Clash Verge 和 Clash Verge Rev 是同一个软件吗？应该下载哪一个？"
    a: "原版 Clash Verge（zzzgydi/clash-verge）已停止更新；Clash Verge Rev（clash-verge-rev/clash-verge-rev）是社区接手后的活跃延续版本。现在应直接下载安装 Clash Verge Rev，避免使用已停更的旧版。"
  - q: "Windows 下打开 TUN 模式开关立即弹回关闭状态怎么办？"
    a: "在 Windows 上启用 TUN 模式需要管理员权限或系统服务支持。请进入「设置 → Clash 设置 → 服务模式」，先点击安装系统服务（状态变为已安装/运行中），或者右键以管理员身份运行 Clash Verge Rev 后再开启 TUN。"
  - q: "macOS 安装后提示「已损坏，无法打开」或无法验证开发者如何处理？"
    a: "这是因为开源应用未购买苹果付费公证签名。可在「系统设置 → 隐私与安全性」中点击「仍要打开」，或在终端执行 `xattr -cr /Applications/Clash\\ Verge.app` 清除隔离属性后重新启动。"
  - q: "如何在每次更新订阅后依然保留自己添加的分流规则？"
    a: "不要直接编辑下载下来的订阅 YAML 文件，因为更新订阅时会覆盖它。请使用左侧「订阅」页面中的「全局扩展覆写配置（Merge）」或为单个订阅绑定独立的覆写脚本（Script），更新订阅后自定义规则会自动重新合并生效。"
  - q: "Clash Verge Rev 里的「Mihomo」和「Mihomo Alpha」内核有什么区别？"
    a: "Mihomo 是稳定发行版内核，适合绝大多数日常使用；Mihomo Alpha 是预览测试版，会更早合并最新协议特性或 Bug 修复，但也可能引入实验性改动。日常建议保持在稳定版，仅在排查特定新协议兼容问题时切换 Alpha。"
sources:
  - label: "Clash Verge Rev 官方 GitHub 仓库与发行说明"
    type: "官方资料"
    note: "核对 Tauri 架构说明、各平台安装包命名规范、服务模式及覆写机制。"
  - label: "TiziHelp 桌面端实测记录（Windows 11 / macOS）"
    type: "本站独立测试"
    note: "验证 Mihomo 内核升级流程、TUN 虚拟网卡接管及 Merge 覆写优先级。"
relatedUrls:
  - title: "Clash 生态现状与迁移全指南"
    url: "/clients/clash/"
  - title: "Clash Meta (Mihomo) 内核与规则集详解"
    url: "/clients/clash-meta/"
  - title: "Clash for Windows 历史归档与迁移指南"
    url: "/clients/clash-for-windows/"
  - title: "Clash 订阅导入与常见报错处理"
    url: "/subscription/clash/"
targetUrl: "/clients/clash-verge/"
---

## 1. 客户端定位与 Tauri 架构拆解：为什么桌面端首选 Clash Verge Rev

原版 Clash for Windows 在 2023 年底停更后，桌面端一下子冒出了好几个接班人。经过两年多的实战筛选，**Clash Verge Rev** 稳稳站住了 Windows、macOS、Linux 三大桌面平台的第一梯队。

先理清一个最容易下错版本的名字坑：最早的 `zzzgydi/clash-verge` 原版仓库早已归档不再更新，现在大家口中常说的 Clash Verge，实际指的是社区接手后持续迭代的分支 **`clash-verge-rev/clash-verge-rev`**。找安装包时务必核对这个仓库名，不要去翻几年前的旧版，更不要碰搜索引擎里带“高速下载器”的第三方搬运站。

从工程实现来看，Clash Verge Rev 之所以比老牌桌面代理工具更顺手，核心在于四块底层设计：

1. **Rust + Tauri 轻量外壳**：老牌客户端（包括 CFW）几乎清一色用 Electron 打包，哪怕你把它最小化到托盘，后台也常驻着一整套 Chromium 浏览器内核，动辄吃掉 200MB～350MB 内存。Clash Verge Rev 用 Rust 写后端控制逻辑，前端直接复用系统自带的渲染引擎（Windows 调 Edge WebView2，macOS 调 WKWebView，Linux 调 WebKitGTK），安装包体积只有十几到二十几 MB，关掉主窗口常驻托盘时，内存占用通常能压到极低水平。
2. **原生驱动 Mihomo 内核且支持一键升级**：它默认捆绑了最新稳定版的 **Mihomo（原 Clash.Meta）** 内核，支持 VLESS Reality、XTLS Vision、Hysteria2、TUIC v5、Shadowsocks 2022、WireGuard 出站和 `.mrs` 二进制规则集。在「设置 → Clash 内核」里可以直接点按钮在线升级内核，或者在稳定版（Mihomo）与预览版（Mihomo Alpha）之间一键切换，不用自己去 GitHub 翻二进制包手动覆盖。
3. **无侵入的双引擎覆写系统**：同时内置了 **YAML Merge（配置合并）** 和 **JavaScript Script（脚本覆写）**。你可以把机场下发的原始订阅当成只读数据源，用自己的覆写规则动态注入分流、改写 DNS、重排策略组，订阅天天更新也不会冲掉你的定制逻辑。
4. **干净的服务模式（Service Mode）权限隔离**：在 Windows 和 macOS 上开启 TUN 虚拟网卡需要管理员/root 权限。如果每次开机都弹一次 UAC 授权框，体验非常割裂。Clash Verge Rev 单独做了一个轻量后台系统服务，GUI 本身以普通用户权限运行，只通过本地受保护的 IPC 通道指挥后台服务拉起带特权的 Mihomo 内核，既安全又无感。

---

## 2. 全平台安装要点与真实版本怪癖排坑

不同操作系统的安装逻辑和坑点差异很大，下面按平台把一线最常遇到的“卡壳点”直接列出来。

### 2.1 Windows 平台（Windows 10 / 11）

打开官方 GitHub Releases 页面，通常会看到针对不同架构的几个安装包：
- **普通 Intel / AMD 64 位电脑**：优先选 `Clash.Verge_x.x.x_x64-setup.exe`（NSIS 安装器，支持覆盖升级）或 `.msi` 安装包。
- **骁龙 / Surface ARM64 笔记本**：选 `arm64-setup.exe`。
- **想放 U 盘随身带、不想写注册表的用户**：选 `portable.zip` 便携压缩包。便携版的关键特征是程序目录下带有一个名为 `.config/PORTABLE` 的标识文件，所有订阅和覆写数据都会直接存在软件同级的 `.config` 目录里，而不是塞进 `C:\Users\<用户名>\AppData\Roaming\`。

**Windows 端最容易踩的两个真坑：**
1. **精简版 Win10 打开后一片纯白（白屏）**：因为 Tauri 依赖系统的 Microsoft Edge WebView2 Runtime。Windows 11 默认自带，但很多企业精简版或 LTSC 版 Win10 把 Edge 删干净了。解决办法很简单：去微软官网下载并安装 `Microsoft Edge WebView2 Runtime（常青独立安装程序）`，装完重新打开 Clash Verge Rev 界面立马出来。
2. **Windows Defender 或国产杀软误杀内核**：因为 `verge-mihomo.exe` 是 Go 编译且带有网络隧道转发行为的可执行文件，某些杀毒软件会把它当成灰产工具直接隔离，表现就是客户端界面能打开，但永远连不上网、内核版本号显示为空。如果遇到这种情况，直接去杀软隔离区恢复，并把 Clash Verge 的安装目录（默认 `C:\Program Files\Clash Verge`）加入白名单。

### 2.2 macOS 平台（Apple Silicon 与 Intel）

- **M1 / M2 / M3 / M4 芯片 Mac**：务必下载 `aarch64.dmg`，不要下错 `x64.dmg` 靠 Rosetta 转译，转译跑网络吞吐不仅费电还容易出莫名其妙的延迟抖动。
- **老款 Intel Mac**：下载 `x64.dmg`。

**macOS 首次启动必遇的“已损坏”提示：**  
由于开源项目没有花钱做苹果的 Developer ID 公证，把软件拖进 `应用程序（Applications）` 文件夹后，双击往往会弹窗提示「“Clash Verge”已损坏，无法打开。你应该将它移到废纸篓」。这不是文件下坏了，而是 macOS 的 Gatekeeper 给下载文件打了 `com.apple.quarantine` 隔离标记。打开终端执行一条命令清掉标记即可：

```bash
xattr -cr /Applications/Clash\ Verge.app
```

敲完回车不会有任何输出，再次双击图标就能正常启动。如果是 macOS Sequoia（15.x）及以上系统，系统还可能在「系统设置 → 隐私与安全性」底部拦截一次，点一下「仍要打开」输入开机密码放行就行。

### 2.3 Linux 平台（Ubuntu / Debian / Arch / Fedora）

- Ubuntu / Debian 系直接下载 `.deb` 包，用 `sudo apt install ./Clash.Verge_*.deb` 安装（用 `apt` 而不是裸 `dpkg` 可以自动补齐 `libwebkit2gtk` 和 `libayatana-appindicator3` 依赖）。
- Fedora / RHEL 系下 `.rpm` 包，Arch Linux 用户直接从 AUR 安装 `clash-verge-rev-bin`。
- **Linux 开 TUN 的权限要点**：如果在 Linux 桌面端不想安装系统服务，也可以直接给 Mihomo 内核二进制文件授予网络管理能力（`cap_net_admin` 和 `cap_net_bind_service`），这样普通用户启动 GUI 就能直接拉起 TUN 网卡：

```bash
sudo setcap cap_net_admin,cap_net_bind_service=+ep /usr/bin/verge-mihomo
```

- **桌面环境托盘与代理联动**：在 GNOME 桌面上如果右上角看不到托盘图标，需要装一个 `AppIndicator and KStatusNotifierItem Support` 扩展；开启系统代理后，Clash Verge Rev 会自动写入 GNOME/KDE 的代理配置，但像终端里的 `apt`、`curl`、`docker` 依然不吃桌面代理，开发机强烈建议直接开 TUN 省去逐个配环境变量的麻烦。

### 2.4 内核管理与 Geo 数据库更新：别让冷启动卡在下载文件上

在「设置 → Clash 内核」里，Clash Verge Rev 提供了两个内置内核通道：**Mihomo（稳定版）** 和 **Mihomo Alpha（测试版）**。绝大多数用户老老实实留在稳定版就行，只有在某个新协议刚发布、或者遇到特定系统版本的 TUN 兼容 Bug 且官方已在 Alpha 里修复时，才需要临时切去 Alpha 验证。切换完内核后，最好顺手重启一次核心进程，确认面板上的内核版本号已经刷成目标版本。

还有一个很多新手会踩的冷启动坑：**Geo 数据库拉取失败**。现代 Clash 订阅里经常会用到 `GEOIP,CN,DIRECT`、`GEOSITE,cn,DIRECT` 或者 `country.mmdb` 地理库。Clash Verge Rev 首次加载包含这类规则的订阅时，如果本地配置目录里还没有 `geoip.dat`、`geosite.dat` 和 `country.mmdb`，Mihomo 内核会尝试直接去 GitHub Releases 拉取。如果此时你本地裸网刚好连不上 GitHub，内核启动就会卡死甚至报错退出。

遇到这种情况，在「设置 → Clash 设置 → 覆写配置 / GeoData」里，确认打开了软件内置的 Geo 资源更新入口；或者先导入一个纯域名/IP 规则的订阅把代理跑通，再点一次「更新 GeoData」，把这三个数据库文件稳稳落盘到本地配置目录后，以后就算断网冷启动也不会再卡住了。

---

## 3. 从零完成首次配置：端口、订阅与日常策略组

软件装好之后，别急着一上来就狂点开关。按下面这几个步骤把基础地基打牢，后面几个月都不用再动。

### 3.1 导入机场订阅与设置自动更新

1. 点击左侧菜单栏的 **「订阅（Profiles）」**。
2. 在顶部输入框粘贴机场后台提供的 **Clash 订阅链接**，点击右侧 **「导入」**。
3. 导入成功后，列表里会出现一张新的订阅卡片，**务必用鼠标单击这张卡片选中它**（卡片左侧会出现高亮色条，代表当前内核正在加载这份配置）。
4. 右键点击该订阅卡片，选择 **「编辑信息（Edit Info）」**：
   - 把 **更新间隔（Update Interval）** 设为 `720`（12 小时）或 `1440`（24 小时），这样机场换了入口 IP 或增删节点，你的电脑会自动同步。
   - 勾选 **「使用系统代理更新」** 仅在本地直连拉不动订阅时开启；平时如果机场订阅域名在国内能直连打开，不勾选反而更稳，避免节点挂了导致死循环更新不了订阅。
   - **User-Agent** 栏保持默认即可（Clash Verge Rev 默认会发送带 `clash-verge` / `mihomo` 标识的 UA），这样机场后端才会把 VLESS、Hysteria2 等全量新协议节点下发下来。

### 3.2 端口体系与老习惯兼容

进入左侧 **「设置（Settings）」→「Clash 设置」**：
- **混合端口（Mixed Port）**：Clash Verge Rev 默认使用 **`7897`**。如果你是从旧版 Clash for Windows 迁移过来的，电脑里一堆开发工具（`.gitconfig`、VS Code、curl、npm、Docker、SwitchyOmega）之前全写死了 `127.0.0.1:7890`，与其到处去改配置文件，不如直接在这里把混合端口改成 **`7890`**，改完立马全套兼容。
- **允许局域网连接（Allow LAN）**：仅在需要给同 Wi-Fi 下的手机、Switch 或另一台电脑共享代理时才打开。带着笔记本在公司、酒店、咖啡馆连公共 Wi-Fi 时，**务必保持关闭**，防止同网段陌生人扫端口蹭你的流量。

### 3.3 代理模式与系统代理绕过清单（Bypass）

1. 切换到左侧 **「代理（Proxies）」** 页面，确认顶部工作模式为 **「规则（Rule）」**。切忌把「全局（Global）」当日常模式用，全局会把微信、淘宝、B 站、公司内网全绕去海外转一圈再回来，既慢又烧流量。
2. 在「设置 → 系统设置」里打开 **「系统代理（System Proxy）」**，点击它旁边的小齿轮进入「系统代理设置」，检查 **「代理绕过（System Proxy Bypass）」** 列表。默认通常已包含 `localhost;127.*;10.*;192.168.*;*.local`。如果你在公司内网办公，有特定的内部域名（比如 `*.corp.internal` 或 `git.mycompany.com`），强烈建议直接补进绕过列表里，这样连浏览器都根本不会把内网请求发给 Clash，响应零损耗。
3. 回到「设置 → Verge 设置」，打开 **「开机自启」** 和 **「静默启动」**。开启静默启动后，开机不会弹一个大窗口糊你脸上，软件直接缩在右下角托盘里默默干活。

---

## 4. 服务模式（Service Mode）与 TUN 虚拟网卡深度实战

如果你只用 Chrome 刷网页、看 YouTube，前面的「系统代理」已经够用了。但只要你碰到下面任何一种场景，就必须请出 **TUN 模式**：
- Windows 终端（PowerShell / CMD / WSL2）里跑 `git clone`、`docker pull`、`pip install`、`brew update` 总是超时；
- 微软商店（Microsoft Store）、Xbox、Copilot、Telegram 桌面端语音通话、Discord 语音房间连不上；
- PC 游戏客户端（Steam 社区、EA App、暴雪战网、海外联机游戏）不吃系统代理。

### 4.1 正确启用服务模式（解决开关秒弹回问题）

很多 Windows 用户直接在设置里点「虚拟网卡模式（TUN Mode）」，结果开关亮了一秒立刻自动弹回关闭状态。原因只有一个：**没有权限创建 Wintun 虚拟网卡**。

标准启用流程如下：
1. 进入 **「设置 → Clash 设置」**，找到 **「服务模式（Service Mode）」** 旁边的盾牌/管理图标。
2. 点击 **「安装（Install）」**，在弹出的 Windows UAC 管理员授权框中点「是」。
3. 等待几秒，看到服务状态变为绿色的 **「Active / 运行中」**（如果没变绿，完全退出 Clash Verge Rev 再重新打开一次）。
4. 此时再去打开 **「虚拟网卡模式（TUN Mode）」** 开关，就能稳稳保持开启状态了。

**一个小细节**：开启 TUN 模式之后，建议把 **「系统代理」关掉**。两者同时开虽然多数时候也能凑合用，但部分软件会先把流量发给 `127.0.0.1:7897`，同时系统路由又在三层拦截，容易引发某些 Electron 应用或浏览器插件的本地回环或连接重置；只有当你明确用了依赖系统代理的扩展插件时，才考虑双开。

### 4.2 TUN 底层参数调优：`system` vs `gvisor` vs `mixed`

点击「虚拟网卡模式」右侧的齿轮图标，你会看到几个关键参数，选对它们能避开一大半玄学断流：

- **堆栈模式（Stack）**：
  - `system`：直接复用操作系统原生 TCP/IP 协议栈。性能最好、CPU 占用最低、大流量下载最稳，**Windows / macOS 首选**。
  - `gvisor`：完全在用户态用 Go 跑一套网络协议栈。性能略逊于 `system`，但如果你的 Windows 装了某些特别霸道的企业安全软件或防火墙导致 `system` 堆栈断流，切到 `gvisor` 往往有奇效。
  - `mixed`：TCP 走 `system`，UDP 走 `gvisor`。如果你开 TUN 打游戏或用 QUIC/Hysteria2 节点时发现 UDP 丢包异常，把堆栈切到 `mixed` 是最均衡的折中方案。
- **DNS 劫持（DNS Hijack）**：务必保留 `any:53`（部分版本支持同时加 `tcp://any:53`），确保所有发往 53 端口的明文 DNS 请求都被内核截获，否则 TUN 模式下分流会彻底乱套。
- **严格路由（Strict Route）**：日常单机使用建议开启，可以防止系统绕过 TUN 网卡发生路由泄露。**但如果你电脑里装了 WSL2、Hyper-V 虚拟机、Docker Desktop，或者连着 Tailscale / ZeroTier / 公司 SSL VPN，开了 `strict-route` 很可能导致虚拟机断网或内网失联**——遇到这类冲突时，第一时间把 `strict-route` 关掉，或者在 TUN 配置里用 `route-exclude-address` 把虚拟网段排除掉：

```yaml
tun:
  enable: true
  stack: mixed
  auto-route: true
  auto-detect-interface: true
  strict-route: false
  dns-hijack:
    - "any:53"
    - "tcp://any:53"
  route-exclude-address:
    - 192.168.0.0/16
    - 10.0.0.0/8
    - 172.16.0.0/12
    - 100.64.0.0/10   # Tailscale 专用 CGNAT 网段，避免与 TUN 抢路由
```

上面这行 `100.64.0.0/10` 是专门给 Tailscale 用户救命用的——加上它之后，Clash Verge Rev 开着 TUN 照样能流畅直连你家里的 NAS 和公司内网组网节点，两不耽误。

### 4.3 Windows 开发机高频痛点：WSL2 与 Docker 如何跟 Clash Verge Rev 和平共处

在 Windows 11 上写代码的工程师，十有八九踩过 WSL2（Ubuntu 子系统）的代理坑：宿主机浏览器能畅快访问 GitHub，一进 WSL2 终端 `apt update` 或 `git clone` 就卡死。

在 Windows 11 22H2 及以上版本，最干净的解法已经不是以前那种折腾宿主机虚拟网桥 IP 和防火墙入站规则的老办法了，而是直接给 WSL2 开启 **镜像网络模式（Mirrored Networking）**：

1. 在 Windows 用户目录 `C:\Users\<你的用户名>\.wslconfig` 里写入（没有就新建）：
   ```ini
   [wsl2]
   networkingMode=mirrored
   dnsTunneling=true
   autoProxy=true
   ```
2. 在 PowerShell 执行 `wsl --shutdown` 重启 WSL2。
3. 开启 `mirrored` 模式后，WSL2 和 Windows 宿主机直接共享同一套网络接口和 `127.0.0.1` 回环地址。此时不管是 Clash Verge Rev 的系统代理（`autoProxy=true` 会自动同步给 WSL2），还是开启 TUN 模式（注意关闭 `strict-route` 或在 `tun` 中配置合理排除），WSL2 里的 `curl`、`git`、`pip`、`docker pull` 都能丝滑走规则分流，彻底告别以前“宿主机换个 Wi-Fi、WSL2 代理 IP 就失效”的折腾。

---

## 5. Clash Verge Rev 的王牌能力：Merge 与 Script 覆写实战

如果你每天只用机场默认下发的规则，那 Clash Verge Rev 只发挥了六成功力。真正让工程师离不开它的，是右侧栏（或订阅页顶部）的 **「全局扩展覆写配置（Merge）」** 和 **「全局扩展覆写脚本（Script）」**。

记住铁律：**绝对不要右键去改机场订阅的原始 YAML 文件**，下次一更新全没了。所有个性化需求全写进覆写里。

### 5.1 场景一：用 YAML Merge 注入高优先级规则与防污染 DNS

适合绝大多数用户——语法纯 YAML，零编程门槛。在「订阅」页面找到全局扩展覆写配置（Merge），右键「编辑文件」，贴入下面的实用模板按需删改：

```yaml
# 前置规则：优先级高于机场订阅里的所有规则，命中即生效
prepend-rules:
  # 公司内网与私有服务强制直连
  - DOMAIN-SUFFIX,corp.example.com,DIRECT
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  # BT 下载与大型游戏客户端直连，省机场流量
  - PROCESS-NAME,qbittorrent.exe,DIRECT
  - PROCESS-NAME,aria2c.exe,DIRECT
  - DOMAIN-SUFFIX,steamcontent.com,DIRECT
  # 指定高频工具走特定策略组（组名需与你订阅里的实际名称一致）
  - DOMAIN-SUFFIX,openai.com,Proxy
  - DOMAIN-SUFFIX,anthropic.com,Proxy
  - DOMAIN-SUFFIX,claude.ai,Proxy

# 覆写 Sniffer，解决直连 IP 或内置 DoH 导致的规则漏判
sniffer:
  enable: true
  force-dns-mapping: true
  parse-pure-ip: true
  override-destination: true
  sniff:
    HTTP:
      ports: [80, 8080-8880]
      override-destination: true
    TLS:
      ports: [443, 8443]
    QUIC:
      ports: [443, 8443]
  skip-domain:
    - "Mijia Cloud"
    - "+.push.apple.com"

# 优化 DNS 与 Fake-IP 白名单，解决局域网/NTP/游戏异常
dns:
  enable: true
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  proxy-server-nameserver:
    - https://223.5.5.5/dns-query
    - https://doh.pub/dns-query
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "time.*.com"
    - "ntp.*.com"
    - "+.stun.*.*"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    - "localhost.ptlogin2.qq.com"
```

保存文件后，Clash Verge Rev 会自动校验语法并热重载配置。如果右上角弹出红色报错，通常是 YAML 缩进多了或少了两个空格，或者 `prepend-rules` 里引用的策略组名（比如 `Proxy`）在你机场订阅里实际叫「节点选择」——把组名对齐即可。

### 5.2 场景二：用 JavaScript Script 自动拆分 AI 专属故障转移组

很多机场的默认订阅只给一个大杂烩「节点选择」组，里面香港、日本、新加坡、美国全混在一起。如果你既想日常自动选最快的香港节点，又想让 ChatGPT / Claude / Gemini 死锁在“日本/新加坡/美国”的 `fallback` 故障转移组里（避开不支持 AI 的香港 IP），用全局扩展脚本（Script）写几十行 JS，不管以后换哪家机场订阅都能自动生效：

```javascript
function main(config) {
  if (!config.proxies || !Array.isArray(config.proxies)) {
    return config;
  }

  // 1. 过滤出可用于 AI 服务的非港/非澳/非中节点（按名称匹配日/新/美/台/英）
  const aiRegex = /日本|JP|新加坡|SG|狮城|美国|US|台湾|TW|英国|UK/i;
  const excludeRegex = /剩余|到期|官网|重置|流量|套餐|香港|HK/i;

  const aiNodes = config.proxies
    .map((p) => p.name)
    .filter((name) => aiRegex.test(name) && !excludeRegex.test(name));

  // 2. 如果存在符合条件的节点，动态注入一个 AI 专用 fallback 策略组
  if (aiNodes.length > 0) {
    config["proxy-groups"] = config["proxy-groups"] || [];
    const aiGroupName = "AI 稳定落地";

    // 防止重复添加
    config["proxy-groups"] = config["proxy-groups"].filter(
      (g) => g.name !== aiGroupName
    );

    config["proxy-groups"].unshift({
      name: aiGroupName,
      type: "fallback",
      proxies: aiNodes,
      url: "https://www.gstatic.com/generate_204",
      interval: 300,
    });

    // 3. 把主流 AI 域名插到规则最前面，优先走该故障转移组
    const aiRules = [
      `DOMAIN-SUFFIX,openai.com,${aiGroupName}`,
      `DOMAIN-SUFFIX,chatgpt.com,${aiGroupName}`,
      `DOMAIN-SUFFIX,oaistatic.com,${aiGroupName}`,
      `DOMAIN-SUFFIX,oaiusercontent.com,${aiGroupName}`,
      `DOMAIN-SUFFIX,anthropic.com,${aiGroupName}`,
      `DOMAIN-SUFFIX,claude.ai,${aiGroupName}`,
      `DOMAIN-SUFFIX,generativelanguage.googleapis.com,${aiGroupName}`,
      `DOMAIN-SUFFIX,gemini.google.com,${aiGroupName}`,
    ];

    config.rules = [...aiRules, ...(config.rules || [])];
  }

  return config;
}
```

这套脚本跑起来之后，你在「代理」页面会看到最顶部多出一个「AI 稳定落地」组，自动挑好了所有日/新/美节点，而且采用 `fallback` 模式锁死第一个可用节点，再也不用担心刷网页时顺手切了个香港节点把 Claude 账号切风控了。如果脚本写错报错，可以直接点击脚本卡片右键的「查看日志 / 控制台」精准看到第几行语法异常。

### 5.3 覆写执行优先级：为什么有时候写完 Merge 却不生效

很多人在 Clash Verge Rev 里折腾覆写时，会纳闷“我明明在 Merge 里改了端口或者改了 `tun.enable: true`，为什么保存之后根本没起作用？”这通常是因为没摸清软件合并配置的**先后覆盖顺序**：

1. **第一层（底层底稿）**：你当前选中的机场原始订阅 YAML。
2. **第二层（单订阅独立覆写）**：右键某张订阅卡片绑定的专属 Merge / Script。
3. **第三层（全局扩展覆写）**：全局扩展 Merge 与全局扩展 Script。如果全局和单订阅同时改了同一个字段，通常后执行的会覆盖先执行的；`prepend-rules` 负责往规则头部插，`append-rules` 负责往规则尾部追。
4. **第四层（GUI 设置面板强制接管）**：像 `mixed-port`、`allow-lan`、`mode`、`log-level`、`ipv6`、`tun.enable` 这类在左侧「设置 → Clash 设置」里有独立可视化开关的顶层字段，**Clash Verge Rev 会在生成最终运行时配置时，用界面开关的状态直接覆写掉你在 YAML 里写的值**。

所以记住一条铁律：**凡是界面里能点开关改的顶层参数（端口、TUN 开关、IPv6、允许局域网），一律在 GUI 设置页里改；界面里没提供开关的深层结构（`prepend-rules`、`dns`、`sniffer`、`fake-ip-filter`、`proxy-groups`、`route-exclude-address`），再放进 Merge 或 Script 里改**。想确认最终交给 Mihomo 内核的完整配置长什么样，可以直接去「订阅」页点击查看「运行时配置（Runtime Config）」，那里展示的就是所有覆写合并完毕后的真实生效文件，查错一目了然。

---

## 6. 多设备配置同步、连接监控与数据备份

### 6.1 WebDAV 一键同步与本地冷备份

家里台式机、公司笔记本、MacBook 之间来回切，每次都要重新粘一遍 Merge 覆写和订阅太折腾了。Clash Verge Rev 内置了 **WebDAV 备份同步**：

1. 进入 **「设置 → Verge 设置 → 备份设置」**。
2. 填入任意支持 WebDAV 的网盘地址（国内最省心的是坚果云免费版，开启应用密码后填入服务器地址 `https://dav.jianguoyun.com/dav/`、账号与独立应用密码）。
3. 点击「创建备份」，软件会把你当前的订阅列表、全局 Merge、全局 Script 和核心偏好设置打包成一个加密/归档快照传上去；换一台新电脑装好 Clash Verge Rev，填同一个 WebDAV 账号点「恢复」，十秒钟还原一模一样的工作环境。

如果你习惯本地冷备份，记住它的配置目录位置：
- **Windows**：`%APPDATA%\io.github.clash-verge-rev.clash-verge-rev`
- **macOS**：`~/Library/Application Support/io.github.clash-verge-rev.clash-verge-rev`
- **Linux**：`~/.local/share/io.github.clash-verge-rev.clash-verge-rev`

### 6.2 连接监控与「切了节点却没生效」的真实原因

日常使用中经常遇到一种奇怪现象：刚才用香港节点打开了 ChatGPT 提示地区不支持，于是你赶紧去 Clash Verge Rev 里把节点切成了美国，回到浏览器疯狂刷新，结果还是提示地区不支持。

这不是客户端坏了，也不是节点没换，而是 **HTTP/2 和 QUIC（HTTP/3）的长连接复用机制** 在作祟。你刚才切节点之前，浏览器和目标服务器之间已经通过香港节点建立了一条存活的 TCP/QUIC 复用连接；Mihomo 内核默认在切换策略组节点时，只对**新建连接**使用新节点，已经建立好的旧连接如果不主动打断，浏览器会继续沿着旧通道发请求，直到超时断开。

解决这个问题的两个顺手动作：
- **临时手动踢断**：切完节点后，点击左侧 **「连接（Connections）」**，点右上角的「关闭全部连接（或搜索对应域名单独点叉）」，再回浏览器刷新，立刻就会走新节点。
- **一劳永逸的设置**：在 **「设置 → Verge 设置」** 里把 **「切换节点时自动断开旧连接（Auto Close Connection）」** 打开。打开后，每次你在策略组里换节点，内核会自动清理旧策略组下的残留长连接，看流媒体换区、AI 换落地都能做到秒切秒生效。

另外，「连接」面板也是抓“偷跑流量元凶”的神器。按下载流量倒序排一下，如果发现 `OneDrive.exe`、`BaiduNetdisk.exe` 或者某个国内视频客户端赫然躺在 `Proxy` 链路里疯狂刷流量，直接右键记下进程名或域名，回 Merge 的 `prepend-rules` 里补一条 `DIRECT` 规则，马上止血。

### 6.3 局域网代理共享实战：让家里的 Switch、PS5 和 iPad 蹭电脑节点

如果你家里没有折腾 OpenWrt 软路由，但偶尔想给任天堂 Switch 下载更新、给 PS5 连 PSN 商店，或者给没买外区软件的 iPad 临时开一下海外访问，Clash Verge Rev 本身就能充当一台临时局域网代理网关：

1. 在电脑的「设置 → Clash 设置」中，打开 **「允许局域网连接（Allow LAN）」**，记下混合端口号（默认 `7897`）。
2. 在 Windows 命令提示符跑 `ipconfig`（macOS 跑 `ifconfig en0`），查出你这台电脑在当前 Wi-Fi 下的局域网 IPv4 地址（例如 `192.168.31.108`）。同时建议在路由器后台给这台电脑绑定静态 DHCP 分配，省得下次重启 IP 变了又要重新填。
3. 在 Windows 防火墙弹窗里勾选允许 Clash Verge Rev 通过「专用网络」（如果没弹窗导致局域网设备连不上，手动去 Windows Defender 防火墙入站规则放行 TCP `7897` 端口）。
4. 到 Switch（设置 → 互联网 → 互联网设置 → 代理服务器设置）或 iPad（设置 → 无线局域网 → 点击 Wi-Fi 右侧感叹号 → 配置代理 → 手动）里，服务器填 `192.168.31.108`，端口填 `7897`，保存即可立即借道电脑的 Mihomo 内核按规则分流上网。
5. **安全收尾**：如果这台笔记本平时也会带出家门连公共 Wi-Fi，务必在全局 Merge 里加上 `lan-allowed-ips` 白名单，只放行自家路由器的内网网段（例如 `192.168.31.0/24`）和 `127.0.0.1/8`，或者配置 `authentication: ["user:strongpass"]` 账号密码验证，避免在公司或咖啡馆暴露裸奔端口。

### 6.4 测速地址、日志级别与同类桌面客户端取舍

用久了之后，还有三个细节调好了能让日常维护更轻松：

- **测速 URL 与统一延迟（Unified Delay）**：Clash Verge Rev 默认测试 `https://www.gstatic.com/generate_204`，如果你的部分落地节点刚好对 Google 接口限流或返回异常，可以在「设置 → Verge 设置」里把默认测速链接换成 `http://cp.cloudflare.com/generate_204`。同时建议保持 `unified-delay: true` 开启，它会剔除不同协议首次 TCP/TLS 握手的固有差异，测出来的延迟更接近真实网页响应速度。
- **别长期开着 `debug` 日志级别**：排查复杂故障时把「日志级别」切到 `debug` 很管用，能看清每一条 DNS 查询和规则命中过程；但排完错务必切回 `warning` 或 `info`。长期挂着 `debug` 不仅会持续高频写盘，在高并发下载时还会白白吃掉一截 CPU。
- **什么时候该看一眼同类替代品**：在桌面端 Mihomo 生态里，**Clash Verge Rev** 的强项是 Tauri 架构克制、稳定、社区排错资料最全，适合 90% 的主力用户。如果你极度厌恶写任何 YAML/JS 文本，希望连 `sniffer`、`dns`、`proxy-groups` 全都靠鼠标点可视化表单改，可以顺带评估 **Mihomo Party**；如果你希望 Windows 电脑、macOS 笔记本和手里的安卓手机长得一模一样、完全零切换成本，**FlClash** 则是非常轻快的备选。不管选哪一款，底层跑的都是同一个 Mihomo 内核，你的订阅和规则思路都可以无缝平移。

---

## 7. 2026 六大推荐机场在 Clash Verge Rev 下的实操搭配

Clash Verge Rev 底层跑的是完整版 Mihomo 内核，对现代协议零妥协。结合 TiziHelp 2026 推荐榜前六家品牌的协议栈与套餐结构，下面把每家导入 Clash Verge Rev 后的实用调校要点整理出来，方便你按自己的用量对号入座：

1. **[光年梯](/reviews/guangnianti/)**（[品牌档案](/brands/guangnianti/)｜优惠码 `GNT80`）  
   支持 **Shadowsocks / Trojan / VLESS**。导入 Clash Verge Rev 时保持默认 UA，就能把 VLESS 线路完整拉出来。限时年付小包（89 元/年、每月 50G）和基础月付（18 元/120G）是桌面端轻中度办公的高性价比组合。建议在 Merge 里把 Steam 下载和国内网盘设为 `DIRECT`，避免开 TUN 时把 50G/120G 流量悄悄跑干。

2. **[极连云](/reviews/jilianyun/)**（[品牌档案](/brands/jilianyun/)｜优惠码 `JLY888`）  
   支持 **Shadowsocks / VMess / Trojan**，套餐结构覆盖最广：96 元/年（每月 60G）限时年付、18 元/100G 到 122 元/1T 的全阶梯月付，以及 399 元/600G 不限时按量包。如果你在 Clash Verge Rev 里习惯同时挂两套订阅（一套日常主力 + 一套救急备用），极连云的不限时按量包拿来做备用配置文件非常合适，平时切回主力，主力波动时在 Profiles 页点一下卡片即可一秒接管。

3. **[快狸](/reviews/kuaili/)**（[品牌档案](/brands/kuaili/)｜优惠码 `kl888`）  
   支持 **Shadowsocks / Trojan / VLESS**，基础月付 15 元/50G，中档“灵狸”35 元/月给到 250G。很多桌面端开发者既要拉 GitHub/Docker 镜像、又要高强度用 AI 编程助手，每月用量卡在 150G～250G 区间，用快狸中档配合本文第 5.2 节的「AI 稳定落地」JS 覆写脚本，开发和 AI 分流互不干扰。

4. **[速界](/reviews/sujie/)**（[品牌档案](/brands/sujie/)｜优惠码 `sujie888`）  
   支持 **Shadowsocks / Trojan / VLESS**，月付梯度规整（基础 15 元/50G、极速版 25 元/130G、超速版 50 元/260G），适合按月灵活升降档的用户。在 Clash Verge Rev 里建议将订阅自动更新间隔设为 `720` 分钟，这样每次续费换档位后客户端会自动刷新流量配额与节点列表。

5. **[边缘节点](/reviews/bianyuan/)**（[品牌档案](/brands/bianyuan/)｜优惠码 `xk808`）  
   支持 **Shadowsocks / Trojan / VLESS**，主打 25 元/月 100G 的单档精简结构，没有花哨的套餐陷阱。导入 Clash Verge Rev 后节点清爽直接，适合追求省心、不需要反复研究套餐档位的日常主力用户。

6. **[可信云](/reviews/kexinyun/)**（[品牌档案](/brands/kexinyun/)｜优惠码 `kxy80`）  
   支持 **Shadowsocks / Trojan / VLESS**，大流量单 GB 成本很有优势（月付小包 15 元/60G、基础版 25 元/150G，高档位最高 200 元/1.2T）。如果你在 Windows/Mac 桌面端长期开着 TUN 模式刷 4K 流媒体、同步海外云盘或拉取大模型权重，配可信云的大流量档位再打开 `tcp-concurrent: true` 并发拨号，体验会很从容。

---

## 8. 高频故障现场排障清单

遇到异常别盲目重装，对照下面六种现场高频现象精准动手：

1. **导入订阅报 `invalid yaml`、`did not find expected key` 或解析失败**  
   - 八成是把机场的「V2Ray / 通用 Base64 订阅链接」贴进了 Clash Verge Rev。去机场面板重新找到带 **Clash** 字样的专用链接复制。
   - 检查链接首尾是不是不小心多复制了空格、换行或中文前缀。
   - 若本地宽带拦截了订阅域名，先临时连上可用节点，再在订阅卡片右键勾选「使用系统代理更新」。

2. **开启系统代理后，浏览器直接报 `ERR_PROXY_CONNECTION_FAILED`**  
   - 这代表系统已经把流量指到了 `127.0.0.1:7897`，但 Clash 内核进程根本没在监听这个端口。
   - 进「设置 → Clash 内核」看内核版本号是否正常显示。若为空，通常是杀毒软件把 `verge-mihomo.exe` 删了，或者端口 `7897` 被后台残留的旧版代理软件占用了。改一个端口（如 `7898`）或去杀软恢复内核即可。

3. **开启 TUN 模式后全网断流，或者局域网 NAS / 路由器失联**  
   - 第一排查项：电脑是不是同时开着 WireGuard、Tailscale、ZeroTier 或公司 VPN？先关掉其他 VPN 测一下，确认冲突后把对方网段写进 `route-exclude-address` 并关闭 `strict-route`。
   - 第二排查项：你的机场订阅是不是压根没写 `dns:` 模块？TUN 模式强依赖内置 DNS（`dns.enable: true`）和 `dns-hijack: any:53`。如果订阅里没开 DNS，直接套用本文第 5.1 节的 Merge 覆写补上 DNS 模块即可。

4. **笔记本合盖休眠再唤醒后，显示已连接但完全没网（假死）**  
   - 这是桌面端开启 TUN 模式后较常见的状态，原因是唤醒瞬间物理网卡 IP 还没拿到，内核的 `auto-detect-interface` 绑定了失效句柄。
   - 临时解法：在设置里把 TUN 开关关掉再重开，或者点一次「重启内核」。如果频繁复现，进「设置 → Clash 内核」把 Mihomo 升级到最新稳定版，新版对休眠唤醒后的接口重载做了大幅优化。

5. **卸载或强制结束 Clash Verge Rev 后，整个电脑打不开网页**  
   - 强制杀进程（或异常断电）会导致软件来不及清理系统代理设置。打开 Windows「设置 → 网络和 Internet → 代理」，把「使用代理服务器」手动关掉；macOS 则进「系统设置 → 网络 → 当前 Wi-Fi/以太网 → 详细信息 → 代理」，取消勾选网页代理和安全网页代理。

6. **服务模式安装失败，或者卸载旧版 Clash for Windows 后服务打架**  
   - 以管理员身份打开 PowerShell，执行：
     ```powershell
     Get-Service | Where-Object { $_.Name -like "*clash*" -or $_.Name -like "*verge*" }
     ```
   - 如果看到旧版 CFW 留下的 `Clash Core Service`，用 `sc.exe delete "Clash Core Service"` 清掉并重启电脑，再回到 Clash Verge Rev 里安装服务模式，就能一次通过。

7. **Windows 微软商店（Microsoft Store）、Copilot 或 OneNote 桌面版在系统代理下提示“请检查网络连接”**  
   - 这是 Windows 沙盒机制 **UWP 网络回环隔离（AppContainer Loopback Isolation）** 造成的：系统默认禁止 UWP 应用访问本机回环地址 `127.0.0.1`，所以就算开了系统代理，这些应用也连不上 `127.0.0.1:7897`。
   - **解法 A（轻量，不开 TUN）**：进入 Clash Verge Rev 左侧「设置 → Verge 设置」，找到内置的 **「UWP 工具（Open UWP Tool）」**，在弹出的窗口里勾选 `Microsoft Store` 等需要走代理的应用，点一下 `Save Changes` 解除回环限制，立刻就能在纯系统代理模式下正常联网。
   - **解法 B（省事）**：直接安装服务模式并开启 TUN 虚拟网卡，三层接管天然不受 UWP 回环限制影响。

8. **订阅导入后所有节点测速全是超时，但手机同 Wi-Fi 下却能正常上网**  
   - 先核对 Windows 或 macOS 的系统时间与时区（偏差超过 90 秒会导致 TLS/VMess 全部握手失败）。
   - 如果时间准确，检查是否安装了国产安全管家或第三方防火墙拦截了 `verge-mihomo.exe` 的出站连接；或者检查你的电脑网卡有没有开启异常的静态代理脚本（PAC）。临时切到手机热点测一次，如果热点下立刻恢复，说明是家里路由器的 DNS 或本地防火墙挡住了内核出站。

---

## 9. 长期稳定运行的四条日常维护习惯

把 Clash Verge Rev 当成基础设施来养，平时其实只需要守住四条很朴素的习惯：

- **订阅更新走自动，内核更新看公告**：订阅设 12～24 小时自动刷新就行；但软件本体和 Mihomo 内核不需要每周追着最新测试版升，遇到当前版本稳如老狗、所有协议和 TUN 都没毛病时，隔一两个月跟着稳定版大版本更新一次就够了，升之前顺手点一下 WebDAV 备份。
- **善用全局快捷键**：在「设置 → Verge 设置 → 快捷键」里，给“切换系统代理”和“切换规则/直连模式”绑一组顺手的组合键（比如 `Ctrl + Alt + P`）。写代码或进网银时突然想临时裸连，敲一下快捷键就行，不用切去托盘找菜单。
- **定期清理失效的旧订阅卡片**：以前试用过期的小机场订阅，记得在 Profiles 里删干净，以免后台定时任务一直在做无意义的拉取重试并刷满错误日志。
- **永远只从官方 Releases 升级**：遇到弹窗提醒新版本时，核对跳转地址是否为 `github.com/clash-verge-rev/clash-verge-rev/releases`，不在任何网盘搬运链接或第三方下载站覆盖安装，就能把客户端层面的安全风险降到最低。
