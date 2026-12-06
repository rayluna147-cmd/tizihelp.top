---
title: "Clash 客户端生态与迁移全指南（原版归档与 Mihomo 演进说明）"
description: "系统梳理 Clash 代理内核的架构设计、原版停止维护后的生态演进路线，以及桌面端与移动端向 Clash Meta (Mihomo) 与 Clash Verge Rev 平滑迁移的实操方法。"
section: "clients"
categoryLabel: "客户端百科"
contentType: "教程"
directAnswer: "原版 Clash 内核（Dreamacro/clash）已于 2023 年底正式归档停更，不再支持 VLESS Reality、Hysteria2 等新一代传输协议。当前所有标称「Clash 兼容」的订阅与客户端，实际运行核心均已演进为 Clash Meta（现更名为 Mihomo）。新用户应直接选用内置 Mihomo 内核的 Clash Verge Rev（桌面端）、Clash Meta for Android / FlClash（安卓）或 Stash（iOS/macOS）。"
keywords:
  - "Clash"
  - "Clash 客户端"
  - "Clash 停更迁移"
  - "Clash YAML 配置"
  - "Mihomo"
  - "Clash Verge Rev"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "18 分钟"
manualCode: "CL-01"
featured: true
order: 11
draft: false
schemaType: "TechArticle"
faqs:
  - q: "原版 Clash 已经停止维护了，手头的 Clash 订阅链接还能直接用吗？"
    a: "可以。Mihomo（原 Clash Meta）对原版 Clash 的 YAML 配置文件保持高度向后兼容。绝大多数机场提供的 Clash 订阅链接可以直接导入到 Clash Verge Rev、Stash 或 FlClash 中正常使用，无需手动重写配置。"
  - q: "为什么旧版 Clash 导入机场订阅后提示「Unsupported proxy type」？"
    a: "这是因为订阅中包含了 VLESS、Hysteria2 或 TUIC 等原版 Clash 内核从未实现的协议。解决方法不是修改订阅，而是将客户端升级为内置 Mihomo 内核的新一代客户端（如 Clash Verge Rev）。"
  - q: "Clash 的「规则模式」「全局模式」和「直连模式」在实际使用中有什么区别？"
    a: "规则模式（Rule）按配置文件中的域名/IP 规则自动分流，国内直连、海外走代理，是日常默认模式；全局模式（Global）将几乎所有流量强制转发到指定的单一代理节点，容易拖慢国内网站访问；直连模式（Direct）则绕过代理节点直接发出流量，常用于排查是否是节点故障。"
  - q: "Clash 的系统代理（System Proxy）和 TUN 模式应该选哪一个？"
    a: "日常浏览器与常规应用使用系统代理即可，配置简单且不涉及虚拟网卡权限；如果需要使用终端命令行、游戏客户端、UWP 应用或不遵循系统代理设置的桌面软件，则建议开启 TUN 模式以实现三层虚拟网卡级接管。"
  - q: "在搜索引擎上搜到的「Clash 中文官网」下载的安装包安全吗？"
    a: "极不安全。原版 Clash 从未设立过所谓的「中文官网」，搜索引擎靠前的第三方下载站常捆绑广告程序甚至木马。获取任何 Clash 生态客户端，都应优先核对对应开源项目的官方 GitHub Releases 页面或官方应用商店。"
sources:
  - label: "Clash / Mihomo 生态历史归档与公开文档"
    type: "官方资料"
    note: "核对原版 Clash 归档状态、YAML 配置规范及 Mihomo 向后兼容说明。"
  - label: "TiziHelp 客户端兼容性交叉验证记录"
    type: "本站独立测试"
    note: "验证常见 Clash YAML 订阅在 Mihomo 内核下的协议解析与分流行为。"
relatedUrls:
  - title: "Clash Verge (Rev) 桌面端安装与 TUN 配置手册"
    url: "/clients/clash-verge/"
  - title: "Clash Meta (Mihomo) 内核解析与生态对照"
    url: "/clients/clash-meta/"
  - title: "Clash for Windows 历史归档与安全迁移指南"
    url: "/clients/clash-for-windows/"
  - title: "Clash 订阅导入与规则配置说明"
    url: "/subscription/clash/"
targetUrl: "/clients/clash/"
---

## 1. 先把「Clash」拆开看：内核、外壳与配置规范的三层边界

帮朋友排查代理故障时，最常听到的一句话就是“我装了 Clash，怎么订阅导不进去”。但追问一句“你装的是哪个 Clash”，对方往往答不上来。因为在国内技术圈子里，“Clash” 这个名字实际上被混用在了三个完全不同的层面上：

1. **底层代理内核（Core）**：一个没有界面的命令行二进制程序。它负责读取 YAML 配置文件，在本地打开监听端口或拉起虚拟网卡，执行 DNS 查询、规则匹配、加密封装，再把数据包发往远端节点。
2. **图形化前端（GUI Client）**：用户日常点开看到的桌面软件或手机 App。它本身不直接处理加密流量，而是把内核打包在内部，帮你管理订阅 URL、画延迟测速图表、点选节点、开关系统代理，顺便提供配置覆写界面。
3. **YAML 配置规范（Clash Schema）**：由原版 Clash 奠定的一套结构化配置文件语法，核心由 `proxies`（节点池）、`proxy-groups`（策略组）、`rules`（分流规则）和 `dns`（域名解析）几大块组成。因为可读性强、机场面板好生成，它早已变成行业里最通用的订阅下发格式之一。

