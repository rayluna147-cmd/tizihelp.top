---
title: "节点连接失败排查指南"
description: "系统排查代理节点无法连接、浏览器报错 ERR_CONNECTION_REFUSED / ERR_PROXY_CONNECTION_FAILED / TLS handshake timeout 的根因与修复步骤，覆盖 Windows/macOS/Linux/Android/iOS 全平台命令行诊断与内核日志解码。"
section: "help"
categoryLabel: "故障诊断"
contentType: "故障解决"
directAnswer: "节点连接失败通常由五类高频原因引起：本地系统时间偏差超过 90 秒导致协议鉴权失败、订阅过期或节点端口变更未更新、本地端口被占用或撞上 Windows Hyper-V 保留端口、内核版本过旧不支持 VLESS-REALITY/Hysteria2 等新协议、以及防火墙或校园网拦截了目标端口与 UDP 流量。先用 netstat 确认本地监听，再用 curl 直测代理端口，最后对照内核日志关键字，3 分钟内就能锁定故障层级。"
keywords:
  - "节点连接失败"
  - "ERR_PROXY_CONNECTION_FAILED"
  - "ERR_CONNECTION_REFUSED"
  - "TLS handshake timeout"
  - "代理无法连接"
  - "Clash 连接失败"
  - "sing-box 连接报错"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "18 分钟"
manualCode: "ERR-02"
featured: true
order: 41
draft: false
schemaType: "HowTo"
faqs:
  - q: "为什么节点测速有延迟数字，但浏览器打开网页却提示无法连接？"
    a: "测速仅代表内核到代理服务器的 TCP 或 204 探测成功，而浏览器无法访问往往是本地代理入口未生效：例如系统代理未开启、浏览器装了 SwitchyOmega/ZeroOmega 等扩展覆写了代理端口、或者系统代理指向 7890 而客户端实际监听在 7897。"
  - q: "日志里出现 EOF 或 connection reset by peer 是节点挂了吗？"
    a: "不一定是服务器宕机。常见原因包括：服务端已更改密码或 UUID（需更新订阅）、协议或传输层配置不匹配（如 TLS/SNI/REALITY 参数错误）、节点 IP 或端口被中间链路阻断，或者本地网络存在透明代理/企业防火墙主动发 RST 包重置连接。"
  - q: "换用手机热点后节点立刻能连上，说明问题出在哪里？"
    a: "说明账号、订阅、客户端内核和节点本身均正常，故障完全位于原 Wi-Fi 或宽带侧。重点排查路由器防火墙、光猫拨号异常、本地 DNS 污染、运营商对特定高位端口/UDP 的限制，以及校园网或公司内网的出口策略。"
  - q: "同时开启游戏加速器和代理客户端会导致连接失败吗？"
    a: "会。游戏加速器（如 UU、雷神）和 ZeroTier/Tailscale、EasyConnect 等工具常会创建虚拟网卡并接管路由表或修改系统代理，导致代理客户端的出站流量被劫持或形成路由环路。排查时应先彻底退出其他网络工具并检查路由表。"
  - q: "怎么确认是我电脑配置坏了，还是上游机场节点本身挂了？"
    a: "做两组交叉对照：第一，在同一台设备上用 curl 直测本地代理端口，确认本地入口没问题；第二，切到手机 4G/5G 热点并换用另一款客户端或另一台设备测试同订阅里的多个地区节点。如果不同网络、不同设备下多个地区节点都报 i/o timeout 或 EOF，基本可以判定是上游机场入口故障或线路被封。"
sources:
  - label: "Mihomo (Clash.Meta) 核心配置与排错文档"
    type: "官方资料"
    note: "涵盖 mixed-port、日志级别与常见 TLS/REALITY 连接报错说明"
  - label: "sing-box 官方配置与错误处理规范"
    type: "官方资料"
    note: "涉及入站监听、出站协议兼容性及 context deadline exceeded 排查"
  - label: "TiziHelp 代理连通性实测记录"
    type: "本站独立测试"
    note: "基于 Windows 11、macOS、Linux、Android 与 iOS 客户端对常见错误码的复现与验证"
