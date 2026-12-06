---
title: "DNS 异常、污染与 FakeIP 冲突修复指南"
description: "深度解析代理环境下的 DNS_PROBE_FINISHED_NXDOMAIN、DNS 污染、DNS 泄漏与 FakeIP（198.18.0.x）缓存残留冲突，涵盖 nslookup/dig 实战排查、Mihomo/sing-box 三层健康配置、fake-ip-filter 模板与全平台修复。"
section: "help"
categoryLabel: "故障诊断"
contentType: "故障解决"
directAnswer: "代理场景下的 DNS 故障主要集中在四类问题：非正常关闭代理后系统仍缓存着 FakeIP（198.18.0.x）导致全网或部分网站打不开、浏览器内置安全 DNS（DoH）绕过客户端分流引发污染或 CDN 绕路、企业内网/校园网/游戏域名被 FakeIP 接管导致认证或联机失败、以及客户端缺少纯 IP 的 default-nameserver 导致 DNS 死锁。先刷新系统与浏览器 DNS 缓存，再核对 FakeIP 白名单与浏览器 DoH 即可根治。"
keywords:
  - "DNS 污染"
  - "FakeIP 冲突"
  - "198.18.0.1"
  - "DNS_PROBE_FINISHED_NXDOMAIN"
  - "DNS 泄漏"
  - "fake-ip-filter"
  - "DoH 冲突"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "19 分钟"
manualCode: "ERR-05"
featured: true
order: 45
draft: false
schemaType: "HowTo"
faqs:
  - q: "为什么关闭代理后，ping 网站返回的是 198.18.0.x 且网页全部打不开？"
    a: "198.18.0.0/15 是 Mihomo、sing-box 等内核在 FakeIP 模式下借用的保留虚拟网段。你在开启 TUN + FakeIP 时访问过的域名会被操作系统和浏览器短暂缓存为 198.18.x.x；如果代理异常退出，虚拟网卡消失了，但系统依然往 198.18.x.x 发包，自然全网不通。执行刷新 DNS 缓存（Windows 用 ipconfig /flushdns）并清理浏览器 host 缓存即可秒修。"
  - q: "FakeIP 模式和 Redir-Host 模式到底该怎么选？"
    a: "95% 的日常用户首选 FakeIP：它省去了本地真实 DNS 解析往返，彻底规避国内网络下的 DNS 污染，并把原始域名直接交给远端节点解析以获得最佳海外 CDN 调度。只有在内网域控极复杂、某些反作弊游戏强校验真实 IP、或者你需要用 Wireshark 看真实目标 IP 抓包且配 fake-ip-filter 太麻烦时，才切回 Redir-Host。"
  - q: "浏览器里的“使用安全 DNS（DoH）”应该开还是关？"
    a: "使用代理客户端（尤其是 TUN + FakeIP 模式）时，强烈建议关闭浏览器内置 DoH。浏览器自己发起 DoH 会绕过客户端的本地 DNS 接管，代理内核收到的连接里只剩目标 IP 而没有域名，结果所有基于域名的分流规则瞬间失效，还极易引发 CDN 绕路和 DNS 泄漏。"
  - q: "怎么判断自己到底有没有发生 DNS 泄漏？"
    a: "在开启代理的状态下，用浏览器打开 browserleaks.com/dns 或 dnsleaktest.com（选 Extended test）。如果结果列表里大量出现你所在省份的国内运营商 DNS（电信/联通/移动本地递归节点），说明海外域名解析走漏到了本地直连通道，需要重点排查浏览器 DoH 和客户端的 DNS 分流策略。"
  - q: "为什么开启代理后，Windows 右下角网络图标变成小地球提示“无 Internet 访问”，但其实能上网？"
    a: "Windows 会定期请求 msftconnecttest.com 和 msftncsi.com 来判断有没有连上互联网。如果这两个域名被 FakeIP 接管或者被规则分流异常，NCSI 探测失败，系统就会误报“无 Internet”。把 +.msftconnecttest.com 和 +.msftncsi.com 加进 fake-ip-filter 就能立刻消掉小地球。"
