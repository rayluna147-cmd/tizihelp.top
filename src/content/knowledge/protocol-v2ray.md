---
title: "V2Ray / VMess / VLESS 协议体系解析：传输层封装与 Reality 演进"
description: "深度拆解 V2Ray 与 Xray 的四层解耦架构，对比 VMess AEAD 与 VLESS 的报文帧结构，剖析 TLS-in-TLS 指纹、XTLS-Vision 流控与 Reality 零证书抗探测原理，并给出生产级配置与硬件开销分析。"
section: "protocol"
categoryLabel: "协议知识"
contentType: "技术百科"
directAnswer: "V2Ray（Project V）是模块化的网络代理平台而非单一协议；其原生加密协议为 VMess，而衍生分支 Xray（Project X）进一步发展出极简无加密协议 VLESS 及 XTLS-Vision、Reality 等现代传输技术。VMess 内置 AEAD 加密与时间戳鉴权，兼容性极广但在套 TLS 时易产生双重加密开销；VLESS 将安全完全交由外层 TLS 1.3 或 Reality，配合 XTLS-Vision 消除 TLS-in-TLS 长度指纹，无需自备域名与证书即可在公网直连环境下实现顶级抗主动探测能力。"
keywords:
  - "V2Ray"
  - "VMess"
  - "VLESS"
  - "Xray"
  - "Reality 协议"
  - "XTLS-Vision"
  - "WS TLS"
  - "XHTTP"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "19 分钟"
manualCode: "PR-03"
featured: true
order: 73
draft: false
schemaType: "TechArticle"
faqs:
  - q: "V2Ray、VMess、VLESS、Xray 之间到底是什么关系？"
    a: "V2Ray（Project V）是最初的开源代理平台内核；VMess 是 V2Ray 原创的有状态加密协议；Xray（Project X）是 2020 年从 V2Ray 分叉独立并高速演进的现代内核；VLESS 则是诞生于 V2Ray v4、由 Xray 生态发扬光大的轻量化无加密协议，目前常与 XTLS-Vision 流控和 Reality 传输安全层组合使用。"
  - q: "VMess 和 VLESS 在实际使用中哪个更好？"
    a: "在两端内核均支持的前提下，公网直连优先选 VLESS（搭配 XTLS-Vision + Reality 或 TLS）。VMess 自带协议层加密，叠加外层 TLS 时会产生冗余加解密计算；VLESS 剥离了协议层加密、不依赖系统时钟同步，且原生支持 Vision 流控消除 TLS-in-TLS 指纹。只有在兼容老旧客户端或接入现有机场中转节点时，VMess 才依然具备不可替代的广度。"
  - q: "使用 VMess 时为什么经常强调系统时间必须准确？"
    a: "VMess AEAD 在请求头的 AuthID 中嵌入了客户端的 UTC 时间戳以防御重放攻击，服务端允许的时钟误差窗口约为 ±90 秒。如果电脑或路由器系统时间偏差过大，服务端会直接静默丢弃连接。保持系统开启自动 NTP 校时即可彻底避免这类故障。"
  - q: "VLESS + Reality 为什么不需要买域名和申请 SSL 证书？"
    a: "Reality 在 TLS 1.3 握手阶段“借用”一个真实存在的合规海外大站（dest）作为回落目标。当主动探测器或普通浏览器访问代理端口时，服务端将流量透明转发给真实目标站，对方看到的是真实权威证书与正常网页；当合法客户端发起连接时，在 ClientHello 的 Session ID 字段中携带私钥可解的认证信息，服务端验证通过后立即接管连接完成高速转发，彻底省去域名购买与证书续签运维。"
  - q: "VLESS + Reality 可以套 Cloudflare 等 CDN 隐藏源站 IP 吗？"
    a: "不可以。Reality 需要客户端与你的源站服务器直接完成特制的 TLS 1.3 握手（在 Session ID 中传递认证信息），而 Cloudflare CDN 会在边缘节点终结 TLS 连接，破坏 Reality 握手。如果需要套用 CDN 隐藏真实 IP 或挽救被封 IP，应选择 VLESS + WebSocket + TLS 或 VLESS + XHTTP/gRPC + TLS。"
