---
title: "TUN 模式原理、开启方法与常见故障排查"
description: "深度解析代理客户端 TUN 虚拟网卡模式的工作原理（路由表接管、协议栈差异与 DNS 劫持）、Windows/macOS/Linux 正确开启条件，以及开启 TUN 后全网断连、局域网不通、WSL2/Docker 断网、与 Tailscale/VPN 冲突及 MTU 调优的实战排查方案。"
section: "help"
categoryLabel: "故障诊断"
contentType: "故障解决"
directAnswer: "TUN 模式通过在操作系统中创建一块虚拟三层网卡并写入高优先级路由，把本机所有应用的 TCP/UDP/ICMP 流量（包括命令行终端、IDE、UWP 应用、联机游戏和无视系统代理的桌面软件）统一拉进代理内核按规则分流。开启 TUN 必须具备管理员/Root 权限或安装 Service Mode 系统服务；开启后若出现全网断连、局域网设备不通或与 WSL2/Tailscale 冲突，重点按顺序排查路由回环（auto-detect-interface）、DNS 劫持（dns-hijack）、wintun 驱动拦截、私有网段路由排除以及虚拟网卡协议栈选择。"
keywords:
  - "TUN 模式"
  - "TUN 虚拟网卡"
  - "Service Mode 服务模式"
  - "开启 TUN 断网"
  - "TUN WSL2 冲突"
  - "wintun"
  - "TUN Tailscale 共存"
  - "gvisor mixed system"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "25 分钟"
manualCode: "ERR-06"
featured: false
order: 46
draft: false
schemaType: "HowTo"
faqs:
  - q: "为什么开启 TUN 模式时按钮是灰的、点完自动弹回关闭，或者报错 permission denied？"
    a: "创建虚拟三层网卡和修改操作系统路由表属于内核级特权操作，普通用户权限无权执行。在 Windows 上应在客户端设置页安装并启动 Service Mode（系统服务模式），或者彻底退出后右键「以管理员身份运行」；在 macOS 上需按提示输入开机密码完成内核提权（setuid）或批准系统的 Network Extension（VPN 配置）授权；在 Linux 上则需给内核二进制授予 CAP_NET_ADMIN 权限或通过 systemd 服务运行。"
  - q: "开启 TUN 模式后，还需要同时打开「系统代理」吗？"
    a: "不需要，而且强烈建议关掉系统代理，只单开 TUN。TUN 模式已经在网络层接管了本机几乎所有出站流量，同时打开系统代理只会让浏览器多绕一层本地 HTTP 代理转发，毫无加速效果，反而增加排错复杂度，还保留了异常关机后系统代理残留导致断网的隐患。"
  - q: "开启 TUN 后，为什么局域网里的 NAS、打印机、群晖或路由器后台突然打不开了？"
    a: "这是路由表或 FakeIP 拦截了内网流量所致。检查三处：一是在 TUN 配置的路由排除地址（route-exclude-address）中放行 192.168.0.0/16、10.0.0.0/8、172.16.0.0/12 等私有网段；二是在 DNS 的 fake-ip-filter 中加入 *.local、*.lan 等内网域名后缀；三是确保分流规则最顶部存在私有 IP 直连规则。"
  - q: "Windows 开启 TUN 模式后，WSL2 或 Docker 容器立刻断网怎么办？"
    a: "WSL2 默认使用 NAT 虚拟交换机与宿主机通信，TUN 接管宿主机默认路由后会打断 NAT 转发和虚拟 DNS 代理。在 Windows 11 22H2 及以上版本，最彻底的解法是在用户目录的 .wslconfig 文件中配置 networkingMode=mirrored、dnsTunneling=true 与 autoProxy=true 并执行 wsl --shutdown 重启，让 WSL2 直接共享宿主机网络栈与 TUN 路由。"
  - q: "开启 TUN 模式和 Tailscale / ZeroTier / 公司 VPN 能不能同时用？"
    a: "可以并存，但必须划清路由边界。Tailscale 和 ZeroTier 默认使用 100.64.0.0/10（CGNAT）等专用内网段，需把该网段加入代理 TUN 的路由排除列表，并将 *.ts.net 加入 fake-ip-filter 与直连规则，同时关闭 Tailscale 的 Exit Node。若遇到强制接管全局默认路由的公司 SSL VPN，建议办公连 VPN 时临时关闭代理 TUN，改用浏览器局部代理。"
  - q: "TUN 模式里的 system、gvisor、mixed 三种协议栈怎么选？"
    a: "system 复用操作系统原生协议栈，吞吐最高但偶发被部分杀软防火墙拦截；gvisor 纯用户态实现，兼容性最好、极少冲突但满速下载时 CPU 占用稍高；mixed 是 TCP 走 system、UDP 走 gvisor 的折中方案，也是目前 Windows 和 macOS 最稳妥的默认推荐。遇到奇怪的网页半加载、应用卡死或蓝屏冲突时，直接切到 gvisor 测试往往立竿见影。"
sources:
  - label: "Mihomo (Clash.Meta) TUN 入站与路由配置文档"
    type: "官方资料"
    note: "涵盖 stack（system/gvisor/mixed）、auto-route、auto-detect-interface、route-exclude-address 与 dns-hijack 参数"
  - label: "sing-box TUN Inbound 与路由排除规范"
    type: "官方资料"
    note: "说明 route_exclude_address、strict_route、MTU 设置与多平台权限要求"
  - label: "Microsoft WSL2 Mirrored Networking 技术文档"
    type: "官方资料"
    note: "说明 Windows 11 镜像网络模式对宿主机 VPN/TUN 虚拟网卡兼容性的改进"
  - label: "TiziHelp Windows/macOS TUN 模式排错实测"
    type: "本站独立测试"
    note: "复现 wintun 驱动拦截、路由回环、WSL2 镜像模式及与 Tailscale 并存场景"
