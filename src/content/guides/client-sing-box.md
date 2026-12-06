---
title: "sing-box 通用代理平台实战手册：统一 JSON 架构、1.11/1.12+ 语法迁移与全平台部署"
description: "从工程落地视角拆解 sing-box 通用代理内核的统一 JSON 配置结构、1.11/1.12+ 路由动作与 endpoints 语法、TUN 与 FakeIP 防泄露配置、.srs 二进制规则集编译、全平台客户端差异及常见故障排查。"
section: "clients"
categoryLabel: "客户端百科"
contentType: "教程"
directAnswer: "sing-box 是基于 Go 语言编写的新一代全平台通用代理内核，采用严格的统一 JSON 配置结构，一套二进制即可兼顾服务端与多端客户端。它原生整合了 VLESS Reality、Hysteria2、TUIC v5、ShadowTLS、WireGuard、TUN、FakeIP 与二进制 .srs 规则集，内存占用极低，适合 iOS、软路由及多协议混合场景，但大版本升级存在字段废弃，维护配置时必须确保语法与内核版本一致。"
keywords:
  - "sing-box"
  - "sing-box 教程"
  - "sing-box JSON 配置"
  - "SFI SFM SFA"
  - "SRS 规则集"
  - "sing-box 1.11 1.12 迁移"
  - "通用代理平台"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "24 分钟"
manualCode: "CL-10"
featured: true
order: 20
draft: false
schemaType: "TechArticle"
faqs:
  - q: "sing-box 和 Mihomo (Clash Meta)、Xray-core 相比到底该怎么选？"
    a: "三者定位有明显分工：Xray-core 专精 VLESS、XTLS Vision、Reality 与 XHTTP，服务端和轻量单核客户端很稳，但缺 Hysteria2/TUIC 等 QUIC 协议和现代多策略组；Mihomo 继承了 Clash YAML 生态，机场订阅开箱即用，桌面端图形客户端最成熟；sing-box 则是推倒重来的现代架构，协议最全、内存控制极佳（尤其对 iOS 50MB 红线和低配 OpenWrt 友好），缺点是 JSON 写法严谨且跨大版本容易有破坏性更新。"
  - q: "为什么照着去年的教程抄了一段 sing-box 配置，在 1.11 或 1.12 上直接报错启动不了？"
    a: "sing-box 不背历史包袱，几乎每个大版本都会清理旧字段。比如早年直接写 geoip/geosite 的写法已被 rule_set (.srs) 替代；1.11 起把原先的 dns、block 特殊出站改成了路由规则里的 action: hijack-dns 和 action: reject，同时把 WireGuard 移到了顶层 endpoints；1.12 又进一步重构了 DNS 服务器的类型字段。拿不准时直接跑 sing-box check -c config.json，内核会把报错行和废弃字段明明白白打出来。"
  - q: "普通用户不懂写 JSON，能在手机和电脑上用 sing-box 吗？"
    a: "完全可以。官方提供了 iOS/tvOS 端的 SFI/SFT、macOS 端的 SFM 和 Android 端的 SFA，配合机场提供的 sing-box 订阅或 Sub-Store 转换链接直接导入就能用。如果在 Windows 上不想碰 JSON，直接装 V2RayN 或 GUI.for.SingBox，图形界面会自动替你生成和校验底层配置。"
  - q: "机场后台只有 Clash YAML 和通用 Base64 订阅，怎么给 sing-box 用？"
    a: "千万别把 Clash 的 YAML 链接直接塞进 SFI 或 SFA，会直接报 JSON 解析错误。先看机场后台有没有单列的 sing-box 订阅；如果没有，桌面和安卓端可以直接用 V2RayN、Hiddify 或 NekoBox 做本地解析；如果坚持用官方 SFI/SFM/SFA，最稳的做法是用 Sub-Store 挂载对应内核版本的转换模板，把机场通用订阅实时转成合法的 sing-box JSON。"
  - q: "sing-box 的 .srs 规则集和传统的 geosite.dat 有什么区别？"
    a: "传统 geosite.dat / geoip.db 是一个大杂烩文件，动辄十几二十 MB，启动时加载进内存很容易把 iOS 的 Network Extension 撑爆。而 .srs 是按类别拆分的预编译二进制规则集，比如只拉取 geosite-cn.srs、geoip-cn.srs 和 geosite-openai.srs，体积往往只有几十 KB 到几百 KB，按需加载、查询快、内存开销极低。"
  - q: "开启 TUN 模式后内存涨得快，或者 iOS 上挂几秒就掉线怎么排查？"
    a: "先查三处：第一，tun 入站的 stack 字段优先设为 system，不要盲目开 gvisor（用户态协议栈在并发高时吃内存明显）；第二，检查 rule_set 是否引用了过多重复的远程大规则集，特别是动辄上万条域名的广告拦截库；第三，把 route.rules 里的 sniff 和 hijack-dns 放到最顶部，避免循环解析把内存队列塞满。"
sources:
  - label: "SagerNet / sing-box 官方文档与 Migration Notes"
    type: "官方资料"
    note: "核对统一 JSON 顶层结构、1.11 路由 action 重构、endpoints 规范、.srs 规则集编译参数及各端官方应用特性。"
  - label: "TiziHelp 代理内核实测与配置验证记录"
    type: "本站独立测试"
    note: "在 Windows、macOS、iOS 与 OpenWrt 上实测 sing-box 1.11/1.12 语法校验、TUN+FakeIP 内存表现、detour 链式落地及主流机场订阅转换。"
relatedUrls:
  - title: "V2RayN 多内核调度（Xray / sing-box）指南"
    url: "/clients/v2rayn/"
  - title: "Clash Meta (Mihomo) 内核特性解析"
    url: "/clients/clash-meta/"
  - title: "Clash Verge (Rev) 桌面端客户端指南"
    url: "/clients/clash-verge/"
  - title: "v2rayNG Android 客户端使用手册"
    url: "/clients/v2rayng/"
  - title: "Android 代理客户端选型与后台保活专题"
    url: "/platform/android/"
targetUrl: "/clients/sing-box/"
---

如果你早几年折腾过代理工具，大概都经历过那种“全家桶”式的割裂感：服务器上跑着 Xray 管 VLESS，旁边还得挂个 Hysteria 二进制跑 UDP 加速，路由器里塞着 Clash 管分流，手机上装的又是另一套完全不兼容的配置格式。每个工具的配置文件长得完全不一样，排障时得在三四套日志格式之间来回切换。

