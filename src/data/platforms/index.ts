export interface PlatformProfile {
  id: 'windows' | 'mac' | 'android' | 'ios' | 'linux';
  code: string;
  label: string;
  pageUrl: string;
  summary: string;
  recommendedClients: { name: string; role: string; url: string }[];
  tutorials: { title: string; url: string }[];
  commonIssues: { title: string; url: string }[];
}

export const PLATFORMS_DATA: PlatformProfile[] = [
  {
    id: 'windows',
    code: 'OS-01',
    label: 'Windows',
    pageUrl: '/platform/windows/',
    summary: 'Windows 10 / 11 桌面环境优先推荐 Clash Verge Rev（Mihomo 内核）或 V2RayN，兼顾系统代理与 TUN 虚拟网卡模式。',
    recommendedClients: [
      { name: 'Clash Verge Rev', role: '主力推荐（Mihomo 内核 / 规则分流）', url: '/clients/clash-verge/' },
      { name: 'V2RayN', role: '轻量多核（Xray / sing-box 兼容）', url: '/clients/v2rayn/' },
      { name: 'sing-box', role: '进阶统一内核（JSON 规则集）', url: '/clients/sing-box/' },
    ],
    tutorials: [
      { title: 'Clash / Clash Verge 订阅导入完整步骤', url: '/subscription/clash/' },
      { title: 'V2RayN 订阅配置与路由设置指南', url: '/subscription/v2rayn/' },
      { title: 'Windows 机场客户端选型与配置专题', url: '/platform/windows/' },
    ],
    commonIssues: [
      { title: '关闭软件后系统代理残留导致断网修复', url: '/help/system-proxy/' },
      { title: '开启 TUN 模式需要管理员权限与服务模式排查', url: '/help/tun/' },
      { title: 'DNS 缓存与 FakeIP 198.18.0.x 冲突解决', url: '/help/dns/' },
    ],
  },
  {
    id: 'mac',
    code: 'OS-02',
    label: 'Mac',
    pageUrl: '/platform/mac/',
    summary: 'macOS（Apple Silicon M 系列与 Intel）推荐 Clash Verge Rev 或 Stash，支持系统网络代理与增强型虚拟网卡分流。',
    recommendedClients: [
      { name: 'Clash Verge Rev', role: '免费开源主力（支持 ARM64 与 Intel）', url: '/clients/clash-verge/' },
      { name: 'Stash', role: '原生 macOS/iOS 生态同步（Clash 规则兼容）', url: '/clients/stash/' },
      { name: 'sing-box', role: 'App Store 原生版与 CLI 方案', url: '/clients/sing-box/' },
    ],
    tutorials: [
      { title: 'Mac 机场客户端推荐与 macOS 配置指南', url: '/platform/mac/' },
      { title: 'Clash Verge Rev 订阅导入教程', url: '/subscription/clash/' },
      { title: 'Stash 订阅导入与覆写配置步骤', url: '/subscription/stash/' },
    ],
    commonIssues: [
      { title: 'macOS “已损坏无法打开” 与签名授权排查', url: '/platform/mac/' },
      { title: '终端命令行不走系统代理与 TUN 接管', url: '/help/tun/' },
      { title: '节点全部超时与本地时间偏差排查', url: '/help/timeout/' },
    ],
  },
  {
    id: 'android',
    code: 'OS-03',
    label: 'Android',
    pageUrl: '/platform/android/',
    summary: '安卓手机与平板推荐 v2rayNG（轻量稳定、开源免费）或 Clash Meta for Android / sing-box，配置时需注意系统省电白名单。',
    recommendedClients: [
      { name: 'v2rayNG', role: '主流开源首选（支持 Xray 与多协议）', url: '/clients/v2rayng/' },
      { name: 'Clash Meta (Mihomo)', role: 'Clash 规则体系安卓客户端', url: '/clients/clash-meta/' },
      { name: 'sing-box', role: '新一代全协议安卓原生客户端', url: '/clients/sing-box/' },
    ],
    tutorials: [
      { title: 'v2rayNG 订阅导入与分应用代理教程', url: '/subscription/v2rayng/' },
      { title: '安卓机场客户端对比与后台保活指南', url: '/platform/android/' },
      { title: '机场订阅导入通用流程', url: '/subscription/guide/' },
    ],
    commonIssues: [
      { title: '锁屏断流与国产 ROM 后台杀进程排查', url: '/platform/android/' },
      { title: '订阅更新失败与链接格式不匹配排查', url: '/help/subscription/' },
      { title: '移动蜂窝网络下延迟过高优化方法', url: '/help/latency/' },
    ],
  },
  {
    id: 'ios',
    code: 'OS-04',
    label: 'iOS',
    pageUrl: '/platform/ios/',
    summary: 'iPhone 与 iPad 需使用非中国大陆区 Apple ID 在 App Store 下载 Shadowrocket（小火箭）、Quantumult X 或 Stash。',
    recommendedClients: [
      { name: 'Shadowrocket (小火箭)', role: '入门性价比高，几乎所有机场原生支持', url: '/clients/shadowrocket/' },
      { name: 'Stash', role: '原生兼容 Clash YAML 订阅配置', url: '/clients/stash/' },
      { name: 'Quantumult X', role: '高阶分流策略、重写与脚本玩家首选', url: '/clients/quantumult-x/' },
    ],
    tutorials: [
      { title: 'Shadowrocket 小火箭订阅添加完整步骤', url: '/subscription/shadowrocket/' },
      { title: 'Stash 订阅导入与规则配置教程', url: '/subscription/stash/' },
      { title: 'iOS / iPhone 客户端对比与选择专题', url: '/platform/ios/' },
    ],
    commonIssues: [
      { title: '小火箭提示订阅无效或节点为空排查', url: '/help/subscription/' },
      { title: '节点连通测试有延迟但网页无法打开', url: '/help/connection/' },
      { title: 'iOS 切换 Wi-Fi / 5G 后 DNS 解析异常', url: '/help/dns/' },
    ],
  },
  {
    id: 'linux',
    code: 'OS-05',
    label: 'Linux',
    pageUrl: '/platform/linux/',
    summary: 'Linux 桌面与服务器环境支持 Clash Verge Rev（AppImage/deb）、Mihomo 核心及 sing-box systemd 服务，兼顾图形界面与无头终端。',
    recommendedClients: [
      { name: 'Clash Verge Rev', role: 'Linux 桌面图形界面（deb / AppImage / rpm）', url: '/clients/clash-verge/' },
      { name: 'sing-box', role: '服务器与命令行主力（原生 systemd 集成）', url: '/clients/sing-box/' },
      { name: 'Clash Meta (Mihomo)', role: '轻量内核 + Web UI 远程控制', url: '/clients/clash-meta/' },
    ],
    tutorials: [
      { title: 'Linux 桌面与终端代理客户端配置指南', url: '/platform/linux/' },
      { title: 'sing-box 架构与 JSON 配置说明', url: '/clients/sing-box/' },
      { title: 'Clash Meta / Mihomo 内核知识百科', url: '/clients/clash-meta/' },
    ],
    commonIssues: [
      { title: 'curl / git / apt 终端不走代理与环境变量配置', url: '/platform/linux/' },
      { title: 'Linux TUN 虚拟网卡权限与路由表排查', url: '/help/tun/' },
      { title: 'systemd-resolved 与 FakeIP DNS 冲突处理', url: '/help/dns/' },
    ],
  },
];
