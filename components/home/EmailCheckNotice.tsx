type EmailCheckNoticeProps = {
  unrepliedCount: number;
};

export function EmailCheckNotice({ unrepliedCount }: EmailCheckNoticeProps) {
  if (unrepliedCount <= 0) return null;

  return (
    <p className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-600">
      クライアント宛メールの確認が必要です（{unrepliedCount} 件）。
      <a
        href="https://mail.google.com/mail/u/0/#inbox"
        target="_blank"
        rel="noreferrer"
        className="ml-1 font-medium text-zinc-800 underline"
      >
        Gmail を開く
      </a>
    </p>
  );
}