**sing-box**（由 SagerNet 团队主导）干的最彻底的一件事，就是把这些碎片全部揉进了一个 Go 语言编译的单二进制程序里。它既能扔到海外 VPS 上当多协议服务端，也能直接装在 Windows、macOS、Linux、Android、iOS、Apple TV 甚至 64MB 内存的 OpenWrt 软路由上当客户端。

这篇手册不打算复读官方文档里的字段词典，而是按实际部署和维护的顺序，把 sing-box 的统一 JSON 架构、1.11/1.12+ 的现代写法、`.srs` 规则集、链式落地、各平台客户端的真实脾气，以及和主流机场订阅搭配时最容易栽跟头的地方讲透。

---

## 1. 定位与工程取舍：为什么老运维越来越倾向 sing-box

在当前的开源代理内核里，真正站在第一梯队的就是三家：**Xray-core**、**Mihomo（原 Clash Meta）** 和 **sing-box**。很多人问这三者谁更强，其实脱离场景谈强弱没有意义，看它们的工程取舍就一目了然：

- **Xray-core** 是协议创新的发动机，VLESS、XTLS-RPRX-Vision、Reality、XHTTP 全是它先做出来的。但它把精力集中在“单条隧道如何更稳、更抗探测”，在客户端侧的现代策略组、QUIC 协议（Hysteria2 / TUIC）以及开箱即用的跨平台 TUN 体验上，并不是它的重心。
- **Mihomo** 赢在生态惯性。市面上九成以上的机场后台默认提供 Clash YAML 订阅，加上 Clash Verge Rev、FlClash、CMFA 这些成熟的图形套壳，普通用户粘贴链接就能跑。但为了兼容老旧的 Clash 写法，它的配置逻辑背了不少历史包袱，内存控制在极端受限的设备上不如 sing-box 极限。
- **sing-box** 走的是“彻底重写、严守规范”的路线。代码结构非常干净，所有协议共用一套底层的 Dialer、TLS、Multiplex 和路由管线。带来的直接好处有两个：一是**内存占用压得极低**，在苹果 iOS 严苛的 50MB Network Extension 内存红线下依然能扛住高并发；二是**客户端和服务端同构**，你理解了它的 `inbounds`、`outbounds` 和 `route`，两头配置都能自己写。

代价也很明显：sing-box **不讨好旧配置**。它采用严格的 JSON 格式（不支持像 YAML 那样随手写注释，除非用带注释扩展的 JSONC 预处理器），而且开发团队对废弃字段毫不手软——这个大版本标个 `deprecated`，下个大版本直接删掉，旧配置瞬间罢工。用 sing-box 的第一条铁律，就是**永远先看版本号，再写配置文件**。

---

## 2. 统一 JSON 架构深度拆解

打开任何一份标准的 sing-box 配置文件，顶层结构都逃不出下面这七个核心模块：

```json
{
  "log": {},
  "dns": {},
  "inbounds": [],
  "outbounds": [],
  "endpoints": [],
  "route": {},
  "experimental": {}
}
```

刚接触 JSON 配置的人容易被大括号劝退，其实只要把数据包在内核里的流转路径画清楚，这七个模块各司其职，逻辑比 YAML 还要直白。

### 2.1 `log`：别在出问题时只看 `error`

```json
"log": {
  "disabled": false,
  "level": "info",
  "timestamp": true
}
```

日常运行用 `info` 就够了，能看到每条连接命中了哪条路由规则、走了哪个出站。真正遇到“网页转圈但节点延迟正常”或者“DNS 分流串台”这种疑难杂症时，临时改成 `debug` 或 `trace`，重启后复现一次请求，看日志里到底卡在 DNS 解析、TLS 握手还是目标回包，比盲猜快十倍。排障结束记得改回 `info`，否则高并发下日志 I/O 会白白吃掉 CPU。

### 2.2 `dns`：整套分流体系的咽喉

很多人在 sing-box 上踩的坑，表面看是“节点慢”或“国内网站打不开”，根子全在 `dns` 模块没配顺。

sing-box 的 DNS 引擎支持 UDP、TCP、DoT（`tls://`）、DoH（`https://`）、DoQ（`quic://`）、HTTP/3（`h3://`）以及原生 **FakeIP**。配置 DNS 时最核心的一条原则是：**给直连域名配国内 DNS，给代理域名配海外 DNS，并且千万别忘了解决“DNS 服务器域名自身怎么解析”的鸡生蛋问题。**

举个最常见的翻车现场：你在 `dns.servers` 里填了一个 `https://dns.google/dns-query`，结果没指定解析 `dns.google` 本身用的 `detour` 或 `address_resolver`。启动时 sing-box 想连 `dns.google`，先要查它的 IP，一查又落回自己身上，直接陷入解析死锁。解决办法很简单：要么给上游 DoH 直接写 IP 形式（如 `https://1.1.1.1/dns-query`、`https://223.5.5.5/dns-query`），要么明确配置一个纯 IP 的本地解析器（如 `223.5.5.5`）作为 `address_resolver`。

### 2.3 `inbounds`：流量是怎么进内核的

客户端场景下，你平时打交道最多的入站就两种：

1. **`mixed`（HTTP + SOCKS5 混合端口）**：最稳妥的传统代理入口。监听在 `127.0.0.1:7897` 之类的本地回环地址，浏览器、终端（`HTTP_PROXY`）、Git、IDE 都能直接挂上来。如果要给局域网里的手机、Switch 或另一台电脑共享代理，把 `listen` 改成 `0.0.0.0`（或 `::`），再在系统防火墙放行对应端口。
2. **`tun`（虚拟网卡透明接管）**：在操作系统里建一张虚拟网卡，直接把全机 TCP/UDP 流量（包括那些压根不理会系统代理设置的桌面客户端、游戏和 CLI 工具）统统吸进 sing-box。
   - `stack`（协议栈）有 `system`、`gvisor`、`mixed` 三种。**绝大多数桌面端和移动端首选 `system` 或 `mixed`**（`mixed` 用系统栈处理 TCP、用 gvisor 处理 UDP，兼顾性能与兼容）；纯 `gvisor` 虽然不挑系统网络栈，但高吞吐下载时 CPU 和内存开销明显偏高，在 iOS 上极易触发内存上限。
   - `auto_route: true` 会自动下发系统路由表；在 Linux/macOS/Windows 上如果同时跑着局域网服务或 Docker，记得配合 `strict_route: true` 以及 `route_exclude_address` 排除掉内网网段，避免宿主机和容器失联。

