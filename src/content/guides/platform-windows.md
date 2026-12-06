---
title: "Windows 科学上网与代理配置专题指南（Windows 10 / 11）"
description: "系统梳理 Windows 10/11 平台主流代理客户端选型（Clash Verge Rev、V2RayN、Sing-box）、系统代理与 TUN 虚拟网卡机制、UWP 回环解除、WSL2 代理共享、终端命令行配置与断网排查方案，并附 Windows 场景机场套餐匹配建议。"
section: "platform"
categoryLabel: "系统专题"
contentType: "教程"
directAnswer: "在 Windows 10/11 上配置代理，推荐使用持续维护的 Clash Verge Rev（适合 Clash YAML 订阅与规则分流）或 V2RayN 7.x（适合通用 Base64 订阅与轻量单节点）；日常浏览器办公开启系统代理即可，涉及 PowerShell、Git、Docker、游戏或 WSL2 时建议安装服务模式并开启 TUN 虚拟网卡。"
keywords:
  - "Windows 科学上网"
  - "Windows 代理配置"
  - "Clash Verge Rev Windows"
  - "V2RayN Windows"
  - "Windows TUN 模式"
  - "WSL2 代理"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "18 分钟"
manualCode: "OS-01"
featured: false
order: 31
draft: false
schemaType: "HowTo"
faqs:
  - q: "Windows 上 Clash Verge Rev 和 V2RayN 应该怎么选？"
    a: "如果你的机场提供标准 Clash 订阅，且你希望省心地享受自动测速、多策略组和流媒体分流，优先选 Clash Verge Rev；如果你习惯通用 Base64 订阅、自建 Xray/VLESS Reality 节点或偏爱极简列表管理，优先选 V2RayN 7.x。"
  - q: "为什么打开 Windows 代理后，Chrome 能上外网，但 PowerShell / Git / npm 依然超时？"
    a: "因为系统代理（WinINET）默认只会被浏览器和部分 GUI 应用读取，Git、curl、pip、npm 等命令行工具默认不读取 Windows 注册表里的系统代理。解决方法有两种：一是开启客户端的 TUN 虚拟网卡模式；二是在终端手动导出 `HTTP_PROXY` 和 `HTTPS_PROXY` 环境变量。"
  - q: "强制关闭或电脑蓝屏重启后，Windows 无法打开任何网页怎么办？"
    a: "客户端异常退出导致系统代理地址（如 `127.0.0.1:7897`）残留在注册表中。打开“Windows 设置 -> 网络和 Internet -> 代理 -> 手动设置代理”，关闭“使用代理服务器”即可立即恢复直连。"
  - q: "Windows 11 开启 TUN 模式后，局域网共享或公司内网连不上怎么处理？"
    a: "在客户端的 TUN 设置或分流规则中确认已排除 RFC1918 私有网段（`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`）以及公司内网域名，同时检查防火墙是否拦截了虚拟网卡的入站流量。"
  - q: "Windows 上同时开着 Clash Verge Rev 的 TUN 模式和公司 VPN（如 Cisco AnyConnect / WireGuard），为什么会冲突断网？"
    a: "两者都会向 Windows 路由表注入默认路由（`0.0.0.0/0`）并接管 DNS，后启动的驱动会抢占路由优先级或形成回环。建议办公时关闭代理客户端的 TUN 模式，只保留系统代理给浏览器查资料，或者将公司 VPN 网段明确加入代理规则直连列表。"
sources:
  - label: "Microsoft Learn：Windows WinINET 系统代理与 WSL2 镜像网络文档"
    type: "官方资料"
    note: "核对 Windows 代理注册表行为、UWP 回环限制及 WSL2 `networkingMode=mirrored`"
  - label: "Clash Verge Rev / v2rayN 官方发布说明"
    type: "官方资料"
    note: "核对 Windows x64/ARM64 安装包、服务模式与 Wintun 驱动说明"
  - label: "TiziHelp Windows 11 24H2 实测记录"
    type: "本站独立测试"
    note: "验证系统代理、TUN 虚拟网卡、WSL2 镜像模式与终端代理协同表现"
relatedUrls:
  - title: "Clash / Clash Verge 订阅导入完整步骤"
    url: "/subscription/clash/"
  - title: "V2RayN 订阅配置与路由设置教程"
    url: "/subscription/v2rayn/"
  - title: "机场订阅是什么与导入总指南"
    url: "/subscription/guide/"
  - title: "macOS 代理客户端与系统网络配置专题"
    url: "/platform/mac/"
prevUrl:
  title: "Stash 订阅导入与覆写配置教程"
  url: "/subscription/stash/"
nextUrl:
  title: "macOS 代理客户端与系统网络配置专题"
  url: "/platform/mac/"
targetUrl: "/platform/windows/"
---

Windows 是目前国内桌面上网和开发办公占比最高的平台，但真要把它上面的代理配得“丝滑、不冲突、不断网”，其实比很多人想象的讲究得多。我这些年帮同事和群友远程排障，十次里有七次不是机场节点坏了，而是 Windows 自己那套历史包袱——注册表里的 WinINET 系统代理残留、杀毒软件把 `mihomo.exe` 静默隔离、UWP 应用被沙盒挡在本地回环外面、或者开了 WSL2 和 Docker 后跟 Wintun 虚拟网卡打架。

这篇专题不讲虚的，直接按一线运维的习惯，把 Windows 10/11 上的客户端选型、底层接管机制、安装初始化、终端与 WSL2 打通、常见暗坑排查，以及 Windows 场景下怎么挑机场套餐，一次性讲透。