sources:
  - label: "Mihomo (Clash.Meta) DNS 与 FakeIP 配置文档"
    type: "官方资料"
    note: "定义 enhanced-mode、fake-ip-range、fake-ip-filter、proxy-server-nameserver 与 nameserver-policy 行为"
  - label: "RFC 2544 / RFC 6890 保留地址段规范"
    type: "官方资料"
    note: "说明 198.18.0.0/15 作为基准测试保留网段被代理内核 FakeIP 机制借用的技术背景"
  - label: "TiziHelp DNS 污染与 FakeIP 冲突排查实录"
    type: "本站独立测试"
    note: "涵盖 Windows/macOS/Linux 缓存残留、企业内网域解析失败、网卡 DNS 写死与浏览器 DoH 干扰验证"
relatedUrls:
  - title: "TUN 模式原理、开启方法与常见故障排查"
    url: "/help/tun/"
  - title: "节点连接失败排查指南"
    url: "/help/connection/"
  - title: "节点延迟过高与丢包优化指南"
    url: "/help/latency/"
  - title: "系统代理原理、与 TUN 模式区别及断网修复"
    url: "/help/system-proxy/"
targetUrl: "/help/dns/"
---

在所有代理排错工单里，DNS 问题是最让人抓狂的一类：节点测速全是绿色的 50ms，物理宽带也完全正常，可浏览器就是给你甩一张 `DNS_PROBE_FINISHED_NXDOMAIN`；或者明明已经关掉了代理，结果连百度都打不开，一 `ping` 全是莫名其妙的 `198.18.0.x`；又或者一开代理，公司内网 OA、路由器后台、NAS 全挂了。

其实只要把 DNS 的流向理顺，这些问题全都能用几条命令和一段干净的配置彻底根治。

---

## 一、症状速查表：一眼看穿是哪一种 DNS 病

| 典型现象 | 对应根因 |
| :--- | :--- |
| 浏览器报错 `DNS_PROBE_FINISHED_NXDOMAIN` 或 `ERR_NAME_NOT_RESOLVED` | 本地 DNS 无响应、上游 DoH 不可达、`default-nameserver` 死锁，或网卡残留了死 DNS |
| **关闭代理后**部分或全部网站打不开，`ping` 返回 `198.18.0.x` | **FakeIP 缓存残留**（代理异常退出后系统/浏览器还记着虚拟 IP） |
| **开启代理后**，公司内网 OA、校园网登录页、路由器后台（如 `miwifi.com`）打不开 | 内网/本地域名被 FakeIP 接管，未加入 `fake-ip-filter` 或未配置内网 DNS 分流 |
| Windows 右下角变成小地球显示“无 Internet”，但网页实际能打开 | Windows NCSI 连通性检测域名被 FakeIP 干扰 |
| 国内网站变慢、国内视频加载到海外 CDN，或海外网站提示地区受限 | DNS 分流错乱或发生 **DNS 泄漏** |
| 只有 Chrome / Edge 异常或客户端连接面板里只看到纯 IP 看不到域名 | 浏览器内置 **安全 DNS（DoH）** 绕过了代理客户端 |

---

## 二、命令行深度排查流（3 分钟抓出真凶）

别猜，直接在终端跑这四组命令，把系统当前 DNS 状态扒个底朝天。

### 第一步：查系统当前到底在用谁做 DNS

- **Windows（PowerShell / CMD）**：
  ```powershell
  ipconfig /all | findstr /i "DNS"
  ```
- **macOS（终端）**：
  ```bash
  scutil --dns | head -n 45
  ```
- **Linux（systemd-resolved）**：
  ```bash
  resolvectl status
  # 或直接看
  cat /etc/resolv.conf
  ```

**重点盯防对象**：如果你已经**关闭了代理客户端**，上面输出里却依然赫然挂着 `127.0.0.1`、`198.18.0.2` 或某个不可达的虚拟网卡地址，说明代理崩溃退出时没来得及还原网卡 DNS！直接跳到下方「第五节：还原网卡 DNS」。

### 第二步：用 `nslookup` / `dig` 做三重对照