把这三层分清楚，后面所有的版本混乱就迎刃而解了。

### 原版归档之后，生态到底发生了什么

2023 年 11 月，原版开源内核 `Dreamacro/clash` 与闭源增强版 `Clash Premium` 同步停止开发并删库归档。紧接着，围绕原版内核生长出来的几款老牌前端——包括 Windows 端装机量最大的 Clash for Windows、macOS 上的 ClashX 以及安卓端的 Clash for Android——陆续停更或停止分发。

很多人以为 Clash 就此死掉了，其实只是“原版内核 + 老外壳”退出历史舞台。Clash 留下的配置规范和生态惯性太大了，社区分支 **Clash.Meta** 顺理成章地接过了全部维护担子。为了避免和旧项目名称纠缠，Clash.Meta 后来正式改名为 **Mihomo**。

站在 2026 年的时间节点上看，Clash 生态的分水岭非常清晰：

- **历史遗留（已停更，不建议新装）**：原版 Clash / Clash Premium 内核，以及 Clash for Windows、ClashX、旧版 Clash for Android。
- **现役主力（活跃维护）**：Mihomo 内核，以及基于它构建的 **Clash Verge Rev**、**Mihomo Party**、**FlClash**、**Clash Meta for Android**，还有 iOS/macOS 商业端完整兼容 Clash YAML 的 **Stash**，以及软路由上的 OpenClash / Nikki。

所以当你现在去搜“Clash 下载”时，千万别去翻老掉牙的安装包，更不要碰搜索引擎里那些自称“Clash 中文官网”的站点。你真正要找的，是**内置 Mihomo 内核的现役图形客户端**。

---

## 2. 数据包在 Clash 里的完整生命周期

只靠背“规则模式怎么点、全局模式怎么切”，遇到稍微复杂一点的网络环境还是会抓瞎。花几分钟理顺一个数据包从浏览器发出到最终抵达目标服务器的完整路径，你就能自己判断绝大多数问题出在哪个环节。

### 2.1 入站（Inbound）：流量是怎么被接管进来的

Clash 内核启动后，会在本机监听一个本地端口。现代配置通常直接用一个 `mixed-port`（混合端口，Clash Verge Rev 默认 `7897`，老版 CFW 默认 `7890`），同一个端口同时兼容 HTTP 和 SOCKS5 两种代理协议。

电脑或手机里的应用流量，主要有两条路进入这个内核：

- **路径 A：系统代理（System Proxy）**  
  GUI 客户端会去修改操作系统的网络设置（Windows 改注册表 `Internet Settings`，macOS 改 `networksetup`），告诉系统“以后发 HTTP/HTTPS/SOCKS 请求，都先丢给 `127.0.0.1:7897`”。  
  - **优点**：极其轻量，不需要管理员权限，也不碰系统路由表，开关瞬间生效，极少和公司 VPN 或局域网打架。  
  - **短板**：它全靠应用程序“自觉”。Chrome、Edge、Safari、Telegram 这类乖孩子会老老实实读系统代理，但 Windows 终端里的 `git`、`curl`、`pip`、Docker、绝大多数 PC 游戏、微软商店 UWP 应用以及大量 UDP 通信软件，根本不看系统代理设置，流量会直接绕开 Clash 裸奔出去。

- **路径 B：TUN 虚拟网卡（三层流量接管）**  
  内核通过 Wintun（Windows）或 utun（macOS/Linux）在操作系统里虚拟出一块网卡，并把系统的默认路由指向这块虚拟网卡。这样一来，无论上层应用支不支持代理，只要它往外发 TCP、UDP 甚至 ICMP 数据包，操作系统底层都会统统拐进 Clash 内核。  
  - **优点**：彻底解决终端、游戏、UWP 和冷门软件不走代理的痛点，真正做到“全系统按规则分流”。  
  - **代价**：权限要求高（Windows 需要管理员权限或安装 Service Mode 后台服务），且接管了路由表后，如果电脑上同时开着 Tailscale、WireGuard、ZeroTier 或企业 SSL VPN，两块虚拟网卡抢路由很容易直接断网。

### 2.2 DNS 解析与 Fake-IP：分流准不准全看这一步

在代理架构里，DNS 是最容易出玄学故障的模块。当你在浏览器输入 `www.google.com` 时，应用必须先拿到一个 IP 才能建连。Clash 处理这一步主要有两种模式：

#### 1) `redir-host`（真实 IP 模式）
内核拦截 DNS 请求，发给自己配置的上游 DNS，拿回目标域名的真实 IP，再交给应用程序；等应用带着这个 IP 发起连接时，内核根据域名和 IP 执行分流规则。
- **体感特点**：抓包或 `ping` 看到的都是真实公网 IP，排查直观，对局域网设备、游戏联机几乎没有副作用。
- **硬伤**：国内直连域名要查国内 DNS，海外域名要查海外 DNS，如果本地运营商存在 DNS 抢答或污染，极易拿到一个假 IP，进而导致 GeoIP 规则误判；另外每次建连前都得等一次真实的远程 DNS 往返，首包延迟会略高。

#### 2) `fake-ip`（虚拟 IP 映射模式）
现代 Clash 配置的默认主流方案。当应用查询 `github.com` 时，内核根本不去等远端 DNS 返回，而是瞬间从保留地址段（默认 `198.18.0.1/16`）里挑一个虚拟 IP（比如 `198.18.0.12`）塞回给应用，同时在内存里记一张映射表：`198.18.0.12 <-> github.com`。
等应用拿着 `198.18.0.12` 发来 TCP/UDP 连接时，内核查表还原出原始域名 `github.com`：
- 如果规则命中 `DIRECT`（直连），内核这时才用国内 DNS 解析出真实 IP 直连出去；
- 如果规则命中 `Proxy`（代理），内核直接把**域名本身**连同请求发给远端代理节点，让海外节点在当地做 DNS 解析。

