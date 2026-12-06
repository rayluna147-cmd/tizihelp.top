---
title: "Quantumult X (圈X) 使用指南：分流架构、重写脚本与协议局限说明"
description: "从网络工程实战视角拆解 iOS/macOS 进阶代理与调试工具 Quantumult X（圈X）的配置文件结构、策略组调度、资源解析器、MitM 与 HTTP 重写机制、协议兼容性局限、50MB 内存红线控制及系统化排障流程。"
section: "clients"
categoryLabel: "客户端百科"
contentType: "教程"
directAnswer: "Quantumult X（俗称圈X）是面向进阶 iOS 与 Apple Silicon macOS 用户的商业网络调试与代理工具，需使用非国区 Apple ID 付费买断（美区常见定价 7.99 美元）。它的核心强项在于极其精细的分流策略、HTTP/HTTPS 请求重写（Rewrite）、MitM 抓包与定时任务脚本；但协议跟进相对保守，主力支持 Shadowsocks、VMess、Trojan 等经典协议，对 VLESS Reality 与 Hysteria2 等新协议支持有限，选型前务必核对机场节点类型。"
keywords:
  - "Quantumult X"
  - "圈X"
  - "Quantumult X 教程"
  - "iOS 分流重写"
  - "MitM 证书"
  - "Quantumult X 协议支持"
  - "资源解析器"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "18 分钟"
manualCode: "CL-06"
featured: false
order: 16
draft: false
schemaType: "TechArticle"
faqs:
  - q: "Quantumult X 支持 VLESS Reality 或 Hysteria2 协议吗？"
    a: "在协议激进程度上，Quantumult X 明显保守于 Shadowrocket、Stash 或 Loon。其主力稳定支持的是 Shadowsocks、SSR、VMess、Trojan 及 HTTP/SOCKS5 等经典协议；如果你的主力机场或自建节点已经全面转向 VLESS Reality、Hysteria2 或 TUIC v5，导入圈X 时这些节点会被跳过或无法解析，建议优先选择 Shadowrocket 或 Stash。"
  - q: "为什么新手一打开 Quantumult X 会觉得很难配置？"
    a: "圈X 的设计理念偏向移动端网络调试器而非极简开关，节点、策略、分流、重写、MitM 和定时任务全部围绕一份 INI 风格的 `.conf` 配置文件展开。初次上手不要从零手搓，先套用一份结构干净的基础配置框架，再把机场订阅填进 `[server_remote]`，能省下大量试错时间。"
  - q: "开启 MitM（中间人解密）安全吗？需要安装证书吗？"
    a: "MitM 会在你本机生成一套独立的自签名根证书，仅用于解密你明确写进 `hostname` 列表的 HTTPS 域名，用来做去广告、重定向或接口调试。私钥只存在你自己的设备里，但严禁把银行、支付、网银插件或密码管理器域名放进 `hostname`，更不要盲目挂载来路不明的远程重写脚本。"
  - q: "Quantumult X 首页的彩色小风车图标代表什么模式？"
    a: "长按首页右下角的彩色风车图标可以快速切换运行模式：绿色代表全部直连（不走代理）、黄色代表按规则分流（日常默认）、蓝色代表全部代理（全局模式）。很多所谓「分流失效」的求助案例，查到最后其实就是误触切到了蓝色或绿色。"
  - q: "iPhone 买的 Quantumult X 可以在 Mac 上直接用吗？"
    a: "在搭载 Apple Silicon（M1 及以上）芯片的 Mac 上，登录同一外区 Apple ID 后可在 App Store 的「iPhone 与 iPad App」分类中直接免费下载，无需二次付费。不过它本质上仍是 iPadOS 兼容运行态，桌面端深度流量接管和终端代理体验不如 Clash Verge Rev 或原生 macOS 工具。"
  - q: "机场只给了 Clash 订阅链接，没有圈X 专链怎么办？"
    a: "可以在 `[general]` 中配置社区维护的资源解析器（`resource_parser_url`），再在 `[server_remote]` 对应的订阅条目末尾加上 `opt-parser=true`。圈X 拉取订阅时会自动调用 JS 解析器把 Clash YAML 或通用订阅转换成原生节点格式，当然前提依然是节点协议本身在圈X 支持范围内。"
sources:
  - label: "Quantumult X 官方配置示例与 App Store 说明"
    type: "官方资料"
    note: "核对配置分段语法（server_remote / filter_remote / rewrite_remote / mitm）与支持协议范围。"
  - label: "TiziHelp iOS 客户端横向对比测试"
    type: "本站独立测试"
    note: "对比 Quantumult X、Shadowrocket 与 Stash 在订阅解析、协议兼容性、内存占用与脚本能力上的差异。"
relatedUrls:
  - title: "Shadowrocket (小火箭) iOS 全协议使用指南"
    url: "/clients/shadowrocket/"
  - title: "Stash iOS/macOS Clash 兼容客户端指南"
    url: "/clients/stash/"
  - title: "Clash Verge (Rev) 桌面端客户端指南"
    url: "/clients/clash-verge/"
  - title: "sing-box 通用代理内核解析"
    url: "/clients/sing-box/"
targetUrl: "/clients/quantumult-x/"
---

