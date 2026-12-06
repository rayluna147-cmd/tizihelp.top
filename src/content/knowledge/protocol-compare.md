---
title: "主流代理协议综合对比：SS、SSR、VMess、VLESS、Trojan、Hysteria2 怎么选？"
description: "站在网络工程与一线运维视角，深度横向对比 Shadowsocks（AEAD/SS2022）、SSR、VMess、VLESS（XTLS-Vision/Reality）、Trojan、Hysteria2 与 TUIC 的加密架构、抗主动探测能力、弱网抗丢包机制、设备开销及客户端兼容性，给出按线路与场景落地的选型指南。"
section: "protocol"
categoryLabel: "协议知识"
contentType: "技术百科"
directAnswer: "不存在“绝对最强”的单一代理协议，选型的核心是让协议与底层线路相匹配：走国内中转或 IEPL/IPLC 专线时，优先选 Shadowsocks（AEAD/SS2022）或 Trojan，兼顾极低加解密开销、稳定连接与全平台兼容；公网直连自建追求高隐蔽与低运维时，首选 VLESS + XTLS-Vision + Reality，或配真实域名回落的 Trojan；普通公网直连面临晚高峰高丢包弱网时，搭配 Hysteria2 或 TUIC 弥补 TCP 拥塞降速短板，同时保留一个 TCP 443 协议应对 UDP QoS 限速；早已停更的 SSR 则应彻底淘汰。"
keywords:
  - "代理协议对比"
  - "SS Trojan VLESS 区别"
  - "Hysteria2 和 VLESS 对比"
  - "机场协议怎么选"
  - "代理协议选型指南"
  - "VMess VLESS Trojan"
  - "SS2022"
  - "TUIC"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "25 分钟"
manualCode: "PR-06"
featured: true
order: 76
draft: false
schemaType: "TechArticle"
faqs:
  - q: "同一个机场里同时提供了 SS、Trojan、Hysteria2 节点，我应该优先选哪一个？"
    a: "如果是中转或 IEPL/IPLC 专线节点，优先选 SS（AEAD/SS2022）和 Trojan，它们不吃本地运营商的 UDP QoS 限速，协议轻量、长连接稳、几乎所有客户端和路由器都能直接跑；如果机场提供的是普通公网直连节点，且晚高峰传统 TCP 节点明显卡顿，再切换到 Hysteria2 节点试试（前提是你的宽带或校园网没有掐断大流量 UDP）。"
  - q: "换一个更先进的协议（比如把 SS 换成 VLESS Reality 或 Hysteria2），能让慢线路变快吗？"
    a: "不能颠倒主次。决定跨境网速上限、基础延迟和晚高峰稳定性的第一要素永远是物理线路质量（普通公网直连、优质中转还是 IEPL/IPLC 专线）以及服务商的带宽超售程度。协议决定的是封装效率、隐蔽性与弱网容错率——Hysteria2 确实能在高丢包直连线路上把被 TCP 拥塞控制压低的吞吐拉回来一部分，但它无法缩短跨太平洋的物理光速延迟，也变不出带宽超售机房里不存在的余量。"
  - q: "为什么很多主打稳定的高端专线机场，至今依然大量使用看起来很“老”的 Shadowsocks 协议？"
    a: "这是一个非常务实的工程决策。在 IEPL/IPLC 专线或国内高防中转架构下，跨境核心段运行在运营商私有通道中，不需要在用户端和入口机之间叠加复杂的 TLS 伪装壳。采用现代 Shadowsocks（AEAD 或 SS2022）可以省掉 TLS 握手往返与重复加解密，大幅降低入口中转机的 CPU 负载，同时保证从老旧手机、软路由到最新桌面端几乎 100% 开箱即用。"
  - q: "为什么 Hysteria2 有时候测速能跑满宽带，但在公司 Wi-Fi、校园网或某些宽带下却完全连不上？"
    a: "Hysteria2 运行在 UDP 之上的 QUIC 协议。大量企业防火墙、校园网网关以及部分地区的运营商家宽，会对持续大流量的非标准 UDP 连接实施激进的 QoS 限速（表现为前 3 秒很快、随后速度断崖跌到 0）甚至直接按策略丢弃 UDP 包。遇到这种环境，切回监听在 TCP 443 端口的 Trojan 或 VLESS + Reality 就能立刻恢复。"
  - q: "VLESS + Reality 可以套 Cloudflare CDN 来隐藏源站 IP 吗？"
    a: "不可以。Reality 的核心原理是在 TCP 层直接借用第三方合规大站的 TLS 1.3 握手特征，而 Cloudflare 等常规 HTTP/HTTPS CDN 需要在边缘节点终止你的域名 TLS 证书并解析 HTTP/gRPC/WebSocket 流量。如果你的场景必须套用 CDN 中转隐藏源站真实 IP，应该选择 VLESS + WS/XHTTP/gRPC + TLS 或 VMess + WS + TLS。"
  - q: "为什么我的 VMess 节点在手机上能连，换到电脑上却一直超时？"
    a: "除了检查节点参数是否一致外，VMess 强依赖客户端与服务端的 UTC 系统时间同步（通常允许误差不超过 90 秒）。很多 Windows 电脑双系统切换或长期未校时，系统时钟快慢了几分钟，VMess 服务端会直接判定鉴权失败并静默丢弃连接。同步一次系统 NTP 时间往往立刻恢复。"
