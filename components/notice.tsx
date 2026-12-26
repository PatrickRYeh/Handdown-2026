import { Button } from "@/components/ui/button";

/** A centred message for when there is nothing to show. */
export function Notice(props: { title: string; children: string; action?: string; onAction?: () => void }) {
  return (
    <div role="status" className="m-auto flex flex-col items-center gap-2 py-12 text-center">
      <p className="text-lg font-semibold">{props.title}</p>
      <p className="text-muted-foreground">{props.children}</p>
      {props.action && (
        <Button variant="outline" className="mt-2 h-11 px-5" onClick={props.onAction}>
          {props.action}
        </Button>
      )}
    </div>
  );
}
