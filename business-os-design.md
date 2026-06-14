# Business OS ― 設計・実装ドキュメント（Cursor向け）

> 個人用の業務統合ダッシュボード。クライアント管理・タスク管理・業務管理を1つにまとめ、
> Google Calendar / Gmail / Google Tasks と連携して「次に何をやるか」を一緒に考えてくれる相棒。
> 将来のSaaS化を見据えつつ、まずは自分が最大のヘビーユーザーになる（dogfooding）ことをゴールにする。

---

## 0. このドキュメントの使い方（Cursorへの指示）

このファイルは設計の単一ソース（source of truth）。Cursorで実装する際は以下を守ること。

- **フェーズ順に実装する。** 「8. 実装フェーズ」のPhase 1（MVP）を完成・動作確認してからPhase 2へ進む。一度に全部作らない。
- **DBスキーマとRLSは最初から全部入れる。** 機能を後回しにしても、スキーマは未来のSaaS化を見越した完成形（4章・5章）で作る。後からのマイグレーション地獄を避けるため。
- **Googleのプロバイダートークンとサービスロールキーは絶対にクライアント（ブラウザ）に渡さない。** 必ずサーバー側（Route Handler / Server Action / Edge Function）でのみ扱う。詳細は3章・6章。
- 不明点があれば実装を止めて確認する。勝手に仕様を埋めない。

---

## 1. コンセプト（実装の指針となる思想）

ありがちな失敗は「クライアント一覧」「タスク一覧」「書類一覧」を3枚並べただけのダッシュボードを作ること。それはNotionでもできる。

**このアプリの価値は「データを置く場所」ではなく「今日これをやれ、と教えてくれること」。** 実装上の全判断は、この一点に従う。

- 一覧を全部見せない。**今日やるべき上位3件だけ**を最初に出す。
- スマホでは**捕捉（とりあえず投げ込む）だけ**。整理（クライアント紐付け・優先度設定）はPCで後から。
- Google連携は飾りではなく中核。**Calendarが「時間の文脈」、Gmailが「誰が自分を待っているか」、Tasksが「行動」** を供給し、AIがそれらを束ねて毎朝のブリーフィングを作る。

---

## 2. 技術スタック

| 領域 | 採用技術 | 備考 |
|---|---|---|
| フレームワーク | **Next.js 16系（App Router）** | 現行安定版。Turbopackがデフォルト、React 19前提 |
| 言語 | TypeScript | strict mode |
| スタイリング | Tailwind CSS | レスポンシブ＋モバイルファースト |
| PWA | next-pwa 等 | ホーム画面に置いてアプリ起動できるように（Phase 2） |
| バックエンド/DB | **Supabase（PostgreSQL）** | Auth / Storage / Edge Functions / pg_cron |
| 認証 | Supabase Auth（Google OAuth） | プロバイダートークン管理は自前（3章） |
| AI | **Anthropic Claude API** | 自然言語タスク登録・ブリーフィング・下書き生成。**必ずサーバー側で実行** |
| 外部連携 | Google Calendar / Gmail / Tasks API | googleapis (Node SDK) をサーバー側で使用 |
| デプロイ | Vercel | |

---

## 3. アーキテクチャと重要な設計判断

### 3.1 全体構成

```
[ブラウザ / PWA]
   │  (Supabaseセッションのみ。Googleトークンは渡さない)
   ▼
[Next.js サーバー層]  ── Route Handlers / Server Actions
   │   ├─ Claude API 呼び出し（APIキーはサーバー専用）
   │   └─ Google API 呼び出し（googleapis SDK）
   ▼
[Supabase]
   ├─ Postgres（全テーブル RLS 有効）
   ├─ Storage（PDF等）
   ├─ Edge Functions（Google同期・トークンリフレッシュ）
   └─ pg_cron（毎朝のブリーフィング生成・定期同期）
```

### 3.2 設計判断① ― Googleトークンは自前で管理する（最重要・ハマりポイント）

Supabase AuthでGoogleログインしても、それだけではGoogle APIを叩き続けられない。**SupabaseのセッションリフレッシュはGoogleのプロバイダートークンを更新しない。** 1時間でプロバイダートークンが切れ、Calendar/Gmailが取れなくなる。

**対策（このアプリの実装ルール）:**

