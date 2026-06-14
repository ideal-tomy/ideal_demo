type SyncStatusBannerProps = {
  errors: string[];
};

export function SyncStatusBanner({ errors }: SyncStatusBannerProps) {
  if (errors.length === 0) return null;

  const needsGmailApi = errors.some((error) =>
    error.includes("Gmail API has not been used"),
  );
  const needsCalendarApi = errors.some((error) =>
    error.includes("Calendar API"),
  );
  const needsTasksApi = errors.some((error) => error.includes("Tasks API"));

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-medium text-amber-900">
        Google 同期の一部が失敗しました
      </p>
      <p className="mt-2 text-xs leading-6 text-amber-800">
        ダッシュボードは利用できますが、Gmail / Calendar / Tasks のデータは未取得です。
      </p>
      {needsGmailApi ? (
        <p className="mt-2 text-xs leading-6 text-amber-800">
          Gmail API を GCP プロジェクトで有効化してください:{" "}
          <a
            className="underline"
            href="https://console.developers.google.com/apis/api/gmail.googleapis.com/overview"
            target="_blank"
            rel="noreferrer"
          >
            Gmail API を有効化
          </a>
        </p>
      ) : null}
      {needsCalendarApi ? (
        <p className="mt-1 text-xs text-amber-800">
          Google Calendar API も有効化してください。
        </p>
      ) : null}
      {needsTasksApi ? (
        <p className="mt-1 text-xs text-amber-800">
          Google Tasks API も有効化してください。
        </p>
      ) : null}
    </section>
  );
}
