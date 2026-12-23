export function AdminPageHeading({ title, description, action }: {
  title: string; description?: string; action?: React.ReactNode;
}) {
  return <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
    <div className="space-y-1">
      <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
      {description && <p className="text-sm text-[var(--fg-muted)]">{description}</p>}
    </div>
    {action}
  </div>;
}
