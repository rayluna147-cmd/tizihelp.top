---
title: "Trojan 协议详解：标准 TLS 伪装原理、回落机制与中转专线配合说明"
description: "深度解析 Trojan 协议的字节级帧结构、标准 TLS 1.2/1.3 加密通道、真实网站回落（Fallback）防御主动探测原理、skip-cert-verify 安全边界、移动端与路由器性能开销及生产级配置实践。"
section: "protocol"
categoryLabel: "协议知识"
contentType: "技术百科"
directAnswer: "Trojan 是一种直接将代理流量封装在标准 HTTPS（TLS 1.2/1.3）连接内部的极简代理协议。它自身不执行额外加密，把机密性与完整性完全托付给真实 TLS 协议栈，并通过“合法 SHA224 密码哈希放行代理、非法探测透明回落至真实网页”的 Fallback 机制抵御主动探测。凭借单层硬件加速、无时钟同步依赖、极高的跨平台客户端兼容性及出色的 443 端口抗运营商 QoS 能力，Trojan 已成为商用中转机场与合规建站自建场景的常青树主力协议。"
keywords:
  - "Trojan 协议"
  - "Trojan 原理"
  - "TLS 伪装"
  - "Trojan 回落机制"
  - "Trojan Fallback"
  - "Trojan 中转"
  - "skip-cert-verify"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "17 分钟"
manualCode: "PR-04"
featured: true
order: 74
draft: false
schemaType: "TechArticle"
faqs:
  - q: "Trojan 协议的名字和“木马病毒”有关吗？安全吗？"
    a: "与恶意软件毫无关系。Trojan 取自“特洛伊木马”的比喻——把代理数据藏身于互联网最常见、最不可阻断的标准 HTTPS（TLS）加密流量内部，让外层看起来与正常访问加密网页毫无二致。协议规范完全开源透明，端到端传输受标准 TLS 1.2/1.3 保护。"
  - q: "为什么机场的 Trojan 节点经常开启 skip-cert-verify（跳过证书验证）？有安全风险吗？"
    a: "商用机场的入口往往经过国内多线中转机或专线转发，入口 IP 和域名需要频繁切换或轮换，部分服务商为简化大规模集群的证书运维，会使用自签名证书或统一回源证书并要求客户端跳过校验。这样虽然能正常连通，但从严格密码学角度看，跳过校验会让“本地到中转入口”这一段失去防中间人攻击（MITM）的能力（好在访问 HTTPS 目标网站时仍有内层端到端 TLS 保护）。如果你是个人自建节点，务必配置真实域名与 Let's Encrypt 等权威 CA 证书，并坚决关闭 skip-cert-verify。"
  - q: "原版 trojan-gfw 已经很久不更新了，Trojan 协议还能放心用吗？"
    a: "完全可以放心使用。最早的 C++ 实现（trojan-gfw）与 Go 衍生版（trojan-go）虽然已停止活跃开发，但 Trojan 协议规范本身极其精简稳固，早已作为核心内置协议被 sing-box、Xray-core、Mihomo（Clash.Meta）以及 Shadowrocket、Surge、Stash 等现代活跃客户端原生实现，并持续获得 TLS 1.3、uTLS 浏览器指纹伪造和高性能转发优化。"
  - q: "在 IPLC/IEPL 专线上，Trojan 和 Shadowsocks（SS2022）哪个更好？"
    a: "两者各有优势。在受保护的专线上，Shadowsocks（AEAD/SS2022）没有外层 TLS 握手，首包延迟略低、服务端 CPU 负载最轻；而 Trojan 的强项在于“本地家庭宽带到国内中转入口”这一段公网路径也是标准 TLS 443 流量，在部分地区晚高峰运营商对非常规高端口或未知加密流实施激进 QoS 限速时，Trojan 往往表现更稳健，而且没有任何系统时钟同步要求。"
  - q: "Trojan 支持 UDP 转发吗？打联机游戏或语音通话表现如何？"
    a: "支持，但底层走的是 UDP-over-TLS-TCP 隧道。Trojan 将每个 UDP 数据报加上地址和长度前缀后，封装在现有的 TLS TCP 流中传输。好处是能够轻松穿透封锁 UDP 的公司内网或校园网；缺点是在公网高丢包线路上跑实时语音或竞技游戏时，可能会受到底层 TCP 重传引起的延迟抖动。若在低丢包 IEPL 专线上使用，则表现非常稳定。"