## 1. 客户端定位与架构特点：为什么老玩家对圈X又爱又恨

在 iOS 代理工具圈子里，**Quantumult X**（大家习惯叫它「圈X」，开发者 Cross Utility，与早年的初代 Quantumult 独立计费，非国区 App Store 常见售价 7.99 美元）是一个定位非常鲜明的产品。

如果你只想要一个「扫个码、点个开关就能上外网」的省心工具，小火箭（[Shadowrocket](/clients/shadowrocket/)）便宜一半还省事；如果你在电脑上已经习惯了 Clash YAML 的整套策略组，[Stash](/clients/stash/) 拿过来直接就能无缝衔接。那为什么还有一大批老玩家死守着圈X不放？

把圈X拆开看，它本质上不是单纯的代理转发壳子，而是一台**自带网络代理能力的移动端 HTTP/HTTPS 调试与自动化工作台**。作为常年跟抓包、分流和规则打交道的网络工程师，我把它最能打的三个底子拆解如下：

1. **彻底解耦的远程模块架构**：圈X 把「机场节点（`server_remote`）」「分流规则（`filter_remote`）」「请求重写（`rewrite_remote`）」和「定时任务（`task_local`）」拆成了完全独立的段落。你可以同时挂两家不同机场的订阅，共用同一套国内直连与流媒体分流规则，彼此更新互不覆盖，不用像传统单文件配置那样每次更新订阅都被重置。
2. **iOS 端最成熟的 Rewrite 与 MitM 生态**：相比其他工具后来补上的脚本功能，圈X 的重写语法（`reject`、`url 302`、`script-response-body`、`script-request-header` 等）经过多年沉淀，社区现成的去开屏广告、网页排版净化、接口调试脚本极其丰富。配合内置的「网络活动」实时抓包面板，出差在外不带电脑，拿台 iPhone 就能直接看某个 App 发了什么 HTTPS 请求、返回了什么 JSON 字段。
3. **极高的策略可视化与手工掌控感**：圈X 的主界面可以把每个策略组做成带彩色图标的卡片，点一下就能对分组内节点做并行延迟测速，也能直观看到当前连接命中了哪条分流规则。对于喜欢把网络行为攥在自己手里的折腾型用户，这种掌控感非常舒服。

但硬币的另一面也很现实：**圈X 的学习曲线比小火箭陡得多，而且在代理协议的更新节奏上非常保守**。如果你买之前没搞清楚自己机场的节点协议，买回来大概率会遇到「导入订阅后节点少了一半甚至直接为空」的尴尬局面。下面我们就先把协议边界说透。

## 2. 协议支持现状与机场搭配建议（买前必核对）

给朋友推荐 iOS 客户端时，我第一件事永远不是聊界面好不好看，而是先问：「你用的机场主力是什么协议？」

Quantumult X 的开发者在底层协议支持上走的是「稳字当头、极度克制」的路线，跟 Shadowrocket 那种「新协议刚出草稿就迅速跟进」的风格截然不同：

- **原生稳定支持**：Shadowsocks（SS，覆盖常见 AEAD 加密如 `aes-128-gcm`、`aes-256-gcm`、`chacha20-ietf-poly1305` 及部分 OBFS 插件）、ShadowsocksR（SSR）、VMess（TCP / WebSocket / HTTP / TLS）、Trojan、HTTP/HTTPS、SOCKS5。
- **明显短板与缺口**：对 **VLESS（尤其是 XTLS-RPRX-Vision 与 Reality）**、**Hysteria2**、**TUIC v5**、**WireGuard** 以及部分新型抗探测传输层的原生支持长期滞后或直接缺席。即便社区偶有变通方案，在圈X 里也谈不上原生一等公民体验。

这一点直接决定了你的机场选型策略。对照我们在 [品牌导航与榜单](/brands/) 中梳理的 2026 年主流服务商协议构成，就能看得很清楚：

- 如果你打算长期把圈X 当作主力，优先选择 **Shadowsocks / Trojan / VMess 线路齐全** 的机场。比如在我们的推荐序列里，排名第 2 的 [极连云](/reviews/jilianyun/)（优惠码 `JLY888`）主力协议正是 Shadowsocks、VMess 与 Trojan，全系节点导入圈X 基本可以做到零损耗识别，且 96 元/年（每月 60G）的年付小包用来给 iPhone 长期挂机很划算。
- 像排名第 1 的 [光年梯](/reviews/guangnianti/)（优惠码 `GNT80`，89 元/年每月 50G 小包与 18 元/月 120G 基础档起步）、排名第 3 的 [快狸](/reviews/kuaili/)（优惠码 `kl888`）、排名第 4 的 [速界](/reviews/sujie/)（优惠码 `sujie888`）、排名第 5 的 [边缘节点](/reviews/bianyuan/)（优惠码 `xk808`）以及排名第 6 的 [可信云](/reviews/kexinyun/)（优惠码 `kxy80`），它们同时提供 Shadowsocks、Trojan 与 VLESS 节点。导入圈X 时，其中的 **SS 和 Trojan 节点都能稳定跑满**，但订阅里混杂的 VLESS 节点会被圈X 自动过滤掉。所以实际使用时，记得在机场后台优先复制「Quantumult X 专用订阅」或勾选 SS/Trojan 节点分组，不要把只含 VLESS Reality 的自建链接往圈X 里硬塞。

