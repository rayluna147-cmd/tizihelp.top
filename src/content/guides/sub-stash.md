---
title: "Stash 订阅导入与覆写（Override）配置完整教程"
description: "一线网络运维实战手册：详解 iOS / iPadOS / macOS / Apple TV 上 Stash（Clash 协议兼容客户端）导入机场订阅、多配置管理、YAML 覆写（Override）语法、DNS 与分流调优及常见报错排查。"
section: "subscription"
categoryLabel: "订阅教程"
contentType: "教程"
directAnswer: "在 Stash 中导入订阅，进入底部“设置 -> 配置文件 -> 从 URL 下载”，粘贴机场提供的 Clash YAML 或 Stash 专用订阅链接并下载启用，返回首页确认出站模式为“规则模式”、在策略组中测速选好节点后点击顶部“启动”即可；如需在不被自动更新冲掉的前提下自定义规则或 DNS，通过“配置 -> 覆写（Override）”叠加独立 YAML 即可。"
keywords:
  - "Stash 教程"
  - "Stash 订阅导入"
  - "Stash 覆写配置"
  - "iOS Clash 客户端"
  - "Stash Override"
  - "Stash 分流规则"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "22 分钟"
manualCode: "SB-05"
featured: false
order: 26
draft: false
schemaType: "HowTo"
faqs:
  - q: "Stash 和 Shadowrocket（小火箭）到底有什么区别，我该买哪一个？"
    a: "如果你在电脑上习惯了 Clash Verge Rev 的“策略组 + 自动优选 + 业务精细分流”体验，希望手机端直接复用机场写好的整套 Clash YAML 配置，并且能用 YAML 覆写优雅地加减规则，Stash 是苹果生态里最无缝的对应方案；如果你只需要最便宜、最轻量的通用节点列表加简单国内外分流，Shadowrocket 更划算。"
  - q: "Stash 支持 VLESS Reality、Hysteria2 这些新协议吗？需要像桌面端那样手动换内核吗？"
    a: "支持，而且不需要用户自己换内核。Stash 内置统一的高性能原生代理核心，当前 2.6.x / 3.x 版本已经完整支持 Shadowsocks、VMess、VLESS（含 XTLS-Reality）、Trojan、Hysteria2、TUIC、WireGuard、Socks5 等主流协议，只要在 App Store 保持软件为最新版本即可。"
  - q: "为什么一定要用“覆写（Override）”而不是直接编辑下载下来的主配置文件？"
    a: "机场订阅只要触发自动更新或手动刷新，就会把本地缓存的主 YAML 文件整份替换掉，你手工改进去的任何规则、DNS 或策略组都会瞬间清空。覆写文件独立保存在订阅之外，每次配置加载或更新时由 Stash 自动按顺序合并叠加，一次写好永久有效。"
  - q: "为什么把通用 Base64 订阅链接粘贴进 Stash 会报 YAML 解析失败？"
    a: "Stash 严格遵循 Clash YAML 配置规范，读取的是包含 proxies、proxy-groups、rules 等结构的 YAML 文件。把一长串 Base64 节点列表直接喂给 Stash，解析器根本找不到合法字段。请务必在机场面板复制“Clash 订阅”或“Stash 专用订阅”，或者在 V2Board/Xboard 链接末尾加上 &flag=clash / &flag=meta。"
  - q: "Stash 买一次可以在 iPhone、iPad 和 Mac 上通用吗？"
    a: "Stash for iOS（支持 iPhone、iPad 与 Apple Silicon Mac 上运行 iPad 版，也支持 Apple TV）与独立的 Stash for macOS 原生版授权分开售卖，购买前在 App Store 页面看清对应平台说明；日常如果 Mac 上已经装了免费的 Clash Verge Rev，手机端只买 iOS 版 Stash 就完全够用。"
sources:
  - label: "Stash 官方文档（stash.wiki）"
    type: "官方资料"
    note: "核对配置文件导入、Override YAML 合并语法（prepend-rules/append-rules/dns）、Tile 磁贴与规则集规范"
  - label: "TiziHelp iOS / macOS 实测记录（Stash 2.6+ / 3.x）"
    type: "本站独立测试"
    note: "验证 Clash YAML 订阅下载、自动更新周期、自定义覆写叠加与局域网直连排障表现"
relatedUrls:
  - title: "机场订阅是什么与导入总指南"
    url: "/subscription/guide/"
  - title: "Clash / Clash Verge 订阅导入完整步骤"
    url: "/subscription/clash/"
  - title: "Shadowrocket 小火箭订阅添加教程"
    url: "/subscription/shadowrocket/"
  - title: "iOS 科学上网客户端选型与配置专题"
    url: "/platform/ios/"
prevUrl:
  title: "v2rayNG 安卓订阅配置教程"
  url: "/subscription/v2rayng/"
nextUrl:
  title: "Windows 科学上网与代理配置专题"
  url: "/platform/windows/"
targetUrl: "/subscription/stash/"
---

