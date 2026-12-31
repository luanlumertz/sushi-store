"use client";

import type { ReactElement } from "react";
import { TriangleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

type Props = {
    trigger: ReactElement;
    title: string;
    description: string;
    cancelLabel: string;
    confirmLabel: string;
    onConfirm: () => void;
};

export function ConfirmationDialog({
    trigger,
    title,
    description,
    cancelLabel,
    confirmLabel,
    onConfirm,
}: Props) {
    return (
        <Dialog>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent showCloseButton={false}>
                <DialogHeader>
                    <span className="mb-1 flex size-9 items-center justify-center rounded-lg bg-destructive-surface text-destructive">
                        <TriangleAlertIcon aria-hidden="true" className="size-[18px]" />
                    </span>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="outline">
                            {cancelLabel}
                        </Button>
                    </DialogClose>
                    <DialogClose asChild>
                        <Button type="button" variant="destructive" onClick={onConfirm}>
                            {confirmLabel}
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