下面这张表把 iOS 平台三款主流商业客户端的真实定位拉开对比，方便你做购买决策：

| 能力维度 | Quantumult X（圈X） | Shadowrocket（小火箭） | Stash |
| :--- | :--- | :--- | :--- |
| **经典协议（SS / VMess / Trojan）** | 原生极稳 | 原生支持 | 原生支持 |
| **新一代协议（VLESS Reality / Hysteria2 / TUIC）** | 保守缺位，导入易被忽略 | 跟进最快，几乎全覆盖 | 紧跟 Mihomo 协议栈，覆盖全面 |
| **HTTP Rewrite / JS 脚本 / 抓包调试** | 生态最成熟，调试体验标杆 | 支持基础模块与脚本，调试偏简陋 | 支持 `.stoverride` 覆写与脚本 |
| **Clash YAML 策略组直接复用** | 需挂载资源解析器转换 | 仅能提取节点，不保留复杂分组 | 原生完整兼容，桌面端无缝同步 |
| **新手上手门槛** | 偏高（需理解 INI 分段配置） | 最低（扫码即用） | 中等（熟悉 Clash 即可零门槛） |

一句话总结选型逻辑：**如果你的机场以 SS / Trojan / VMess 为主，又很看重去广告脚本、请求重写和手机端抓包调试，买圈X 绝对物超所值；如果你的核心诉求是跑 VLESS Reality 或 Hysteria2，或者想直接同步电脑端的 Clash 策略组，请直接转向 Shadowrocket 或 Stash。**

## 3. 吃透核心配置文件：`.conf` 八大段落拆解

很多新手被圈X劝退，是因为点开设置页看到满屏的「节点」「分流」「重写」「MitM」「解析器」，不知道它们之间是怎么串起来的。其实圈X 界面上所有按钮，底层操作的都是同一份纯文本 INI 风格的配置文件（默认叫 `QuantumultX.conf`）。

只要把下面 8 个核心段落的职责和优先级搞明白，你就彻底脱离了「照抄别人配置却不敢改一行」的新手阶段：

1. **`[general]`（全局底座）**：管的是底层行为开关。最关键的几个参数包括 `server_check_url`（节点延迟测试地址，建议用 `http://www.gstatic.com/generate_204` 或 `http://cp.cloudflare.com/generate_204`）、`geo_location_checker`（落地 IP 归属地查询脚本，长按节点能查是否原生 IP）、`dns_exclusion_list`（把国内运营商一键登录、航空 Wi-Fi、校园网认证域名放进这里，避免被圈X 接管 DNS 导致断网）以及 `resource_parser_url`（外部订阅格式转换脚本）。
2. **`[dns]`（域名解析层）**：配置国内直连 DNS（如阿里 `223.5.5.5`、腾讯 `119.29.29.29`）和加密 DoH 上游。圈X 支持针对特定后缀指定上游 DNS，也支持直接写本地 `hosts` 映射（比如把内网测试域名指向局域网 IP）。
3. **`[policy]`（策略组编排）**：定义你在首页看到的那些策略卡片。圈X 支持四种核心策略类型：
   - `static`：手动点选，最常用，比如「AI 服务」「流媒体」「日常代理」。
   - `available`：按列表顺序做故障转移（Failover），第一个节点挂了自动切第二个。
   - `round-robin`：轮询负载均衡，适合做爬虫或分散连接，日常上网慎用（容易导致登录态频繁跳 IP 触发风控）。
   - `url-latency-benchmark`：按真实延迟定时测速自动优选，可以设置 `check-interval`（检测周期）和 `tolerance`（容差毫秒数，防止节点频繁来回横跳）。
   最妙的是，策略组支持用 `server-tag-regex` 正则表达式自动从所有机场订阅里捞节点（例如把名字带 `香港|HK` 的节点自动归进香港组），彻底告别手工勾选。
4. **`[server_remote]`（远程节点订阅）**：存放你的机场订阅链接。支持给每个订阅打 `tag=` 标签、设定 `update-interval=` 更新周期（单位秒，常用 `86400` 即 24 小时），还能通过 `opt-parser=true` 决定是否启用资源解析器。
5. **`[server_local]`（本地手工节点）**：放你零星自建的单条节点配置，格式清晰，方便随时注释开关。
6. **`[filter_remote]` 与 `[filter_local]`（分流引擎）**：决定每一条流量走直连（`direct`）、拒绝（`reject`）还是某个策略组。**务必记住匹配顺序：`[filter_local]` 的优先级高于 `[filter_remote]`，且同一段落内严格自上而下匹配，命中第一条就停止**。底部必须有一条兜底规则 `final, Proxy`（未命中前面任何规则的流量走默认代理）。
7. **`[rewrite_remote]` 与 `[rewrite_local]`（请求重写）**：负责拦截广告 URL、302 重定向、修改请求头或触发 JavaScript 脚本改写响应体。
8. **`[mitm]`（HTTPS 解密门禁）**：所有针对 HTTPS 路径或响应体的重写脚本，都必须把对应域名写进 `[mitm]` 的 `hostname` 列表里，否则圈X 看不到加密载荷，重写规则根本不会触发。

