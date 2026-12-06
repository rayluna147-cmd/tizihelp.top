---
title: "sing-box 详解：新一代通用代理平台架构、Hysteria2/TUIC 支持与 SRS 规则集实战"
description: "深度解析 sing-box 通用代理平台的模块化架构、SRS 二进制规则集（.srs）的内存优势、对 Hysteria2/TUIC/VLESS Reality/SS2022/WireGuard 的原生支持，附 1.11+ 现代 JSON 配置骨架、CLI 校验命令及与 Mihomo/Xray 的工程选型对比。"
section: "protocol"
categoryLabel: "协议知识"
contentType: "技术百科"
directAnswer: "sing-box 是由 SagerNet 团队主导开发的下一代开源通用代理平台内核（并非某一种单独的加密协议）。它用 Go 语言从零重构，把客户端内核、服务端程序、高性能 DNS 分流引擎、TUN 虚拟网卡以及 Shadowsocks（含 SS2022）、VMess、VLESS（含 Reality）、Trojan、Hysteria2、TUIC、WireGuard 等全套现代协议统一在单个二进制文件中；凭借紧凑的 SRS 二进制规则集（.srs）与极低内存占用，它在 iOS 50MB 扩展限制环境、低配 OpenWrt 软路由以及跨平台统一架构上优势尤为突出。"
keywords:
  - "sing-box"
  - "sing-box 架构"
  - "Hysteria2"
  - "TUIC"
  - "SRS 规则集"
  - "通用代理内核"
  - "sing-box 配置"
  - "sing-box vs Mihomo"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "26 分钟"
manualCode: "PR-05"
featured: true
order: 75
draft: false
schemaType: "TechArticle"
faqs:
  - q: "sing-box 是一种新的代理协议，还是像 Clash / V2Ray 一样的客户端内核？"
    a: "sing-box 是通用代理平台内核（与 Mihomo、Xray-core 处于同一生态位），而不是某一种单独的传输协议。你可以用同一个 sing-box 二进制既当客户端又当服务端，在里面自由混用 Shadowsocks、SS2022、Trojan、VMess、VLESS Reality、Hysteria2、TUIC、WireGuard 等所有主流协议。"
  - q: "sing-box 和 Mihomo（Clash.Meta）到底有什么区别，普通人该选哪一个？"
    a: "两者都是目前最顶尖的现代代理内核。Mihomo 延续了 Clash YAML 配置体系，与市面上绝大多数机场的 Clash 订阅开箱即用，上手门槛最低；sing-box 采用严格的 JSON 规范、原生的 .srs 二进制规则集和官方图形客户端（SFA/SFI/SFM），在低内存设备（iOS 扩展、百元路由器）、多协议前瞻落地和单内核统一架构上优势明显。想省心直导入机场订阅选 Mihomo；注重极低内存占用、玩 OpenWrt HomeProxy 或偏好官方 Apple/Android 统一客户端选 sing-box。"
  - q: "为什么网上随便搜的一份 sing-box JSON 配置，放进新版客户端一启动就报错？"
    a: "sing-box 上游迭代非常激进，几乎每隔几个大版本（如 1.8 到 1.10 再到 1.11+）都会正式废弃旧字段写法——例如移除了内置 geoip/geosite 数据库改用 SRS rule_set，路由里的 dns-out / block 出站演进成了 route action（hijack-dns / sniff / reject）。直接照搬一两年前的旧模板必然触发配置校验失败，最稳妥的方法是用 sing-box check -c config.json 校验报错行，或通过活跃维护的 GUI 与订阅转换工具生成最新格式。"
  - q: "为什么说 sing-box 对 Hysteria2 和 TUIC 的原生集成特别重要？"
    a: "早年想用 Hysteria 或 TUIC，要么得装各自独立的专用客户端，要么靠外部插件进程转发，没法和主流分流规则无缝联动。sing-box 从底层深度整合了基于 quic-go 的统一 QUIC 传输栈，让用户可以在同一个分流引擎里把 Hysteria2/TUIC 节点和 Trojan/SS/VLESS 节点放进同一套策略组里自由切换或互为备份。"
  - q: "普通用户必须自己手写几百行 sing-box JSON 配置文件吗？"
    a: "完全不需要。虽然 sing-box 的原生配置文件是严格 JSON（不支持注释且容错极低），但现在主流图形客户端（Hiddify、Karing、GUI.for.SingBox、NekoBox）都能直接导入机场提供的 Clash 或通用订阅链接并自动在内部转译为 sing-box 配置；越来越多机场也开始直接下发原生 sing-box 订阅链接。"
  - q: "为什么 sing-box 下载远程 .srs 规则集时经常卡住，导致首次启动很慢？"
    a: "远程 .srs 规则集通常托管在 GitHub 上。如果在 rule_set 里没有正确配置 download_detour 指向代理出站，或者配置了指向需要代理却又依赖规则集才能解析的循环路径，就会出现首次拉取超时。确保为远程 rule_set 指定明确可用的代理出站（或使用稳定的国内可达镜像），并在本地缓存生效后即可秒开。"
sources:
  - label: "sing-box 官方文档与配置规范"
    type: "官方资料"
    url: "https://sing-box.sagernet.org/"
    note: "涵盖 sing-box 入站、出站、路由动作（Route Action）、SRS 二进制规则集、DNS 分流及 TUN 模式完整规格。"
  - label: "Hysteria 2 官方协议技术规范"
    type: "官方资料"
    url: "https://v2.hysteria.network/"
    note: "定义 Hysteria2 基于 QUIC / HTTP3 伪装与 Brutal 拥塞控制的传输机制。"
  - label: "TUIC v5 协议设计与开源实现文档"
    type: "官方资料"
    note: "说明 TUIC 基于 QUIC 0-RTT 握手与原生 UDP 中继的低延迟传输架构。"
  - label: "TiziHelp 协议对比与机场排行调研"
    type: "本站独立测试"
    url: "/airport/ranking/"
    note: "验证 sing-box 与主流机场订阅的兼容性及多端运行表现。"
