export interface HelpEntry {
  code: string;
  symptom: string;
  title: string;
  url: string;
  quickCheck: string;
}

export const HELP_DIAGNOSTICS: HelpEntry[] = [
  { code: 'ERR-01', symptom: '我无法导入或更新订阅', title: '订阅更新与导入失败排查', url: '/help/subscription/', quickCheck: '检查订阅格式（Clash/通用）、复制空格、UA 识别与本地代理冲突' },
  { code: 'ERR-02', symptom: '我无法连接任何节点', title: '节点连接失败排查指南', url: '/help/connection/', quickCheck: '排查系统代理开关、套餐到期流量耗尽、端口占用与防火墙拦截' },
  { code: 'ERR-03', symptom: '节点测速全部显示超时', title: '节点全部 Timeout / -1ms 排查', url: '/help/timeout/', quickCheck: '核对系统时间偏差（>60秒会导致 TLS/VMess 握手失败）与测速 URL' },
  { code: 'ERR-04', symptom: '我的网络延迟很高、看视频卡顿', title: '节点延迟过高与丢包优化', url: '/help/latency/', quickCheck: '排查晚高峰运营商跨网绕路、节点倍率负载与本地 Wi-Fi 干扰' },
  { code: 'ERR-05', symptom: '网页打不开或提示 DNS 错误', title: 'DNS 异常与 FakeIP 冲突修复', url: '/help/dns/', quickCheck: '清理 198.18.0.x 残留缓存、关闭浏览器内置 DoH、检查 fake-ip-filter' },
  { code: 'ERR-06', symptom: '部分软件或终端不走代理', title: 'TUN 模式开启与故障排查', url: '/help/tun/', quickCheck: '确认服务模式安装、虚拟网卡权限与杀毒软件拦截' },
  { code: 'ERR-07', symptom: '退出客户端后电脑彻底断网', title: '系统代理残留与模式对比', url: '/help/system-proxy/', quickCheck: '手动关闭 Windows/macOS 系统代理设置，检查 PAC/自动脚本残留' },
];