relatedUrls:
  - title: "订阅更新与导入失败排查指南"
    url: "/help/subscription/"
  - title: "节点全部超时 Timeout / -1ms 排查指南"
    url: "/help/timeout/"
  - title: "DNS 异常、污染与 FakeIP 冲突修复指南"
    url: "/help/dns/"
  - title: "系统代理原理、与 TUN 模式区别及断网修复"
    url: "/help/system-proxy/"
targetUrl: "/help/connection/"
---

干了这么多年网络排错，我见过最浪费时间的动作，就是节点一连不上，立刻卸载客户端重装、换订阅、重启路由器三连。其实绝大多数时候，软件根本没坏，你只是没搞清楚数据包到底死在了哪一跳。

一条代理请求从你点下回车到网页渲染出来，至少要穿过六个关卡：

```text
浏览器/App ──▶ 本地代理入口（系统代理或 TUN） ──▶ 代理内核（Mihomo/sing-box/Xray）
    ──▶ 本机路由与物理网卡 ──▶ 宽带/运营商/防火墙 ──▶ 上游机场入口与落地服务器
```

排错的本质，就是**用二分法把这六段切开，三分钟内锁定问题死在哪一段**。下面这套排查流程是我在日常修机器和帮人远程排障时真正用顺手的路线，照着一步步来，不用猜。

---

## 一、先看现象：一张表锁定故障层级

别急着改配置，先把浏览器报错和客户端现象对号入座。不同报错对应的排查方向天差地别：

| 常见现象或报错 | 故障落在哪一层 | 最高频的真实诱因 |
| :--- | :--- | :--- |
| 浏览器提示 `ERR_PROXY_CONNECTION_FAILED` 或 `ERR_CONNECTION_REFUSED` | **本地入口层** | 代理内核压根没启动、监听端口被占用、系统代理或浏览器扩展指向了旧端口 |
| 浏览器提示 `ERR_CONNECTION_RESET` 或 `ERR_EMPTY_RESPONSE` | **内核转发层 / 中间链路** | 节点被防火墙 RST 阻断、TLS 握手异常、协议密钥/UUID 已过期未更新 |
| 浏览器提示 `ERR_TIMED_OUT` 或一直转圈无响应 | **网络出口 / 远端节点层** | 服务器宕机、节点域名解析到错误 IP、校园网/公司防火墙直接丢包（Drop） |
| 浏览器提示 `ERR_SSL_PROTOCOL_ERROR` / `ERR_CERT_DATE_INVALID` | **证书与时钟层** | 本机时间偏差、杀毒软件 HTTPS 扫描劫持、公共 Wi-Fi 未完成认证劫持 |
| 客户端日志出现 `TLS handshake timeout` / `EOF` | **远端协议与链路层** | SNI/REALITY 指纹不匹配、传输层参数变更、入口 IP 被精准干扰 |
| 浏览器正常，但 `git` / `curl` / Steam / 电报连不上 | **流量接管层** | 目标应用无视系统代理，未配置单独代理或未开启 [TUN 模式](/help/tun/) |
| 开了代理连百度、淘宝都打不开 | **本地入口或 DNS 层** | 系统代理残留指向死端口，或 FakeIP 缓存冲突（详见 [DNS 异常修复指南](/help/dns/)） |

### 动刀前 10 秒基线确认

很多人折腾半小时代理，最后发现是光猫欠费或 Wi-Fi 掉认证了。先把代理客户端彻底退出（托盘右键 Quit，不是点右上角叉号），确认 [系统代理](/help/system-proxy/) 和 TUN 都已关闭，在终端跑两条最基础的命令：

```powershell
# Windows PowerShell / CMD
ping -n 4 223.5.5.5
curl.exe -I --connect-timeout 5 https://www.baidu.com
```

```bash
# macOS / Linux
ping -c 4 223.5.5.5
curl -I --connect-timeout 5 https://www.baidu.com
```

如果连 `223.5.5.5` 都 ping 不通，或者直连百度直接超时，别折腾代理客户端了，先修你的宽带、路由器、校园网认证或者网卡驱动。只有直连正常，下面的代理排错才有意义。

---

## 二、5 分钟底层诊断流（命令行实操）

图形界面经常把真实错误吞掉，只给你弹一个模糊的“连接失败”。真正靠谱的排错，必须下沉到命令行看原始反馈。

