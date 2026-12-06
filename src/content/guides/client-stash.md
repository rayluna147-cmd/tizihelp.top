---
title: "Stash 使用指南：苹果生态的 Clash / Mihomo 完整兼容方案"
description: "从工程实战视角全面拆解 Stash 在 iOS、iPadOS、macOS 与 Apple TV 上的 Clash YAML 与 Mihomo 协议兼容能力、.stoverride 覆写模块写法、Fake-IP 与 DNS 调校、多端协同及排障流程。"
section: "clients"
categoryLabel: "客户端百科"
contentType: "教程"
directAnswer: "Stash 是面向 iOS、iPadOS、macOS 乃至 Apple TV (tvOS) 的商业代理客户端，核心定位是在苹果生态中完整兼容 Clash YAML 配置与 Mihomo（Clash.Meta）规则体系。如果你在桌面端习惯使用 Clash Verge Rev，希望手机、平板和电视能直接复用同一份 Clash 订阅链接、策略组与覆写逻辑，Stash 是苹果全家桶里最省心的一体化选择。"
keywords:
  - "Stash"
  - "Stash 教程"
  - "iOS Clash 客户端"
  - "macOS Stash"
  - "Apple TV 代理"
  - "Clash YAML 兼容"
  - "Stash 覆写"
  - "stoverride"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "19 分钟"
manualCode: "CL-07"
featured: false
order: 17
draft: false
schemaType: "TechArticle"
faqs:
  - q: "Stash 需要外区 Apple ID 购买吗？iOS 和 macOS 版本是分开收费的吗？"
    a: "需要非中国大陆区 Apple ID 在 App Store 购买。Stash 的 iOS 版（支持 iPhone、iPad 及 Apple Silicon Mac 兼容运行）通常为一次性买断（美区常见定价约 3.99 美元），而原生 macOS 版与 tvOS 版本的授权政策需以 App Store 或官网当时说明为准，购买前务必看清商品页标注，避免买重。"
  - q: "Stash 可以直接导入 Clash Verge Rev 使用的机场订阅链接吗？"
    a: "可以。Stash 原生解析标准 Clash YAML 与绝大多数 Mihomo 扩展语法，包括 `proxies`、`proxy-groups`、`rule-providers`、`dns` 等核心字段。直接粘贴同一条 Clash 订阅链接，就能在手机上保留和电脑端完全一致的流媒体、AI、地区自动测速策略组。"
  - q: "Stash 支持 VLESS Reality 和 Hysteria2 协议吗？"
    a: "支持。现行版本的 Stash 紧跟 Mihomo 协议栈演进，原生支持 Shadowsocks（含 SS2022）、VMess、VLESS（含 XTLS-RPRX-Vision 与 Reality）、Trojan、Hysteria / Hysteria2、TUIC v4/v5 以及 WireGuard 等主流协议，导入新一代机场订阅基本不会漏节点。"
  - q: "Stash 的「覆写（Override）」有什么用？"
    a: "机场下发的 Clash 订阅每次更新都会覆盖原文件，如果你直接改订阅里的规则，下次更新全白干。通过 Stash 的 `.stoverride` 覆写模块，你可以在不碰原订阅的前提下叠加自定义分流、去广告、DNS 修正或 HTTP 重写，无论订阅怎么更新，你的个性化配置永远自动合并生效。"
  - q: "Stash 和 Shadowrocket、Quantumult X 在 iOS 上该怎么选？"
    a: "预算有限、偶尔切节点看个网页，选 Shadowrocket；沉迷 HTTP 重写脚本与手机抓包、且机场以 SS/Trojan/VMess 为主，选 Quantumult X；如果你已经在 Windows/Mac/软路由上用熟了 Clash/Mihomo 生态，希望 iPhone、iPad 和 Apple TV 直接同步全套策略组和最新协议，选 Stash 体验最连贯。"
  - q: "为什么开启 Stash 后，Apple TV 还是看不了海外流媒体？"
    a: "常见原因有两个：一是电视端虽然推送了配置，但策略组里的流媒体分组还停留在不支持解锁的节点上；二是 Apple TV 的 DNS 缓存或局域网路由器劫持了 53 端口，导致 tvOS 没走 Stash 的 Fake-IP 通道。重启一次流媒体 App 并核对 Stash 请求日志中的目标域名走向即可定位。"
sources:
  - label: "Stash 官方文档与配置规范（stash.wiki）"
    type: "官方资料"
    note: "核对 Clash YAML 字段兼容度、Override 覆写语法、支持协议列表及 Apple TV / macOS 支持情况。"
  - label: "TiziHelp 苹果生态客户端实测记录"
    type: "本站独立测试"
    note: "验证同一份 Mihomo Clash 订阅在 Clash Verge Rev 与 Stash iOS/tvOS 端的策略组一致性、覆写生效顺序与内存占用。"
