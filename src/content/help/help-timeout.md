---
title: "节点全部超时 Timeout / -1ms 排查指南"
description: "深度解析代理客户端测速全部显示 Timeout、-1ms 或 ERR 的根因，区分假超时与真不可达，覆盖测速 URL、系统时钟、假 IPv6 黑洞、TUN 路由环路与全平台命令行排查方案。"
section: "help"
categoryLabel: "故障诊断"
contentType: "故障解决"
directAnswer: "所有节点同时显示 Timeout 或 -1ms，几乎不可能是几十台分布在全球的服务器同时宕机，根因 95% 在本地环境或账号侧：高频诱因依次为测速 URL 失效/超时过短或并发限流（假超时）、系统时钟与时区偏差超 90 秒、套餐到期/订阅未更新、TUN 或多 VPN 引发路由环路、以及本地假 IPv6 黑洞或运营商拦截 UDP。先手动选一个节点直接打开网页，3 秒分清真假超时再动手。"
keywords:
  - "节点全部超时"
  - "Timeout -1ms"
  - "Clash 测速超时"
  - "URL Test 超时"
  - "代理延迟 -1"
  - "全部节点不可用"
  - "假超时排查"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "18 分钟"
manualCode: "ERR-03"
featured: true
order: 43
draft: false
schemaType: "HowTo"
faqs:
  - q: "为什么所有节点测速都是 Timeout，但我手动点选一个节点却能正常看 YouTube？"
    a: "这是最典型的“假超时”。常见原因是客户端设置的延迟测试地址（URL Test）无法访问、测试超时阈值被改得过短（例如 500ms），或者一次全量测速并发连接数太高，触发了弱性能路由器、校园网防火墙或本地文件描述符（ulimit）上限导致全员丢包。改用 https://cp.cloudflare.com/generate_204 并先单测单个节点即可验证。"
  - q: "TCPing 有延迟，但 URL Test 全部显示 Timeout，说明什么？"
    a: "TCPing 只做 TCP 三次握手，只能证明节点服务器 IP 和端口活着；URL Test 会走完整的代理协议握手并通过节点去请求 204 页面。前者通、后者全红，几乎必中这四条之一：系统时间差超过 90 秒、套餐过期/流量归零或密码已变更、内核版本过旧不支持协议，或测速地址本身不可达。"
  - q: "关闭客户端里的 IPv6 选项为什么有时能瞬间治好全部超时？"
    a: "大量国内家庭宽带光猫和校园网会给设备下发一个看似合法的 IPv6 地址，但实际上外网 IPv6 路由不通或严重丢包。如果节点域名同时挂了 A 和 AAAA 记录，代理内核优先拿 IPv6 拨号就会一直卡死到超时。关闭内核 ipv6 或强制优先 IPv4 后，立刻就能恢复。"
  - q: "刚更新完订阅就全部超时，可能是什么原因？"
    a: "先核对三点：一是新订阅是否真的被点中激活（而不是只下载了但仍运行着旧配置）；二是旧的长连接未断开或 FakeIP 缓存还没刷新，重启一次内核；三是服务商在更新后把节点换成了 Hysteria2/TUIC 等 UDP 协议，而你的当前网络封禁 UDP 或内核版本过旧。"
  - q: "开启 TUN 模式后突然所有节点变成 -1ms，关掉 TUN 就好了，怎么回事？"
    a: "典型的 TUN 路由环路或节点域名被 FakeIP 自己劫持。代理内核发往远端服务器的加密流量又被 TUN 虚拟网卡拦回本地，或者节点域名解析成了 198.18.x.x，数据包在自己电脑里原地打转直到超时。检查 auto-detect-interface: true 和 proxy-server-nameserver 配置即可根治。"
sources:
  - label: "Mihomo (Clash.Meta) URL-Test 与健康检查机制"
    type: "官方资料"
    note: "说明 url-test 请求逻辑、timeout 参数、并发测速与 IPv6 拨号行为"
  - label: "sing-box URLTest 与路由回环防护说明"
    type: "官方资料"
    note: "涉及 auto_detect_interface、路由策略与 context deadline exceeded 排查"
  - label: "TiziHelp 多网络环境超时故障复现样本"
    type: "本站独立测试"
    note: "覆盖家庭宽带、校园网、双栈假 IPv6 与 Linux 文件描述符耗尽环境下的 -1ms 故障归因"
