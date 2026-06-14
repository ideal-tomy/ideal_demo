export const SAMPLE_CLIENT = {
  name: "サンプル: 西川工業",
  email: "contact@nishikawa.example",
  phone: "03-0000-0000",
  primaryWebsite: "https://example.com",
  notes:
    "これはデモ用サンプルです。削除して実クライアントを登録してください。Web制作・運用保守の例です。",
  contact: {
    name: "西川 太郎",
    role: "代表",
    email: "taro@nishikawa.example",
    phone: "090-0000-0000",
    lineId: "西川工業 LINEグループ",
  },
  domain: {
    hostname: "example.com",
    environment: "production",
    registrar: "お名前.com",
    dnsManagedBy: "Cloudflare",
  },
  services: [
    {
      provider: "cloudflare",
      serviceType: "dns",
      label: "DNS · 本番",
      accountName: "nishikawa-zone",
      adminUrl: "https://dash.cloudflare.com",
      loginUrl: "https://dash.cloudflare.com",
    },
    {
      provider: "vercel",
      serviceType: "hosting",
      label: "本番サイト",
      accountName: "nishikawa-site",
      adminUrl: "https://vercel.com/dashboard",
      loginUrl: "https://vercel.com/dashboard",
    },
    {
      provider: "github",
      serviceType: "repo",
      label: "ソースコード",
      accountName: "nishikawa/site",
      adminUrl: "https://github.com/nishikawa/site",
      loginUrl: "https://github.com/nishikawa/site",
    },
  ],
  task: {
    title: "サンプル: 問い合わせフォーム確認",
    status: "inbox" as const,
    priority: 2,
    importance: 2,
  },
};

export function sampleDomainExpiresAt(from = new Date()): string {
  const date = new Date(from);
  date.setMonth(date.getMonth() + 6);
  return date.toISOString().slice(0, 10);
}