sources:
  - label: "Shadowsocks (SIP022) / Xray (VLESS Reality) / sing-box / Hysteria2 官方规范"
    type: "官方资料"
    note: "综合各主流开源代理协议项目的公开架构文档与传输层技术规范。"
  - label: "主流跨平台代理内核（sing-box / Mihomo / Xray-core）协议支持矩阵"
    type: "第三方资料"
    note: "梳理各主流客户端内核对现代 TCP 与 QUIC 代理协议的兼容现状。"
  - label: "TiziHelp 机场排行与线路协议调研记录"
    type: "本站独立测试"
    url: "/airport/ranking/"
    note: "统计主流中转/专线服务在实际生产环境中的协议部署规律。"
relatedUrls:
  - title: "Shadowsocks（SS）AEAD 与 SS2022 详解"
    url: "/protocol/ss/"
  - title: "V2Ray / VMess / VLESS 与 Reality 详解"
    url: "/protocol/v2ray/"
  - title: "Trojan 协议 TLS 伪装与回落机制"
    url: "/protocol/trojan/"
  - title: "sing-box 通用代理平台与 Hysteria2/TUIC 解析"
    url: "/protocol/sing-box/"
  - title: "IEPL 国际以太网专线百科"
    url: "/routes/iepl/"
  - title: "机场综合排行与选型参考"
    url: "/airport/ranking/"
targetUrl: "/protocol/compare/"
---

## 先立一条工程铁律：线路决定上限，协议决定效率与隐蔽性

聊代理协议，最容易陷入的误区就是“唯新协议论”——看到某个协议刚火起来，就觉得用了它网速能翻倍，看到机场还在用 Shadowsocks 或 Trojan，就嫌弃人家技术落后。

做过实际网络运维的人都很清楚：**跨境体验的天花板永远由物理线路和带宽余量决定，而不是由协议名字决定**。一条拉满负荷、晚高峰丢包 25% 的廉价公网线路，不管上面跑的是 VLESS Reality 还是 Trojan，TCP 照样卡成幻灯片；反过来，一条低负载的 [IEPL 国际专线](/routes/iepl/) 或优质中转入口，上面跑最朴素的 Shadowsocks AEAD，照样稳如磐石、秒开 4K。

那为什么我们还要花精力研究协议选型？因为**不同的传输环境和硬件条件，对应着完全不同的工程痛点**：
- 在受保护的专线或国内中转架构下，痛点是**握手延迟、加解密 CPU 开销和全平台兼容性**；
- 在裸露的公网直连 VPS 上，痛点是**主动探测识别、TLS 指纹暴露和 IP 被封风险**；
- 在跨国高丢包弱网里，痛点是**传统 TCP 遇到丢包就把发送窗口砍半导致的吞吐塌方**；
- 在公司内网和校园网里，痛点是**防火墙封锁非标端口和掐断大流量 UDP**。

脱离你的底层线路和使用环境去问“哪个协议最强”，没有标准答案；把协议放回对应场景里，优劣一目了然。

---

## 七大主流代理协议全景对比表

| 协议名称 | 底层传输 | 加密与鉴权机制 | 抗识别与隐蔽性 | 弱网抗丢包能力 | 协议开销与延迟 | 客户端兼容性 | 当前定位与建议 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SS（AEAD / SS2022）** | TCP / UDP | 对称 AEAD（AES-GCM / ChaCha20）；SS2022 增加时间戳防重放与随机填充 | 中（裸直连易暴露高熵无特征流；专线/中转下极佳） | 依赖底层 TCP/BBR | **极低**（无 TLS 握手，0-RTT 语义） | **极高**（SS2022 需现代内核） | **专线与中转主力** |
| **SSR** | TCP / UDP | 旧式流加密 + 自定义校验与混淆插件 | 弱（伪造握手特征已被 DPI 完全摸透） | 一般 | 低 | 差（sing-box / Xray 已彻底移除） | **已停止维护，彻底淘汰** |
| **VMess（AEAD）** | TCP / WS / gRPC | 协议内置 AEAD + UTC 时间戳鉴权，可外层套 TLS | 中~高（套 WS+TLS 可接 CDN 隐藏源站） | 依赖底层 TCP | 中（套 TLS 且未关内置加密时存在双重加密） | **极高** | 成熟通用，逐步向 VLESS 过渡 |
| **VLESS + Reality** | TCP（或 XHTTP） | 协议本身无加密，完全依赖借壳 TLS 1.3 + XTLS-Vision | **极高**（复用真实大站 TLS 指纹，免自备域名与证书） | 依赖底层 TCP | 低（Vision 消除冗余加解密与内层填充） | 高（主流现代内核全面支持） | **公网直连自建首选** |
| **Trojan** | TCP（支持 WS/gRPC） | 协议无内置加密，完全依赖标准 TLS 1.2/1.3 + 网页回落 | **高**（真实 HTTPS 流量，非法探测回落真实站点） | 依赖底层 TCP | 低（标准 TLS 握手） | **极高**（几乎覆盖全平台与老设备） | **中转与直连全能主力** |
| **Hysteria2** | UDP（QUIC / HTTP3） | 标准 TLS 1.3 + HTTP/3 伪装回落 | 较高（但大流量持续 UDP 易触发运营商 QoS） | **极强**（Brutal 拥塞控制无视丢包强行维持发包速率） | 低（QUIC 快速建连） | 中~高（sing-box / Mihomo 等新内核支持） | **高丢包直连弱网利器** |
| **TUIC（v5）** | UDP（QUIC） | 标准 TLS 1.3 | 较高（同样受限于网络环境对 UDP 的宽容度） | 强（QUIC 消除多流队头阻塞，BBR 温和控速） | **极低**（0-RTT 握手 + 原生 UDP 转发） | 中~高（sing-box / Mihomo 等新内核支持） | **低延迟多并发与移动切换优选** |