relatedUrls:
  - title: "主流代理协议综合对比与选型"
    url: "/protocol/compare/"
  - title: "V2Ray / VMess / VLESS 与 Reality 解析"
    url: "/protocol/v2ray/"
  - title: "Shadowsocks（SS）AEAD 与 SS2022 详解"
    url: "/protocol/ss/"
  - title: "Trojan 协议 TLS 伪装与回落机制"
    url: "/protocol/trojan/"
  - title: "TUN 模式原理与常见故障排查"
    url: "/help/tun/"
  - title: "机场综合排行与选型参考"
    url: "/airport/ranking/"
targetUrl: "/protocol/sing-box/"
---

## 实体定义：sing-box 到底是什么，为什么能迅速站稳主流？

在原版 Clash 内核停止维护之后，整个开源代理工具生态很快分化并收敛为两大现代主力核心：**Mihomo（原 Clash.Meta）** 和 **sing-box**。

很多刚接触它的用户会误以为 sing-box 是一种像 VLESS 或 Trojan 那样的加密协议。其实不是——**sing-box 是一个用 Go 语言编写的通用代理平台内核（Universal Proxy Platform）**，由 SagerNet 团队主导从零重构。你可以把同一个 `sing-box` 二进制文件装在 Windows、macOS、Linux、Android、iOS、Apple TV 和 OpenWrt 软路由上，既能拿它当客户端分流上网，也能直接扔到海外 VPS 上当多协议服务端。

它之所以能在短短几年里成为 iOS 开发者、OpenWrt 软路由玩家和一线网络工程师的心头好，是因为它直击了老一代代理内核积攒多年的三个老大难问题：

1. **彻底根治低内存设备的 OOM（内存溢出）顽疾**：iOS 系统的 VPN 扩展进程（`PacketTunnelProvider`）有一条死命令——内存占用超过 **50MB** 就立刻被系统强杀断网；很多百元级 OpenWrt 路由器总共也就 128MB 到 256MB 内存。老式内核每次启动都要把几十 MB 的 `geosite.dat` / `geoip.dat` 规则库完整解压进内存，再叠加几百个连接并发，极易原地崩盘。sing-box 通过从底层重写数据结构和引入 **SRS 二进制规则集**，把常驻内存压到了极低水平。
2. **终结“插件拼装”的碎片化时代**：早年你想同时用 Shadowsocks、VLESS、Hysteria2 和 WireGuard，经常需要在客户端里外挂好几个第三方二进制插件进程，流量来回跨进程转发，既费电又难排错。sing-box 把全套现代协议原生编译进同一个 Go 核心里，共享同一套底层 TLS、uTLS、QUIC 和多路复用栈。
3. **坚持严格的工程规范与前瞻架构**：sing-box 宁可承受大版本升级时“废弃旧字段”的阵痛，也要保持配置文件和路由管道的逻辑纯粹，不背历史包袱。对开发者和自动化运维工具来说，这种严格 JSON 架构反而极其好维护。

---

## 核心架构深度拆解

### 1. 清晰的模块化管道：`Inbound → DNS / Sniff → Router → Outbound`

sing-box 的内部数据流非常干净，没有任何隐式魔法，所有行为都在配置文件里明明白白地串联起来：

```text
[流量入口 Inbounds: TUN 虚拟网卡 / Mixed 混合端口 / TPROXY]
                           │
                           ▼
        [Route Actions: hijack-dns (劫持DNS) / sniff (协议嗅探)]
                           │
        ┌──────────────────┴──────────────────┐
        ▼                                     ▼
[DNS 分流引擎]                         [路由规则引擎 Router]
(FakeIP / DoH / DoT / DoQ / ECS)       (SRS 二进制规则集 / 进程 / 端口 / IP)
                                              │
                     ┌────────────────────────┼────────────────────────┐
                     ▼                        ▼                        ▼
               [direct 直连]           [action: reject]        [代理出站 Outbounds]
                                                            (selector / urltest / detour 链式)
                                                                       │
                                               ┌───────────────────────┴───────────────────────┐
                                               ▼                                               ▼
                                      [TCP 系现代协议]                                 [UDP / QUIC 系现代协议]
                                 SS2022 / Trojan / VLESS Reality / VMess           Hysteria2 / TUIC v5 / WireGuard
```

### 2. SRS 二进制规则集（Rule Set）：为什么它比老式 Geodata 强这么多？

这是 sing-box 在工程上最具含金量的设计之一。早期的 V2Ray 和 Clash 依赖打包成两个巨无霸文件的 `geosite.dat` 和 `geoip.dat`——哪怕你只需要分流“国内直连、AI 工具、Netflix”这三类域名，内核也得把全世界几万条不相关的冷门分类全加载解析一遍。

sing-box 在 1.8 版本引入 **Rule Set（规则集）** 并在后续大版本彻底淘汰了旧式内置 geodata，把分流规则拆分成一个个独立、紧凑的 **`.srs`（sing-box rule-set）二进制文件**：

- **按需加载，内存骤降**：你需要什么业务就引用对应的 `.srs`（比如 `geosite-cn.srs`、`geosite-category-ai-!cn.srs`、`geosite-netflix.srs`），完全不加载无用规则。
- **底层 Trie 压缩与毫秒级冷启动**：`.srs` 文件在构建阶段就提前编译成了优化的二进制匹配结构，客户端启动时无需耗费大量 CPU 去解析几万行纯文本正则或 YAML，直接映射进内存即可实现微秒级域名/IP 检索。
- **远程热更新与自定义编译**：支持配置 `update_interval`（例如每 24 小时自动从远端拉取最新规则集）实现无感热更新；如果你有公司内网或自维护的私有域名列表，还可以直接用 `sing-box rule-set compile my-rules.json` 一条命令编译成自己的 `.srs` 文件。

### 3. 1.11+ 新版 Route Action 架构与 DNS 协同