挑一个出问题的域名（比如 `www.baidu.com` 或 `github.com`），分别用“系统默认 DNS”和“指定公共 DNS”各查一次：

```powershell
# Windows PowerShell
nslookup www.baidu.com
nslookup www.baidu.com 223.5.5.5
```

```bash
# macOS / Linux
dig www.baidu.com +short
dig @223.5.5.5 www.baidu.com +short
```

**怎么读结果**：
1. **默认查询返回 `198.18.x.x`**：
   - 如果此时你**开着** TUN + FakeIP，这是完全正常的预期行为，不是中毒；
   - 如果此时你**关着**代理，这就是 100% 的 **FakeIP 缓存残留**，清掉缓存立刻恢复。
2. **默认查询超时（`DNS request timed out`）或 `NXDOMAIN`，而 `@223.5.5.5` 秒出正常 IP**：
   说明你本机网卡配置的默认 DNS（或客户端内置 DNS 服务）挂了。
3. **明文查询海外域名（如 `nslookup www.google.com 8.8.8.8`）返回诡异的 Facebook/Twitter IP 或随机黑洞 IP**：
   这是典型的 **UDP 53 端口明文 DNS 污染**。说明跨境明文 DNS 根本靠不住，必须依靠代理客户端内部的加密 DNS（DoH/DoT）与 FakeIP 远端解析。

### 第三步：查浏览器是不是在偷偷走内置 DoH

打开代理客户端的「连接（Connections）」实时列表，同时在浏览器里刷新一次 `https://www.youtube.com` 或 `https://github.com`。

- **健康状态**：连接列表里清楚地显示目标主机是**域名**（如 `www.youtube.com:443`）。
- **异常状态**：连接列表里冒出一堆**纯 IP 地址**（如 `142.250.xxx.xxx:443`）且后面命中了 `MATCH` 甚至 `DIRECT` 规则！这几乎 100% 说明你的浏览器开启了内置安全 DNS（DoH），绕开了代理客户端的 DNS 劫持。

---

## 三、核心配置实战：一套零污染、零泄漏的健康 DNS 写法

很多人的 DNS 故障不是电脑坏了，而是配置文件里的 `dns:` 段写得互相打架。先记住 FakeIP 的工作原理：

> 开启 FakeIP 后，本地应用问“google.com 的 IP 是多少”，代理内核根本不去问外部 DNS，而是**瞬间编一个 `198.18.x.x` 的假 IP 塞给应用**，并在内存里记下“198.18.0.15 = google.com”。等应用往 `198.18.0.15` 发包时，包进了 TUN 虚拟网卡，内核查小本本还原出 `google.com`，匹配规则走代理，**把原始域名原封不动交给海外节点去解析**。

好处是显而易见的：**零本地解析延迟、绝对不怕本地 DNS 污染、海外 CDN 永远就近跟着节点走。**

下面是一套经过长期生产验证的 **Mihomo（Clash.Meta）三层健康 DNS 模板**，你可以直接用来对照检查自己的配置或写进全局覆写（Global Merge）：

```yaml
dns:
  enable: true
  ipv6: false
  listen: 0.0.0.0:1053
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  # 严格遵守路由规则进行 DNS 分流，防止海外域名泄漏给国内 DNS
  respect-rules: true

  # 第一层：引导解析器（只负责解析下面 DoH/DoT 的域名，必须填纯 IP！）
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29

  # 第二层：专门解析机场节点服务器的域名，防止与代理形成死循环
  proxy-server-nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query

  # 第三层：主解析器（国内加密 DoH，负责直连/国内域名，保证国内 CDN 就近高速）
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query

  # 第四层（可选）：需要真实 IP 解析海外域名或配合 respect-rules 走代理查询的海外 DoH
  # proxy-server-nameserver 与 nameserver 配合 fake-ip 已足够干净；
  # 若切到 redir-host 模式，务必配置可靠的 fallback 或 nameserver-policy

  # 企业/校园内网精准分流（按需替换为你的内网域名和内网 DNS IP）
  nameserver-policy:
    "geosite:cn,private":
      - https://dns.alidns.com/dns-query
      - https://doh.pub/dns-query
    # "+.corp.yourcompany.com": 10.0.0.53

  # 必配白名单：下列域名必须返回真实 IP，绝不走 FakeIP！
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "*.arpa"
    - "*.localhost"
    - "time.*.com"
    - "time.*.gov"
    - "time.*.edu.cn"
    - "ntp.*.com"
    - "+.pool.ntp.org"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    - "localhost.ptlogin2.qq.com"
    - "localhost.sec.qq.com"
    - "+.srv.nintendo.net"
    - "+.stun.playstation.net"
    - "xbox.*.microsoft.com"
    - "+.xboxlive.com"
    - "stun.*.*"
    - "stun.*.*.*"
    - "+.miwifi.com"
    - "router.asus.com"
    # - "+.corp.yourcompany.com"  # 替换成你的公司内网域名后缀
```

