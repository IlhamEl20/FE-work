"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import type { Permission } from "@/lib/api/roles";

import { groupPermissions } from "./data";

interface PermissionPickerProps {
  permissions: Permission[];
  selected: string[];
  onChange: (selected: string[]) => void;
  disabled?: boolean;
}

export function PermissionPicker({ permissions, selected, onChange, disabled = false }: PermissionPickerProps) {
  const groups = groupPermissions(permissions);

  const togglePermission = (key: string, checked: boolean) => {
    onChange(checked ? [...selected, key] : selected.filter((value) => value !== key));
  };

  const toggleModule = (keys: string[], checked: boolean) => {
    if (checked) {
      onChange([...new Set([...selected, ...keys])]);
    } else {
      const remove = new Set(keys);
      onChange(selected.filter((value) => !remove.has(value)));
    }
  };

  if (groups.length === 0) {
    return (
      <p className="text-muted-foreground border-border/70 rounded-lg border border-dashed p-4 text-sm">
        No permissions can be assigned with your current access.
      </p>
    );
  }

  return (
    <div className="border-border/70 max-h-80 overflow-y-auto rounded-lg border p-4">
      <div className="flex flex-col gap-5">
        {groups.map((group) => {
          const keys = group.items.map((item) => item.key);
          const selectedCount = keys.filter((key) => selected.includes(key)).length;
          const allSelected = selectedCount === keys.length;
          const someSelected = selectedCount > 0 && !allSelected;

          return (
            <FieldSet key={group.module} className="gap-2">
              <div className="flex items-center justify-between gap-3">
                <FieldLegend variant="label" className="capitalize">
                  {group.module}
                </FieldLegend>
                <div className="text-muted-foreground flex items-center gap-2 text-xs">
                  <Checkbox
                    aria-label={`Select all ${group.module} permissions`}
                    checked={allSelected ? true : someSelected ? "indeterminate" : false}
                    disabled={disabled}
                    onCheckedChange={(checked) => toggleModule(keys, checked === true)}
                  />
                  Select all
                </div>
              </div>
              <FieldGroup className="gap-3">
                {group.items.map((permission) => (
                  <Field key={permission.key} orientation="horizontal">
                    <Checkbox
                      id={`permission-${permission.key}`}
                      checked={selected.includes(permission.key)}
                      disabled={disabled}
                      onCheckedChange={(checked) => togglePermission(permission.key, checked === true)}
                    />
                    <FieldLabel htmlFor={`permission-${permission.key}`} className="font-mono text-xs font-normal">
                      {permission.key}
                    </FieldLabel>
                    {permission.description && (
                      <FieldDescription className="w-full ps-6">{permission.description}</FieldDescription>
                    )}
                  </Field>
                ))}
              </FieldGroup>
            </FieldSet>
          );
        })}
      </div>
    </div>
  );
}
