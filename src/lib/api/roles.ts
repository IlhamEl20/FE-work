import { apiRequest } from "./client";

export interface Permission {
  key: string;
  module: string;
  description: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  is_system: boolean;
  permissions: string[];
  created_at: string;
  updated_at: string;
}

export interface CreateRoleInput {
  name: string;
  description: string;
  permissions: string[];
}

export interface UpdateRoleInput {
  name?: string;
  description?: string;
}

export async function listRoles(): Promise<Role[]> {
  const payload = await apiRequest<{ data: Role[] }>({
    method: "GET",
    url: "/api/v1/roles",
  });
  return payload.data;
}

export async function getRole(id: string): Promise<Role> {
  const payload = await apiRequest<{ data: Role }>({
    method: "GET",
    url: `/api/v1/roles/${id}`,
  });
  return payload.data;
}

export async function listPermissions(): Promise<Permission[]> {
  const payload = await apiRequest<{ data: Permission[] }>({
    method: "GET",
    url: "/api/v1/permissions",
  });
  return payload.data;
}

export async function createRole(input: CreateRoleInput): Promise<Role> {
  const payload = await apiRequest<{ data: Role }>({
    method: "POST",
    url: "/api/v1/roles",
    data: input,
  });
  return payload.data;
}

export async function updateRole(id: string, input: UpdateRoleInput): Promise<Role> {
  const payload = await apiRequest<{ data: Role }>({
    method: "PATCH",
    url: `/api/v1/roles/${id}`,
    data: input,
  });
  return payload.data;
}

export async function deleteRole(id: string): Promise<void> {
  await apiRequest<void>({
    method: "DELETE",
    url: `/api/v1/roles/${id}`,
  });
}

export async function setRolePermissions(id: string, permissions: string[]): Promise<Role> {
  const payload = await apiRequest<{ data: Role }>({
    method: "PUT",
    url: `/api/v1/roles/${id}/permissions`,
    data: { permissions },
  });
  return payload.data;
}