在苹果生态里用久了代理，很多人都会走到一个分叉口：电脑上跑的是 [Clash Verge Rev](/subscription/clash/)，策略组切得飞起——ChatGPT 自动走美日、流媒体自动走港台、日常网页自动选延迟最低的节点、广告自动拦截；结果回到 iPhone 上用小火箭，面对一整排光秃秃的节点列表，每次切个 AI 应用还得手动点进去换地区，割裂感很强。

**Stash** 就是为了把电脑端 Clash 的整套规则体验原汁原味搬进 iOS、iPadOS、macOS 甚至 Apple TV 而生的。它全面兼容 Clash / Mihomo 的 YAML 配置规范，界面遵循苹果原生设计语言，更关键的是把**覆写（Override）**机制做得极其顺手——你不需要碰机场原始订阅里的任何一行代码，靠几行独立的 YAML 覆写就能自由插规则、改 DNS、装去广告模块，订阅随便自动更新都不会冲掉你的心血。

这篇教程按一线实战配置顺序，从 Stash 的版本协议门槛、Clash YAML 订阅格式避坑、三种导入与定时更新设置，到策略组调优、**Override 覆写实战模板**（含避坑红线），以及高频报错排查，全部讲透。

---

## 版本定位与格式前提

在往 Stash 里塞订阅链接之前，先把版本和格式这两条硬门槛对齐，能省去一大半“为什么别人能用我这里报错”的折腾：

1. **版本要求：务必更新至 2.6.x / 3.x 最新版**
   Stash 迭代非常勤快。早期 2.4 之前的老版本不支持 `VLESS (XTLS-Reality)`、`Hysteria2`、`TUIC v5` 以及 Mihomo 新增的部分 `rule-providers` 语法。如果你很早以前买过 Stash 却一直没点更新，导入现代机场的 Clash 订阅时极易出现校验报错或节点缺失。先用原购外区 Apple ID 在 App Store 把 Stash 升到最新版再开工。
2. **订阅格式红线：只喂 Clash YAML，别喂纯 Base64**
   和 [Shadowrocket 小火箭](/subscription/shadowrocket/) 偏爱通用 Base64 节点列表不同，**Stash 原生吃的是标准 Clash YAML**（或者服务商专门适配的 Stash YAML）。拿到订阅后先确认两点：
   - 机场面板里如果区分按钮，明确点 **复制 Clash 订阅** 或 **复制 Stash 订阅**；
   - 如果面板只给了一条自适应链接，但导进 Stash 后报 `YAML 解析失败`，很可能是服务端把 Stash 的 User-Agent 错判成了通用客户端。对于 V2Board / Xboard 架构的机场，在原链接末尾手动加上 **`&flag=clash`** 或 **`&flag=meta`**，强制后端吐出完整 Clash/Mihomo YAML，基本一招见效。
3. **关于 iOS 内存红线与规则体积**
   尽管 Stash 的内存优化在苹果系规则引擎里做得非常出色，但 iOS 系统给 Network Extension（后台 VPN 扩展进程）划死的内存上限摆在那里（约 50MB）。给 Stash 选机场订阅或叠加载远程规则集时，尽量选结构清晰、无冗余垃圾规则的标准订阅，不要同时叠加四五份动辄几万条的巨型去广告覆写，否则一样会被系统 OOM 强杀导致后台闪断。

---

## 操作前准备

动手导入之前，先花两分钟把四件前置工作核对妥当：

1. **安全获取正版 Stash**
   中国大陆区 App Store 未上架 Stash。请使用美区、港区或台区 Apple ID，**仅在 App Store 内部登录购买并下载**，下载完切回你自己的国区账号。切记不要在系统“设置 -> Apple ID / iCloud”登录任何陌生共享账号，避免触发“查找我的 iPhone”锁机风险。
2. **备好规范的 Clash / Stash 订阅链接**
   登录你的机场用户后台，复制 Clash 订阅链接并贴到备忘录核对一眼：以 `https://` 开头、单行完整、无中文前缀、末尾无空格。如果你正在挑选对 Clash / Stash 策略组原生支持规范、协议现代且价格透明的服务商，可以先到本站 [机场品牌数据库](/brands/) 做个横向对比：
   - 想低成本起步或给手机配轻度常驻订阅：排第一的 [光年梯](/brands/guangnianti/)（限时年付 89 元/年每月 50G，基础月付 18 元/120G，支持 Shadowsocks、Trojan、VLESS）很省心；
   - 想同时搞定主力与长期应急备用：排第二的 [极连云](/brands/jilianyun/) 既有 96 元/年每月 60G 的年付档，也有 399 元 600G 不限时按量包，非常适合在 Stash 里多放一份备用配置，主力波动时一键切换；
   - 偏好按月灵活选大流量档位：可以对照 [快狸](/brands/kuaili/)（15 元/50G 起步，灵狸 35 元/250G）、[速界](/brands/sujie/)（15 元/50G 起步，极速版 25 元/130G）、[边缘节点](/brands/bianyuan/)（25 元/100G 精简单档）与 [可信云](/brands/kexinyun/)（15 元/60G、25 元/150G 起）。