relatedUrls:
  - title: "节点连接失败排查指南"
    url: "/help/connection/"
  - title: "订阅更新与导入失败排查指南"
    url: "/help/subscription/"
  - title: "节点延迟过高与丢包优化指南"
    url: "/help/latency/"
  - title: "TUN 模式原理、开启方法与常见故障排查"
    url: "/help/tun/"
targetUrl: "/help/timeout/"
---

打开代理客户端，顺手点一下「全部测速」，结果满屏幕齐刷刷飘红——全是 `Timeout`、`-1ms` 或 `ERR`。

碰到这种场面，新手最容易干两件错事：第一件是不停狂点“全部测速”指望它自己变绿；第二件是以为机场跑路了，立马去改分流规则或者卸载重装。

先冷静想一个最简单的工程常识：**一个正常机场的几十台服务器分布在港、台、日、新、美、欧不同机房，它们在同一秒钟同时物理宕机的概率几乎为零。** 一旦出现“全员整整齐齐超时”，95% 以上是某一个**全局性的共同前置环节**卡死了——要么是测速机制本身在撒谎，要么是你本机时间、账号、路由、DNS 或网络出口出了全局性故障。

---

## 一、3 秒定性：先分清“假超时”“真超时”还是“半超时”

别看测速列表里的红字，先做这个 3 秒测试：

1. **假超时（测速全红，但实际能上网）**：
   随便手动点选一个平时最稳的香港或日本节点，打开浏览器直接访问 `https://www.google.com` 或 `https://github.com`。如果网页唰一下就打开了，说明你的代理链路压根没坏！问题 100% 出在**测速 URL 失效、超时阈值设太短、或全量并发测速触发了限流**。
2. **真超时（测速全红，网页也彻底打不开）**：
   手动切了 3 个不同地区的节点，浏览器都一直转圈报 `ERR_TIMED_OUT` 或 `ERR_CONNECTION_RESET`。这说明问题确实卡在**本机时钟、订阅/账号、路由环路、假 IPv6、本地 DNS 或宽带出口**上。
3. **半超时（仅某一类节点全红，其他节点有绿色延迟）**：
   比如列表里所有 Hysteria2 / TUIC 节点全是 `Timeout`，但 Trojan / VLESS-TCP 全是 50ms；或者直连节点全红，中转节点正常。这不属于全局故障，通常是**当前网络封杀了 UDP**，或者那一批节点共用了同一个故障中转入口。

---

## 二、深度诊断流：顺着测速链路的每一步往下查

要想真正修好 `-1ms`，得先知道客户端点下测速按钮时底层到底干了什么。一次标准的 URL Test 包含五个连续动作：

```text
① 解析节点域名（获取服务器 IP） ──▶ ② 与节点建立 TCP/QUIC 握手
──▶ ③ 完成代理协议与 TLS/REALITY 鉴权 ──▶ ④ 让节点去请求 204 测速地址 ──▶ ⑤ 收到响应并计算总耗时
```

任何一步卡住超过设定时间（默认一般 3000–5000ms），界面上都会一视同仁地给你打个 `Timeout` 或 `-1ms`。下面按发生概率从高到低逐层排查。

### 第一步：先治“假超时”——核对测速 URL、阈值与并发量

如果手动选节点能上网，只是测速全红，按这三项改完立刻变绿：

1. **换掉失效或过重的测速地址**：
   有些老配置默认把测速地址写成 `http://www.google.com/generate_204`（部分落地机对 Google 204 限流），或者被用户误改成了一个完整网页（下载整个网页首屏肯定超时）。统一改成轻量且全球 Anycast 稳定的标准 204 地址：
   - 首选：`https://cp.cloudflare.com/generate_204`
   - 备选：`http://www.gstatic.com/generate_204`
2. **检查超时阈值（Timeout）**：
   首次测速包含了冷启动的 DNS + TCP + TLS + HTTP 完整往返，跨洋欧美节点冷启动很容易突破 1200ms。如果你把 Timeout 改成了 `500ms` 或 `1000ms`，节点全红一点都不奇怪。调回 `3000ms–5000ms`。