sources:
  - label: "Project V（v2fly/v2ray-core）官方文档与 VMess AEAD 协议规范"
    type: "官方资料"
    url: "https://www.v2fly.org/"
    note: "定义 V2Ray 路由架构、VMess AEAD 帧结构与底层传输解耦规范。"
  - label: "Project X（XTLS/Xray-core）官方文档与 VLESS / Vision / Reality 规范"
    type: "官方资料"
    url: "https://xtls.github.io/"
    note: "详述 VLESS 极简帧头、XTLS-Vision 消除 TLS-in-TLS 指纹原理及 Reality 零证书防探测机制。"
  - label: "TLS-in-TLS 嵌套加密流量识别公开研究（Frolov et al. / 社区分析）"
    type: "第三方资料"
    note: "阐明嵌套 TLS 握手在数据包长度序列上产生的统计指纹及随机填充（Padding）的防御效果。"
relatedUrls:
  - title: "Trojan 协议 TLS 伪装与回落机制"
    url: "/protocol/trojan/"
  - title: "sing-box 通用代理平台与规则集解析"
    url: "/protocol/sing-box/"
  - title: "Shadowsocks（SS）AEAD 与 SS2022 详解"
    url: "/protocol/ss/"
  - title: "主流代理协议综合对比与选型"
    url: "/protocol/compare/"
targetUrl: "/protocol/v2ray/"
---

## 实体定义与生态脉络

很多人刚接触代理工具时，会把“V2Ray”当成和 Shadowsocks 并列的一种具体协议。这在工程上其实是个误解：**V2Ray（Project V）本质上是一个高度模块化的网络代理核心平台**，而不是单一传输协议。

2015 年 V2Ray 诞生时，代理工具普遍把加密算法、路由规则和底层套接字死死耦合在一起。V2Ray 第一次把代理软件拆成了可自由拼装的积木：**入站（Inbound）**、**路由引擎（Routing）**、**DNS 模块**、**出站（Outbound）**和**底层传输（Transport）**。在这套底座之上，社区演化出了今天影响最深远的两大协议与两大内核：

- **VMess**：V2Ray 原创的有状态加密协议，强调自带独立加密与防重放认证，即使裸跑 TCP 也能完成端到端保护。
- **VLESS**：诞生于 V2Ray v4 时代、并在 **Xray-core（Project X）** 生态中被推向巅峰的新一代极简协议。它彻底放弃了协议层加解密，把安全全部交给外层 TLS 1.3 或 Reality，换取更低的开销与更强的扩展性。
- **v2fly 与 Xray 的分叉**：2020 年底，围绕 XTLS 传输加速技术与社区治理路线的分歧，部分核心开发者从 `v2fly/v2ray-core` 分叉出 `XTLS/Xray-core`。如今两者均保持维护，但前沿抗探测技术（如 **XTLS-Vision**、**Reality**、**XHTTP**）几乎全部由 Xray 率先提出并落地，随后被 `sing-box`、`Mihomo` 等通用内核迅速跟进吸收。

---

## 四层解耦架构与传输载体（Transport）拆解

要彻底玩转 V2Ray / Xray 体系，脑子里必须先立起这张四层封装图：

```text
[浏览器 / App 原始请求]
          │
          ▼
[1. 代理协议层: VMess 或 VLESS]         <-- 仅处理用户鉴权(UUID)、指令(TCP/UDP)、目标地址编码
          │
          ▼
[2. 传输载体层: Raw TCP / WS / gRPC / XHTTP] <-- 决定代理字节流封装成何种常见网络协议形态
          │
          ▼
[3. 传输安全层: None / TLS 1.3 / Reality]    <-- 负责真实链路加密、证书验证与防主动探测
          │
          ▼
[4. 底层网络套接字: TCP / IPv4 / IPv6]
```

正因为“协议层”和“传输载体层”彻底解耦，同一个 VLESS 或 VMess 协议才能根据不同网络环境切换出截然不同的形态：

### 1. Raw TCP（裸 TCP）
- **机制**：协议字节流不套任何 HTTP/WebSocket 帧头，直接进入 TLS 或 Reality 通道。
- **工程评价**：包头损耗最小、吞吐最高，且唯一能完整发挥 **XTLS-Vision** 流控特性的组合就是 `VLESS + Raw TCP + Vision + Reality/TLS`。缺点是无法经过 Cloudflare 等七层 HTTP CDN 反向代理。