3. **清理手机里冲突的 VPN 配置**
   打开 iPhone 的 **设置 -> 通用 -> VPN 与设备管理 -> VPN**，确保没有其他正在开着“按需连接”的代理工具（比如之前装过的小火箭、Surge 或公司 VPN）和 Stash 抢占系统隧道。
4. **确认系统时间准确与网络权限正常**
   在 **设置 -> 通用 -> 日期与时间** 中确认开启“自动设置”；首次打开 Stash 时如果弹窗询问是否允许使用无线数据，务必点 **允许使用无线局域网与蜂窝数据**。

---

## 第一步：导入订阅配置文件并设定自动更新

Stash 把每条机场订阅都管理成一份独立的 **配置文件（Config File）**，你可以同时存放多个机场的配置，随时在列表里一键切换激活哪一份。

### 方式 A：手动从 URL 下载（最稳妥，排障首选）

1. 打开 Stash，点击底部导航栏最右侧的 **设置（Settings）**。
2. 在页面最上方点击 **配置文件（Config File）**。
3. 点击 **从 URL 下载（Download from URL）**。
4. 在弹出的输入框里粘贴你的 Clash / Stash 订阅链接，点击 **下载（Download）**。
5. 等 2–6 秒，Stash 会自动下载文本并跑一遍完整的 YAML 语法与字段校验。校验通过后，列表里会出现新配置文件（显示名称、大小与更新时间）。
6. **激活配置**：点击这份新下载的配置文件，确认它右侧出现**蓝色勾选标记**，代表它已经成为当前生效的主配置。

### 方式 B：机场面板一键导入

如果你在手机 Safari 浏览器里打开了机场后台，可以直接点面板里的 **一键导入 Stash**（底层调用 `stash://install-config?url=...` 协议）。Safari 弹窗提示“在 Stash 中打开此页面吗？”时点 **打开**，Stash 会自动拉取并切换配置。注意微信、QQ 内置浏览器会拦掉这个协议，点不动时直接切回 Safari 或改用方式 A 手动粘贴。

### 配置自动更新间隔与流量信息核对

机场日常会维护或轮换节点，把定时更新设好就不用老惦记着手动刷新：

1. 在 **设置 -> 配置文件** 列表中，点击当前激活配置右侧的 **`i`（详情）** 图标（或长按该配置进入详情页）。
2. 找到 **更新间隔（Update Interval）**，推荐设为 **`12 小时`** 或 **`24 小时`**（既能及时同步新节点，又不会高频拉取触发机场限流）。
3. 看一眼配置详情页顶部或首页仪表盘：只要机场后端标准吐出了 `Subscription-Userinfo` 响应头，Stash 会自动把你的**已用流量、剩余流量和到期日期**渲染成直观的进度条。
4. **顺手给配置重命名**：如果同时存了两家机场（比如主力 [光年梯](/brands/guangnianti/) + 备用 [极连云](/brands/jilianyun/)），点开详情把默认的一串乱码文件名改成直观的 `光年梯-主力`、`极连云-备用`，以后应急切换时一眼就能认出来。

---

## 第二步：配置出站模式、策略组并启动代理

配置文件激活后，切换到 Stash 底部第一个标签页 **首页（Home）**，按下面顺序完成启动前的核心设置：

1. **确认出站模式为“规则模式（Rule）”**
   首页上方可以看到出站模式选项，日常使用**务必停留在“规则模式（Rule）”**。
   - **规则模式（Rule）**：严格按订阅 YAML 里的 `rules` 和你叠加的覆写规则执行分流，国内直连、海外走代理、AI/流媒体按需分流；
   - **全局模式（Global）**：所有流量强制过 `GLOBAL` 分组所选节点，仅用于临时排查某个小众海外网站是否漏分流；
   - **直连模式（Direct）**：全部流量不经代理，相当于挂起分流引擎。
2. **进入策略组测速并锁定主力节点**
   点击首页的 **策略组（Policy Groups）**（部分版本直接在首页中部展开显示）：
   - 展开主代理策略组（通常命名为 `Proxy`、`节点选择` 或机场名）；
   - 点击右上角的 **闪电测速图标**，等待所有节点返回真连接延迟（单位 `ms`）；
   - 点选一个延迟低且稳定的节点（如香港、新加坡、日本、台湾），或者直接选订阅自带的 `自动选择（URL-Test）` 分组。
   - **分业务策略组检查**：如果订阅里自带 `OpenAI / AI`、`Netflix`、`YouTube`、`Apple` 等细分组，顺手点进去看一眼：把 `AI` 组指到**日本、新加坡、台湾或美国**（避开香港），把 `Apple` 组确认指在 **`DIRECT`**（直连），这样苹果生态和 AI 服务能同时兼顾。