**三个死都不能踩的配置红线**：
1. `default-nameserver` 里**绝对只能填纯 IP**（如 `223.5.5.5`）。如果填了 `https://dns.alidns.com/dns-query`，内核会陷入“想解析 `dns.alidns.com` 就得先用 `dns.alidns.com`”的鸡生蛋死锁，启动直接全网失联。
2. 不要把国内 DNS（`223.5.5.5`）和海外 DNS（`8.8.8.8` / `1.1.1.1`）一股脑全塞进同一个 `nameserver:` 列表里！Mihomo 默认会对 `nameserver` 列表并发竞速，谁回得快用谁——结果就是国内网站偶尔被海外 DNS 解析到国外 CDN，海外域名偶尔被国内 DNS 抢答污染，体验随机抽风。
3. 公司/校园内网域名如果打不开，一定要**同时做两件事**：把内网后缀加进 `fake-ip-filter`，并且在 `nameserver-policy` 里把它指回公司内网的 DNS 服务器（比如 `10.0.0.53`），否则外网公共 DNS 根本查不到你们公司的内网私有记录！

---

## 四、真实内核日志逐行解码

打开客户端日志，这四条 DNS 报错基本囊括了 90% 的实战案例：

### 1. `dns resolve failed: lookup dns.alidns.com: i/o timeout`

**解码**：`default-nameserver` 不可达，或者本地网络拦截了 UDP 53 端口去 `223.5.5.5`。
**怎么修**：在终端试 `nslookup dns.alidns.com 223.5.5.5` 和 `119.29.29.29`；如果公司内网只允许走公司自己的内网 DNS，把 `default-nameserver` 改成 `system`（Mihomo 支持）或公司内网 DNS IP。

### 2. `dial DIRECT 198.18.0.22:443 error: dial tcp 198.18.0.22:443: i/o timeout`

**解码**：一个走 `DIRECT`（直连）的请求竟然拿到了 `198.18.x.x` 这种 FakeIP，或者一个应用缓存了旧的 FakeIP 直接往外拨号。
**怎么修**：把对应域名加进 `fake-ip-filter`，或者检查是不是开了系统代理的同时又开了 FakeIP 缓存残留；清掉系统和浏览器 DNS 缓存再试。

### 3. `parse config error: dns: default-nameserver must be IP`

**解码**：你在 `default-nameserver` 里填了域名或 DoH 链接，内核直接拒绝启动。改成纯 IP `223.5.5.5` 和 `119.29.29.29`。

### 4. 客户端不报错，但访问海外网站日志显示 `SERVFAIL` 或 `NXDOMAIN`

**解码**：如果是走代理的域名在远端节点解析失败，往往是**上游机场落地机本身的 `/etc/resolv.conf` 配置坏了或上游 DNS 被限流**。换一个不同地区的节点测试，如果换节点秒开，说明原落地机的远端 DNS 炸了。

---

## 五、五大操作系统专属修复方案

### Windows 10 / 11

1. **秒清系统与浏览器 DNS 缓存（专治关闭代理后 `198.18.0.x` 断网）**：
   ```powershell
   ipconfig /flushdns
   ```
   接着在 Chrome 地址栏输入 `chrome://net-internals/#dns`（Edge 输入 `edge://net-internals/#dns`），点 **Clear host cache**；再切到左侧 `Sockets`，点 **Flush socket pools**。两步做完，所有残留 FakeIP 立刻灰飞烟灭。