### 2. WebSocket（WS + TLS）
- **机制**：客户端先发起标准 HTTP/1.1 `GET /path HTTP/1.1` 带 `Upgrade: websocket` 头完成协议升级，随后所有代理数据按 RFC 6455 封装进 WebSocket 二进制帧（客户端到服务端方向按规范还需做 4 字节 Masking 异或掩码）。
- **Early Data 优化（`?ed=2048`）**：传统 WS+TLS 需要先完成 TCP + TLS 握手，再额外花 1-RTT 做 HTTP Upgrade 握手，首包延迟偏高。通过在 WS 路径后附加 `?ed=2048`，客户端可以把首个代理数据包经 Base64 编码直接塞进 `Sec-WebSocket-Protocol` HTTP 请求头里随 Upgrade 一起发出，硬生生省掉 1 个 RTT。
- **适用场景**：**套用 Cloudflare 等免费 CDN 隐藏源站 IP 或挽救被封 IP 的经典方案**。代价是延迟受 CDN 绕路影响较大，且 WS 帧掩码与七层反代会带来额外的 CPU 开销。

### 3. gRPC（HTTP/2）
- **机制**：将代理流封装进标准 gRPC 双向流（底层为 HTTP/2 `DATA` 帧），天然支持在单条 TCP+TLS 长连接内并发多路复用大量子流，且能直接挂在 Nginx/Caddy 反向代理甚至支持 gRPC 的 CDN 后面。
- **工程权衡**：在高并发短连接网页加载时能显著减少 TLS 反复握手开销；但如果底层公网丢包严重，由于所有 HTTP/2 子流共享同一条 TCP 连接，单一丢包就会引发整个隧道的 **TCP 队头阻塞（Head-of-Line Blocking）**，导致所有网页同时卡顿。

### 4. XHTTP（原 SplitHTTP）
- **机制**：Xray 推出的新一代 HTTP 传输载体，打破了传统单连接双向传输的定式，支持将**上行请求与下行响应拆分为独立的 HTTP/2 或 HTTP/3 流**（甚至可以走不同路径或不同 CDN 边缘节点），并结合 XMUX 连接池灵活控制单连接生命周期与并发数。
- **工程评价**：比传统 WS 和 gRPC 拥有更强的抗流量特征分析能力，同时完整保留了穿透 CDN 与主流反向代理的兼容性，正在逐步成为“需要过 CDN 场景”下的新一代标准载体。

---

## VMess 与 VLESS 的报文帧结构与加密细节

把两个协议的字节流摆在桌面上一对比，就能瞬间明白为什么现代部署越来越倾向于 VLESS。

### 1. VMess AEAD 的帧结构（务必关闭 alterId）

早期 VMess（2020 年以前）使用基于 MD5 的 `alterId` 机制认证，服务端需要在内存里维护庞大的时间戳哈希表，且被学术界证实存在可探测的长度特征与重放隐患。现代所有活跃内核均已强制切换为 **VMess AEAD**（在配置中表现为 `alterId: 0`）。

VMess AEAD 客户端首包的字节布局非常严谨：

```text
[AuthID: 16B]
  └── AES-128-ECB(K_auth, [Timestamp: 8B UTC] | [Random: 4B] | [CRC32: 4B])
[HeaderLengthChunk: 18B]
  └── AES-128-GCM(K_len, Nonce_len, AD=AuthID, Plain=[CmdHeaderLen: 2B]) + Tag(16B)
[EncryptedNonce: 8B]
[CommandHeaderChunk: Variable + 16B Tag]
  └── Ver(1B) | BodyIV(16B) | BodyKey(16B) | RespAuthV(1B) | Opt(1B) |
      P(4b)+Sec(4b) | Res(1B) | Cmd(1B) | Port(2B) | AddrType(1B) | Addr | RandomPadding | FNV1a(4B)
[Body Data Chunks...]
  └── 每个分块含 [MaskedLen: 2B] + [AEAD Enc(Payload) + Tag: 16B]
```

