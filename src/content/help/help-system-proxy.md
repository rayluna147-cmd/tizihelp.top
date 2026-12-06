---
title: "系统代理原理、与 TUN 模式区别及断网修复"
description: "讲透 Windows/macOS/Linux 系统代理的底层工作机制（WinINET、WinHTTP、SystemConfiguration）、与 TUN 模式的选型区别，并提供关闭代理后电脑彻底断网（ERR_PROXY_CONNECTION_FAILED）、终端不走代理与本地开发打不开的实战修复命令。"
section: "help"
categoryLabel: "故障诊断"
contentType: "故障解决"
directAnswer: "系统代理本质上是操作系统向应用程序广播的一个本地 HTTP/HTTPS/SOCKS5 监听地址（例如 127.0.0.1:7897），普通权限即可运行且对浏览器开销最低，但只对主动读取该设置的应用生效，无法接管默认无视系统代理的命令行工具、UWP 应用和多数联机游戏。关闭代理客户端后全网打不开网页（报错 ERR_PROXY_CONNECTION_FAILED），99% 是客户端异常崩溃或直接关机导致系统代理开关残留；在系统设置中手动关闭代理服务器，或运行一条 PowerShell / networksetup 命令把代理开关置零，就能在 5 秒内恢复联网。"
keywords:
  - "系统代理"
  - "关闭代理断网"
  - "ERR_PROXY_CONNECTION_FAILED"
  - "系统代理与 TUN 区别"
  - "ProxyEnable"
  - "Windows 代理重置"
  - "macOS networksetup"
  - "代理绕过列表"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "24 分钟"
manualCode: "ERR-07"
featured: false
order: 47
draft: false
schemaType: "HowTo"
faqs:
  - q: "为什么每次电脑直接关机或重启后，不打开代理软件就完全上不了网？"
    a: "如果在开着「系统代理」的状态下直接点关机、强制断电，或者在任务管理器里强杀代理客户端，客户端来不及执行退出前的清理回调，Windows 注册表里的 ProxyEnable 依然保持为 1，ProxyServer 依然指向 127.0.0.1:7897。下次开机时代理内核还没启动，7897 端口是空的，浏览器却把所有请求发向这个空端口，于是全网断连。最简单的预防方式是关机前先从托盘正常退出客户端，或者开启客户端自带的开机自启与退出自动清理选项。"
  - q: "明明关闭了 Windows 系统代理，为什么 Chrome 还是提示代理服务器连接失败？"
    a: "浏览器扩展的优先级高于操作系统代理设置。如果 Chrome 或 Edge 安装了 SwitchyOmega、ZeroOmega、FoxyProxy、某些免费 VPN 插件或抓包扩展，它们会独立接管浏览器的代理配置。打开 chrome://settings/system 查看是否有“某个扩展程序正在控制此设置”的提示，去扩展页切回「直接连接」或暂时禁用即可。"
  - q: "终端里的 git、npm、pip、curl 为什么开了系统代理后还是连不上海外仓库？"
    a: "绝大多数跨平台命令行工具不会去读 Windows 注册表或 macOS 图形界面的代理开关，而是只认环境变量 HTTP_PROXY / HTTPS_PROXY，或者各工具自己的配置文件（比如 git config 和 .npmrc）。要么在当前终端注入环境变量，要么干脆关闭系统代理、改开客户端的 TUN 模式统一接管。"
  - q: "系统代理里的「绕过列表（Proxy Bypass）」有什么用？删空会怎样？"
    a: "绕过列表用来告诉操作系统：访问 localhost、127.0.0.1、192.168.* 等本机和局域网地址时，不要转发给代理端口，直接直连。如果误删或写错分隔符，本地开发调试的 http://localhost:3000、公司内网 OA 系统、NAS 和路由器管理页全会被塞进代理内核，轻则变慢报错，重则触发本地回环卡死。"
  - q: "为什么开了系统代理后，微信和 QQ 能发消息，但所有网页都打不开？"
    a: "这是系统代理端口失效的经典特征。微信、QQ 等桌面即时通讯软件大量使用自定义长连接协议，不完全依赖操作系统的 HTTP 代理设置；而浏览器严格遵守系统代理。当系统代理指向了一个已经关闭或报错的本地端口（如 127.0.0.1:7890）时，就会出现“能聊微信却打不开任何网页”的反常现象。"
  - q: "Firefox（火狐浏览器）为什么经常和 Chrome 表现不一致，一个能翻一个不能翻？"
    a: "Chrome 和 Edge 默认跟随操作系统代理设置，而 Firefox 在「设置 → 常规 → 网络设置」里有一套完全独立的代理开关（可以选择无代理、使用系统代理设置、手动配置代理或自动检测）。如果以前在 Firefox 里手动填过旧端口，它就会无视系统代理变化，把它改回「使用系统代理设置」即可同步。"
sources:
  - label: "Microsoft Windows WinINET Internet Settings 注册表规范"
    type: "官方资料"
    note: "定义 ProxyEnable、ProxyServer、ProxyOverride 与 AutoConfigURL 键值行为"
  - label: "Apple macOS networksetup 与 scutil 命令行手册"
    type: "官方资料"
    note: "说明各网络服务接口的 HTTP/HTTPS/SOCKS/PAC 代理状态读写方式"
  - label: "TiziHelp 代理残留断网与端口冲突实测"
    type: "本站独立测试"
    note: "复现 Windows 11、macOS 及 Chromium 扩展层、WinHTTP 与 CLI 代理残留的完整排错流程"