如果你最近自己折腾 sing-box 配置，最容易踩的坑就是拿两年前的旧模板往 1.11+ 新版内核里塞，结果直接启动报错。理解了它的演进逻辑，你就能一眼看懂新版配置：

- **旧版写法**：在 `outbounds` 里必须专门定义一堆假出站（`type: "dns"`、`type: "block"`），再在 `inbound` 里写 `sniff: true`，在 `route.rules` 里把 DNS 流量指向 `dns-out`、把广告指向 `block`。
- **现代新版写法（1.11+）**：把这些非真正出站的行为全部收归为 **`route.rules` 里的 `action`（路由动作）**——例如 `{ "action": "sniff" }` 负责嗅探真实域名， `{ "protocol": "dns", "action": "hijack-dns" }` 负责接管 DNS 请求， `{ "rule_set": ["ads"], "action": "reject" }` 负责拦截广告。这样 `outbounds` 里留下的全都是实打实的出站节点和策略组，架构清爽得多。
- **精细化 DNS 模块**：sing-box 的 DNS 引擎支持 `DoH`、`DoT`、`DoQ`（DNS over QUIC）、`FakeIP` 以及 `client_subnet`（EDNS Client Subnet）。你可以精确规定“国内域名走阿里/腾讯 DoH 直连解析，海外域名走远程加密 DNS 或 FakeIP 交给海外落地节点解析”，从根源上杜绝国内外 CDN 调度错位和 DNS 污染。

### 4. 内置高性能 TUN 透明代理栈

sing-box 内置的 TUN 入站同时支持 `system`、`gvisor`、`mixed` 三种协议栈（原理与 Windows/macOS 排障细节详见 [TUN 模式原理与常见故障排查](/help/tun/)），并且原生提供 `auto_route`、`strict_route` 和 `route_exclude_address` 参数，能把局域网网段、Tailscale 的 `100.64.0.0/10` 网段和容器子网优雅地排除在虚拟网卡之外。

---

## 重点支持的现代高速协议：Hysteria2、TUIC 与链式 WireGuard

除了对 **Shadowsocks（AEAD / SS2022）**、**VMess**、**VLESS（含 XTLS-Vision 与 Reality）** 和 **Trojan** 的全面支持，sing-box 最受追捧的能力在于它把 **QUIC/UDP 高速协议** 和 **WireGuard 链式落地** 做到了无缝一体。

### 1. Hysteria2（高丢包公网直连救星）
- **底层机制**：跑在 UDP 之上的标准 QUIC + HTTP/3，支持伪装回落为合规的 HTTP/3 网站，外观隐蔽性比一代大幅提升。核心武器是 **Brutal 拥塞控制**——结合用户声明的 `up_mbps` 和 `down_mbps` 带宽上限，按固定目标速率叠加丢包补偿强行发包，不因跨境公网出现 5%–15% 丢包就退避降速。
- **sing-box 出站配置示例**：
  ```json
  {
    "type": "hysteria2",
    "tag": "hy2-us-01",
    "server": "example.com",
    "server_port": 443,
    "up_mbps": 50,
    "down_mbps": 200,
    "password": "your-strong-password",
    "tls": {
      "enabled": true,
      "server_name": "example.com"
    }
  }
  ```
- **实操忠告**：`up_mbps` 和 `down_mbps` 务必按你家里真实宽带的上下行如实填写（甚至略保守一点），千万别瞎填 `1000` 试图“超频”，那样只会触发暴力重传和运营商 UDP QoS 限速反噬。

### 2. TUIC v5（低延迟并发与移动漫游利器）
- **底层机制**：同样基于 QUIC（UDP），但默认采用温和的 **BBR / Cubic** 拥塞控制，避免了对共享网络和运营商限速策略的过度刺激。它的强项在于 **0-RTT 快速握手**、消除单连接内多流队头阻塞，以及支持 `udp_relay_mode` 切换为 `native`（原生 QUIC 数据报转发，适合语音与游戏）。
- **sing-box 出站配置示例**：
  ```json
  {
    "type": "tuic",
    "tag": "tuic-jp-01",
    "server": "jp.example.com",
    "server_port": 443,
    "uuid": "00000000-0000-0000-0000-000000000000",
    "password": "your-password",
    "congestion_control": "bbr",
    "udp_relay_mode": "native",
    "zero_rtt_handshake": true,
    "tls": {
      "enabled": true,
      "server_name": "jp.example.com",
      "alpn": ["h3"]
    }
  }
  ```

### 3. 原生 WireGuard + `detour` 链式落地（高阶玩家最爱）
在 sing-box 里，任何出站节点都可以加一行 `"detour": "前置节点tag"` 实现链式转发。比如你可以把一条稳定的中转机场 Trojan/SS 节点设为前置，再在后置挂一个 Cloudflare WARP 或独享静态住宅 IP 的 `wireguard` / `socks` / `shadowsocks` 节点，专门用来给 Claude 或高风控业务提供 100% 干净独享出口。整个链路全在 sing-box 单内核内部完成，不需要开两套客户端互相串接。

### 4. `sing-mux` 多路复用与 `padding` 填充的工程取舍
sing-box 自研了一套统一的多路复用模块 **`sing-mux`**（支持 `h2mux`、`smux`、`yamux`），并且支持在出站节点里配置 `"padding": true` 对多路复用帧做随机长度填充，以对抗针对包长分布的统计分析。但在实际配置时必须守住边界：
- **适合开启的场景**：服务端同样运行 sing-box（或完整支持 sing-mux 的现代服务端），底层是低丢包的 IEPL/IPLC 专线或优质中转，且你经常需要同时并发打开大量网页或 API 短连接，开启 `h2mux` 可以明显减少重复 TLS 握手。
- **严禁叠加的场景**：不要给 **VLESS + XTLS-Vision** 开多路复用（协议设计上明确冲突）；不要给 **Hysteria2** 和 **TUIC** 开多路复用（QUIC 底层天生自带无队头阻塞多流复用，应用层再套一层纯属拖慢速度）；在丢包率较高的普通公网直连 TCP 线路上也不要盲目开 Mux，否则一个丢包会卡死整条复用隧道里的全部连接。另外，sing-box 虽然支持配合 Linux 服务端内核模块运行 `TCP Brutal`，但因为涉及服务端编译安装内核模块且通用机场几乎不开放该特性，普通用户日常完全无需折腾。

