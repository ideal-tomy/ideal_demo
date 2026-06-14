import Link from "next/link";
import { redirect } from "next/navigation";
import { saveIssuerProfile } from "@/app/settings/issuer/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { createClient, getProfile } from "@/lib/supabase/server";

export default async function IssuerSettingsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: issuer } = await supabase
    .from("issuer_profiles")
    .select("*")
    .eq("organization_id", profile.organization_id)
    .maybeSingle();

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg space-y-4 px-4 py-4">
        <Link href="/settings" className="text-sm text-zinc-600 underline">
          ← 設定
        </Link>
        <h1 className="text-2xl font-semibold text-zinc-900">発行者プロフィール</h1>
        <p className="text-sm text-zinc-600">
          請求書・見積書・契約書に記載する自社情報と振込先
        </p>

        <form action={saveIssuerProfile} className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4">
          <Field label="会社名" name="companyName" required defaultValue={issuer?.company_name} />
          <Field label="代表者名" name="representativeName" defaultValue={issuer?.representative_name} />
          <Field label="郵便番号" name="postalCode" defaultValue={issuer?.postal_code} placeholder="123-4567" />
          <Field label="住所" name="address" defaultValue={issuer?.address} />
          <Field label="インボイス登録番号" name="invoiceRegNumber" defaultValue={issuer?.invoice_reg_number} />
          <Field label="銀行名" name="bankName" defaultValue={issuer?.bank_name} />
          <Field label="支店名" name="bankBranch" defaultValue={issuer?.bank_branch} />
          <Field label="口座種別" name="bankAccountType" defaultValue={issuer?.bank_account_type} placeholder="普通" />
          <Field label="口座番号" name="bankAccountNumber" defaultValue={issuer?.bank_account_number} />
          <Field label="口座名義" name="bankAccountHolder" defaultValue={issuer?.bank_account_holder} />
          <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white">
            保存
          </button>
        </form>
      </div>
      <BottomNav />
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-zinc-500">{label}</label>
      <input
        name={name}
        defaultValue={defaultValue ?? ""}
        placeholder={placeholder}
        required={required}
        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
      />
    </div>
  );
}