sources:
  - label: "Trojan Protocol Specification（Trojan 官方协议规范文档）"
    type: "官方资料"
    url: "https://trojan-gfw.github.io/trojan/protocol"
    note: "定义 Trojan 协议头格式（56 字节 SHA224 密码哈希、CRLF 分隔符、SOCKS5 地址编码、UDP 封装及回落逻辑）。"
  - label: "sing-box / Xray-core Trojan 入站与出站工程文档"
    type: "官方资料"
    url: "https://sing-box.sagernet.org/"
    note: "现代代理内核对 Trojan 协议、uTLS 客户端指纹模拟及多协议回落分流的实现说明。"
  - label: "USENIX / 学术界关于全加密代理与 TLS 代理抗探测能力的公开研究"
    type: "第三方资料"
    note: "对比无特征高熵流与标准 HTTPS/TLS 代理在主动探测、熵值检测及流指纹分析中的攻防表现。"
relatedUrls:
  - title: "V2Ray / VMess / VLESS 与 Reality 详解"
    url: "/protocol/v2ray/"
  - title: "Shadowsocks（SS）AEAD 与 SS2022 详解"
    url: "/protocol/ss/"
  - title: "中转线路（Relay）工作原理与分类"
    url: "/routes/relay/"
  - title: "主流代理协议综合对比与选型"
    url: "/protocol/compare/"
targetUrl: "/protocol/trojan/"
---

## 实体定义与“反加密竞赛”哲学

在 2019 年 **Trojan** 诞生之前，代理协议的演进基本沿着两条路在走：一条是以早期 Shadowsocks 为代表的“把流量变成毫无规律的纯随机噪声”；另一条是以 [SSR](/protocol/ssr/) 为代表的“自己手写几十行代码去模仿 HTTP 或 TLS 的外壳”。后来的攻防实践证明，这两条路在公网直连环境下都撞上了天花板——纯随机噪声会被熵值检测一网打尽，手写模仿外壳则经不起状态机校验与主动探测。

Trojan 提出了一种极具工程美感的第三条路线：**既然互联网上占比最高、最不可能被一刀切封锁的流量是标准 HTTPS（TLS），那就别再发明自定义加密协议，也别去拙劣地模仿 TLS——直接把代理塞进真正的 TLS 1.2/1.3 协议栈里。**

从架构上看，Trojan 自身薄得几乎看不见：它不做任何对称或非对称加密计算，甚至连时间戳防重放机制都没写，只负责在真实 TLS 隧道建立之后，用 56 字节的密码哈希做一次瞬时鉴权并交代目标地址。所有安全保障全部委托给久经全球互联网考验的 OpenSSL / BoringSSL / Go TLS 栈，而所有针对非授权流量的防御则交给后端真实的 Web 服务器（回落机制）。

---

## 报文帧结构与字节级封装规范

Trojan 协议规范极其克制，整份规范文档不到两页纸，却把 TCP 与 UDP 转发交代得滴水不漏。

### 1. 标准 TLS 握手阶段

客户端向 Trojan 服务端（通常监听在标准 HTTPS 的 `443` 端口）发起连接时，第一步是执行 **100% 标准的 TCP 三次握手与 TLS 1.2/1.3 握手**：
- 客户端发送合法的 `ClientHello`（携带目标域名 SNI，且现代客户端普遍启用 **uTLS** 模拟真实 Chrome/Firefox/Safari 的 JA3/JA4 指纹）。
- 服务端返回受权威 CA（如 Let's Encrypt、ZeroSSL、DigiCert）签发的真实 X.509 证书链，完成 ECDHE 密钥协商。

在这个阶段，中间网络设备抓包看到的与你用浏览器打开一个普通 HTTPS 网站没有任何区别。

### 2. TCP 请求帧布局

TLS 加密信道就绪后，客户端在密文流里发出的首个应用数据包遵循如下字节格式：

```text
+-----------------------+------+-----+------+----------+----------+------+---------+
| hex(SHA224(password)) | CRLF | CMD | ATYP | DST.ADDR | DST.PORT | CRLF | Payload |
+-----------------------+------+-----+------+----------+----------+------+---------+
|        56 Bytes       |  2B  | 1B  |  1B  | Variable |    2B    |  2B  | Stream  |
+-----------------------+------+-----+------+----------+----------+------+---------+
```

