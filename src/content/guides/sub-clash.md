---
title: "Clash / Clash Verge Rev 订阅导入完整步骤与配置指南"
description: "一线网络运维实战手册：详解 Clash Verge Rev（Mihomo 内核）在 Windows、macOS、Linux 上导入订阅、代理更新、服务模式与 TUN 虚拟网卡、Merge/Script 覆写防覆盖及常见报错排查。"
section: "subscription"
categoryLabel: "订阅教程"
contentType: "教程"
directAnswer: "在 Clash Verge Rev 中导入订阅，进入左侧“订阅（Profiles）”页面，将机场提供的 Clash YAML 订阅链接粘贴到顶部输入框并点击“导入”，单击选中生成的新配置卡片使其激活，随后在“代理”页测速选好节点，最后到“设置”中开启“系统代理”（或安装服务模式后开启 TUN）即可正常分流上网。"
keywords:
  - "Clash Verge Rev 教程"
  - "Clash 订阅导入"
  - "Mihomo 内核配置"
  - "Clash TUN 模式"
  - "Clash 订阅更新失败"
  - "Clash Merge 覆写"
updatedAt: "2026-12-06"
publishedAt: "2026-12-06"
readingTime: "20 分钟"
manualCode: "SB-01"
featured: true
order: 22
draft: false
schemaType: "HowTo"
faqs:
  - q: "Clash for Windows 和 Clash Verge Rev 的订阅链接通用吗？"
    a: "标准 YAML 结构本身通用，但 Clash for Windows 已在 2023 年底停更，老内核不认 VLESS Reality、Hysteria2、TUIC 等新协议。Clash Verge Rev 默认集成最新 Mihomo（Clash.Meta）内核，新旧订阅通吃，建议直接迁移到 Clash Verge Rev。"
  - q: "系统代理（System Proxy）和虚拟网卡模式（TUN Mode）该怎么选？"
    a: "系统代理只接管会读取系统代理设置的软件（Chrome、Edge、Safari、多数常见桌面应用），资源占用极低，日常浏览开它就够了；TUN 模式会在底层建一块虚拟网卡，把终端命令（Git/curl/npm/pip）、游戏客户端、UWP 应用和某些不听系统代理话的软件统统接管过来，需要全量接管时再开。"
  - q: "为什么开启 TUN 模式时提示要安装服务模式（Service Mode）？"
    a: "Windows 和 macOS 创建虚拟网卡、改写系统路由表都需要管理员/root 权限。如果不想每次都右键“以管理员身份运行”软件，在“设置 -> Clash 设置 -> 服务模式”里点盾牌图标装一次后台系统服务，以后普通权限打开客户端也能随时秒切 TUN。"
  - q: "每次更新机场订阅，我自己加的分流规则和 DNS 设置全被冲掉了怎么办？"
    a: "千万别直接点“编辑文件”去改主订阅 YAML。在订阅卡片上右键选择“编辑扩展覆写配置（Merge）”或“编辑扩展脚本（Script）”，把你的自定义规则写进覆写里，每次更新订阅时客户端会自动把你的配置叠加到新订阅上面。"
  - q: "为什么 Clash Verge Rev 的默认端口是 7897 而不是以前的 7890？"
    a: "为了避免和机器上残留的旧版 Clash for Windows（7890）冲突，Clash Verge Rev 默认把混合端口定在了 7897。如果你之前在 Git、终端环境变量或浏览器插件里写死了 7890，要么改那些配置里的端口号，要么在 Clash Verge Rev 设置里把端口改回 7890。"
sources:
  - label: "Clash Verge Rev 官方文档与 GitHub Releases"
    type: "官方资料"
    note: "核对 v2.x 界面路径、服务模式安装流程、Merge/Script 覆写机制与默认端口 7897"
  - label: "Mihomo (Clash.Meta) 内核官方文档"
    type: "官方资料"
    note: "核对 YAML 协议字段、fake-ip DNS 模式、TUN 协议栈（system/gvisor/mixed）参数"
  - label: "TiziHelp 桌面端实测环境（Windows 11 / macOS 15）"
    type: "本站独立测试"
    note: "验证 Clash Verge Rev v2.x 订阅导入、通过代理更新、端口冲突排查与规则分流表现"
relatedUrls:
  - title: "机场订阅是什么与导入总指南"
    url: "/subscription/guide/"
  - title: "Windows 科学上网与代理配置专题"
    url: "/platform/windows/"
  - title: "macOS 代理客户端与系统网络配置专题"
    url: "/platform/mac/"
  - title: "Stash 订阅导入与覆写配置教程"
    url: "/subscription/stash/"
prevUrl:
  title: "机场订阅是什么与导入总指南"
  url: "/subscription/guide/"
nextUrl:
  title: "Shadowrocket 小火箭订阅添加教程"
  url: "/subscription/shadowrocket/"
targetUrl: "/subscription/clash/"
---

在桌面端代理工具里，Clash 生态之所以能常年占据半壁江山，靠的不是界面多花哨，而是 **YAML 配置 + 策略组分流** 这套机制太顺手——你只要把机场订阅链接导进去，国内直连、海外走代理、AI 服务切美日、流媒体切港台、广告域名拦截，全都在后台按规则自动跑完，日常几乎不用来回切开关。