relatedUrls:
  - title: "TUN 模式原理、开启方法与常见故障排查"
    url: "/help/tun/"
  - title: "节点连接失败排查指南"
    url: "/help/connection/"
  - title: "DNS 异常、污染与 FakeIP 冲突修复指南"
    url: "/help/dns/"
  - title: "订阅更新与导入失败排查指南"
    url: "/help/subscription/"
  - title: "机场综合排行与选型参考"
    url: "/airport/ranking/"
targetUrl: "/help/system-proxy/"
---

## 先搞懂原理：点击“系统代理”开关时，电脑后台到底干了什么？

很多人用了好几年代理客户端，对「系统代理（System Proxy）」的理解还停留在“点一下就能上外网”。只要某天关机重启后突然全网打不开网页，立刻慌了神，甚至去点 Windows 的“网络重置”或者重装网卡驱动，白折腾半小时。

其实从网络工程角度看，系统代理的逻辑简单到不能再简单。它既没有动你的网卡驱动，也没有改你的宽带路由，做的只有两件事：

1. **客户端内核在本地回环地址开一个监听端口**：比如 Clash Verge Rev 默认监听 `127.0.0.1:7897`（早期 Clash 客户端常见 `7890`，v2rayN 常见 `10808` / `10809`）。这个端口通常是 **Mixed Port（混合端口）**，同时听懂 HTTP/HTTPS 代理（`CONNECT` 隧道）和 SOCKS5 代理协议。
2. **客户端向操作系统的“全局配置表”写入一条公告**：告诉操作系统里所有愿意听话的软件——“以后你们发 HTTP/HTTPS 请求，别直接往外连了，统统打包发给 `127.0.0.1:7897`，由我里面的规则引擎决定是直连还是走海外节点。”

关键就在“**愿意听话**”这四个字上。系统代理本质上是一个**应用层（L7）的弱约定**，操作系统不会强迫任何程序遵守它。这就直接解释了日常使用中几乎所有的怪现象：

- **为什么不同操作系统底层机制不同？**
  - **Windows 有两套互不相干的系统代理**：第一套叫 **WinINET**，存在注册表 `HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings` 下，你在“设置 → 网络和 Internet → 代理”里看到的开关就是它，Chrome、Edge、桌面端多数基于 Chromium 的应用都读这一套。第二套叫 **WinHTTP**，用 `netsh winhttp` 管理，主要给 Windows 系统服务、Windows Update、部分后台更新程序和 .NET 服务用。平时代理客户端点一下“开启系统代理”，改的只是 WinINET，压根不动 WinHTTP。
  - **macOS 是按物理/虚拟网卡接口分别记账的**：macOS 通过 `SystemConfiguration` 框架管理代理，`Wi-Fi`、`USB 10/100/1000 LAN`（扩展坞网口）、`Thunderbolt Bridge` 各自有一套独立的 HTTP/HTTPS/SOCKS 代理开关。很多人习惯在家插着扩展坞用有线网，拔了线带出门连 Wi-Fi，结果代理开关还挂在旧网口上，或者某个网口残留了代理设置，换个网络环境就断网。
  - **Linux 桌面环境与终端彻底分家**：GNOME/KDE 的图形设置只影响遵守桌面规范的浏览器，终端里的几乎所有程序只认 `http_proxy`、`https_proxy`、`all_proxy` 和 `no_proxy` 这组环境变量（而且不同软件对大小写变量名的读取习惯还不完全统一）。

- **顺便分清「手动代理」和「PAC 自动配置脚本」**：
  老一辈工具喜欢用 PAC（Proxy Auto-Config，一个 `.pac` 后缀的 JavaScript 脚本文件）在浏览器层面做简单分流，直连走本地、海外走代理。但现代代理内核（Mihomo、sing-box、Xray）本身自带极其强大的规则引擎，因此现在的主流做法都是**开启手动系统代理指向本地 Mixed 端口，把所有流量交由内核按 Rule 模式分流**，基本不再需要维护古老的 PAC 脚本。如果你在系统设置里看到 `AutoConfigURL` 里挂着一个失效的 `http://127.0.0.1:xxxx/pac` 地址，它同样会导致浏览器断网。

---

## 症状精准判断：四类系统代理故障现场还原

遇到网络异常时，先花 10 秒钟对照下面四种典型现象，别盲目排查路由器或找运营商扯皮：

1. **退出客户端或重启电脑后，所有网页（连百度、淘宝、公司内网）全部打不开**
   - 浏览器报错：`ERR_PROXY_CONNECTION_FAILED`、`代理服务器出现问题，或者地址有误`、`无法连接到代理服务器`。
   - 典型伴随特征：**微信/QQ 还能正常收发消息**，命令行里 `ping 223.5.5.5` 延迟正常不丢包。
   - **定性**：99% 是**系统代理残留**（开关开着，但后面的 `127.0.0.1:7897` 监听进程已经死了）。

2. **开了系统代理，浏览器访问 Google、GitHub 丝滑无比，但终端 `git clone`、`curl`、`pip install`、`npm install`、Docker 或 Steam 游戏联机全部超时**
   - **定性**：这不是故障，而是**系统代理的机制边界**。这些程序默认不读操作系统的 WinINET / SystemConfiguration 设置。

3. **客户端里明明显示“系统代理已开启”，节点测速也是绿的，但浏览器依然直连（上不去外网）或报代理连接失败**
   - **定性**：常见有三种原因——浏览器里装了优先级更高的代理扩展（SwitchyOmega / ZeroOmega 等）把系统代理覆盖了；或者客户端改过端口（例如从 `7890` 换成了 `7897`），而外部配置仍指向旧端口；或者电脑里开了抓包工具（Fiddler / Charles / Whistle）把系统代理抢走了。