---

## 进阶分流技巧：按进程排除、Wi-Fi SSID 回家直连与日志排障

sing-box 的路由引擎除了支持 `.srs` 域名和 IP 规则集，还内置了几个在日常多设备切换里极其好用的匹配器：

1. **按进程名 / Android 包名精准绕过**：在 Windows/macOS/Linux 上用 `process_name`（如 `["qbittorrent.exe", "BaiduNetdisk.exe"]`），在 Android 端用 `package_name` 直接把国内网盘、BT 下载工具、大型游戏更新器和国内银行 App 路由到 `direct`，既省去代理内核拆包转发的 CPU 开销，又防止银行 App 触发安全告警。
2. **利用 `wifi_ssid` 实现“回家自动直连、出门自动接管”**：如果你家里已经在 OpenWrt 软路由上跑了全屋透明代理，手机和笔记本在家里连着自家 Wi-Fi 时如果还开着本机代理，流量就会先在手机加密一次、到了软路由再过一遍规则，纯属多余且耗电。在 sing-box（尤其是官方 SFI/SFM/SFA 客户端）的 `route.rules` 顶部加一条 `{ "wifi_ssid": ["MyHomeWiFi_5G"], "outbound": "direct" }`，手机只要一连上家里 Wi-Fi 就自动全部直连交给软路由统一处理，一走出家门切到 5G 或咖啡馆 Wi-Fi 立刻无缝恢复手机端分流，彻底告别每天进出门手动开关代理。
3. **30 秒精准定位分流规则有没有命中**：觉得某个网站（比如 Gemini 或 Netflix）没按预期走指定策略组时，不要瞎猜配置。临时把 `log.level` 从 `info` 调成 `debug`（或者在 Clash API 面板的「连接 / 日志」页观察），重新刷新一次目标网页，日志里会逐行打印出 `inbound -> sniffed domain -> matched rule -> outbound` 的完整链路。看一眼它到底命中了哪一条规则，或者根本没嗅探出域名（比如被浏览器自带的 DoH 绕过了），30 秒就能一针见血改好。

---

## 现代 sing-box 客户端精简生产级配置骨架（1.11+ 规范）

虽然普通用户可以通过 GUI 自动生成配置，但看懂一份干净的 1.11+ 规范骨架，能让你在遇到报错或做软路由精细调优时心里完全有底：

```json
{
  "log": {
    "level": "info",
    "timestamp": true
  },
  "dns": {
    "servers": [
      {
        "tag": "dns_remote",
        "address": "https://1.1.1.1/dns-query",
        "detour": "Proxy"
      },
      {
        "tag": "dns_direct",
        "address": "https://223.5.5.5/dns-query",
        "detour": "direct"
      },
      {
        "tag": "dns_fakeip",
        "address": "fakeip"
      }
    ],
    "rules": [
      { "outbound": "any", "server": "dns_direct" },
      { "rule_set": "geosite-cn", "server": "dns_direct" },
      { "query_type": ["A", "AAAA"], "server": "dns_fakeip" }
    ],
    "fakeip": {
      "enabled": true,
      "inet4_range": "198.18.0.0/15"
    },
    "strategy": "ipv4_only"
  },
  "inbounds": [
    {
      "type": "mixed",
      "tag": "mixed-in",
      "listen": "127.0.0.1",
      "listen_port": 7897
    },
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
        "100.64.0.0/10"
      ]
    }
  ],
  "outbounds": [
    {
      "type": "selector",
      "tag": "Proxy",
      "outbounds": ["Auto-Best", "Node-HK-01", "Node-SG-01", "Node-US-01"],
      "default": "Auto-Best"
    },
    {
      "type": "selector",
      "tag": "AI-Services",
      "outbounds": ["Node-US-01", "Node-SG-01"],
      "default": "Node-US-01"
    },
    {
      "type": "urltest",
      "tag": "Auto-Best",
      "outbounds": ["Node-HK-01", "Node-SG-01"],
      "url": "https://www.gstatic.com/generate_204",
      "interval": "5m"
    },
    { "type": "direct", "tag": "direct" }
  ],
  "route": {
    "auto_detect_interface": true,
    "rules": [
      { "action": "sniff" },
      { "protocol": "dns", "action": "hijack-dns" },
      { "ip_is_private": true, "outbound": "direct" },
      { "rule_set": "geosite-ai-non-cn", "outbound": "AI-Services" },
      { "rule_set": ["geosite-cn", "geoip-cn"], "outbound": "direct" }
    ],
    "rule_set": [
      {
        "tag": "geosite-ai-non-cn",
        "type": "remote",
        "format": "binary",
        "url": "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-category-ai-!cn.srs",
        "download_detour": "Proxy"
      },
      {
        "tag": "geosite-cn",
        "type": "remote",
        "format": "binary",
        "url": "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-cn.srs",
        "download_detour": "Proxy"
      },
      {
        "tag": "geoip-cn",
        "type": "remote",
        "format": "binary",
        "url": "https://raw.githubusercontent.com/SagerNet/sing-geoip/rule-set/geoip-cn.srs",
        "download_detour": "Proxy"
      }
    ],
    "final": "Proxy"
  }
}
```

---

## 工程师必备：sing-box 命令行诊断与运维工具箱

不管你是自己跑 OpenWrt、Linux 服务器还是在 Windows/macOS 上排错，下面这五条官方自带的 CLI 命令能帮你省掉 80% 的盲试时间：