relatedUrls:
  - title: "系统代理原理、与 TUN 模式区别及断网修复"
    url: "/help/system-proxy/"
  - title: "DNS 异常、污染与 FakeIP 冲突修复指南"
    url: "/help/dns/"
  - title: "节点全部超时 Timeout / -1ms 排查指南"
    url: "/help/timeout/"
  - title: "节点连接失败排查指南"
    url: "/help/connection/"
  - title: "机场综合排行与选型参考"
    url: "/airport/ranking/"
targetUrl: "/help/tun/"
---

## 底层原理：TUN 模式到底是怎么把所有流量接管进来的？

很多人在用了 [系统代理](/help/system-proxy/) 一段时间后，迟早会碰壁：浏览器能上外网，但终端里跑 `git clone`、`curl`、`pip`、`claude` CLI、Docker 拉镜像、Steam 联机或者 Windows UWP 应用死活不走代理。原因在于系统代理只是一个应用层（L7）的“温和建议”，程序不读它，你就拿它没办法。

**TUN 模式**换了一套完全不同的底层打法——它直接下沉到**操作系统网络层（L3）**，用“造一块虚拟网卡 + 改系统路由表”的方式把所有出站 IP 数据包一网打尽。整个数据包的真实流转路径如下：

```text
[任意本机进程: 浏览器 / git / Python / 游戏 / UWP]
                     │
                     ▼  (发出标准 TCP / UDP / ICMP IP 包)
         [操作系统内核路由表]
   ├── 目标是局域网/排除网段 ─────────► 物理网卡 (Wi-Fi / 有线) 直出
   └── 其他全部流量 (命中高优先级路由) ─► [TUN 虚拟网卡: Meta / sing-tun / utun]
                                                 │
                                                 ▼
                                [代理内核用户态协议栈: system / gvisor / mixed]
                                                 │
                                  ├── 53 端口 DNS 请求 ──► DNS 模块 (FakeIP / 加密 DNS)
                                  └── 业务 TCP/UDP 流 ──► 规则引擎 (Rule Matching)
                                                            ├── DIRECT ──► 绑定物理网卡直连出去
                                                            └── PROXY  ──► 加密封装 ──► 绑定物理网卡发往机场节点
```

看懂这张图，你就瞬间抓住了 TUN 模式几乎所有故障的命门：

1. **为什么不用删掉你原来的默认路由，TUN 就能抢到全部流量？**
   现代代理内核（Mihomo、sing-box）开启 `auto-route` 后，通常不是粗暴删掉你原本物理网卡的 `0.0.0.0/0` 默认路由，而是向系统路由表插入两条更精细的路由 `0.0.0.0/1` 和 `128.0.0.0/1`（或者一条跃点数 Metric 更低的默认路由），指向 TUN 虚拟网卡。根据 IP 路由的“最长前缀匹配”原则，任何公网 IP 都会优先命中这两条路由并拐进虚拟网卡；一旦你关闭 TUN，这两条虚拟路由随网卡销毁，原本的物理网卡路由完好无损。
2. **为什么一定要有 `auto-detect-interface`（自动探测物理出口网卡）？**
   试想一下：代理内核把你的流量加密后，需要发往海外机场服务器的 IP。如果内核发出去的这个加密包又被操作系统送回了 TUN 虚拟网卡，就会形成死循环——**路由回环（Routing Loop）**，结果就是一开 TUN 瞬间全网断连、测速全红 `-1ms`。`auto-detect-interface: true` 的作用就是让代理内核自动识别本机真正的物理上网网卡（Wi-Fi 或有线网），强制把内核发往外部和直连的包直接绑定到物理网卡送出去，彻底绕开虚拟网卡。
3. **为什么开 TUN 必须同时开启内核 DNS 和 `dns-hijack`？**
   系统代理工作在应用层，浏览器发给代理端口的 HTTP 请求里直接带着明文域名（例如 `CONNECT claude.ai:443`）；而 TUN 工作在 IP 层，收到的是已经被系统解析成目标 IP 的数据包。如果不靠内核 DNS（配合 FakeIP 或 Redir-Host）和 `dns-hijack: ["any:53"]` 把系统发往 53 端口的 DNS 查询截获下来，代理内核就拿不到原始域名，所有基于域名的分流规则（AI 规则、流媒体规则、国内外域名分流）都会大面积失效，甚至在本地 DNS 污染下直接把海外站点解析到错误 IP。

---

## 症状快速定位：六类 TUN 高频故障对照表

遇到 TUN 异常不要盲目重装客户端，先对照现象锁定根因：

| 故障现象 | 核心根因指向 | 第一优先排查点 |
| :--- | :--- | :--- |
| **TUN 开关呈灰色、点开立刻弹回，或日志报 `permission denied`** | 缺少管理员/Root 提权，或 Service Mode 未运行 | 安装并启动 Windows Service Mode / 完成 macOS 内核授权 |
| **一开 TUN 全网断连，国内国外都打不开，节点测速全红 `-1ms`** | 路由回环、网卡绑定写死失效、`dns-hijack` 缺失或 `wintun` 被杀软拦截 | 检查 `auto-detect-interface`、清理写死的 `interface-name`、核查杀软隔离区 |
| **外网正常，但 NAS、打印机、局域网 SSH、路由器后台 `192.168.x.x` 不通** | 私有网段未从 TUN 路由排除，或 FakeIP 拦截了 `*.local` 内网域名 | 检查 `route-exclude-address`、`fake-ip-filter` 与顶部内网直连规则 |
| **宿主机联网正常，但 WSL2、Docker 容器、虚拟机一开 TUN 就断网** | TUN 破坏了宿主机 NAT 虚拟交换机转发与默认路由优先级 | Windows 11 启用 WSL2 `mirrored` 镜像网络，或排除容器虚拟子网 |
| **同时开了 Tailscale / ZeroTier / WARP / 公司 VPN 后两边一起断网** | 多块虚拟网卡争抢默认路由或 CGNAT 网段被代理劫持 | 排除 `100.64.0.0/10` 网段、放行 `*.ts.net`、关闭多余 Exit Node |
| **能连通但网页经常半加载、大文件上传掉速、游戏/语音频繁断流** | TUN 协议栈（`system`/`gvisor`/`mixed`）兼容性问题或 MTU 过大触发分片丢包 | 切换 `gvisor` 或 `mixed` 栈，并将 TUN MTU 调至 `1400` 或 `1280` 测试 |