### 2.4 `outbounds` 与 `endpoints`：流量从哪出去

`outbounds` 既包含真实的代理节点（VLESS、Hysteria2、Trojan、Shadowsocks 等），也包含逻辑策略组：

- **`selector`**：手动切换组，比如你日常选“香港 01”还是“日本 02”。
- **`urltest`**：自动测速组，按 `interval` 定期请求测试 URL（默认或自定义 `http://www.gstatic.com/generate_204`），根据 `tolerance`（容差，比如 `50` 毫秒）自动挑延迟最低的节点。把 `tolerance` 设得太小（比如 `0` 或 `10`）会导致节点频繁抖动切换，反而容易触发流媒体或 AI 服务的风控，一般设在 `50`–`100` 毫秒比较稳。
- **`direct`**：直连出站，对应本地物理网卡。

**特别注意 `endpoints`**：从 sing-box 1.11 开始，像 WireGuard、Tailscale 这种本身兼具“入站+出站”特性的对等组网协议，已经从 `outbounds` 抽离出来，放进了独立的顶层 **`endpoints`** 字段。你在 1.11+ 上如果还把 WireGuard 写在 `outbounds` 里，检查配置时会直接收到废弃警告甚至报错。

### 2.5 `route`：按顺序执行的分流决策树

`route.rules` 是**从上到下顺序匹配**的，命中第一条就立刻执行，不再往下走。所以规则的排列顺序非常讲究：

1. **第一层永远是协议嗅探与 DNS 劫持**：先 `sniff`，再把 `protocol: "dns"` 交给 `hijack-dns`。
2. **第二层放私有地址与明确拦截规则**：`ip_is_private: true` 走 `direct`，防止内网路由器、NAS、打印机流量掉进代理隧道；广告拦截（`reject`）或 QUIC 阻断规则也放在业务分流前面。
3. **第三层放精细的业务分流**：比如 OpenAI / Claude 指定走美国纯净节点，Netflix / Disney+ 指定走新加坡或台湾节点。
4. **第四层放大范围直连兜底**：`geosite-cn`、`geoip-cn` 走 `direct`。
5. **最后交给 `final`**：前面全没命中的未知海外流量，统一落入 `final` 指定的默认代理组（白名单/绕过大陆模式）。

### 2.6 `experimental`：缓存与 Clash API 控制面

这个模块名字叫“实验性”，但里面有两个功能几乎是日常必配：

- **`cache_file`**：开启 `enabled: true` 后，sing-box 会把上次手动选中的节点（`store_selected`）、下载好的远程 `.srs` 规则集以及 FakeIP 映射表持久化到本地 `cache.db` 里。下次重启客户端不用重新下载规则集，也不会把你辛辛苦苦选好的节点重置回列表第一个。
- **`clash_api`**：打开 `external_controller: "127.0.0.1:9090"` 后，sing-box 就暴露出了一套兼容 Clash RESTful API 的接口。你可以直接用浏览器打开 Metacubexd、Yacd 或 Zashboard 面板，像用 Clash 一样可视化切节点、看实时连接、查内存占用和日志，完美弥补了纯命令行内核没有 GUI 的短板。

---

## 3. 1.11 / 1.12+ 现代配置实战：一套可直接落地的完整骨架

网上搜到的 sing-box 教程有一大半还停留在 1.8 或 1.9 时代，直接抄过来在最新版上根本跑不起来。下面给出一份严格按照 **sing-box 1.11+ 现代路由动作语法** 编写的桌面端精简骨架，涵盖了 `mixed` + `tun` 双入站、国内/海外 DNS 分流、`.srs` 远程规则集、`clash_api` 以及 `cache_file`。

```json
{
  "log": {
    "level": "info",
    "timestamp": true
  },
  "dns": {
    "servers": [
      {
        "tag": "dns-remote",
        "address": "https://1.1.1.1/dns-query",
        "detour": "proxy"
      },
      {
        "tag": "dns-direct",
        "address": "https://223.5.5.5/dns-query",
        "detour": "direct"
      },
      {
        "tag": "dns-fakeip",
        "address": "fakeip"
      }
    ],
    "rules": [
      {
        "outbound": "any",
        "server": "dns-direct"
      },
      {
        "rule_set": "geosite-cn",
        "server": "dns-direct"
      },
      {
        "query_type": ["A", "AAAA"],
        "server": "dns-fakeip"
      }
    ],
    "fakeip": {
      "enabled": true,
      "inet4_range": "198.18.0.0/15",
      "inet6_range": "fc00::/18"
    },
    "independent_cache": true,
    "final": "dns-remote"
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
      "interface_name": "singtun0",
      "address": ["172.19.0.1/30", "fdfe:dcba:9876::1/126"],
      "mtu": 9000,
      "auto_route": true,
      "strict_route": true,
      "stack": "mixed"
    }
  ],
  "outbounds": [
    {
      "type": "selector",
      "tag": "proxy",
      "outbounds": ["auto", "hk-vless-01", "jp-hy2-01", "direct"],
      "default": "auto"
    },
    {
      "type": "urltest",
      "tag": "auto",
      "outbounds": ["hk-vless-01", "jp-hy2-01"],
      "url": "https://www.gstatic.com/generate_204",
      "interval": "3m",
      "tolerance": 50
    },
    {
      "type": "vless",
      "tag": "hk-vless-01",
      "server": "hk.example.com",
      "server_port": 443,
      "uuid": "00000000-0000-0000-0000-000000000000",
      "flow": "xtls-rprx-vision",
      "tls": {
        "enabled": true,
        "server_name": "www.microsoft.com",
        "utls": {
          "enabled": true,
          "fingerprint": "chrome"
        },
        "reality": {
          "enabled": true,
          "public_key": "YOUR_REALITY_PUBLIC_KEY",
          "short_id": "1a2b3c4d"
        }
      }
    },
    {
      "type": "hysteria2",
      "tag": "jp-hy2-01",
      "server": "jp.example.com",
      "server_port": 8443,
      "up_mbps": 50,
      "down_mbps": 300,
      "password": "YOUR_HY2_PASSWORD",
      "tls": {
        "enabled": true,
        "server_name": "jp.example.com"
      }
    },
    {
      "type": "direct",
      "tag": "direct"
    }
  ],
  "route": {
    "rules": [
      {
        "action": "sniff"
      },
      {
        "protocol": "dns",
        "action": "hijack-dns"
      },
      {
        "ip_is_private": true,
        "outbound": "direct"
      },
      {
        "rule_set": ["geosite-cn", "geoip-cn"],
        "outbound": "direct"
      }
    ],
    "rule_set": [
      {
        "tag": "geosite-cn",
        "type": "remote",
        "format": "binary",
        "url": "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-cn.srs",
        "download_detour": "proxy",
        "update_interval": "7d"
      },
      {
        "tag": "geoip-cn",
        "type": "remote",
        "format": "binary",
        "url": "https://raw.githubusercontent.com/SagerNet/sing-geoip/rule-set/geoip-cn.srs",
        "download_detour": "proxy",
        "update_interval": "7d"
      }
    ],
    "final": "proxy",
    "auto_detect_interface": true
  },
  "experimental": {
    "cache_file": {
      "enabled": true,
      "path": "cache.db",
      "store_fakeip": true
    },
    "clash_api": {
      "external_controller": "127.0.0.1:9090",
      "secret": "change-this-secret"
    }
  }
}
```