4. **只要一开系统代理，本地前端/后端开发调试的 `http://localhost:3000`、`127.0.0.1:8080`、公司内网系统或路由器后台 `192.168.1.1` 就打不开或报 502**
   - **定性**：系统代理的**绕过列表（Proxy Bypass / ProxyOverride）**被清空、格式写错，或者没包含当前内网的私有网段/域名后缀。

---

## 系统代理 vs TUN 模式：核心区别与选型建议

很多用户一直在纠结：既然 TUN 模式能接管一切，是不是应该彻底抛弃系统代理？真不一定。作为长期在 Windows 和 macOS 上跑开发环境的老工程师，把两者的底层差异摊开对比，你立刻就知道自己该用哪一个：

| 对比维度 | 系统代理（System Proxy） | TUN 模式（虚拟三层网卡） |
| :--- | :--- | :--- |
| **工作层级** | 应用层（HTTP / HTTPS / SOCKS5） | 网络层（L3 虚拟网卡 + 修改系统路由表） |
| **系统权限** | 普通用户权限即可，无需 UAC 弹窗或 Root | 需要管理员/Root 权限，或安装 Service Mode 系统服务 |
| **接管范围** | 仅接管主动读取系统代理的软件（浏览器、部分桌面应用） | 接管本机几乎全部出站 IP 包（含 CLI、IDE、UWP、游戏） |
| **UDP 与 ICMP 支持** | 极弱（HTTP 代理不支持 UDP，SOCKS5 支持受限） | 完整原生支持 UDP（QUIC、语音、联机游戏）和 ICMP |
| **系统侵入性与冲突风险** | 极低，不碰虚拟网卡、不干扰 WSL2 / Docker / Tailscale / 公司 VPN | 侵入性高，容易与 WSL2、Docker、VPN、杀毒软件产生路由冲突 |
| **性能与内存开销** | 极轻，纯用户态端口转发，无虚拟网卡封包/解包开销 | 略高，需经虚拟网卡驱动（wintun / utun）与内核态/用户态协议栈 |
| **经典翻车点** | 异常关机或强杀进程后残留开关，导致浏览器全网断连 | 配置不当引发路由回环、FakeIP 污染局域网、WSL2 断网 |
| **最佳适用场景** | 日常网页浏览、办公、看视频、老旧电脑、需要同时开公司 VPN | 开发者终端/CLI 全接管、游戏 UDP、桌面 AI 客户端（Cursor/Claude Code） |

**工程选型铁律**：
- 如果你 90% 的跨境需求都在浏览器里（查资料、用网页版 AI、看 YouTube/Netflix），**单开系统代理**最干净、冲突最少、对开发容器和公司 VPN 最友好。
- 如果你每天重度使用终端工具（`git`、`cargo`、`go get`、`claude` CLI、Python 脚本）或各种无视系统代理的桌面软件，**关闭系统代理，单开 TUN 模式**（具体排错见 [TUN 模式原理与故障排查](/help/tun/)）。
- **尽量不要把「系统代理」和「TUN 模式」长期同时打开**。两者叠加没有任何加速效果，反而会让浏览器流量先绕一圈 HTTP 代理再进内核，一旦出问题极难判断流量到底从哪条入口进去的，而且依然保留了异常关机后系统代理残留断网的隐患。

---

## 分步排查与实战修复手册

### 第一步：Windows 关闭代理后“全网断连”秒级修复

#### 方法 A：图形界面修复（适合常规场景）
1. 按快捷键 `Win + I` 打开 Windows「设置」。
2. 左侧进入「网络和 Internet」，点击右侧的「代理」。
3. 先看上方「自动代理设置」里的「使用设置脚本（PAC）」，如果是开启状态，点击「编辑」将其关闭。
4. 再看下方「手动代理设置」里的「使用代理服务器」，点击「编辑」，把开关拨到**关闭**，点击「保存」。

#### 方法 B：PowerShell 精准查看与一键强制重置（适合设置页卡死、打不开或被篡改）
按 `Win + X` 打开「终端（PowerShell）」，先查看当前 WinINET 注册表的真实状态：

```powershell
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" |
  Select-Object ProxyEnable, ProxyServer, ProxyOverride, AutoConfigURL
```

观察输出结果：
- 如果 `ProxyEnable` 等于 `1`，且 `ProxyServer` 显示类似 `127.0.0.1:7897`，这就是断网元凶。
- 如果 `AutoConfigURL` 里有一串 `http://127.0.0.1:...` 地址，说明 PAC 脚本残留。

直接执行下面这组清理命令，把代理开关归零并清掉残留 PAC：

```powershell
$regPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings"
Set-ItemProperty -Path $regPath -Name ProxyEnable -Value 0
Remove-ItemProperty -Path $regPath -Name AutoConfigURL -ErrorAction SilentlyContinue

# 顺手检查 WinHTTP 是否也被旧软件或脚本写入过残留代理
netsh winhttp show proxy
```

如果 `netsh winhttp show proxy` 输出的不是 `Direct access (no proxy server)`，而是某个死掉的代理地址，用管理员权限的 PowerShell 执行一句重置：

```powershell
netsh winhttp reset proxy
```

执行完毕后无需重启电脑，刷新浏览器页面立刻恢复联网。如果极少数老旧程序没有监听到注册表变更，彻底关掉该软件再重新打开即可。