```bash
# 1. 检查内核版本号以及编译时开启的功能标签（Tags）
# 务必确认输出里包含 with_quic、with_utls、with_gvisor、with_clash_api，缺少对应 tag 协议会直接报错
sing-box version

# 2. 启动前严格校验 JSON 语法、规则引用与版本废弃字段警告（排错第一神技）
sing-box check -c config.json

# 3. 一键格式化凌乱的 JSON 配置文件
sing-box format -c config.json -w

# 4. 将自定义 JSON 规则源码编译为紧凑的 .srs 二进制规则集（或反向解包排查规则内容）
sing-box rule-set compile custom-rules.json -o custom-rules.srs
sing-box rule-set decompile custom-rules.srs -o inspect-rules.json

# 5. 自建服务端时直接生成标准的 Reality X25519 密钥对、UUID 或 SS2022 随机 PSK
sing-box generate reality-keypair
sing-box generate uuid
sing-box generate rand --base64 16
```

只要养成每次改完配置先跑一遍 `sing-box check -c config.json` 的习惯，几乎所有括号漏写、字段拼错和版本废弃问题都会在启动前被精确指出具体行号。

---

## 深入实战：sing-box 的四大核心工程用法

光看懂客户端基础骨架还不够。真正把 sing-box 用顺手的老玩家，通常会在下面四个高频实战场景里把它彻底榨干。

### 1. 善用 `experimental`：用 `cache_file` 解决重启丢状态与 FakeIP 错乱

很多新手手写完 sing-box 配置后，总觉得用起来别扭：每次重启软件或路由器，自己在面板里手动切好的“AI-Services → 美国节点”又自动弹回默认节点了；而且重连后浏览器里开着的网页要等十几秒才恢复响应。

原因就是忘了在配置顶层开启 `experimental.cache_file` 和 `experimental.clash_api`：

- **`cache_file`（持久化缓存数据库）**：开启后，sing-box 会在本地生成一个轻量 `cache.db`（基于 bbolt），自动记住三件极其重要的事：
  1. **记忆策略组选择**：你上次在 `selector` 策略组里选了哪个节点，重启后自动恢复，不用重新点一遍；
  2. **`store_fakeip: true`（持久化 FakeIP 映射表）**：客户端重启后，浏览器和系统里还没过期的 `198.18.x.x` 假地址依然能精准映射回原本的域名，彻底消除重启后瞬间“断网几秒”的卡顿感；
  3. **`store_rdrc: true`（缓存被拒绝的 DNS 记录）**：减少重复触发无效或被屏蔽域名的解析请求，进一步省电省流量。
- **`clash_api`（兼容现代 Web 控制面板）**：打开 `external_controller` 后，你就能直接在浏览器里用 **Zashboard**、**MetaCubeXD** 或 **Yacd** 面板像操作 Clash 一样直观地测延迟、切策略组、看实时连接流向和排查规则命中。如果部署在软路由上开放给局域网访问（`0.0.0.0:9090`），务必配好 `secret` 访问密钥，并且绝不要把 9090 端口暴露到公网 WAN 口。

### 2. 一机多协议并行：把 sing-box 当作轻量全能服务端

除了当客户端，sing-box 在海外 VPS 服务端同样极具优势。早年大家为了在一条线路上兼顾“TCP 443 稳态保底”和“UDP 443 弱网加速”，不得不在同一台 Linux 服务器上同时装 `xray`、`hysteria` 和 `shadowsocks-rust` 三个独立服务，管三份配置、盯三个进程。

用 sing-box 当服务端，**单个二进制进程就能在同一个 `inbounds` 数组里同时监听 TCP 443（VLESS + Reality）和 UDP 443（Hysteria2 或 TUIC v5）**，甚至再多开一个内网/中转专用的 SS2022 端口，所有流量共享同一份用户路由规则、日志管道和出站分流（例如服务端直接把 OpenAI/Netflix 流量通过 `detour` 转给解锁落地）。

在 Linux 服务器上用 `systemd` 托管 sing-box 服务端时，有三个运维细节直接决定长期稳定性：
1. **调高文件描述符上限**：在 systemd 单元文件的 `[Service]` 段加上 `LimitNOFILE=infinity`（或至少 `1048576`），防止高并发连接时触发 `too many open files` 导致新连接全被拒。
2. **安全组与防火墙双向核对**：很多人在 VPS 上同时配了 TCP 443 和 UDP 443，结果 VLESS 通了、Hysteria2 死活不通，排查半天发现云厂商控制台的安全组只放行了 TCP 443，压根没放行 UDP 443（或者忘了放行端口跳跃使用的 UDP 范围）。
3. **实时盯日志定位握手异常**：直接运行 `journalctl -u sing-box -f --no-pager` 看服务端实时输出，客户端发来的 SNI、ShortID、密钥或时间戳偏差报错在服务端日志里写得一清二楚。

### 3. OpenWrt 软路由与低内存设备的极限调优

在 128MB 或 256MB 内存的入门级 OpenWrt 路由器（搭配 **HomeProxy** 插件）上跑 sing-box，想做到连续运行几个月不死机、不 OOM，记住三条铁律：

1. **用 `GOMEMLIMIT` 给 Go 运行时戴上紧箍咒**：Go 语言的垃圾回收（GC）默认偏向“多占点内存换取更少回收次数”，在 128MB 小路由器上很容易还没来得及触发 GC 就先撞上 Linux 内核的 OOM Killer 被强杀。在启动脚本或 systemd 服务中注入环境变量 `GOMEMLIMIT=64MiB`（按设备剩余可用内存酌情设为总可用内存的 60%–70%），就能让 Go 运行时在逼近红线前主动积极回收内存，稳定性立竿见影。
2. **只挂必要 `.srs` 规则集，别贪多**：普通家庭全屋分流，只需要 `geosite-cn.srs`、`geoip-cn.srs` 再加一两个常用的 AI/流媒体 `.srs` 就足够精准。千万别往百元路由器里塞十几个几十万条的巨型广告屏蔽大列表，真要挡广告直接交给局域网里的 AdGuard Home 或客户端浏览器插件更合适。
3. **注意 `cache.db` 的存放路径**：OpenWrt 很多硬路由用的是寿命有限的 SPI Flash 闪存，如果开启了频繁写入的 `cache_file`（尤其是高频记录 FakeIP 映射），不要放在闪存持久化分区里日夜擦写，直接指向内存盘 `/tmp/sing-box-cache.db`（重启动作少的话放 U 盘或软路由 SSD 才更稳妥）。