---

## 第一步：多平台正确开启 TUN 模式的条件与验证

不同操作系统对虚拟网卡的权限管控机制完全不同，先把地基打稳：

### 1. Windows 10 / 11（推荐 Service Mode 服务模式）
- **标准开启流程**：在 Clash Verge Rev、Mihomo Party、FlClash 等客户端的「设置」里找到 **服务模式（Service Mode）**，点击「安装」。系统弹出 UAC 管理员提权弹窗时点击「是」。等服务状态图标变绿（显示已安装/运行中）后，再打开 **TUN 模式** 开关，并顺手**关闭「系统代理」**。
- **为什么推荐服务模式而不是每次右键管理员运行？** 以管理员身份启动 GUI 客户端后，你从桌面拖拽文件进客户端、或者浏览器唤起协议有时会受 UAC 权限隔离影响，且每次开机自启都会弹 UAC 确认框；而 Service Mode 把提权动作下沉到独立的 Windows 系统后台服务里，主界面依然以普通用户权限运行，既安全又能无缝开机自启。另外，如果你有多人共用一台 Windows 电脑、切换不同本地账户登录时，服务模式还能保证虚拟网卡权限统一受系统级服务托管，不会出现切换账号后普通用户打不开 TUN 或残留旧进程互相占用端口的尴尬情况。
- **Service Mode 安装失败或启动报错的排障**：如果点击安装服务模式时弹窗失败、或者服务状态一直灰着起不来，按下面三步排查：
  1. 先用管理员 PowerShell 检查服务到底有没有注册成功、当前处于什么状态（常见服务名为 `clash_verge_service`、`mihomo-party-service` 等）：
     ```powershell
     Get-Service | Where-Object { $_.Name -match "clash|mihomo|sing|verge" } | Format-Table Name, Status, StartType
     ```
  2. 如果客户端装在带中文字符或空格的非标准路径（例如桌面中文文件夹），部分版本的服务安装脚本可能出现路径解析异常；把客户端重新安装到纯英文路径（如 `C:\Tools\ClashVerge`）往往直接解决。
  3. 如果你以前装过旧版 Clash for Windows 的服务模式没有彻底卸载，残留服务会和新款客户端抢占本地 IPC 通信管道或监听端口。先在旧客户端里卸载服务，或在管理员命令行里用 `sc.exe delete <旧服务名>` 清理干净，再重新安装当前客户端的 Service Mode。
- **命令行检查虚拟网卡与路由是否生效**：在 PowerShell 运行：
  ```powershell
  # 查看虚拟网卡是否生成并处于 Up 状态（常见名包含 Meta / Mihomo / sing-tun / Clash）
  Get-NetAdapter | Where-Object { $_.InterfaceDescription -match "Wintun" -or $_.Name -match "Meta|Mihomo|sing|Clash" } |
    Select-Object Name, InterfaceDescription, Status, InterfaceIndex

  # 查看路由表中是否已写入指向 TUN 网卡的高优先级路由（关注 0.0.0.0/0、0.0.0.0/1、128.0.0.0/1）
  Get-NetRoute -AddressFamily IPv4 | Where-Object { $_.DestinationPrefix -in @("0.0.0.0/0", "0.0.0.0/1", "128.0.0.0/1") } |
    Sort-Object RouteMetric | Select-Object DestinationPrefix, NextHop, InterfaceAlias, RouteMetric
  ```

### 2. macOS（Apple Silicon / Intel）
- **基于 Mihomo 的开源 GUI（Clash Verge Rev / Mihomo Party）**：首次开启 TUN 前，需要在设置里点击「授权内核（Grant Core Permission）」，输入你的 macOS 开机密码。底层实际执行的是给内核二进制赋予 `root` 属主和 `setuid` 位权限，授权成功后开启 TUN 即可在后台创建 `utun` 设备。
- **App Store 系客户端（sing-box SFM / Shadowrocket / Stash / Surge）**：走苹果官方的 **Network Extension（PacketTunnelProvider）** 沙箱机制。首次开启时系统会弹窗提示“是否允许添加 VPN 配置”，点击「允许」并输入指纹/密码即可，无需手动折腾 `setuid`。
- **终端检查 `utun` 网卡与默认路由**：
  ```bash
  # 查找带有 198.18.x.x 或 172.19.x.x 地址的代理 utun 接口
  ifconfig | grep -E "^utun|inet " | grep -B 1 -E "198\.18\.|172\.19\."

  # 查看当前 IPv4 路由表前 20 行
  netstat -rn -f inet | head -n 20
  ```

### 3. Linux 桌面与无头服务器
Linux 上如果不想直接用 `sudo` 裸跑整个代理客户端，最规范的做法是给内核二进制文件授予最小必要的网络管理能力（Capabilities），然后以普通用户运行：

```bash
# 为 sing-box 或 mihomo 二进制授予创建 TUN 和绑定低端口的能力
sudo setcap cap_net_admin,cap_net_bind_service=+ep /usr/local/bin/sing-box

# 确认系统存在 /dev/net/tun 设备节点
ls -l /dev/net/tun

# 开启 TUN 后查看路由表确认接管状态
ip route show table main
```