但这两年帮人远程修 Clash，我见过太多人还死守着 2023 年停更的 Clash for Windows，或者刚换上 **Clash Verge Rev** 却在 `7897` 端口、服务模式、TUN 网卡、覆写规则这些地方反复踩坑。这篇教程直接以目前跨平台最稳的 **Clash Verge Rev v2.x（Mihomo 内核）** 为主线，把 Windows、macOS、Linux 三端通用的订阅导入、代理更新、规则防覆盖以及一线排障方法一次讲明白。

---

## 版本说明与内核差异

动手之前，先弄清楚你手里装的到底是哪一版 Clash，省得对着菜单找半天找不到对应按钮：

| 客户端分支 | 维护状态 | 默认核心 | 默认混合端口 | 新协议支持（VLESS Reality / Hysteria2 / TUIC） | 建议 |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Clash Verge Rev v2.x** | 活跃维护（推荐主力） | Mihomo (Clash.Meta) | `7897` | 完整支持 | Windows / macOS / Linux 首选 |
| **Clash Nyanpasu** | 活跃维护 | Mihomo / Clash-rs | `7897` | 完整支持 | 界面偏极客，备选方案 |
| **旧版 Clash Verge（原版）** | 已停止维护 | 旧版 Meta / Premium | `7897` | 部分缺失 | 建议直接覆盖升级到 Rev |
| **Clash for Windows (CFW)** | 2023 年底停更 | Clash Premium | `7890` | **不支持** | 淘汰，继续用必遇新订阅解析报错 |
| **ClashX / ClashX Pro** | 已停止维护 | Clash Premium | `7890` | **不支持** | macOS 建议换 Clash Verge Rev 或 ClashX.Meta |