这套机制有两个巨大好处：**一是彻底避开本地 DNS 污染，二是几乎省掉了本地解析耗时**。但它的副作用也很典型——如果你在局域网里 `ping` 一个域名，返回的是 `198.18.x.x`；某些检测真实 IP 的网游反作弊系统、部分国内银行安全控件、或者局域网内的 `.lan` / `.local` 设备会因此报错。所以凡是开启 `fake-ip`，配置里都必须维护一份干净的 `fake-ip-filter` 白名单，把 NTP 时间同步、局域网域名、STUN 打洞域名放回真实 IP 解析。

### 2.3 规则引擎：`no-resolve` 到底在省什么

Clash 的 `rules` 列表严格遵循**自上而下、首次命中即停止**的顺序。常见规则类型包括：

- `DOMAIN` / `DOMAIN-SUFFIX` / `DOMAIN-KEYWORD`：按完整域名、域名后缀、关键词匹配。
- `IP-CIDR` / `IP-CIDR6` / `GEOIP`：按目标 IP 网段或地理位置数据库匹配。
- `PROCESS-NAME`：按发起连接的本机进程名匹配（如 `qbittorrent.exe` 强制直连）。
- `RULE-SET`：引用外部托管的规则集（`rule-providers`）。
- `MATCH`：兜底规则，必须放在最后一行，用来接管前面都没命中的流量。

写规则时有个老手都知道的细节：**凡是位于前面的 `IP-CIDR` 或 `GEOIP` 规则，如果只是用来兜底或做特定网段分流，且不希望它提前触发本地 DNS 解析，务必加上 `,no-resolve` 参数**。否则内核一碰到 `IP-CIDR` 规则，哪怕目标原本是个海外域名，也会被迫在本地先做一次 DNS 解析拿 IP 来比对，不仅拖慢速度，还可能引发 DNS 泄露。

### 2.4 策略组（Proxy Groups）：为什么不建议乱开负载均衡

规则命中的目标通常不是单个节点，而是一个策略组：

- `select`（手动选择）：你点谁就走谁，最可控。
- `url-test`（自动测速）：内核每隔几分钟（如 `interval: 300`）用组内节点去请求一次 `http://www.gstatic.com/generate_204`，自动切到延迟最低的那个。适合日常查资料、刷网页。
- `fallback`（故障转移）：按节点排列顺序死守第一个，只有第一个彻底超时打不通了，才顺延切到第二个。**这是使用 ChatGPT、Claude、跨境电商后台、银行网站时最稳的策略**——它能保证你的出口 IP 不会因为几毫秒的延迟抖动而在香港、新加坡、日本之间反复横跳，避免触发平台风控封号。
- `load-balance`（负载均衡）：把并发请求分摊到多个节点上。听起来很美，但日常浏览千万别给需要登录态的网站开这个模式，同一秒内你的请求从两个不同国家的 IP 进到同一个网站，轻则掉登录，重则直接锁账号。它只适合无状态的爬虫或分段下载场景。

---

## 3. 协议代差与配置兼容：为什么旧版 Clash 越来越不好用

很多从 2021、2022 年一直用到现在的老用户，最常碰到的困惑是：“我这 Clash 以前好好的，怎么换了个新机场一导入就报错 `Unsupported proxy type`？”

这不是机场订阅坏了，而是原版内核停更三年来，整个代理协议栈已经换代了。看下面这张对照表就很清楚：

| 协议 / 核心能力 | 原版 Clash（已归档） | Clash Premium（已归档） | 现代 Mihomo 内核（活跃维护） |
| :--- | :--- | :--- | :--- |
| Shadowsocks (AEAD) | 支持 | 支持 | 完整支持 |
| Shadowsocks 2022 | **不支持** | **不支持** | **原生支持** |
| VMess / Trojan | 支持 | 支持 | 完整支持 |
| VLESS (XTLS Vision / Reality) | **不支持** | **不支持** | **原生支持** |
| Hysteria / Hysteria2 | **不支持** | **不支持** | **原生支持** |
| TUIC v4 / v5 | **不支持** | **不支持** | **原生支持** |
| WireGuard 出站 | **不支持** | **不支持** | **原生支持** |
| 域名嗅探（Sniffer） | **不支持** | 基础支持 | **完整支持（TLS/HTTP/QUIC）** |
| 二进制规则集（`.mrs`） | **不支持** | **不支持** | **原生支持（极低内存）** |
| 链式代理（`dialer-proxy`） | **不支持** | 仅 Relay 组 | **节点级与组级原生支持** |

现在国内机场后端面板（如 V2Board、Xboard、SSPanel）在分发订阅时，普遍会根据客户端请求头里的 `User-Agent` 来动态下发配置：
- 如果检测到你是旧版 Clash，面板要么把 VLESS / Hysteria2 节点全过滤掉（导致你看到的节点少了一大半，甚至列表为空），要么干脆照常下发导致旧内核直接解析崩溃。
- 如果检测到你是 `clash-verge`、`mihomo`、`FlClash`、`Stash` 等现代客户端，面板才会把完整的 VLESS / Reality / Hysteria2 节点清单吐给你。