---

## 逐协议深度拆解：设计初衷、强项与真实短板

### 1. Shadowsocks（AEAD 与 SS2022）

很多人对 Shadowsocks 的印象还停留在十年前的 `rc4-md5` 或 `aes-256-cfb`。那些早期流加密算法确实早就过时且不安全了，但今天的生产环境里跑的都是 **AEAD 算法**（`aes-128-gcm`、`aes-256-gcm`、`chacha20-ietf-poly1305`）以及新一代标准 **Shadowsocks 2022（SIP022）**（例如 `2022-blake3-aes-128-gcm`）。

- **核心优势**：结构极其精简，没有 TLS 握手带来的额外 RTT 往返，首包响应极快；在支持 AES-NI 指令集的 x86 机器和现代手机芯片上，加解密几乎不吃 CPU。SS2022 进一步补上了原生时间戳防重放、可扩展多用户密钥和随机长度填充，彻底堵死了早期版本被重放探测的漏洞。
- **适用边界**：它在 **IEPL/IPLC 专线和国内中转入口** 场景下几乎没有对手，这也是为什么绝大多数高端专线机场至今把 SS 当作默认主力协议。但它天生不做 HTTP/TLS 伪装，在完全裸露的普通公网直连环境下，纯高熵随机字节流容易被识别阻断，因此不建议个人拿一台普通海外 VPS 直接裸跑 SS 直连。详见 [Shadowsocks AEAD 与 SS2022 详解](/protocol/ss/)。

### 2. SSR（ShadowsocksR）

SSR 诞生于早期对抗简单规则识别的年代，核心卖点是加了一层自定义混淆（比如把流量伪装成 `tls1.2_ticket_auth` 或 `http_simple`）。但这些伪造的协议头经不起深度包检测（DPI）和主动探测的推敲，且项目早已停止维护多年。如今新一代主流内核（**sing-box**、**Xray-core**）已经彻底移除了 SSR 支持。如果你手里还有机场或老教程在推 SSR，直接避开，不要浪费时间。

### 3. VMess（AEAD）

作为 V2Ray 生态的奠基协议，VMess 最大的工程贡献是把**传输层（TCP / WebSocket / gRPC / HTTPUpgrade）**和**代理协议层**彻底解耦了。

- **核心优势**：兼容性覆盖了从老旧路由器插件到所有现代客户端；通过 `VMess + WebSocket + TLS` 可以丝滑接入 Cloudflare 等 CDN 网络，当一台海外 VPS 的真实 IP 不幸被封时，套上 CDN 依然能救活继续用。
- **真实短板**：第一，VMess 默认自身带一层 AEAD 加密，外面如果再套一层 TLS，就会产生**双重加解密开销**（虽然可以把 VMess 加密设为 `none` 来避免，但很多默认配置没关）；第二，VMess 强制校验客户端与服务端的 UTC 系统时间，只要本地电脑时间偏差超过 90 秒就会直接握手失败，给新手排障徒增门槛。

### 4. VLESS + XTLS-Vision + Reality

这是目前**个人公网直连自建 VPS 的第一梯队标杆**，由 Xray 团队主导推动并已被 sing-box 和 Mihomo 全面支持。

- **VLESS 做了什么减法？** 它砍掉了 VMess 冗余的内置加密层和复杂时间戳机制，协议头极其轻量，把加密任务 100% 交给外层 TLS，彻底消除了双重加密的算力浪费。
- **XTLS-Vision 解决了什么隐蔽性难题？** 当你用普通 TLS 代理访问一个 HTTPS 网站时，数据包里其实出现了“外层代理 TLS 包裹内层目标 HTTPS”的 **TLS-in-TLS** 结构。审查设备虽然解不开密文，但通过统计握手阶段连续几个数据包的长度和发送节奏，就能高度精准地猜出你在“套娃加密”。XTLS-Vision 通过在握手阶段对内层 TLS 数据包做动态填充混淆，随后直接流式转发，把 TLS-in-TLS 的长度指纹抹得干干净净。
- **Reality 为什么能省掉域名和证书？** 传统 Trojan 或 VLESS+TLS 需要你自己买域名、解析 DNS、续签 Let's Encrypt 证书、还得配一个像模像样的伪装站。Reality 直接在 TLS 1.3 握手层面“借壳”——把目标指向一个真实存在、支持 TLS 1.3 且网络位置邻近的合规大站（SNI）。对合法客户端，服务端用预先约定的 X25519 密钥完成验证并放行代理；对任何陌生探测者，服务端直接把连接原封不动透传给那个真实大站，探测器拿到的证书、指纹和页面全是 100% 真实的，根本无从下手。延伸阅读可看 [V2Ray / VMess / VLESS 与 Reality 解析](/protocol/v2ray/)。

### 5. Trojan

Trojan 的设计哲学一句话就能讲透：**与其费劲去伪造一个像 HTTPS 的协议，不如直接用真正的 HTTPS**。