这里有三个精妙的工程细节：
1. **为什么是 `hex(SHA224(password))`（56 字节）？**
   - 首先，不传明文密码避免了密码在内存或异常日志中裸露；其次，SHA224 输出 28 字节摘要，转为小写十六进制 ASCII 字符串后严格固定为 **56 字节**，服务端不需要先读长度字段，直接截取首包前 56 字节查哈希表即可完成 O(1) 鉴权。
   - 紧随其后的 `CRLF`（`0x0D 0x0A`）作为显式分隔符，让合法的 Trojan 头部与普通 HTTP 请求（如 `GET / HTTP/1.1\r\n`）在字节结构上绝无混淆可能。
2. **指令与 SOCKS5 地址编码**：
   - `CMD` 为 1 字节：`0x01` 代表 TCP CONNECT，`0x03` 代表 UDP ASSOCIATE。
   - `ATYP + DST.ADDR + DST.PORT` 完全复用标准 SOCKS5 地址格式（`0x01` IPv4、`0x03` 域名、`0x04` IPv6），解析成本极低。
3. **无响应头零开销**：
   - 验证通过后，服务端**不回发任何 Trojan 协议响应头**，直接连接目标网站并把目标返回的数据原样写入 TLS 隧道。整条连接在首包之后彻底退化为纯粹的双向字节流透传。

### 3. UDP 封装帧布局（UDP-over-TLS-TCP）

由于标准 TLS 运行在 TCP 之上，Trojan 处理 UDP 流量（例如 DNS 查询、QUIC 探测、语音或游戏包）时，采用的是**在 TLS TCP 隧道内按帧封装 UDP 数据报**的方式。当请求头的 `CMD = 0x03` 时，双方按以下格式收发每一个 UDP 包：

```text
+------+----------+----------+--------+------+-------------+
| ATYP | DST.ADDR | DST.PORT | Length | CRLF | UDP Payload |
+------+----------+----------+--------+------+-------------+
|  1B  | Variable |    2B    |   2B   |  2B  |   Length B  |
+------+----------+----------+--------+------+-------------+
```

- **优势**：所有 UDP 数据都被包裹在标准 TCP 443 的 HTTPS 流量里，哪怕你身处彻底封禁 UDP 协议的企业内网、酒店 Wi-Fi 或校园网，DNS 解析与基于 UDP 的应用依然能正常连通。
- **代价**：底层依然是 TCP。如果在丢包率 10% 以上的劣质公网直连线路上通过 Trojan 承载实时音视频通话，外层 TCP 的丢包重传与队头阻塞会放大延迟抖动；但在低丢包的国内中转或 [IEPL 专线](/routes/iepl/) 环境下，这种封装非常稳健。

---

## 回落机制（Fallback）与抗主动探测实战

只靠外层套 TLS 并不够安全——如果审查系统的主动探测器（Active Prober）直接用标准 HTTPS 客户端向你的服务器 443 端口发一个 `GET / HTTP/1.1`，服务端该怎么回应？

早期很多代理协议在鉴权失败时会直接发 TCP `RST` 或关闭连接，或者返回一个莫名其妙的 400 Bad Request。这种“拒人千里之外”的行为在主动探测器眼里就是明晃晃的破绽。

**Trojan 的杀手锏正是透明回落机制（Fallback）：**

```text
                          ┌──(前 56B 匹配合法密码哈希)──> 解析目标地址，透明转发代理流量
[外部连接] ─(真实 TLS 443)─> [Trojan 服务端]
                          └──(不匹配 / 普通 HTTP / 畸形探测)──> 将解密后的原始明文透传至本地 Nginx/Caddy 真实网站
```

整个回落过程对探测者完全无感：
1. 探测器与你的服务器完成了合法的 TLS 1.3 握手，校验证书完全有效（域名匹配、CA 权威、未过期）。
2. 探测器发送 `GET / HTTP/1.1\r\nHost: your-domain.com\r\n...`。
3. Trojan 服务端解密出首包，检查前 56 字节，发现既不是合法密码哈希，也不是 `56B + CRLF` 结构。服务端**既不报错，也不断开**，而是立刻建立一条指向本地 `127.0.0.1:8080`（Nginx / Caddy）的连接，把刚才读到的明文 HTTP 请求一字不差地原样递交过去，再把 Web 服务器生成的完整 HTML 网页通过同一条 TLS 隧道回传给探测器。