### 第一步：校准系统时间与时区（别只看右下角）

代理协议对时间的苛刻程度远超普通人想象。VMess 的动态 ID 校验窗口只有 ±90 秒；TLS 1.3 证书会严格核对 `NotBefore` 和 `NotAfter`；VLESS-REALITY 同样依赖握手时间戳防重放。

双系统（Windows + Linux）来回切、台式机主板 CMOS 电池没电、或者虚拟机休眠唤醒后，时钟偏个几分钟甚至直接差 8 小时，太常见了。

- **Windows（管理员 PowerShell）**：
  ```powershell
  # 查看当前时间、时区与上次同步源
  Get-Date
  Get-TimeZone
  w32tm /query /status

  # 强制立即同步时间
  net start w32time
  w32tm /resync /force
  ```
  如果 `w32tm /resync /force` 报错提示无法联系时间服务器，把 NTP 服务器换成国内稳定的 `ntp.aliyun.com`：
  ```powershell
  w32tm /config /manualpeerlist:"ntp.aliyun.com" /syncfromflags:manual /reliable:YES /update
  w32tm /resync /force
  ```
- **macOS（终端）**：
  ```bash
  date -u
  sudo sntp -sS time.apple.com
  ```
- **Linux（终端）**：
  ```bash
  timedatectl status
  # 确认 System clock synchronized: yes，否则手动启用同步
  sudo timedatectl set-ntp true
  ```

**隐蔽暗坑**：一定要核对 UTC 时间（`date -u` 或时区设置）。不少人双系统切回 Windows 后手动把右下角数字改对了，但时区其实错设成了 UTC+0，底层时间戳依然差 8 小时，所有节点照样全挂。

### 第二步：查清本地代理端口到底有没有在监听

很多“节点连接失败”，内核压根就没跑起来——可能是配置文件里有语法错误导致内核秒退，也可能是端口被别的软件抢走了。

先去客户端设置里看一眼监听端口（比如 Clash Verge Rev 默认 `7897`，Mihomo Party 默认 `7890`，v2rayN 默认 `10808`/`10809`），然后到终端查证：

- **Windows（PowerShell）**：
  ```powershell
  # 以 7897 端口为例，看有没有 LISTENING 以及对应的 PID
  netstat -ano | findstr :7897

  # 查到 PID 后（假设是 14280），确认它是不是代理内核进程
  tasklist /FI "PID eq 14280"
  ```
- **macOS / Linux（终端）**：
  ```bash
  # macOS
  lsof -nP -iTCP:7897 -sTCP:LISTEN

  # Linux
  ss -tulnp | grep 7897
  ```

根据输出直接定性：
1. **什么都没输出**：内核根本没起来！立刻去客户端日志里看启动报错（常见原因：配置 YAML 格式坏了、规则集下载失败卡死启动、旧内核不认识新字段）。
2. **端口在监听，但 PID 对应的不是 `mihomo.exe` / `sing-box.exe` / `xray.exe`**：端口被别的程序占用了（比如开了第二个代理软件、本地开发服务或某些下载器）。在客户端里把端口改成高位空闲端口（例如 `17897`）再重启内核。
3. **Windows 专属天坑——Hyper-V / WSL2 动态端口保留**：如果你在日志里看到 `bind: An attempt was made to access a socket in a way forbidden by its access permissions`，但 `netstat` 里明明没看到谁占用了 `7890` 或 `7897`，十有八九是被 Windows 的 Hyper-V 保留端口区间吞掉了。用下面这条命令验证：
   ```powershell
   netsh interface ipv4 show excludedportrange protocol=tcp
   ```
   如果你的代理端口正好落在列表的某个区间里（比如 `7850 - 7950`），换一个不在保留区间里的端口（如 `27897`）立刻解决，或者把动态端口起始位调高。

### 第三步：绕过浏览器，用 `curl` 直接捅代理端口

这是整个排错流程里最关键的一刀：**把浏览器、插件、系统代理全部剥离出去，直接测试“代理内核 → 远端节点 → 目标网站”这条通路活没活着。**