如果 Linux 上依然报 `operation not permitted` 或无法创建接口，优先排查三件事：第一，容器或精简版 VPS（如部分 OpenVZ 架构）可能压根没挂载 `/dev/net/tun` 内核模块，需执行 `modprobe tun` 确认；第二，如果用 systemd 托管运行，检查 `.service` 文件里是否开启了过于严格的沙箱限制（如 `PrivateNetwork=true` 或未加 `AmbientCapabilities=CAP_NET_ADMIN`）；第三，Ubuntu/Debian 若同时运行了 `systemd-resolved`，注意 `127.0.0.53:53` 本地存根解析器是否与代理内核的 DNS 监听端口冲突，避免形成本地 DNS 死循环。

---

## 第二步：五大高频故障的分步排查与实战配置

### 故障一：一开 TUN 就全网断连、测速全红 `-1ms`

这是新手踩得最多、也最容易让人慌神的问题。90% 以上逃不出下面三个原因：

1. **检查 `auto-detect-interface` 与写死的 `interface-name`**
   很多老配置文件里硬编码了一行 `interface-name: "WLAN"` 或 `interface-name: "以太网"`。只要你换了网络接口（比如插了网线、换了 USB 网卡或者重装了系统网卡改名），代理内核就找不到物理出口，瞬间形成路由黑洞。**删掉顶层写死的 `interface-name`，统一改为 `auto-detect-interface: true`**。
2. **核对完整且正确的 TUN + DNS 配置**
   TUN 模式高度依赖内置 DNS 劫持。如果配置里只开了 `tun.enable: true`，却把 `dns.enable` 设成了 `false`，或者漏写了 `dns-hijack`，系统域名解析会直接瘫痪。下面是经过大量环境验证的 **Mihomo 标准 TUN 模板**：
   ```yaml
   dns:
     enable: true
     listen: 0.0.0.0:1053
     ipv6: false
     enhanced-mode: fake-ip
     fake-ip-range: 198.18.0.1/16
     fake-ip-filter:
       - "*.lan"
       - "*.local"
       - "*.home.arpa"
       - "time.*.com"
       - "ntp.*.com"
       - "+.stun.*.*"
       - "+.msftconnecttest.com"
       - "+.msftncsi.com"
     default-nameserver:
       - 223.5.5.5
       - 119.29.29.29
     nameserver:
       - https://dns.alidns.com/dns-query
       - https://doh.pub/dns-query

   tun:
     enable: true
     stack: mixed                 # 默认首选 mixed；兼容性异常时改 gvisor
     dns-hijack:
       - "any:53"
       - "tcp://any:53"
     auto-route: true
     auto-detect-interface: true
     strict-route: true           # 若导致多网卡/虚拟机异常，可先改为 false 测试
     mtu: 1500
     route-exclude-address:
       - 192.168.0.0/16
       - 10.0.0.0/8
       - 172.16.0.0/12
       - 169.254.0.0/16
       - 100.64.0.0/10            # 为 Tailscale/CGNAT 预留排除
   ```
   对应 **sing-box** 的标准 TUN 入站与路由核心片段：
   ```json
   {
     "inbounds": [
       {
         "type": "tun",
         "tag": "tun-in",
         "address": ["172.19.0.1/30"],
         "mtu": 1500,
         "auto_route": true,
         "strict_route": true,
         "stack": "mixed",
         "route_exclude_address": [
           "192.168.0.0/16",
           "10.0.0.0/8",
           "172.16.0.0/12",
           "169.254.0.0/16",
           "100.64.0.0/10"
         ]
       }
     ],
     "route": {
       "auto_detect_interface": true,
       "rules": [
         { "protocol": "dns", "action": "hijack-dns" }
       ]
     }
   }
   ```
3. **排查 Windows 杀毒软件与防火墙拦截 `wintun.dll`**
   在 Windows 上，TUN 依赖 WireGuard 开源团队维护的 `wintun.dll` 驱动。360、火绒、腾讯电脑管家或部分企业终端安全软件偶尔会误报隔离 `wintun.dll`，或者阻止内核进程（`mihomo.exe` / `sing-box.exe`）访问网络。打开设备管理器 →「网络适配器」，如果开启 TUN 后压根没看到 Wintun 虚拟网卡，立刻去安全软件隔离区把客户端安装目录加入白名单，并确认 Windows Defender 防火墙同时勾选允许内核程序通过「专用」和「公用」网络。

---

### 故障二：外网正常，但局域网 NAS、打印机、AirDrop 或内网 SSH 不通

开了 TUN 以后，发现访问 `192.168.1.1`（路由器）、`192.168.1.200:5000`（群晖 NAS）、局域网 SMB 共享盘或者公司内网 GitLab 全部超时，按下面三步精准放行：

1. **在路由表层面彻底排除私有网段**：确保上面配置里的 `route-exclude-address` 包含了 `192.168.0.0/16`、`10.0.0.0/8`、`172.16.0.0/12`、`169.254.0.0/16`（以及局域网 IPv6 链路本地地址 `fe80::/10`、`fc00::/7`）。这样内核压根不把局域网流量拉进 TUN，直接走物理网卡二层交换，既不会断连也不会白白消耗 CPU。
2. **用 `fake-ip-filter` 保护内网域名与 mDNS**：如果你平时是通过 `nas.local`、`printer.lan` 或公司内网域名 `git.corp.internal` 访问设备，一定要把这些后缀写进 `fake-ip-filter`。否则客户端会给它们返回一个 `198.18.x.x` 假地址，导致局域网协议（尤其是 SMB、SSH 指纹校验、Apple AirDrop/Bonjour 发现）彻底错乱。
3. **规则顶部加内网直连兜底**：在 `rules` 最顶部保留 `IP-CIDR,192.168.0.0/16,DIRECT,no-resolve`、`IP-CIDR,10.0.0.0/8,DIRECT,no-resolve`、`IP-CIDR,172.16.0.0/12,DIRECT,no-resolve`，形成双保险。

---

### 故障三：Windows 开启 TUN 后，WSL2、Docker Desktop 或虚拟机断网