#### 附：顺手检查本地代理端口到底活没活着
如果你其实是**想用代理**，但浏览器依然报 `ERR_PROXY_CONNECTION_FAILED`，在 PowerShell 里跑一条命令核对客户端内核是不是压根没监听在注册表写的那个端口上：

```powershell
# 假设注册表 ProxyServer 指向 127.0.0.1:7897
Test-NetConnection -ComputerName 127.0.0.1 -Port 7897
Get-NetTCPConnection -LocalPort 7897 -State Listen -ErrorAction SilentlyContinue |
  Select-Object LocalAddress, LocalPort, OwningProcess, @{N='ProcessName';E={(Get-Process -Id $_.OwningProcess).ProcessName}}
```

如果 `TcpTestSucceeded` 是 `False` 或查不到监听进程，说明代理内核崩溃、被杀毒软件干掉了，或者客户端监听端口改成了别的数字（比如 `7890` / `10808`），去客户端设置页核对端口并重启内核即可。

---

### 第二步：macOS 关闭代理后“全网断连”修复

macOS 的坑在于多网卡接口独立配置。比如你昨天插着 Type-C 扩展坞办公，今天拔了扩展坞用 Wi-Fi，或者反过来，图形界面里只关了一个接口经常会漏网。

#### 方法 A：系统设置图形界面
1. 打开「系统设置 → 网络」，点选当前带绿点“已连接”的网络服务（如 `Wi-Fi` 或 `USB LAN`）。
2. 点击「详细信息 → 代理」。
3. 依次关闭 **自动发现代理**、**自动代理配置（PAC）**、**网页代理（HTTP）**、**安全网页代理（HTTPS）** 和 **SOCKS 代理**，点击「好」保存。

#### 方法 B：终端一条命令查全貌 + 批量重置所有网卡接口
打开「终端（Terminal）」，先用 `scutil --proxy` 查看系统当前生效的代理快照：

```bash
scutil --proxy
```

如果输出里看到 `HTTPEnable : 1`、`HTTPSEnable : 1`、`SOCKSEnable : 1` 或 `ProxyAutoConfigEnable : 1`，说明存在代理开启状态。直接列出所有网络服务，并把当前活跃的接口全部重置：

```bash
# 查看所有网络服务名称
networksetup -listallnetworkservices

# 针对 Wi-Fi 一键关闭所有代理类型（若有有线网，将 "Wi-Fi" 替换为实际接口名）
for svc in "Wi-Fi"; do
  networksetup -setwebproxystate "$svc" off
  networksetup -setsecurewebproxystate "$svc" off
  networksetup -setsocksfirewallproxystate "$svc" off
  networksetup -setautoproxystate "$svc" off
  networksetup -setproxyautodiscovery "$svc" off
done
```

如果你同时用好几个扩展坞、手机热点和 Wi-Fi，想一次性把本机**所有非禁用网卡**的残留代理全清空，可以直接跑这句循环（忽略第一行标题和带 `*` 号的禁用接口）：

```bash
networksetup -listallnetworkservices | tail -n +2 | grep -v '^\*' | while read -r svc; do
  networksetup -setwebproxystate "$svc" off
  networksetup -setsecurewebproxystate "$svc" off
  networksetup -setsocksfirewallproxystate "$svc" off
  networksetup -setautoproxystate "$svc" off
done
```

---

### 第三步：排查浏览器层与抓包工具劫持

如果系统级代理已经确认彻底关闭（`ProxyEnable` 为 `0`，`scutil --proxy` 全为 `0`），但**唯独某一个浏览器**依然打不开网页或死活不走代理，问题一定出在浏览器自身或第三方抓包工具：

1. **Chrome / Edge 扩展接管排查**：
   - 在地址栏输入 `chrome://settings/system`（Edge 输入 `edge://settings/system`）。
   - 如果页面上出现一行小字提示 **“某个扩展程序正在控制此设置”**，说明操作系统设置已经被该扩展架空。
   - 打开 `chrome://extensions/`，重点排查 **Proxy SwitchyOmega、ZeroOmega、FoxyProxy、各类免费 VPN 插件、广告拦截或抓包调试扩展**。把扩展模式切回 `[直接连接]` 或 `[系统代理]`，或者干脆先停用测试。
   - 进阶诊断：在 Chrome 地址栏打开 `chrome://net-internals/#proxy`，页面会直接打印 Chromium 引擎此刻真正在使用的代理配置 JSON，比肉眼猜准确十倍。
2. **Firefox 独立代理设置排查**：
   - 打开 Firefox「设置 → 常规」，拉到最底部的「网络设置 → 设置」。
   - 确认勾选的是 **「使用系统代理设置」**，而不是「手动代理配置」或「无代理」。
3. **抓包调试工具残留（开发者极易踩坑）**：
   - **Fiddler、Charles、Whistle、mitmproxy、Proxyman** 在启动抓包时，都会把系统代理改成自己的监听端口（比如 `127.0.0.1:8888` 或 `127.0.0.1:8899`）。一旦抓包软件异常退出，就会留下指向 8888 端口的死代理。
   - 此外，如果你同时开了代理客户端和抓包工具，两者会互相抢占系统代理控制权。正确做法是只让抓包工具接管系统代理，再在抓包工具里把上游代理（External Proxy / Upstream Proxy）指向代理客户端的 `127.0.0.1:7897`。

---

### 第四步：开发者终端与工具链代理配置及残留清理

系统代理本身不管命令行，但很多开发者曾经为了加速 `git clone`、`npm`、`pip` 手动写过全局配置，后来换了客户端（端口从 `7890` 变成 `7897`）或关了代理，终端就开始疯狂报错：`Failed to connect to 127.0.0.1 port 7890: Connection refused`。