### 生产部署中容易忽略的三个抗探测细节

1. **绝不要只放一个默认 Nginx 欢迎页**：
   如果回落网站只是空荡荡的 "Welcome to nginx!" 或者 403 Forbidden，在高级风控和人工复核眼里依然显得像个“专门为了伪装而搭的空壳”。最稳妥的做法是放一个正常的静态技术博客、个人简历站、开源文档镜像，或者干脆把 Trojan 挂在你原本就在正常运营的业务站点前面。
2. **善用 `PROXY Protocol` 与真实回落端口隔离**：
   后端 Nginx 应仅监听在 `127.0.0.1:8080`（不要把 8080 暴露到公网），避免扫描器绕过 443 直接扫到后端。如果需要让 Nginx 访问日志正确记录访客真实 IP，可在 Xray/sing-box 与 Nginx 之间开启 `PROXY Protocol v1/v2`。
3. **直面 TLS-in-TLS 特征与 uTLS 加固**：
   必须客观承认，原版 `Trojan + TCP + TLS` 依然存在我们在 [V2Ray / VLESS 解析](/protocol/v2ray/) 中讨论过的 **TLS-in-TLS 握手包长指纹**——即通过外层 TLS 隧道访问内层 HTTPS 网站时，前几个数据包的大小序列具备一定规律性。在公网直连环境下，现代 Trojan 部署通常会配合两项加固手段：
   - **客户端强制启用 uTLS**：让外层 TLS `ClientHello` 完整复刻真实 Chrome/Safari 的密码套件与扩展顺序，消灭 Go 语言原生 TLS 库的默认指纹。
   - **按需启用多路复用（sing-mux / Mux）+ Padding**：在客户端与服务端之间复用长连接并加入随机填充，进一步抹平单连接内层 TLS 握手的长度特征。

---

## 商用中转、IEPL 专线与 `skip-cert-verify` 深度解析

如果你翻看 [主流机场评测与排行](/airport/ranking/)，会发现一个非常显著的现象：在商用中转与专线机场里，**Trojan 和 Shadowsocks（AEAD/SS2022）几乎平分天下**，很多高口碑大厂甚至把全线节点默认切换成了 Trojan。这背后全是实打实的工程考量。

### 1. 专治国内接入段的运营商 QoS 限速

即便是顶级的深港 IEPL 专线，数据包离开你家路由器后，第一跳依然要经过本地电信/联通/移动的民用宽带，才能抵达深圳或上海的国内中转入口机房。近年来，不少地区运营商在晚高峰（20:00–23:30）会对非标准高端口（例如 20000–60000 端口）上的未知高熵加密流量执行激进的 QoS 限速或随机丢包。

而把接入段封装成 **443 端口的 Trojan 标准 TLS 流量**后，在本地宽带运营商的流控设备眼里，这就是一条再普通不过的国内机房 HTTPS 访问连接，抗晚高峰 QoS 限速的能力往往优于裸跑高端口的纯加密协议。

### 2. 零时钟同步依赖，大幅压低运维客诉

用过 VMess 或 SS2022 的运维都深有体会：每天工单里总有一批用户反馈“节点测速延迟 30ms，但所有网页都打不开”，排查半天发现是用户的 Windows 双系统主板时间慢了 2 分钟，触发了服务端的时间戳防重放拦截。

Trojan 协议本身**完全不校验时间戳**（重放防御与密钥前向安全全部交给外层 TLS 1.3 的 ECDHE 临时密钥交换完成）。只要你的设备时间没有离谱到超出 TLS 证书的有效期（通常是好几个月甚至一年），Trojan 就能稳稳连上，极大降低了跨平台用户的排错成本。

### 3. 四层负载均衡（SNI 分流）极其友好

大型机场的国内入口集群往往需要承载数万并发连接，并随时进行入口容灾切换。由于 Trojan 跑在标准 TLS 之上，前端可以直接架设成熟的 **HAProxy** 或 **Nginx Stream**，根据 TLS `ClientHello` 里的 SNI 字段做纯四层零解密转发与健康检查，架构极其稳固。

### 4. 理性看待机场节点的 `skip-cert-verify: true`