这是 Windows 开发者踩坑率第一名的问题。WSL2 在传统的 NAT 模式下，会通过一块名为 `vEthernet (WSL)` 的虚拟交换机借道宿主机上网，并把自己的 `/etc/resolv.conf` 指向宿主机的虚拟网关 IP。一旦代理客户端开启 TUN（尤其是启用了 `strict-route`），宿主机路由表改变，WSL2 发来的 NAT 包和 DNS 查询被截断或扔进了错误接口，WSL2 里的 `apt update`、`git pull` 和 Docker 里的容器瞬间全部超时。

- **终极推荐方案（Windows 11 22H2 及以上版本）**：启用微软官方的 **Mirrored（镜像）网络模式**。
  在用户目录 `C:\Users\<你的用户名>\.wslconfig` 中新建或编辑写入以下内容：
  ```ini
  [wsl2]
  networkingMode=mirrored
  dnsTunneling=true
  autoProxy=true
  ```
  保存后在 PowerShell 执行：
  ```powershell
  wsl --shutdown
  ```
  重新打开 Ubuntu/Debian 终端。镜像模式下，WSL2 直接与 Windows 宿主机共享同一套网络接口和 TUN 路由表，不仅不再断网，还能自动享受宿主机的全部代理分流规则，连 `localhost` 双向互访也一步打通。
- **Windows 10 或无法开启镜像模式时的兼容方案**：
  1. 在客户端 TUN 配置中，把 `strict-route` 设为 `false`，并在 `route-exclude-address` 中补充排除 WSL/Docker 使用的私有子网（通常落在 `172.16.0.0/12` 内，已包含在标准排除列表中）。
  2. 在管理员 PowerShell 中放行 WSL 虚拟网卡访问宿主机的防火墙规则：
     ```powershell
     New-NetFirewallRule -DisplayName "Allow WSL2 to Host" -Direction Inbound -InterfaceAlias "vEthernet (WSL*)" -Action Allow
     ```

---

### 故障四：与 Tailscale、ZeroTier、Cloudflare WARP 或公司 VPN 冲突

很多运维和开发者同时跑着两三套虚拟网络：一边用代理 TUN 出海，一边用 Tailscale/ZeroTier 连家里的 NAS 或公司内网服务器。只要两套工具同时运行，最常见的问题就是“开了代理，Tailscale 掉线；开了 Tailscale，代理没网”。

**无冲突共存的工程规范**：
1. **给 Tailscale / ZeroTier 划出专属免死金牌网段**：
   - Tailscale 默认分配的虚拟内网地址都在 CGNAT 段 **`100.64.0.0/10`** 内。务必把 `100.64.0.0/10` 写进代理客户端的 `route-exclude-address`，并在分流规则顶部加一条 `IP-CIDR,100.64.0.0/10,DIRECT,no-resolve`。
   - 如果开启了 Tailscale MagicDNS，把 `*.ts.net` 和 `*.tailscale.com` 加入 `fake-ip-filter` 与直连规则；ZeroTier 则按你在控制台自定义的虚拟网段（如 `10.147.0.0/16`）同样做路由排除。
2. **禁止两套工具同时接管默认路由（`0.0.0.0/0`）**：
   - 使用 Tailscale 时，**不要勾选 Exit Node（出口节点）**，只让它负责点对点组网路由；代理 TUN 负责公网默认路由。各管各的网段，路由表永远清清爽爽。
   - **Cloudflare WARP / WireGuard 全局客户端 / 强制全局的公司 SSL VPN（如 Cisco AnyConnect、FortiClient、深信服 EasyConnect）**：这类软件通常会强行接管全局默认路由甚至修改系统 DNS，和代理 TUN 天生互斥。不要硬让它们同时开虚拟网卡——需要连公司内网 VPN 时，先关掉代理客户端的 TUN 模式；如果只是临时查海外资料，改用浏览器独立扩展指向本地代理端口，等退出公司 VPN 后再开回 TUN。

---

### 故障五：开 TUN 后特定应用卡死、大文件上传掉速、游戏掉线（协议栈与 MTU 调优）

如果你发现网页能打开，但下载大文件跑不满带宽、某些桌面软件突然卡死无响应，或者语音/联机游戏频繁丢包，重点调两个底层参数：

1. **切换 TUN 协议栈（`stack`）**：
   - **`system` 栈**：直接借用操作系统自带的高性能 TCP/IP 协议栈处理流量，吞吐上限高、CPU 占用最低。但在装了深度包检测杀软、某些企业安全代理或特定网卡驱动的 Windows 机器上，偶发被拦截导致连接卡死或极少数情况下引发系统网络异常。
   - **`gvisor` 栈**：由代理内核在用户态用 Google 开源的 netstack 完整模拟一套 TCP/IP 协议栈，完全绕开操作系统内核态网络过滤器的干扰，**兼容性最好、最不容易冲突**；缺点是在千兆满速下载或高并发 BT 场景下 CPU 占用比 `system` 略高。
   - **`mixed` 栈（推荐默认）**：TCP 走 `system` 保证大流量吞吐，UDP 走 `gvisor` 规避操作系统对虚拟网卡 UDP NAT 处理的怪癖。实操中如果遇到奇怪的断流或卡顿，直接把 `mixed` 改成 `gvisor` 重启内核，往往立刻药到病除。
2. **调整虚拟网卡 MTU（最大传输单元）**：
   很多客户端默认把 TUN 的 MTU 设成 `9000`（巨型帧，利于本机内核拷贝性能）或 `1500`。但在经过 PPPoE 拨号（实际物理 MTU 为 `1492`）、多层封装或某些老旧企业路由器时，如果路径 PMTU 发现（PMTUD）被防火墙把 ICMP 拦掉了，就会出现**“小包 Ping 得通、网页标题刷得出来，但一传大文件或加载大图就彻底卡死（MTU 黑洞）”**。把 TUN 的 `mtu` 手动降为 `1400` 或 `1280` 测试，如果卡顿瞬间消失，就是典型的 MTU 分片黑洞。