2. **关闭浏览器内置安全 DNS（DoH）**：
   - Chrome：设置 → 隐私和安全 → 安全 → 高级 → 关闭 **「使用安全 DNS」**。
   - Edge：设置 → 隐私、搜索和服务 → 安全性 → 关闭 **「使用安全 DNS」**。
   - Firefox：设置 → 隐私与安全 → 最底部「基于 HTTPS 的 DNS」→ 选 **「关闭」**。
3. **清理网卡残留的死 DNS**：
   打开「控制面板 → 网络和共享中心 → 更改适配器设置」，右键当前物理网卡 → 属性 → 双击 `Internet 协议版本 4 (TCP/IPv4)`。确认它不是死死填着 `127.0.0.1` 或 `198.18.0.2`，改回 **「自动获得 DNS 服务器地址」**（或手动填 `223.5.5.5` / `119.29.29.29`）。

### macOS

1. **刷新系统级 mDNSResponder 缓存**：
   ```bash
   sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder
   ```
2. **清理网络设置里的残留 DNS**：
   进入「系统设置 → 网络 → 当前接口（Wi-Fi/以太网）→ 详细信息 → DNS」。如果列表里挂着非灰色的 `127.0.0.1` 或 `198.18.0.2`，选中点减号删掉，让它恢复为路由器下发的默认灰色 DNS。也可以用命令一键重置：
   ```bash
   sudo networksetup -setdnsservers "Wi-Fi" Empty
   ```
3. **排查 Safari 与 iCloud 专用代理冲突**：
   如果在代理环境下使用 Safari 经常出现 DNS 泄漏或域名分流失效，去「系统设置 → Apple 账户 → iCloud → 专用代理」将其关闭，或在当前 Wi-Fi 详情里关掉「限制 IP 地址跟踪」。

### Android

1. **处理系统「私人 DNS（Private DNS）」**：
   进入「设置 → 网络和互联网 → 私人 DNS」。很多人为了去广告在这里填了 `dns.adguard.com` 或 `dns.google`。在开着代理客户端（尤其是基于 FakeIP 的 FlClash/CMFA/NekoBox）时，系统私人 DNS 会直接走 853 端口绕开代理 DNS 劫持，导致分流错乱甚至全网解析超时。建议设为 **「关闭」** 或 **「自动」**，把去广告和防污染统一交给代理客户端。
2. **关闭 Android 版 Chrome 安全 DNS**：
   Chrome 右上角设置 → 隐私和安全 → 关闭「使用安全 DNS」。
3. **快速清 Android DNS 缓存**：
   打开飞行模式等 5 秒再关掉，即可强制重置系统 DNS 缓存。

### iOS / iPadOS

1. **Shadowrocket / Stash / Quantumult X DNS 覆写检查**：
   - Shadowrocket：进入「配置 → 编辑当前配置 → 通用」，检查 `dns-server` 不要乱填国内连不上的纯海外 IP，建议保留 `system, 223.5.5.5, 119.29.29.29`，并将 `fallback-dns-server` 留给代理端。
   - 如果关闭小火箭后某些 App 依然打不开（残留了 `198.18.x.x`），开关一次飞行模式并划掉后台重开该 App。
2. **检查 Wi-Fi 手动 DNS 残留**：
   进入「设置 → 无线局域网 → 点当前 Wi-Fi 右侧感叹号 → 配置 DNS」，确认设为 **「自动」**（不要留着以前测试填的失效 IP）。

### Linux

1. **刷新 `systemd-resolved` 缓存并检查 `/etc/resolv.conf`**：
   ```bash
   sudo resolvectl flush-caches
   resolvectl status
   ls -la /etc/resolv.conf
   ```
   很多桌面 Linux（Ubuntu/Fedora/Arch）的 `/etc/resolv.conf` 是一个指向 `/run/systemd/resolve/stub-resolv.conf`（里面写着 `nameserver 127.0.0.53`）的软链接。如果代理客户端异常退出把 `/etc/resolv.conf` 覆写成了写死的 `198.18.0.2` 或 `127.0.0.1` 导致断网，重建软链接并重启服务即可恢复：
   ```bash
   sudo ln -sf /run/systemd/resolve/stub-resolv.conf /etc/resolv.conf
   sudo systemctl restart systemd-resolved
   ```