很多用户在看机场下发的 Clash/sing-box 配置时，会发现 Trojan 节点里带着一行 `skip-cert-verify: true`（跳过 TLS 证书校验），心里难免犯嘀咕：这安全吗？

- **为什么机场这么配**：中转机场的国内入口域名或 IP 经常因为备案、清洗或线路调整而快速轮换，如果几百个节点每个都单独签发、同步并自动续期 CA 证书，一旦某个节点证书过期没续上，全站用户都会瞬间断网。因此不少机场会在回源落地机上放一张统一的自签名或泛域名证书，然后让客户端跳过证书链校验。
- **真实风险评估**：跳过证书验证意味着“你的设备 <-> 代理节点”这一段外层 TLS 丧失了对主动中间人攻击（MITM）的防线；但好在你访问 Google、GitHub、网银或即时通讯 App 时，应用本身还有一层严格的端到端 HTTPS/TLS 加密，中间人无法解开你的账号密码和聊天内容。即便如此，**如果是你个人自建的 Trojan 节点，请务必使用真实域名 + Let's Encrypt 证书，并始终保持 `skip-cert-verify: false`**，不要给自己留任何安全敞口。

---

## 移动端 vs 路由器：CPU、内存与续航开销

在真实终端上的资源消耗，Trojan 属于非常均衡的“全能选手”：

- **硬件加速红利**：因为 Trojan 不在应用层做二次加密，所有加解密全部落在标准 TLS 1.3 上。在具备 **AES-NI** 的 PC/N100 软路由和具备 **ARMv8 Crypto** 的现代手机上，单核 AES-GCM 吞吐轻松突破千兆，CPU 占用与 [VLESS](/protocol/v2ray/) 基本持平，明显低于未关闭二次加密的 `VMess + TLS`。
- **无 AES 指令集的老旧路由器**：对于 MT7621 等缺乏 AES 硬件加速的入门路由器，现代内核（`sing-box` / `Mihomo`）在建立 Trojan TLS 1.3 握手时，会自动根据本机 CPU 特性把 `TLS_CHACHA20_POLY1305_SHA256` 排到密码套件优先级前列，避开纯软件 AES 的性能泥潭，日常跑满 100–200Mbps 家宽压力不大。
- **手机端续航与首包延迟**：相比无握手的 [SS2022](/protocol/ss/)，Trojan 每次新建 TCP 连接多出一次 TLS 1.3 的 1-RTT 握手。在 25–40ms 的深港/沪日专线上，这 1 个 RTT 的体感差异几乎为零，且现代客户端支持 TLS Session Resumption（会话恢复），频繁重连时开销很低；只有在 180ms+ 的高延迟美西直连线路上加载几十个碎图网页时，首屏速度才会略逊于 0-RTT 的 SS2022 或 QUIC 类协议。

---

## Trojan 与主流协议核心维度对比

| 对比维度 | Trojan | Shadowsocks（AEAD / SS2022） | VLESS + Reality |
| :--- | :--- | :--- | :--- |
| **外层加密与认证** | 标准 TLS 1.2 / 1.3 + 56B SHA224 哈希 | 协议内置 AEAD / BLAKE3 + PSK | 借壳 TLS 1.3 + XTLS-Vision + UUID |
| **自备域名与证书** | 公网直连自建需要；中转机场统一管理 | 不需要 | 不需要 |
| **主动探测防御** | 透明回落（Fallback）至本地真实网站 | 静默丢弃 / 防重放（无网页回落） | 透明转发至外部知名真实大站 |
| **系统时钟同步要求** | **无严格要求**（只要在证书有效期内） | SS2022 须严格在 ±30 秒内 | 无严格要求 |
| **UDP 承载机制** | UDP-over-TLS-TCP（穿透强，弱网易抖动） | 原生 UDP（SS2022 带会话防重放） | 原生 / 封装（取决于底层传输） |
| **客户端全平台覆盖** | **极高（几乎 100% 主流与老客户端支持）** | 极高（AEAD 最广，SS2022 需新内核） | 高（主流现代内核全覆盖） |
| **最擅长的主战场** | **中转/专线主力、与现有网站共存自建** | 专线极限吞吐、低配路由器首选 | 无域名公网直连自建首选 |

---

## 生产级配置示例

