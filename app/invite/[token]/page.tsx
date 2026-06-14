import { redirect } from "next/navigation";
import { acceptInvitation } from "@/app/settings/actions";
import { getProfile } from "@/lib/supabase/server";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const profile = await getProfile();
  if (!profile) redirect(`/login?next=/invite/${token}`);

  async function acceptAction() {
    "use server";
    await acceptInvitation(token);
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8">
        <h1 className="text-xl font-semibold text-zinc-900">組織への招待</h1>
        <p className="mt-2 text-sm text-zinc-600">
          この招待を受け入れると、現在の組織データは切り替わります。
        </p>
        <form action={acceptAction} className="mt-6">
          <button
            type="submit"
            className="w-full rounded-xl bg-zinc-900 px-4 py-3 text-sm text-white"
          >
            招待を受け入れる
          </button>
        </form>
      </div>
    </div>
  );
}