下面这套命令能帮你把开发机上所有常见工具的代理配置查个底朝天：

#### 1. 检查并清理系统/会话环境变量
```powershell
# Windows PowerShell：查看当前所有带 PROXY 字样的环境变量
Get-ChildItem Env:*PROXY*

# 若只想在当前会话临时启用代理（退出终端自动失效，最干净）
$env:HTTP_PROXY="http://127.0.0.1:7897"
$env:HTTPS_PROXY="http://127.0.0.1:7897"
$env:NO_PROXY="localhost,127.0.0.1,::1,192.168.0.0/16,10.0.0.0/8"

# 若要临时清除当前会话的环境变量
Remove-Item Env:HTTP_PROXY, Env:HTTPS_PROXY, Env:ALL_PROXY -ErrorAction SilentlyContinue
```

```bash
# macOS / Linux：检查当前 shell 环境变量
env | grep -i proxy

# 临时清除当前会话代理
unset http_proxy https_proxy all_proxy HTTP_PROXY HTTPS_PROXY ALL_PROXY
```

如果你发现每次新开终端依然自动带着旧端口，去检查 Windows 的「编辑系统环境变量（用户变量与系统变量）」或 macOS/Linux 的 `~/.zshrc`、`~/.bashrc`、`~/.bash_profile`，把写死的 `export http_proxy=...` 删掉。

#### 2. 检查并清理 Git 代理残留（最高频暗坑）
```bash
git config --global --get http.proxy
git config --global --get https.proxy

# 发现端口已失效或改用 TUN 模式时，直接清除
git config --global --unset http.proxy
git config --global --unset https.proxy
```

#### 3. 检查 npm / yarn / pnpm 与 pip
```bash
# 查看 npm 代理设置
npm config get proxy
npm config get https-proxy

# 清除残留
npm config delete proxy
npm config delete https-proxy
```

如果使用 `pip`，检查环境变量及用户目录 `pip.ini`（Windows 在 `%APPDATA%\pip\pip.ini`，macOS/Linux 在 `~/.config/pip/pip.conf`）中是否写死了 `proxy = ...`。

#### 4. 检查 VS Code / Cursor 的独立代理设置
在 VS Code 或 Cursor 里按 `Ctrl + ,`（macOS 为 `Cmd + ,`），搜索 `http.proxy`。如果以前手动填过旧端口，把它清空，并将 `Http: Proxy Support` 保持为 `override` 或 `on`（开启 TUN 模式时留空即可）。

#### 5. Linux 桌面环境与 Docker Daemon 的独立代理规则
很多开发者在 Ubuntu / Fedora 桌面版或者开发机上装了代理客户端，发现图形界面开了代理，但 `apt update` 和 `docker pull` 依然卡死在连接超时：
- **GNOME 桌面环境查看与关闭系统代理**：
  ```bash
  gsettings get org.gnome.system.proxy mode
  # 若残留为 'manual' 或 'auto' 导致浏览器断网，执行以下重置为直连：
  gsettings set org.gnome.system.proxy mode 'none'
  ```
- **Docker Daemon 拉取镜像不吃普通用户环境变量**：`docker pull` 是由后台 `dockerd` 守护进程执行的，你在自己终端里 `export HTTPS_PROXY=...` 对 `dockerd` 毫无影响。需要给 systemd 写入独立的 drop-in 配置（`/etc/systemd/system/docker.service.d/http-proxy.conf`），写完后执行 `sudo systemctl daemon-reload && sudo systemctl restart docker` 才会生效；反过来，如果你停掉了代理客户端却忘了删这个文件，以后每次 `docker pull` 都会报连接拒绝，排障时务必顺手查一下 `systemctl show --property=Environment docker`。

### 主流代理客户端默认本地端口速查表

日常排障时，有一半的 `ERR_PROXY_CONNECTION_FAILED` 或终端连不上，都是因为用户换了新客户端，却还在用老记忆里的端口号（最经典的就是把 `7890` 和 `7897` 搞混）。对照下面这张表可以快速核对默认值：

| 常见客户端 | 默认混合/HTTP 端口 | 默认 SOCKS5 端口 | 常见系统代理配置陷阱 |
| :--- | :--- | :--- | :--- |
| **Clash Verge Rev** | `7897`（Mixed） | `7897`（Mixed） | 默认端口从老版 Clash 的 `7890` 改成了 `7897`，旧终端环境变量与 SwitchyOmega 极易写错 |
| **Mihomo Party / FlClash** | `7890`（Mixed） | `7890`（Mixed） | 支持开启系统代理守卫，与 Fiddler/Charles 共存前需先关守卫 |
| **v2rayN（Windows）** | `10809`（HTTP）/ `10808`（Mixed） | `10808` | 新版已逐步统一为单 Mixed 端口，升级大版本后注意检查底部状态栏实际显示端口 |
| **Hiddify / Karing** | `12334` / `3067`（视版本） | 同左（Mixed） | 默认更倾向推荐 TUN 模式，若切回系统代理需在顶部或设置页确认真实监听端口 |
| **Stash / Surge（macOS）** | `7890` / `6152` | `7891` / `6153` | macOS 切换有线扩展坞与 Wi-Fi 时，注意检查顶部菜单栏“设为系统代理”是否重新生效 |

如果你实在记不住端口，直接去客户端主界面或设置页看一眼「混合端口 / Mixed Port」后面的数字，再配合前面的 `Get-NetTCPConnection`（Windows）或 `lsof -iTCP -sTCP:LISTEN -P -n`（macOS/Linux）核实进程确实在监听，永远不会猜错。