3. **单测 vs 全测对照（排查并发打爆）**：
   如果你的订阅里有 80–150 个节点，点一次“全部测速”会在 1 秒内同时向几十个外部 IP 疯狂发起上百条并发连接。老旧光猫、百元家用路由器、或者校园网防火墙很容易瞬间触发 **DoS/泛洪防护**，直接把后续发包全丢掉。
   **验证方法**：只对着**单个节点**点一次测速。如果单测秒出 `60ms`，一全测就集体 `Timeout`，实锤并发受限！以后测速按地区分组测，或在客户端设置里调低测速并发数。

### 第二步：核查系统时间、时区与套餐状态

如果是“真超时”，花 20 秒先排掉这两个全员阵亡的头号杀手：

1. **查系统时钟与 UTC 时区**：
   ```powershell
   # Windows 管理员 PowerShell
   Get-TimeZone
   w32tm /query /status
   w32tm /resync /force
   ```
   ```bash
   # macOS / Linux
   date -u
   # macOS 强制同步：sudo sntp -sS time.apple.com
   # Linux 查看同步状态：timedatectl status
   ```
   记住：VMess 和 TLS 证书校验看的是底层 **UTC 时间戳**，不是你屏幕角落显示的表盘数字。双系统用户如果只改了时间数字没改时区，底层差 8 小时照样全红。
2. **查账号套餐与刷新订阅**：
   登录机场后台看一眼有没有到期、流量是不是跑超了、是不是后台换了新入口没同步。点一次更新订阅，并确认客户端里已经**切中激活**了最新配置（如果订阅也更新不动，先看 [订阅更新失败排查指南](/help/subscription/)）。

### 第三步：排查“假 IPv6 黑洞”（家庭宽带与校园网极高发）

这几年三大运营商全面推 IPv6，带来了一个极其隐蔽的排错噩梦：**光猫或路由器给你分了一个公网 IPv6 地址，但实际上它的 IPv6 国际出口烂到丢包 90%，甚至压根没路由。**

当机场节点域名同时有 IPv4（`A` 记录）和 IPv6（`AAAA` 记录）时，部分代理内核会优先尝试 IPv6 拨号，结果全员卡死在 IPv6 握手阶段直到超时。

在终端里用 10 秒测出你是不是踩了假 IPv6 坑：

```powershell
# Windows PowerShell：查本机有没有拿到 2408/2409/240e 开头的公网 IPv6
ipconfig /all | findstr /i "IPv6"

# 测一下 IPv6 实际通不通（连国内公共 IPv6 都不通，那就是典型的假 IPv6）
ping -6 -n 4 2400:3200::1
```

```bash
# macOS / Linux
ping6 -c 4 2400:3200::1
```

再查一个你的节点域名是不是挂了 `AAAA` 记录：

```powershell
nslookup -type=AAAA <你的节点域名> 223.5.5.5
```

**修复方案**：在代理客户端配置里将顶层 `ipv6` 改为 `false`（或在 DNS 模块里关闭 `ipv6: false`，让内核只拿 IPv4 拨号），重载内核后再测速。如果是物理网卡级假 IPv6，也可以在网卡属性里取消勾选「Internet 协议版本 6 (TCP/IPv6)」做对照验证。

### 第四步：排查 TUN 路由环路与节点域名 DNS 解析死循环

如果你是在**开启 TUN 模式**（或同时开着游戏加速器、Tailscale、ZeroTier、企业 VPN）后突然全红 `-1ms`，90% 发生了**出站回环**：

```text
代理内核想连接海外节点 ──▶ 查节点域名却拿到了 FakeIP（198.18.x.x）或被 TUN 路由拦住
──▶ 数据包又钻回代理内核自己手里 ──▶ 原地转圈直到超时 ──▶ 全员 -1ms
```

**命令行核查三件套**：

1. **查路由表是否被多块虚拟网卡打架搞乱**：
   ```powershell
   # Windows 看 0.0.0.0 默认路由接口与跃点数（Metric）
   route print 0.0.0.0
   ```
   ```bash
   # macOS
   netstat -rn | grep default
   # Linux
   ip route show table all | grep default
   ```