---

## 一、Windows 平台客户端选型矩阵

在 Windows 上挑代理客户端，第一条铁律就是**别再去网盘或老博客里找早已停更的“经典老版”**。比如 2023 年底就已经删库停更的 Clash for Windows，或者老掉牙的 Shadowsocks-Windows，它们连现在机场广泛采用的 `VLESS Reality`、`Hysteria2`、`TUIC v5` 都解析不了，还存在未修复的安全漏洞。

2026 年在 Windows 10/11 上，真正稳定维护、闭眼可用的是下面这四款：

| 客户端 | 底层核心 | 推荐订阅格式 | 内存占用参考 | 适用人群与典型场景 |
| :--- | :--- | :--- | :--- | :--- |
| **Clash Verge Rev** | Mihomo (Clash.Meta) | Clash YAML | 约 80–150 MB | **绝大多数用户的默认首选**。Tauri 框架构建，带一键 Service Mode 服务模式开 TUN、可视化规则覆写、订阅自动更新与延迟测速 |
| **V2RayN 7.x** | Xray-core + sing-box | 通用 Base64 / 自建节点 | 约 40–90 MB | 绿色解压即用，同时管理机场订阅和自己买 VPS 搭的单节点极方便，熟悉老 V2Ray 列表逻辑的用户上手零成本 |
| **FlClash / Clash Nyanpasu** | Mihomo (Clash.Meta) | Clash YAML | 约 70–130 MB | Flutter 或 Tauri 驱动，适合手机（Android）和电脑追求完全一致交互界面的用户 |
| **Hiddify / GUI.for.SingBox** | sing-box | Sing-box JSON / 通用订阅 | 约 40–80 MB | 纯 sing-box 生态路线，规则集采用 `.srs` 二进制格式，CPU 和内存开销极低，适合老电脑或折腾多协议路由的进阶玩家 |

### 到底选 Clash Verge Rev 还是 V2RayN？

如果你懒得研究技术细节，按下面这个极简判断来选就行：
- **买的商业机场（提供 Clash 专链）+ 既要刷网页又要看奈飞/YouTube + 想让 ChatGPT 自动走美国节点、国内网站自动直连**：直接装 **Clash Verge Rev**。它的策略组（Proxy Groups）和规则分流是开箱即用的。
- **既有机场通用订阅，又自己折腾了 Xray/VLESS Reality 节点，或者只想找个绿色软件拷进 U 盘随走随用**：装 **V2RayN 7.x**（选带完整内核的 `v2rayN-windows-64-With-Core.zip` 包）。

关于这两款软件拿到订阅后的详细导入步骤，可以配合参考 [Clash Verge 订阅导入教程](/subscription/clash/) 和 [V2RayN 订阅配置教程](/subscription/v2rayn/)。

---

## 二、装机前的系统环境检查（避开 80% 的初级报错）

在双击安装包之前，花两分钟把下面四件事确认一遍，后面能省掉大量莫名其妙的排查时间：

### 1. 核对 CPU 架构，别下错包
打开“设置 -> 系统 -> 系统信息”，看“系统类型”：
- 98% 的台式机、游戏本、常规轻薄本都是 **基于 x64 的处理器**，去 GitHub Releases 下载文件名带 `x64` 或 `amd64` 的安装包（Clash Verge Rev 推荐 `Clash.Verge_x.x.x_x64-setup.exe`）。
- 如果你用的是 Surface Pro 11 或搭载高通骁龙 X Elite / X Plus 芯片的 ARM 笔记本，务必下载 `arm64` 原生版本。虽然 Windows 11 的 Prism 模拟层能勉强跑 x64 应用，但 Wintun 虚拟网卡驱动必须严格匹配内核架构，下错架构会导致 TUN 模式死活打不开。

### 2. 校准系统时间（非常关键）
`VMess`、`Trojan`、`VLESS Reality` 等现代协议对本地时间误差极其敏感，很多服务端要求客户端与服务器时间差不超过 **60 秒**（部分 VMess 节点甚至严格卡在 30 秒内）。双系统用户（Windows + Linux）尤其容易遇到 BIOS 硬件时钟错位导致的“节点延迟测得出来，但一连就断流”。
- 操作路径：右键任务栏右下角时间 -> **调整日期和时间** -> 打开“自动设置时间”和“自动设置时区” -> 点一下 **立即同步**。