```powershell
# Windows PowerShell 测试 HTTP 混合端口
curl.exe -v -I -x http://127.0.0.1:7897 --connect-timeout 10 https://www.google.com/generate_204

# 测试 SOCKS5 端口（注意用 socks5h 让远端解析域名，避免本地 DNS 干扰）
curl.exe -v -I --socks5-hostname 127.0.0.1:7897 --connect-timeout 10 https://www.google.com/generate_204
```

```bash
# macOS / Linux
curl -v -I -x http://127.0.0.1:7897 --connect-timeout 10 https://www.google.com/generate_204
```

别只看成功或失败，盯着 `-v` 打印出来的详细握手过程看：

- **看到 `HTTP/1.1 200 Connection established` 且后面返回 `HTTP/2 204`**：
  恭喜，**你的节点、订阅、内核和外网链路 100% 是通的！** 浏览器打不开纯粹是本地入口没接好——去查系统代理端口、浏览器扩展（SwitchyOmega / ZeroOmega / 广告拦截器）或者浏览器安全 DNS。
- **直接报 `Failed to connect to 127.0.0.1 port 7897: Connection refused`**：
  本地内核没监听这个端口，退回第二步检查内核状态与端口设置。
- **看到 `Connected to 127.0.0.1 (127.0.0.1) port 7897`，接着发完 `CONNECT www.google.com:443` 后卡死，最后报 `Proxy CONNECT aborted` 或 `Recv failure: Connection was reset`**：
  本地到内核是通的，死在**内核到远端代理节点**这一段。立刻去看内核日志！

### 第四步：核查节点域名解析与本机路由表

机场节点 95% 以上填的是域名（如 `hk01.example-cdn.net`）而不是裸 IP。如果你的本地 DNS 把节点域名污染了，或者本机路由表被其他 VPN/加速器写乱了，内核连服务器大门都摸不到。

1. **查节点域名解析是否正常**：打开客户端的配置文件，抄一个当前连不上的节点 `server` 域名，在终端分别用系统默认 DNS 和公共 DNS 对照查：
   ```powershell
   # Windows
   nslookup hk01.example-cdn.net
   nslookup hk01.example-cdn.net 223.5.5.5
   ```
   ```bash
   # macOS / Linux
   dig hk01.example-cdn.net +short
   dig @223.5.5.5 hk01.example-cdn.net +short
   ```
   如果默认 DNS 返回 `NXDOMAIN`、`0.0.0.0`、`127.0.0.1` 或 `198.18.x.x`，而 `@223.5.5.5` 返回了正常的公网 IP，说明本地 DNS 挂了或者发生了 FakeIP 回环，按 [DNS 异常修复指南](/help/dns/) 修正客户端的 `default-nameserver` 和 `proxy-server-nameserver`。

2. **直测节点 IP 和端口的 TCP 连通性**：拿到上面解析出的真实 IP 和节点端口（假设为 `1.2.3.4:443`），测一下物理层能不能完成 TCP 三次握手：
   ```powershell
   # Windows PowerShell
   Test-NetConnection -ComputerName 1.2.3.4 -Port 443
   ```
   ```bash
   # macOS / Linux
   nc -zv -w 5 1.2.3.4 443
   ```
   - `TcpTestSucceeded : True`（或 `succeeded`）：说明物理网络到节点端口是通的。如果代理还是连不上，问题一定是**协议鉴权/TLS 握手/订阅过期/内核不兼容**。
   - `TcpTestSucceeded : False`：TCP 握手都过不去。要么节点服务器挂了/IP 被封，要么当前宽带/公司防火墙封了这个端口，要么本机路由表歪了。

3. **查一眼路由表有没有被劫持**：
   ```powershell
   # Windows 看默认路由 0.0.0.0
   route print 0.0.0.0
   ```
   ```bash
   # macOS
   netstat -rn | grep default

   # Linux
   ip route show default
   ```
   如果你没开 TUN 模式，默认路由却指向了某个陌生的虚拟网卡（比如游戏加速器、EasyConnect、WireGuard、Tailscale 残留的网关），出站包全被拐跑了，先把那些网络工具彻底关停或卸载虚拟网卡。

---

## 三、真实内核日志逐行解码

打开客户端的「日志（Logs）」界面，把日志级别临时切到 `debug` 或 `info`，再刷一次网页。别被满屏英文吓到，Mihomo（Clash.Meta）、sing-box、Xray 的核心报错其实就那么七八种，看懂它们比盲试十遍管用。

