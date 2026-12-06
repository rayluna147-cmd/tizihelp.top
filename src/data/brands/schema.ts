export type SourceType =
  | '官方资料'
  | '用户提供资料'
  | '本站独立测试'
  | '历史测试资料'
  | '第三方资料'
  | '待核实信息';

export type VerificationStatus =
  | 'verified'
  | 'partially_verified'
  | 'pending_verification';

export interface BrandPlan {
  name: string;
  monthlyPriceCny: number | null;
  annualPriceCny: number | null;
  trafficGb: number | null;
  trafficCycle: string;
  deviceLimit: string;
  speedLimit: string;
  note: string;
}

export interface BrandSourceRecord {
  label: string;
  type: SourceType;
  date: string;
  note: string;
}

export interface BrandRecord {
  brandId: string;
  rank: number;
  brandName: string;
  slug: string;
  aliases: string[];
  couponCode: string;
  featuredPlan: string;
  rankingReason: string;
  reviewUrl: string;
  description: string;
  plans: BrandPlan[];
  monthlyPrice: string;
  annualPrice: string;
  traffic: string;
  trafficCycle: string;
  routes: string[];
  protocols: string[];
  nodeRegions: string[];
  platforms: string[];
  ipTypes: string[];
  streamingSupport: string;
  aiCompatibility: string;
  performance: {
    stabilityNote: string;
    peakHourNote: string;
    lastTestDate: string;
  };
  affiliateUrl: string;
  officialWebsite: string;
  isSponsored: boolean;
  editorialRankEligible: boolean;
  sourceRecords: BrandSourceRecord[];
  verificationStatus: VerificationStatus;
  lastUpdated: string;
  changelog: { date: string; summary: string }[];
}