拆解几个核心特征：
- **强时钟绑定**：`AuthID` 里包着 8 字节 UTC 时间戳，服务端用 `K_auth` 解开后先校 CRC32 再比对时间，偏差超过 **±90 秒**直接静默抛弃。
- **内置加密与双重加密陷阱**：`CommandHeader` 里的 `Sec` 字段指定了数据体加密算法（`aes-128-gcm`、`chacha20-poly1305` 或 `none`）。如果你已经在外层套了 TLS 1.3，却把 VMess 的 `security` 留成 `auto` 或 `aes-128-gcm`，数据就会经历“应用层 AES-GCM 加密 -> TLS 层再加密一次”的无谓损耗。在套 TLS 或走 IEPL 专线时，老手都会把 VMess 的加密显式设为 `none`（仅保留头部 AEAD 鉴权，数据体免二次加密）。

### 2. VLESS 的极简帧结构

VLESS 的设计哲学和 [Trojan](/protocol/trojan/) 异曲同工：**既然外层已经有久经考验的 TLS 1.3，协议层就绝不多管闲事。**

VLESS 请求头的完整字节布局干净得像教科书：

```text
Client -> Server:
+---------+----------+-----------+--------+---------+------+----------+------+---------+
| Version |   UUID   | AddonsLen | Addons | Command | Port | AddrType | Addr | Payload |
|  1B(0)  |   16B    |    1B     |  Var   |   1B    |  2B  |    1B    | Var  |  Stream |
+---------+----------+-----------+--------+---------+------+----------+------+---------+

Server -> Client:
+---------+-----------+--------+---------+
| Version | AddonsLen | Addons | Payload |
|  1B(0)  |    1B     |  Var   |  Stream |
+---------+-----------+--------+---------+
```

- **零加密、零时间依赖**：没有 AuthID 时间戳校验，彻底告别因用户电脑电池没电或时区错乱导致的莫名断连；也没有任何对称加密与分块 Tag 计算，首包额外开销只有二十几个字节。
- **原生扩展槽（Addons）**：通过 Protobuf 编码的 `Addons` 字段（例如填入 `flow: xtls-rprx-vision`），VLESS 可以在不破坏旧协议框架的前提下平滑引入流控、填充和未来扩展特性。
- **铁律**：绝对禁止在公网上裸跑无 TLS/Reality 保护的 VLESS，因为它的 UUID 和目标地址在协议层是纯明文发送的。

---

## 核心突破：XTLS-Vision 与 Reality 抗探测原理

如果说 VLESS 解决了协议层冗余开销，那么 **XTLS-Vision** 和 **Reality** 解决的则是整个代理行业最棘手的两大公网直连痛点：**TLS-in-TLS 流量指纹**与**域名/证书暴露风险**。

### 1. TLS-in-TLS 指纹是怎么暴露的？XTLS-Vision 如何化解？

今天互联网上 95% 以上的网页流量都是 HTTPS（内层 TLS）。当你用传统 `VLESS + TLS`、`VMess + TLS` 或 `Trojan` 去访问一个 HTTPS 网站时，外层代理隧道是 TLS，隧道里面包着的还是 TLS，这就是 **TLS-in-TLS（嵌套 TLS）**。

虽然中间审查设备解不开外层 TLS，但它能清楚地看到外层加密后每个 TCP 包的**方向、时序和精确字节数**：
- 内层浏览器发出的 `ClientHello` 通常在 517 字节左右，套上外层 TLS 记录头和 Tag 后，呈现出极具辨识度的固定包长；
- 紧接着内层目标站返回的 `ServerHello + Certificate`（2–4KB）以及双方极短的 `ChangeCipherSpec + Finished` 交互，会在外层 TCP 流上印出一串像心电图一样规律的包长序列。

学术界与工程实测均已证实，仅凭前几个数据包的包长序列模型，就能以极高准确率把嵌套 TLS 代理从普通 HTTPS 网页浏览中挑出来。