---

## 第三步：四个高阶 TUN 暗坑与急救命令

把上面五个常规故障扫清后，长期把 TUN 当日常主力环境的人，大概率还会遇到下面四个更隐蔽的工程问题。提前掌握它们的底层逻辑，能省掉好几个小时的瞎摸索。

### 1. Windows 右下角变成「小地球（无 Internet 访问）」，导致 OneDrive / Office / Teams 拒绝联网

这是 Windows 上开 TUN + FakeIP 最经典的诡异现象：Chrome、终端明明都能飞快上网，但任务栏右下角的网络图标却显示一个断网的小地球，紧接着 OneDrive 暂停同步、Microsoft Teams 提示离线、Word/Excel 无法激活登录。

背后触发的是 Windows 的 **NCSI（Network Connectivity Status Indicator，网络连接状态指示器）** 探活机制。系统会定时请求微软的探活域名（`www.msftconnecttest.com/connecttest.txt` 和 `dns.msftncsi.com`），并校对 DNS 解析结果与 HTTP 返回体。一旦这些探活域名被 FakeIP 拦下来返回了一个 `198.18.x.x` 假地址，或者被代理路由到异常节点，Windows 就会误判“当前电脑没有接入互联网”，进而通知所有依赖系统网络状态 API 的微软应用集体进入离线模式。

**彻底根治方法**：
1. 在 DNS 的 `fake-ip-filter` 中明确加入 `+.msftconnecttest.com` 和 `+.msftncsi.com`（前文标准模板已包含）。
2. 在分流规则顶部为这两条探活域名配置 `DIRECT` 直连：
   ```yaml
   - DOMAIN-SUFFIX,msftconnecttest.com,DIRECT
   - DOMAIN-SUFFIX,msftncsi.com,DIRECT
   ```
3. 重启内核后，在管理员 PowerShell 中刷新一次 DNS 缓存（`ipconfig /flushdns`），右下角网络图标通常在十秒内就会变回正常的联网状态。

### 2. 关闭 TUN 或客户端崩溃后，物理网卡 DNS 锁死在 `198.18.0.2` 导致全网断连

很多人知道系统代理崩溃会残留 `ProxyEnable`，却不知道 **TUN 模式在异常崩溃（比如蓝屏、强杀 `mihomo.exe` 或 `sing-box.exe` 进程、直接断电）后，同样可能留下残局**：部分客户端在启动 TUN 时，为了强制接管系统查询，会把你的物理网卡（WLAN / 以太网）的首选 DNS 服务器修改为虚拟地址（如 `198.18.0.2`、`172.19.0.2` 或 `127.0.0.1`）。客户端正常退出时会自动还原为 DHCP 自动获取；可一旦非正常强退，网卡 DNS 就被死死钉在了那个没人应答的假地址上，表现为**关了代理后能 `ping 223.5.5.5`，但任何网页全部提示 `DNS_PROBE_FINISHED_BAD_CONFIG` 或找不到服务器**。

**秒级急救恢复命令**：
- **Windows（管理员 PowerShell）**：
  ```powershell
  # 先查出当前联网的物理网卡名（如 "WLAN" 或 "以太网"）和它当前的 DNS 配置
  Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object { $_.ServerAddresses.Count -gt 0 }

  # 把对应网卡的 DNS 一键还原为 DHCP 自动获取（将 "WLAN" 替换为你的实际网卡名）
  Set-DnsClientServerAddress -InterfaceAlias "WLAN" -ResetServerAddresses
  ipconfig /flushdns
  ```
- **macOS（终端）**：
  ```bash
  # 查看当前 Wi-Fi 的 DNS 服务器是否残留了 198.18.0.2 或 127.0.0.1
  networksetup -getdnsservers "Wi-Fi"

  # 还原为 DHCP 自动分配
  networksetup -setdnsservers "Wi-Fi" Empty
  sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder
  ```

### 3. 按进程精细分流与排除（BT/PT、网盘与大型游戏防拖垮 CPU）

TUN 的威力在于“全盘接管”，但这把双刃剑也有副作用：当你用 qBittorrent 下 BT、用百度网盘/阿里云盘拉几十 G 大文件，或者在 Steam 满速下载 100GB 的 3A 游戏时，哪怕这些流量在规则里命中了 `DIRECT` 不走海外节点、不扣机场流量，所有数据包依然要钻进 Wintun/utun 虚拟网卡，经过用户态协议栈拆包、查规则表、再重新发回物理网卡。在千兆宽带下，跑满 100 MB/s 下载时代理内核的 CPU 占用可能直接冲上 20%–40%，笔记本风扇狂转，甚至拖慢同时在跑的视频会议。

**工程最佳实践——把大流量已知直连软件按进程放行**：
- 在 Mihomo 的 `rules` 最顶部按进程名直接直连，避免反复走复杂域名/IP 规则集匹配：
  ```yaml
  rules:
    - PROCESS-NAME,qbittorrent.exe,DIRECT
    - PROCESS-NAME,BaiduNetdisk.exe,DIRECT
    - PROCESS-NAME,aDrive.exe,DIRECT
    - PROCESS-NAME,Thunder.exe,DIRECT
  ```
- 如果你想让某个下载工具连虚拟网卡都不进（零内核开销），在 Windows/Linux 客户端的 TUN 高级配置里可以利用 `exclude-process` / 规则排除（Android 端则通过 `exclude-package` 跳过国内大流量 App 包名）；如果只是临时挂机下几百 G 的大文件，最干脆的做法是顺手关掉 TUN 切回单系统代理，下完再切回来。
- **排障细节**：在 Mihomo 和 sing-box 中，Windows 的 `PROCESS-NAME` 需要带 `.exe` 后缀（如 `curl.exe`、`git.exe`），而 macOS/Linux 上没有 `.exe`（如 `curl`、`git`）。如果发现进程规则不生效，直接打开客户端「连接」面板看它实际识别出的 `Process` 字段名字，照抄绝对不会错。

