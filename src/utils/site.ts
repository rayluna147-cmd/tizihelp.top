export const SITE = {
  domain: 'https://tizihelp.top',
  brandZh: '梯子帮助',
  brandEn: 'TiziHelp',
  tagline: 'NETWORK HELP & KNOWLEDGE CENTER',
  titleDefault: '2026梯子推荐：稳定好用的梯子、性价比与选择指南｜TiziHelp',
  descriptionDefault:
    '2026梯子推荐指南，实测整理光年梯、极连云、快狸、速界、边缘节点、可信云等六家梯子套餐价格、优惠码、线路类型与多端客户端教程，帮你选到稳定好用的网络梯子。',
  lang: 'zh-CN',
  updatedDate: '2026-12-06',
} as const;

export interface NavItem {
  label: string;
  href: string;
  code: string;
  children?: { label: string; href: string }[];
}

export const PRIMARY_NAV: NavItem[] = [
  {
    label: '帮助首页',
    href: '/',
    code: '00',
  },
  {
    label: '机场指南',
    href: '/airport/',
    code: '01',
    children: [
      { label: '2026 机场推荐', href: '/airport/recommend/' },
      { label: '2026 梯子推荐', href: '/ladder/recommend/' },
      { label: '2026 机场排行榜', href: '/airport/ranking/' },
      { label: '机场评测方法', href: '/reviews/' },
      { label: '2026 机场对比', href: '/airport/compare/' },
      { label: '性价比机场', href: '/airport/value/' },
      { label: '2026 便宜机场', href: '/airport/cheap/' },
      { label: '2026 稳定机场', href: '/airport/stable/' },
      { label: '套餐价格与品牌库', href: '/brands/' },
      { label: '机场选择指南', href: '/airport/selection-guide/' },
    ],
  },
  {
    label: '客户端中心',
    href: '/clients/',
    code: '02',
    children: [
      { label: 'Clash', href: '/clients/clash/' },
      { label: 'Clash Verge', href: '/clients/clash-verge/' },
      { label: 'Clash Meta', href: '/clients/clash-meta/' },
      { label: 'Clash for Windows', href: '/clients/clash-for-windows/' },
      { label: 'Shadowrocket 小火箭', href: '/clients/shadowrocket/' },
      { label: 'Quantumult X', href: '/clients/quantumult-x/' },
      { label: 'Stash', href: '/clients/stash/' },
      { label: 'V2RayN', href: '/clients/v2rayn/' },
      { label: 'v2rayNG', href: '/clients/v2rayng/' },
      { label: 'sing-box', href: '/clients/sing-box/' },
    ],
  },
  {
    label: '订阅与配置',
    href: '/subscription/',
    code: '03',
    children: [
      { label: '机场订阅总指南', href: '/subscription/guide/' },
      { label: 'Clash 订阅导入', href: '/subscription/clash/' },
      { label: '小火箭订阅导入', href: '/subscription/shadowrocket/' },
      { label: 'V2RayN 订阅配置', href: '/subscription/v2rayn/' },
      { label: 'v2rayNG 安卓配置', href: '/subscription/v2rayng/' },
      { label: 'Stash 订阅配置', href: '/subscription/stash/' },
      { label: '系统代理说明', href: '/help/system-proxy/' },
      { label: 'TUN 模式说明', href: '/help/tun/' },
    ],
  },
  {
    label: '问题诊断',
    href: '/help/',
    code: '04',
    children: [
      { label: '订阅更新失败', href: '/help/subscription/' },
      { label: '节点连接失败', href: '/help/connection/' },
      { label: '节点超时 Timeout', href: '/help/timeout/' },
      { label: '延迟过高优化', href: '/help/latency/' },
      { label: 'DNS 与 FakeIP 异常', href: '/help/dns/' },
      { label: '系统代理断网', href: '/help/system-proxy/' },
      { label: 'TUN 模式异常', href: '/help/tun/' },
    ],
  },
  {
    label: '网络知识',
    href: '/knowledge/',
    code: '05',
    children: [
      { label: '中转机场', href: '/routes/relay/' },
      { label: 'BGP 机场', href: '/routes/bgp/' },
      { label: '直连机场', href: '/routes/direct/' },
      { label: 'IPLC 专线', href: '/routes/iplc/' },
      { label: 'IEPL 专线', href: '/routes/iepl/' },
      { label: '原生 IP', href: '/ip/native/' },
      { label: '家宽 IP', href: '/ip/home/' },
      { label: '住宅 IP', href: '/ip/residential/' },
      { label: '协议对比百科', href: '/protocol/compare/' },
      { label: 'AI 与流媒体访问', href: '/guides/ai-access/' },
    ],
  },
];

export const FOOTER_ABOUT_LINKS = [
  { label: '关于本站', href: '/about/' },
  { label: '编辑原则', href: '/about/editorial-policy/' },
  { label: '评测方法', href: '/about/testing-methodology/' },
  { label: '商业推广披露', href: '/about/affiliate-disclosure/' },
  { label: '联系我们', href: '/about/contact/' },
  { label: '常见问题 FAQ', href: '/faq/' },
  { label: 'RSS 订阅', href: '/rss.xml' },
  { label: '网站地图', href: '/sitemap-index.xml' },
];

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE.domain}${clean}`;
}