relatedUrls:
  - title: "Stash 订阅导入与基础配置步骤"
    url: "/subscription/stash/"
  - title: "Shadowrocket (小火箭) iOS 使用指南"
    url: "/clients/shadowrocket/"
  - title: "Clash Verge (Rev) 桌面端客户端指南"
    url: "/clients/clash-verge/"
  - title: "Clash Meta (Mihomo) 内核特性解析"
    url: "/clients/clash-meta/"
targetUrl: "/clients/stash/"
---

## 1. 客户端定位与架构特点：把 Clash 体验原汁原味搬进苹果全家桶

做跨平台网络配置时，最让人头疼的一件事就是「生态割裂」。你在 Windows、Linux 甚至 OpenWrt 软路由上，用 [Clash Verge Rev](/clients/clash-verge/) 或 [Mihomo](/clients/clash-meta/) 配好了极其顺手的策略组——自动测速、故障转移、Netflix 独立分组、ChatGPT/Claude 专属美国落地、公司内网强制直连——结果一拿起 iPhone，因为 App Store 的开源审核与技术门槛，以前要么去小火箭里重新手工挑节点，要么去圈X 里重新学一套 INI 配置和资源解析器。

**Stash** 就是为了彻底终结这种割裂而生的商业闭源工具。

从底层工程实现来看，Stash 并不是把开源 Clash 二进制硬塞进 iOS 壳子里（那样在苹果严苛的 Network Extension 内存和沙盒限制下根本跑不稳），而是针对苹果系统的 **Network Extension** 框架深度重写了一套兼容 Clash / Mihomo 规范的高性能核心引擎，并为 **iPhone、iPad、Mac 以及 Apple TV** 做了统一的原生交互。

实际用下来，Stash 最戳中老用户痛点的三个设计是：

1. **Clash YAML 原生一等公民**：机场后台给的那条 Clash / Mihomo 订阅链接，原封不动复制进 Stash，里面的 `proxies`、`proxy-groups`、`rule-providers`、`rules` 和 `dns` 几乎原样生效。桌面端精心调教的策略分层，手机端零折腾直接继承。
2. **把 Clash 规则和苹果脚本生态捏合到了一起**：传统 Clash 客户端在「修改 HTTP 请求头、去开屏广告、本地 JS 调试」方面一直不如 Surge 或 [Quantumult X](/clients/quantumult-x/)。Stash 补上了这块拼图——它引入了 **覆写（Override / `.stoverride`）**、HTTP Rewrite、MitM 与定时脚本机制，既保留了 Clash 强大的规则集体系，又让你在 iOS 上能玩转模块化扩展。
3. **排障极其友好的可视化仪表盘**：Stash 内置了清晰的实时请求日志、连接详情、策略命中统计与网速波形图。手机上某个 App 加载转圈时，切进「请求」页看一眼，目标域名、解析出的 IP、命中的是哪条 Rule、走的是哪个节点的什么协议，全摆在明面上，完全不需要盲猜。

## 2. 协议栈覆盖与 2026 主流机场适配情况

相比圈X 在新协议上的保守态度，Stash 在协议栈上的跟进节奏紧贴 Mihomo 社区，基本上目前商用机场和自建 VPS 能用到的主流协议它都吃得下：

- **经典与成熟协议**：Shadowsocks（完整覆盖 AEAD 以及新一代 **SS2022** 加密套件）、VMess（TCP / WebSocket / HTTPUpgrade / gRPC / TLS）、Trojan、Snell、HTTP/HTTPS、SOCKS5。
- **现代抗封锁与 QUIC 协议**：**VLESS**（完整支持 XTLS-RPRX-Vision 与 Reality，无须再为免证书伪装发愁）、**Hysteria / Hysteria2**、**TUIC v4/v5**。
- **组网与多跳链式代理**：原生支持 **WireGuard** 出站，并且支持 Clash/Mihomo 体系里的 `dialer-proxy` 与 Relay 链式转发。如果你有「国内中转机场落地 + 海外家宽静态 IP 出口」的双跳需求（例如运营跨境电商账号或固定 AI 登录 IP），在 Stash 里直接用 YAML 就能把双跳链路串起来。
- **分流与 DNS 能力**：原生支持 `fake-ip` 与 `redir-host` 双模式，支持 DoH（DNS over HTTPS）、DoQ（DNS over QUIC）、DoT，兼容 `GEOSITE`、`GEOIP`、`RULE-SET` 以及进程/ASN 级别的规则扩展。