---

### 第五步：修复开启系统代理后 `localhost`、内网 OA 或 NAS 打不开

开启系统代理后，如果访问本地开发服务 `http://localhost:3000`、`http://127.0.0.1:8000` 报错，或者访问路由器 `192.168.1.1`、公司内网域名 `*.corp.local` 变慢甚至超时，问题出在**系统代理绕过列表（System Proxy Bypass）**。

在代理客户端（Clash Verge Rev / Mihomo Party / v2rayN 等）的「设置 → 系统代理 → 代理绕过」中，确保填入标准且完整的内网绕过规则：

**Windows 标准绕过列表（用英文分号 `;` 分隔，末尾保留 `<local>`）：**
```text
localhost;127.*;10.*;172.16.*;172.17.*;172.18.*;172.19.*;172.20.*;172.21.*;172.22.*;172.23.*;172.24.*;172.25.*;172.26.*;172.27.*;172.28.*;172.29.*;172.30.*;172.31.*;192.168.*;*.local;*.lan;<local>
```

**macOS 标准绕过列表（每行一条或逗号分隔，视客户端 UI 而定）：**
```text
127.0.0.1
localhost
10.0.0.0/8
172.16.0.0/12
192.168.0.0/16
169.254.0.0/16
*.local
*.lan
```

**注意两个细节**：
1. Windows 里的 `<local>` 通配符非常有用，它代表“所有不包含点号 `.` 的短主机名”（比如公司内网的 `http://gitlab/`、`http://jenkins/`），加上它能免去逐个手填内网主机名的麻烦。
2. 改完绕过列表后，**必须把客户端的「系统代理」开关先关一次再开一次**，客户端才会把新的 `ProxyOverride` 重新写入注册表生效。

---

## 进阶排障：四个高频特殊环境的系统代理暗坑

日常家用电脑按上面五步就能搞定 95% 的问题，但在 Windows UWP 沙箱、公司办公电脑、校园网认证和局域网共享这四个场景里，系统代理有自己特有的脾气。

### 1. Windows UWP 应用（Microsoft Store / Xbox / 微软待办）开了系统代理却死活联网失败

很多 Windows 10/11 用户遇到过一件怪事：Chrome 能秒开外网，但一打开 Microsoft Store（微软应用商店）、Xbox App、微软天气或部分 Windows 内置应用，直接提示“检查你的网络连接”或者一直转圈。

根因不是代理节点坏了，而是 Windows 的 **AppContainer 沙箱隔离机制**：出于安全考虑，Windows 默认**禁止所有 UWP 现代应用连接本机回环地址（`127.0.0.1` / `localhost`）**。当你打开系统代理时，UWP 应用确实读取了注册表里的 `127.0.0.1:7897`，但它刚往 `127.0.0.1` 发包，就被操作系统内核一巴掌拍死了，于是彻底断网。

**解决方法（UWP 环回豁免 / Loopback Exemption）**：
- **图形化一键处理**：Clash Verge Rev、Mihomo Party、v2rayN 等主流 Windows 客户端都在「设置」或「工具」里内置了 **「UWP 应用联网限制解除（EnableLoopback）」** 工具。点开它，勾选 `Microsoft Store` 或需要联网的 UWP 应用（或全选），点击保存即可生效。
- **命令行查看已豁免列表**：在管理员权限 PowerShell 中可以查看当前哪些 UWP 已被放行回环访问：
  ```powershell
  CheckNetIsolation LoopbackExempt -s
  ```
- 如果你懒得逐个给 UWP 加白名单，或者经常装新商店应用，直接关闭系统代理并切换到 [TUN 模式](/help/tun/) 也能彻底绕开回环限制（因为 TUN 在虚拟网卡层接管流量，UWP 根本不知道本地代理端口的存在）。

### 2. 公司电脑「代理开关变灰」与校园网认证页弹不出来

- **公司域控电脑（GPO 组策略锁定）**：在不少大厂或国企办公电脑上，IT 部门会通过 Windows 组策略锁死网络代理设置，打开“设置 → 代理”会发现开关全是灰色的，甚至运行 `Set-ItemProperty` 修改 `HKCU` 注册表也被后台策略定时覆盖回原样。你可以在 PowerShell 检查策略路径是否存在限制：
  ```powershell
  Get-ItemProperty -Path "HKLM:\Software\Policies\Microsoft\Windows\CurrentVersion\Internet Settings" -ErrorAction SilentlyContinue
  ```
  遇到公司合规管控锁死系统代理时，不要去硬改系统策略（容易触发企业终端安全审计告警）；在允许使用个人浏览器的前提下，可以通过浏览器扩展（如 ZeroOmega）或 Firefox 的独立代理选项，只把当前浏览器窗口指向本地监听端口，不碰系统全局设置。
- **校园网 / 酒店 Wi-Fi 认证页（Captive Portal）打不开**：连上校园网或酒店无线后，本来应该自动弹出一个 `10.x.x.x` 或 `172.x.x.x` 的网页登录框，结果因为电脑开机自动开了系统代理，认证页直接报 `ERR_PROXY_CONNECTION_FAILED` 或死活刷不出来。原因在于未通过认证前外网压根不通，请求却被送进了代理端口。最稳妥的顺序永远是：**先关闭系统代理完成校园网/酒店认证，确认国内网页能打开后，再打开代理客户端**；同时把校园网认证服务器的 IP 或域名永久写进「代理绕过列表」。