### 3. 给绿色版工具和内核目录加杀毒软件白名单
Windows Defender（Windows 安全中心）平时还算克制，但国内常见的第三方安全软件（如 360、电脑管家、火绒部分高敏感规则）经常把开源代理内核 `mihomo.exe`、`xray.exe`、`sing-box.exe` 误报成风险程序直接静默删掉。结果就是你点开客户端界面正常，点连接却报 `core not found` 或端口起不来。
- 稳妥做法：在非系统盘建一个纯英文目录，例如 `D:\Tools\Proxy\`，打开 **Windows 安全中心 -> 病毒和威胁防护 -> 管理设置 -> 添加或删除排除项**，把整个 `D:\Tools\Proxy` 文件夹加进去。

### 4. 避开中文路径与 `Program Files` 权限坑
像 V2RayN 这种绿色免安装工具，**千万不要解压到桌面（路径里往往带中文用户名），也不要塞进 `C:\Program Files\`**。前者容易触发某些旧版脚本或内核读取 GeoIP 文件时编码报错，后者受 UAC 权限保护，客户端更新规则或保存配置时会被系统拒绝写入。

---

## 三、深度理解 Windows 代理的两种接管机制

Windows 上最让新手抓狂的问题就是：“明明 Chrome 已经能刷 YouTube 了，为什么我开个 PowerShell `git clone` 还是卡死？为什么 Steam 商店打不开？为什么某个桌面软件一直转圈？”

根源在于 Windows 下代理分**应用层（系统代理）**和**网络层（TUN 虚拟网卡）**两种完全不同的工作方式。

### 1. 系统代理（System Proxy / WinINET）
- **底层原理**：客户端在本地回环地址起一个混合代理端口（Clash Verge Rev 默认 `127.0.0.1:7897`，V2RayN 默认 `127.0.0.1:10808`），然后调用 Windows API 修改注册表路径 `HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings` 下的 `ProxyEnable=1` 和 `ProxyServer=127.0.0.1:7897`。
- **谁会听它的话**：Chrome、Edge、微信内置浏览器、大多数基于 Chromium/Electron 的软件（如 VS Code、Discord 部分模块、Notion），以及专门设置过“使用系统代理”的 Firefox。
- **优点**：对系统网络栈零侵入，CPU 占用极低，几乎不会和国内网银控件、U 盾、公司 SSL VPN 发生路由冲突。
- **短板**：它只是一个“软约定”，不是强制路由。绝大多数 CLI 命令行工具（`curl`、`git`、`pip`、`npm`、`go`）、原生 Win32 游戏客户端、以及默认被沙盒隔离的 UWP 应用，根本不理会这个注册表键值。

### 2. TUN 虚拟网卡模式（Wintun）
- **底层原理**：客户端加载 WireGuard 团队开源的 `wintun.dll` 驱动，在 Windows 的“网络连接（`ncpa.cpl`）”里虚拟出一块新网卡（通常叫 `Mihomo` 或 `sing-box`）。同时修改系统路由表，把绝大部分流量（`0.0.0.0/1` 和 `128.0.0.0/1`，优先级高于默认路由 `0.0.0.0/0`）全部灌进这块虚拟网卡，再由代理内核拆包、做 DNS 解析和规则分流。
- **优点**：**近乎全机接管**。不管软件认不认系统代理，只要它走 TCP/UDP 发包，都会被稳稳抓进代理内核，完美覆盖 PowerShell、Git、Python、Steam、Discord 语音、UWP 商店以及各类游戏客户端。
- **正确开启姿势（避开每次弹 UAC 的烦人弹窗）**：
  - **Clash Verge Rev**：不要靠“每次右键以管理员身份运行”来开 TUN。正确做法是进入 **设置 -> Clash 设置 -> 服务模式（Service Mode）**，点击右侧的盾牌图标安装系统服务（仅首次需要管理员授权）。装好后小盾牌变绿，之后普通权限启动软件也能秒开/秒关 TUN 模式。
  - **V2RayN 7.x**：需要右键 `v2rayN.exe` 选择“以管理员身份运行”，在主界面底部勾选 **启用 Tun**。如果常用 TUN，建议在软件设置里开启“以管理员身份启动”。
- **避坑提醒**：**开启 TUN 后，建议关闭“系统代理”开关**。虽然 Clash Verge Rev 在同时开启两者时通常也能跑，但双开意味着浏览器流量先走一遍 HTTP 代理端口，某些回环异常或代理链叠加容易导致网页首屏变慢，甚至触发奇怪的本地端口耗尽。日常二选一最干净：只刷网页用“系统代理”，开发/打游戏/全机接管切“TUN”。

---

## 四、Clash Verge Rev 实战配置与细节调优

以目前 Windows 装机量最大的 Clash Verge Rev 为例，装完软件后，老手一般会顺手把下面几个细节调到位，能明显提升日常体验：

### 1. 导入订阅与防断更设置
在左侧点 **订阅（Profiles）**，粘贴机场给的 Clash 订阅链接点导入。导入成功后，右键该订阅卡片 -> **编辑信息**：
- 将 **更新间隔（Update Interval）** 设为 `1440` 分钟（24 小时自动更新一次），防止机场更换中转入口 IP 后你手里的节点全红。
- 如果机场订阅本身在国内直连更新经常超时，可以勾选 **使用系统代理更新**（前提是当前有可用节点）。

### 2. 检查 DNS 与 Fake-IP 配置
Windows 开启 TUN 模式后，如果遇到“浏览器能上外网，但国内网站打开慢半拍，或者某国内软件提示无网络”，大概率是 DNS 配置没跟上。
在 Clash Verge Rev 的 **设置 -> Clash 设置 -> 虚拟网卡设置（TUN）** 中：
- **堆栈（Stack）**：Windows 10/11 推荐选 `Mixed`（TCP 走系统栈、UDP 走 gVisor，兼顾高吞吐和低内存）或 `System`。如果遇到某些老旧杀毒软件拦截系统栈导致蓝屏，切回 `gVisor`。
- **严格路由（Strict Route）**：开启它能防止部分应用绕过 TUN 造成 DNS 泄漏；但如果开启后导致公司内网或局域网 NAS 连不上，可以先关掉它，再把私有网段加进排除列表。
- **自动配置路由（Auto Route）**：务必保持开启。

### 3. 规则覆写（Merge / Script）实用技巧
很多机场自带的规则里没有收录你公司内网域名，或者你想把某个特定域名（比如 `cursor.sh`、`claude.ai` 或某台私有 GitLab）强制固定到指定策略组。千万别直接改机场的原始 YAML 文件——下次订阅自动更新就会把你的修改全冲掉。
正确做法是在 **订阅 -> 全局扩展覆写配置（Merge）** 里写增量规则，比如：

```yaml
prepend-rules:
  - DOMAIN-SUFFIX,corp.example.com,DIRECT
  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  - DOMAIN-SUFFIX,claude.ai,🇺🇸 美国节点