**XTLS-Vision** 的解法非常聪明，分两步走：
1. **握手期随机填充（Padding）**：当客户端与服务端检测到隧道内承载的是内层 TLS 1.2/1.3 握手报文时，Vision 会对前若干个握手记录强制追加可控范围的随机长度填充（Pad），彻底抹平内层 `ClientHello` 与证书包在外层表现出的长度指纹。
2. **数据期切换直通转发**：一旦 Vision 识别到内层 TLS 握手结束、进入高熵加密的 `Application Data` 阶段，它便停止填充，并在允许的底层条件下切入直接转发（减少冗余缓冲拷贝与加解密开销），既保住了隐蔽性，又把 CPU 负载压到了最低。

### 2. Reality：无需域名与证书的“借壳”TLS 1.3

过去在海外 VPS 上自建一个高隐蔽性的 TLS 代理，运维门槛相当高：得去买域名、配 DNS 解析、搭 Nginx 写伪装站、装 Certbot 定期续签 Let's Encrypt 证书。更麻烦的是，个人买来的冷门廉价域名（如 `.xyz`、`.top`）配上一张免费证书，加上服务器 IP 上除了这个冷门站没有任何正常业务，在长期流量审计中本身就显得很扎眼。

**Reality** 换了一个维度思考问题：**既然大厂网站的 TLS 1.3 证书和指纹永远不会被封，为什么不直接把大厂当成自己的伪装壳？**

它的完整握手与抗探测机制如下：

```text
                       ┌──(SessionID 解密认证成功: 合法客户端)──> 服务端接管连接，下发临时加密握手并建立 VLESS 隧道
[外部连接] ─(TLS 1.3)─> [Xray/sing-box Reality 服务端]
                       └──(认证失败: 主动探测器 / 浏览器 / 扫描器)──> 原封不动透明转发至真实目标站 (如微软/苹果/大型合规站)
```

具体到字节级握手过程：
1. 服务端生成一对 **X25519** 公私钥，并配置一个真实的外部目标站点（`dest`，例如某支持 TLS 1.3 与 HTTP/2 的大型科技公司或合规大站域名）。
2. 合法客户端发起连接时，调用 **uTLS** 库模拟真实浏览器（如 Chrome、Firefox、Safari）的 TLS 1.3 `ClientHello` 指纹，将 `SNI` 设为目标大站域名；同时利用服务端公钥与本地临时私钥算出共享密钥，把协议版本、时间戳和 `shortId` 经 AES-GCM 加密后，**悄无声息地填进 `ClientHello` 里原本就是 32 字节随机数的 `Session ID` 字段中**。
3. 服务端收到 `ClientHello` 后，瞬间用自己的 X25519 私钥尝试解密 `Session ID`：
   - **如果是合法客户端**：解密校验通过！服务端直接接管该连接，用派生密钥生成合法的临时签名响应完成 TLS 1.3 握手，随即进入 VLESS + XTLS-Vision 高速转发。
   - **如果是任何非授权访问（包括防火墙的主动回连探测）**：解密失败，服务端立刻与真实的 `dest` 站点建立 TCP 连接，把探测器发来的原始字节流原样透传过去，再把大站返回的真实 `ServerHello`、真实 DigiCert/GlobalSign 权威证书和真实网页内容原样传回给探测器。

在中间观察者眼里，你的 VPS 端口既没有冷门域名，也没有可疑自签名证书，主动探测时返回的是百分之百货真价实的知名网站证书与响应，从根本上消灭了服务端侧的静态指纹。

> [!IMPORTANT]
> 挑选 Reality 的 `dest`（偷取目标站）有三条硬性工程准则：① 必须支持 **TLS 1.3**、**X25519** 和 **H2（HTTP/2）**；② 不要选套在 Cloudflare 后面且可能触发 WAF 拦截的站点；③ 尽量选与你的 VPS **地理位置相近、甚至同机房/同自治系统（ASN）的站点**——如果 VPS 在日本东京，却去借用德国法兰克福的网站，主动探测器可能会通过异常偏高的握手 RTT 发现回源中继痕迹。

---

## 常见组合方案全景对比