所以，继续守着停更的旧内核不仅有安全隐患，还会实打实地让你亏掉机场里最好用的一批线路。

### 3.1 为什么同一个订阅链接，在不同客户端里拉出来的节点数不一样

不少用户在换客户端时会纳闷：“我明明复制的是同一个订阅 URL，为什么在旧电脑的 Clash 里只有 12 个节点，换到新电脑的 Clash Verge Rev 里变成了 38 个？”这背后就是机场面板的 **User-Agent（UA）动态下发机制** 在起作用。

机场常用的开源面板（V2Board、Xboard、SSPanel-UIM）和自建订阅转换后端（Subconverter、Sub-Store）都会在收到 HTTP GET 请求时检查客户端上报的 `User-Agent` 字符串：

- 如果请求头是 `ClashforWindows/0.20.39` 或早期的 `Clash/1.18.0`，后端知道老内核不认 VLESS、Hysteria2、TUIC 和 SS2022，为了防止客户端加载配置文件时直接语法崩溃，后端会主动把这些新协议节点从 YAML 里剔除，只留下老的 Shadowsocks、VMess、Trojan 节点。
- 如果请求头包含 `clash-verge`、`mihomo`、`ClashMeta`、`FlClash` 或 `Stash`，后端就会判定客户端具备完整的新协议解析能力，把全量节点连同 Reality 参数、流控字段一起下发下来。
- 还有一种情况，部分机场为了兼容所有客户端，干脆提供了两条独立的链接：一条标注为「通用/旧版 Clash 订阅」，另一条标注为「Clash Meta / Mihomo 专用订阅」。如果你在新客户端里误贴了老版链接，也会白白少掉一半高速节点。

排查这个问题很简单：在新客户端里右键订阅卡片，检查里面的「User-Agent」设置是否留空（使用客户端默认值，如 `clash-verge/v2.x.x` 或 `clash.meta`），切忌自己乱改成旧版的 `ClashforWindows`，否则等于主动要求机场把好节点藏起来。

### 3.2 常见真实场景应该怎么配策略组，才不会来回手切

拿到一套完整订阅后，很多人的用法还是在 `Proxy` 组里手动点来点去——看剧切香港、用 AI 切美国、打游戏切日本，一天点几十次。其实只要按流量用途拆出四到五个子策略组，日常几乎不需要再碰节点列表：

1. **日常出海（查资料 / GitHub / Google / Stack Overflow）**：用 `url-test` 自动测速组，把香港、台湾、新加坡、日本这些低延迟节点都塞进去，设置 `tolerance: 50`、`interval: 300`。哪条线路晚高峰抖了，内核五分钟内自己切走，完全无感。
2. **AI 工具与风控敏感平台（ChatGPT / Claude / Gemini / 跨境后台）**：**绝对不要用 `url-test`**，也不要混进香港节点。单独建一个 `fallback`（故障转移）组，用正则过滤只保留新加坡、日本、美国节点，按你实测最稳的顺序排好。这样平时死咬第一个节点不动，IP 稳定不触发风控；只有它真挂了才自动切第二个。
3. **流媒体影音（YouTube / Netflix / Disney+）**：建一个 `select` 手动选择组，把原生解锁或高带宽地区节点放进去。因为看 4K 视频对单线吞吐和地区片库有要求，手动定死在某一个地区（比如新加坡或台湾）体验最连贯，不会看到一半切去别的区导致片库字幕消失。
4. **国内大流量与 P2P 下载（Steam 国区下载、网盘、BT/PT、系统更新）**：务必通过 `DOMAIN-SUFFIX` 或 `PROCESS-NAME` 强制指到 `DIRECT`。不少人买了个 100G 月付套餐，两天就把流量跑光了，一查日志发现是开了 TUN 模式后，Windows 更新和 Steam 下载全走了代理。把 `qbittorrent.exe`、`aria2c.exe`、国内镜像站和 Steam 内容 CDN 提前放进直连规则，能省下大量冤枉流量。
5. **公司内网、银行与政务网站**：同样用 `prepend-rules` 写死 `DIRECT`，并把内网域名加进 `fake-ip-filter`，确保单点登录、内网 GitLab、财务网银 U 盾全都不受任何代理干扰。

---

## 4. 一份能直接跑起来的现代 Mihomo 核心配置拆解

虽然大多数人直接用机场下发的订阅，但看懂一份干净的现代配置结构，对你后面写覆写规则、查 DNS 故障非常有帮助。下面是一份去掉了冗余字段、在 Mihomo 内核下久经考验的核心骨架（实际使用时节点列表由订阅或 `proxy-providers` 注入）：