```

这样不管机场怎么更新节点列表，你的私有直连和指定出口规则都会永远置顶生效。

### 4. V2RayN 7.x 实战初始化与核心切换要点

如果你偏爱轻量绿色、或者手里同时维护着商业机场订阅和自己买海外 VPS 搭建的 `VLESS Reality` 节点，**V2RayN 7.x** 是 Windows 上最趁手的工具。装好带完整内核的压缩包解压到 `D:\Tools\v2rayN\` 后，老手一般会按这四步做初始化：

1. **订阅分组与自动更新**：点顶部菜单 **订阅分组 -> 订阅分组设置 -> 添加**，填入机场的通用 Base64 订阅地址，把“自动更新间隔（分钟）”设为 `1440`。如果订阅地址在国内直连更新经常超时，在设置里勾选“通过代理更新订阅”。
2. **选对路由规则模板（避免国内流量绕路）**：点击底部或菜单栏的 **路由设置**，把默认规则集切换为 **`V4-绕过大陆`（Bypass Mainland）**，并顺手点一次 **检查更新 -> 更新 Geo 文件**，确保本地的 `geosite.dat` 和 `geoip.dat` 是最新日期。否则刚上线的新国内域名可能会被误判走海外节点，既慢又费流量。
3. **灵活切换底层核心（Xray-core vs sing-box）**：V2RayN 7.x 最大的杀手锏就是双核心调度。日常跑 `VMess`、`VLESS Reality`、`Trojan` 时默认走 `Xray-core` 稳如泰山；一旦你的机场节点里包含 `Hysteria2` 或 `TUIC` 这种基于 QUIC 的高速 UDP 协议，V2RayN 会自动或手动调度 `sing-box` 内核接管，不需要你另外装第二个客户端。
4. **系统代理与 TUN 的底部快捷切换**：V2RayN 底部状态栏提供了极直观的两个开关——左侧“系统代理”选 **自动配置系统代理** 即可满足所有浏览器上网；需要让游戏、终端或全机软件走代理时，以管理员身份运行软件后把底部 **启用 Tun** 勾上，同时把系统代理切回 **清除系统代理**，避免本地回环叠加。

---

## 五、进阶开发场景：终端、UWP 与 WSL2 完美打通

如果你是程序员、科研人员或重度电脑玩家，Windows 上有三个高频场景绕不开：终端命令行、微软商店 UWP 应用，以及 WSL2。

### 1. PowerShell / CMD / Git / 包管理器代理

如果你不想开全局 TUN，只想在当前终端窗口临时走代理（假设 Clash Verge Rev 监听 `7897` 端口）：

**PowerShell 临时生效（关闭窗口自动失效）：**

```powershell
$env:HTTP_PROXY="http://127.0.0.1:7897"
$env:HTTPS_PROXY="http://127.0.0.1:7897"
$env:ALL_PROXY="socks5://127.0.0.1:7897"
```

注意一个 PowerShell 的老坑：Windows 自带的 `curl` 其实是 `Invoke-WebRequest` 的别名，测试连通性时务必敲全名 `curl.exe -I https://www.google.com`。

如果你想随手开关，可以编辑 PowerShell 配置文件（输入 `notepad $PROFILE` 打开），加上这两个函数：

```powershell
function proxy_on {
    $env:HTTP_PROXY = "http://127.0.0.1:7897"
    $env:HTTPS_PROXY = "http://127.0.0.1:7897"
    $env:NO_PROXY = "localhost,127.0.0.1,192.168.0.0/16,10.0.0.0/8"
    Write-Host "PowerShell Proxy ON -> 127.0.0.1:7897" -ForegroundColor Green
}

function proxy_off {
    Remove-Item Env:HTTP_PROXY -ErrorAction SilentlyContinue
    Remove-Item Env:HTTPS_PROXY -ErrorAction SilentlyContinue
    Remove-Item Env:ALL_PROXY -ErrorAction SilentlyContinue
    Write-Host "PowerShell Proxy OFF" -ForegroundColor Yellow
}
```

**Git 精细化代理（只代理 GitHub，不影响公司内网 GitLab）：**
很多人全局设了 `git config --global http.proxy`，结果拉公司内网代码全报错。更干净的写法是只针对 `github.com` 生效：

```powershell
git config --global http.https://github.com.proxy http://127.0.0.1:7897
git config --global https.https://github.com.proxy http://127.0.0.1:7897
```

如果要走 SSH 协议拉代码（`git@github.com:...`），Git 的 `http.proxy` 是不管用的，需要在 `C:\Users\<用户名>\.ssh\config` 里加一段（利用 Git for Windows 自带的 `connect.exe`）：

```sshconfig
Host github.com
  HostName github.com
  User git
  ProxyCommand connect -S 127.0.0.1:7897 %h %p
```

### 2. 解除 UWP 应用回环限制