2. **查节点域名有没有被解析成 `198.18.x.x` 或 `0.0.0.0`**：
   ```powershell
   nslookup <你的节点域名>
   nslookup <你的节点域名> 223.5.5.5
   ```
3. **快速二分验证**：暂时关掉 TUN 模式，彻底退出所有游戏加速器/企业 VPN/组网工具，只保留「系统代理」，重启代理内核再单测一个节点。
   - **关掉 TUN 立刻变绿**：实锤 TUN 路由回环！检查 Mihomo 配置里有没有写 `auto-detect-interface: true`（sing-box 是 `route.auto_detect_interface: true`），把写死的旧 `interface-name` 删掉，并确保 `proxy-server-nameserver` 指定了可靠的国内 DNS（如 `223.5.5.5` / `https://dns.alidns.com/dns-query`），详见 [TUN 模式故障排查](/help/tun/)。

### 第五步：交叉验证物理端口与手机热点

拿一个节点解析出来的真实 IP 和端口，用系统原生工具测 TCP 连通性，再切手机 4G/5G 热点复测：

```powershell
# Windows 测试节点真实 IP 和端口
Test-NetConnection -ComputerName <节点IP> -Port <节点端口>
```

```bash
# macOS / Linux
nc -zv -w 5 <节点IP> <节点端口>
```

- **手机热点一连全绿，原 Wi-Fi 全红**：问题彻底锁定在你的局域网或宽带侧。家用宽带先重启光猫和路由器，检查路由器是不是开了“高强度防火墙 / 家长控制 / 广告过滤插件”把代理端口拦截了；校园网或公司内网则重点试 `443` 端口的 TCP 类节点（Trojan / VLESS-REALITY），放弃高位端口和 UDP 节点。
- **连手机热点也全红，且 `Test-NetConnection` 通了但代理还是超时**：看下面内核日志解码，重点查协议兼容性与上游账号/节点状态。

---

## 三、真实内核日志逐行解码

切到客户端日志面板，把日志级别调成 `debug`，对着一个超时节点点一次单测，盯着新冒出来的那几行日志看：

### 1. `dial tcp [2406:xxxx::1]:443: i/o timeout`

```text
[DEBUG] [URLTest] proxy HK-01 failed: dial tcp [2406:da18:xxxx::1]:443: i/o timeout
```

**解码**：注意方括号 `[2406:...]`——内核正在尝试用 **IPv6** 连节点，结果死活连不上。直接去客户端把 `ipv6: false` 关掉，立竿见影。

### 2. `dial tcp 198.18.0.14:443: i/o timeout` 或 `route loop detected`

```text
[WARNING] dial HK-01 error: dial tcp 198.18.0.14:443: i/o timeout
```

**解码**：看到 `198.18.x.x` 出现在出站拨号地址里，不用猜了，100% 是**节点域名被 FakeIP 劫持形成了死循环**。检查你的 `dns.proxy-server-nameserver` 和 `dns.default-nameserver`，千万别让节点域名落进系统默认 DNS（如果系统 DNS 指向了本机 FakeIP 监听器就会自咬尾巴）。

### 3. `Get "https://cp.cloudflare.com/generate_204": context deadline exceeded`

```text
[DEBUG] urltest HK-02: Get "https://cp.cloudflare.com/generate_204": context deadline exceeded (Client.Timeout exceeded while awaiting headers)
```

**解码**：整体耗时超过了测速设置的 Timeout 上限。如果前面已经建立了 TCP 连接却卡在 `awaiting headers`，多半是远端节点本身丢包严重、服务端进程假死、或测速阈值设太短；也可能是落地机访问 `cp.cloudflare.com` 异常，换 `http://www.gstatic.com/generate_204` 对比一下。

### 4. `quic: handshake timeout` / `no recent network activity`

```text
[WARNING] outbound/hysteria2[JP-HY2]: quic: timeout: no recent network activity
```

**解码**：UDP/QUIC 握手包发出去没回音。运营商或内网防火墙封了 UDP，或者 Hysteria2 端口跳跃范围被拦。切回 TCP 节点测试验证。

### 5. `socket: too many open files`（macOS / Linux 专属经典报错）

```text
[ERROR] dial tcp 103.xx.xx.xx:443: socket: too many open files
```