| 协议与传输组合 | 核心技术优势 | 主要短板与约束 | 典型推荐场景 |
| :--- | :--- | :--- | :--- |
| **VLESS + Raw TCP + Vision + Reality** | 零域名证书运维、消除 TLS-in-TLS 指纹、转发效率极高 | 无法过 CDN，直连强依赖 VPS 线路质量，老客户端不支持 | **个人 VPS 公网直连首选主力** |
| **VLESS + WS / XHTTP + TLS** | 可无缝接入 Cloudflare 等 CDN 隐藏源站 IP，穿透力极强 | 需自备域名与证书，过 CDN 时延迟较高 | **救活被封 IP、高防隐匿直连** |
| **VLESS + gRPC + TLS** | HTTP/2 多路复用降低短连接握手开销，兼容 Nginx 反代 | 单 TCP 承载多流，高丢包线路易发队头阻塞 | 与现有 Nginx/Caddy 网站共存 |
| **VMess + TCP / WS（无 TLS）** | 协议自带 AEAD 加密，几乎 100% 兼容老旧客户端 | 公网直连裸跑易被识别，须依赖专线保护 | 国内中转、IPLC / IEPL 专线节点 |
| **VMess + WS + TLS** | 历史兼容性最广的过 CDN 方案 | 默认配置易触发双重加密（须手设 `security: none`） | 兼容老旧设备的 CDN 备用线路 |

---

## 移动端 vs 路由器：CPU、内存与续航开销实测

同样跑 V2Ray/Xray 体系，选错传输组合，设备发热和吞吐差距能拉出两三倍。

### 1. 手机端（iOS / Android）续航与内存表现
- **避开“双重加密 + WS Masking”陷阱**：在手机上跑 `VMess (aes-128-gcm) + WS + TLS`，每收发一个数据包都要经过 TLS 加解密、WebSocket 帧封装与掩码异或、VMess AEAD 再次加解密三道工序，再加上 WS 多出的一次握手往返，在移动网络下明显更费电、机身更容易温热。
- **VLESS + Vision + Reality 的能效优势**：只有一层标准 TLS 1.3 加密（手机 ARMv8 Crypto 指令集原生硬件加速），握手完成后 Vision 减少冗余处理，实测在千兆 Wi-Fi 下连续拉取 4K 视频流，iPhone 与主流安卓旗舰的功耗与原生访问 HTTPS 网站几乎无异。
- **iOS 内存控制**：Xray-core 和 sing-box 运行 VLESS Reality 时，单协议层内存占用极低；但要注意在移动端切勿加载过于臃肿的全量明文路由规则（建议在 [sing-box](/protocol/sing-box/) 中使用 `.srs` 二进制规则集，或在 Shadowrocket 中精简规则），以免触碰 iOS 扩展进程 50MB 内存红线。

### 2. OpenWrt 路由器与软路由瓶颈分析
- **x86 软路由（如 N100 / J4125）与高性能 ARM64 路由**：自带 AES-NI 或 ARMv8 AES 指令集，运行 `VLESS + Reality` 单核跑满 500Mbps–1Gbps 非常轻松。
- **老旧 MIPS / 无 AES 加速硬路由（如 MT7621）**：如果跑 `VLESS + Reality`，TLS 1.3 握手阶段会自动协商加密套件；由于底层 Go TLS 库在检测到 CPU 缺乏 AES 硬件加速时，会自动优先偏好 **ChaCha20-Poly1305** 套件，因此实测吞吐并不会像硬跑软件 AES 那样断崖式暴跌。但受限于 Reality 握手时的 X25519 椭圆曲线计算和 Go 运行时本身的内存基线，老旧 128MB 内存路由器更适合在家庭内网配合专线机场使用轻量的 [Shadowsocks AEAD/SS2022](/protocol/ss/)，把重型 TLS 握手留给算力充沛的终端设备。

---

## 生产级配置示例

部署 Reality 服务端前，先用 `xray` 二进制生成 UUID、X25519 密钥对和随机 `shortId`：

```bash
# 生成 UUID
xray uuid

# 生成 Reality X25519 私钥与公钥
xray x25519

# 生成 8 字节十六进制 shortId
openssl rand -hex 8
```

### 1. 服务端：`Xray-core` VLESS + TCP + XTLS-Vision + Reality 配置