```yaml
mixed-port: 7897
allow-lan: false
bind-address: "127.0.0.1"
mode: rule
log-level: warning
ipv6: false
unified-delay: true
tcp-concurrent: true
find-process-mode: strict

# 外部控制接口，严禁在无 secret 情况下监听 0.0.0.0
external-controller: 127.0.0.1:9090
secret: "change-this-to-your-own-strong-token"

# 域名嗅探：解决部分 App/浏览器绕过本地 DNS 直接连 IP 导致的分流漏判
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

# TUN 虚拟网卡配置（仅在开启 TUN 时生效）
tun:
  enable: false
  stack: system
  dns-hijack:
    - "any:53"
    - "tcp://any:53"
  auto-route: true
  auto-detect-interface: true
  strict-route: true

# DNS 模块：防泄露 + 防机场节点域名解析死循环
dns:
  enable: true
  ipv6: false
  listen: 127.0.0.1:1053
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "localhost.ptlogin2.qq.com"
    - "time.*.com"
    - "ntp.*.com"
    - "+.stun.*.*"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
  # 专门用于解析机场节点自身域名的国内 DNS，避免“先有鸡还是先有蛋”死循环
  proxy-server-nameserver:
    - https://223.5.5.5/dns-query
    - https://doh.pub/dns-query
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  # 海外域名通过代理侧远程 DoH 解析，防止本地 DNS 污染
  nameserver-policy:
    "geosite:cn,private":
      - https://223.5.5.5/dns-query
      - https://doh.pub/dns-query
    "geosite:geolocation-!cn":
      - "https://1.1.1.1/dns-query#Proxy"
      - "https://8.8.8.8/dns-query#Proxy"

# 现代 MRS 二进制规则集示例（启动极快、内存占用极低）
rule-providers:
  private_domain:
    type: http
    behavior: domain
    format: mrs
    url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/private.mrs"
    path: ./ruleset/private_domain.mrs
    interval: 86400
  cn_domain:
    type: http
    behavior: domain
    format: mrs
    url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs"
    path: ./ruleset/cn_domain.mrs
    interval: 86400
  cn_ip:
    type: http
    behavior: ipcidr
    format: mrs
    url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs"
    path: ./ruleset/cn_ip.mrs
    interval: 86400

rules:
  - RULE-SET,private_domain,DIRECT
  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  - RULE-SET,cn_domain,DIRECT
  - RULE-SET,cn_ip,DIRECT,no-resolve
  - MATCH,Proxy
```

重点留意上面配置里的三个细节：
1. **`unified-delay: true` 与 `tcp-concurrent: true`**：前者让测速统一剔除握手差异，更接近真实响应；后者开启 TCP 并发拨号，对多 IP 域名能显著减少抽风感。
2. **`proxy-server-nameserver`**：这是 Mihomo 非常实用的一项改进。如果机场节点的服务器地址是域名，而你把默认 `nameserver` 全填成了海外 DoH，内核启动时想连机场得先解析域名、解析域名又想走代理，直接死锁。单独给节点域名指定阿里/腾讯 DoH 就能彻底根治。
3. **`format: mrs` 二进制规则集**：以前加载几万条文本规则，电脑风扇都要转两下，路由器直接内存溢出；换成预编译的 `.mrs` 格式后，解析速度是毫秒级的，内存占用直接砍掉一大半。

---

## 5. 全平台主力客户端选型与零断网迁移实战

确定了底层认准 Mihomo 内核之后，各个平台选什么前端外壳就非常明确了：

| 设备平台 | 推荐主力客户端 | 底层内核 | 工程定位与选型建议 |
| :--- | :--- | :--- | :--- |
| **Windows / macOS / Linux** | **[Clash Verge Rev](/clients/clash-verge/)** | Mihomo | Rust + Tauri 架构，内存占用远低于旧版 Electron，服务模式与覆写体系成熟，桌面端综合首选。 |
| **Windows / macOS / Linux** | **Mihomo Party** | Mihomo | 针对 Mihomo 深度定制，图形化编辑覆写和 WebDAV 同步体验极佳，适合喜欢精细调教的用户。 |
| **全平台（桌面 + Android）** | **FlClash** | Mihomo | Flutter 编写，桌面和手机交互完全一致，体积轻巧，适合不想在不同设备学两套界面的人。 |
| **Android** | **Clash Meta for Android (CMFA)** | Mihomo | 原生安卓架构，后台保活稳、耗电克制。注意不要下成已经停更的旧版 Clash for Android。 |
| **iOS / iPadOS / macOS** | **Stash** / **[Shadowrocket](/clients/shadowrocket/)** | Clash 兼容 / 自研 | 想直接复用桌面端 Clash YAML 配置选 [Stash](/clients/stash/)；追求买断便宜、开箱即用、协议最全选 Shadowrocket。 |
| **OpenWrt 软路由** | **OpenClash / Nikki** | Mihomo | 局域网透明代理，搞定一台软路由即可覆盖客厅电视、Apple TV、Switch/PS5 等无法装客户端的设备。 |

### 从旧版 Clash 迁移的零断网四步法

很多人卸载旧版 Clash 后发现电脑彻底上不了网，九成是因为顺序搞反了。按下面四步走，三分钟稳妥交接：

1. **先把资产拷出来**：打开旧客户端的 Profiles（配置）页，把正在用的订阅 URL（`https://...`）完整复制到记事本；如果你以前写过 Mixin、Parsers 或自定义直连域名，一并拷出来备份。
2. **先关代理、再退服务、最后退出**：这一步最关键。在旧客户端里先关掉 **System Proxy（系统代理）**；如果开过 TUN 模式，先关掉 TUN，再进服务管理里 **Uninstall** 卸掉后台服务；最后彻底 Quit 退出托盘进程。
3. **验证裸网正常再装新软件**：卸载旧客户端后，先用浏览器打开一个国内网站（比如百度或 B 站）。能秒开，说明系统代理和路由表都清干净了；如果打不开，立刻去 Windows「设置 → 网络和 Internet → 代理」把“使用代理服务器”手动关掉。
4. **从官方渠道安装新客户端并导入**：去 [Clash Verge Rev](/clients/clash-verge/) 对应的 GitHub Releases 页面，认准系统架构下载（Windows 常规选 `x64-setup.exe`，M 芯片 Mac 选 `aarch64.dmg`）。装好后粘贴第一步备份的订阅链接，确认顶部模式为 **Rule（规则）**，打开系统代理即可无缝恢复。