**解码**：你的订阅节点太多，一键全量测速瞬间把进程允许打开的文件描述符上限（`ulimit -n`，很多 Linux/macOS 默认只有 `256` 或 `1024`）打爆了，后面的节点全被操作系统拒绝建连，表现出来就是大面积超时。

---

## 四、五大操作系统专属修复方案

### Windows 10 / 11

1. **排查假 IPv6 与网卡优先级**：
   打开「控制面板 → 网络和共享中心 → 更改适配器设置」，右键当前正在用的 Wi-Fi 或以太网 →「属性」，临时取消勾选「Internet 协议版本 6 (TCP/IPv6)」并点确定，再回客户端测速。如果立刻全绿，以后要么保持客户端 `ipv6: false`，要么去光猫/路由器里修好 IPv6 路由。
2. **修复“休眠唤醒后全红超时”**：
   Windows 现代待机（Modern Standby）唤醒后，代理内核持有的旧 UDP/TCP 连接池和网卡绑定经常失效。不必重启电脑，直接在客户端设置里点一次 **「重启内核（Restart Core）」** 或重新开关一次 TUN 即可恢复。
3. **核查安全软件并发拦截**：
   火绒、360、卡巴斯基的“网络攻击防护 / 防扫描”功能有时会把代理客户端的并发测速误判为端口扫描，直接临时拉黑进程出站 5 分钟。把内核可执行文件加入安全软件的“网络防护排除项”。

### macOS

1. **解决切换网络接口后的路由残留**：
   MacBook 经常在公司 Wi-Fi、回家插网线、外出连 iPhone 热点之间来回切换。如果 Mihomo 配置里写死了 `interface-name: en0`，一插扩展坞网线（变成 `en5` / `en7`），所有节点立刻全红 `-1ms`。把 `interface-name` 删掉，确保开启 `auto-detect-interface: true`。
2. **排查 `ulimit` 文件句柄限制**：
   如果你在终端自己跑 Mihomo/sing-box 且订阅节点超过 100 个，跑一眼 `ulimit -n`。如果显示 `256`，全量测速必炸，先执行 `ulimit -n 65535` 再启动内核。
3. **关闭“私有 Wi-Fi 地址”与“限制 IP 地址跟踪”干扰测试**：
   在少数企业或校园 Wi-Fi 下，macOS 开启「限制 IP 地址跟踪（iCloud 专用代理相关）」可能干扰本地 DNS 与代理探测，排障时可临时关闭对照。

### Android

1. **调整并发测速线程与测速方式**：
   在 v2rayNG、FlClash、NekoBox 里，默认全量测速并发数如果设得太高（比如 30+ 线程），手机在弱信号或旧路由器下极易全员超时。把测速并发数降到 `5–8`，测速 URL 设为 `https://cp.cloudflare.com/generate_204`。
2. **检查电池优化与后台联网限制**：
   某些国产系统在开启“省电模式”或“智能流量节省”后会限制后台进程发包，导致刚点完测速还没出结果连接就被系统掐掉。给代理 App 设为“无限制耗电”并允许后台数据。
3. **不要同时叠加开启「私人 DNS」与 TUN 接管**：
   如果 Android 系统设置里的「私人 DNS」填了国内连不上的海外 DoT 地址，解析节点域名这一步就会先卡死。改成「自动」或「关闭」再测。

### iOS / iPadOS

1. **分清 Shadowrocket 的测速模式**：
   进入小火箭「设置 → 延迟测试方法」：
   - `TCP` 模式只测三次握手，经常出现“有延迟但实际连不上”；
   - `CONNECT` 模式才测完整代理连通性；
   - `ICMP`（Ping）在很多禁 Ping 的中转机房会直接全红超时！
   如果误选了 `ICMP`，立刻改回 `CONNECT` 或 `TCP`。
2. **避免在蜂窝 4G/5G 与 Wi-Fi 切换瞬间测速**：
   iOS 切网瞬间底层 socket 会重建，点测速容易全员 `-1ms`。开关一次飞行模式或重启一次 VPN 开关再测。
3. **关闭低数据模式**：
   在当前 Wi-Fi 详情页或蜂窝数据选项里，确认没有误开「低数据模式」，减少系统对并发后台请求的节流。