> **版本注意（1.12+ 补充）**：如果你已经升级到 sing-box 1.12 及以上版本，`dns.servers` 中的传统 `address` 写法正逐步向显式 `type` 字段（如 `"type": "https"`, `"server": "1.1.1.1"`）以及 `route.default_domain_resolver` 演进；而 `dns.rules` 中的 `"outbound": "any"` 在 1.12 里也已被 `default_domain_resolver` 取代。升级 1.12 之前，务必用下面这条命令做一次无损预检。

### 必用的三个 CLI 运维命令

哪怕你平时习惯用图形界面，也强烈建议记住这三个命令行工具，能帮你省下大量瞎猜的时间：

```bash
# 1. 语法校验与废弃字段扫描（启动前必跑）
sing-box check -c config.json

# 2. 自动格式化 JSON，顺手揪出多写或漏写的逗号
sing-box format -c config.json -w

# 3. 实时测试某条配置能不能正常拉起（不写入守护进程）
sing-box run -c config.json
```

`sing-box check` 非常诚实，哪一行括号没闭合、哪个字段在当前版本已被弃用、哪条规则引用了不存在的 `rule_set` 标签，都会精确到行号报出来。把它养成习惯，基本告别“点启动没反应”的玄学时刻。

---

## 4. 协议支持与链式代理（Detour）实战

sing-box 在协议覆盖上几乎做到了“全栈通吃”：

- **经典与抗探测 TCP 隧道**：VLESS（含 XTLS-RPRX-Vision、Reality）、VMess、Trojan、Shadowsocks（完整支持 SS2022）、AnyTLS、ShadowTLS v2/v3。
- **新一代 QUIC / UDP 隧道**：Hysteria、Hysteria2、TUIC v5。在晚高峰跨国线路丢包率飙到 5%–15% 的场景下，Hysteria2 靠暴力发包和 Brutal 拥塞控制，往往能把原本跑不动的线路拉回流畅观看 4K 的水平。
- **组网与系统集成**：WireGuard（1.11+ 移至 `endpoints`）、Tailscale 端点、SSH、Tor、SOCKS/HTTP。

### 用 `detour` 实现“机场中转 + 干净落地”双跳

现在很多 AI 平台（ChatGPT、Claude）、银行或者流媒体对公共机场的机房 IP 风控越来越严。最稳的工程方案不是到处找冷门机场，而是**前置用机场的优质 IEPL/IPLC 专线做中转，后置用自己买的家宽/住宅代理或小众干净 VPS 做落地**。

在 sing-box 里实现双跳不需要任何插件，只需要在落地节点里加一行 `"detour": "前置节点或策略组标签"`：

```json
{
  "outbounds": [
    {
      "type": "socks",
      "tag": "us-residential-exit",
      "server": "203.0.113.10",
      "server_port": 1080,
      "username": "user",
      "password": "password",
      "detour": "proxy"
    }
  ]
}
```

这条配置的意思很直白：当路由规则把 OpenAI 或 Claude 的流量指给 `us-residential-exit` 时，sing-box 不会直接从你家宽带去连 `203.0.113.10`（直连住宅代理往往延迟高、丢包重甚至根本连不上），而是先把数据包塞进 `proxy`（机场的专线节点），通过机场的稳定链路到达海外后再转交给住宅出口。这样你同时拿到了**专线的低延迟**和**住宅 IP 的高纯净度**。

---

## 5. `.srs` 二进制规则集与 DNS 防泄露细节

### 5.1 自己编译和维护 `.srs` 规则集

远程拉取 SagerNet 维护的 `geosite-cn.srs` 和 `geoip-cn.srs` 能覆盖 95% 的日常分流。但如果你有一份公司内网域名清单、或者想把特定游戏/AI 域名单独抽出来管理，完全可以自己写一份源规则 JSON（`my-rules.json`），再用 sing-box 编译成二进制 `.srs`：

```json
{
  "version": 3,
  "rules": [
    {
      "domain_suffix": [
        "openai.com",
        "chatgpt.com",
        "oaistatic.com",
        "oaiusercontent.com",
        "anthropic.com",
        "claude.ai"
      ]
    }
  ]
}
```

执行编译命令：

```bash
sing-box rule-set compile --output my-ai.srs my-rules.json
```

编译后的 `.srs` 体积只有几百字节，在配置里用 `"type": "local", "format": "binary", "path": "./my-ai.srs"` 引用即可。如果哪天你想看别人发给你的 `.srs` 里面到底塞了什么规则，用 `sing-box rule-set decompile my-ai.srs` 就能一键还原成明文 JSON，透明度拉满。

### 5.2 FakeIP 与真实 IP（Redir-Host）怎么选？

在 TUN 模式下，DNS 解析通常有两条路：

- **开启 FakeIP**：应用查 `google.com` 时，sing-box 不等远端回包，瞬间扔回一个保留段里的假 IP（如 `198.18.0.12`），等应用真正向这个假 IP 发 TCP/UDP 包时，sing-box 查本地映射表还原出 `google.com` 再交给海外节点解析。好处是**首包延迟极低，且彻底杜绝本地 DNS 泄露**；缺点是像 `ping`、`nslookup` 看到的都是 `198.18.x.x`，部分对真实 IP 有强校验的软件（如某些局域网联机游戏、企业 VPN 客户端或旧版 BT 下载器）会水土不服。
- **关闭 FakeIP（纯分流 DNS）**：所有域名都走真实解析，通过 `dns.rules` 严格区分国内外 DNS，再依赖 `route.rules` 最顶层的 `sniff` 嗅探 TLS SNI 来确保分流准确。兼容性最好，但海外域名首次解析会多一轮远程 DNS 往返。