这种全协议兼容能力，意味着你在挑选机场时基本没有任何客户端侧的束缚。对照我们在 [2026 品牌导航](/brands/) 中整理的主流推荐梯队，6 家主力服务商的 Clash 订阅在 Stash 上都能直接开箱即用：

- 预算敏感或想先用低门槛验证苹果全家桶体验的，可以直接用排名第 1 的 [光年梯](/reviews/guangnianti/)（优惠码 `GNT80`，限时年付小包 89 元/年每月 50G，基础月付 18 元/120G）或排名第 2 的 [极连云](/reviews/jilianyun/)（优惠码 `JLY888`，限时年付 96 元/年每月 60G，基础月付 18 元/100G），两者的 Clash YAML 订阅导入 Stash 后策略组识别都很规整。
- 如果家里有多台 iPhone、iPad 再加一台 Apple TV 需要看流媒体或跑大流量，排名第 3 的 [快狸](/reviews/kuaili/)（优惠码 `kl888`，灵狸 35 元/月 250G 流量充裕）和排名第 4 的 [速界](/reviews/sujie/)（优惠码 `sujie888`，极速版 25 元/月 130G）在多协议支持（SS/Trojan/VLESS）上都能被 Stash 完整识别，不会像圈X 那样丢掉 VLESS 节点。
- 对晚高峰线路稳健度和专线质感有更高要求的用户，排名第 5 的 [边缘节点](/reviews/bianyuan/)（优惠码 `xk808`，25 元/月 100G 起）和排名第 6 的 [可信云](/reviews/kexinyun/)（优惠码 `kxy80`，25 元/月 150G 或 15 元/60G 小包）同样可以直接用 Clash 专链一键托管进 Stash。

## 3. 苹果全系平台差异：iPhone、Mac 与 Apple TV 怎么搭最划算

Stash 覆盖了苹果的四大终端，但不同设备上的运行形态、权限边界和购买方式并不一样，买之前先把这张账算清楚，别花冤枉钱：

| 平台 | 运行形态与底层权限 | 核心能力特点 | 购买与选型建议 |
| :--- | :--- | :--- | :--- |
| **iOS / iPadOS** | App Store 原生版（Network Extension） | 完整支持按需连接、小组件、控制中心开关、iCloud 同步与覆写模块 | 非国区 App Store 一次性买断，绝对主力形态，闭眼入。 |
| **macOS（原生版 / 兼容版）** | Apple Silicon 可运行 iOS 兼容版；另提供独立原生 macOS 版 | 原生版支持系统代理与增强模式（虚拟网卡）切换、菜单栏驻留与更完整的桌面网络接管 | 注意原生 macOS 版通常涉及独立授权；若追求免费开源且功能拉满，Mac 端直接用 [Clash Verge Rev](/clients/clash-verge/) 即可，配置与手机 Stash 100% 互通。 |
| **tvOS (Apple TV)** | App Store tvOS 专版（tvOS 17+ 原生 VPN） | 免软路由直接让 Apple TV 独立走代理，看 Netflix、Disney+、YouTube 4K 极其省心 | 无需拿遥控器一个字母一个字母敲订阅链接，局域网内由 iPhone 端 Stash 一键推送配置。 |

**给苹果全家桶用户的省钱实操方案**：
如果你手里有 iPhone + iPad + MacBook + Apple TV，最稳妥也最经济的组合是：**iPhone 和 iPad 用买断的 Stash iOS 版，Apple TV 装 Stash tvOS 版由手机同步配置，而 MacBook 上直接装免费的开源 Clash Verge Rev**。整套设备共用同一条机场 Clash 订阅链接，桌面和移动端都能享受完整的 Mihomo 策略组体验，既不用为 Mac 额外买单，也不用维护两套不同语法的配置文件。

### 3.1 与 Clash Verge Rev / Mihomo 的兼容边界（避坑必看）

虽然大家都说 Stash 完美兼容 Clash YAML，但作为工程师，我必须把「兼容边界」划清楚，免得你把电脑上魔改到飞起的配置直接扔进手机后报错：

- **无缝互通的核心区**：`proxies`（所有主流协议节点）、`proxy-groups`（`select`、`url-test`、`fallback`、`load-balance` 以及 `include-all` / `filter` 正则过滤）、`rules`、`rule-providers`（经典与 domain/ipcidr 行为）以及常规 `dns` 分流，在 Clash Verge Rev 和 Stash 上表现高度一致。
- **容易踩坑的差异区**：
  1. 桌面端 Mihomo 特有的 Web 面板与外部控制字段（如 `external-ui`、`external-controller`、`secret`）在 Stash 上会被忽略，因为 Stash 自带原生图形界面。
  2. 桌面端里指向本地磁盘绝对路径的脚本或文件（比如 `/Users/xxx/.config/mihomo/ruleset.yaml`）在 iOS 沙盒里根本无法访问，必须改成远程 HTTP/HTTPS URL 或 Stash 本地覆写。
  3. Mihomo 极新的实验性字段（刚合入测试版还没稳定的参数）在 Stash 正式版里可能存在几周到几个月的滞后。