1. `signInWithOAuth` 時に `access_type=offline` と `prompt=consent` を付け、**`provider_refresh_token` を必ず取得する。**
2. ログイン直後のコールバックで、セッションから `provider_token` / `provider_refresh_token` を取り出し、`google_integrations` テーブルに保存する（5章参照）。
3. Google API を呼ぶ前に、保存した `provider_refresh_token` を使って **自前でアクセストークンをリフレッシュ**する。Supabaseのトークンとは別物として扱う。

```ts
// lib/google/token.ts （サーバー専用）
import { google } from "googleapis";

// google_integrations.provider_refresh_token から新しいアクセストークンを得る
export async function getGoogleAccessToken(refreshToken: string) {
  const oauth2 = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  oauth2.setCredentials({ refresh_token: refreshToken });
  const { credentials } = await oauth2.refreshAccessToken();
  return credentials.access_token!; // 取得後 token_expires_at も更新して保存
}
```

> **注意（個人利用の落とし穴）:** OAuth同意画面の公開ステータスが「テスト中」の外部アプリは、`provider_refresh_token` が**7日で失効する**。自分一人で毎日使う段階では、公開ステータスを「本番環境（In production）」にしておく（未審査のため警告画面が出るが、開発者本人は「詳細 → 続行」で通過でき、リフレッシュトークンは失効しなくなる）。SaaSとして他人に配る段階で初めて審査（次項）に進む。

### 3.3 設計判断② ― Gmailスコープは `gmail.modify` を使う（SaaS化のコストを左右する）

将来SaaSとして他社に使ってもらうとき、Googleのスコープ分類が審査コストに直結する。

| ティア | 対象スコープ例 | 審査 | コスト感 |
|---|---|---|---|
| Tier 1 | `openid` `email` `profile`（ログインのみ） | 自己申告のみ | 無料 |
| Tier 2（sensitive） | `calendar` `calendar.events` `gmail.modify` `tasks` | CASA Tier 2（DAST スキャン） | 年 数百ドル〜 |
| Tier 3（restricted） | `gmail.readonly` `drive.readonly` | CASA Tier 3（ペネトレーションテスト） | 年 数千ドル〜・数週間 |

**判断:** メール読取・下書き・送信が必要だが、`gmail.readonly`（Tier 3）は避け、**`gmail.modify`（Tier 2）を使う**。modifyは読み取り・下書き・ラベル操作・送信ができ、できないのは「メールの完全削除」だけ。このアプリは完全削除をしないので問題ない。これだけで審査がTier 3 → Tier 2に下がる。

**使用スコープ（確定）:**

```
openid
email
profile
https://www.googleapis.com/auth/calendar.events    # 予定の読み書き
https://www.googleapis.com/auth/gmail.modify        # 読取・下書き・送信（完全削除なし）
https://www.googleapis.com/auth/tasks               # Google Tasks 連携（任意・Phase 2）
```

> 個人利用・テスト/開発段階は審査自体が免除（exception）される。審査が必要になるのは「他人のGoogleデータにアクセスする本番アプリ」になってから。スキーマと実装は最初からこのスコープ前提で組んでおけば、後で作り直しが不要。

### 3.4 設計判断③ ― マルチテナントはスキーマだけ先行

- **今やる:** 全テーブルに `organization_id` を持たせ、RLSで「自組織のデータしか見えない」を最初から書く。
- **今やらない:** 組織切替UI・課金・招待・権限管理の作り込み。自分1人の `organization` レコードを1つ作って運用する。
- 効果: dogfoodingで毎日使い倒しつつ、SaaS化のときにスキーマ作り直しがゼロになる。

---

## 4. ディレクトリ構成（目安）

```
/app
  /(auth)/login/page.tsx
  /auth/callback/route.ts          # Googleトークンを取り出して保存
  /dashboard/page.tsx              # ホーム（5ゾーン）
  /clients/...                     # クライアント管理
  /tasks/...                       # タスク（整理用ボード）
  /documents/...                   # 書類管理
  /api/
    quick-add/route.ts             # 自然言語→タスク化（Claude）
    briefing/route.ts              # デイリーブリーフィング生成（Claude）
    draft/route.ts                 # メール/請求書下書き（Claude）
    google/sync/route.ts           # Calendar/Gmail 取り込み
/lib
  /supabase/{server,client}.ts
  /google/{token,calendar,gmail,tasks}.ts   # すべてサーバー専用
  /ai/claude.ts                    # Claude API ラッパー（サーバー専用）
  /scoring.ts                      # フォーカス3件のスコアリング
/components
  /home/{TodaySummary,FocusCards,QuickAdd,MoneyAlert,ClientStrip}.tsx
  /ui/...
/supabase
  /migrations/*.sql                # スキーマ＋RLS
  /functions/*                     # Edge Functions
```