### 1. `dial tcp 45.xx.xx.xx:443: i/o timeout` 或 `context deadline exceeded`

```text
[WARNING] [TCP] dial GLOBAL (match Match/) 127.0.0.1:53214 --> www.google.com:443 error: dial tcp 45.xx.xx.xx:443: i/o timeout
```

**人话翻译**：内核向节点 IP 的 443 端口发了 SYN 包，但死活没收到回音，一直等到超时。
**排查顺序**：
- 切到手机 4G/5G 热点测同一个节点。如果热点能通，说明当前 Wi-Fi/校园网/公司防火墙把目标端口或 IP 给丢弃（Drop）了。
- 如果热点也不通，换订阅里其他地区的节点测试。单个节点这样是那台机器挂了；全订阅所有节点都这样，去查订阅是不是过期没更新（IP 早就换了），或者机场入口全线故障。

### 2. `connectex: No connection could be made because the target machine actively refused it`

```text
ERROR outbound/trojan[HK-01]: dial tcp 118.xx.xx.xx:20443: connectex: No connection could be made because the target machine actively refused it.
```

**人话翻译**：数据包确实到达了对方服务器，但对方服务器回了一个 `RST`（连接被拒绝），说明那个端口上现在根本没有代理服务端在跑。
**常见原因**：
- 机场换了端口，你的本地订阅还是旧的——立刻刷新订阅（刷新失败看 [订阅更新排查指南](/help/subscription/)）。
- 你连的是中转机，中转面板刚好重启或端口转发规则掉了。

### 3. `EOF` / `unexpected EOF` / `wsarecv: An existing connection was forcibly closed by the remote host`

```text
[WARNING] [TCP] dial Proxy --> github.com:443 error: read tcp 192.168.1.5:54112->103.xx.xx.xx:443: wsarecv: An existing connection was forcibly closed by the remote host.
```

**人话翻译**：TCP 三次握手成功了，但刚准备开始协议握手或发数据时，连接被粗暴掐断。
**四大高发根因**：
1. **密码 / UUID / 流量鉴权失效**：你的套餐到期了、流量用光了，或者后台重置了订阅密码，服务端校验不通过直接断连。
2. **协议参数错配**：比如服务端开了 TLS 或换了 WebSocket `path`，本地还是老配置。
3. **系统时间差超过 90 秒**：VMess 服务端直接掐掉过期时间戳的请求，表现出来就是 `EOF`。
4. **中间链路主动重置（GFW RST 或企业上网行为管理拦截）**：尤其常见于裸奔的旧协议或特征明显的 SNI，中间设备伪造 RST 包把连接双向打断。

### 4. `tls: first record does not look like a TLS handshake`

```text
ERROR outbound/vless[JP-02]: tls: first record does not look like a TLS handshake
```

**人话翻译**：客户端以为对面说的是 TLS 加密语言，结果对面回过来的是一段明文（常见是 HTTP 报错页面、校园网登录认证页的 302 跳转，或者服务端那个端口压根没开 TLS）。
**怎么修**：
- 先确认你所在的 Wi-Fi（酒店、机场、校园网）是不是掉了网页认证，随便开一个 `http://neverssl.com` 看看会不会弹出登录框。
- 检查是不是公司内网有透明网关在做强制劫持。
- 刷新订阅，核对节点是不是服务端关了 TLS 而本地还开着，或者端口串了。

### 5. `x509: certificate has expired or is not yet valid` / `certificate signed by unknown authority`

```text
[ERROR] dial Proxy error: x509: certificate signed by unknown authority
```

**人话翻译**：TLS 证书校验没过。
**怎么修**：
- 看到 `expired or is not yet valid`，90% 是本机系统时间错了（少部分是机场自己忘了续签域名证书）。
- 看到 `unknown authority`，重点查你电脑上有没有装**卡巴斯基、ESET、火绒、360 或公司安全代理（如 Zscaler、深信服）**——它们会开启“HTTPS/加密连接扫描”，用自己的根证书做中间人解密，结果代理内核不认这套自签名根证书。去杀毒软件里关闭 HTTPS 扫描，或把代理客户端加入排除列表。