- **最佳实践**：**机场原版订阅链接双端共用，个性化魔改各管各的**。电脑端用 Clash Verge Rev 的「全局扩展脚本（JS）」做个性化追加，手机/平板/电视端用 Stash 的 `.stoverride` 覆写模块做个性化追加。两边互不污染原订阅，升级也永不打架。

## 4. 从零上手：首次导入订阅与日常配置全流程

如果你已经用非国区 Apple ID 在 App Store 下载安装好了 **`Stash - Rule Based Proxy`**（切记仅在 App Store 内登录外区账号，切勿登录系统 iCloud），按下面四步走，5 分钟就能跑通稳定分流。

### 4.1 导入 Clash 订阅配置

1. 打开 Stash，点底部导航栏最右侧的 **「设置」** → 点顶部的 **「配置文件」**。
2. 点击 **「从 URL 下载」**，把机场后台提供的 **Clash / Mihomo 订阅链接** 粘贴进去。
   - 名称可以改成直观的机场名（例如 `GuangNianTi-Main`）。
   - **自动更新间隔**建议设为 `24 小时`（86400 秒），既能及时跟进机场更换中转入口，又不会频繁在后台拉取浪费电量。
3. 下载完成后，在配置文件列表中**点选刚导入的配置**，确保它前面出现选中标记（处于激活状态）。如果机场只给了 Base64 通用订阅，虽然 Stash 也能尝试解析出节点，但会丢失策略组与分流规则，**强烈建议始终使用机场的 Clash 专用订阅链接**。

### 4.2 核对出站模式与策略组测速

1. 切换到首页或 **「策略」** 标签页，先看最上方的 **「出站模式」**，确认停留在 **「规则模式（Rule）」**。
   - **规则模式（Rule）**：国内直连、海外走对应策略组，99% 日常场景默认选它。
   - **全局模式（Global）**：所有流量强制走 `GLOBAL` 组指定节点，仅在排查某网站是否被国内规则误放行时临时切一下。
   - **直连模式（Direct）**：全部直连不走代理，相当于只留着本地抓包/DNS 观察功能。
2. 点开具体的策略组（例如「手动选择」「自动测速」「流媒体」「OpenAI/AI」），点击右上角的**测速图标（闪电/仪表盘）**。Stash 会对组内所有节点发起真实的 HTTP 204 延迟探测，直接避开显示超时的节点，把主力组切到延迟稳健且符合你落地需求的地区即可。

### 4.3 启动代理与配置「按需连接（On-Demand）」

1. 回到 **「首页」**，点击醒目的 **「启动」** 按钮，首次使用同意 iOS 添加 VPN 描述文件并验证面容 ID。
2. 手机日常最烦的场景是「出电梯从无信号恢复 5G」或「回家自动连上 Wi-Fi」时代理假死。建议进入 **「设置 → 按需连接」**，开启按需连接开关：
   - 可以设置**在特定可信 Wi-Fi 下自动断开**（比如你家里已经部署了 OpenWrt 软路由透明代理，回到家连上自家 Wi-Fi 时让手机 Stash 自动断开，避免「手机代理套软路由代理」的双层封装开销和延迟翻倍）。
   - 离开家切到蜂窝数据时，Stash 自动拉起隧道，全程无感无缝衔接。

## 5. 核心杀手锏：`.stoverride` 覆写模块实战手册

如果你只把 Stash 当成一个导入 Clash 订阅的壳子，那你只用到了它一半的功力。真正让工程师爱不释手的，是 Stash 的 **覆写（Override，文件后缀 `.stoverride`）** 机制。

### 5.1 为什么一定要用覆写，而不是直接编辑订阅文件？

很多新手发现某个公司内网域名走代理打不开，于是直接点开机场配置文件把规则加了进去。结果第二天机场自动更新订阅，你的修改瞬间被清空，还得重新来一遍。

**覆写（Override）相当于贴在原订阅上的一层透明补丁**：原订阅随便更新，每次加载时 Stash 都会自动把你启用的 `.stoverride` 补丁按顺序合并进去，而且你在覆写里写的 `rules` 会自动插入到原订阅规则的**最顶部（最高优先级）**。

### 5.2 三段拿来就能用的工程级本地覆写模板

打开 Stash **「首页 → 覆写」**，点击右上角 **`+`** 号选择「新建本地覆写」（或从可信 URL 导入），下面给你三个日常最高频、最实用的标准写法：