---

## 5. データベース設計（Supabase / PostgreSQL）

`/supabase/migrations/0001_init.sql` として実装する想定。

```sql
-- ========== 拡張 ==========
create extension if not exists "pgcrypto";

-- ========== 企業/テナント ==========
create table organizations (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  plan_type    text not null default 'free',   -- free / pro など（将来課金用）
  created_at   timestamptz not null default now()
);

-- ========== ユーザー（auth.users と 1:1） ==========
create table profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  organization_id  uuid not null references organizations(id) on delete cascade,
  display_name     text,
  role             text not null default 'owner',  -- owner / member / contractor
  created_at       timestamptz not null default now()
);

-- ========== クライアント ==========
create table clients (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  name             text not null,
  email            text,
  phone            text,
  contract_status  text default 'active',   -- active / prospect / closed
  notes            text,
  last_contact_at  timestamptz,             -- Gmail連携で自動更新する基点
  created_at       timestamptz not null default now()
);

-- ========== タスク ==========
create table tasks (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  client_id        uuid references clients(id) on delete set null,
  title            text not null,
  description      text,
  due_date         timestamptz,
  priority         smallint default 2,      -- 1:高 2:中 3:低
  importance       smallint default 2,      -- 1:高 2:中 3:低
  status           text not null default 'inbox', -- inbox / todo / doing / done
  is_outsourced    boolean not null default false,
  assigned_to      uuid references profiles(id),
  source           text not null default 'manual', -- manual / nlp / gmail / calendar
  external_ref     text,                    -- calendar event id / gmail thread id 等
  created_at       timestamptz not null default now(),
  completed_at     timestamptz
);
create index on tasks (organization_id, status, due_date);

-- ========== 書類 ==========
create table documents (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  client_id        uuid references clients(id) on delete set null,
  doc_type         text not null,           -- invoice / quote / contract
  status           text not null default 'draft', -- draft / sent / paid / overdue
  amount           numeric(12,0),           -- 円なので小数なし
  due_date         date,                    -- 入金/支払期限
  storage_path     text,                    -- Supabase Storage のパス
  issued_at        date,
  created_at       timestamptz not null default now()
);
create index on documents (organization_id, status, due_date);

-- ========== Google連携トークン（サーバーのみアクセス） ==========
create table google_integrations (
  id                      uuid primary key default gen_random_uuid(),
  profile_id              uuid not null references profiles(id) on delete cascade,
  provider_refresh_token  text not null,    -- 機密。RLS＋サービスロール経由のみ
  provider_access_token   text,
  token_expires_at        timestamptz,
  scopes                  text[],
  connected_at            timestamptz not null default now(),
  unique (profile_id)
);

-- ========== AIブリーフィングのキャッシュ ==========
create table ai_briefings (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  profile_id       uuid not null references profiles(id) on delete cascade,
  briefing_date    date not null,
  summary          text not null,           -- 「今日の一言サマリー」
  payload          jsonb,                   -- フォーカス3件・お金アラート等の構造化データ
  created_at       timestamptz not null default now(),
  unique (profile_id, briefing_date)
);
```

---

## 6. RLS（行レベルセキュリティ）

全テーブルで有効化。基本方針は「自分の `organization_id` の行しか見えない」。

```sql
-- 現在ユーザーの organization_id を返すヘルパー
create or replace function auth_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from profiles where id = auth.uid()
$$;

-- 各テーブルで有効化（例: tasks。clients/documents も同様）
alter table tasks enable row level security;

create policy "org members can read tasks"
  on tasks for select using (organization_id = auth_org_id());

create policy "org members can write tasks"
  on tasks for insert with check (organization_id = auth_org_id());

create policy "org members can update tasks"
  on tasks for update using (organization_id = auth_org_id());

-- profiles: 自分の行のみ
alter table profiles enable row level security;
create policy "self profile" on profiles
  for select using (id = auth.uid());

-- google_integrations: 自分の行のみ。ただしトークンはクライアントに出さない運用にする
alter table google_integrations enable row level security;
create policy "self google integration" on google_integrations
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
```

> **重要:** `google_integrations` の `provider_refresh_token` は、RLSで守られていてもクライアントから読まない。Google APIを叩く処理はすべてサーバー側で、必要に応じて **service_role キー**でアクセスする。service_role キーはサーバー環境変数にのみ置く。

