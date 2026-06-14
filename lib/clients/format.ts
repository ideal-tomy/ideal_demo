export function isExpiringSoon(dateValue: string | null, withinDays = 30): boolean {
  if (!dateValue) return false;
  const target = new Date(dateValue);
  if (Number.isNaN(target.getTime())) return false;
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= withinDays;
}

export function formatDateJa(value: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export const SERVICE_PROVIDERS = [
  { value: "cloudflare", label: "Cloudflare" },
  { value: "vercel", label: "Vercel" },
  { value: "github", label: "GitHub" },
  { value: "supabase", label: "Supabase" },
  { value: "stripe", label: "Stripe" },
  { value: "other", label: "その他" },
] as const;

export const SERVICE_TYPES = [
  { value: "hosting", label: "ホスティング" },
  { value: "dns", label: "DNS" },
  { value: "cdn", label: "CDN" },
  { value: "repo", label: "リポジトリ" },
  { value: "cms", label: "CMS" },
  { value: "analytics", label: "Analytics" },
  { value: "login", label: "ログイン" },
  { value: "saas", label: "SaaS" },
  { value: "other", label: "その他" },
] as const;

export const DOMAIN_ENVIRONMENTS = [
  { value: "production", label: "本番" },
  { value: "staging", label: "ステージング" },
  { value: "dev", label: "開発" },
] as const;