**场景一：公司内网强制直连 + AI 工具强制隔离到指定策略组**

```yaml
name: 个人办公与AI分流补丁
desc: 强制公司内网直连，并将主流AI服务锁定到独立策略组

rules:
  # 公司内网与本地服务强制直连，防止走代理被拦截
  - DOMAIN-SUFFIX,internal.company.com,DIRECT
  - DOMAIN-SUFFIX,gitlab.corp.local,DIRECT
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  - IP-CIDR,172.16.0.0/12,DIRECT,no-resolve
  # 强制 Claude、ChatGPT、Gemini 走指定策略组（注意组名须与你订阅里的一致）
  - DOMAIN-SUFFIX,claude.ai,Proxy
  - DOMAIN-SUFFIX,anthropic.com,Proxy
  - DOMAIN-SUFFIX,openai.com,Proxy
  - DOMAIN-SUFFIX,chatgpt.com,Proxy
  - DOMAIN-SUFFIX,gemini.google.com,Proxy
```

**场景二：修复国内 DNS 慢速与关闭干扰性 IPv6 解析**

有些机场下发的 Clash 订阅为了省事，把 `dns.nameserver` 全写成了海外 DNS，导致你在国内打开淘宝、B站、微信图片极慢。直接挂下面这个 DNS 覆写补丁就能瞬间治好：

```yaml
name: 国内DNS提速与防污染覆写
desc: 优化国内解析链路并规避双栈回退卡顿

dns:
  enable: true
  ipv6: false
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  fake-ip-filter:
    - "+.lan"
    - "+.local"
    - "*.cmpassport.com"
    - "*.msftconnecttest.com"
    - "*.msftncsi.com"
    - "time.*.com"
    - "ntp.*.com"
    - "+.stun.*.*"
```

**场景三：轻量级 URL 重定向与广告拦截（不强依赖复杂 JS）**

```yaml
name: 轻量链接净化
desc: 拦截常见追踪跳转并做基础重定向

http:
  rewrite:
    - ^https?:\/\/(www\.)?google\.cn https://www.google.com 302
  mitm:
    - "www.google.cn"
```

注意：凡是涉及 `http.rewrite` 和 `http.mitm` 的覆写，都需要你先去「设置 → MitM」里生成并安装、信任本机自签名证书（路径与圈X 一致：安装描述文件 → 系统设置「关于本机 → 证书信任设置」打开完全信任）。**如果你只做域名分流和 DNS 优化（场景一和场景二），完全不需要开启 MitM**，既安全又省电。

### 5.3 多覆写叠加时的执行顺序

当你同时勾选了多个 `.stoverride` 模块时，Stash 会按照列表顺序依次合并。如果你发现两条覆写对同一个域名写了冲突的规则，或者对 `dns` 字段做了重复覆盖，记住原则：**尽量把「规则类覆写」和「DNS 类覆写」拆成各自独立的精简文件，不要混在一个大杂烩文件里**，排查冲突时一眼就能关掉测试。

### 5.4 高阶实战：链式代理（`dialer-proxy`）与多机场 `proxy-providers` 聚合

很多做跨境业务、海外社媒运营或者重度使用 Claude / ChatGPT / PayPal 的用户，都会遇到一个经典难题：手里的中转机场速度飞快、晚高峰也稳，但因为是万人骑的机房 IP，登录某些风控极严的站点经常弹人机验证甚至封号；而自己买的海外家宽住宅 IP（或小众原生落地 VPS）虽然 IP 极其干净，但从国内直连过去绕路丢包，根本没法直接用。

Stash 完整继承了 Mihomo 的 **`dialer-proxy`（前置代理 / 链式多跳）** 机制，用一份简短的 `.stoverride` 覆写就能把「高速中转机场」和「干净落地静态 IP」首尾接在一起：流量先从你的手机走加密隧道进国内中转机场（例如 [光年梯](/reviews/guangnianti/)、[边缘节点](/reviews/bianyuan/) 或 [可信云](/reviews/kexinyun/) 的优质香港/新加坡/美国节点），再由该机场节点作为跳板，把最终请求转交给你的海外静态家宽落地机。

实际配置非常干净，只需要在覆写模块里追加你的落地节点，并用 `dialer-proxy` 指向订阅里已有的高速策略组名称：

```yaml
name: 静态家宽双跳落地覆写
desc: 通过高速机场节点中转至海外纯净静态落地IP

proxies:
  - name: "US-Home-Static"
    type: socks5
    server: 203.0.113.45
    port: 10800
    username: "your_user"
    password: "your_password"
    # 关键字段：指定前置跳板，必须与你当前订阅里的策略组或节点名完全一致
    dialer-proxy: "Proxy"

rules:
  # 仅将对 IP 纯净度要求极高的站点送进双跳落地，避免浪费静态 IP 流量
  - DOMAIN-SUFFIX,claude.ai,US-Home-Static
  - DOMAIN-SUFFIX,anthropic.com,US-Home-Static
  - DOMAIN-SUFFIX,paypal.com,US-Home-Static
```

