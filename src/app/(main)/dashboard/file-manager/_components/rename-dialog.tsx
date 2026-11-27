"use client";

import { useEffect, useState } from "react";

import { CircleAlert } from "lucide-react";
import { toast } from "sonner";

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
import { type FileManagerItemType, updateFileManagerFile, updateFileManagerFolder } from "@/lib/api/file-manager";

export interface RenameTarget {
  type: FileManagerItemType;
  id: string;
  name: string;
}

interface RenameDialogProps {
  target: RenameTarget | null;
  onOpenChange: (open: boolean) => void;
  onRenamed: () => void;
}

export function RenameDialog({ target, onOpenChange, onRenamed }: RenameDialogProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (target) {
      setName(target.name);
      setError(null);
    }
  }, [target]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) {
      return;
    }
    const value = name.trim();
    if (!value) {
      setError("Name is required.");
      return;
    }
    if (value === target.name) {
      onOpenChange(false);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      if (target.type === "folder") {
        await updateFileManagerFolder(target.id, { name: value });
      } else {
        await updateFileManagerFile(target.id, { name: value });
      }
      toast.success("Renamed");
      onOpenChange(false);
      onRenamed();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to rename this item.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename</DialogTitle>
          <DialogDescription>Change the name of this {target?.type ?? "item"}.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Could not rename</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="rename-item">Name</FieldLabel>
              <Input
                id="rename-item"
                value={name}
                onChange={(event) => setName(event.target.value)}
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
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