虽然原版 `trojan-gfw` 已停更，但今天部署 Trojan 服务端根本不需要找老旧二进制，直接用 **`sing-box`** 或 **`Xray-core`** 即可获得最新的 TLS 1.3、ALPN、uTLS 和回落支持。

### 1. 服务端：`sing-box` Trojan + 真实证书 + 本地网站回落配置

假设你已为 `blog.example.com` 通过 ACME/Certbot 签发了正规证书，并在本地 `127.0.0.1:8080` 跑着一台真实的静态博客 Nginx 服务：

```json
{
  "log": {
    "level": "warn"
  },
  "inbounds": [
    {
      "type": "trojan",
      "tag": "trojan-in",
      "listen": "::",
      "listen_port": 443,
      "users": [
        {
          "name": "main-user",
          "password": "ReplaceWithStrongRandomPassword_32Chars!"
        }
      ],
      "tls": {
        "enabled": true,
        "server_name": "blog.example.com",
        "alpn": ["h2", "http/1.1"],
        "certificate_path": "/etc/letsencrypt/live/blog.example.com/fullchain.pem",
        "key_path": "/etc/letsencrypt/live/blog.example.com/privkey.pem"
      },
      "fallback": {
        "server": "127.0.0.1",
        "server_port": 8080
      }
    }
  ],
  "outbounds": [
    {
      "type": "direct",
      "tag": "direct"
    }
  ]
}
```

### 2. 客户端：`sing-box` 出站配置（开启 uTLS 浏览器指纹）

```json
{
  "outbounds": [
    {
      "type": "trojan",
      "tag": "trojan-selfhost",
      "server": "blog.example.com",
      "server_port": 443,
      "password": "ReplaceWithStrongRandomPassword_32Chars!",
      "tls": {
        "enabled": true,
        "server_name": "blog.example.com",
        "insecure": false,
        "utls": {
          "enabled": true,
          "fingerprint": "chrome"
        }
      }
    }
  ]
}
```

### 3. 客户端：`Mihomo (Clash.Meta)` 节点 YAML 片段

```yaml
proxies:
  # 个人自建推荐写法：严格校验证书 + 开启 uTLS 指纹
  - name: "自建站点 | Trojan-TLS"
    type: trojan
    server: blog.example.com
    port: 443
    password: "ReplaceWithStrongRandomPassword_32Chars!"
    sni: blog.example.com
    udp: true
    skip-cert-verify: false
    client-fingerprint: chrome

  # 商用中转机场常见写法（由机场订阅自动下发）
  - name: "新加坡专线 | Trojan"
    type: trojan
    server: sg-entry.airport.example
    port: 443
    password: "airport_assigned_token"
    sni: origin-sg.airport.example
    udp: true
    skip-cert-verify: true
```

---

## 生态兼容性与工程选型建议

Trojan 拥有整个代理生态里最省心的跨平台兼容性之一：无论是 Windows/macOS 上的 Clash Verge Rev、FlClash、v2rayN、Surge、Hiddify，还是手机端的 Shadowrocket、Stash、Quantumult X、sing-box（SFA/SFI），亦或是 OpenWrt 路由器上的 OpenClash、HomeProxy、PassWall，全都原生开箱即用（可直接在 [客户端下载与配置指南](/clients/) 按平台获取）。

在实际选型与迁移时，按下面三条原则决策就足够清晰：

1. **商用机场用户**：如果你挑选的专线或中转机场（参考 [主流机场评测与排行](/airport/ranking/)）同时提供 Trojan 和 SS 节点，日常可以优先把 Trojan 设为默认主力——尤其在晚高峰宽带对非标端口限速明显、或者家里有多台老旧设备/不同步时间的终端时，Trojan 的综合省心指数最高。
2. **已有域名和真实网站的个人自建**：直接用 `sing-box` 或 `Xray-core` 在 443 端口前置 Trojan + 本地 Nginx 回落，一机两用，既有真实业务掩护，又能兼容家里所有老设备。
3. **不想买域名、不想维护证书的公网直连自建**：别再为了搭 Trojan 专门去买冷门廉价域名，直接转向 [VLESS + XTLS-Vision + Reality](/protocol/v2ray/)，零证书运维且还能顺带消除 TLS-in-TLS 长度指纹；遇到晚高峰丢包严重的线路，再配一个基于 QUIC 的 Hysteria2 互补。