**实用建议**：手机（iOS/Android）和日常刷网页、用 AI 的电脑，开启 FakeIP 体验最丝滑，但记得在 `dns.rules` 里把国内域名（`geosite-cn`）和内网域名排在 `fakeip` 规则之前，让国内 App 永远拿到真实国内 CDN IP；如果你是重度 Docker/K8s 开发者或常玩 P2P 联机游戏，关掉 FakeIP 走纯分流 DNS 会少掉很多莫名其妙的排查。

---

## 6. 全平台客户端矩阵与真实踩坑点

sing-box 社区把官方图形客户端统称为“SF 系列”，第三方生态也很活跃。选客户端之前，先把各平台的特性摸清楚：

| 操作系统 | 推荐客户端 | 特点与获取渠道 | 平台专属注意项 |
| :--- | :--- | :--- | :--- |
| **iOS / iPadOS / tvOS** | **sing-box VT (SFI / SFT)** | 官方免费开源，需非国区 App Store 下载 | 严守 50MB 内存红线；`tun.stack` 必须用 `system`；支持 iCloud 同步配置 |
| **macOS** | **sing-box (SFM)** | App Store 版或 GitHub 独立 `.dmg` 版 | 两个版本权限差异极大，下文单独展开 |
| **Android** | **sing-box (SFA)** / **NekoBox** / **Hiddify** | GitHub Releases / Google Play / F-Droid | SFA 只认原生 sing-box JSON；普通机场订阅用户用 NekoBox 或 Hiddify 更省心 |
| **Windows / Linux** | **V2RayN** / **GUI.for.SingBox** / **Hiddify** | GitHub Releases | V2RayN 可按协议自动在 Xray 和 sing-box 间调度；GUI.for.SingBox 适合想深度控管 JSON 的玩家 |
| **OpenWrt 软路由** | **HomeProxy** / **PassWall2** | OpenWrt 官方源或第三方编译 | HomeProxy 专为 sing-box 打造，配合 `.srs` 规则集对 128MB 内存路由器极其友好 |

### macOS 上 SFM 的“App Store 版”与“GitHub 独立版”之争

很多人装完 macOS 版的 SFM 后发现，按进程名分流（`process_name`）死活不生效，或者本地局域网互通异常。这大概率是因为你装了 App Store 版。

受苹果沙盒策略限制，**App Store 版 SFM** 只能作为普通 App Proxy / 受限 Network Extension 运行，拿不到完整的系统进程信息；而从 GitHub Releases 下载的 **独立 `.dmg` 版** 可以安装 **System Extension（系统扩展）**，具备完整的系统级 TUN 路由、进程识别和精细控制能力。如果你平时在 Mac 上写代码、跑终端、开 Docker，**强烈建议直接装 GitHub 独立版**，把 App Store 版留给只求省事的轻度用户。

### Windows 端别硬啃命令行

Windows 用户如果不需要把 sing-box 注册成后台 Windows Service，完全没必要手动维护一大坨 JSON。日常最顺手的方案是直接装 **V2RayN**（详见 [V2RayN 多内核调度指南](/clients/v2rayn/)）：把机场通用订阅导进去，开启 TUN 模式后 V2RayN 会自动调用内置的 sing-box 内核接管全机流量，Hysteria2 和 VLESS Reality 全都能直接跑，还不用操心 1.11/1.12 的语法迁移。如果你本身就是冲着 sing-box 的统一配置和完整规则控制来的，再选 **GUI.for.SingBox**。

### OpenWrt 软路由与 Linux 透明代理落地要点

把 sing-box 部署到家用 OpenWrt 软路由或者内网 Linux 网关上，是很多折腾党的终极形态：家里手机、平板、Apple TV、游戏机连上 Wi-Fi 就能按规则分流，不需要每台设备单独装客户端、导订阅。

在路由器环境里，最容易踩坑的地方在于 **TUN 模式与 TProxy 模式的取舍**，以及 **开机断网死锁**：

1. **TUN 与 TProxy 怎么选**：
   - **TUN 模式**配置最简单，配合 OpenWrt 的 **HomeProxy** 插件几乎点几下就能通，适合 x86 软路由或者 ARMv8 四核以上（如 R4S、R5S、红米 AX6000 刷机）的设备。它的代价是数据包需要在内核态和用户态之间多做一次拷贝，跑满千兆宽带时 CPU 占用会比 TProxy 高一截。
   - **TProxy（透明代理）**配合 Linux 内核的 `nftables`（OpenWrt 22.03+ 默认已是 firewall4/nftables，不再是老旧的 iptables），TCP 和 UDP 都能零拷贝转发，性能上限更高。但配置门槛高，防火墙规则写错一行就容易导致回环断网，新手建议先用 HomeProxy 的默认 TUN 方案跑稳再折腾。
2. **防范重启后的规则集拉取死锁**：
   - 很多人在路由器上把远程 `.srs` 规则集的 `download_detour` 设为 `proxy`，结果路由器断电重启后，sing-box 启动时必须先下载规则集，而此时代理隧道还没建起来，或者 DNS 还没就绪，整个代理服务就卡死在启动阶段。
   - 解决方法有两个：一是务必开启 `experimental.cache_file` 并把 `path` 指向持久化分区（不要放在重启就清空的 `/tmp` 内存盘里，否则每次重启都得重新下）；二是如果路由器闪存空间够用（哪怕只剩 10MB），直接用 cron 定时脚本每周把 `geosite-cn.srs` 和 `geoip-cn.srs` 拉到本地 `/etc/sing-box/rules/` 目录，配置里改用 `"type": "local"` 引用，断网重启也能秒级拉起。
3. **Linux 服务器用 systemd 托管时的权限与重启策略**：
   - 在 Debian / Ubuntu 上跑 sing-box 守护进程，建议通过官方 apt 源或直接把二进制放到 `/usr/local/bin/sing-box`，systemd 单元文件里别忘了加上 `LimitNOFILE=infinity`（防止高并发连接时触发 Linux 默认 1024 的文件描述符上限导致 `too many open files`），以及 `Restart=on-failure`、`RestartSec=5s`。如果配置里用到了 TUN 入站，服务进程需要 `CAP_NET_ADMIN` 和 `CAP_NET_BIND_SERVICE` 权限，避免无脑全盘 root 裸奔。