下面给出一份我在实战中精简过、干净无冗余的骨架配置，你可以对照理解各段落是怎么咬合在一起的（注意策略组名称与分流目标必须逐字对应，区分大小写）：

```ini
[general]
network_check_url=http://www.baidu.com/
server_check_url=http://cp.cloudflare.com/generate_204
geo_location_checker=http://ip-api.com/json/?lang=zh-CN, https://raw.githubusercontent.com/Koolson/Qure/master/Other/IP_API.js
dns_exclusion_list=*.cmpassport.com, *.jegotrip.com.cn, *.icitymobile.mobi, id6.me, *.msftconnecttest.com, *.msftncsi.com
# 如果机场没有提供圈X专链，取消下行注释并启用社区资源解析器
;resource_parser_url=https://raw.githubusercontent.com/KOP-XIAO/QuantumultX/master/Scripts/resource-parser.js

[dns]
server=223.5.5.5
server=119.29.29.29
doh-server=https://dns.alidns.com/dns-query

[policy]
static=Proxy, Auto-HK, Auto-SG, Auto-US, direct, img-url=https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Proxy.png
static=AI-Tools, Auto-US, Auto-SG, Proxy, img-url=https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/ChatGPT.png
static=Streaming, Auto-HK, Auto-SG, Auto-US, Proxy, img-url=https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Netflix.png
url-latency-benchmark=Auto-HK, server-tag-regex=香港|HK|HongKong, check-interval=600, tolerance=50, img-url=https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Hong_Kong.png
url-latency-benchmark=Auto-SG, server-tag-regex=新加坡|狮城|SG|Singapore, check-interval=600, tolerance=50, img-url=https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Singapore.png
url-latency-benchmark=Auto-US, server-tag-regex=美国|US|United States, check-interval=600, tolerance=80, img-url=https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/United_States.png

[server_remote]
https://example.com/your-qx-sub-url, tag=MainAirport, update-interval=86400, opt-parser=false, enabled=true

[filter_remote]
https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/QuantumultX/OpenAI/OpenAI.list, tag=AI服务, force-policy=AI-Tools, update-interval=86400, enabled=true
https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/QuantumultX/Netflix/Netflix.list, tag=流媒体, force-policy=Streaming, update-interval=86400, enabled=true
https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/QuantumultX/ChinaMax/ChinaMax.list, tag=国内直连, force-policy=direct, update-interval=86400, enabled=true

[filter_local]
# 公司内网或特定直连站点写在这里，优先级最高
host-suffix, internal.company.com, direct
ip-cidr, 192.168.0.0/16, direct
ip-cidr, 10.0.0.0/8, direct
geoip, cn, direct
final, Proxy

[rewrite_remote]

[rewrite_local]

[mitm]
```

看懂上面这份骨架，你就能明白圈X 为什么灵活：**以后换机场时，你只需要改 `[server_remote]` 里的那一行链接**，下面所有基于 `server-tag-regex` 的地区自动分组、AI 分流、流媒体分流和国内直连规则全都会自动继承，根本不用重新配一遍。

## 4. 从零上手：安装、订阅导入与资源解析器实战

### 4.1 购买与安全安装提醒

使用非中国大陆区 Apple ID（如美区、港区、日区）登录 App Store，搜索 **`Quantumult X`**，认准开发者 **Cross Utility** 购买下载。

这里必须老生常谈一句防踩坑红线：**无论你是自己注册外区账号，还是借用朋友的账号下载，绝对只在「App Store」里面登录和退出，千万不要去手机系统的「设置 → Apple ID（iCloud）」里登录别人的账号！** 一旦登进系统 iCloud，对方开启丢失模式就能远程锁死你的整台 iPhone，这类惨剧每年都在发生。

### 4.2 添加机场订阅节点（原生专链 vs 资源解析器）

1. 打开 Quantumult X，点右下角 **彩色风车图标** 进入设置页。
2. 在「节点」区域点 **「资源（Server Remote）」** → 点右上角 **`+`** 号。
3. 填入参数：
   - **标签**：填机场简称，比如 `GuangNianTi` 或 `JiLianYun`，方便多机场混用时一眼区分节点归属。
   - **资源路径**：优先粘贴机场后台提供的 **Quantumult X 专用订阅链接**。如果你使用的是 [极连云](/reviews/jilianyun/)、[光年梯](/reviews/guangnianti/) 或 [快狸](/reviews/kuaili/) 等支持多格式订阅的机场，后台一般直接带圈X 专链或通用订阅按钮。
   - **资源解析器开关**：如果粘贴的是原生圈X 专链或标准 Base64 节点列表，保持 `资源解析器` 关闭即可；如果你手里只有一条 Clash YAML 订阅链接（或者机场节点名带了奇怪的 emoji/倍率标注你想清洗），则先去「设置 → 其他设置 → 资源解析器」填入社区通用的 `resource-parser.js` 地址，再回到订阅条目里把 **「资源解析器」** 开关打开。
4. 点右上角勾号保存，圈X 会自动拉取并解析节点。如果拉取失败，先确认当前网络是否能直连该订阅域名，必要时先导入单节点或通过备用链路拉取一次。