- **核心机制**：客户端先和服务器建立一条完全标准的 TLS 1.2/1.3 连接，然后在应用层第一个数据包里发送一个 56 字节的密码 SHA-224 哈希加上目标地址。如果服务端校验密码正确，就把后续字节流作为代理转发；如果校验失败（或者来的是浏览器/主动探测爬虫发来的普通 HTTP 请求），服务端立刻把流量**原样回落（Fallback）**到本机监听的真实 Nginx/Caddy 网页服务器，返回一个正常网站。
- **工程评价**：在所有带 TLS 加密的协议里，Trojan 是**兼顾抗探测、低开销与全平台兼容性的最大公约数**。几乎每一款你能叫出名字的客户端（Shadowrocket、Stash、Clash Verge Rev、Mihomo、sing-box、v2rayN、OpenWrt 各类插件）都原生支持 Trojan，而且配置参数极其干净，极少因为版本升级出现语法断层。唯一的前提是服务端需要维护一个域名和 TLS 证书，且客户端建议配合 `uTLS`（如 `chrome` / `ios` 指纹）使用。详见 [Trojan 协议 TLS 伪装与回落机制](/protocol/trojan/)。

### 6. Hysteria2（基于 QUIC / HTTP3）

传统 TCP 协议有一个写死在 RFC 里的天性：只要网络出现丢包，TCP 拥塞控制（无论是 Cubic 还是 BBR）都会认为链路堵车了，立刻主动缩小拥塞窗口、降低发包速率。在晚高峰动辄 8%–15% 丢包的跨国公网直连线路上，普通 TCP 节点很快就会被压到几百 KB/s 甚至卡死。

- **Hysteria2 的破局思路**：它把传输层从 TCP 换成了跑在 UDP 上的 **QUIC（HTTP/3）**，不仅天然消除了多路复用的队头阻塞（Head-of-Line Blocking），还引入了极具争议但也极其好用的 **Brutal 拥塞控制算法**——你告诉客户端自己的宽带上下行上限，它就按目标速率叠加丢包补偿率恒定发包，只要物理链路还没彻底断掉，哪怕丢包 10%，它照样能把有效吞吐强行顶上去。同时 Hysteria2 支持标准 HTTP/3 伪装回落，外观上和访问支持 HTTP/3 的现代网站高度相似。
- **必须正视的现实局限**：第一，**极其害怕 UDP QoS 限速与防火墙阻断**。国内不少地区的运营商家宽、企业内网和高校校园网对持续大流量的非标准 UDP 连接非常不友好，经常出现“测速前两秒飙到几百兆，第 5 秒直接断流归零”的症状；第二，Brutal 本质上是一种抢占式发包策略，如果在多人共享的廉价小水管服务器上大家都把带宽声明写得过高，反而会引发恶性拥塞雪崩。因此，**Hysteria2 永远应该搭配一个 TCP 协议（Trojan 或 VLESS Reality）做保底备份**。

### 7. TUIC（v5）

TUIC 同样运行在 **UDP + QUIC** 之上，但它走的路线和 Hysteria2 截然不同：

- **温和且极速的低延迟哲学**：TUIC 默认采用成熟的 **BBR / Cubic** 拥塞控制（对共享网络和运营商 QoS 策略相对温和），把精力全部集中在**压榨建连延迟与并发响应**上——支持 QUIC 0-RTT 握手、单连接多流无队头阻塞，以及支持 `native`（直接 UDP 数据报）和 `quic`（QUIC 流）两种 UDP 转发模式。
- **典型适用场景**：打开资源密集的复杂网页（一次并发几十上百个小请求）、手机在 Wi-Fi 和 5G 之间频繁切换（利用 QUIC Connection Migration 特性减少断连感），以及对响应延迟敏感的交互场景。和 Hysteria2 一样，它的前提也是所在网络环境不封锁 UDP。

### 8. 顺带一提：WireGuard 为什么不适合公网直连，却常出现在机场落地与内网链式代理里？

经常有人拿 **WireGuard**（以及基于它衍生的 Cloudflare WARP）和上面的代理协议混着比。从网络层定位看，WireGuard 是一个极其优秀的 **L3 现代内核态 VPN 隧道协议**，代码精简、吞吐惊人、支持静默漫游，但它在跨境公网直连环境里有一个致命软肋：**它的握手包和头部特征是完全公开且固定的，不做任何伪装**。只要把一台普通海外 VPS 的 WireGuard 端口裸露在跨境公网上，很快就会被识别阻断或者遭遇 UDP 丢包限速。

但在另外两个场景里，WireGuard 的价值非常高：一是**作为企业/个人异地组网（如 Tailscale / 家庭内网互联）**；二是**在 sing-box 或 Mihomo 中作为链式代理的后置落地出站**（比如前置走中转机场的 SS/Trojan，后置在海外接入 Cloudflare WARP 或独享家宽的 WireGuard 落地），既绕开了公网特征暴露，又能白嫖极低开销的干净出口或双栈 IPv6 能力。

---

## 别把“代理协议”和“传输层载体”混为一谈：TCP / WS / gRPC / HTTPUpgrade / XHTTP 对比

很多新手在看节点详情时会犯晕：同样叫 VLESS 或 Trojan，为什么后面还跟着 `TCP`、`WS`、`gRPC`、`HTTPUpgrade` 或 `XHTTP`？

把它们拆成两层就透彻了：**代理协议（VLESS / VMess / Trojan）负责身份鉴权和目标地址编码**，而 **传输层载体（Transport）负责把加密后的字节流装进什么样的数据外壳里穿越公网和反向代理**。不同传输层的脾气差别极大：