3. **启动代理并完成首次系统 VPN 授权**
   回到首页，点击顶部的 **启动（Start）** 按钮。首次启动时 iOS 会弹出“Stash 想要添加 VPN 配置”，点击 **允许（Allow）** 并验证 Face ID / Touch ID 或锁屏密码。开关亮起、首页实时速度仪表盘开始走数，状态栏出现 `VPN` 标志，即启动成功。

### 顺手开启按需连接（保活防断流）

进入底部 **设置（Settings） -> 按需连接（On Demand）**，按个人习惯开启按需连接，并可设置例外规则（例如连接家里某个自带软路由透明代理的 Wi-Fi 时自动暂停 Stash，一出门切到 5G 蜂窝网络就自动把 Stash 拉起来）。这个“按 SSID 自动启停”的功能，对于家里装了旁路由或 OpenWrt 软路由的进阶玩家来说极其实用，再也不用每次进门出门手动开关手机代理了。

---

## 第三步：用覆写（Override）实现永久自定义分流与 DNS 调优

**覆写（Override）是 Stash 的灵魂功能**。千万不要点进主配置文件去手工改 YAML——明天订阅自动更新一跑，你改的东西全没了。正确姿势是写一份独立的覆写文件，让 Stash 每次加载或更新订阅时，自动把你的个性化配置“盖”在原订阅上面。

### 1. 新建本地覆写文件的完整步骤

1. 点击底部导航栏的 **配置（Config）**（或通过首页/设置进入 **覆写 Overrides** 管理页）。
2. 点击右上角的 **`+`** 号：
   - 如果你要写自己的少量分流/DNS 规则，选 **新建本地覆写（Create Local Override）**；
   - 如果你要加载开源社区维护的去广告或脚本模块，选 **从 URL 下载**，粘贴 `.stoverride` 链接即可。
3. 给覆写起个名字，比如 `个人分流与防漏规则.stoverride`，然后粘贴或编写下面的实战 YAML 模板：

```yaml
name: "个人分流与内网直连覆写"
desc: "置顶自定义 AI/开发代理规则与局域网/公司内网直连规则，订阅更新不丢失"

# prepend-rules 会插入到机场原订阅所有规则的最前面，命中优先级最高
prepend-rules:
  # 1. 强制将常用 AI 与开发域名指向你的主代理组（请把下面的 Proxy 改成你订阅里真实的策略组名）
  - DOMAIN-SUFFIX,openai.com,Proxy
  - DOMAIN-SUFFIX,chatgpt.com,Proxy
  - DOMAIN-SUFFIX,claude.ai,Proxy
  - DOMAIN-SUFFIX,anthropic.com,Proxy
  - DOMAIN-SUFFIX,cursor.sh,Proxy
  - DOMAIN-SUFFIX,github.com,Proxy

  # 2. 强制放行本地局域网、路由器、NAS 与公司内网，避免被代理截胡
  - DOMAIN-SUFFIX,local,DIRECT
  - DOMAIN-SUFFIX,lan,DIRECT
  - DOMAIN-SUFFIX,corp.company.internal,DIRECT
  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  - IP-CIDR,172.16.0.0/12,DIRECT,no-resolve

# 如需精细调整 DNS 防污染，可按需保留以下字段（原订阅 DNS 正常时可省略）
dns:
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "+.stun.*.*"
    - "+.stun.*.*.*"
    - "dns.msftncsi.com"
    - "*.apple.com"
```

4. 点击 **保存**，返回 **覆写** 列表，把刚才建好的这条覆写右侧的开关拨到**开启状态**。
5. 回到首页，点一次重载配置（或关闭再重新点击“启动”），覆写立刻叠加生效。

### 2. 写 Stash 覆写最容易踩的两个坑

- **坑一：策略组名称对不上，直接报 `policy not found`**
  上面模板里的 `Proxy` 只是通用示例！每家机场给主策略组起的名字都不一样，有的叫 `节点选择`，有的叫 `🚀 节点选择`，有的叫机场品牌名。**开启覆写之前，先去首页“策略组”看一眼主策略组的精确名称（一字不差，连空格和 Emoji 都要完全一致）**，把模板里的 `Proxy` 替换成那个真实名字，否则 Stash 启动时会直接红字报错拒绝加载。
- **坑二：缩进用成了 Tab 或混进了中文逗号**
  YAML 对格式极其敏感：缩进一律用**两个英文空格**，规则里的逗号（`,`）必须是**英文半角逗号**，冒号（`:`）后面要跟一个英文空格。只要少一个空格或打了个中文逗号，保存校验就会报错。

### 3. 进阶玩法：用 `append-rules`、`proxy-groups` 和磁贴（Tiles）

