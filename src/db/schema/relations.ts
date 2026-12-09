import { relations } from "drizzle-orm";
import { tblAccount } from "./tbl_account";
import { carLicense } from "./car_license";

export const carLicenseRelations = relations(carLicense, ({ one }) => ({
  owner: one(tblAccount, {
    fields: [carLicense.ac_id],
    references: [tblAccount.ac_id],
  }),
}));