Windows 10/11 的 Microsoft Store（微软商店）、Xbox、OneNote、微软待办、网易云音乐 UWP 版等都运行在 AppContainer 沙盒里，微软默认禁止它们访问本地回环地址 `127.0.0.1`。所以你只开“系统代理”时，微软商店会直接报错 `0x80072EFD` 无法联网。
- **解法 A（推荐）**：直接开启客户端的 **TUN 模式**，流量走虚拟网卡不走 `127.0.0.1` 回环，UWP 应用天然正常。
- **解法 B（仅用系统代理时）**：在 Clash Verge Rev 里进入 **设置 -> 系统设置 -> UWP 工具**，点击打开回环豁免管理器，勾选 `Microsoft Store` 等需要联网的商店应用，点击 **Save Changes** 即可。

### 3. WSL2 共享 Windows 宿主机代理（两种模式）

以前在 Windows 10 上配 WSL2 代理非常折腾，需要查 `/etc/resolv.conf` 里的虚拟网桥宿主机 IP，还要给 Windows 防火墙放行入站规则、在客户端打开“允许局域网连接”。

**Windows 11（22H2 及以上版本）强烈推荐使用官方的镜像网络模式（Mirrored Networking）**：
1. 打开资源管理器，进入 `C:\Users\<你的用户名>\`，新建或编辑 `.wslconfig` 文件，写入：

```ini
[wsl2]
networkingMode=mirrored
dnsTunneling=true
autoProxy=true
```

2. 在 Windows PowerShell 里执行 `wsl --shutdown` 彻底关闭 WSL2，等 5 秒后再重新打开 Ubuntu / Debian 终端。
3. 生效后，WSL2 和 Windows 宿主机直接共享同一个 `127.0.0.1` 回环网络！不仅宿主机开了 TUN 后 WSL2 自动走代理，哪怕宿主机只开了系统代理，WSL2 里的 `autoProxy=true` 也会自动同步环境变量，不需要再写任何脚本去抓动态 IP。

**如果你还在用 Windows 10（不支持 mirrored 模式）**：
1. 在 Clash Verge Rev 中开启 **允许局域网连接（Allow LAN）**；
2. 在 Windows Defender 防火墙中放行 `mihomo.exe`（或放行 `7897` 端口的公用/专用网络入站）；
3. 在 WSL2 的 `~/.bashrc` 里加一行获取宿主机网关 IP 并导出代理的命令：

```bash
export HOST_IP=$(ip route show | grep -i default | awk '{ print $3}')
export http_proxy="http://${HOST_IP}:7897"
export https_proxy="http://${HOST_IP}:7897"
```

---

## 六、Windows 高阶网络共存：局域网共享、企业 VPN 与 DNS/IPv6 排雷

单机上网跑通只是第一步。很多人在公司办公、家里带游戏机、或者接了高校校园网时，会遇到比普通上网复杂得多的网络拓扑。下面把 Windows 上最容易翻车的三个高阶场景拆开讲清楚。

### 1. 把 Windows 变成局域网代理节点（给 Switch / PS5 / 手机共享）

家里没有软路由，但想让 Nintendo Switch、PS5、Quest VR 头显或者另一台没装客户端的手机走代理，直接借用同一局域网下的 Windows 电脑是最省钱的办法：

1. **客户端开启局域网共享**：在 Clash Verge Rev 的 **设置 -> Clash 设置** 中打开 **允许局域网连接（Allow LAN）**，记下当前混合端口（默认 `7897`）。
2. **查清电脑的局域网 IPv4 地址**：在 PowerShell 执行 `ipconfig`，找到当前连接路由器的那块网卡（无线局域网适配器 WLAN 或以太网适配器），记下 `IPv4 地址`，例如 `192.168.31.105`。如果经常这样用，强烈建议在路由器后台给这台电脑的 MAC 地址绑定一个**静态 DHCP IP**，防止重启路由器后 IP 变成 `.108` 导致其他设备全断网。
3. **放行 Windows Defender 防火墙入站规则（最常漏掉的一步）**：
   很多人开了 Allow LAN，手机连上去却死活转圈，十有八九是被 Windows 防火墙拦在外面了。确认你的当前网络在 Windows 设置里设为 **专用网络（Private）**，然后以管理员身份在 PowerShell 执行一条精确放行规则：

```powershell
New-NetFirewallRule -DisplayName "Allow Proxy LAN 7897" -Direction Inbound -Protocol TCP -LocalPort 7897 -Action Allow -Profile Private
```

4. **在目标设备上配置手动代理**：在 Switch / PS5 / 手机的 Wi-Fi 详情里找到“代理设置 -> 手动”，服务器填 `192.168.31.105`，端口填 `7897`，认证留空保存即可。需要注意的是，HTTP 代理对 Switch 商店下载游戏、更新系统效果极佳，但部分联机对战走的是 UDP 协议，如果主机需要低延迟联机，还是建议后续上旁路软路由或支持 UDP 转发的网关方案。

### 2. 公司企业 VPN 与高校校园网认证共存策略

在公司上班或学校宿舍上网，Windows 往往要面对两类“霸道”网络软件：
- **企业 SSL/IPSec VPN**（如 Cisco AnyConnect、GlobalProtect、深信服 EasyConnect、WireGuard 企业组网）：这类软件启动后会强行接管 Windows 路由表和 DNS，把公司内网段指进企业隧道。如果你此时同时开着 Clash Verge Rev 的 TUN 模式，两块虚拟网卡会互相抢默认路由，轻则公司内网 OA/GitLab 打不开，重则整机断网。
  - **稳妥解法**：连公司 VPN 期间，**关闭代理客户端的 TUN 模式，只保留“系统代理”**。然后在客户端的“系统代理绕过列表（System Proxy Bypass）”里把公司内网域名后缀（如 `*.corp.local;*.internal.com;10.*;172.16.*;192.168.*`）填进去。这样查海外资料走浏览器代理，连公司数据库和内网工具走企业 VPN，井水不犯河水。
- **高校校园网（802.1X / Web 认证门户）与 Dr.COM 客户端**：开机连上校园网时，如果代理客户端已经提前自启并接管了系统代理或 TUN，浏览器的认证弹窗（Captive Portal）会被代理拦截导致死活弹不出来。
  - **稳妥解法**：校园网环境下建议关闭代理客户端的“开机自动开启系统代理/TUN”，或者把校园网认证网关的 IP 和域名（例如 `10.0.0.1`、`auth.xxx.edu.cn`）写进全局覆写规则最顶部的 `DIRECT` 列表，确保先完成认证拿网，再切外网流量。

### 3. Windows 11 双栈 IPv6 与浏览器“安全 DNS”泄漏排雷

国内三大运营商的家宽现在基本都默认下发了 IPv6 地址。这在平时是好事，但在 Windows 代理环境下经常引发两个隐蔽毛病：
- **毛病一：开启 TUN 后网页首屏卡顿 5 秒才加载，或者部分网站依然暴露国内真实 IP**。原因是 Windows 11 默认优先走 IPv6，如果你选的机场节点不支持 IPv6 出口，或者客户端 TUN 配置里没开启 IPv6 接管，就会出现 IPv4 走代理、IPv6 走直连（或者 IPv6 超时回退到 IPv4）的割裂状态。
  - **排查与处理**：在 Clash Verge Rev 的 Clash 设置中先确认 `IPv6` 开关状态——如果你的机场节点本身不提供 IPv6 落地，**建议直接在客户端关闭 IPv6 开关**，或者在规则配置中确保 DNS 对非国内域名不返回 AAAA 记录，能立刻治好首屏卡顿。
- **毛病二：Chrome / Edge 自带的“使用安全 DNS（DoH）”绕过分流规则**。新版 Chrome 和 Edge 经常在后台静默开启自带的 DNS-over-HTTPS，浏览器直接把域名解析请求发给了内置的第三方 DoH 服务器，绕过了代理内核的 Fake-IP 映射，导致“明明在规则里配了分流，但浏览器死活不生效”甚至触发 DNS 泄漏。
  - **处理步骤**：打开 Chrome/Edge 设置 -> **隐私和安全 -> 安全** -> 把 **使用安全 DNS** 设为关闭（或“使用当前服务提供商”），把域名解析权完整交还给代理客户端内核统一分流。排查 DNS 走哪条链路时，可以在 PowerShell 跑 `Resolve-DnsName www.google.com` 观察返回的记录是 `198.18.x.x`（Fake-IP 接管成功）还是真实 IP。

---

## 七、配置完成后的三步验收清单

别急着直接干活，按这三步快速验证一遍，确保没有留下隐蔽的后遗症：

1. **分流准确性验收**：
   浏览器访问 `https://ipinfo.io`，确认显示的 IP 和国家是你选的海外节点；再打开国内测速或查 IP 网站（如 `https://ip.skk.moe` 或百度搜“IP”），确认国内请求显示的是你本地宽带 IP，没有绕道国外。
