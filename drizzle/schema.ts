import { mysqlTable, mysqlSchema, AnyMySqlColumn, int, varchar, index, unique, text, date, timestamp, mysqlEnum, datetime } from "drizzle-orm/mysql-core"
import { sql } from "drizzle-orm"

export const carLicense = mysqlTable("car_license", {
	carLicenseId: int("car_license_id").autoincrement().notNull(),
	carLicense: varchar("car_license", { length: 50 }).default('NULL'),
	carProvince: varchar("car_province", { length: 100 }).default('NULL'),
	carBrand: varchar("car_brand", { length: 100 }).default('NULL'),
	carModel: varchar("car_model", { length: 100 }).default('NULL'),
	carColor: varchar("car_color", { length: 50 }).default('NULL'),
	carType: varchar("car_type", { length: 20 }).default('NULL'),
	printStatus: varchar("print_status", { length: 5 }).default('\'N\''),
	acId: int("ac_id").default('NULL'),
});

export const positionType = mysqlTable("position_type", {
	psTypeId: int("ps_type_id").autoincrement().notNull(),
	psNameType: varchar("ps_name_type", { length: 255 }).notNull(),
});

export const tblAccount = mysqlTable("tbl_account", {
	acId: int("ac_id").autoincrement().notNull(),
	acCid: varchar("ac_cid", { length: 13 }).notNull(),
	acPassword: varchar("ac_password", { length: 255 }).default('NULL'),
	acUsername: varchar("ac_username", { length: 100 }).default('NULL'),
	acHn: varchar("ac_hn", { length: 20 }).default('NULL'),
	acPname: varchar("ac_pname", { length: 50 }).default('NULL'),
	acFname: varchar("ac_fname", { length: 150 }).default('NULL'),
	acLname: varchar("ac_lname", { length: 150 }).default('NULL'),
	acPnameEng: varchar("ac_pname_eng", { length: 50 }).default('NULL'),
	acFnameEng: varchar("ac_fname_eng", { length: 150 }).default('NULL'),
	acLnameEng: varchar("ac_lname_eng", { length: 150 }).default('NULL'),
	acEmail: varchar("ac_email", { length: 255 }).default('NULL'),
	acPhoneNumber: varchar("ac_phone_number", { length: 20 }).default('NULL'),
	acAddress: text("ac_address").default('NULL'),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	acBirthday: date("ac_birthday", { mode: 'string' }).default('NULL'),
	depId: int("dep_id").default('NULL'),
	psId: int("ps_id").default('NULL'),
	psTypeId: int("ps_type_id").default('NULL'),
	acCertificateNumber: varchar("ac_certificate_number", { length: 100 }).default('NULL'),
	imgProfile: varchar("img_profile", { length: 500 }).default('NULL'),
	rfid: varchar({ length: 100 }).default('NULL'),
	level: int().default(1).notNull(),
	acActive: tinyint("ac_active").default(1).notNull(),
	createdAt: timestamp({ mode: 'string' }).default('current_timestamp()').notNull(),
	updatedAt: timestamp({ mode: 'string' }).default('current_timestamp()').notNull(),
	acRole: mysqlEnum("ac_role", ['admin','member','user']).default('\'user\'').notNull(),
	acNickname: varchar("ac_nickname", { length: 150 }).default('NULL'),
},
(table) => [
	index("idx_account_hn").on(table.acHn),
	index("idx_account_department").on(table.depId),
	index("idx_account_position").on(table.psId),
	index("idx_account_active").on(table.acActive),
	unique("uq_account_cid").on(table.acCid),
	unique("uq_account_username").on(table.acUsername),
]);

export const tblAttendance = mysqlTable("tbl_attendance", {
	id: int().autoincrement().notNull(),
	userId: int("user_id").default('NULL'),
	checktime: datetime({ mode: 'string'}).default('NULL'),
	checktype: varchar({ length: 5 }).default('NULL'),
	verifyCode: varchar("verify_code", { length: 5 }).default('NULL'),
});

export const tblDepartment = mysqlTable("tbl_department", {
	depId: int("dep_id").autoincrement().notNull(),
	depName: varchar("dep_name", { length: 255 }).notNull(),
	depPhone: varchar("dep_phone", { length: 20 }).default('NULL'),
},
(table) => [
	unique("uq_tbl_department_dep_name").on(table.depName),
]);

export const tblPosition = mysqlTable("tbl_position", {
	psId: int("ps_id").autoincrement().notNull(),
	psName: varchar("ps_name", { length: 255 }).notNull(),
});