---

## 6. 日常调优与覆写习惯：老手不会踩的四个坑

把客户端跑起来只是第一步，想长期用着省心，养成下面几个习惯能少掉 80% 的折腾：

### 6.1 永远用「覆写（Override）」，别直接改机场源文件
新手最常干的一件事，是右键打开订阅下载下来的 YAML 文件，在里面手动加了两行公司内网直连规则。结果第二天客户端自动更新订阅，机场下发的新文件直接把本地文件盖掉，辛辛苦苦写的规则一夜归零。

正确做法是使用客户端内置的**全局扩展覆写（Merge）**或**扩展脚本（JavaScript）**。比如把不想走代理的域名写进 `prepend-rules`，每次订阅更新时，客户端会自动把你的规则拼到最前面（最高优先级），一劳永逸。

### 6.2 订阅自动更新别设得太勤快
把订阅自动更新间隔设成 `12` 小时（720 分钟）或 `24` 小时（1440 分钟）就足够了。有些用户设成每 15 分钟更新一次，不仅没有任何意义，还可能触发机场面板的频率限制（Rate Limit），反而导致拉取失败。

### 6.3 别迷信测速面板上的“绿色低延迟”
Clash 面板上测出来的毫秒数，本质上是发一个极小的 `204` HTTP 请求测单次响应耗时。它只能说明“这个节点现在活着、入口离你近”，**完全不代表晚高峰 4K 视频不卡，也不代表它能解锁 Netflix 或 ChatGPT**。遇到低延迟但刷视频转圈的情况，老老实实换个地区或换一条线，别死磕数字最小的那一个。

### 6.4 进阶玩法：用 `dialer-proxy` 做链式落地
如果你有固定住宅 IP（家宽 VPS）用来跑风控极严的海外业务，但直连那台家宽速度慢、晚高峰丢包严重，Mihomo 内核原生支持的 `dialer-proxy` 就是绝配：在覆写里把你买的家宽节点写成一个出站，并加上 `dialer-proxy: "香港中转组"`，流量就会先走机场的高速专线到香港，再从香港跳到你的家宽落地机出去——既拿到了高速稳定的跨境链路，又保留了干净的住宅出口 IP。

### 6.5 多订阅聚合与正则过滤：一套配置同时管两家机场
很多跑生产环境或者重度依赖外网工作的用户，手里往往会同时备着一家主力机场和一家备用机场。如果每次主力维护都要手动切 Profiles，不仅麻烦，还会把正在跑的 SSH 或长连接全部打断。Clash / Mihomo 的 `proxy-providers`（外部节点池）配合正则过滤，可以直接把两家机场的节点揉进同一份配置里：

```yaml
proxy-providers:
  main_airport:
    type: http
    url: "https://main-sub.example.com/api/v1/client/subscribe?token=xxx"
    path: ./providers/main.yaml
    interval: 43200
    # 剔除机场常塞进来的“剩余流量/到期时间/官网地址”等伪节点
    exclude-filter: "剩余|到期|官网|重置|流量|套餐|群组"
    health-check:
      enable: true
      url: https://www.gstatic.com/generate_204
      interval: 300

  backup_airport:
    type: http
    url: "https://backup-sub.example.com/api/v1/client/subscribe?token=yyy"
    path: ./providers/backup.yaml
    interval: 86400
    exclude-filter: "剩余|到期|官网|重置|流量|套餐|群组"
    health-check:
      enable: true
      url: https://www.gstatic.com/generate_204
      interval: 600

proxy-groups:
  - name: "主力出海"
    type: select
    proxies:
      - "主力自动"
      - "备用故障转移"
      - "AI 专用落地"

  - name: "主力自动"
    type: url-test
    use:
      - main_airport
    tolerance: 50

  - name: "备用故障转移"
    type: fallback
    proxies:
      - "主力自动"
      - "备用节点池"

  - name: "备用节点池"
    type: url-test
    use:
      - backup_airport
    tolerance: 80

  - name: "AI 专用落地"
    type: fallback
    use:
      - main_airport
      - backup_airport
    # 仅筛选日本/新加坡/美国节点，避开常被 AI 平台屏蔽的地区
    filter: "(?i)日本|JP|新加坡|SG|美国|US"
```

这段配置有两个工程细节很实用：第一，`tolerance: 50`（单位毫秒）代表容差阈值，意思是只要当前节点的延迟不比最快节点慢出 50ms 以上，就不要瞎切换，避免延迟在 42ms 和 45ms 之间来回抖动把网页连接全切碎；第二，用 `exclude-filter` 提前把机场用于展示余额的假节点筛掉，能省去 `url-test` 无意义的超时探测，也让策略组列表清爽很多。

### 6.6 DNS 泄露、IPv6 双栈逃逸与局域网共享的安全边界
把代理跑通之后，还有三件容易被忽略的底层细节，直接决定你的分流是不是真的严丝合缝：