2. **命令行与 DNS 验收**：
   在 PowerShell 执行 `curl.exe -I https://github.com`，确认能在 1–2 秒内返回 `HTTP/1.1 200 OK` 或 `HTTP/2 200`。
3. **退出恢复验收（防止下次开机断网）**：
   彻底退出客户端（右键托盘图标 -> 退出），立刻打开 **Windows 设置 -> 网络和 Internet -> 代理**，确认“使用代理服务器”已经自动切回 **关闭**。如果以后哪天电脑突然蓝屏或强制关机导致开机断网，你也能第一时间知道去这里关掉残留代理。

---

## 八、Windows 平台高频疑难排障手册

下面这张表整理了 Windows 上最常踩的 6 个硬骨头故障，出问题时按图索骥即可：

| 故障现象 | 底层根因 | 实操解决步骤 |
| :--- | :--- | :--- |
| **强制关机/崩溃后全机彻底断网** | 注册表残留 `127.0.0.1:7897`，但本地代理进程已经退出 | 打开“设置 -> 网络和 Internet -> 代理 -> 手动设置代理”，关闭开关；或运行 `reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings" /v ProxyEnable /t REG_DWORD /d 0 /f`。 |
| **TUN 模式开关点不动或闪退** | 服务模式未装好、架构不匹配、或残留旧版 Tap/Wintun 驱动冲突 | 在 Clash Verge Rev 中先卸载再重装 Service Mode；打开设备管理器 -> 网络适配器，卸载已废弃的旧 VPN 虚拟网卡后重启电脑。 |
| **开启 TUN 后，Docker Desktop 容器连不上外网或宿主机访问不了容器** | TUN 路由劫持了 WSL2/Hyper-V 网桥，或与 `dnsTunneling` 冲突 | 在 TUN 配置的 `route-exclude-address` 中排除 `172.16.0.0/12` 和 `192.168.0.0/16`，并在 Docker Desktop 设置里检查 Resources -> Proxies 是否留有错误旧端口。 |
| **浏览器打得开网页，但 Steam/Discord 语音/联机游戏高延迟或丢包** | 游戏与语音强依赖 UDP，而当前机场节点未开启 UDP 转发，或只开了 TCP 系统代理 | 确认所选节点支持 UDP（可在客户端测试 STUN/UDP），并切换到 **TUN 模式**；优先选用支持原生 UDP 转发的协议（如 Hysteria2 / SS / Trojan）。 |
| **微信/QQ 能发消息但图片转圈、国内网银提示环境异常** | 误切到了“全局（Global）”模式，导致所有国内流量绕了一圈海外 | 在客户端侧边栏把出站模式从 `全局` 切回 **规则（Rule）**，并确认 GeoIP/GeoSite 规则文件已正常更新。 |
| **开机自启后客户端报错端口被占用（`address already in use`）** | Windows 的 Hyper-V / WSL2 动态保留端口段恰好占用了 `7897` 或 `7890` | 管理员 PowerShell 执行 `netsh interface ipv4 show excludedportrange protocol=tcp` 查看保留端口段；把客户端混合端口改成高位冷门端口（如 `27897`）一劳永逸。 |