```json
{
  "log": {
    "loglevel": "warning"
  },
  "inbounds": [
    {
      "tag": "vless-reality-in",
      "listen": "0.0.0.0",
      "port": 443,
      "protocol": "vless",
      "settings": {
        "clients": [
          {
            "id": "550e8400-e29b-41d4-a716-446655440000",
            "flow": "xtls-rprx-vision"
          }
        ],
        "decryption": "none"
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "show": false,
          "dest": "www.apple.com:443",
          "xver": 0,
          "serverNames": [
            "www.apple.com"
          ],
          "privateKey": "YOUR_X25519_PRIVATE_KEY",
          "shortIds": [
            "6ba85179e30d4fc2"
          ]
        }
      },
      "sniffing": {
        "enabled": true,
        "destOverride": ["http", "tls", "quic"]
      }
    }
  ],
  "outbounds": [
    {
      "protocol": "freedom",
      "tag": "direct"
    }
  ]
}
```

### 2. 客户端：`Xray-core` 出站配置片段（v2rayN / v2rayNG 同源）

```json
{
  "outbounds": [
    {
      "tag": "proxy-reality",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "203.0.113.10",
            "port": 443,
            "users": [
              {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "encryption": "none",
                "flow": "xtls-rprx-vision"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "fingerprint": "chrome",
          "serverName": "www.apple.com",
          "publicKey": "YOUR_X25519_PUBLIC_KEY",
          "shortId": "6ba85179e30d4fc2",
          "spiderX": "/"
        }
      }
    }
  ]
}
```

### 3. 客户端：`Mihomo (Clash.Meta)` 节点 YAML 片段

```yaml
proxies:
  - name: "日本直连 | VLESS-Reality"
    type: vless
    server: 203.0.113.10
    port: 443
    uuid: 550e8400-e29b-41d4-a716-446655440000
    network: tcp
    tls: true
    udp: true
    flow: xtls-rprx-vision
    servername: www.apple.com
    client-fingerprint: chrome
    reality-opts:
      public-key: YOUR_X25519_PUBLIC_KEY
      short-id: 6ba85179e30d4fc2
```

---

## 迁移建议与高频排错清单

无论你是从老旧的 `VMess + WS + TLS` 升级，还是准备从传统机场转向自建或混合方案，下面几条实操经验能帮你少走弯路：

1. **客户端生态先行确认**：
   - VMess（AEAD）几乎全平台无死角兼容；而 **VLESS + Reality + XTLS-Vision** 必须使用现代内核，包括 **Xray-core**（v2rayN、v2rayNG）、**sing-box**（Hiddify、Karing、SFA/SFI）、**Mihomo**（Clash Verge Rev、FlClash）以及 iOS 端的 **Shadowrocket / Stash**。部署前请先前往 [客户端下载与配置指南](/clients/) 核对版本。
2. **明确自建与商用专线的边界**：
   - 如果你有一台线路尚可（如 CN2 GIA、9929 或移动快乐机）的海外 VPS，**VLESS + TCP + Vision + Reality** 是目前公网直连最省心、最耐打的黄金方案。
   - 但协议无法凭空变出物理带宽——如果你的直连 VPS 晚高峰跨国丢包高达 20%，再强的 Reality 也救不了 TCP 吞吐。此时要么在同一台 VPS 上加配基于 QUIC 的 Hysteria2 兜底，要么干脆参考 [主流机场评测与排行](/airport/ranking/) 直接选用带国内中转和 IEPL 专线的商用服务。
3. **部署 VLESS Reality 必查的 4 个排错项**：
   - **忘填 `flow` 或客户端不支持 Vision**：服务端配置了 `xtls-rprx-vision`，客户端未填 `flow` 字段会直接握手失败。
   - **漏配 `client-fingerprint`（uTLS 指纹）**：Reality 强依赖 uTLS 模拟真实浏览器 ClientHello，不指定指纹（如 `chrome` / `firefox` / `random`）会导致握手特征异常或直接被内核拒绝启动。
   - **`dest` 目标站不合规范**：用 `curl -I --tlsv1.3 --http2 https://目标域名` 提前在 VPS 本地验证目标站是否真正支持 TLS 1.3 + H2，且确保从你的 VPS 到该站点的 ping 延迟越低越好（理想值 < 20ms）。
   - **旧 VMess 节点连不上**：检查客户端是否还残留 `alterId: 64` 这种早已废弃的写法（现代服务端已强制 AEAD，必须改为 `0`），并确认设备系统时钟与标准 UTC 误差在 90 秒以内。