| 传输层载体 | 核心工作方式 | 建连延迟与开销 | 是否支持过常规 CDN | 典型适用场景 |
| :--- | :--- | :--- | :--- | :--- |
| **原生 TCP（配 Vision / Reality）** | 直接在 TCP 连接上跑 TLS 1.3 | **最低**（无多余 HTTP 封装层） | 否 | 公网直连主力、追求最低延迟与最高吞吐 |
| **WebSocket（WS + TLS）** | 伪装为标准 WebSocket 长连接升级请求 | 中（需一次 HTTP Upgrade 往返） | **是**（几乎所有 CDN 完美支持） | 套 Cloudflare 等 CDN 隐藏源站 IP、兼容老客户端 |
| **HTTPUpgrade** | 仅借用 HTTP `Upgrade` 握手头，随后直接裸流传输 | 较低（省去 WebSocket 逐帧掩码开销） | **是**（主流 CDN 与 Nginx 兼容良好） | 替代传统 WS，降低高带宽时的 CPU 帧处理开销 |
| **gRPC（基于 HTTP/2）** | 借用标准 HTTP/2 多路复用流传输数据 | 中（HTTP/2 复用单 TCP 减少重复握手） | **是**（需 CDN 开启 gRPC 支持） | 适合多并发短连接网页浏览、反向代理后端分流 |
| **XHTTP（SplitHTTP 演进）** | 将上下行请求拆分为标准 HTTP/1.1/2/3 分片流 | 中~低（支持上下行分离与灵活 CDN 穿透） | **是** | 极端严苛审查环境下的新型 CDN 穿透方案（需新版 Xray/支持内核） |

**实操选型口诀**：**不套 CDN 永远优先原生 TCP（Reality / Trojan）**，少一层封装就少一份延迟和 CPU 损耗；**需要套 CDN 隐藏 IP 或必须经由 Nginx/Caddy 路径分流**，日常稳妥选 `WS` 或 `HTTPUpgrade`，多并发或新版内核按需选 `gRPC` / `XHTTP`。

---

## 两个极易配错的高阶开关：uTLS 指纹模拟与多路复用（Mux）

### 1. 为什么公网直连 TLS 协议必须开 `uTLS`？
无论是 Trojan 还是 VLESS Reality，现代代理内核大多是用 Go 语言写的。Go 标准库 `crypto/tls` 在发起 TLS ClientHello 握手时，它的加密套件顺序、扩展列表和椭圆曲线参数（也就是业内常说的 **JA3 / JA4 指纹**）和真实的 Chrome、Safari、Edge 浏览器截然不同。如果服务端跑在普通公网直连环境下，客户端却傻傻地用 Go 默认 TLS 指纹往 443 端口发包，审查系统一眼就能看出“这不是正常浏览器”。

开启 **`uTLS`（客户端配置里的 `client-fingerprint`）** 后，内核会把 ClientHello 握手包完整伪装成真实 Chrome、Firefox 或 iOS Safari 的字节特征。实操中直接设为 `chrome`（桌面端）或 `ios` / `safari`（苹果设备）即可，不要留空，也尽量别选冷门或已过时的指纹选项。

### 2. 多路复用（Mux / sing-mux）什么时候该开、什么时候绝对不能开？
多路复用的原理是把浏览器同时发起的几十个小连接，塞进同一条底层长连接里传输，以此省掉重复的 TCP 三次握手和 TLS 握手延迟。听起来很美，但在生产环境里乱开 Mux 往往适得其反：

- **绝对不要给 VLESS + XTLS-Vision 开 Mux**：Vision 的流控优化依赖精确处理每条独立的内层 TLS 流，强行叠加 Mux 会破坏 Vision 机制甚至直接报错。
- **绝对不要给 Hysteria2 和 TUIC 开 Mux**：它们底层跑的 QUIC 协议本身就原生内置了无队头阻塞的多路复用，再在应用层叠一层 `smux` 纯属多此一举。
- **高丢包 TCP 线路慎开 Mux**：几十个网页请求挤在一条 TCP 隧道里，只要中间丢了一个数据包，整条 TCP 隧道里的所有请求都得停下来等重传（TCP 队头阻塞放大效应），体感反而更卡。
- **真正适合开 Mux 的场景**：底层的 **IEPL/IPLC 专线或极低丢包中转线路** 上跑 Shadowsocks / Trojan / VMess，且你的日常工作是高频打开大量短连接网页或 API 并发调用，此时开启 `sing-mux`（如 `h2mux` / `smux`）能明显压低网页首屏渲染时间。

---

## UDP 转发能力与主流内核协议支持矩阵

### 1. 各协议处理 UDP 的底层差异
如果你需要用代理打语音电话、刷 HTTP/3（QUIC）网页、或者在 [TUN 模式](/help/tun/) 下玩联机游戏，一定要看清协议对 UDP 的承载方式：
- **Shadowsocks / SS2022**：原生支持 UDP-over-UDP 转发，只要服务端和机场开启了 UDP 放行，延迟最低、游戏和语音兼容性最好。
- **Trojan / VMess / VLESS（TCP）**：本质上跑在 TCP 隧道里，UDP 数据包会被打包成 **UDP-over-TCP** 穿过代理隧道，到了海外落地机再解包发往目标 UDP 端口。它能正常跑通 DNS 和多数语音，但在公网丢包环境下容易受 TCP 重传拖累产生抖动。
- **Hysteria2 / TUIC**：底层本身就是 UDP/QUIC，支持把内层 UDP 数据报以 QUIC Datagram（`native` 模式）不重传、低延迟地送出，理论上对实时音视频和游戏最友好，但前提依然是本地宽带不触发 UDP QoS 限速。

### 2. 主流客户端内核协议兼容矩阵（避开“导入节点消失”的坑）
很多人买了支持 SS2022、VLESS Reality 或 Hysteria2 的机场订阅，结果导入几年前的老版 Clash for Windows 或旧版 v2rayN 后，发现节点列表是空的或者直接报错。原因就是老内核根本不认识这些现代协议。对照下表升级到对应内核即可彻底解决：