1. **验证 DNS 有没有偷偷走本地运营商**：在 Windows 终端或 macOS 终端里，直接执行 `nslookup www.google.com` 或 `dig www.google.com`。如果你开的是 `fake-ip` 模式且 TUN 生效，返回的应该是 `198.18.x.x` 保留地址；如果你发现返回的是一些莫名其妙的海外假 IP（比如被污染的 Facebook/Twitter 经典脏 IP），说明系统的 DNS 请求绕过了 Clash（常见原因是浏览器开启了自带的“安全 DNS / DoH”，或者 Windows 网卡手工写死了公共 DNS 而未开 TUN `dns-hijack`）。遇到这种情况，先把 Chrome/Edge 设置里的“使用安全 DNS”关掉，把解析权统一交回给 Clash 内核。
2. **IPv6 双栈逃逸问题**：现在三大运营商的家宽普遍已经下发了原生 IPv6 地址。如果你的 Clash 配置里写了 `ipv6: false`，而你的规则又只拦了 IPv4 网段，部分支持双栈的网站或应用在系统代理模式下可能会直接通过本地 IPv6 链路往外连，导致“看着开了代理，实际走了直连超时”。稳妥的办法有两个：要么在节点支持 IPv6 的前提下把 `ipv6: true` 和 `dns.ipv6: true` 同步打开；要么在不需要 IPv6 出海时，配合 `fake-ip` 模式和 TUN 接管，让内核统一对海外域名拦截 AAAA 记录，强制回落到 IPv4 走代理隧道。
3. **公共 Wi-Fi 下慎开 `allow-lan: true`**：在家里为了给 Switch、PS5 或者 iPad 共享代理，很多人会顺手打开「允许局域网连接（Allow LAN）」。但笔记本带去咖啡馆、酒店或者公司办公网之后，如果忘了关这个开关，又没配 `authentication` 用户名密码或 `lan-allowed-ips` 白名单，同一局域网里的任何设备都可以直接扫到你的 `7897` 端口，白嫖你的机场流量甚至借你的出口访问违规站点。养成习惯：外接公共网络时务必关闭 Allow LAN，或者在覆写里把 `lan-allowed-ips` 锁死在自家路由器的内网段（例如 `192.168.31.0/24`）。

---

## 7. 2026 主流机场订阅与 Clash 生态的适配实务

客户端只是发动机，真正决定日常体验上限的还是背后的线路和节点质量。在 TiziHelp 2026 年的持续跟踪与推荐榜中，排在前六位的品牌对 Clash / Mihomo 生态的订阅适配都非常成熟，但它们的协议组合和套餐切分各有侧重，配客户端时有几点实操差异值得留意：

1. **[光年梯](/reviews/guangnianti/)**（[品牌档案](/brands/guangnianti/)｜优惠码 `GNT80`）  
   协议栈覆盖 **Shadowsocks / Trojan / VLESS**。因为包含 VLESS 节点，强烈建议直接用内置 Mihomo 内核的 Clash Verge Rev 或 FlClash 导入，才能完整拉出全部节点。它的限时年付小包（89 元/年、每月 50G）很适合轻度办公查资料，基础月付 18 元/120G 性价比也很扎实；日常在 Clash 里配好 `Rule` 分流，避免国内视频和网盘误走代理，50G～120G 的月流量用起来非常宽裕。

2. **[极连云](/reviews/jilianyun/)**（[品牌档案](/brands/jilianyun/)｜优惠码 `JLY888`）  
   协议栈为 **Shadowsocks / VMess / Trojan**，对各类 Clash 前端（甚至部分老旧软路由固件）的兼容性都很宽容。它的优势在于套餐形态全——既有 96 元/年（每月 60G）的限时年付，也有从 18 元/100G 到 122 元/1T 的完整月付阶梯，还有 399 元/600G 的不限时按量包。如果你平时主力用别家，想在 Clash 里配一条备用线路防主机场维护，极连云的不限时包放进 `fallback` 故障转移组里非常顺手。

3. **[快狸](/reviews/kuaili/)**（[品牌档案](/brands/kuaili/)｜优惠码 `kl888`）  
   协议栈为 **Shadowsocks / Trojan / VLESS**，基础月付 15 元/50G，中档“灵狸”套餐 35 元/月给到 250G。对于不想被年付绑定、但每个月跑开发依赖、AI 工具和高清视频大概消耗 150G～250G 的桌面端用户，直接导入 Clash Verge Rev 开启规则模式 + `fallback` 策略组给 AI 域名锁固定地区，日常切换很省心。

4. **[速界](/reviews/sujie/)**（[品牌档案](/brands/sujie/)｜优惠码 `sujie888`）  
   协议栈同样覆盖 **Shadowsocks / Trojan / VLESS**，月付档位切得很细：基础 15 元/50G、极速版 25 元/130G、超速版 50 元/260G。适合流量波动大、按月按需升降档的用户。在 Clash 客户端里建议把订阅更新间隔设为 12 小时，升降套餐或机场调整入口后能自动同步。

5. **[边缘节点](/reviews/bianyuan/)**（[品牌档案](/brands/bianyuan/)｜优惠码 `xk808`）  
   协议栈为 **Shadowsocks / Trojan / VLESS**，主打 25 元/月 100G 的精简单档结构，没有眼花缭乱的套餐文字游戏。导入 Mihomo 客户端后节点列表干净，适合讨厌复杂套餐对比、希望直接拿一个主力档位稳定办公的用户。

6. **[可信云](/reviews/kexinyun/)**（[品牌档案](/brands/kexinyun/)｜优惠码 `kxy80`）  
   协议栈为 **Shadowsocks / Trojan / VLESS**，大流量单价优势明显：月付小包 15 元/60G、基础版 25 元/150G，高档位甚至能到 200 元/1.2T。家里有软路由（OpenClash/Nikki）跑全家电视流媒体，或者桌面端开 TUN 模式跑大型模型/镜像同步的重度流量用户，配可信云的大流量档位能把单 GB 成本压得很低。