### 4. TUN 模式下的双栈 IPv6 管控：防止一半出海、一半裸奔

国内家用宽带（电信/联通/移动）如今普遍默认开启了公网 IPv6。如果你在客户端里只给 TUN 配了 IPv4 地址（例如 `172.19.0.1/30`），却没管 IPv6，那么本机访问支持双栈的海外网站（Google、Gemini、YouTube、Cloudflare）时，操作系统会把 IPv4 流量送进 TUN，却把 IPv6 流量直接通过物理网卡送出去——既可能触发直连超时卡顿，又会在使用 AI 工具或流媒体时瞬间暴露你的国内真实 IPv6 地址。

处理 TUN 双栈有两条清晰路线，按你的节点能力二选一：
1. **稳妥主流路线（推荐 90% 用户）**：如果机场节点本身不主打 IPv6 落地，直接在代理内核 DNS 配置里写死 `ipv6: false`，让内核对需要代理的域名不返回 AAAA（IPv6）记录，同时不要在 TUN 里开启半残的 IPv6 路由。这样所有目标流量老老实实走 IPv4 进 TUN，零泄露、零超时。
2. **完整双栈路线（仅限确认机场落地支持干净 IPv6）**：在 TUN 入站同时配置 IPv6 虚拟地址（如 `fdfe:dcba:9876::1/126`），并在 `route-exclude-address` 中同步排除 `fc00::/7`、`fe80::/10` 私有段，确保 IPv4 和 IPv6 全部被同一个海外落地节点接管。切忌“IPv4 走代理、IPv6 走本地直连”的劈叉状态。

---

## 延伸场景：移动端与 OpenWrt 软路由里的 TUN 实战

### 1. 手机端（Android / iOS）其实天生都在跑 TUN 模式

很多新手在电脑上对 TUN 战战兢兢，却不知道自己手机里的 Shadowrocket、Stash、FlClash、v2rayNG、SFA/SFI 天天默认跑的就是 TUN 模式。因为 Android 和 iOS 的沙箱机制根本不允许第三方 App 像 Windows 那样去接管全局系统 HTTP 代理，所有移动代理客户端都是通过系统开放的 `VpnService`（Android）或 `NEPacketTunnelProvider`（iOS）创建一块虚拟 TUN 网卡来接管整机流量。

手机端跑 TUN 最容易踩的两个坑：
- **Android 端银行 App 闪退与耗电飙升**：部分国内银行、政务和支付 App 会检测系统是否处于 VPN/TUN 状态，或对 FakeIP 极度敏感。直接在客户端的 **「分应用代理（访问控制）」** 里切到黑名单模式，把国内银行、网盘、视频 App 和本地生活软件统统勾选跳过，既能防风控弹窗，又能大幅降低手机续航消耗。另外，务必在手机系统设置里给代理客户端开启「允许后台高耗电 / 锁定后台」，防止国产定制系统息屏 5 分钟就把 TUN 进程杀掉。
- **iOS 端 50MB 内存上限导致看视频偶发断流**：苹果严格限制每个 Network Extension 扩展进程最多占用 50MB 内存。如果你给手机导入了几十万条臃肿的纯文本分流规则或巨型广告屏蔽库，打开高并发网页或 4K 流媒体时，扩展进程一撞 50MB 红线就会被 iOS 内核强杀重启（状态栏 VPN 图标瞬间消失又重连）。解决方法是精简规则集，优先使用支持 `.srs` 或 `.mrs` 二进制规则集的现代客户端。

### 2. OpenWrt 软路由选型：TUN 模式 vs TPROXY 模式怎么选？

在家里折腾 OpenWrt 软路由（比如 OpenClash、HomeProxy、Nikki、PassWall2）做全屋透明代理时，界面上经常让你在 **TUN** 和 **TPROXY** 之间二选一。两者都能接管局域网里手机、电视、PS5 的 TCP 和 UDP 流量，但底层实现差别很大：

| 对比维度 | TUN 模式（虚拟网卡） | TPROXY 模式（内核透明代理） |
| :--- | :--- | :--- |
| **底层机制** | 路由表将流量导进 `tun0` 虚拟网卡，再交内核处理 | 通过 `nftables` / `iptables` 的 `TPROXY` 规则在内核态直接截获 socket |
| **数据拷贝与 CPU 开销** | 略高（需经过虚拟网卡收发与用户态协议栈重组） | **更低**（少一层虚拟网卡封装，在低算力 ARM 软路由上跑千兆更轻松） |
| **配置与排错难度** | **简单直观**，不依赖复杂的策略路由标记（fwmark） | 偏复杂，容易与路由器上其他防火墙脚本或 Docker 网桥规则打架 |
| **兼容性与稳定性** | 极稳，几乎所有现代内核开箱即用 | 需要路由器固件内核编译支持 `kmod-nft-tproxy` 或 `iptables-mod-tproxy` |

**选型建议**：如果你的软路由是 x86 架构（如 N100、J4125）或者高性能 ARM 处理器（如 RK3568、MT7986），**直接用 TUN 模式**最省心、最少和防火墙打架；如果用的是几年前的百元低配硬路由或老旧单核小盒子，同时宽带在 500M–1000M 想榨干极限转发吞吐，再优先选择 **TPROXY**。

---

## TUN 模式对底层机场线路提出了哪些更高要求？

从系统代理切换到 TUN 模式后，本机所有应用的流量——包括浏览器底层的 HTTP/3（QUIC UDP）、终端的并发仓库拉取、桌面端 AI 客户端的长连接、以及语音和游戏 UDP 数据包——全部会涌向代理节点。

这就导致一个很现实的体感差异：**有些节点平时只开系统代理刷刷网页觉得还行，一开 TUN 接管全局 UDP 和高并发长连接，立刻暴露出不支持 UDP 转发、晚高峰丢包飙升或 NAT 类型受限的短板**。