### 4. 大版本破坏性变更迁移速查表（1.8 → 1.10 → 1.11+）

sing-box 新手踩坑率最高的问题，就是从搜索引擎抄了一份老教程里的 JSON，结果新版内核直接拒绝启动。下面这张对照表整理了从 1.8 到 1.11+ 最常触发报错的字段演进，报错时直接按行替换即可：

| 旧版写法（已废弃或移除） | 新版标准写法（1.11+） | 变更背后原因 |
| :--- | :--- | :--- |
| `route.rules` 中使用 `geosite: ["cn"]` / `geoip: ["cn"]` | 改为 `rule_set: ["geosite-cn", "geoip-cn"]` 并引用 `.srs` | 彻底淘汰庞大的内置 `.db` 数据库，大幅降低内存占用 |
| `outbounds` 中定义 `{ "type": "dns", "tag": "dns-out" }` | 删除该出站，在 `route.rules` 中写 `{ "protocol": "dns", "action": "hijack-dns" }` | DNS 劫持属于路由动作而非真正的外部出站 |
| `outbounds` 中定义 `{ "type": "block", "tag": "block" }` | 删除该出站，在 `route.rules` 中写 `{ "action": "reject" }` | 拦截拒绝属于路由动作，简化出站列表 |
| `inbounds` 内配置 `"sniff": true` 与 `"sniff_override_destination": true` | 移至 `route.rules` 顶部写 `{ "action": "sniff" }` | 协议嗅探统一交由路由管道控制，支持按条件精细触发 |
| `tun` 入站使用 `"inet4_address": "172.19.0.1/30"` | 合并为数组字段 `"address": ["172.19.0.1/30"]` | 统一 IPv4 与 IPv6 地址数组写法，减少冗余键名 |
| 在各处依赖隐式默认路由解析代理服务器域名 | 明确配置 `dns.rules` 与 `domain_resolver` 指定直连解析器 | 避免规则集下载和节点域名解析陷入死循环 |

---

## 普通用户如何零门槛接入商用机场订阅？

看到这里你可能会问：“原理我都懂了，但我只是想在手机和电脑上导入机场订阅稳定用，不想天天跟 JSON 和版本变更较劲，怎么接入 sing-box 最省心？”

目前有三条成熟路径，按动手能力从低到高排序：

1. **首选（零门槛）：直接用支持自动转译的现代 sing-box 图形客户端**
   像 **Karing**（覆盖 iOS / macOS / Windows / Android）和 **Hiddify**，内部已经帮你封装好了订阅解析器和最新版 sing-box 内核。你从机场后台复制最通用的 Clash 订阅链接或 Base64 订阅链接直接粘贴进去，客户端会自动在本地生成匹配当前内核版本的标准 JSON 与 `.srs` 规则集，升级内核时也会同步更新配置模板，完全不用自己操心语法变更。
2. **次选（原生体验）：使用机场后台直接提供的 `sing-box` 专属订阅**
   越来越多主流服务商已经把原生 sing-box 订阅做进了用户面板。如果你在 iPhone/Mac/Apple TV 上用官方的 **SFI / SFM / SFT**，直接导入机场给的 sing-box 远程配置链接即可；如果某天升级官方 App 大版本后发现机场下发的旧模板报废弃字段错误，再切到下面第三条路径自己微调即可。
3. **进阶（完全掌控）：用 Sub-Store 搭配自定义 sing-box 模板**
   如果你同时订阅了两三家不同机场，想把不同商家的节点合并进同一套 `AI-Services`、`Streaming`、`Proxy` 策略组，并且精确控制哪几个节点走链式落地，业内最优雅的做法是用 **Sub-Store** 把多源订阅统一汇聚、过滤、重命名后，套用维护活跃的 1.11+ sing-box 模板一键输出给全平台所有设备。

---

## sing-box vs Mihomo（Clash.Meta）vs Xray-core 深度对比

| 对比维度 | sing-box | Mihomo（Clash.Meta） | Xray-core |
| :--- | :--- | :--- | :--- |
| **核心定位** | 下一代全能通用代理平台（客户端 + 服务端） | 延续 Clash 生态的规则分流代理内核 | 前沿抗封锁协议研发引擎（VLESS / Reality / XHTTP 发源地） |
| **配置文件格式** | 严格标准 JSON（无注释，适合程序生成与校验） | YAML（人类可读性最好，机场订阅通用度最高） | JSON（路由表达强，但缺少策略组概念） |
| **规则与内存控制** | **SRS 二进制规则集（.srs）**，低内存设备体验极佳 | **MRS 二进制规则集（.mrs）** + Rule-Provider，现成规则生态最全 | `geosite.dat` / `geoip.dat` |
| **现代协议覆盖** | **极全**（SS2022、VLESS Reality、Trojan、Hysteria2、TUIC、WireGuard） | **极全**（覆盖绝大多数现代 TCP 与 QUIC 协议） | 侧重 VLESS / VMess / Trojan / SS / Reality / XHTTP（不含 Hy2/TUIC） |
| **官方图形客户端** | 官方维护 **SFA（Android）/ SFI（iOS）/ SFM（macOS）/ SFT（Apple TV）** | 依赖活跃第三方 GUI（Clash Verge Rev、Mihomo Party、FlClash 等） | 依赖第三方 GUI（v2rayN、v2rayNG 等） |
| **上手门槛与维护成本** | 偏高（版本迭代快、偶有破坏性配置变更） | **最低**（机场一键导入、覆写脚本生态最成熟） | 中等（客户端侧一般由 GUI 屏蔽底层细节） |