### 4.3 节点过滤与正则分组技巧

很多机场的订阅里夹杂着「剩余流量」「到期时间」「官网地址」这类伪装成节点的提示行，或者有 `0.1x` 下载专用节点、`3x` 高倍率节点。如果不做过滤，自动测速组很容易把流量提示行或高倍率节点选进去，既影响体验又白白烧流量。

在编辑「节点 → 资源」条目时，你可以直接利用圈X 的参数对节点做预清洗（或者在 `.conf` 的 `[server_remote]` 里写参数）：

- 使用 `img-url=` 给不同机场配置专属图标。
- 在 `[policy]` 的 `url-latency-benchmark` 中，用精细正则排除高倍率与非节点提示，例如只匹配明确带 `HK` 或 `香港` 且不含 `倍|流量|到期|官网` 的节点，避免自动优选踩雷。
- 实操中强烈建议把 **AI 服务组（如 ChatGPT / Claude / Gemini）** 单独拎出来做成 `static` 手动选择组，只放新加坡、日本、美国等支持 AI 的节点，不要和日常看网页的香港节点混在一起，否则自动测速一跳回香港，Claude 和 ChatGPT 立刻报地区不可用。

### 4.4 模式切换与启动验证

回到主界面，有两个最容易被忽略但极其关键的交互细节：

1. **长按右下角彩色风车图标**：会弹出三个运行模式——**绿色（全部直连）**、**黄色（分流模式）**、**蓝色（全部代理）**。日常 99% 的时间请务必停留在 **黄色分流模式**。
2. **开启右上角总开关**：首次启动会弹出 iOS 系统授权添加 VPN 描述文件，验证 Face ID / 锁屏密码放行。连上后，点击任意策略组右侧的测速图标（小闪电/圆圈），能看到真实的 HTTP 延迟毫秒数（而非 `-1` 或超时），说明隧道已经打通。

## 5. DNS 分流机制与多机场高阶策略编排

把订阅导入、开关打开只是入门。真正在 iPhone 上把圈X 用到「全年不掉链子、国内秒开、流媒体和 AI 各走各的落地」，核心功夫花在两件事上：**DNS 解析链路的调校**，以及**多机场混用时的策略组编排**。

### 5.1 吃透 `[dns]` 与 `dns_exclusion_list`：别让 DNS 拖慢国内网速

很多人开了圈X 之后觉得「外网挺快，但淘宝、美团、微信朋友圈加载图片总要卡一两秒」，十有八九不是节点慢，而是 DNS 解析绕了远路。

圈X 的 DNS 工作逻辑可以简单理解成两道门：

1. **国内与直连域名走 `[dns]` 上游**：当 `[filter_remote]` 或 `[filter_local]` 判定某条请求走 `direct` 时，圈X 会使用 `[dns]` 里配置的 `server` 或 `doh-server` 向国内权威解析服务器拿 IP。如果你在 `[dns]` 里乱填了 `8.8.8.8` 或 `1.1.1.1`，国内大厂的 CDN（阿里云、腾讯云、网宿等）就会把你解析到海外边缘节点，打开国内网站自然慢如蜗牛。稳妥做法是只保留 `223.5.5.5`（阿里 DNS）、`119.29.29.29`（腾讯 DNSPod）以及 `https://dns.alidns.com/dns-query` 这种国内低延迟 DoH，必要时加上 `no-system` 屏蔽运营商自带的劫持 DNS。
2. **海外代理域名交由远端节点解析（Remote DNS）**：只要请求命中了代理策略组（比如 `Proxy`、`AI-Tools`），圈X 会把原始域名直接送进加密隧道，由海外落地节点在当地完成 DNS 解析。这样既避免本地 DNS 污染，又能拿到离落地机房最近的海外 CDN 节点。
3. **用好 `dns_exclusion_list` 救活运营商与局域网认证**：某些国内 App（例如三大运营商本机号码一键登录 `*.cmpassport.com`、高铁/航班 Wi-Fi 认证页、部分校园网和酒店 Portal 登录页）强依赖本地原生 DNS 交互，一旦被圈X 的 Fake-IP 或虚拟 DNS 接管就会直接报错。把这类域名写进 `[general]` 的 `dns_exclusion_list`，圈X 就会把它们的解析权完整交还给系统底层，连酒店 Wi-Fi 和一键登录立刻丝滑如初。
4. **IPv6 环境的避坑选项**：国内家庭宽带和 5G 蜂窝网络现在普遍下发了 IPv6 地址，但不少机场的中转入口或海外落地机对 IPv6 支持并不完善，容易导致双栈回退等待（俗称「Happy Eyeballs 卡顿」）。如果你发现在 5G 下偶尔首包卡死、切回 Wi-Fi 就正常，可以在 `[dns]` 里加上 `no-ipv6` 屏蔽不必要的 AAAA 记录返回，通常立竿见影。

### 5.2 多机场混用与业务隔离：把主力、备用和 AI 拆开管