如果你打算长期以 TUN 模式作为主力工作环境，挑选底层机场时一定要重点考察**晚高峰稳态抗丢包能力、原生 UDP 转发支持度以及客户端规则兼容度**。结合本站 [机场综合排行](/airport/ranking/) 和 [品牌档案库](/brands/) 整理出的 6 家上榜服务，可以按实际负载对号入座：

- **开发者日常全接管（终端 CLI + AI 工具 + 文档）与高性价比年付主力**：可以优先对比排名靠前的 **光年梯**（优惠码 `GNT80`，89 元年付 / 18 元 120G）和 **极连云**（优惠码 `JLY888`，96 元年付 / 不限时 399 元 600G）。需要长期挂着 TUN 写代码、跑终端命令又不想每个月盯着流量清零的开发者，极连云的 399 元 600G 不限时套餐做主力或高可用备线非常省心。
- **晚高峰大流量下载、多设备并发与流媒体高码率**：可以重点测试 **快狸**（优惠码 `kl888`，15 元起 / 灵狸 35 元 250G）和 **速界**（优惠码 `sujie888`，15 元起 / 极速版 25 元 130G）。
- **低成本月付试水或补充副线节点**：**边缘节点**（优惠码 `xk808`，25 元 100G）和 **可信云**（优惠码 `kxy80`，15 元 60G / 25 元 150G）起步门槛不高，适合先在自己宽带下开启 TUN 实测一周，确认晚高峰终端拉包、UDP 转发和内网共存全部丝滑后再决定是否升级大流量或年付。

---

## 四个高频认知误区

1. **误区一：以为“开 TUN 一定比系统代理网速更快”**
   TUN 解决的是**覆盖范围**（接管无视系统代理的程序和 UDP），而不是突破节点带宽上限。如果只是用浏览器看网页和视频，系统代理少了一层虚拟网卡封包与协议栈拷贝，CPU 占用反而更低。
2. **误区二：开着 TUN 下载大型国内游戏或跑 BT/PT，却忘了检查规则**
   开启 TUN 后，Steam 下载、网盘客户端、BT 软件的流量全都会过一遍虚拟网卡。虽然命中 `DIRECT` 规则不会扣机场流量，但几十兆每秒的满速下载经过用户态 `gvisor` 协议栈会吃掉不少 CPU，甚至把软路由拖垮。大流量国内下载/BT 客户端建议在进程规则或排除列表里直接绕开，或者临时关掉 TUN。
3. **误区三：把“系统代理”和“TUN 模式”一直同时开着图省事**
   这是最容易制造玄学故障的习惯。两者同时开时，浏览器走系统代理端口，终端走 TUN，出问题时连你自己都分不清请求进了哪条管子；而且一旦异常关机，残留的系统代理照样让你断网。记住原则：**二选一，开 TUN 就关系统代理**。
4. **误区四：开了 TUN 就能把普通代理节点变成“专业电竞游戏加速器”**
   TUN 确实能把联机游戏的 UDP 包抓进代理内核，但联机游戏对**抖动（Jitter）、零丢包、Full Cone NAT（NAT1）以及直连游戏服的专属路由**极其苛刻。多数通用机场节点面向网页、开发和流媒体优化，如果节点本身跨区绕路或只支持对称 NAT，开 TUN 玩竞技网游依然可能掉线或匹配困难。

---

## 闭环验证清单：四步确认 TUN 已经完美工作

排查修复完成后，按下面四条命令和动作逐一验收：

1. **确认虚拟网卡已处于 `Up` 状态且系统代理已关闭**：
   - Windows 运行 `Get-NetAdapter | Where-Object Name -match "Meta|Mihomo|sing|Clash"` 看到 `Status: Up`，且系统设置里「使用代理服务器」为关闭状态。
   - macOS 运行 `ifconfig | grep utun` 确认对应虚拟接口活跃。
2. **用“纯裸终端”验证非浏览器流量是否真正被 TUN 接管**：
   新开一个**完全没有设置 `HTTP_PROXY` 环境变量**的终端，不加任何 `-x` 代理参数直接运行：
   ```powershell
   # 先确认当前终端没有任何代理环境变量
   Get-ChildItem Env:*PROXY*

   # 直接裸连测试（若 TUN 生效，应直接返回 HTTP/2 200）
   curl.exe -I --connect-timeout 8 https://www.google.com
   ```
   如果直接返回 `200 OK`，同时在代理客户端的「连接（Connections）」面板里能清楚看到进程名为 `curl.exe`、目标为 `www.google.com` 的代理连接记录，说明 TUN 接管 100% 成功。
3. **验证局域网与国内直连未被误伤**：
   在开着 TUN 的状态下，`ping` 或浏览器打开路由器管理页（如 `192.168.1.1`）和国内网站（如 `baidu.com`），确认局域网秒通且国内流量在连接面板中显示命中 `DIRECT`（或直接绕过 TUN）。
4. **开发者加测 WSL2 / Docker 与 UDP 转发**：
   在 WSL2 里直接运行 `curl -I --connect-timeout 8 https://github.com`，确认容器和 Linux 子系统与宿主机一样畅通无阻。此外，如果你开 TUN 是为了跑语音、游戏或 HTTP/3（QUIC），可以在客户端连接面板里过滤 `UDP` 协议，观察浏览 YouTube 或启动语音软件时是否出现正常的 UDP 代理连接以及上下行字节数增长；如果所有 UDP 连接都只有上传没有下载（下载一直为 0 B），说明当前机场节点本身禁用了 UDP 转发，需要在策略组里切换到支持 UDP 的节点，或者在客户端禁用浏览器的 QUIC 让流量回退到 TCP 走代理。如果某天遇到异常断电后关闭 TUN 依然上不了网，第一时间回看本文第三步的物理网卡 DNS 还原命令，十秒就能把网卡拉回正常状态。