最后那条 **Hyper-V 动态保留端口占用** 是 Windows 11 程序员踩过最多、也最隐蔽的坑。只要你装了 WSL2 或 Docker Desktop，Windows 每次重启都会随机划走几段本地端口，哪天刚好把 `7890` 或 `7897` 划走了，客户端就会莫名其妙启动失败。直接把端口改到 `27897` 或 `37897` 就能彻底告别这个问题。

---

## 九、Windows 场景机场选购与 2026 榜单深度匹配指南

Windows 用户和纯手机用户的流量消耗模型完全不一样：手机上每天刷刷推特、查查资料，一个月二三十 GB 绰绰有余；但 Windows 电脑一旦开着 **TUN 模式**，后台的 Chrome 多标签、4K YouTube 视频、GitHub 克隆大仓库、Steam 更新、Docker 拉镜像、加上 AI 编程工具（Cursor / Copilot / Claude）的高频请求，流量跑起来往往是手机端的 3 到 5 倍。

因此在给 Windows 主力机挑机场时，除了看晚高峰稳不稳、支不支持标准 Clash YAML 订阅（方便导入 Clash Verge Rev）之外，**月流量配额、单 GB 成本以及是否有备用周期方案**非常关键。结合本站 2026 年推荐榜前 6 名品牌的实盘套餐，下面先把全景表亮出来，再逐家帮你拆解该怎么选：

### 2026 推荐榜前 6 品牌 Windows 适配速查表

| 排名 | 品牌名称 | 优惠码 | 核心参考套餐（折前） | Windows 场景核心优势 | 最适合哪类 Windows 用户 |
| :---: | :--- | :---: | :--- | :--- | :--- |
| **1** | **[光年梯](/reviews/guangnianti/)** | `GNT80` | 限时年付 **89元/年**（每月50G）；基础月付 **18元/120G**；晋级 **34元/220G** | 入门门槛最低，18元给到120G流量单价极香，标准 Clash 订阅导入即用 | **绝大多数 Windows 日常办公/学习/AI 用户首选** |
| **2** | **[极连云](/reviews/jilianyun/)** | `JLY888` | 限时年付 **96元/年**（每月60G）；基础 **18元/100G**；尊享 **122元/1T**；不限时 **399元/600G** | 套餐形态最全，既有便宜年付，又有 1T 重度月付和 600G 不限时备用包 | **需要主力+备用双保险、或重度 4K/开发大流量用户** |
| **3** | **[快狸](/reviews/kuaili/)** | `kl888` | 基础 **15元/50G**；小狸 **22元/100G**；灵狸 **35元/250G** | 月付门槛低，中档“灵狸”35元拿 250G，按月灵活续费无绑定压力 | **每月用量在 150G–250G、喜欢纯月付的影音/开发者** |
| **4** | **[速界](/reviews/sujie/)** | `sujie888` | 基础 **15元/50G**；极速版 **25元/130G**；超速版 **50元/260G** | 月付档位切分细腻，极速版 25元给到 130G 比常规 100G 多 30G 冗余 | **预算在 20–25 元月付档、希望按月升降档的用户** |
| **5** | **[边缘节点](/reviews/bianyuan/)** | `xk808` | 基础套餐 **25元/100G** | 单档直给，结构简单不玩文字游戏，起步即 100G 无小包焦虑 | **懒得研究多档套餐、习惯 25 元档省心直选的用户** |
| **6** | **[可信云](/reviews/kexinyun/)** | `kxy80` | 月付小包 **15元/60G**；基础版 **25元/150G**；标准版 **50元/300G** | 同价位月付流量最慷慨（15元60G、25元150G），适合高流量消耗 | **Windows 下常开 TUN 看高清视频或拉取大文件的用户** |

### 6 家品牌在 Windows 场景下的逐一实盘拆解

1. **第 1 名：[光年梯](/reviews/guangnianti/)（优惠码 `GNT80`）——入门门槛与主力性价比双料头牌**
   如果你刚装好 Clash Verge Rev，想花最少的钱把 Windows 日常上网、查外文文献和用 ChatGPT/Claude 配齐，光年梯是最不容易出错的起点。它的**限时年付小包 89元/年（每月 50G，折合 7.4 元/月）**把轻度用户的试错成本打到了地板价；如果你的 Windows 平时还会刷 YouTube 或跑 WSL2，直接选**基础月付 18元/120G**，单 GB 成本比常见 18 元 100G 档更划算，重度用户往上还有 34元/220G、68元/450G 和 130元至尊档平滑衔接。