这套方案在工程上有两个极大优势：第一，**不需要在服务器上重新折腾中转脚本**，全在 Stash 客户端侧动态完成嵌套转发；第二，**双跳只针对你指定的敏感域名生效**，日常刷 YouTube、下软件、看技术文档依然走普通单跳高速机场，延迟和带宽丝毫不受拖累。

同理，如果你同时买了两家不同线路的机场（比如一家用 [极连云](/reviews/jilianyun/) 的年付小包保底，另一家用 [快狸](/reviews/kuaili/) 或 [速界](/reviews/sujie/) 的大流量月付当主力），不想每次在「配置文件」列表里来回切换整份订阅，也可以通过 `proxy-providers` 在一份主配置里同时拉取两家机场的节点集合，再用 `proxy-groups` 的 `use:` 字段按地区合并进同一个自动测速组或故障转移组。只要有一家机场节点波动，Stash 会在几秒内自动切到另一家的健康节点，手机端几乎感受不到断流。

## 6. 深入理解 Fake-IP、DNS 泄露与局域网兼容性

在 Clash / Mihomo / Stash 体系里，**Fake-IP（默认 `198.18.0.1/16` 保留网段）** 是绕不开的核心机制。很多用户看到请求日志里域名被解析成 `198.18.x.x` 就以为出了 Bug，其实这是它跑得快的关键：

1. **为什么 Stash 默认推荐 Fake-IP？**：在传统的 `redir-host` 模式下，手机每访问一个网页，客户端都要先等真实的 DNS 解析结果返回，再拿 IP 去查 `GEOIP` 规则，一来一回多了一次完整的 DNS 往返延迟；而在 `fake-ip` 模式下，Stash 收到 DNS 请求的瞬间立刻扔回一个 `198.18.x.x` 的虚拟 IP，让 App 马上发起 TCP 握手，同时 Stash 凭记忆映射表把原始域名直接送进远端代理节点去解析。结果就是：**海外网页首包响应明显更快，而且本地彻底杜绝了海外域名的 DNS 泄露**。
2. **什么时候 Fake-IP 会惹祸？**：
   - **企业内网 VPN / Tailscale / ZeroTier 冲突**：某些公司办公 App、钉钉打卡、或者游戏语音联机（STUN/TURN 协议）强依赖拿到真实公网或内网 IP，拿到 `198.18.x.x` 会直接报错甚至无法建立 P2P 隧道。
   - **运营商一键登录与局域网设备发现**：AirPlay 投屏、局域网 NAS（如 `nas.local`）、米家智能家居本地控制如果被 Fake-IP 接管，就会出现找不到设备的情况。
3. **工程级根治方案**：不要因为个别 App 异常就一刀切把整个 Stash 退回 `redir-host`。正确做法是**保持 `fake-ip` 开启，同时在上面场景二的 `fake-ip-filter` 列表里，把冲突域名（如 `+.tailscale.com`、`+.local`、`*.cmpassport.com`、公司内网后缀）加进去**。进了 `fake-ip-filter` 的域名会自动退回真实 IP 解析，既保住了全局的速度和防泄露，又完美兼容了内网与办公软件。

## 7. 多设备协同：iCloud 同步与 Apple TV 家庭影院实战

### 7.1 iPhone 与 iPad 的 iCloud 无缝同步

在 Stash 的 **「设置 → iCloud 同步」** 中打开开关后，你放在本地的配置文件、`.stoverride` 覆写模块和规则列表会自动通过你的私人 iCloud Drive 同步到同一 Apple ID 下的 iPad 上。以后只要在手机上微调一条规则，拿过 iPad 点一下刷新就能立刻用上。

唯一要提醒的是：**如果你在公司和家里使用同一套订阅，但在两台设备上偏好选不同的默认策略组节点，Stash 的策略组选择记录可以按设备独立保持，不用担心手机切了美国节点导致平板上的香港节点也跟着跳**。

### 7.2 Apple TV (tvOS) 免软路由配置实操

很多家里没折腾 OpenWrt 软路由、又想在客厅大电视上看 Netflix 4K、Disney+ 和 YouTube 的用户，买 Stash 一半是冲着它的 **Apple TV (tvOS 17+)** 原生支持去的。实操流程比想象中简单得多：