重点提醒一句：现在绝大多数主流机场（包括本站 [机场品牌数据库](/brands/) 中排在前列的 [光年梯](/brands/guangnianti/)、[极连云](/brands/jilianyun/)、[快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[边缘节点](/brands/bianyuan/)、[可信云](/brands/kexinyun/)）都已经广泛部署了 Shadowsocks、Trojan、VLESS 甚至更新的传输层特性。如果你还停留在 CFW 或老版 ClashX，导入订阅时轻则节点缺一半，重则直接报 `unsupported proxy type` 连配置都加载不出来。直接升级到 **Clash Verge Rev** 是最省时间的做法。

---

## 操作前准备

在把订阅链接粘贴进去之前，先花两分钟做好四项前置清理：

1. **下载对应架构的正版安装包**
   前往 Clash Verge Rev 官方 GitHub Releases 页面下载：
   - **Windows 10/11**：绝大多数电脑选 `Clash.Verge_x.x.x_x64-setup.exe`（ARM 笔记本选 `arm64-setup.exe`）。装完不要放在中文路径里，默认路径就行。
   - **macOS**：M1/M2/M3/M4 芯片选 `aarch64.dmg`，老款 Intel Mac 选 `x64.dmg`。拖进 Applications 后如果系统提示“已损坏”或“无法验证开发者”，在终端跑一句 `sudo xattr -r -d com.apple.quarantine "/Applications/Clash Verge.app"` 放行即可。
   - **Linux**：按发行版选 `.deb`、`.rpm` 或 `.AppImage`。
2. **备好 Clash YAML 格式订阅链接**
   登录服务商面板，复制 **“Clash 订阅”**（如果面板只给了一个通用按钮，说明启用了 User-Agent 自动识别，直接复制即可）。注意检查链接以 `https://` 开头，中间没换行、末尾没空格。关于如何分辨 Clash YAML 和 Base64 订阅，可以回头看 [订阅总指南](/subscription/guide/)。
3. **清掉机器上的旧代理残留**
   如果你之前装过 Clash for Windows、V2RayN 或其他加速器，先把它们**彻底退出**（去系统托盘/菜单栏右键 Exit，别只点窗口右上角的叉），并且关掉浏览器里的 SwitchyOmega 等代理扩展，避免抢端口或路由打架。
4. **放行系统防火墙**
   Windows 首次启动 Clash Verge Rev 时，Windows Defender 防火墙通常会弹框问是否允许 `verge-mihomo.exe` 访问网络，把“专用网络”和“公用网络”都勾上再点允许。这一步如果顺手点了取消，后面局域网共享或 TUN 模式会出各种莫名其妙的阻断。

---

## 第一步：导入订阅链接并配置自动更新

### 1. 标准导入流程

1. 打开 Clash Verge Rev，点击左侧导航栏的 **订阅（Profiles）**。
2. 在页面最顶部的 **订阅文件链接（Profile URL）** 输入框里，粘贴你复制的 Clash 订阅地址。
3. 点击右侧的 **导入（Import）** 按钮。
4. 等 2–8 秒，页面下方会出现一张新的配置卡片。正常情况下，卡片上会直接显示配置名、更新时间、**已用/总流量进度条**以及套餐到期日。
5. **关键一步：单击选中新卡片**。很多新手导完就切去开代理了，结果软件还在跑自带的空白默认配置。务必点一下你刚导入的这张卡片，确认左侧亮起了选中边框，才算真正激活。

### 2. 直连拉取失败时的两种解法

如果你的宽带环境屏蔽了机场的主订阅域名，点“导入”后右上角会弹出红字 `timeout` 或 `EOF`。别死磕，按下面两条路走：

- **解法 A（最常用）**：回机场官网公告栏找**备用订阅域名**，或者用手机开热点切一下网络环境，把订阅拉下来之后再切回原宽带。
- **解法 B（借道代理更新）**：如果你本机已经导入了另一家可用的备用订阅（比如买个 [极连云](/brands/jilianyun/) 的 600G 不限时按量包专门放着应急），先激活备用订阅并开启代理，再回到 **订阅** 页面，点右上角 **新建（New）** -> 类型选 **Remote** -> 填好名称和 URL -> 勾选 **通过系统代理更新（Use System Proxy）** 或 **通过 Clash 自身代理更新（With Proxy）**，点保存后再点卡片上的刷新图标，就能借着可用节点把主订阅拉回来。

### 3. 调整自动更新间隔与 User-Agent

1. 右键你刚激活的配置卡片，选择 **编辑信息（Edit Info）**。
2. **更新间隔（Update Interval）**：填入 `720`（单位是分钟，代表 12 小时）或 `1440`（24 小时）。不要填得太小（比如 10 分钟），否则容易触发机场风控限流。
3. **User-Agent（按需填写）**：默认留空会发送 `clash-verge/v2.x`。如果遇到极少数老机场只认 `clash.meta` 或 `ClashforWindows` 才肯下发完整节点，可以在这里把 UA 手动改成 `clash.meta` 测试。
4. 点击 **保存（Save）**。

---

## 第二步：切换规则模式、测速与策略组选择

订阅激活后，点击左侧导航栏的 **代理（Proxies）**，做好三项确认：

1. **锁定运行模式为“规则（Rule）”**
   页面顶部有三个模式标签：
   - **规则（Rule）**：按订阅内置的规则集分流，国内直连、海外走代理，日常 99% 的场景都用它；
   - **全局（Global）**：所有流量不分青红皂白全塞进 `GLOBAL` 策略组里选中的节点，国内网银、视频站都会绕一圈海外，速度变慢还白烧流量，只适合临时排查“某个网站是不是被规则漏判了”；
   - **直连（Direct）**：全部流量直出，不经过任何节点。
2. **执行一次真连接延迟测试**
   展开主策略组（通常叫 `节点选择`、`Proxy` 或机场品牌名），点击策略组右上角的 **闪电图标**（延迟测试）。等几秒钟，每个节点右侧会跳出绿色或橙色的毫秒数（如 `68ms`、`142ms`）。如果显示 `Timeout`，说明该节点当前不可用或维护中。
3. **按业务挑节点，别迷信自动选择**
   - 日常网页、GitHub、文档检索：优先手选延迟低且稳定的香港、日本、新加坡或台湾节点。
   - **AI 工具（ChatGPT / Claude / Gemini）**：如果你订阅里自带 `OpenAI` 或 `AI` 独立策略组，千万别把它指到香港节点（基本必被地区拦截），单独挑一个日本、新加坡、台湾或美国节点挂上去。
   - **关于 `自动选择（Auto / URL-Test）`**：它每隔几分钟会自动测速并切到延迟最低的节点。刷网页很爽，但如果你在写代码挂 SSH、打外服游戏、或者登录对 IP 变动敏感的海外银行/AI 账号，自动切换会导致频繁掉线或触发风控，这时**手动固定一个稳定节点**比自动选择靠谱得多。

---

## 第三步：开启系统代理或 TUN 虚拟网卡，并配置覆写防覆盖

节点选好之后，你的操作系统还不知道要把流量交给 Clash Verge Rev。接下来需要打通流量入口，顺便把后续维护的坑提前填平。

### 方式 A：开启系统代理（日常办公与浏览首选）

1. 点击左侧导航栏的 **设置（Settings）**。
2. 在 **系统设置（System Setting）** 区域，打开 **系统代理（System Proxy）** 开关。
3. 顺手把下面的 **开机自启（Auto Launch）** 和 **静默启动（Silent Start）** 打开，这样以后开机它就默默缩在托盘里干活，不弹窗烦你。
4. **注意绕过列表**：点击 **系统代理** 旁边的设置图标，确保勾选了“使用默认绕过”，或者列表里保留了 `localhost;127.*;10.*;172.16.*;192.168.*` 等局域网段，防止公司内网、路由器后台和本地开发服务（`localhost:3000`）误走代理。

### 方式 B：安装服务模式并开启 TUN 虚拟网卡（开发终端 / 全应用接管）

如果你发现浏览器能上 Google，但 PowerShell 里的 `git clone`、`npm install`、`pip`、`curl`，或者 Steam 商店、Telegram 某些组件、WSL2 依然连不上，原因很简单——这些程序默认不读操作系统的 HTTP 系统代理。这时就需要开 **TUN 模式**：

1. 在 **设置 -> Clash 设置** 里找到 **服务模式（Service Mode）**，点击右侧的 **盾牌图标** 安装系统服务：
   - Windows 会弹出 UAC 管理员授权框，点“是”；
   - macOS 会要求输入开机登录密码，输入后确认。
2. 等盾牌图标变成**绿色激活状态**（部分版本会自动重启一下内核），再回到 **系统设置**，打开 **虚拟网卡模式（TUN Mode）** 开关。
3. **核对 TUN 协议栈与 DNS**：点击 TUN 模式旁边的设置齿轮：
   - 协议栈（Stack）：Windows 推荐 `gVisor` 或 `Mixed`（遇到部分游戏/UDP 转发异常时，切 `System` 往往能立竿见影）；macOS 默认 `Mixed` 或 `System` 都很稳；
   - 开启 **自动路由（Auto Route）** 和 **严格路由（Strict Route）**；
   - DNS 方面确认已启用 `fake-ip` 模式（Mihomo 默认配合 TUN 效果最好，能避免本地 DNS 污染和重复解析延迟）。
4. **小提示**：开了 TUN 模式之后，**可以同时关掉“系统代理”**，也可以保留。我个人习惯开 TUN 时顺手关掉系统代理，省得某些既读系统代理又走网卡的软件在端口上绕弯子，排障时链路也更干净。

### 进阶实战：用 Merge 覆写永久保留自定义分流规则

很多老手都会遇到一个刚需：机场自带的规则里，把公司某个内网域名误判走了代理，或者某个冷门海外小站误判走了直连；如果直接去改订阅 YAML，明天自动更新一跑，全白改了。

Clash Verge Rev 提供了极好用的 **全局/单订阅覆写（Merge）** 功能：

1. 在 **订阅** 页面，右键你当前激活的订阅卡片（或者直接改底部的全局扩展配置），选择 **编辑扩展覆写配置（Merge）**。
2. 在弹出的编辑器里写入标准 Mihomo Merge 语法。注意：要用 `prepend-rules` 把自定义规则插到原订阅最前面，因为 Clash 规则是**自上而下首次命中即停止**的：

```yaml
# 在原订阅所有规则的最前面插入自定义规则
prepend-rules:
  # 强制指定 AI 与开发站点走指定策略组（注意策略组名要与你的订阅一致）
  - DOMAIN-SUFFIX,claude.ai,节点选择
  - DOMAIN-SUFFIX,anthropic.com,节点选择
  - DOMAIN-SUFFIX,cursor.sh,节点选择
  # 强制公司内网或本地 NAS 域名直连，不走代理
  - DOMAIN-SUFFIX,corp.mycompany.internal,DIRECT
  - IP-CIDR,192.168.10.0/24,DIRECT,no-resolve

# 如需固定补充防污染 DNS，可在此覆盖（按需启用）
dns:
  enable: true
  enhanced-mode: fake-ip
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "localhost.ptlogin2.qq.com"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
```

3. 按 `Ctrl + S`（macOS `Cmd + S`）保存。Clash Verge Rev 会立刻做一次 YAML 语法检查并热重载。
4. **避坑提醒**：上面例子里的 `节点选择` 必须和你当前订阅里的主策略组名称**一字不差**（区分大小写，带 Emoji 的话 Emoji 也不能漏）。如果原订阅里叫 `Proxy` 或 `🚀 节点选择`，照着改过来就行，否则重载时会直接报错回滚。

如果你需要更复杂的动态逻辑（比如批量给所有订阅自动追加一个“低倍率节点”筛选组，或者统一剔除名字里带“官网/过期”的假节点），可以右键订阅选 **编辑扩展脚本（Script）** 用 JavaScript 对 `config` 对象做编程改写，原理同样是热叠加、更新不丢失。

---

## 操作完成后的验证

配置跑起来后，用下面三个硬指标确认整条链路没有隐性毛病：

1. **检查 Clash Verge Rev 实时连接表**
   点击左侧 **连接（Connections）**。打开浏览器访问 `https://github.com` 和 `https://www.google.com`，回到连接页顶部搜索 `github` 或 `google`。正常情况下，你能看到对应的 TCP 连接，右侧“链路（Chains）”列显示为你选中的海外节点名，规则列显示命中了 `MATCH` 或对应的代理规则。
2. **核对国内直连与内网畅通**
   打开 `https://www.baidu.com` 或 `https://www.bilibili.com`，在连接页确认它们的链路显示为 **`DIRECT`**；如果家里有路由器后台（如 `192.168.1.1`）或 NAS，顺手打开看一眼，确认没被代理截胡。
3. **终端实测代理端口（排查 CLI / 开发工具必做）**
   在设置里确认你的混合端口（默认 `7897`），然后在 PowerShell 或终端执行下面这条命令：

```bash
curl -x http://127.0.0.1:7897 -I https://www.google.com
```

如果终端干脆利落地吐出 `HTTP/1.1 200 Connection established` 紧接着 `HTTP/2 200`，说明本地监听端口、内核转发和远端节点链路全部打通。如果你开启了 TUN 模式，甚至可以去掉 `-x http://127.0.0.1:7897` 直接跑 `curl -I https://www.google.com`，同样返回 `200` 就证明虚拟网卡已经接管了终端流量。

---

## 进阶实战：JavaScript 脚本覆写、DNS 深度调优与多平台排坑

基础导入、系统代理和 Merge 覆写跑稳之后，如果你想把 Clash Verge Rev 真正调教成“装完半年不用管”的桌面生产环境，下面这五块一线实战技巧能帮你省掉大量隐性麻烦。

### 1. 用 JavaScript 扩展脚本（Script）自动清洗订阅与定制分组

Merge 覆写适合静态加减规则，但碰到下面两种常见痛点，用 Merge 就不够顺手了：
- 机场订阅里混进了“剩余流量：98G”、“套餐到期：2026-12-31”、“最新官网：xxx”这类提示性假节点，每次开自动选择或测速都在报错；
- 机场自带的策略组里没有专门的“AI 专用”分组，你想自动把所有名字里带 `日本`、`新加坡`、`美国`、`台湾` 的节点抽出来，拼成一个独立的 `AI-Route` 分组，并且每次更新订阅后自动重新生成。

在 Clash Verge Rev 里右键当前订阅卡片 -> **编辑扩展脚本（Script）**，把下面这段实战脚本改改关键词放进去即可（它会在每次加载和更新订阅时动态改写内存中的 `config` 对象，完全不破坏原订阅）：

```javascript
function main(config) {
  // 1. 自动过滤掉包含流量、到期、官网等字样的非真实代理节点
  const excludeKeywords = ["剩余流量", "套餐到期", "官网", "重置", "到期", "过期"];
  if (Array.isArray(config.proxies)) {
    config.proxies = config.proxies.filter((p) => {
      return !excludeKeywords.some((kw) => p.name && p.name.includes(kw));
    });
  }

  // 2. 自动筛选出适合 AI 服务的地区节点（避开香港）
  const aiRegions = ["日本", "新加坡", "美国", "台湾", "JP", "SG", "US", "TW"];
  const aiProxies = (config.proxies || [])
    .map((p) => p.name)
    .filter((name) => aiRegions.some((r) => name.includes(r)));

  // 3. 动态插入一个独立的 AI 专用策略组
  if (aiProxies.length > 0 && Array.isArray(config["proxy-groups"])) {
    config["proxy-groups"].unshift({
      name: "AI-专用节点",
      type: "select",
      proxies: aiProxies,
    });

    // 4. 在所有规则最前面插入 AI 域名指向该分组
    const aiRules = [
      "DOMAIN-SUFFIX,openai.com,AI-专用节点",
      "DOMAIN-SUFFIX,chatgpt.com,AI-专用节点",
      "DOMAIN-SUFFIX,claude.ai,AI-专用节点",
      "DOMAIN-SUFFIX,anthropic.com,AI-专用节点",
      "DOMAIN-SUFFIX,gemini.google.com,AI-专用节点",
    ];
    config.rules = [...aiRules, ...(config.rules || [])];
  }

  return config;
}
```

保存后回到 **代理（Proxies）** 页面，你会发现最顶上自动多出了一个 `AI-专用节点` 分组，里面干干净净全是美/日/新/台节点，而且无论机场以后怎么增删改节点名，脚本都会在下一次更新订阅时自动帮你重新归类，一劳永逸。

### 2. 彻底搞懂 `fake-ip` 与 `redir-host`：为什么有些软件一开 TUN 就异常

很多用户开启 TUN 模式后，发现网页、Git、Steam 全都飞快，但唯独公司的 SSL VPN、某些银行网银控件、或者本地局域网里的 NAS 映射突然连不上了。这背后的核心原因几乎都出在 DNS 模式上：

- **`fake-ip` 模式（Mihomo + TUN 默认推荐）**：当你的电脑向 Clash 请求解析 `google.com` 时，Clash 不会傻等远端 DNS 返回真实 IP，而是瞬间塞给操作系统一个保留段的虚假内网 IP（默认 `198.18.0.1/16`），并在内存里记下“这个假 IP 对应 `google.com`”。等浏览器把数据包发到这个假 IP 时，Clash 再直接拿着原始域名去匹配分流规则，并把域名原封不动交给海外落地节点去解析。**好处是零本地 DNS 污染、首屏响应极快、彻底杜绝 DNS 泄漏**；**副作用**是如果某个本地软件（例如企业 VPN 客户端、某些联机游戏反作弊程序、或局域网设备发现协议）拿到 `198.18.x.x` 后自己去做 IP 校验或绑定，就会当场报错。
- **`redir-host` 模式**：先真实解析出目标域名的 IP 返回给系统，再通过反查缓存还原域名做分流。它对本地特殊软件兼容性略好，但在国内复杂网络环境下更容易受到本地 DNS 污染和解析延迟拖累，而且如果规则里有很多 `IP-CIDR` 判断，容易触发额外查询。

**工程最佳实践**：日常坚持用 **`fake-ip`**，遇到极少数不兼容假 IP 的软件或内网域名，不要整机退回 `redir-host`，而是把它们的域名精准加进 Merge 覆写的 `dns.fake-ip-filter` 白名单里。这样 99% 的流量享受 `fake-ip` 的极速和防泄漏，那 1% 的特殊软件也能拿到真实 IP 正常干活。

### 3. Windows、macOS、Linux 三端实操差异备忘

虽然 Clash Verge Rev 界面在三大系统上几乎长得一模一样，但底层网络机制完全不同，踩坑点也各有侧重：

- **Windows 10 / 11**：
  - 混合端口监听在 `127.0.0.1:7897`。如果开了 Hyper-V、Docker Desktop 或 WSL2，宿主机开 TUN 时容易和虚拟交换机抢路由。Win11 22H2 以上强烈建议在用户目录 `.wslconfig` 里加上 `networkingMode=mirrored` 和 `autoProxy=true`，让 WSL2 直接镜像宿主机网络，省去手动查宿主机 IP 和放行防火墙的麻烦。
  - Windows 防火墙和第三方安全软件最爱拦服务模式和 `verge-mihomo.exe`，装完立刻把安装目录加进排除项是最省心的预防针。
- **macOS（Apple Silicon / Intel）**：
  - 首次运行非 App Store 签名的开源 `.dmg` 应用时，系统 Gatekeeper 会报“已损坏无法打开”，这不是安装包坏了，终端执行 `sudo xattr -r -d com.apple.quarantine "/Applications/Clash Verge.app"` 即可正常启动。
  - macOS 开启 TUN 后会在系统底层拉起 `utun` 虚拟接口。如果你平时同时用 Surge、Tailscale 或公司 Cisco AnyConnect，切换使用前先关掉另一方的虚拟网卡，避免 `utun` 路由表互相覆盖导致全部断流。
  - macOS 的“系统设置 -> 网络 -> 代理”有时在休眠唤醒后会出现小概率状态不同步，如果唤醒发现浏览器上不去，把 Clash Verge Rev 的“系统代理”开关关一下再开就能瞬间刷新。
- **Linux（Ubuntu / Debian / Arch / Fedora）**：
  - GNOME / KDE 桌面环境下，打开“系统代理”会自动写入桌面环境变量；但终端里的 `apt`、`curl`、`git`、`docker` 往往只认 `http_proxy` / `https_proxy` 环境变量，或者必须开启 TUN 模式才能接管。
  - 在 Linux 上安装服务模式（Service Mode）需要 `systemd` 支持，且可能需要手动给内核二进制文件赋 `cap_net_admin,cap_net_bind_service` 权限；对于无桌面的纯终端或服务器环境，更推荐直接用开源 `mihomo` 二进制配合 `systemd` 单元文件运行。

### 4. 把电脑的 Clash Verge Rev 共享给局域网里的游戏机和手机

家里买了 Switch、PS5、Xbox，或者买了一台不想折腾外区 ID 的备用手机/电视盒子，其实根本不需要在每台设备上都买客户端，直接把开着 Clash Verge Rev 的电脑当成局域网代理网关就行：

1. 进入 Clash Verge Rev 左侧 **设置 -> Clash 设置**，打开 **允许局域网连接（Allow LAN）** 开关。
2. 记下你的混合端口（默认 `7897`），再查一下这台电脑在家里路由器里的局域网 IP（Windows 终端跑 `ipconfig`，macOS 跑 `ifconfig en0`，比如 `192.168.1.105`）。
3. **放行入站防火墙**：Windows 上务必确认 Windows Defender 防火墙允许 `verge-mihomo.exe` 在“专用网络”下接收外部入站连接，否则游戏机连 `192.168.1.105:7897` 会直接被电脑挡在门外。
4. 在 Switch、PS5 或手机的 Wi-Fi 设置里，找到“代理服务器 -> 手动”，服务器填 `192.168.1.105`，端口填 `7897`，保存即可。此时这些设备的海外流量就会自动借道你电脑上的 Clash 规则分流出去，下载更新和联机都能提速。
5. **安全提醒**：这个开关只在家里的信任 Wi-Fi 下开；带着笔记本去咖啡馆、酒店或机场连公共 Wi-Fi 时，**务必把“允许局域网连接”关掉**，防止同一热点下的陌生人扫到你的 `7897` 端口白嫖流量。

### 5. 多机场并存与日常维护节奏

Clash Verge Rev 的 **订阅（Profiles）** 页面天生支持存放多张配置卡片，而且彼此的 Merge 覆写和自动更新间隔完全独立。成熟的桌面端习惯，是在列表里常备两张卡片：一张主力月付（日常高频使用，比如 [光年梯](/brands/guangnianti/)、[快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[边缘节点](/brands/bianyuan/) 或 [可信云](/brands/kexinyun/)），另一张放不限时按量备用包（比如 [极连云](/brands/jilianyun/) 的 600G 不限时套餐）。平时主力卡片开着 12 小时自动更新；哪天晚高峰遇到主力线路临时割接或主订阅域名异常，鼠标点一下备用卡片 1 秒切过去就能继续开会、提交代码，等空闲了再勾选“通过代理更新”把主力订阅拉回来。这种低成本的双活习惯，比四处找所谓“永不宕机神仙机场”靠谱得多。

### 6. 三个真实排障案例：为什么“测速全绿却打不开网页”

很多新手最崩溃的瞬间不是报红字，而是界面上一片绿油油的 `65ms`，可浏览器照样转圈打不开。下面三个现场案例是我日常远程排障撞见最多的，对照自查能少走很多弯路：

- **案例一：浏览器开了自带的“安全 DNS（DoH）”抢了 Clash 的解析权**
  Chrome 和 Edge 在某些版本会默认开启“使用安全 DNS”，如果里面配了海外 DoH 或被运营商干扰的 DoH，浏览器就会绕过操作系统的 DNS 直接往外发解析请求，结果在 Clash 的“连接”页里根本看不到域名，全变成了一堆裸 IP，导致基于域名的分流规则大批失效。解决办法很简单：在浏览器设置里搜“安全 DNS”，日常搭配 Clash 系统代理或 TUN 使用时把它关闭，把 DNS 解析权统一交回给 Mihomo 内核处理。
- **案例二：旧版浏览器代理插件（SwitchyOmega / ZeroOmega）端口写死在 `7890`**
  很多从 Clash for Windows 迁移过来的老用户，电脑上早年装过 SwitchyOmega，并且把情景模式写死指向了 `127.0.0.1:7890`。换装 Clash Verge Rev 后，默认混合端口变成了 `7897`，结果系统代理开关虽然亮着，浏览器却依然死磕已经没人监听的 `7890`，报错 `ERR_PROXY_CONNECTION_FAILED`。只要把插件里的端口改成 `7897`，或者把插件切换为“系统代理”模式，页面立刻秒开。
- **案例三：订阅里混了大量过期 UDP/QUIC 握手缓存，导致 YouTube 或某些网页半残**
  如果你在浏览器里访问 Google 或 YouTube 偶尔出现“网页骨架出来了但视频封面刷不出来、评论区转圈”，大概率是浏览器的 HTTP/3（QUIC，走 UDP 443）在当前节点或运营商宽带下遭遇了 UDP 限速（QoS）。除了在 Clash Verge Rev 里换一个对 UDP 转发更友好的节点外，也可以在 Merge 覆写里加一条 `AND,((NETWORK,UDP),(DST-PORT,443)),REJECT` 强制让浏览器回落到更稳定的 TCP/TLS 通道，画面卡顿往往当场消失。

### 7. 订阅安全与定期维护习惯

最后留四条日常维护习惯，能让你的 Clash Verge Rev 跑上一年都不出乱子：

1. **每隔两三个月去 GitHub Releases 扫一眼新版本**：Mihomo 内核会持续修补协议兼容性和安全漏洞，覆盖安装新版本不会丢失你现有的订阅和 Merge/Script 覆写；升级前顺手在设置里导出一次备份，或者确认你的 Merge 覆写文件已经保存妥当。
2. **定期清理已经过期不续费的废订阅卡片**：把不用的旧卡片删掉，避免后台定时任务反复去请求失效域名在日志里刷屏报错，同时也能让订阅列表保持清爽。
3. **绝对不要泄露明文订阅链接与导出配置**：不要把电脑上导出的完整 YAML 文件或带完整 `token=` 参数的报错截图发到微信群或论坛；一旦不小心外泄，第一时间去机场后台重置订阅链接，再回 Clash Verge Rev 的“编辑信息”里把新 URL 换上去点刷新即可彻底止损。
4. **善用系统托盘右键菜单提速日常操作**：平时切规则/全局模式、开关系统代理、开关 TUN 虚拟网卡，甚至快速切换主策略组节点，其实完全不用把 Clash Verge Rev 主窗口点开——直接右键 Windows 任务栏右下角（或点击 macOS 顶部菜单栏）的托盘图标，所有高频开关都在二级菜单里一触即达。如果你平时既用电脑又用 iPhone，建议把电脑上的 Clash Verge Rev 和手机上的 [Stash](/subscription/stash/) 或 [Shadowrocket](/subscription/shadowrocket/) 搭配同一套主备机场订阅使用，桌面与移动端的分流逻辑高度一致，排错和日常维护都会省心很多。

### 8. Proxy Providers（外部节点集）与普通订阅的边界

有些进阶玩家会在网上看到所谓“多机场聚合配置”，底层用的是 Mihomo 的 `proxy-providers` 字段，把两三家机场的订阅合并写进同一份本地 YAML 里，再自己写策略组把不同机场的香港节点、日本节点聚在一起测速。这套方案确实灵活，但维护门槛也明显更高——只要其中一家机场的订阅接口偶发超时或语法不规范，或者你本地手写的规则集 URL 在 GitHub 抽风，整份聚合配置重载时就可能受牵连。对于绝大多数追求省心、稳定的用户来说，**在 Clash Verge Rev 的“订阅（Profiles）”里分别导入主备两家机场的原生订阅卡片，再配合一份通用的全局 Merge 覆写放行内网和置顶 AI 域名**，已经能兼顾稳定、灵活与零维护成本，远比折腾复杂的聚合模板更实用。

---

## 常见错误

下面这六个问题，是我在 Windows 和 macOS 上帮人修 Clash Verge Rev 时撞见频率最高的：

1. **错误 1：导入订阅报错 `failed to parse yaml` / `invalid config` / `yaml: line X: mapping values are not allowed`**
   本质是拿回来的文本根本不是合法 Clash YAML——最常见的是粘贴了 Base64 通用订阅、粘贴了机场面板网页地址，或者订阅域名被运营商劫持返回了一段 HTML 警告页。
2. **错误 2：打开系统代理后，所有网页（包括百度）全部打不开，浏览器报 `ERR_PROXY_CONNECTION_FAILED`**
   系统代理已经指向了 `127.0.0.1:7897`，但内核根本没在监听这个端口。多半是内核启动崩溃、`7897` 端口被别的程序占了，或者杀毒软件把 `verge-mihomo.exe` 悄悄隔离了。
3. **错误 3：节点测速一整页全是 `Timeout`，或者选完节点网页一直转圈**
   常见于本地时钟偏差太大、测速地址本身在当前网络下抽风、机场套餐到期/流量归零，或者是电脑同时挂着企业 VPN 抢了路由。
4. **错误 4：异常退出或蓝屏重启后，电脑彻底断网（微信还能发消息，浏览器全挂）**
   Clash Verge Rev 被任务管理器强杀或系统异常关机，来不及在退出钩子里帮你关掉 Windows/macOS 的系统代理开关，浏览器傻傻地还在往已关闭的 `127.0.0.1:7897` 发请求。
5. **错误 5：开启 TUN 模式后，部分国内网银 U 盾、微信 PC 端图片加载变慢，或 WSL2 无法联网**
   通常是 `fake-ip` 返回的 `198.18.x.x` 虚拟 IP 与某些对真实 IP 敏感的本地软件冲突，或者 Windows 的 Hyper-V/WSL2 虚拟交换机与 TUN 网卡的路由跃点数打架。
6. **错误 6：点“服务模式”安装失败，或者装完依然显示灰色未激活**
   Windows 权限被第三方安全管家（如 360、火绒严苛模式）拦截，或者安装路径里包含中文字符/空格导致系统服务注册失败。

---

## 解决方法

对着报错现象，直接按下面的步骤逐条处理：

| 故障现象 | 实操排查与修复步骤 |
| :--- | :--- |
| **YAML 解析失败 / HTML 报错页** | 1. 回到机场面板确认复制的是 **Clash 专用订阅**，V2Board/Xboard 面板可尝试在链接末尾加上 `&flag=meta`；<br>2. 把订阅链接贴到浏览器隐身窗口打开（若能下载），用记事本打开下载的文件，开头必须是 `port:`、`mixed-port:` 或 `proxies:`；如果看到 `<html>` 说明域名被拦截或链接填错，如果是一整行无空格乱码说明它是 Base64，需更换正确链接。 |
| **内核未启动 / `ERR_PROXY_CONNECTION_FAILED`** | 1. 进入 **设置 -> Clash 设置 -> Clash 内核**，确认选中的是 `Mihomo` 且点击“重启内核”不报错；<br>2. 进入 **端口设置**，把 `7897` 改成 `17897` 保存重试，排除端口占用；<br>3. 打开 Windows 安全中心“保护历史记录”，如果看到 `verge-mihomo.exe` 被拦截，立即还原并将 Clash Verge 安装目录加入排除项。 |
| **全部节点 `Timeout`** | 1. 先同步系统网络时间（误差控制在 1 分钟内）；<br>2. 进入 **设置 -> Verge 设置 -> 默认延迟测试地址**，改成 `https://www.gstatic.com/generate_204` 或 `http://cp.cloudflare.com/generate_204` 再测；<br>3. 去机场面板确认流量未耗尽、套餐未过期。 |
| **强退后浏览器断网** | **Windows**：打开“设置 -> 网络和 Internet -> 代理 -> 手动设置代理 -> 编辑”，关掉“使用代理服务器”并保存；<br>**macOS**：打开“系统设置 -> 网络 -> 当前 Wi-Fi/以太网 -> 详细信息 -> 代理”，取消勾选网页代理、安全网页代理和 SOCKS 代理并点好。 |
| **TUN 模式与国内软件/WSL2 冲突** | 1. 把冲突软件的域名加进 Merge 覆写的 `dns.fake-ip-filter` 列表里，让它们拿到真实 IP；<br>2. WSL2 用户建议在 `%USERPROFILE%\.wslconfig` 中配置 `networkingMode=mirrored`（Win11 22H2+ 支持镜像网络模式），能完美兼容宿主机 Clash TUN；<br>3. 遇到特定国内网银插件异常，临时关掉 TUN 切回普通系统代理即可。 |
| **服务模式安装失败** | 1. 确认 Clash Verge Rev 安装在**纯英文路径**下；<br>2. 暂时退出第三方安全软件的注册表/服务拦截，右键以管理员身份运行一次 Clash Verge Rev 再点盾牌安装；<br>3. 若曾装过旧版服务冲突，先在“服务模式”弹窗里点一次 **卸载（Uninstall）**，重启软件后再点 **安装（Install）**。 |

如果你的主力机场在晚高峰出现大面积超时，或者想配一条高性价比的备用订阅放在 Clash Verge Rev 里随时切换，可以去本站 [机场品牌数据库](/brands/) 对比各家实情：轻度办公或想低成本试错可以看 [光年梯](/brands/guangnianti/)（89 元/年每月 50G，基础月付 18 元/120G）和 [快狸](/brands/kuaili/)（15 元/50G 起步，灵狸 35 元/250G）；需要不限时按量备用或者 1T 大流量档可以看 [极连云](/brands/jilianyun/)；偏好规整月付梯度或大配额月付则可以参考 [速界](/brands/sujie/)、[边缘节点](/brands/bianyuan/) 与 [可信云](/brands/kexinyun/)。所有这些标准订阅在 Clash Verge Rev 里都能直接按上面的步骤一键跑通。