稍微有点网络经验的用户，都不会把所有鸡蛋放在一个机场篮子里。我自己的 iPhone 圈X 里常年挂着两到三家不同线路底子的订阅：比如用 [光年梯](/reviews/guangnianti/)（优惠码 `GNT80`）的年付小包或基础月付做日常主力，同时挂一份 [极连云](/reviews/jilianyun/)（优惠码 `JLY888`）的全兼容 SS/Trojan/VMess 线路做故障热备，如果平时对低延迟或特定地区落地有额外需求，再按需补充 [边缘节点](/reviews/bianyuan/)（`xk808`）或 [可信云](/reviews/kexinyun/)（`kxy80`）的节点。完整对比和套餐门槛可以直接看站内的 [2026 品牌导航](/brands/)。

多机场挂进同一个 `[server_remote]` 后，如果全堆在一个大列表里手动翻找会非常痛苦。正确的工程做法是利用圈X 的 **策略嵌套 + 标签正则过滤**，把业务场景彻底隔离：

- **第一层：地区自动组（`url-latency-benchmark`）**：按地区建 `Auto-HK`、`Auto-JP`、`Auto-SG`、`Auto-US` 四个测速组，用 `server-tag-regex` 把所有机场的同地区节点自动聚拢起来，把 `tolerance`（容差）设到 `50`～`80` 毫秒。容差不能设得太小（比如 `0` 或 `10`），否则两个延迟差不多的节点会因为网络微抖动每十分钟互相切换一次，导致你正在看的直播或开的 SSH 会话直接断线。
- **第二层：高可用故障转移组（`available`）**：如果你经常在地铁、高铁或跨城出差，可以把两家不同机场的精品香港/新加坡节点放进一个 `available` 策略组。日常永远固定走第一位最稳的节点，只有当第一位节点彻底不通时，圈X 才会无缝切到第二家机场的备用节点，既保证了出口 IP 稳定不乱跳，又实现了跨服务商容灾。
- **第三层：业务场景组（`static`）**：把「AI 工具（ChatGPT / Claude / Gemini）」「海外流媒体（Netflix / YouTube / Disney+）」「GitHub 与开发文档」「日常兜底代理」拆成独立卡片。这样你可以让日常网页走低延迟香港节点，而把 AI 工具死死钉在新加坡或美国原生 IP 节点上，完全不用每次打开 ChatGPT 前还要手动去主列表换节点。

下面是一段多机场标签过滤与故障转移的 `[policy]` 实战写法参考：

```ini
[policy]
# 业务层：按场景分流，互不干扰
static=Proxy, Fallback-HK, Auto-SG, Auto-JP, direct
static=AI-Tools, Auto-US, Auto-SG, Auto-JP
static=Streaming, Auto-HK, Auto-TW, Auto-SG

# 容灾层：优先主力机场香港，故障时自动切备用机场香港
available=Fallback-HK, Auto-HK-Main, Auto-HK-Backup

# 机场拆分测速层：配合 server_remote 的 tag 做精准筛选
url-latency-benchmark=Auto-HK-Main, server-tag-regex=(?=.*MainAirport)(?=.*(香港|HK))(?!.*(倍|流量|到期)), check-interval=600, tolerance=60
url-latency-benchmark=Auto-HK-Backup, server-tag-regex=(?=.*BackupAirport)(?=.*(香港|HK))(?!.*(倍|流量|到期)), check-interval=600, tolerance=60
```

只要在 `[server_remote]` 导入两家机场时分别打上 `tag=MainAirport` 和 `tag=BackupAirport`，并确保开启了标签前缀（或在资源解析器中附加机场前缀），上面这套高可用架构就能全自动运转。平时你只需要在首页点几下图标就能一眼看清哪家线路在线、哪条链路延迟更低。

## 6. 深入玩法：Rewrite 重写、MitM 证书与抓包排障

很多人买圈X 就是冲着「去广告」和「改包调试」来的，但这也是最容易把手机搞成「断网、耗电、App 闪退」的重灾区。在动手前，先记住一条铁律：**如果你只用来正常翻墙和分流，完全不需要打开重写（Rewrite）和 MitM，关着它既省电又稳。**

### 6.1 什么时候才需要开启 MitM？

按协议层级分，圈X 的去广告分两种：

- **第一层（分流层拦截）**：在 `[filter_remote]` 里直接把广告域名指向 `reject`（或 `reject-tinygif` 返回 1×1 透明图防止页面出现裂图框）。这一层工作在 DNS 和 TLS 握手之前，**不需要 MitM，几乎零耗电、零风险**，能解决日常 70% 以上的弹窗和第三方广告 SDK。
- **第二层（应用层重写）**：像某些 App 的开屏广告、信息流广告是和正常业务混在同一个 HTTPS 域名下的不同 API 路径里，单纯封域名会把整个 App 封死。这时才需要开启 MitM 解密该域名的 HTTPS 流量，再由 `[rewrite_remote]` 里的正则或 JS 脚本精准剔除广告字段。

### 6.2 MitM 证书安装与安全边界

如果你确实要启用第二层重写或做接口抓包，严格按下面四步走：

