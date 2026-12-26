"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { setListingStatus } from "@/app/(app)/listings/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FEED_KEY } from "@/lib/listings";

export function ListingActions({ id, title, sold }: { id: string; title: string; sold: boolean }) {
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  const [problem, setProblem] = useState<string>();

  const change = (status: "active" | "sold" | "deleted") =>
    startTransition(async () => {
      setProblem(undefined);
      try {
        const { error } = await setListingStatus(id, status);
        if (error) return setProblem(error);
        await queryClient.invalidateQueries({ queryKey: FEED_KEY, refetchType: "all" });
      } catch {
        setProblem("Couldn't save that. Check your connection and try again.");
      }
    });

  return (
    <>
      <div className="flex gap-2">
        <Button variant="outline" className="h-10 flex-1" disabled={pending} onClick={() => change(sold ? "active" : "sold")}>
          {sold ? "Relist" : "Mark as sold"}
        </Button>
        <Button asChild variant="outline" size="icon" className="size-10">
          <Link href={`/listings/${id}/edit`} aria-label={`Edit ${title}`}>
            <Pencil aria-hidden className="size-4" />
          </Link>
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="icon" className="size-10" disabled={pending} aria-label={`Delete ${title}`}>
              <Trash2 aria-hidden className="size-4 text-destructive" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this listing?</AlertDialogTitle>
              <AlertDialogDescription>
                &ldquo;{title}&rdquo; will disappear from Handdown. You can&apos;t undo this.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => change("deleted")}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </>
  );
}