### 6. `unsupported proxy type` / `unknown outbound type: hysteria2` / `reality-opts` 解析失败

```text
FATAL parse config error: proxy 0: unsupported proxy type: vless
```

**人话翻译**：你的客户端内核太老了！还在用 2023 年停更的原版 Clash for Windows / ClashX / 老版 Clash for Android，根本不认识现在主流机场都在用的 VLESS-REALITY、Hysteria2、TUIC v5。
**怎么修**：别折腾旧客户端了，直接迁移到还在活跃维护的 **Mihomo（Clash.Meta）系客户端**（如 Clash Verge Rev、Mihomo Party、FlClash）或 **sing-box 系客户端**。

### 7. UDP 协议类报错：`quic: timeout: no recent network activity` / `authentication failed`

```text
ERROR outbound/hysteria2[SG-01]: quic: timeout: no recent network activity
```

**人话翻译**：Hysteria2 / TUIC 这类基于 UDP/QUIC 的协议发出去的包石沉大海。
**怎么修**：校园网、公司内网、部分地区的移动/电信宽带会对高并发 UDP 实施严格限速甚至直接封杀。遇到这个报错，先切到基于 **TCP 443 端口**的 Trojan 或 VLESS-REALITY 节点测试；如果 TCP 节点秒连而 UDP 全死，就是当前网络环境封了 UDP，日常用 TCP 节点即可。

---

## 四、五大操作系统专属修复方案

同样的“连不上”，在不同系统上的坑位完全不一样。按你正在用的设备直接对症下药：

### Windows 10 / 11

1. **放行 Windows Defender 防火墙与第三方杀软**：
   很多用户安装客户端后只点了“允许访问专用网络”，结果连到公司或咖啡馆 Wi-Fi（被 Windows 识别为“公用网络”）时，内核直接被防火墙按死。
   打开「Windows 安全中心 → 防火墙和网络保护 → 允许应用通过防火墙」，找到客户端主程序以及内核进程（`mihomo.exe`、`sing-box.exe`、`xray.exe`、`v2ray.exe`），把**专用**和**公用**两列全部勾上。如果装了火绒/卡巴斯基/ESET，关闭“加密流量扫描 / Web 防护拦截”或将代理内核加入信任区。
2. **修复 UWP 应用（微软商店、Copilot、部分内置应用）无法连接**：
   Windows 的 UWP 应用默认运行在沙盒里，禁止访问 `127.0.0.1` 本地回环，所以开了系统代理它们也连不上。在客户端设置里找到 **UWP 工具 / 回环豁免（Loopback Exemption）**，勾选对应应用保存，或者直接切到 [TUN 模式](/help/tun/) 一劳永逸。
3. **清理 Hyper-V / WSL2 端口保留冲突**：
   前文提过，如果内核日志报 `forbidden by its access permissions`，执行 `netsh interface ipv4 show excludedportrange protocol=tcp` 检查监听端口是否撞车，把客户端端口改到 `20000` 以上（如 `27897`）即可避开。
4. **彻底清理冲突软件残留**：
   UU 加速器、雷神加速器、EasyConnect、GlobalProtect、ZeroTier、Tailscale、Cloudflare WARP 都会改系统路由或创建虚拟网卡。排查时不要只点关闭窗口，去任务管理器确认它们的后台服务已停止，或者在「控制面板 → 网络连接」里先禁用它们的虚拟网卡再测。

### macOS

1. **检查隐藏的系统代理与多网卡配置**：
   macOS 的代理是按网络接口（`Wi-Fi`、`USB 10/100/1000 LAN`、`Thunderbolt Bridge`）分别保存的。很多人插拔扩展坞换了网口，旧接口的代理没同步过来。在终端运行：
   ```bash
   scutil --proxy
   ```
   核对 `HTTPProxy`、`HTTPPort`、`SOCKSProxy`、`SOCKSPort` 是否与你客户端实际监听的地址端口一致。
2. **修复内核 Helper 提权失效**：
   升级完 macOS 大版本后，Mihomo / Clash Verge Rev 的后台提权服务（Service / Helper）经常失效，导致内核起不来或 TUN 报错。去客户端设置里点击「卸载服务模式」再重新「安装服务模式」，输入开机密码重新授权。
