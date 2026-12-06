import type { BrandRecord } from './schema';

const recordModules = import.meta.glob('./records/*.json', { eager: true }) as Record<
  string,
  { default?: BrandRecord } & BrandRecord
>;

export const ALL_BRANDS: BrandRecord[] = Object.values(recordModules)
  .map((mod) => (mod.default ? mod.default : mod))
  .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || a.brandId.localeCompare(b.brandId));

export function getBrandBySlug(slug: string): BrandRecord | undefined {
  return ALL_BRANDS.find((b) => b.slug === slug);
}

export function getVerifiedBrands(): BrandRecord[] {
  return ALL_BRANDS.filter(
    (b) =>
      (b.verificationStatus === 'verified' || b.verificationStatus === 'partially_verified') &&
      b.editorialRankEligible
  );
}

export function getBrandFilterOptions() {
  const routes = new Set<string>();
  const protocols = new Set<string>();
  const platforms = new Set<string>();
  for (const b of ALL_BRANDS) {
    b.routes.forEach((r) => routes.add(r));
    b.protocols.forEach((p) => protocols.add(p));
    b.platforms.forEach((p) => platforms.add(p));
  }
  return {
    routes: Array.from(routes),
    protocols: Array.from(protocols),
    platforms: Array.from(platforms),
  };
}