熟悉基础之后，你还可以按需解锁 Stash 的几个实用特性：
- **`prepend-rules` vs `append-rules`**：想把规则插到最前面抢优先权（比如强行直连某个内网域名或强行代理某个新网站）用 `prepend-rules`；想放在最后兜底用 `append-rules`（但注意通常原订阅最后一行是 `MATCH,Proxy`，插在 `MATCH` 后面的规则永远不会被执行，所以日常 95% 都是用 `prepend-rules`）。
- **DNS `no-resolve` 标记的意义**：在 `IP-CIDR,192.168.0.0/16,DIRECT,no-resolve` 末尾加上 `no-resolve`，意思是当请求本来就是域名访问时，不要为了匹配这条纯 IP 规则而强行提前做一次本地 DNS 解析，既能防止 DNS 泄漏，又能显著降低海外网页首屏延迟。
- **多份覆写叠加顺序**：如果你同时开了“去广告覆写”和“个人分流覆写”，Stash 会按列表顺序依次合并；如果发现某个正常网站被去广告覆写误杀打不开，把自己写的直连/放行规则放在 `prepend-rules` 里并调整覆写优先级，就能精准白名单放行。

---

## 操作完成后的验证

配置和覆写都开启之后，按下面三步在 Stash 内部直接做闭环验收，比瞎猜准得多：

1. **盯一眼首页实时仪表盘**
   保持 Stash 运行，在 Safari 打开 `https://github.com` 和 `https://www.google.com`。切回 Stash **首页**，确认顶部的上下行速率曲线和累计流量在正常跳动。
2. **用“请求（Requests）”日志逐条核查分流与覆写命中**
   Stash 最爽的一点就是自带堪比抓包工具的实时请求日志。点击底部 **请求（Requests）** 标签页：
   - 点开一条 `github.com` 或 `claude.ai` 的记录，看里面的 **策略（Policy）** 和 **命中规则（Rule）**：确认它走了你指定的海外节点，并且命中的规则正是你刚刚在 `prepend-rules` 里写的那一行；
   - 再打开微信、淘宝或百度，回到“请求”页确认这些国内域名命中的是 `DIRECT`（或 `GEOIP,CN`），没有误走代理消耗流量。
3. **内外网 IP 与局域网双测**
   在 Safari 访问 `https://ipinfo.io` 确认返回所选节点海外 IP；访问国内 IP 查询站确认返回本地运营商真实 IP；连着家里 Wi-Fi 时顺手打开路由器后台 `192.168.1.1`（或本地 NAS），确认能秒开不转圈。

---

## 进阶实战：高级覆写模板、校园网放行、iCloud 同步与局域网共享

把主订阅和基础 `prepend-rules` 覆写跑通之后，Stash 真正拉开与其他轻量 iOS 客户端差距的地方才刚开始显现。下面这五块实战经验，都是我在 iPhone、iPad 和 Mac 上长期跑 Stash 踩过无数坑后沉淀下来的硬干货。

### 1. 用 `rule-providers`（外部规则集）和 `proxy-groups` 做轻量精准分流

很多朋友想在 Stash 里实现“OpenAI / Claude 自动走美日、GitHub 走香港、国内全直连、常见视频广告拦截”，但又怕自己一条条写 `DOMAIN-SUFFIX` 写到手软，更怕往手机里塞一份几万行的巨型配置文件把 iOS 50MB 内存上限撑爆。

Stash 完美支持 Mihomo 规范的 **`rule-providers`（按需更新的外部规则集）**。你可以在独立覆写里只引入一两个体积极小、专门针对 AI 或特定业务的规则集，让 Stash 每天自动同步一次，既精准又不占内存：

```yaml
name: "AI 业务精准分流与规则集覆写"
desc: "通过轻量化 rule-providers 动态保持 AI 域名最新，不占用过多 iOS 内存"

rule-providers:
  ai-domains:
    type: http
    behavior: domain
    format: text
    # 示例路径，实际使用时请替换为长期维护的开源精简 AI 域名规则集 raw 链接
    url: "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/openai.list"
    interval: 86400

prepend-rules:
  # 注意把下面的 "AI节点" 替换为你当前订阅里实际存在的策略组名称（如 "Proxy" 或 "节点选择"）
  - RULE-SET,ai-domains,Proxy
  - DOMAIN-SUFFIX,claude.ai,Proxy
  - DOMAIN-SUFFIX,anthropic.com,Proxy
```

**工程提醒**：使用任何远程 `rule-providers` 时，一定要先确认该文件体积在几百 KB 以内，并且给 `interval` 设成 `86400`（24 小时）。尽量不要在手机端叠加那种包含几十万条正则的“全网去广告大杂烩”规则集，否则既拖慢每次启动重载的速度，又极易触发系统 OOM 强杀。

### 2. 专治酒店 Wi-Fi、公司内网与校园网“弹不出认证页”

用过 Stash（以及所有基于 `fake-ip` 的 Clash 系客户端）的人，出差住酒店或连高校/机场公共 Wi-Fi 时经常碰到一个经典死结：Wi-Fi 连上了，但浏览器死活弹不出登录认证网页（Captive Portal），只能被迫先手动关掉 Stash、登完 Wi-Fi 再重新打开。