**务实的选型结论**：
- 如果你主要在 **Windows / macOS 桌面端** 用商用机场，不想研究 JSON 字段变更，**Mihomo 系（Clash Verge Rev / Mihomo Party）** 是最省心的首选；
- 如果你追求 **苹果生态全家桶官方客户端（iPhone + iPad + Mac + Apple TV 统一 SFI/SFM/SFT）**，或者在 **低内存 OpenWrt 路由器（HomeProxy）** 上跑全屋分流，又或者喜欢用 **Hiddify / Karing** 这种跨平台一键客户端，**sing-box** 绝对是目前最优雅的底层选择。

---

## 全平台客户端生态与商用机场订阅接入指南

目前 sing-box 的周边生态已经非常完善，不需要任何人手搓配置。不同平台的代表客户端各有侧重，可以直接对照下表按习惯选择：

| 客户端名称 | 支持平台 | 是否原生支持 Clash 订阅自动转译 | 核心特点与适用人群 |
| :--- | :--- | :---: | :--- |
| **官方 sing-box（SFI / SFM / SFT / SFA）** | iOS / macOS / Apple TV / Android | 否（需标准 sing-box JSON 或 Sub-Store 输出） | 官方亲儿子，内存控制极致、紧跟最新内核特性、支持 Apple TV，适合熟悉配置模板或机场提供原生订阅的玩家 |
| **Karing** | iOS / macOS / Windows / Android | **是**（支持 Clash / sing-box / Base64 混用） | 界面直观，上手门槛极低，适合希望“全平台一款软件统一操作且免手写 JSON”的普通用户 |
| **Hiddify** | Windows / macOS / Linux / Android / iOS | **是**（内置订阅转换与规则集） | 开源免费、跨平台体验一致，默认自动开启最优分流与 TUN 接管，适合轻度折腾用户 |
| **GUI.for.SingBox** | Windows / macOS / Linux | **是**（支持订阅解析与图形化规则编辑） | 桌面端功能非常全面，支持内核版本切换、插件扩展和精细编辑，适合桌面端进阶玩家 |
| **NekoBox for Android** | Android | **是**（支持多种协议与订阅格式） | 安卓老牌高自由度客户端，支持精细分应用代理、自定义路由和链式转发 |
| **HomeProxy / PassWall2** | OpenWrt 软路由 | 支持（HomeProxy 偏向标准 sing-box 分流） | HomeProxy 专为 sing-box 打造，界面干净、资源占用极低，是 OpenWrt 软路由的现代首选 |

**关于商用机场订阅接入 sing-box 的两个实用建议**：
1. 购买机场服务前，先看后台订阅中心是否直接提供 **`sing-box` 原生订阅** 或标准 Clash 订阅（通过 Karing / Hiddify / Sub-Store 可自动无损转成最新 sing-box JSON）。
2. 别因为 sing-box 支持 Hysteria2 和 TUIC，就盲目只找纯 Hysteria2 直连小机场。前文在 [主流代理协议综合对比](/protocol/compare/) 里已经拆解过，真正决定日常晚高峰稳不稳的还是底层中转/专线质量，sing-box 跑优质中转的 SS/Trojan 节点同样丝滑省电。结合本站 [机场综合排行](/airport/ranking/) 和 [品牌档案库](/brands/) 整理出的 6 家上榜服务：
   - **日常全平台稳定主力与高性价比年付**：优先对比 **光年梯**（优惠码 `GNT80`，89 元年付 / 18 元 120G）和 **极连云**（优惠码 `JLY888`，96 元年付 / 不限时 399 元 600G，特别适合在 sing-box 里当常驻低频保底或 AI 专用副线）；
   - **晚高峰大带宽下载、4K 流媒体与多地区解锁**：重点关注 **快狸**（优惠码 `kl888`，15 元起 / 灵狸 35 元 250G）和 **速界**（优惠码 `sujie888`，15 元起 / 极速版 25 元 130G）；
   - **轻中度月付试水或补充多端备用线路**：**边缘节点**（优惠码 `xk808`，25 元 100G）和 **可信云**（优惠码 `kxy80`，15 元 60G / 25 元 150G）门槛友好，适合先按月导入你的 sing-box 客户端实测一周。

---

## 五个 sing-box 实战排障高频陷阱

1. **陷阱一：升级内核版本后突然无法启动（废弃字段报错）**
   sing-box 从 1.8 到 1.10 再到 1.11+ 的演进过程中，逐步移除了旧式 `geoip`/`geosite`、出站 `block`/`dns` 以及 `inbound` 级别的 `sniff` 参数。升级客户端内核后如果报错，不要盲目删配置，先看日志里哪一行提示 `deprecated` 或 `unknown field`，或者更新你的 GUI / Sub-Store 转换模板到匹配当前大版本的脚本。
2. **陷阱二：首次启动下载远程 `.srs` 规则集死锁**
   如果你把远程 GitHub 的 `.srs` 规则集 `download_detour` 设成了 `direct`，国内直连 GitHub 经常超时导致规则集下载失败；但如果设成了 `Proxy`，而 `Proxy` 节点域名本身的解析又依赖还没下完的规则集，就会形成“先有鸡还是先有蛋”的死锁。正确做法是确保 `dns.rules` 最顶部有一条 `{ "outbound": "any", "server": "dns_direct" }`，让代理服务器自身的域名始终先走国内直连 DoH 解析，这样 `Proxy` 能立刻连上并顺畅拉回所有远程 `.srs` 规则集。
3. **陷阱三：自己下载的精简版二进制缺少编译标签（Build Tags）**
   如果你在 Linux 或路由器上自己手动编译或下载了精简版 `sing-box`，启动 Hysteria2、TUIC 或 Reality 节点时可能报 `QUIC is not included in this build` 或 `uTLS is not included in this build`。运行 `sing-box version` 核对编译 Tags，务必使用官方 Release 带有完整 `with_quic,with_utls,with_gvisor,with_clash_api,with_wireguard` 标签的发行包。
