export const KNOWLEDGE_MATRIX = [
  {
    group: '线路架构',
    code: 'RT',
    items: [
      { label: '中转机场', url: '/routes/relay/', tag: '性价比主力' },
      { label: 'BGP 机场', url: '/routes/bgp/', tag: '三网多线入口' },
      { label: '直连机场', url: '/routes/direct/', tag: '入门低价' },
      { label: 'IPLC 专线', url: '/routes/iplc/', tag: '内网物理专线' },
      { label: 'IEPL 专线', url: '/routes/iepl/', tag: '以太网专线' },
    ],
  },
  {
    group: '落地 IP 属性',
    code: 'IP',
    items: [
      { label: '原生 IP', url: '/ip/native/', tag: '流媒体与 AI' },
      { label: '家宽 IP', url: '/ip/home/', tag: '家庭宽带出口' },
      { label: '住宅 IP', url: '/ip/residential/', tag: '低风控归属' },
    ],
  },
  {
    group: '传输协议栈',
    code: 'PR',
    items: [
      { label: 'SS 协议', url: '/protocol/ss/', tag: 'AEAD / SS2022' },
      { label: 'SSR 协议', url: '/protocol/ssr/', tag: '历史兼容' },
      { label: 'V2Ray 协议', url: '/protocol/v2ray/', tag: 'VMess / VLESS' },
      { label: 'Trojan 协议', url: '/protocol/trojan/', tag: 'TLS 伪装' },
      { label: 'sing-box', url: '/protocol/sing-box/', tag: '统一协议内核' },
      { label: '协议综合对比', url: '/protocol/compare/', tag: '选型速查' },
    ],
  },
];
