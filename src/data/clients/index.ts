export interface ClientSummary {
  code: string;
  name: string;
  slug: string;
  url: string;
  platforms: string;
  core: string;
  status: string;
  summary: string;
}

export const CLIENTS_CATALOG: ClientSummary[] = [
  { code: 'CL-01', name: 'Clash', slug: 'clash', url: '/clients/clash/', platforms: '跨平台体系', core: 'Clash / Mihomo', status: '体系总览', summary: '了解 Clash 规则生态、原版停更背景与现代 Mihomo 继承方案。' },
  { code: 'CL-02', name: 'Clash Verge Rev', slug: 'clash-verge', url: '/clients/clash-verge/', platforms: 'Win / Mac / Linux', core: 'Mihomo', status: '主力推荐', summary: '当前桌面端活跃维护的开源 GUI 客户端，支持覆写与 TUN 模式。' },
  { code: 'CL-03', name: 'Clash Meta (Mihomo)', slug: 'clash-meta', url: '/clients/clash-meta/', platforms: '全平台内核', core: 'Mihomo', status: '活跃维护', summary: '原版 Clash 的社区主力继承内核，支持 VLESS、Hysteria2 与 TUIC。' },
  { code: 'CL-04', name: 'Clash for Windows', slug: 'clash-for-windows', url: '/clients/clash-for-windows/', platforms: 'Windows / Mac', core: '原版 Clash', status: '已停止维护', summary: '历史流行客户端归档说明、安全风险提示与平滑迁移指南。' },
  { code: 'CL-05', name: 'Shadowrocket', slug: 'shadowrocket', url: '/clients/shadowrocket/', platforms: 'iOS / iPadOS', core: '独立引擎', status: 'iOS 首选', summary: '俗称“小火箭”，iOS 端兼容性最广、上手门槛最低的付费客户端。' },
  { code: 'CL-06', name: 'Quantumult X', slug: 'quantumult-x', url: '/clients/quantumult-x/', platforms: 'iOS / macOS', core: '独立引擎', status: '进阶推荐', summary: '适合需要精细分流、MITM 重写与自定义脚本的苹果生态用户。' },
  { code: 'CL-07', name: 'Stash', slug: 'stash', url: '/clients/stash/', platforms: 'iOS / macOS / tvOS', core: 'Clash 兼容', status: '苹果生态', summary: '原生支持 Clash YAML 订阅格式与规则覆写的全苹果端工具。' },
  { code: 'CL-08', name: 'V2RayN', slug: 'v2rayn', url: '/clients/v2rayn/', platforms: 'Windows / Linux / Mac', core: 'Xray / sing-box', status: '主力推荐', summary: '老牌轻量客户端，支持多内核切换与原生 VLESS/Reality 协议。' },
  { code: 'CL-09', name: 'v2rayNG', slug: 'v2rayng', url: '/clients/v2rayng/', platforms: 'Android', core: 'Xray-core', status: '安卓首选', summary: 'Android 端开源免费主力客户端，支持分应用代理与多协议订阅。' },
  { code: 'CL-10', name: 'sing-box', slug: 'sing-box', url: '/clients/sing-box/', platforms: '全平台', core: 'sing-box', status: '新一代内核', summary: '统一协议栈与高性能规则集平台，适合全平台一致配置与服务器部署。' },
];