1. 进入圈X **「设置 → MitM → 生成证书」**（首次使用会随机生成一套只属于你本机的 CA 根证书和私钥）。
2. 点击 **「配置证书」**，Safari 会提示下载描述文件，点击允许。
3. 打开 iOS 系统 **「设置 → 通用 → VPN 与设备管理」**，点开刚下载的 Quantumult X 描述文件完成安装。
4. **最容易漏掉的一步**：进入 iOS 系统 **「设置 → 通用 → 关于本机 → 证书信任设置」**，把 Quantumult X 根证书后面的开关打开（启用完全信任）。很多人装完描述文件就以为结束了，结果一开 MitM 网页全报证书错误，十有八九是漏了这第四步。
5. 回到圈X，打开首页设置里的 **「重写」** 和 **「MitM」** 两个总开关。

**安全红线提醒**：
- 绝对不要在 `[mitm]` 的 `hostname` 中填写 `*`（通配解密所有域名），不仅会触发大量 App 的 SSL Pinning 导致无法联网，还会带来极高的本地 CPU 消耗与隐私暴露面。
- 只订阅知名、透明、开源可审计的重写规则，且在启用前扫一眼脚本里申请解密的 `hostname` 列表，**任何涉及网银、支付宝、微信支付、Apple Pay、密码管理器（1Password/Bitwarden）的域名一律禁止放行**。

### 6.3 用「网络活动」做移动端抓包排障

作为工程师，我最喜欢圈X 的一个自带工具就是主界面里的 **「网络活动（Recent Requests）」**。当你遇到某个 App 打不开、图片刷不出来或者怀疑某条分流规则没生效时，不用瞎猜：

1. 先清空一次「网络活动」列表，然后切回故障 App 复现一次加载操作。
2. 切回圈X 点开「网络活动」，你会看到刚刚发出的每一条连接记录，包含：**目标域名/IP、命中的具体分流规则（Filter）、最终走出的策略组与节点、HTTP 状态码及耗时**。
3. 排障判断极其直接：
   - 如果国内 App 被送进了 `Proxy` 组，说明国内分流库漏了这个域名，直接在 `[filter_local]` 里加一条 `host-suffix, xxx.com, direct` 搞定。
   - 如果海外 App 被送进了 `direct`，说明它没在海外规则集里且误命中了国内 IP 或直连规则，手动补一条走 `Proxy` 即可。
   - 如果记录显示走对了节点，但握手耗时极长或报 `RST`，则是当前节点线路拥堵或目标站拦截了该落地 IP，切一个节点立刻验证。

## 7. 性能与稳定性调优：守住 iOS 50MB 内存红线

无论是圈X、小火箭还是 Stash，在 iOS 上都绕不开苹果系统的紧箍咒：**Network Extension（网络扩展进程）存在严格的 50MB 内存上限**。一旦圈X 后台进程的内存飙破 50MB，iOS 系统会毫不留情地直接强杀进程（OOM），你在前台看到的现象就是「右上角 VPN 图标突然消失，网页断流，几秒后又自己重连，或者彻底断网」。

结合日常帮人排障的经验，引发 OOM 闪退的罪魁祸首几乎全是以下三件事：

1. **盲目堆砌巨型去广告规则**：有些新手把网上能找到的 5、6 套去广告 `filter_remote` 全部勾上，加起来十几万条域名规则，光加载进内存就已经吃掉 35MB 以上，稍微并发开几个网页直接爆内存。**正确做法**：只保留 1 套精简版去广告分流（总规则数控制在 1 万～3 万条以内），配合精准的重写脚本即可。
2. **国内分流选了过于臃肿的全量列表**：常规场景下，`geoip, cn, direct` 搭配一份维护良好的精简国内域名列表已经覆盖 98% 以上流量，没必要把所有冷门小站全部塞进内存树。
3. **滥用高频定时任务（`[task_local]`）**：圈X 支持用 Cron 表达式跑签到、汇率查询、流量查询等定时脚本，但定时任务不仅需要代理常驻后台，而且脚本执行峰值会瞬间拉高内存。非刚需脚本建议全删，留几个真正每天要用的即可。

**额外提一句多设备同步与续航细节**：

- **iCloud Drive 跨端同步**：如果你同时有 iPhone、iPad 和 M 系列 Mac，可以在圈X「设置 → 配置文件」中开启 **iCloud Drive 同步**，这样改一次分流规则三台设备同时生效。但有两件事要注意：第一，**MitM 自签名证书不会也不应该跨设备自动信任**，新设备同步完配置后，如果要用 MitM 必须在新设备上重新走一遍安装与信任流程；第二，尽量不要在两台设备上同时打开配置文件编辑器做修改，否则 iCloud 冲突机制容易生成重复副本导致配置回滚。
- **Wi-Fi 与 5G 切换卡死处理**：每次离开家门从 Wi-Fi 切到 5G 蜂窝网络时，旧的 TCP 长连接会变成半开状态。确保 `[general]` 中的 `network_check_url` 指向国内稳定直连地址（如 `http://www.baidu.com/` 或 `http://connect.rom.miui.com/generate_204`），圈X 就能在底层网卡变化时第一时间感知网络切换并刷新路由表，减少「明明满格 5G 却要干等十几秒才有网」的顿挫感。
- **UDP 流量与 QUIC 干扰控制**：像 YouTube、Chrome 和部分国内短视频 App 默认偏好走 UDP/443（QUIC/HTTP3），而部分传统 SS/Trojan 节点对 UDP 转发支持不佳或运营商在晚高峰对 UDP 限速严重。如果发现看视频起播很慢、切回直连就正常，可以在 `[general]` 中尝试配置 `udp_drop_list`（或在分流规则里针对特定视频域名禁用 UDP 443），强迫客户端回退到更稳健的 TCP/TLS 通道，往往比盲目换节点更管用。
- **关闭不必要的日志落盘与统计**：日常排查完故障后，记得把「设置 → 调试 → 日志级别」切回 `warning` 或 `error`，不要长期挂在 `debug` 或 `info`。高频写入调试日志不仅在后台偷偷吃电量，还会占用额外的磁盘 I/O 与内存缓存。

