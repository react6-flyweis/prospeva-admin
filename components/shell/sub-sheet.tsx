"use client";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/** A sheet opened from the record sheet, stacked over it at the same width. Closing it returns to the record. */
export function SubSheet({
  open = true,
  title,
  description,
  onClose,
  children,
}: {
  open?: boolean;
  title: React.ReactNode;
  description?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="record-sheet overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description ?? ""}</SheetDescription>
        </SheetHeader>
        <div className="sheet-body">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