---

## 7. 多业务精细分流与 Sub-Store 自动化工作流

光做到“国内直连、海外代理”只能算刚及格。真正在日常开发、办公和影音场景里用得顺手，通常需要把海外流量再切出三四条独立车道：

- **AI 工具独立车道（OpenAI / Claude / Gemini / Cursor）**：这类服务对 IP 地区和机房纯净度极其敏感，香港节点基本直接封杀，新加坡节点偶尔也会弹人机验证。在 sing-box 里应该单独建一个 `selector`（比如 `ai-group`），只放美国、日本或台湾的纯净节点（或者通过第 4 节讲的 `detour` 挂上住宅落地），再挂载对应的 `geosite-openai.srs` / `geosite-anthropic.srs` 规则集，把 AI 流量死死锁死在这个组里，平时主线路怎么切香港、新加坡都不影响你和 AI 对话。
- **流媒体解锁车道（Netflix / Disney+ / YouTube / TikTok）**：看剧讲究带宽足、解锁全、不跳区，单独建一个 `media-group`，规则里把流媒体规则集指过去。注意把 `YouTube` 和 `Netflix` 拆开看：YouTube 对 IP 纯净度要求低但吃带宽，优先走延迟低、倍率低的节点；Netflix 和 TikTok 则优先走解锁原生库的地区节点。
- **开发与大流量下载防封号规则**：国内开发者经常用 `git clone`、`docker pull`、`brew install` 或 `pip`，这些域名（如 `github.com`、`ghcr.io`、`registry-1.docker.io`）走代理能提速十倍；但如果你电脑上开了 qBittorrent、迅雷或 Steam 国区下载，**一定要把 BT/PT 流量和国内下载源强制走 `direct`**。一方面能省下大量昂贵的代理流量，另一方面几乎所有机场的审计规则都严禁 BT 版权下载，一旦漏进代理节点轻则限速、重则直接封停账号。

下面是一段可以直接嵌进 `route.rules` 里的多业务分流骨架示例（放在 `ip_is_private` 之后、`geosite-cn` 之前）：

```json
{
  "route": {
    "rules": [
      { "action": "sniff" },
      { "protocol": "dns", "action": "hijack-dns" },
      { "protocol": "bittorrent", "outbound": "direct" },
      { "ip_is_private": true, "outbound": "direct" },
      { "rule_set": ["geosite-openai", "geosite-anthropic"], "outbound": "ai-group" },
      { "rule_set": ["geosite-netflix", "geosite-disney"], "outbound": "media-group" },
      { "rule_set": ["geosite-cn", "geoip-cn"], "outbound": "direct" }
    ]
  }
}
```

### 用 Sub-Store 解决“机场不给 sing-box 订阅”和“版本不兼容”

很多玩家放弃官方 SFI/SFM/SFA，纯粹是因为机场后台没提供对应 1.11/1.12 语法的原生 JSON 订阅，每次机场更新节点 IP 或端口，自己手动去改 JSON 里的 `outbounds` 实在太折磨人。

最成熟的解法是引入 **Sub-Store**（开源订阅管理与转换工具，支持在本地电脑、VPS 或 Docker 里运行，完全掌握在自己手里，不需要把机场订阅明文交给来路不明的第三方公共转换网站，从根源杜绝节点泄露）：

1. **订阅聚合与节点清洗**：在 Sub-Store 里新建一个“单条订阅”或“组合订阅”，把你手头的主力机场和备用机场的通用订阅链接导进去。你可以用内置的正则过滤器一键踢掉“剩余流量”“官网地址”这类信息节点，也可以按地区正则（如 `香港|HK`、`日本|JP`、`美国|US`）或者倍率标签做筛选，避免无意中连上 5 倍流量的高倍率节点。
2. **模板注入（核心优势）**：你自己维护一份干净的 sing-box 1.11/1.12 骨架 JSON（里面写好你的 `dns`、`inbounds`、`route`、`.srs` 规则集以及 `ai-group` / `media-group` 占位符），交给 Sub-Store 的模板脚本。每次客户端刷新订阅时，Sub-Store 自动拉取机场最新节点，按地区塞进你的模板里，吐出一份 100% 匹配你当前内核版本的完整 JSON。
3. **版本升级零痛苦**：以后 sing-box 升到 1.13 甚至 2.0，你只需要改自己那一份骨架模板，家里所有 iPhone、Mac、安卓和软路由点一下“更新订阅”，全平台瞬间完成语法迁移，不用等机场慢悠悠适配。

---

## 8. 大版本升级迁移清单（避坑速查）

sing-box 用户最怕的不是配不出来，而是“昨晚手贱点了 App Store 自动更新，今天早上全断了”。下面把 `1.8 → 1.12` 之间最常引发崩溃的 4 处破坏性变更做成速查表，以后看日志报错直接对照改就行：

| 旧版本写法（1.8–1.10） | 新版本写法（1.11 / 1.12+） | 报错特征关键词 |
| :--- | :--- | :--- |
| `route.rules` 中直接写 `"geosite": ["cn"]` / `"geoip": ["cn"]` | 全部迁入 `route.rule_set` 引用 `.srs` 文件，规则里写 `"rule_set": ["geosite-cn"]` | `geosite is removed` / `unknown field geoip` |
| 在 `outbounds` 里声明 `type: "dns"` 和 `type: "block"` 并在路由里指向它们 | 删除这两个假出站，在 `route.rules` 直接写 `"action": "hijack-dns"` 和 `"action": "reject"` | `legacy special outbounds are deprecated/removed` |
| 在 `inbounds` 里写 `"sniff": true`、`sniff_override_destination: true` | 从入站移除，改为在 `route.rules` 最顶部加一条 `{ "action": "sniff" }` | `inbound fields sniff are deprecated` |
| 在 `outbounds` 里配置 `"type": "wireguard"` | 整体移入顶层 `"endpoints": [{ "type": "wireguard", ... }]` | `wireguard outbound is deprecated` |

**防断网铁律**：在 iOS（SFI）和 macOS（SFM）上，如果你用的是自托管的静态 JSON 文件而不是自动跟随内核版本更新的订阅链接，**先关掉自动更新**，或者在更新前留一份可用的备用客户端（比如 Shadowrocket 或 Clash Verge Rev）。大版本更新当天先在电脑端用 `sing-box check` 跑通新配置，再同步到手机。