根因在于：公共 Wi-Fi 的网关会劫持你访问苹果连通性检测域名（如 `captive.apple.com`）的 DNS 请求并重定向到内网认证页；一旦 Stash 开了 `fake-ip`，网关根本没机会拦截你的 DNS 查询，认证页自然弹不出来。

彻底治好这个毛病，只需要在你的基础覆写文件里的 `dns.fake-ip-filter` 和 `prepend-rules` 里补上几行放行规则：

```yaml
prepend-rules:
  - DOMAIN,captive.apple.com,DIRECT
  - DOMAIN,connectivitycheck.gstatic.com,DIRECT
  - DOMAIN,msftconnecttest.com,DIRECT

dns:
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "captive.apple.com"
    - "connectivitycheck.gstatic.com"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
```

加上这几行之后，以后连任何酒店、高铁站、咖啡馆或校园网 Wi-Fi，系统的认证弹窗都会丝滑跳出来，完全不用反复开关 Stash。

### 3. 首页磁贴（Tiles）的正确打开方式：实用为主，别过度花哨

Stash 首页支持自定义 **磁贴（Tiles）**，可以直观显示当前落地 IP 归属地、风险评分、机场剩余流量、甚至流媒体解锁状态。这个功能虽然好看，但一线实测里有两个坑要注意：

- **不要装太多需要频繁发 HTTP 请求的远程检测磁贴**：每次你切回 Stash 首页，这些磁贴脚本都会并发往外部 IP 库、Netflix、Disney+ 发一堆探测请求，不仅白耗套餐流量，还会让某些敏感落地 IP 触发风控限制。
- **够用标准**：首页保留原生自带的**实时速率折线图 + 订阅流量进度条**，最多外挂一个简洁的“当前出口 IP 与地区查询”磁贴就足够了，清爽、省电、启动秒开。

### 4. 用 iCloud Drive 在 iPhone、iPad、Mac、Apple TV 之间无缝同步配置

苹果全家桶用户最头疼的莫过于：在 iPhone 上辛辛苦苦调好了两套机场订阅和一份 50 行的精简覆写，回到 iPad 或 Apple TV 上还得拿手机遥控器一个字一个字重敲。

Stash 原生支持 **iCloud 同步**：

1. 在 iPhone 的 Stash **设置（Settings）** 里打开 **iCloud 同步**（确认手机系统“设置 -> Apple ID -> iCloud -> iCloud 云盘”中允许了 Stash 同步）。
2. 你存在本地的覆写文件（`.stoverride`）、自定义规则和配置文件列表都会自动同步到 iCloud 云盘的 `Stash` 目录中。
3. 到了 iPad、Mac 或 Apple TV 上打开 Stash，开启同样账号的 iCloud 同步，几秒钟就能直接看到一模一样的订阅和覆写列表，点一下勾选激活即可直接开跑。甚至你可以直接在 Mac 上用 VS Code 打开 iCloud 云盘里的 `.stoverride` 文件舒服地写 YAML，按一下 `Cmd + S`，手机上的 Stash 重载一下立刻生效，比在手机小屏幕上敲代码爽一百倍。

### 5. 开启 Stash 局域网共享，顺手带飞同 Wi-Fi 设备

在家里或者酒店里，如果想让连着同一个 Wi-Fi 的 Switch、PS5 或临时没装代理的笔记本电脑借道你 iPhone/iPad 上的 Stash 出海：

1. 进入 Stash 底部 **设置（Settings）**，找到 **允许局域网连接（Allow LAN）** 并打开开关。
2. 记下页面显示的本机局域网 IP（如 `192.168.1.66`）以及 Stash 的混合代理端口（默认通常为 **`7890`**，以你的配置文件 `mixed-port` 或 Stash 设置页实际显示为准）。
3. 在目标设备的 Wi-Fi 手动代理里填上这个 IP 和端口即可。记得用完或在公共 Wi-Fi 环境下随手关闭“允许局域网连接”，保证内网安全。

### 6. 双配置灾备：一份主力 + 一份不限时应急