3. **排查 macOS 防火墙与第三方拦截工具**：
   如果你装了 Little Snitch、LuLu、Radio Silence 这类出站防火墙，检查是否误拦截了内核的对外连接。此外，去「系统设置 → 隐私与安全性 → 本地网络」里，确保你的代理客户端拥有本地网络访问权限（macOS Sequoia 15+ 极易因没给本地网络权限导致代理连不上局域网或本地端口）。

### Android

1. **关闭电池优化与后台限制（最常见“锁屏就断、切回连不上”）**：
   国产定制系统（MIUI/HyperOS、ColorOS、OriginOS、HarmonyOS）杀后台极其凶狠，经常把代理内核进程冻住，结果通知栏 VPN 钥匙图标还在，但数据一滴都过不去。进入系统「应用管理 → 你的代理 App → 耗电管理/电池」，设为**无限制 / 允许完全后台行为**，并在最近任务界面给它加上小锁。
2. **关闭或调整系统「私人 DNS（Private DNS）」**：
   进入「设置 → 网络和互联网 → 私人 DNS」。如果手动填了 `dns.google` 或 `one.one.one.one`，在某些未接管 DoT 853 端口的代理配置下，域名解析会直接死锁。排查时先改为**自动**或**关闭**。
3. **检查 Wi-Fi 高级设置里的手动代理残留**：
   如果之前在当前 Wi-Fi 下配过抓包工具（Charles/Fiddler）或局域网共享代理，去 Wi-Fi 详情页确认代理设为「无」。
4. **分应用代理与 VPN 槽位冲突**：
   Android 同一时间只允许一个 VPN 应用接管流量。如果你开了 AdGuard、国家反诈/公司 MDM、或者游戏加速器，它们会把代理客户端的 VPN 槽位顶掉。另外检查代理客户端里的「分应用代理（绕过/仅代理模式）」，别不小心把浏览器加进了绕过列表。

### iOS / iPadOS

1. **重装或重建系统 VPN 描述文件**：
   Shadowrocket、Stash、Quantumult X、Sing-box 偶尔在 iOS 升级或频繁切网后，会出现 VPN 开关一直转圈、点了立刻弹回关闭的“假死”现象。进入 iOS「设置 → 通用 → VPN 与设备管理 → VPN」，把对应 App 的配置点进去删掉，再回到 App 里重新开启并输入面容/密码重建配置。
2. **检查「蜂窝网络」与「本地网络」权限**：
   去 iOS「设置」滑到底部找到代理 App，确认「无线数据」勾选了**无线局域网与蜂窝数据**（被误关蜂窝数据会导致一出门用 5G 就全部连不上），同时开启「本地网络」权限。
3. **留意「按需连接（Connect On Demand）」与低电量模式**：
   部分 App 开启了“按需连接”，在 Wi-Fi 与 5G 切换瞬间如果触发了旧路由缓存，会出现几分钟连不上的假断网。关闭再重开一次飞行模式，或者暂时关闭按需连接即可恢复。
4. **Shadowrocket 专属检查**：
   在「配置」页面确认当前生效的规则配置没有损坏；去「设置 → 延迟测试方法」把测试方式从 `TCP` 改成 `CONNECT`，避免只测了端口通不通却没测协议握手。

### Linux（Ubuntu / Debian / Arch / Fedora）

1. **桌面代理与终端环境变量完全是两套东西**：
   在 GNOME/KDE 设置里打开系统代理，Chrome 可能会走代理，但终端里的 `curl`、`apt`、`git`、`docker` 很多时候根本不理会。先在终端跑 `env | grep -i proxy` 看看有没有残留的错误环境变量；需要走代理时显式导出：
   ```bash
   export http_proxy="http://127.0.0.1:7897"
   export https_proxy="http://127.0.0.1:7897"
   export all_proxy="socks5h://127.0.0.1:7897"
   ```
   或者直接以 root / `CAP_NET_ADMIN` 权限运行 TUN 模式。
2. **防火墙 `ufw` / `firewalld` / `nftables` 拦截**：
   如果开了 `ufw` 默认拒绝入站或转发，局域网共享代理或 TUN 转发可能会被挡住。运行 `sudo ufw status verbose` 检查规则，必要时放行对应端口或虚拟网卡（如 `sudo ufw allow in on Meta`）。