---

## 9. 机场订阅与 sing-box 搭配实操（2026 六家实测榜单参考）

说回最现实的问题：买完机场之后，怎么顺畅地喂给 sing-box？

目前市面上机场对 sing-box 的支持分两类：
1. **后台原生提供 sing-box 订阅**（或兼容通用订阅 + Sub-Store 模板）：复制链接后可以直接导入 SFI/SFM/SFA，或者通过 Sub-Store 指定 `target=sing-box` 并绑定当前内核版本模板输出。
2. **只提供通用 Base64 与 Clash YAML 订阅**：这时如果在 Windows 用 V2RayN、安卓用 Hiddify/NekoBox，客户端会自动把通用订阅转译成 sing-box 内部配置，零手动成本；如果你要在官方 SFI/SFM 上跑，则建议搭配 Sub-Store 或机场自带的转换后端生成 JSON。

结合我们 2026 年持续跟踪实测的六家主力机场（完整横向参数与测速记录可先看 [品牌总览与排行](/brands/)），在不同使用习惯和预算下，它们与 sing-box 生态的搭配逻辑各有侧重：

1. **[光年梯](/reviews/guangnianti/)**（榜单第 1，优惠码 `GNT80`）：如果你是拿 sing-box 当全平台主力（比如 Mac 上跑 SFM、iPhone 挂 SFI、家里 OpenWrt 跑 HomeProxy），最看重的是晚高峰稳定性和低抖动。光年梯在线路冗余和协议支持上最扎实，配合 sing-box 的 `urltest` 自动测速组和 `.srs` 分流，日常开全天 TUN 基本感觉不到切节点的波动，适合把它放在 `proxy` 主力组里兜底。
2. **[极连云](/reviews/jilianyun/)**（榜单第 2，优惠码 `JLY888`）：套餐档位跨度最大，既有大流量月付也有不限时按量包。对于在 sing-box 里配置了多条规则分流的用户来说，极连云很适合两种用法：主力重度流量（看 4K、拉 Docker 镜像、同步海外备份）直接选它的大流量档；或者买一个不限时套餐，在 sing-box 的 `outbounds` 里挂成常驻备用组，主线路万一波动时无缝切换。
3. **[快狸](/reviews/kuaili/)**（榜单第 3，优惠码 `kl888`）：主打 15 元起步的灵活月付和 35 元/250G 灵狸档，不逼着绑年付。如果你刚折腾 sing-box 配置、想先在 SFI/SFA 或 GUI.for.SingBox 上跑通一套稳定的远程订阅和规则集，拿快狸的低门槛月付试错成本最低，日常主力用也完全够格。
4. **[速界](/reviews/sujie/)**（榜单第 4，优惠码 `sujie888`）：15 元起步、月付阶梯规整，整体走务实均衡路线。对同时维护电脑端 V2RayN（调用 sing-box 内核）和手机端客户端的通勤/办公用户来说，速界在节点清晰度和日常解锁上的表现很省心，不用频繁手动修规则。
5. **[边缘节点](/reviews/bianyuan/)**（榜单第 5，优惠码 `xk808`）：25 元/100G 极简单档，没有眼花缭乱的套餐套路。非常适合在 sing-box 里做“第二路备份出站”——把它的节点写进同一个 `selector` 或做成独立的备用组，哪怕主机场临时维护，切一下出站就能继续干活。
6. **[可信云](/reviews/kexinyun/)**（榜单第 6，优惠码 `kxy80`）：月付配额慷慨、单价低至 0.16 元/GB 起。如果你在路由器上跑 sing-box / HomeProxy 给全家设备分流，或者平时下载大文件、拉取海外代码仓库和模型权重比较费流量，用可信云扛大流量下载、配合 sing-box 的分流规则把敏感 AI/流媒体请求分给精选节点，综合性价比非常划算。

使用优惠码时，记得在对应机场结算页填入上文标注的专属码（如光年梯 `GNT80`、极连云 `JLY888`、快狸 `kl888`、速界 `sujie888`、边缘节点 `xk808`、可信云 `kxy80`），再把订阅链接导入你的客户端或 Sub-Store 模板即可。

---

## 10. 性能调优与深度排障思路（工程师压箱底经验）

把 sing-box 跑通只是第一步，真想让它常年稳定挂在电脑、手机或软路由上不掉链子，下面这四项调优和排障手法能帮你省掉大半折腾时间：

### 10.1 Multiplex（多路复用）别盲目全局打开

很多教程为了显得高级，会教你在每个节点里加上 `"multiplex": { "enabled": true, "protocol": "smux" }`。实际跑起来你会发现，开着多路复用经常出现“网页刚打开还挺快，看视频或者下载大文件突然卡死几秒”的现象。

原因很工程：第一，像 **VLESS XTLS-RPRX-Vision** 和 **Hysteria2 / TUIC** 本身在传输层就已经处理好了复用或拥塞控制，再叠一层软件级 Multiplex 不仅纯属画蛇添足，还容易引发著名的 **TCP-over-TCP 队头阻塞**——底层一个包丢了，整条复用管道里所有的并发请求全部跟着卡住；第二，不少商业机场服务端并没有开启对应的 `smux`/`yamux` 或 `padding` 兼容，客户端单方面强开会导致握手直接被拒。**结论很明确**：只在自建高延迟、纯短连接居多的传统 VMess/Shadowsocks 节点上按需测试开启，日常连商业机场直接保持关闭最稳。

### 10.2 TUN 网卡的 MTU 怎么定才不“半通不通”

如果你遇到过一种极度诡异的现象——能正常 ping 通外网，打开几 KB 的小网页秒开，但一打开图片多的网站、拉取 Git 仓库或者上传文件就卡住转圈，八成是 **MTU（最大传输单元）分片黑洞** 惹的祸。

我们在第 3 节骨架里把桌面端 TUN 的 MTU 写成了 `9000`（巨型帧，减少本地内核态与用户态切换开销），这在绝大多数物理宽带环境下的本地虚拟网卡上是没问题的，因为数据包进了代理隧道后会由出口 TCP 栈重新分段。但在部分移动 4G/5G 网络、套了 WireGuard 底层隧道或者校园网/企业网 PPPoE 嵌套环境下，过大的 MTU 容易触发路径 MTU 发现（PMTUD）失败。一旦遇到“小包通、大包卡”，立刻把 `inbounds.tun.mtu` 降回保守值 **`1500`**（如果是嵌套 WireGuard 或蜂窝网络异常，甚至可以试 **`1280`** 或 **`1400`**），重启内核再测，往往立竿见影。

