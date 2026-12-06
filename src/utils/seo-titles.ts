/**
 * V2.2 SEO Title Map — 梯子核心词主导，确保与同站群其他站点差异化且全站标题 100% 唯一。
 */
export const SEO_HTML_TITLES: Record<string, string> = {
  '/': '2026梯子推荐：稳定好用的梯子、性价比与选择指南｜TiziHelp',
  '/ladder/recommend/': '2026好用梯子推荐专题：新手梯子选择与套餐对比｜TiziHelp',
  '/airport/recommend/': '2026梯子选型框架：按场景选择合适套餐｜TiziHelp',
  '/airport/ranking/': '2026梯子排行榜：六家热门梯子实测排名与套餐对比｜TiziHelp',
  '/airport/stable/': '2026稳定梯子推荐：晚高峰不卡顿线路与选型指南｜TiziHelp',
  '/airport/cheap/': '2026便宜梯子推荐：月付小包与高性价比年付对比｜TiziHelp',
  '/airport/value/': '2026性价比梯子推荐：单GB成本与均衡套餐实算｜TiziHelp',
  '/airport/compare/': '2026梯子对比：六家套餐价格、流量与优惠码横向评测｜TiziHelp',
  '/airport/selection-guide/': '2026梯子选择指南：新手购买前检查清单与避坑方法｜TiziHelp',
  '/airport/how-to-choose/': '梯子怎么选：套餐计费、宽带匹配与月付试错指南｜TiziHelp',
  '/clients/clash/': 'Clash梯子推荐：Clash Verge与Mihomo订阅配置指南｜TiziHelp',
  '/clients/clash-verge/': 'Clash Verge Rev 梯子教程：Mihomo 内核配置与订阅导入｜TiziHelp',
  '/clients/shadowrocket/': '小火箭梯子推荐：Shadowrocket订阅与使用教程｜TiziHelp',
  '/clients/v2rayn/': 'V2RayN 梯子客户端教程：Windows 多核配置与分流指南｜TiziHelp',
  '/clients/v2rayng/': 'v2rayNG 安卓梯子教程：Android 订阅导入与后台保活｜TiziHelp',
  '/platform/windows/': 'Windows梯子推荐：电脑客户端选择与订阅配置指南｜TiziHelp',
  '/platform/android/': '安卓梯子推荐：Android客户端与订阅使用指南｜TiziHelp',
  '/platform/mac/': 'Mac梯子推荐：macOS客户端选择与配置教程｜TiziHelp',
  '/platform/ios/': 'iOS梯子推荐：iPhone小火箭与Stash配置指南｜TiziHelp',
  '/platform/linux/': 'Linux梯子客户端：桌面与命令行配置指南｜TiziHelp',
};

export function getSeoHtmlTitle(targetUrl: string, fallbackTitle: string): string {
  const normalized = targetUrl.endsWith('/') ? targetUrl : `${targetUrl}/`;
  return SEO_HTML_TITLES[normalized] || `${fallbackTitle}｜TiziHelp`;
}
