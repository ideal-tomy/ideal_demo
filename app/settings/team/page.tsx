import { redirect } from "next/navigation";
import { createTeamInvitation } from "@/app/settings/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { createClient, getProfile } from "@/lib/supabase/server";

export default async function TeamSettingsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "owner") redirect("/settings");

  const supabase = await createClient();
  const { data: invitations } = await supabase
    .from("invitations")
    .select("*")
    .eq("organization_id", profile.organization_id)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg px-4 py-4">
        <h1 className="text-2xl font-semibold text-zinc-900">チーム招待</h1>

        <form action={createTeamInvitation} className="mt-4 space-y-2 rounded-2xl border border-zinc-200 bg-white p-4">
          <input
            name="email"
            type="email"
            required
            placeholder="招待メール"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <select name="role" className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm">
            <option value="member">member</option>
            <option value="contractor">contractor</option>
          </select>
          <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white">
            招待を作成
          </button>
        </form>

        <ul className="mt-4 space-y-2">
          {(invitations ?? []).map((invitation) => (
            <li key={invitation.id} className="rounded-xl border border-zinc-200 bg-white p-3 text-sm">
              {invitation.email} · {invitation.role} ·{" "}
              {invitation.accepted_at ? "accepted" : "pending"}
            </li>
          ))}
        </ul>
      </div>
      <BottomNav />
    </div>
  );
}