1. 确保 Apple TV 升级到 **tvOS 17 或更高版本**，使用已购外区 Apple ID 在电视的 App Store 下载安装 Stash。
2. 确保 iPhone 和 Apple TV 连在**同一个家庭局域网 Wi-Fi（或同一路由器网段）**下。
3. 在 Apple TV 上打开 Stash，界面会显示一个局域网同步地址或二维码；打开 iPhone 上的 Stash，进入 **「设置 → Apple TV 同步」**（或扫描电视屏幕上的二维码），直接将手机上已经调试好的配置文件和覆写模块一键推送到电视端。
4. 在电视端激活配置并打开开关，首次启动按提示授权 tvOS VPN 权限。
5. **流媒体解锁小贴士**：推完配置后，记得在电视端 Stash 的「策略」页里，把 `Streaming` / `Netflix` / `Disney+` 分组手动指到机场标注了「原生解锁」的新加坡、日本、台湾或美国节点（例如你在 [光年梯](/reviews/guangnianti/)、[快狸](/reviews/kuaili/) 或 [速界](/reviews/sujie/) 的订阅里挑选对应标注节点）。因为电视端看 4K 视频码率高、流量消耗大，如果客厅观影频率很高，建议在 [品牌导航](/brands/) 中直接对比大流量套餐（如 150G～250G 以上档位），免得月底看一半流量见底。

### 7.3 macOS 端 Stash 进阶调校：系统代理 vs 增强模式与进程分流

如果你在 MacBook 或 Mac Studio 上使用的是原生 macOS 版 Stash（或者打算评估它和 Clash Verge Rev 谁更适合你的工作流），有三个桌面端专属机制一定要吃透：

1. **系统代理与增强模式（虚拟网卡）的取舍**：日常浏览网页、刷文档、使用遵循系统代理的客户端（Chrome、Safari、Slack、VS Code 插件）时，只开「系统代理」最轻量，对本机网络栈几乎零侵入；但一旦你需要让命令行终端（`git`、`curl`、`brew`、`docker pull`、`pip`）、或者某些根本不读 macOS 系统代理设置的桌面软件（如部分 Electron 应用、数据库客户端、远程桌面工具）走代理，就必须开启 **增强模式（Enhanced Mode / TUN 虚拟网卡）**。开启后，Stash 会接管本机全部三层流量并接管本地 DNS，此时记得在「设置 → 代理排除列表」中把局域网网段和公司内网网关放行，避免影响内网 SSH 连接。
2. **用 `PROCESS-NAME` 按进程精准分流**：在 macOS 和 Windows 桌面端，按域名分流有时候不够用——比如你希望迅雷、百度网盘、Steam 下载或本地同步盘绝对不碰机场流量，而只让终端和浏览器走规则分流。你可以在本地覆写里直接加进程规则，例如：
   - `- PROCESS-NAME,Thunder,DIRECT`
   - `- PROCESS-NAME,baidunetdisk_mac,DIRECT`
   - `- PROCESS-NAME,WeChat,DIRECT`
   这样哪怕这些软件在后台偷偷连接了某个未收录在国内列表里的海外 CDN 或统计域名，也会被进程名规则直接拦截在直连通道里，彻底杜绝「一夜之间几百 G 机场流量莫名蒸发」的惨案。
3. **局域网共享与开发调试**：做移动端 App 开发时，经常需要让测试机（Android 真机或未买外区软件的备用 iPhone）借用 Mac 的代理出口抓包或测试海外接口。在 macOS 版 Stash 设置中打开 **「允许局域网连接」** 并记下本机内网 IP 和 HTTP 监听端口，测试机在 Wi-Fi 设置里填入手动 HTTP 代理即可直接复用 Mac 上完整的 Mihomo 策略组与请求日志面板。

### 7.4 零感知拓扑实战：家庭软路由 + iPhone 按需连接 + 首页磁贴

不少进阶玩家家里已经配了 OpenWrt 软路由（跑 Mihomo 或 sing-box 透明代理），出门则靠 iPhone 的 Stash。如果不做自动化联动，每天回家都要手动关一次手机 Stash（否则双重代理延迟翻倍、UDP 游戏丢包），出门坐上地铁才想起手机没开代理，非常割裂。

在 Stash 的 **「设置 → 按需连接」** 中，你可以直接配置一条基于 Wi-Fi SSID 的白名单规则：

- **在家中软路由 Wi-Fi（例如 `Home-5G`、`Home-Mesh`）下**：策略设为 **「断开连接」**。你一推开家门连上自家 Wi-Fi，iPhone 会在 1 秒内自动关闭本地 VPN 隧道，无缝交由客厅软路由接管全局分流；
- **在任意其他 Wi-Fi（公司、咖啡馆、酒店）及蜂窝移动数据下**：策略设为 **「自动连接」**。你走出小区电梯切回 5G 的瞬间，Stash 自动拉起隧道，全程零手动干预。

