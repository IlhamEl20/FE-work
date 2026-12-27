"use client";

import { useEffect, useState } from "react";

import { CircleAlert } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import { createFileManagerFolder } from "@/lib/api/file-manager";

interface NewFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parentId: string | null;
  onCreated: () => void;
}

export function NewFolderDialog({ open, onOpenChange, parentId, onCreated }: NewFolderDialogProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setError(null);
      setConfirmOpen(false);
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = name.trim();
    if (!value) {
      setError("Folder name is required.");
      return;
    }

    setError(null);
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    const value = name.trim();
    if (!value) {
      return;
    }
    setIsSubmitting(true);
    try {
      await createFileManagerFolder(value, parentId);
      setConfirmOpen(false);
      toast.success("Folder created");
      onOpenChange(false);
      onCreated();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to create the folder.");
      setConfirmOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New folder</DialogTitle>
            <DialogDescription>Create a folder in the current location.</DialogDescription>
          </DialogHeader>
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {error && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Could not create folder</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="new-folder-name">Folder name</FieldLabel>
                <Input
                  id="new-folder-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Projects"
                  autoFocus
                  maxLength={255}
                />
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Spinner />}
                Create folder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(nextOpen) => {
          if (!isSubmitting) {
            setConfirmOpen(nextOpen);
          }
        }}
        title="Create folder?"
        description={`Folder "${name.trim()}" will be created in the current location.`}
        confirmLabel="Create folder"
        isPending={isSubmitting}
        onConfirm={handleConfirm}
      />
    </>
  );
}