### 3. 「系统代理守卫（System Proxy Guard）」与抓包软件的打架现场

Clash Verge Rev、Mihomo Party 等现代客户端都提供了一个叫 **「系统代理守卫（Guard）」** 的实用功能：每隔 10 秒到 30 秒自动检查一次操作系统的代理注册表，一旦发现被其他软件偷偷关掉了或端口被改了，就立刻强制写回 `127.0.0.1:7897`。

这在平时非常省心，但只要你一打开 **Fiddler、Charles、Whistle 或 Proxyman** 准备抓包调试接口，噩梦就开始了：抓包工具刚把系统代理改成 `127.0.0.1:8888`，过了 10 秒，系统代理守卫又把它强行改回 `127.0.0.1:7897`，你会发现抓包列表一会儿有数据、一会儿彻底空白，完全摸不着头脑。

**正确协作姿势**：准备做 HTTP 抓包调试前，先去代理客户端里**关闭「系统代理守卫」和「系统代理」**（保持内核在后台运行即可），让抓包工具独占系统代理，再在抓包工具的「Upstream Proxy / External Proxy」里填上 `127.0.0.1:7897`。这样浏览器流量会按 `浏览器 → 抓包工具 (8888) → 代理内核 (7897) → 海外节点` 的顺序干净流转，既能抓到明文包，又能正常访问海外接口。

### 4. 局域网共享代理（Allow LAN）与防火墙放行

有时候家里有 iPad、Nintendo Switch、PS5 或没装客户端的测试手机，想临时借用电脑的代理上网。在客户端里打开 **「允许局域网连接（Allow LAN）」** 后，客户端的监听地址会从 `127.0.0.1:7897` 变成 `0.0.0.0:7897`（监听所有网卡），同一 Wi-Fi 下的其他设备只要在 Wi-Fi 设置里把手动 HTTP 代理填成电脑的局域网 IP（例如 `192.168.1.105`）和端口 `7897` 就能立刻共用分流规则。

这里有两个实操红线必须牢记：
1. **Windows 防火墙默认拦截外部连入 7897 端口**：开了 Allow LAN 后，如果手机连不上电脑代理，90% 是 Windows Defender 防火墙拦住了入站连接。不要傻傻地把整个防火墙关掉，在管理员权限 PowerShell 里只给专用网络放行这一个端口即可：
   ```powershell
   New-NetFirewallRule -DisplayName "Allow Local Proxy LAN 7897" -Direction Inbound -Protocol TCP -LocalPort 7897 -Profile Private -Action Allow
   ```
2. **绝对不要在公用 Wi-Fi（咖啡馆、机场、酒店、公司大网）下开启 Allow LAN**：你在公共局域网把 `0.0.0.0:7897` 且无密码鉴权的代理端口暴露出去，同一网段里的任何陌生人扫一下端口就能直接白嫖你的代理流量，更严重的是对方拿你的出口去干违规操作，风控账全算在你头上。如果真要在多设备环境长期开启 Allow LAN，务必在内核配置里加上 `authentication` 用户名密码认证，或仅限家庭信任路由器的 `Private` 专用网络使用。

---

## 本地排障完没问题，为什么还是连不上网？区分“本地代理故障”与“上游线路故障”

很多人在遇到 `ERR_CONNECTION_CLOSED`、`ERR_TIMED_OUT` 或网页转圈时，总以为是自己电脑的系统代理坏了，反复重置注册表却毫无改善。

其实区分“本地系统代理出问题”还是“上游机场节点出问题”非常简单，看一眼 `Test-NetConnection 127.0.0.1 -Port 7897` 和客户端「连接/日志」面板就能一刀切开：

- **本地系统代理故障**：`127.0.0.1:7897` 根本连不上，客户端「连接」面板里完全看不到任何新请求进来，浏览器直接秒报 `ERR_PROXY_CONNECTION_FAILED`。
- **上游节点/线路故障**：客户端「连接」面板里能清楚看到请求进来了，也命中了正确的代理规则，但日志里报 `dial tcp ... i/o timeout`、`EOF`、`TLS handshake timeout`，或者国内直连秒开、只有海外网站打不开。这说明你电脑的系统代理完全正常，问题出在订阅过期、节点失联或晚高峰线路拥堵（此时应参考 [节点连接失败排查指南](/help/connection/)）。

如果你手里用的服务经常动不动全线断流、客户端版本老旧缺乏退出清理保护，与其每天修网络，不如直接换一套现代主流客户端（如 Clash Verge Rev / Mihomo Party / sing-box 系客户端）搭配线路稳定的底层订阅。结合本站 [机场综合排行](/airport/ranking/) 和 [品牌档案库](/brands/) 的 6 家上榜服务，你可以按自己的日常负载做个清晰匹配：

- **日常办公 + 长期稳定主力**：优先看 **光年梯**（优惠码 `GNT80`，89 元年付 / 18 元 120G）和 **极连云**（优惠码 `JLY888`，96 元年付 / 不限时 399 元 600G）。其中极连云的不限时大流量包（399 元 600G）非常适合作为主力订阅之外的长期备用源，主力节点万一遇到维护波动，切换过去立刻无缝续命。
- **晚高峰高频下载与海外流媒体**：可以重点测试 **快狸**（优惠码 `kl888`，15 元起 / 灵狸 35 元 250G）和 **速界**（优惠码 `sujie888`，15 元起 / 极速版 25 元 130G）。
- **轻中度月付试水或多线路互补**：**边缘节点**（优惠码 `xk808`，25 元 100G）和 **可信云**（优惠码 `kxy80`，15 元 60G / 25 元 150G）起步门槛低，适合先按月实测自己本地宽带的晚高峰连通表现。