另外，Stash 首页支持挂载轻量级的 **Tile（信息磁贴）** 覆写模块。你可以只挂 1～2 个最实用的磁贴——比如「当前落地 IP 纯净度检测」或「订阅剩余流量与到期提醒」。点一下磁贴就能立刻看到当前策略组实际出口的 IP 归属地、ASN 类型以及机场剩余流量，不用每次都打开浏览器登机场官网查账单，也不占后台常驻内存。

## 8. 常见故障与系统化排障手册

遇到 Stash 异常时，顺着下面这 6 类高频现象逐一核对，基本都能自己当场解决：

1. **导入订阅时报错 `YAML parse error` 或无法加载配置文件**
   - 先核对复制的是不是 **Clash 专用订阅链接**。如果你把 V2Ray Base64 链接或 Shadowrocket 链接直接往里贴，容易触发解析异常。
   - 检查机场订阅中是否夹杂了不合规的缩进或极冷门的实验性字段；先在浏览器里试着能否直接打开该订阅 URL，如果连浏览器都超时，说明机场订阅域名在当前网络下被拦截，需先借用备用节点或联系机场客服获取最新防屏蔽订阅域名。
2. **开启 Stash 后，国内银行 App 提示网络异常、淘宝/微信加载图片转圈**
   - 点开 Stash 底部的 **「请求」** 页，搜索对应 App 发起请求的域名：
     - 如果右侧显示走的是代理分组而非 `DIRECT`，说明订阅自带的国内规则漏了该域名，写一条 `DOMAIN-SUFFIX,xxx.com,DIRECT` 放进本地覆写立刻解决。
     - 如果已经走了 `DIRECT` 却依然卡顿，90% 是订阅里的 `dns` 配置误把海外 DNS 设为了主解析器，挂载第 5.2 节的「国内 DNS 提速覆写」即可立竿见影。
3. **后台挂着挂着突然断网，通知栏 VPN 图标消失**
   - 这是 iOS 系统对 Network Extension 的 **50MB 内存红线强杀（OOM）**。排查方法很简单：看看你是不是在覆写或订阅里同时启用了好几个动辄几十万行的巨型去广告 `rule-providers`（比如全量 AdGuard 列表）。iOS 端内存寸土寸金，关掉臃肿的巨型规则集，只保留核心分流与精简去广告规则，内存立刻降到 20MB 安全线以下，挂一整周都不会掉。
4. **开启 MitM 后，部分 App（特别是金融、政务、大厂客户端）直接断网或报证书无效**
   - 目标 App 开启了 **SSL Pinning（证书绑定）**。如果不打算折腾 HTTPS 改包，直接把「设置 → MitM」总开关关掉是最省心的；如果必须开 MitM，在「请求」日志里找到报错的域名，在 MitM 列表里用 `-domain.com` 把它排除掉。
5. **切换节点后，ChatGPT / Netflix 依然提示「所在地区不可用」**
   - 两个原因：一是旧的 TCP 长连接或 App 内部缓存还没刷新，切完节点后去 Stash 的 **「连接」** 页面点一下「断开全部活跃连接」，并彻底上滑杀掉目标 App 进程再重新打开；二是你切换的只是「日常代理」组，而订阅里把 OpenAI 或 Netflix 单独分到了独立策略组里，必须去对应的独立策略组里换节点才生效。
6. **Mac 上装了 Stash 或 Clash Verge Rev，但终端里的 `brew`、`git`、`npm` 依然龟速**
   - 普通「系统代理」模式只管浏览器和遵循 macOS 系统代理设置的 GUI 软件，命令行终端默认不认。解决办法有两种：要么在客户端里开启 **增强模式 / TUN 虚拟网卡模式** 接管全局三层流量，要么在 `~/.zshrc` 里显式导出客户端监听的本地混合端口环境变量（`export https_proxy=http://127.0.0.1:7890` 等，具体端口号以客户端设置页为准）。

## 9. 工程维护总结：让 Stash 成为苹果生态的隐形基础设施

好的代理工具，最高境界是**配完之后你就忘了它的存在**。在苹果全家桶里，Stash 之所以值得付那几美元买断，就是因为它把桌面端最成熟的 Clash / Mihomo 规则哲学，用极其克制、原生的方式落到了 iPhone、iPad 和 Apple TV 上。

日常维护记住三个习惯就够了：**订阅只选标准 Clash 专链、个性化规则全放 `.stoverride` 覆写、iOS 端严控巨型规则集守住 50MB 内存红线**。如果平时跨设备重度使用，再配上一家主力机场和一家低价年付备用机场做双配置文件随时切换，无论出差还是宅家观影，网络体验都能稳得像本地宽带一样。