---

## 7. Google連携の実装設計

### 7.1 認証フロー

1. `/login` で `supabase.auth.signInWithOAuth({ provider: "google", options: { scopes, queryParams: { access_type: "offline", prompt: "consent" } } })`
2. `/auth/callback/route.ts` で `exchangeCodeForSession` → セッションから `provider_token` / `provider_refresh_token` を取得 → `google_integrations` に upsert。
3. 以降のGoogle API呼び出しは `lib/google/token.ts` の `getGoogleAccessToken()` 経由で都度有効なトークンを得る（3.2参照）。

### 7.2 Calendar（時間の文脈）

- **読み取り:** 今日〜数日の予定を取得し、ホームの「今日のフォーカス」算出と空き時間把握に使う。
- **書き込み:** 期限のあるタスクを任意でカレンダー予定として作成（`tasks.external_ref` にイベントIDを保存して双方向に同期）。
- スコープ: `calendar.events`

### 7.3 Gmail（誰が自分を待っているか）

中核機能。`gmail.modify` スコープで以下を実装。

- **未返信検出:** 受信トレイのスレッドのうち、最後の送信者が自分でない＝自分の返信待ちのものを抽出 → ホームの「返信遅れ」アラートに出す。
- **クライアント紐付け:** 差出人メールアドレスが `clients.email` に一致したら、そのクライアントの `last_contact_at` を更新。
- **下書き生成（9章のAI機能と連動）:** Claudeで返信文面を生成し、`drafts.create` で**下書きとして保存**（自動送信はしない。送信はユーザーが明示操作）。
- スコープ: `gmail.modify`（`gmail.readonly` は使わない＝Tier 3回避）

### 7.4 Google Tasks（任意・Phase 2）

- 既存のGoogle Tasksを取り込み、`tasks` テーブルに `source='tasks'` で同期。ただしGoogle Tasks自体は機能が弱いので、**このアプリ側を正とし、必要なら片方向（アプリ→Tasks）push に留める**のが無難。

### 7.5 同期の起動

- ログイン時・ホーム表示時にオンデマンド同期（`/api/google/sync`）。
- 加えて Supabase **pg_cron** で定期同期（例: 朝6時に当日分を取り込み、ブリーフィングを先に生成しておく）。

---

## 8. 画面・機能仕様

### 8.1 ホーム（スマホ・上から順）

最重要画面。アクセスした瞬間に「今やること」が見えている状態を作る。

1. **今日のひとことサマリー** ― 「今日やること3件・入金待ち2件・返信遅れ1件」のAI生成1行（`ai_briefings.summary`）。
2. **今日のフォーカス（カード3枚）** ― 全タスクを出さない。スコアリング（8.3）上位3件のみ。各カードに「完了」「後で」ボタン。
3. **爆速クイック追加** ― テキスト1行 or 音声入力 → Claudeでパースしてタスク化（9.1）。最上部に常駐。
4. **お金アラート** ― `documents` の未請求・入金待ち・期限超過。フリーランスが一番見たい場所。
5. **案件サマリー（横スクロール）** ― クライアントごとに「未対応タスク数・最終連絡日・請求ステータス」。
6. **下部ナビ（固定）** ― ホーム / 案件 / タスク / 書類。親指ゾーンに。

### 8.2 タスク整理ボード（PC寄り）

- スマホで投げ込まれた `status='inbox'` のタスクを「未分類」として一覧。
- クライアント紐付け・優先度・重要度・外注フラグをまとめて設定（ドラッグ&ドロップ歓迎）。
- Kanban（inbox / todo / doing / done）。

### 8.3 フォーカス3件のスコアリング

`lib/scoring.ts` で算出。期限・優先度・重要度を合成。例:

```ts
// 数値が大きいほど「今やるべき」
export function focusScore(t: Task, now = new Date()): number {
  const daysLeft = t.due_date
    ? (new Date(t.due_date).getTime() - now.getTime()) / 86400000
    : 999;
  const urgency =
    daysLeft < 0 ? 100 :          // 期限超過は最優先
    daysLeft < 1 ? 60 :
    daysLeft < 3 ? 40 :
    daysLeft < 7 ? 20 : 5;
  const prio = (4 - t.priority) * 10;     // priority 1=高 → 30
  const imp  = (4 - t.importance) * 10;
  return urgency + prio + imp;
}
```
done/外注のものは除外。上位3件をホームに出す。

