import { AppError, ErrorCode } from "@/lib/errors/app-error";
import type { AuthContext } from "./context";

export const Role = { OWNER: "OWNER", ACCOUNTANT: "ACCOUNTANT", STAFF: "STAFF", READONLY: "READONLY" } as const;
export type RoleType = (typeof Role)[keyof typeof Role];

export const Permission = {
  "settings:manage": [Role.OWNER],
  "team:manage": [Role.OWNER],
  "accounts:write": [Role.OWNER, Role.ACCOUNTANT],
  "reports:view": [Role.OWNER, Role.ACCOUNTANT, Role.STAFF, Role.READONLY],
  "invoices:write": [Role.OWNER, Role.ACCOUNTANT, Role.STAFF],
  "bills:write": [Role.OWNER, Role.ACCOUNTANT, Role.STAFF],
  "inventory:write": [Role.OWNER, Role.ACCOUNTANT, Role.STAFF],
  "personal:write": [Role.OWNER, Role.ACCOUNTANT],
  "data:write": [Role.OWNER, Role.ACCOUNTANT, Role.STAFF],
} as const;
export type PermissionKey = keyof typeof Permission;

export function hasPermission(role: RoleType, permission: PermissionKey): boolean {
  return (Permission[permission] as readonly RoleType[]).includes(role);
}
export function requirePermission(ctx: AuthContext, permission: PermissionKey): void {
  if (!hasPermission(ctx.role, permission))
    throw new AppError(ErrorCode.FORBIDDEN, `Your role (${ctx.role}) cannot perform this action`, { details: { required: permission } });
}
const RANK: Record<RoleType, number> = { READONLY: 0, STAFF: 1, ACCOUNTANT: 2, OWNER: 3 };
export function atLeast(role: RoleType, min: RoleType): boolean { return RANK[role] >= RANK[min]; }