## 8. 系统化故障排查清单（按现象精准定位）

遇到圈X 不工作时，别急着卸载重装，按下面这个从外到内的排查顺序走一遍，95% 的问题 3 分钟内都能定位：

1. **导入订阅后节点数为 0，或者比机场网页端少了一大截**
   - **原因 A（协议不兼容）**：机场下发了大量 VLESS Reality / Hysteria2 节点，被圈X 自动忽略。对照第 2 节核对机场节点协议，在机场后台切换为 SS / Trojan / VMess 线路（如 [极连云](/reviews/jilianyun/) 全线原生兼容，[光年梯](/reviews/guangnianti/)、[速界](/reviews/sujie/)、[可信云](/reviews/kexinyun/) 等则优先选其 SS/Trojan 节点）。
   - **原因 B（格式不对）**：把 Clash YAML 链接直接填了进去却没开资源解析器。改用机场的「Quantumult X 订阅」链接，或者配置 `resource_parser_url` 并开启 `opt-parser=true`。
2. **开启开关后，所有国内 App 变慢，或者外网全部打不开**
   - 先长按首页右下角风车图标，确认是不是误触成了 **蓝色（全部代理）** 或 **绿色（全部直连）**，切回 **黄色（分流）**。
   - 检查 `[filter_local]` 底部是否缺失 `geoip, cn, direct` 或 `final, Proxy`；如果删掉了 `final`，未命中规则的流量会失去明确去向。
3. **节点测速全部显示超时，但同一机场在电脑上能用**
   - 检查手机系统时间是否开启了「自动设置」，时间偏差超过 90 秒会导致 VMess 和 TLS 握手直接失败。
   - 检查 `[general]` 里的 `server_check_url` 是否被污染或不可达，建议统一改成 `http://cp.cloudflare.com/generate_204`。
   - 如果是在公司 Wi-Fi 或酒店网络下，尝试切回 5G 蜂窝流量测试，排除局域网防火墙拦截非常规端口的可能。
4. **开启 MitM 后，特定 App 提示「网络不安全 / 证书校验失败 / 无法连接服务器」**
   - 这是典型的 **SSL Pinning（证书固定）**，金融、政企及部分大厂客户端会拒绝任何自签名根证书。打开「网络活动」看一眼报错时的域名，在 `[mitm]` 的 `hostname` 中把这个域名删掉，或者在域名前加一个负号（如 `-api.bank.com`）将其显式排除。
5. **连着连着突然断流，VPN 图标闪烁重连**
   - 优先排查 **50MB 内存溢出**：临时关掉所有非核心 `filter_remote` 和 `rewrite_remote` 观察半天，如果立刻稳如泰山，就逐个排查是哪套巨型规则集吃爆了内存。
   - 其次排查机场线路本身晚高峰波动，必要时准备一个低价年付小包机场作为热备（例如在 [品牌总览](/brands/) 中挑选一家与主力不同线路类型的服务商做双订阅备份，平时挂在 `[server_remote]` 里随时秒切）。
6. **Mac（Apple Silicon）上跑圈X 发现终端 `curl`/`git` 不走代理**
   - 圈X 在 macOS 上运行于 iPad 兼容沙盒中，系统级透明代理接管和本地 HTTP/SOCKS 端口暴露能力受限。如果你在 Mac 上重度依赖命令行开发工具、Docker 或多终端代理，建议 Mac 端直接用 [Clash Verge Rev](/clients/clash-verge/) 或原生 macOS 工具，把圈X 专心留给 iPhone 和 iPad。

## 9. 进阶维护建议：让圈X长期省心不折腾

圈X 最好用的状态，不是每天到处找新脚本往里塞，而是**花一个周末搭好一套干净、低内存、模块化的底座，之后半年都不用再动它**。我的实操建议只有三条：

- **节点与规则彻底分离**：订阅链接只管拉节点，分流规则统一交给自己信任的 2～3 个远程 `.list`（国内直连 + 流媒体 + AI 服务），个人临时例外全写在 `[filter_local]` 最顶部。
- **定期清理僵尸规则**：每季度打开一次「重写」和「定时任务」，把已经失效或不再使用的脚本彻底关掉，给 iOS 的 50MB 内存留足安全余量。
- **认清工具边界，不强行一条路走到黑**：圈X 强在分流精细和 HTTP 调试，弱在新协议跟进。如果你的主力机场日后全面切向 VLESS Reality 或 Hysteria2（比如你在 [边缘节点](/reviews/bianyuan/) 或自建节点上想体验更新的传输特性），不必死磕，iPhone 上配一个 Shadowrocket 或 Stash 双持，各取所长才是最省心的工程思路。
