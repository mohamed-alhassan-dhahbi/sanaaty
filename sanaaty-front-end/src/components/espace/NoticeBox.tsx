export type NoticeKind = "error" | "success" | "info";

export interface Notice {
  kind: NoticeKind;
  message: string;
}

export function NoticeBox({ notice }: { notice: Notice }) {
  if (notice.kind === "error") {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-300 bg-red-50 p-3 text-secondary-body text-red-900"
      >
        {notice.message}
      </div>
    );
  }
  if (notice.kind === "info") {
    return (
      <div
        role="status"
        className="rounded-lg border border-neutral-300 bg-neutral-50 p-3 text-secondary-body text-neutral-800"
      >
        {notice.message}
      </div>
    );
  }
  return (
    <div
      role="status"
      className="rounded-lg border border-brand-cyan bg-[#66BFD4]/15 p-3 text-secondary-body text-brand-primary"
    >
      {notice.message}
    </div>
  );
}