3. **精简容器或最小化系统缺少 CA 根证书**：
   在极简版 Debian/Alpine 或刚装好的服务器上跑代理客户端，如果日志全报 `x509: certificate signed by unknown authority`，往往是系统里压根没装根证书包。执行 `sudo apt update && sudo apt install -y ca-certificates`（CentOS/Fedora 用 `dnf install ca-certificates`）即可。

---

## 五、怎么判断是不是上游机场本身炸了？

工程师排错最怕一件事：**死磕自己电脑半天，结果是上游机场自己跑路、被墙或者中转机炸了。**

如果下面这四条命中了三条以上，别再折腾本地配置了，问题 100% 在上游服务商：

1. **手机 4G/5G 热点 + 另一台设备同样连不上**：排除了你家宽带、路由器和电脑系统的所有嫌疑。
2. **同一订阅下，不同地区、不同协议的节点大面积报 `i/o timeout` 或 `EOF`**：单个节点挂是运维日常，全线飘红通常是中转入口 IP 被批量拉黑、国内入口机房拔线，或者机场主欠费停机。
3. **用 `nslookup` / `dig` 查节点域名，解析出来全是同一个国内中转 IP，且 `Test-NetConnection` / `nc` 测该 IP 的端口直接超时**：典型单入口中转机场一挂全挂的通病。
4. **机场官网面板打不开、工单几天没人回、Telegram 通知频道长期静默，或者晚高峰一到 20:00 就全线丢包断连**：这是典型的超售严重或运维摆烂信号。

遇到这种情况，靠改客户端参数是救不回来的。建议保留一个备用的稳定订阅，选型时重点看对方是不是多入口容灾、有没有稳定的专线/优化线路，以及长期口碑和实测数据。你可以直接参考本站持续跟踪整理的 [机场排行榜](/airport/ranking/)，或者在 [机场品牌档案](/brands/) 里翻一翻各家机场的线路架构、入口冗余和历史故障记录，挑一家靠谱的作为主力或备份，比每天修节点省心太多。

---

## 六、最容易踩的四个误区

- **误区一：节点列表测出绿色的 60ms，就觉得肯定能打开网页。**
  测速是内核直接发包探测，跟浏览器能不能把流量交给内核是两码事。只要系统代理没开、端口写错、或者浏览器插件拦胡了，测速 10ms 网页照样报 `ERR_PROXY_CONNECTION_FAILED`。
- **误区二：连不上就勾上 `skip-cert-verify: true`（跳过证书验证）。**
  除非你 100% 确认是自建节点用了自签名证书，否则千万别拿它当万能药。它不仅掩盖了系统时间错乱、中间人劫持等真问题，还会直接把你的 TLS 安全校验废掉。
- **误区三：觉得开两个 VPN/代理软件叠加能“更稳更快”。**
  两套网络接管工具同时开，只会互相抢占系统代理和默认路由，轻则全部 `EOF`，重则路由环路直接把网卡打死。任何时候只保留一套代理在跑。
- **误区四：单节点连不上就卸载客户端重装。**
  重装客户端既不会让远程宕机的服务器复活，也不会自动清掉坏掉的浏览器扩展或系统时间偏差。先看日志、先跑 `curl`，能省下 90% 的无效操作。

---

## 七、验证彻底恢复的三个动作

修完别急着关页面，花 30 秒做完下面三步验收，确认不是“假恢复”：

1. **命令行复测**：跑一遍 `curl.exe -I -x http://127.0.0.1:<你的端口> https://www.google.com/generate_204`，确认 1–3 秒内稳定吐出 `HTTP/2 204`（或访问目标站点返回 `200`/`301`）。
2. **浏览器无痕窗口双测**：开一个无痕/隐私窗口（彻底撇开缓存和扩展），同时开一个国内站（比如知乎/B 站，确认分流没误杀国内直连）和一个海外站（比如 GitHub/YouTube，确认代理真正接管）。
3. **盯 10 秒客户端「连接」与「日志」面板**：确认目标请求正确命中了你期望的策略组，出口节点显示正常，日志里不再刷出成片的 `EOF`、`i/o timeout` 或 `x509` 报错。到这里，这起连接故障才算真正闭环。