| 协议 / 特性 | sing-box | Mihomo（Clash.Meta） | Xray-core | Shadowrocket（iOS） | 旧版原版 Clash（已停更） |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **SS (AEAD)** | 支持 | 支持 | 支持 | 支持 | 支持 |
| **SS2022 (SIP022)** | 支持 | 支持 | 支持 | 支持 | 不支持 |
| **VMess (AEAD)** | 支持 | 支持 | 支持 | 支持 | 支持 |
| **Trojan** | 支持 | 支持 | 支持 | 支持 | 支持 |
| **VLESS + Reality** | 支持 | 支持 | 支持（原生发源） | 支持 | 不支持 |
| **Hysteria2** | 支持 | 支持 | 不支持 | 支持 | 不支持 |
| **TUIC v5** | 支持 | 支持 | 不支持 | 支持 | 不支持 |
| **WireGuard 出站** | 支持 | 支持 | 支持 | 支持 | 不支持 |
| **SSR** | 已移除 | 兼容保留 | 已移除 | 兼容保留 | 支持 |

---

## 四个硬核工程维度深度横评

### 1. 低算力设备（软路由 / 老旧手机）的 CPU 与续航开销

很多用户在 x86 旗舰电脑上根本测不出协议开销差异，可一旦换到百元 ARM 软路由（OpenWrt）或者随身携带的手机上，协议选得对不对，直接体现在路由器的吞吐上限和手机发热量上：

- **硬件指令集匹配规律**：
  - 如果你的设备处理器**支持 AES-NI / ARMv8 AES 硬件加速**（绝大多数现代 Intel/AMD 桌面 CPU、近几年的高通/苹果/联发科中高端手机芯片），选 `aes-128-gcm` 或 `aes-256-gcm`（无论是 SS/SS2022 还是 TLS 套件）吞吐最高、功耗最低。
  - 如果你的软路由是**没有 AES 硬件指令集的老旧 MIPS/ARM 芯片**（比如早期 MT7621），跑 AES-GCM 会瞬间把 CPU 顶到 100%，此时必须优先选 **`chacha20-ietf-poly1305`**，纯软件算力下 ChaCha20 的效率远高于无硬件加速的 AES。
- **综合省电/省算力排序**：`SS (AEAD / SS2022)` < `VLESS (Vision) / Trojan` < `TUIC / Hysteria2`（Go 用户态 QUIC 栈在极高带宽满载时 UDP 系统调用和加解密开销高于内核态优化多年的 TCP） < `VMess + WS + TLS`（多层封装且未关内置加密时开销最大）。

### 2. 抗主动探测与公网存活能力梯度

如果你的场景是没有国内中转保护的**纯公网直连**：
1. **第一梯队**：`VLESS + TCP + XTLS-Vision + Reality`（零域名运维成本，TLS 1.3 借壳指纹极难区分）。
2. **第二梯队**：`Trojan`（配合真实有效 CA 证书、合规回落站与客户端 uTLS 指纹）与 `VLESS + gRPC/XHTTP + TLS`。
3. **第三梯队**：`Hysteria2` / `TUIC`（需配真实域名证书与伪装回落，抗识别本身不错，主要短板在 UDP QoS 而非特征泄露）。
4. **不推荐用于裸直连**：裸奔的 `SS` / `SS2022` / `VMess`（它们应该待在专线、中转内网，或者外层套安全隧道里）。
5. **严禁使用**：`SSR` 及早期非 AEAD 流加密 `SS`。

### 3. 弱网丢包与网络环境自测命令

当你纠结自己当前所处的宽带、公司网或校园网到底适不适合跑 Hysteria2/TUIC，或者排查为什么某个 TCP 443 协议连不上时，别靠猜，直接在终端跑三条真实诊断命令：

```powershell
# 1. 验证 Windows 系统时间同步状态（排查 VMess / TLS 证书因时钟偏差报错）
w32tm /query /status

# 2. 测试到目标服务器 TCP 443 端口是否可达（排查企业防火墙是否拦截非标端口）
Test-NetConnection -ComputerName example.com -Port 443

# 3. 测试当前网络是否支持标准 UDP / HTTP3（QUIC）出站（需新版 curl.exe 支持 --http3-only）
curl.exe -I --http3-only --connect-timeout 6 https://www.cloudflare.com
```

在 macOS / Linux 上也可以用 `openssl` 直接探测某台 Trojan 或 Reality 节点端口的 TLS 握手耗时与证书链是否正常返回（把 `server_ip` 和 `sni_domain` 换成实际值）：

```bash
openssl s_client -connect server_ip:443 -servername sni_domain -tls1_3 </dev/null
```

判读逻辑非常清晰：
- 如果 `curl --http3-only` 直接超时失败，但去掉 `--http3-only` 走 TCP 443 秒通，说明你所在的局域网或宽带屏蔽了 UDP 443，此时不要再折腾 Hysteria2 和 TUIC，老老实实切回 Trojan 或 VLESS Reality。
- 如果 `w32tm` 显示本机时间偏差超过 1 分钟，先同步系统时间再测 VMess/SS2022 节点。

### 4. 客户端生态与关键配置参数核对

在 **Mihomo（Clash Verge Rev / Mihomo Party）** 与 **sing-box** 两大现代内核里，各协议的常见配置易错点集中在下面这几个字段：

