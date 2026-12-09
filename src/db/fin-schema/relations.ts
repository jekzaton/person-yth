import { relations } from "drizzle-orm";
import {
  finOt,
  finSalary,
  permission,
  token,
  userType,
} from "./schema";

export const finOtRelations = relations(finOt, () => ({}));

export const finSalaryRelations = relations(finSalary, () => ({}));

export const permissionRelations = relations(permission, () => ({}));

export const tokenRelations = relations(token, () => ({}));

export const userTypeRelations = relations(userType, () => ({}));