---

## 9. AI機能（Claude API ／ すべてサーバー側で実行）

`ANTHROPIC_API_KEY` はサーバー環境変数。クライアントから直接叩かない。モデルは用途に応じて選択（軽いパースはHaiku系、ブリーフィングや文面生成はSonnet系が目安）。

### 9.1 自然言語クイック追加（目玉機能）

入力例: 「西川工業 見積もり 金曜まで 優先高」
→ Claudeに**JSONのみ返すよう**指示してパース → `tasks` にinsert。

```ts
// /app/api/quick-add/route.ts （概念）
const system = `あなたはタスク抽出器。入力からタスクを抽出し、JSONのみを返す。
前置きやコードフェンスは禁止。スキーマ:
{ "title": string, "client_name": string|null, "due_date": string|null (ISO),
  "priority": 1|2|3|null, "is_outsourced": boolean }
今日の日付は ${today}。「金曜」等の相対表現は実際の日付に変換する。`;
// → 返却JSONをパースし、client_name は clients を曖昧一致で解決して client_id に。
// 解決できなければ client_id=null（status='inbox' で投げ込む）。
```
JSONは必ず `try/catch` で安全にパースし、失敗時は素のタイトルだけでタスク化してフォールバックする。

### 9.2 デイリーブリーフィング

pg_cronで朝に生成して `ai_briefings` にキャッシュ。入力はその日のCalendar予定・フォーカス上位タスク・お金アラート・Gmail未返信件数。出力は「今日の一言サマリー」＋構造化payload。ホームはキャッシュを読むだけなので高速。

### 9.3 ワンタップ下書き生成

クライアント＋案件データから、フォローアップメール文面や請求書ドラフトを生成。

- メール: Claudeで本文生成 → **Gmail下書きに保存**（送信はユーザー操作。自動送信しない）。
- 請求書: 金額計算 → HTML生成 → PDF化（pdf-lib等 or Edge Function）→ Supabase Storageに保存 → `documents` に記録。

---

## 10. 環境変数

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # サーバー専用。絶対に公開しない

# Google OAuth（自前トークンリフレッシュ用）
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=             # サーバー専用

# Anthropic
ANTHROPIC_API_KEY=                # サーバー専用
```

`NEXT_PUBLIC_` が付かないものはクライアントバンドルに**絶対に**含めない。

---

## 11. 実装フェーズ

### Phase 1 ― MVP（まず自分で毎日使える状態）
1. Supabaseプロジェクト作成、5章スキーマ＋6章RLS適用。
2. 自分用の `organization` と `profile` を1件作成。
3. Supabase Auth（Googleログイン）＋ `/auth/callback` でトークン保存。
4. ホーム画面の **①サマリー（静的でOK）・②フォーカス3件・③クイック追加** を実装。
5. 9.1 自然言語クイック追加（Claude）を動かす。
   → **ここまでで「毎日開く価値」が出る。一旦使い倒してフィードバックを溜める。**

### Phase 2 ― Google連携とお金まわり
6. Calendar取り込み → フォーカス算出に反映。
7. Gmail（modify）未返信検出 → ④お金/返信アラート。
8. ⑤案件サマリー、書類管理＋PDF生成。
9. 9.2 デイリーブリーフィング（pg_cron）＋ LINE push 通知（任意）。
10. PWA化（ホーム画面起動）。

### Phase 3 ― SaaS化（他社が証明済みで初めて）
11. 知り合いのフリーランス/小規模事業者にモニター利用してもらう。
12. 組織切替・招待・課金・権限管理を実装。
13. Google OAuth審査（CASA Tier 2）＋ LPを作って正式ローンチ。

---

## 12. セキュリティ・運用チェックリスト

- [ ] `provider_refresh_token` をクライアントに渡していない
- [ ] `SUPABASE_SERVICE_ROLE_KEY` / `ANTHROPIC_API_KEY` / `GOOGLE_CLIENT_SECRET` がクライアントバンドルに含まれていない
- [ ] 全テーブルでRLS有効、`organization_id` ベースのポリシーが効いている
- [ ] Gmailスコープが `gmail.modify`（`readonly` を使っていない）
- [ ] メールは自動送信せず、必ず下書き保存＋ユーザー操作で送信
- [ ] 個人利用段階でOAuth公開ステータスを「本番環境」にし、リフレッシュトークン7日失効を回避