```yaml
# Mihomo 常见现代协议节点配置关键字段对照（仅展示核心排错参数）
proxies:
  # 1. Trojan：务必开启 client-fingerprint 模拟主流浏览器 uTLS 指纹
  - name: "Demo-Trojan"
    type: trojan
    server: example.com
    port: 443
    password: "your-password"
    sni: example.com
    udp: true
    client-fingerprint: chrome

  # 2. VLESS + Reality：flow、public-key、short-id、servername 四项缺一不可
  - name: "Demo-VLESS-Reality"
    type: vless
    server: 1.2.3.4
    port: 443
    uuid: "00000000-0000-0000-0000-000000000000"
    network: tcp
    tls: true
    udp: true
    flow: xtls-rprx-vision
    servername: www.microsoft.com
    reality-opts:
      public-key: "your-reality-public-key"
      short-id: "abcd1234"
    client-fingerprint: chrome

  # 3. Hysteria2：up/down 带宽按真实宽带填写，切勿盲目填 1000 Mbps 导致激进拥塞
  - name: "Demo-Hy2"
    type: hysteria2
    server: example.com
    port: 443
    password: "your-password"
    up: "50 Mbps"
    down: "200 Mbps"
    sni: example.com
```

排障时最常遇到的两个低级配置错误：一是把 VLESS Reality 的 `flow: xtls-rprx-vision` 漏掉了或者写错了大小写，导致退化成无 Vision 保护的普通连接；二是把 Hysteria2 的 `up` / `down` 瞎填成远超本地宽带的夸张数字，触发路由器或运营商限速反噬。

### 5. 链式代理（中转前置 + 独享落地）的协议组合心法

对于同时追求“跨境稳如专线”和“出口 100% 独享干净 IP（比如重度 Claude、跨境电商店铺、海外银行）”的进阶用户，行业里最标准的做法是**链式代理**：在客户端里把一条高速稳定的机场节点设为前置跳板（Mihomo 中叫 `dialer-proxy`，sing-box 中叫 `detour`），把最后一步的出口流量再转发到你自己独享的海外小鸡或住宅落地节点上。

做链式代理时，两段链路的协议搭配有一个很实用的省延迟原则：**不要两段都堆叠厚重封装**。
- **前置段（国内 → 机场海外节点）**：直接复用机场原本的 **Shadowsocks（AEAD / SS2022）** 或 **Trojan**，利用它的国内入口中转和 IEPL/IPLC 跨境通道解决丢包和干扰。
- **后置段（机场海外节点 → 你的独享落地）**：这段流量已经完全身处海外数据中心互联网络里，物理丢包极低且无墙干扰。如果在后置段里还去跑复杂伪装或双层 TLS，只会白白增加一次完整的 TLS 握手延迟；后置落地优先部署极轻量的 **Shadowsocks 2022**、**WireGuard** 或低开销 **SOCKS5 over TLS**，既保证端到端加密（机场入口节点看不到你和目标网站的明文内容），又能把两跳叠加后的总延迟压到最低。

### 6. 看懂内核报错日志：协议配置翻车速查表

当某个协议节点死活连不上、延迟显示 `-1ms` 或网页打不开时，打开客户端的「日志（Logs）」页面，根据关键词一眼就能锁定病因：

| 客户端日志报错关键词 | 常见涉及协议 | 最高概率根因与修复方向 |
| :--- | :--- | :--- |
| **`TLS handshake timeout` / `i/o timeout`** | Trojan / VLESS Reality / VMess+TLS | 端口被墙/防火墙拦截、节点 IP 失联、或晚高峰公网丢包严重；先用 `Test-NetConnection` 验证 TCP 端口是否可达 |
| **`tls: first record does not look like a TLS handshake`** | Trojan / VLESS | 客户端开了 `tls: true`，但服务端对应端口跑的根本不是 TLS 服务（或者端口填错成了明文 HTTP/SS 端口） |
| **`bad record MAC` / `decrypt failed` / `invalid user`** | SS / SS2022 / VMess | 加密方式（Cipher）、密钥（Password/PSK）或 UUID 填错；若是 VMess 或 SS2022，立即检查本机系统时钟是否偏差超过 90 秒 |
| **`quic: timeout: no recent network activity`** | Hysteria2 / TUIC | 典型的 **UDP 被运营商 QoS 限速、防火墙丢弃**，或服务端 UDP 端口未在安全组放行；切回 TCP 443 协议验证 |
| **`reality: invalid shortId` / 握手后秒断 `EOF`** | VLESS + Reality | `public-key`、`short-id`、`servername (SNI)` 或 `flow` 与服务端不一致；或者服务端借壳的伪装目标网站本身不可达/不支持 TLS 1.3 |

### 7. 自建运维成本对比：域名、证书、端口与防火墙门槛

如果你不仅用商用机场，还打算自己租一台海外 VPS 练手搭备用节点，别只看协议跑分，顺手把后期运维成本也算进去：
- **零域名、零证书续签（最省事）**：`VLESS + XTLS-Vision + Reality` 和 `SS2022`（仅限中转内网）。不需要花钱买域名，也不用担心 Let's Encrypt 90 天证书自动续签脚本挂掉导致突然失联。
- **需要自有域名 + 自动续签 TLS 证书（中等运维）**：`Trojan`、`VLESS + WS/gRPC + TLS`、`Hysteria2`、`TUIC`。建议配合 Caddy 或 `acme.sh` 自动托管 443/80 证书续签，并确保服务器安全组同时放行对应端口的 TCP（Trojan/VLESS）或 UDP（Hysteria2/TUIC）。
- **端口跳跃（Port Hopping）小技巧**：部署 Hysteria2 时，为了对抗运营商对单一固定 UDP 端口的长时间 QoS 限速，服务端常配合 `iptables` / `nftables` 把一个连续 UDP 端口段（例如 `20000-50000`）DNAT 转发到核心监听端口，让客户端每隔几十秒自动换一个 UDP 端口通信，实战中能显著缓解“跑几分钟就被限速”的顽疾。需要注意的是，配置端口跳跃时，云服务器控制台的安全组防火墙必须同步放行对应的整个 UDP 端口区间，且如果机场订阅本身已经做好了端口跳跃下发，普通客户端用户直接使用支持该特性的新版内核即可，不必手动改写端口。