实操提醒：上述 6 家机场中，除了极连云以 SS/VMess/Trojan 为主外，其余 5 家均包含 **VLESS** 协议。如果你手里还在用停更的原版 Clash，导入时大概率会丢失 VLESS 节点或直接报错——升级到 Mihomo 系客户端，才能把订阅里的线路吃满。

---

## 8. 一线排障手册：遇到问题按这个顺序查

网络排查最忌讳“到处乱点开关”。在动手改任何配置之前，先养成看客户端里两个面板的习惯：**「连接（Connections）」**和**「日志（Logs）」**。

打开「连接」页，在顶部搜索框敲进你打不开的网站域名，你会看到四项最核心的字段：
- **目标地址（Host）**：如果这里显示的是纯 IP 而不是域名，说明请求绕过了本地 DNS（或 `sniffer` 没开），域名规则根本匹配不到它。
- **命中规则（Rule）**：一眼就能看出它到底是中了 `CN` 直连、中了某条 `DOMAIN-SUFFIX`，还是掉进了最后的 `MATCH` 兜底。如果国内网站掉进了 `Proxy`，或者海外网站掉进了 `DIRECT`，直接去覆写里补一条前置规则就行。
- **链路（Chains）**：显示实际走的是哪个策略组、落在了哪个节点上。如果你明明把 AI 切到了美国，链路里却显示走了香港，说明上面有更靠前的规则把流量截胡了。
- **上传 / 下载字节数**：如果上传有几 KB、下载一直卡在 `0 B`，通常是节点断流、出口被目标站封禁或者 TLS 握手超时；如果上传下载都在疯狂跑数字但网页白屏，多半是页面里嵌了某个走错规则的静态资源域名。

养成先看「连接」面板再动手的习惯后，按下面六类高频场景逐层定位，基本五分钟内就能抓到病根：

### 故障一：打开代理后，国内国外网页全部打不开
- **第一步**：把 Clash 顶部模式切到 **`Direct`（直连）**，刷新百度。如果国内网站能打开了，说明本地网络没坏，问题出在“节点失效”或“本地时间偏差”。
- **第二步**：核对系统时间。TLS、VMess、Trojan、Reality 协议对时间同步极度敏感，本机时间跟标准 UTC 偏差超过 90 秒就会直接握手失败。进系统设置点一次“立即同步时间”。
- **第三步**：检查是不是同时开了两个代理软件（比如忘了关后台的 V2RayN 或浏览器里的 SwitchyOmega 插件抢了代理端口）。

### 故障二：浏览器能上外网，但终端（Git / curl / npm / pip）或游戏连不上
- 典型症状：你只开了“系统代理”，而命令行和游戏根本不读系统代理。
- **解法 A（轻量）**：在终端里临时注入环境变量（假设端口为 `7897`）：
  ```powershell
  # Windows PowerShell
  $env:HTTP_PROXY="http://127.0.0.1:7897"
  $env:HTTPS_PROXY="http://127.0.0.1:7897"
  ```
  ```bash
  # macOS / Linux Bash/Zsh
  export http_proxy="http://127.0.0.1:7897"
  export https_proxy="http://127.0.0.1:7897"
  ```
- **解法 B（彻底）**：在客户端里安装系统服务（Service Mode）并开启 **TUN 虚拟网卡模式**，接管全系统流量。

### 故障三：更新订阅报 `EOF`、`timeout` 或 `TLS handshake timeout`
- 说明机场的订阅下发域名本身在当前本地宽带下被干扰或阻断了。
- 解决方法：如果手里还有能连上的旧节点，先连上节点，在客户端订阅编辑菜单里勾选 **「使用代理更新订阅」**；如果旧节点全挂了，去机场官网最新的备用发布页复制新的订阅链接，或者用手机流量先拉一次配置。

### 故障四：开了代理后，路由器后台、群晖 NAS 或公司内网打不开
- 先看有没有手滑点成 **`Global`（全局模式）**，立刻切回 **`Rule`（规则模式）**。
- 如果在规则模式下依然失联，打开客户端的「连接（Connections）」监控页，搜索你的内网 IP 或域名，看它到底命中了哪条规则。若发现被送进了 `Proxy`，在全局覆写 `prepend-rules` 里补上私有网段直连（`IP-CIDR,192.168.0.0/16,DIRECT,no-resolve`），并把内网域名后缀加进 `fake-ip-filter`。

### 故障五：开了 TUN 模式，某些网游或视频会议软件掉线
- 先检查电脑上有没有同时运行 Tailscale、WireGuard、ZeroTier 或公司 SSL VPN，有的话必须二选一，或把对应网段排除出 TUN 路由。
- 如果没有 VPN 冲突，八成是 `fake-ip` 触发了游戏反作弊或 STUN/TURN 语音打洞异常，把对应游戏的域名和 STUN 域名加入 `fake-ip-filter`，或者干脆给该游戏进程加一条 `PROCESS-NAME,game.exe,DIRECT` 规则。

### 故障六：警惕假冒「Clash 中文官网」与捆绑木马
这是这两年帮人修电脑踩过最痛的坑。原版 Clash 和现役 Mihomo、Clash Verge Rev **从来没有做过任何百度竞价推广的“中文官网”**。凡是带“极速下载器”、“2026 汉化破解版”字样的第三方站点，几乎都是重打包木马，专门盯着剪贴板里的加密货币地址和浏览器保存的密码。下载任何客户端，只认官方 GitHub Releases 仓库和正规外区 App Store，宁可多花两分钟核对仓库名，也不要图省事点搜索引擎的第一条广告。