2. **解决 `systemd-resolved` 与代理客户端抢占 53 端口**：
   如果你在 Linux 上自建透明代理想让 Mihomo 直接监听 `0.0.0.0:53`，先确认 `ss -tulnp | grep :53` 有没有被 `systemd-resolved` 占着。如果占着，改让 Mihomo 监听 `1053` 并配合 `tun.dns-hijack: ["any:53"]`，比硬关 `systemd-resolved` 稳妥得多。

---

## 六、什么时候是上游机场的配置模板或落地机 DNS 拖后腿？

如果你自己压根没改过配置，一导入订阅就频繁出现小地球断网、国内视频慢成蜗牛、内网打不开，或者某些海外站点隔三差五 `NXDOMAIN`，问题多半出在上游机场：

1. **下发的默认 Clash/sing-box 模板极其粗糙**：不少图省事的机场直接套用几年前的老旧模板，把 `8.8.8.8` 和 `223.5.5.5` 混写在一起，连最基本的 `fake-ip-filter`（微软 NCSI、局域网、NTP）都不给配，用户一开 TUN 满世界踩坑。
2. **落地服务器本身 DNS 配置烂**：落地机把上游 DNS 设成不稳定的冷门服务器或触发了流媒体解锁 DNS 的限流，导致你的流量到了落地机却解析不出目标域名（表现为某个地区节点大面积打不开网页，换个地区立刻好）。

遇到模板维护敷衍、落地机 DNS 动不动 `SERVFAIL` 的服务商，除了自己用客户端「全局覆写」修补本地配置外，长远看还是换一家工程基本功扎实的机场更省心。选型时可以对照本站的 [机场排行榜](/airport/ranking/) 和 [机场品牌档案](/brands/)，优先挑配置规范、流媒体解锁 DNS 稳定、口碑经得起时间检验的厂商。

---

## 七、三个最容易踩的 DNS 误区

- **误区一：在 Windows 网卡里手动填 `8.8.8.8` 和 `1.1.1.1` 就能防 DNS 污染。**
  错得离谱。网卡里填的 `8.8.8.8` 走的是裸奔的明文 UDP 53 端口，在跨境链路上不仅会被直接抢答污染，还会让你的国内网站（淘宝、B 站、网易云）被解析到奇奇怪怪的海外节点，网速直接腰斩。防污染必须靠客户端内部的 DoH/DoT + FakeIP。
- **误区二：看到 `ping` 返回 `198.18.0.x` 就以为电脑中病毒被劫持了。**
  只要你的代理客户端正开着 TUN + FakeIP，`198.18.0.0/15` 就是标准且健康的虚拟映射地址，放心用，不是木马。
- **误区三：把网上搜到的 20 个国内外 DNS 全粘进 `nameserver` 里觉得“越多越稳”。**
  并发请求越多，抢答越乱，解析结果会在国内 IP 和污染 IP 之间随机横跳。精简留 2 个靠谱的国内 DoH（阿里 + 腾讯）比堆 20 个稳十倍。

---

## 八、验证彻底恢复的三个标准

1. **直连态验收**：彻底退出代理客户端并清完缓存后，运行 `nslookup www.baidu.com`，确认吐出的是正常公网 IP，绝无 `198.18.0.x` 或 `timed out`。
2. **代理态无泄漏验收**：开启代理后访问 `https://browserleaks.com/dns`，确认列出的 DNS 服务器地区与所选节点一致、没有国内运营商 DNS 混入；同时顺手测一个国内大站/视频站，确认 CDN 就近高速且客户端「连接」面板里正确命中了 `DIRECT`。
3. **内网与系统状态验收**：Windows 右下角网络图标恢复正常（无“无 Internet”小地球），公司内网/路由器后台域名在开着代理的状态下也能直接打开。