2. **第 2 名：[极连云](/reviews/jilianyun/)（优惠码 `JLY888`）——套餐周期最全，主力与备用通吃**
   极连云最大的特点是“不管你的 Windows 怎么用，都能找到严丝合缝的档位”。轻度省心可选**限时年付 96元/年（每月 60G，折合 8 元/月）**；中度开发可选 18元/100G 或 32元/200G；重度 4K 视频、频繁拉 Docker 镜像或局域网共享给全屋设备的用户，它的**尊享档 122元/1T** 在 6 家里的 1T 档单价优势非常明显。更实用的是它还提供 **399元/600G 不限时套餐（用完为止）**——在 Clash Verge Rev 里留作第二条永久备用订阅，平时不扣流量，主力线维护时三秒切换兜底。
3. **第 3 名：[快狸](/reviews/kuaili/)（优惠码 `kl888`）——纯月付党与 250G 中档甜蜜点**
   很多 Windows 用户不喜欢年付绑定，怕后面宽带换运营商或工作变动。快狸起步门槛压到 **15元/50G**，拿来首月测速试水几乎零心理负担；一旦测出本地晚高峰顺手，它的核心王牌是 **灵狸档 35元/250G**——对于每天在电脑前写代码、看 1080P/4K 视频、偶尔下点海外软件包的玩家，250G 刚好卡在“怎么用都不焦虑、又不必花大钱买 500G”的黄金区间。
4. **第 4 名：[速界](/reviews/sujie/)（优惠码 `sujie888`）——月付阶梯细腻，25 元档多给 30G 冗余**
   速界的 5 档纯月付设计非常规整：15元/50G、极速版 25元/130G、超速版 50元/260G、光速版 99元/550G、跃迁版 200元/1T。在 Windows 上经常出现“100G 差一点点不够用、升到 200G 又浪费”的尴尬，速界的 **极速版 25元/130G** 刚好把那 30G 缓冲补上了，且按月升降档灵活，适合不同月份项目流量波动大的自由职业者和工程师。
5. **第 5 名：[边缘节点](/reviews/bianyuan/)（优惠码 `xk808`）——精简单档直选，省去选择困难**
   边缘节点走的是极简务实路线，主打 **25元/100G** 基础月付档，没有五花八门的营销话术，起步就给足 100G，适合不想在 50G 小流量档上天天盯着流量条看、又懒得在十几个档位里做算术题的 Windows 办公用户。结账叠加 `xk808` 优惠码先跑一个月核验本地三网晚高峰表现即可。
6. **第 6 名：[可信云](/reviews/kexinyun/)（优惠码 `kxy80`）——高流量月付配额最宽裕**
   如果你的 Windows 电脑每天开着 TUN 跑高清流媒体、同步海外网盘或高频拉取大模型权重文件，流量就是硬通货。可信云在每个月付价位上给的流量都非常大方：**15元给到 60G、25元给到 150G、50元给到 300G、100元给到 600G、200元高达 1.2T**。虽然它没有 89/96 元级超低价年付小包，但单看月付每块钱买到的流量配额，在 Windows 高消耗场景下非常耐打。

### 按你的 Windows 实际用途直接对号入座

1. **轻度办公 + 查资料 + 用 ChatGPT/Claude（月流量 50G 以内）**：
   直接上第 1 名 **[光年梯](/reviews/guangnianti/)** 的限时年付小包（89元/年、每月 50G，折合 7.4 元/月），或者第 2 名 **[极连云](/reviews/jilianyun/)** 的限时年付（96元/年、每月 60G，折合 8 元/月），结账分别用优惠码 `GNT80` / `JLY888`。一年不到百元，买完放 Clash Verge Rev 里设置自动更新订阅，几乎忘了它的存在。
2. **主力 Windows 电脑 + 每天刷 YouTube 1080P/4K + 写代码拉仓库（月流量 100G–250G）**：
   - 追求极致月付性价比：选 **[光年梯](/reviews/guangnianti/)** 基础月付 18元/120G（优惠码 `GNT80`），或 **[可信云](/reviews/kexinyun/)** 基础版 25元/150G（优惠码 `kxy80`），同价位流量余量很足。
   - 用量经常冲到 200G 上下：选 **[快狸](/reviews/kuaili/)** 的灵狸档 35元/250G（优惠码 `kl888`），或者 **[速界](/reviews/sujie/)** 的极速版 25元/130G / 超速版 50元/260G（优惠码 `sujie888`），按月弹性切换非常舒服。
   - 如果想省心挑一个 100G 档先试水本地宽带：第 5 名 **[边缘节点](/reviews/bianyuan/)** 的 25元/100G（优惠码 `xk808`）也很直接。
3. **重度开发 / 多设备局域网共享 / 需要长期备用线路**：
   Windows 台式机经常承担家庭网关或大流量下载任务，推荐直接看 **[极连云](/reviews/jilianyun/)**：重度月付可以直接冲尊享档 122元/1T（6 家中 1T 档单价很有优势）；如果你平时已经有一条主力线，只想在 Clash Verge Rev 里留一条永不过期的紧急备用订阅防主力维护断网，极连云的 **399元/600G 不限时套餐**（用完为止，配合优惠码 `JLY888`）是最实用的兜底方案。

> **老工程师的最后一句忠告**：不管榜单排第几，给 Windows 买主力机场时，**第一次尽量先买一个月付档**（比如光年梯 18元、快狸/速界/可信云 15元档），在自己家里的电信/联通/移动宽带上实测两三个晚高峰（20:00–23:30），确认 Clash Verge Rev 延迟稳定、不丢包，再决定续年付或升大流量档，这是永远不会踩雷的铁律。
