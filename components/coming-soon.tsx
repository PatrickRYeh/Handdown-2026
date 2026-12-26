export function ComingSoon({ title, children }: { title: string; children: string }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="max-w-xs text-muted-foreground">{children}</p>
    </main>
  );
}