### 10.3 善用 Clash API Web 面板做“可视化抓包”

很多人排障全靠肉眼硬啃终端滚动日志，其实打开第 2.6 节提到的 `clash_api` 后，用浏览器访问 **Zashboard** 或 **Metacubexd**（指向 `http://127.0.0.1:9090` 并填好 `secret`），你就拥有了一套实时的流量透视仪：

- **查分流有没有串台**：点进「连接（Connections）」标签页，在搜索框里输入正在访问的域名（比如 `chatgpt.com` 或 `taobao.com`），一眼就能看到这条连接实际命中了哪条 `Rule`、走了哪个 `Chain`（出站链）以及实时上下行字节数。如果发现 `taobao.com` 竟然走了海外代理组，说明你的 `geosite-cn.srs` 没加载成功，或者 DNS 规则顺序写反了。
- **查内存泄露与连接堆积**：在面板首页盯着实时内存占用和活跃连接数。正常轻度使用下，sing-box 的活跃连接数一般在几十到两百之间，内存稳定在 20MB–45MB 左右；如果闲置时连接数飙到上千、内存一路狂涨不回落，通常是局域网里某台设备（比如电视盒子或监控摄像头）在疯狂重试某个被 `reject` 的域名，按连接列表里的源 IP 顺藤摸瓜就能揪出来。

### 10.4 什么时候该抓 `debug` 日志看真实握手

当 Web 面板也看不出端倪（比如连接刚建立就瞬间断开、零字节回包），就把 `log.level` 临时改成 `debug`，只触发一次目标请求，重点盯三类日志关键字：

1. **`dns: exchanged ...`**：核对目标域名到底被送去了哪个 DNS 服务器，解析出来的 IP 是不是合理的国内/海外地址或 FakeIP。
2. **`router: match ... => ...`**：核对最终命中的规则序号和出站标签，排除“以为进了某条规则，其实被前面另一条截胡”的情况。
3. **`outbound/...: EOF` 或 `i/o timeout` 或 `tls: bad certificate`**：这三类报错说明路由和 DNS 都没问题，故障出在代理隧道本身——要么是本地系统时间偏差超过 90 秒导致 VLESS/VMess/TLS 校验失败，要么是节点端口被运营商墙掉或机场临时维护，切个备用节点一试便知。

---

## 11. 一线高频故障排障手册

最后把实际运维和社群反馈里出现频率最高的 6 个故障收口整理一下，遇到问题按顺序排查，基本都能在 5 分钟内定位。

### 故障 1：SFI / SFA / SFM 导入订阅直接报 `invalid character`
- **原因**：99% 是把 Clash YAML 链接或者 Base64 通用订阅直接塞进了只认 sing-box JSON 的官方客户端。
- **解决**：先用浏览器打开你的订阅链接（或者在终端 `curl -sL "订阅URL" | head -c 200`）看开头字符。合法的 sing-box 配置必须以 `{` 开头；如果看到 `port:` 或 `proxies:`，那是 Clash YAML；如果是一长串乱码字母数字，那是 Base64。去机场后台换 sing-box 专用链接，或者经由 Sub-Store / Hiddify / V2RayN 转换。

### 故障 2：更新客户端后直接报错无法启动
- **原因**：触发了大版本废弃字段清理（详见第 8 节迁移表）。
- **解决**：打开客户端日志，搜索 `deprecated`、`removed` 或 `unknown field`。如果是自己维护的本地 JSON，直接对照报错行修正；如果是机场远程 sing-box 订阅，先切回上一个稳定版本的客户端，同时联系机场或更换支持 1.11/1.12 语法的 Sub-Store 模板。

### 故障 3：开启 TUN 后国内网站变慢、视频定位飘到海外
- **原因**：DNS 分流没拦住，国内域名被送去了海外 DNS（比如 `1.1.1.1`），拿回了海外 CDN IP；或者 `route.rules` 顶部漏了 `action: hijack-dns`。
- **解决**：确认 `route.rules` 前两条依次是 `sniff` 和 `protocol: "dns" -> hijack-dns`；确认 `dns.rules` 里 `geosite-cn` 排在 `fakeip` 或默认远端 DNS 之前，且 `detour` 指向 `direct`。改完后用 `nslookup www.baidu.com` 或在浏览器看网络面板里的 Remote Address，确认返回的是国内运营商 IP。

### 故障 4：iOS 上 SFI 连接几秒后自动断开，通知栏 VPN 图标消失
- **原因**：iOS 对 VPN 扩展进程（Network Extension）卡死了 **50MB 内存硬上限**，只要瞬间峰值超过 50MB，系统会毫不留情地直接杀进程（OOM）。
- **解决**：检查 `tun.stack` 是否误设成了 `gvisor`（立刻改为 `system`）；检查 `rule_set` 里有没有挂载动辄几万条规则的巨型去广告库（删掉或换成精简版）；检查节点数量是不是高达几百个且开启了高频 `urltest`（适当拉长 `interval` 到 `5m` 以上，或精简订阅节点）。

### 故障 5：Hysteria2 / TUIC 节点在 Wi-Fi 下飞快，切到 4G/5G 或晚高峰反而断流
- **原因**：部分宽带运营商或移动基站对大流量 UDP 实施了激进的 QoS 限速甚至阶段性丢包（UDP 阻断）。
- **解决**：在 Hysteria2 节点配置里合理设置 `up_mbps` 和 `down_mbps`（别盲目填 `1000`，按实际宽带带宽的 70%–80% 填，避免发包过猛触发运营商限速）；同时在 `selector` 里常备 VLESS Reality 或 Trojan 这类基于 TCP/TLS 的节点，UDP 一旦被限速立刻切过去。

### 故障 6：开了 TUN 后，局域网里的 NAS、路由器后台或打印机连不上了
- **原因**：私有 IP 段没有放行直连，或者系统路由表把局域网网段也吸进了虚拟网卡。
- **解决**：在 `route.rules` 靠前位置加上 `{ "ip_is_private": true, "outbound": "direct" }`；如果开启了 `strict_route: true` 仍无法访问内网设备，在 `inbounds` 的 `tun` 配置里显式增加 `route_exclude_address`（把 `192.168.0.0/16`、`10.0.0.0/8`、`172.16.0.0/12` 排除出 TUN 接管范围），再重启内核即可恢复内网互通。