4. **陷阱四：在 sing-box 里配置 Clash API 面板（Yacd / Metacubexd）连不上**
   sing-box 原生兼容 Clash 外部控制面板，需要在配置顶层 `experimental.clash_api` 中设置 `external_controller: "127.0.0.1:9090"`（软路由供局域网访问时改为 `0.0.0.0:9090` 并务必加上 `secret` 密码，同时在路由器防火墙仅限 LAN 口访问）。
5. **陷阱五：开启 FakeIP 后未把局域网与本地探活域名排除**
   开启 FakeIP 时，记得在 `dns.rules` 中把局域网域名（`*.lan`、`*.local`）和微软网络探活域名（`msftconnecttest.com`、`msftncsi.com`）优先路由给 `dns_direct`，避免 Windows 出现“小地球无网络图标”或局域网设备解析错乱。

---

## 四个关于 sing-box 的常见认知误区

1. **误区一：“sing-box 是不是把老 Clash 彻底取代了，用 Mihomo 就落伍了？”**
   完全没有这回事。sing-box 和 Mihomo（Clash.Meta）如今是平分秋色的双主力内核，两者在核心协议支持上几乎齐头并进。Mihomo 在 YAML 可读性、现成机场订阅一键直连和覆写脚本生态上依然具备极高便利性；sing-box 则在架构整洁度、低内存控制（尤其是 iOS 与百元路由器）和官方多端统一客户端上更胜一筹。按自己手头的设备选最趁手的就行，没必要搞阵营对立。
2. **误区二：“JSON 配置文件里加了 `//` 注释，为什么客户端直接报语法错误？”**
   标准 JSON 规范本身不支持 `//` 或 `/* */` 注释，也不允许最后一个元素后面多留一个逗号（Trailing Comma）。虽然 sing-box 内核在部分场景支持 JSONC，但很多第三方前端解析器或严格校验工具遇到注释或尾随逗号就会直接罢工。写完配置养成用 `sing-box check -c config.json` 验一遍的习惯，能避开 99% 的低级语法雷。
3. **误区三：“把所有能找到的 `.srs` 规则集全挂上去，分流就越精准”**
   规则集不是越多越好。你用不到的冷门海外服务规则集挂十几个上去，不仅拖慢首次下载和热更新速度，还会白白增加手机扩展的内存压力。精简到 `geosite-cn`、`geoip-cn`、常用 AI 规则集和常用流媒体规则集这四五个核心 `.srs`，剩下的海外流量交给 `final: "Proxy"` 兜底，才是最轻快、最不容易出 bug 的做法。
4. **误区四：“开了 sing-box 的 TUN 模式，就不用管系统代理了——把两个一起开着更保险”**
   和所有现代内核一样，在桌面端开了 sing-box 的 TUN 模式后，应当把操作系统的「系统代理」彻底关闭（二选一）。同时开启不仅徒增一层本地转发开销，还容易在排查网络问题时把你自己绕晕。

---

## 上线验收：五步确认你的 sing-box 环境健康运行

配置跑起来以后，花一分钟按下面五步做个完整闭环验收，确保没有暗伤：

1. **静态语法与版本无警告**：在终端运行 `sing-box check -c config.json`，确认退出码为 `0` 且日志里没有成片的 `deprecated` 废弃字段警告（有警告尽早按前文迁移表替换，免得下次升级内核直接起不来）。如果是在无头 Linux 服务器或软路由上部署，还可以顺手执行 `sing-box version` 核对二进制是否完整编入了 `with_quic`、`with_utls`、`with_gvisor` 和 `with_clash_api` 标签，避免上线后切到 Hysteria2 或 Reality 节点时才临时发现编译特性缺失导致报错。
2. **确认 `.srs` 规则集加载成功且未卡下载**：查看启动日志，确认每一个 `remote` rule-set 都正常下载或命中了 `cache.db` 本地缓存，没有出现 `download rule-set timeout`。如果在首次冷启动阶段因为直连拉取 GitHub 缓慢导致超时，可以临时把 `download_detour` 指向已连通的代理出站，或先在本地电脑下载好 `.srs` 文件后改用 `type: "local"` 指向本地路径，等链路跑顺再切回远程热更新。
3. **验证分流与防泄露**：访问国内网站确认命中 `direct`、访问海外常规站点命中 `Proxy`、访问 ChatGPT / Claude / Gemini 命中独立的 `AI-Services` 固定干净节点（细节参考 [AI 工具与海外流媒体分流指南](/guides/ai-streaming-network/)），同时确认未发生本地 DNS 或 IPv6 泄露。遇到任何异常，先看日志里有没有打印 `dns` 解析失败或 `outbound` 握手报错，再用命令行 `curl.exe -I --connect-timeout 8 https://www.google.com` 交叉验证到底是分流规则没命中，还是上游节点本身离线。
4. **检查常驻内存与重启记忆**：在任务管理器、OpenWrt 后台或 iOS 状态里观察空载及高并发时的内存占用，重启一次客户端确认上次选中的策略组节点被 `cache_file` 准确记住。如果在 OpenWrt 上跑了几周发现内存缓慢上涨，优先检查是否忘记配置 `GOMEMLIMIT` 环境变量，或者是否在 `rule_set` 里挂了过多体积庞大的第三方全量广告屏蔽列表；对于 iOS 端用户，如果偶尔遇到切换蜂窝网络与 Wi-Fi 时扩展进程重载，可以在 SFI 设置里确认已开启按需连接（On-Demand）并精简非核心规则集。
5. **保持内核与配置模板版本同步**：sing-box 上游开发节奏很快，大版本更新经常伴随字段清理与性能优化。最稳妥的长期维护习惯是**不要跨两三个大版本盲目原地替换单个二进制文件却不改配置文件**——要么跟着 Karing、Hiddify、HomeProxy 这类活跃维护的 GUI 同步升级，要么在手动升级内核前先备份旧配置、用新版 `sing-box check -c config.json` 跑通校验再正式切换。做到这五步，你的 sing-box 环境就真正进入了“装好忘掉、常年稳跑”的理想状态。
