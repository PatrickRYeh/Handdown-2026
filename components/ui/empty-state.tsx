import { cn } from '@/lib/cn';

/** Icon + message + optional action. Feed, Chats, Your Listings, Saved. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 px-6 py-16 text-center',
        className,
      )}
    >
      {icon && <span className="text-muted">{icon}</span>}
      <div className="flex flex-col gap-1">
        <p className="font-medium text-foreground">{title}</p>
        {description && (
          <p className="mx-auto max-w-xs text-sm text-muted">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