Stash 的 **设置 -> 配置文件** 列表支持同时存放多份机场的 Clash YAML 订阅，切换时只需点一下另一份文件再回首页启动，你的本地覆写只要策略组名对齐（或者仅包含 `DIRECT` 内网放行和通用 DNS 调优），就能无缝延续生效。日常很推荐在列表里常驻两份配置：一份日常主力月付或高性价比年付（比如本站 [机场品牌数据库](/brands/) 中排第一的 [光年梯](/brands/guangnianti/)，或月付灵活的 [快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[边缘节点](/brands/bianyuan/)、[可信云](/brands/kexinyun/)），另一份放 [极连云](/brands/jilianyun/) 的 600G 不限时按量包当应急底座。一旦主力遇到晚高峰线路割接或主订阅域名异常，三秒切到备用配置就能照常工作，等忙完再开着代理把主力订阅刷新回来。

### 7. 三个典型现场排查案例：从“请求”日志三秒定性

Stash 最强悍的排障武器就是底部的 **请求（Requests）** 页面。以后再遇到“某个网站打不开”或者“某个 App 加载极慢”，别盲目重装软件或乱改覆写，打开“请求”页搜一下对应域名，对照下面三个现场案例一眼就能看出毛病在哪：

- **案例一：日志里显示目标域名命中了 `REJECT`（拦截），导致网页元素缺失或 App 登录按钮点不动**
  这说明你启用的远程去广告覆写或机场自带的广告拦截规则把正常业务域名误杀了。记下被 `REJECT` 掉的那个具体域名（比如 `auth.example.com`），回到你的个人本地覆写文件，在 `prepend-rules` 最前面加一行 `- DOMAIN,auth.example.com,DIRECT`（如果是海外站点就改成你的主策略组名），保存重载即可精准放行，完全不需要把整套去广告规则关掉。
- **案例二：日志里显示某海外网站走的是 `DIRECT`（直连），结果一直在转圈超时**
  这说明机场自带的分流规则漏收录了这个新域名，或者它被 GeoIP 误判成了国内地址。同样在你的本地覆写 `prepend-rules` 顶部追加一行 `- DOMAIN-SUFFIX,该站点主域名,Proxy`（替换成你的真实策略组名），立刻就能强制拉回代理通道，而且以后机场更新订阅永远不会把这条补丁冲掉。
- **案例三：同一台 iPhone 上，连着公司 Wi-Fi 时 Stash 正常，但一进微信或国内网银就开始慢半拍**
  打开“请求”页看这些国内 App 的连接记录：如果它们走的是 `DIRECT` 却依然解析慢，往往是 DNS 字段里配了海外 DoH 作为默认国内 DNS，导致国内域名被解析到了海外边缘节点。把覆写里的 `dns.nameserver` 设为国内高速加密 DNS（如阿里 `https://dns.alidns.com/dns-query` 或腾讯 `https://doh.pub/dns-query`），国内 App 的响应速度立刻就能回到和没开代理一模一样的水平。

### 8. Stash 与 Clash Verge Rev、Shadowrocket 跨端混用实操建议

很多用户的真实设备组合其实是“主力 Windows/Mac 电脑 + iPhone + iPad”，平时在电脑上用 [Clash Verge Rev](/subscription/clash/)，手机上用 Stash（或者备用机装了 [Shadowrocket](/subscription/shadowrocket/)）。跨端混用时，记住下面三条经验能省去很多莫名其妙的差异感：

1. **同一家机场的 Clash YAML 订阅，电脑和 Stash 可以直接共用同一条链接**：它们俩吃的语法高度一致，策略组名字也一模一样。你在电脑 Clash Verge Rev 的 Merge 覆写里写顺手的那套 `prepend-rules`（放行公司内网、置顶 AI 域名、放行校园网认证），基本可以直接原封不动复制进 Stash 的本地 `.stoverride` 覆写文件里，两边体验彻底统一。
2. **注意各端自动更新间隔不要设太短**：如果你名下电脑、iPhone、iPad 同时挂着同一条订阅，把每台设备的自动更新间隔统一设在 `12 小时` 或 `24 小时`，避免多台设备密集轮询触发机场接口限流。
3. **分流异常优先用 Stash 的“请求”日志对照排查**：相比手机端其他工具，Stash 的请求日志对域名、策略组、规则来源、DNS 解析耗时展示得极其直观。以后哪怕是在电脑上怀疑某家机场的分流规则有漏洞，随手在手机 Stash 上打开那个网页看一眼“请求”详情，就能三秒确认是规则漏判还是节点本身故障。

### 9. 日常维护与换机防踩坑建议

把 Stash 调教顺手之后，日常维护只需要守住四条简单习惯：第一，**订阅更新间隔稳稳设在 12 小时或 24 小时**，别高频刷新触发机场接口限流；第二，**本地覆写保持极简和可读性**，只放自己真正用得上的内网直连、AI 置顶规则和防污染 DNS，别东拼西凑塞一堆来路不明的庞大远程覆写把 iOS 内存撑爆；第三，**养成“主力 + 备用”双配置习惯**，并且善用 iCloud 同步把配置安全留在自己账号里，无论换新 iPhone 还是多设备切换，五分钟内就能无缝复原整套工作流；第四，**妥善保管订阅链接与覆写文件**，截图求助前务必隐藏完整订阅 URL 和节点服务器信息，一旦怀疑 Token 泄露立刻去服务商后台重置订阅链接并重新下载配置。

---

## 常见错误

在 iOS 和 macOS 上帮人排查 Stash，下面这六类报错出现频率最高：

- **错误 1：下载配置时提示 `YAML 解析失败`、`invalid config` 或 `unsupported proxy type`**
  最常见于把 Base64 通用订阅直接粘贴进了 Stash，或者把机场登录页网址当成了订阅，也可能是 Stash 长期未更新导致读不懂 Hysteria2 / VLESS Reality 等新协议字段。
- **错误 2：开启自定义覆写后，点启动直接报错 `policy not found` 或 `rule target xxx not found`**
  覆写文件里引用的策略组名（比如 `Proxy`）在当前激活的机场订阅里根本不存在（或者少打了个空格/Emoji）。
- **错误 3：下载远程订阅或远程 `.stoverride` 覆写时报错 `NSURLErrorTimedOut`、`无法连接到服务器` 或 `SSL error`**
  手机本地直连该订阅域名被干扰，或者 iOS 未授予 Stash 蜂窝/Wi-Fi 无线数据权限，又或者系统时间偏差过大。
- **错误 4：开启 Stash 后，访问家里路由器 `192.168.1.1`、NAS、局域网打印机或 AirDrop 传文件变慢/失败**
  主订阅缺少局域网 IP 段直连规则，或者在覆写里误改了 DNS `fake-ip-filter` 把 `.local` 局域网广播域名也给劫持成 Fake-IP 了。
- **错误 5：启动后手机每隔几分钟自动断网再重连，日志瞬间清空**
  典型的 iOS NetworkExtension 内存超限被系统强杀（OOM），几乎都是因为叠加了过于庞大的远程去广告覆写，或者开了太多重型 MITM 重写脚本。
- **错误 6：连上 Stash 后，所有节点测速都是超时，或者某几个常用海外 App 提示地区受限**
  前者多半是套餐过期、流量耗尽或机场正在入口维护；后者通常是对应策略组（如 AI 组）误选成了香港节点。

---

## 解决方法

对照报错现象，按下面这张实战排障表逐项处理即可快速恢复：

| 故障场景 | 对应处理步骤 |
| :--- | :--- |
| **YAML 解析失败 / 不支持协议** | 1. 回到机场面板确认复制的是 **Clash 订阅** 或 **Stash 专用订阅**；<br>2. 若面板只有通用按钮，在 V2Board/Xboard 订阅链接末尾追加 `&flag=meta` 或 `&flag=clash` 重新下载；<br>3. 前往 App Store 将 Stash 更新至最新 **2.6+/3.x** 版本。 |
| **启用覆写后报 `policy not found`** | 1. 先在 **覆写** 列表里把刚开的覆写开关关掉，确认主订阅本身能正常启动；<br>2. 打开首页 **策略组**，一字不差地抄下主代理组的准确名称（含大小写、空格和 Emoji）；<br>3. 回到覆写编辑器把规则里的目标策略组名改一致，保存后重新打开开关。 |
| **下载订阅 / 覆写超时** | 1. 打开 iPhone **设置 -> Stash -> 无线数据**，务必勾选“无线局域网与蜂窝数据”；<br>2. 切换 Wi-Fi 与 5G 流量重试；<br>3. 登录机场公告区获取**备用订阅域名**；<br>4. 若 Stash 里已存有另一份可用备用机场配置，先启动备用配置，在代理运行状态下重新拉取主配置或 GitHub 远程覆写。 |
| **局域网设备 / NAS / AirDrop 异常** | 1. 在自定义覆写的 `prepend-rules` 中补齐 `IP-CIDR,192.168.0.0/16,DIRECT,no-resolve` 与 `IP-CIDR,10.0.0.0/8,DIRECT,no-resolve`；<br>2. 确认覆写里的 `dns.fake-ip-filter` 包含 `"*.local"` 和 `"*.lan"`；<br>3. 检查设置中的“跳过局域网代理”处于开启状态。 |
| **频繁闪断重连（OOM 内存溢出）** | 1. 进入 **覆写** 列表，关闭体积过大的远程去广告/规则集覆写；<br>2. 暂时关闭不需要的 MITM 证书解密与重型脚本；<br>3. 保持规则总数精简，重启一次 Stash 观察稳定性。 |
| **全节点超时 / AI 工具拒访** | 1. 登录机场面板核对剩余流量和到期日，同步 iPhone 系统时间；<br>2. 针对 ChatGPT / Claude / Gemini，在首页 **策略组** 中将对应策略组切到**日本、新加坡、台湾或美国**节点，避开香港节点。 |

把 Stash 的主订阅和一份精简的个人覆写配稳之后，苹果全家桶上的体验基本就能和桌面端 [Clash Verge Rev](/subscription/clash/) 做到完全一致。日常选机场时，建议优先看支持标准 Clash/Mihomo 策略组下发、协议全且价格透明的服务商，可以直接到本站 [机场品牌数据库](/brands/) 按需挑选：[光年梯](/brands/guangnianti/)（89 元/年每月 50G 起）、[极连云](/brands/jilianyun/)（96 元/年每月 60G 且带 600G 不限时应急包）、[快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[边缘节点](/brands/bianyuan/) 与 [可信云](/brands/kexinyun/) 都能直接导出标准 Clash YAML 喂给 Stash，主力配一个、备用存一个，出门在外基本不会有断连焦虑。