---

## 场景化选型决策指南 & 商用机场协议匹配

不用背诵参数表，直接按你自己的真实场景对号入座：

1. **使用商用中转或 IEPL / IPLC 专线机场（90% 用户的日常场景）**
   - **最佳选择**：机场默认下发的 **Shadowsocks（AEAD / SS2022）** 或 **Trojan** 节点。
   - **原因**：这类服务已经通过国内入口中转和跨境专线把最难搞的物理传输与干扰问题兜住了。作为终端用户，你应该把注意力放在**晚高峰稳态吞吐、节点清洁度和套餐性价比**上，而不是去纠结为什么它不用 Hysteria2。
   - 结合本站 [机场综合排行](/airport/ranking/) 与 [品牌档案库](/brands/) 整理出的 6 家上榜服务来看，它们的主力节点也普遍围绕成熟稳定的现代协议与中转/专线架构展开：
     - 追求高性价比年付和日常全天候稳定，可优先关注 **光年梯**（优惠码 `GNT80`，89 元年付 / 18 元 120G）和 **极连云**（优惠码 `JLY888`，96 元年付 / 不限时 399 元 600G，适合低频长期保底或副线兜底）；
     - 晚高峰追剧、大流量下载与多地区切换，可重点测试 **快狸**（优惠码 `kl888`，15 元起 / 灵狸 35 元 250G）和 **速界**（优惠码 `sujie888`，15 元起 / 极速版 25 元 130G）；
     - 轻中度月付试水或补充多地区落地节点，**边缘节点**（优惠码 `xk808`，25 元 100G）与 **可信云**（优惠码 `kxy80`，15 元 60G / 25 元 150G）也是不错的对比对象。
2. **个人自建海外 VPS（普通公网直连，无中转）**
   - **主力方案**：**VLESS + TCP + XTLS-Vision + Reality**（零域名运维，抗探测能力最强）。
   - **高丢包线路补充**：如果 VPS 晚高峰跨国丢包严重，在同一台服务器上**并行部署 Hysteria2 或 TUIC** 监听 UDP 443，同时保留 TCP 443 的 VLESS Reality 作为遇到 UDP 限速时的无缝备胎。
3. **严苛企业内网 / 校园网（只放行 TCP 80 / 443，封死一切 UDP 与非标端口）**
   - **首选**：监听在标准 **TCP 443 端口** 的 **Trojan**、**VLESS + Reality** 或 **VLESS + WS/gRPC + TLS**，穿透企业网关的成功率最高。
4. **需要套用 Cloudflare 等 CDN 隐藏源站真实 IP 或拯救被封 IP**
   - **首选**：**VLESS + WS / XHTTP / gRPC + TLS** 或 **VMess + WS + TLS**（注意把客户端 `Host`、路径 `path` 与 TLS `sni` 严格对齐）。

---

## 五个最容易被带偏的协议认知误区

1. **误区一：“新协议一定比老协议快”**
   在无丢包的优质专线上，延迟最低、单核吞吐最高、最省电的往往反而是没有 TLS 握手负担的 **Shadowsocks AEAD / SS2022**，而不是结构更复杂的套壳协议。
2. **误区二：“Hysteria2 是万能神药，能把任何垃圾线路救成专线”**
   Hysteria2 确实擅长在 5%–15% 丢包的直连弱网里抢回下载带宽，但它改变不了绕路带来的物理延迟（比如绕欧美 280ms 依然是 280ms），也绕不过运营商的 UDP QoS 断流策略。
3. **误区三：“看到节点写着 VLESS 就一定安全、抗封锁”**
   VLESS 本身是无加密协议！如果不配 TLS、也不配 Reality，裸奔的 VLESS 甚至比老版 Shadowsocks 还危险。真正提供加密和隐蔽保护的是它外面那层 **TLS + Vision** 或 **Reality**。
4. **误区四：“自建节点把端口改成 54321 这种冷门高位端口更隐蔽”**
   恰恰相反。在公网直连跑 Trojan 或 VLESS Reality 时，把 HTTPS 特征流量放在标准 **443 端口** 才最符合正常 Web 流量画像；高位随机端口上跑持续长连接的 TLS 流量反而更容易显得格格不入，还经常被公司和酒店防火墙直接拦在门外。
5. **误区五：“只要换了高级协议，就能解锁 ChatGPT 和 Netflix”**
   协议只管“从你电脑到代理服务器这一段路怎么加密传输”，而 ChatGPT、Claude、Netflix 检查的是**落地服务器出口 IP 的归属地和风控信誉**。换协议解决不了地区限制或脏 IP 问题，具体分流与落地排查方法请直接阅读 [AI 工具与海外流媒体网络访问分流指南](/guides/ai-streaming-network/)。记住一句话：挑协议看你所处的网络环境（中转专线还是公网直连、让不让跑 UDP），挑解锁和晚高峰稳不稳看服务商的底层线路与落地维护。如果你想进一步了解如何在一个客户端内核里同时混用上述所有协议，可以继续查看 [sing-box 通用代理平台与 Hysteria2/TUIC 解析](/protocol/sing-box/)。
