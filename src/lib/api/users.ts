import { apiRequest } from "./client";
import type { Role } from "./roles";

export interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  roles: string[];
  permissions: string[];
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  role: string;
  roles: string[];
}

export interface UpdateUserInput {
  role?: string;
  roles?: string[];
  is_active?: boolean;
}

export async function listUsers(roleFilter?: string): Promise<User[]> {
  const payload = await apiRequest<{ data: User[] }>({
    method: "GET",
    url: "/api/v1/users",
    params: roleFilter ? { role: roleFilter } : undefined,
  });
  return payload.data;
}

export async function getUser(id: string): Promise<User> {
  const payload = await apiRequest<{ data: User }>({
    method: "GET",
    url: `/api/v1/users/${id}`,
  });
  return payload.data;
}

export async function listAssignableRoles(): Promise<Role[]> {
  const payload = await apiRequest<{ data: Role[] }>({
    method: "GET",
    url: "/api/v1/users/assignable-roles",
  });
  return payload.data;
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const payload = await apiRequest<{ data: User }>({
    method: "POST",
    url: "/api/v1/users",
    data: input,
  });
  return payload.data;
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<User> {
  const payload = await apiRequest<{ data: User }>({
    method: "PATCH",
    url: `/api/v1/users/${id}`,
    data: input,
  });
  return payload.data;
}

export async function resetUserPassword(id: string, newPassword: string): Promise<void> {
  await apiRequest<void>({
    method: "POST",
    url: `/api/v1/users/${id}/reset-password`,
    data: { new_password: newPassword },
  });
}

export async function revokeUserSessions(id: string): Promise<void> {
  await apiRequest<void>({
    method: "POST",
    url: `/api/v1/users/${id}/revoke-sessions`,
  });
}

export async function resetUserMFA(id: string): Promise<void> {
  await apiRequest<void>({
    method: "POST",
    url: `/api/v1/users/${id}/reset-mfa`,
  });
}