---

## 浏览器常见代理类报错代码速查（别把不同报错混为一谈）

同样是浏览器打不开网页，Chrome 和 Edge 给出的英文报错码其实已经把故障定位精确到了具体的层级。看懂下面这四个高频报错码，能省掉一大半盲猜时间：

| 浏览器报错码 | 真正含义 | 故障出在哪一层 | 第一优先动作 |
| :--- | :--- | :--- | :--- |
| **`ERR_PROXY_CONNECTION_FAILED`** | 浏览器连不上系统代理指向的本地端口 | **本机层**：系统代理开关残留、客户端已退出、端口填错或内核崩溃 | 检查 `ProxyEnable` 是否残留为 `1`；验证本地监听端口是否存活 |
| **`ERR_TUNNEL_CONNECTION_FAILED`** | 浏览器连上了本地代理，但发起 HTTPS `CONNECT` 隧道建立失败 | **代理内核或上游节点层**：节点已挂、订阅过期、或本地规则触发回环 | 打开客户端连接面板看该请求命中了哪个节点，换节点或更新订阅 |
| **`ERR_CONNECTION_RESET`** | 连接建立后被中途强制重置（TCP RST） | **网络链路层**：明文特征触发干扰、节点端口异常或直连访问了受限站点 | 检查目标域名是否误走了 `DIRECT`；确认节点协议与客户端配置未损坏 |
| **`ERR_EMPTY_RESPONSE`** | 代理端口收到了请求，但服务端什么都没回就断开了 | **上游落地或目标站风控层**：落地节点过载、上游端口不匹配或抓包软件配置错误 | 检查是否混开了 Fiddler/Charles 等抓包工具；更换上游代理节点验证 |

---

## 四个最容易踩的常见误区

1. **误区一：关闭代理后断网，以为是网卡驱动或系统协议栈坏了，直接点“网络重置”甚至重装系统**
   真没必要。`ERR_PROXY_CONNECTION_FAILED` 只是注册表里 `ProxyEnable` 没改回 `0`，按上面的 PowerShell 命令 5 秒钟就能修好。点“网络重置”反而会把你保存的所有 Wi-Fi 密码、静态 IP 和虚拟网卡配置全部清空，纯属杀鸡用牛刀。
2. **误区二：点客户端窗口右上角的“×”就以为彻底退出代理了**
   Windows 和 macOS 上绝大多数代理客户端点“×”都只是**最小化到系统托盘/状态栏**，后台内核和系统代理开关依然在运行。要彻底退出并触发退出清理，必须在右下角系统托盘（或 macOS 顶部菜单栏）图标上右键选择「退出（Quit）」。
3. **误区三：电脑上装了三四个不同的代理软件，混着开、混着关**
   同时装了 Clash、v2rayN、Shadowrocket 类工具和免费 VPN 插件，每个软件都会去抢写同一份系统代理注册表，最后谁改了端口、谁残留了 PAC 你自己都理不清。一台主力电脑上保留**一个**维护活跃的现代客户端（例如 Clash Verge Rev 或 Hiddify/sing-box）就够了，不用的旧客户端彻底卸载。
4. **误区四：Windows 开了「快速启动（Fast Startup）」导致关机后代理残留**
   Windows 的快速启动本质上是半休眠，有时会导致后台常驻托盘程序没来得及走完完整的优雅退出流程就被挂起或强杀。如果你经常遇到“正常点关机，第二天开机依然系统代理残留”，可以在客户端里开启「系统代理守卫（System Proxy Guard）」配合「开机自启」，或者养成关机前手动关一次系统代理的习惯。

---

## 验证恢复与防复发检查清单

修复完成后，按下面 4 步做一遍闭环验证，确认隐患彻底清零：

1. **验证直连恢复**：完全退出代理客户端，确认系统代理开关为关闭状态（Windows `ProxyEnable = 0`，macOS `scutil --proxy` 全为 `0`），打开浏览器访问 `https://www.baidu.com` 与本地服务（若有），确认不再弹出 `ERR_PROXY_CONNECTION_FAILED`。也可以在终端执行 `curl.exe --noproxy "*" -I https://www.baidu.com` 对照验证物理链路本身完好无损。
2. **验证系统代理正常接管**：重新启动代理客户端并打开「系统代理」，在 PowerShell 验证 `ProxyEnable` 变为 `1` 且 `ProxyServer` 与客户端监听端口完全一致，同时 `Test-NetConnection 127.0.0.1 -Port <端口>` 返回 `True`。如果需要用命令行模拟走系统代理端口做连通性测试，执行 `curl.exe -I -x http://127.0.0.1:7897 https://www.google.com` 观察是否正常返回 `HTTP/2 200`（端口按实际修改）。
3. **验证内网与本地绕过**：在开着系统代理的状态下访问路由器管理页（如 `http://192.168.1.1`）或本地开发端口，确认正常秒开且不会出现在代理客户端的海外出站连接里。
4. **演练一次正常退出**：右键托盘图标点击「退出」，再查一次系统代理开关是否自动恢复为关闭。只要这一步自动归零成功，以后正常使用时基本就不会再被“关机断网”折磨了。如果你发现某款老旧客户端即使正常退出也经常忘记重置注册表，干脆把前面那三行 PowerShell 清理命令保存成桌面上的 `reset-proxy.ps1` 应急脚本，真遇上系统代理卡死时右键运行一下，三秒恢复全网直连。