### Linux

1. **拉高 systemd 服务的文件描述符上限**：
   如果你是用 systemd 托管 `mihomo` 或 `sing-box`，在对应的 `.service` 文件的 `[Service]` 段里加上：
   ```ini
   LimitNOFILE=65535
   ```
   然后执行 `sudo systemctl daemon-reload && sudo systemctl restart mihomo`，彻底杜绝百节点测速报 `too many open files`。
2. **核查策略路由与防火墙放行**：
   运行 `ip rule list` 和 `ip route show table all`，确认没有残留的 WireGuard/OpenVPN 策略路由把代理出站流量吸进了黑洞；如果启用了 `nftables` / `iptables` 出站限制，确认放行了代理进程对应的 `fwmark` 或目标端口。

---

## 五、怎么判断是不是上游机场全线炸了？

按上面的流程排完假超时、时钟、IPv6、路由环路和本地网络后，如果**手机 5G 热点 + 另一台设备 + 单节点实测依然全部真超时**，且网页彻底打不开，那基本就不是你的问题了。上游机场导致全员 `-1ms` 通常有四种典型事故：

1. **单入口中转机被连锅端**：很多低价机场为了省钱，几十个节点全部挂在同一个国内中转 IP 上。一旦这个入口 IP 被打死、被封或者机房拔线，你的节点列表不管香港日本美国，会整齐划一全变 `-1ms`。
2. **后台静默更换了全线端口或加密参数，但旧订阅已停服**：老节点全部停止响应，而你可能还没收到通知。
3. **晚高峰大面积过载死锁**：平时好好的，一到晚上 20:30–23:00 全员飙到 3000ms 以上直接超时，过了零点又自己好了。这是典型超售过猛、带宽和连接数被打爆。
4. **机场主失联/跑路**：官网打不开、TG 频道断更、所有节点无响应超过 24 小时。

遇到上游全线故障，再怎么调测速 URL 和本地参数都没用。日常主力使用建议尽量避开单入口、无冗余、超售严重的廉价短命站点，或者至少备一条不同上游架构的备用线路。选型时可以参考本站持续跟踪实测的 [机场排行榜](/airport/ranking/)，顺便去 [机场品牌档案](/brands/) 查一下各家的线路类型（专线/中转/直连）、入口冗余和历史稳定性记录。

---

## 六、四个最容易走偏的误区

- **误区一：看到全红 `-1ms`，第一反应去改分流规则文件。**
  记住这个铁律：**客户端测速（URL Test）是内核直接拿指定节点去访问 204 地址，压根不经过分流规则引擎！** 就算你的分流规则写得稀巴烂，也不会导致测速全红。
- **误区二：全红超时时像抽奖一样连续狂点“全部测速”。**
  并发请求一波接一波砸向路由器和上游网关，只会让防泛洪限流持续刷新冷却时间，越点越红。先停手 10 秒，只点单个节点测。
- **误区三：把 URL Test 的毫秒数当成物理 Ping 值。**
  URL Test 包含了握手和 HTTP 往返，哪怕物理延迟只有 40ms 的香港节点，首次 URL Test 显示 120ms–200ms 也很正常，千万别因此把超时阈值压到 500ms 以下。
- **误区四：不试网页，光靠测速列表定生死。**
  测速地址偶尔抽风、被 Cloudflare 临时限流太常见了，能打开网页就说明通路活着，别被红字吓到。

---

## 七、验证彻底恢复的三个步骤

1. **单节点逐个复测**：分别对香港/日本、新加坡、美国三个不同地区的节点单独点测速，确认返回符合地理物理规律的合理数值（亚洲一般 40ms–200ms，美西一般 150ms–350ms）。
2. **分组或全量复核**：执行一次分组测速，确认绝大多数节点恢复绿/黄延迟，且终端日志里不再冒出 `i/o timeout`、`too many open files` 或 `[2406:...]` IPv6 拨号失败。
3. **实战检验**：实际打开一个需要代理的站点并加载图片或视频，确认不仅测速有数字，业务流量也能持续稳定跑通；如果通了但依然很慢很卡，接着看 [节点延迟过高与丢包优化指南](/help/latency/)。
