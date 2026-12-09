-- Current sql file was generated after introspecting the database
-- If you want to run this migration please uncomment this code before executing migrations
/*
CREATE TABLE `fin_ot` (
	`ot_id` int(11) AUTO_INCREMENT NOT NULL,
	`user_id` int(11) DEFAULT 'NULL',
	`ot_date_upload` date DEFAULT 'NULL',
	`ot_date_pay` date DEFAULT 'NULL',
	`g_month` date DEFAULT 'NULL',
	`g_money_ot` double(10,2) unsigned DEFAULT 'NULL',
	`g_money_c11` double(10,2) unsigned DEFAULT 'NULL',
	`c11s_mpay` date DEFAULT 'NULL',
	`c11e_mpay` date DEFAULT 'NULL',
	`g_money_not_pracmed` double(10,2) unsigned DEFAULT 'NULL',
	`not_pracmeds_mpay` date DEFAULT 'NULL',
	`not_pracmede_mpay` date DEFAULT 'NULL',
	`g_money_pts_a` double(10,2) unsigned DEFAULT 'NULL',
	`g_money_pts_b` double(10,2) unsigned DEFAULT 'NULL',
	`ptss_mpay` date DEFAULT 'NULL',
	`ptse_mpay` date DEFAULT 'NULL',
	`g_money_coffers` double(10,2) unsigned DEFAULT 'NULL',
	`g_money_edu_child` double(10,2) unsigned DEFAULT 'NULL',
	`g_money_postmortem_exam` double(10,2) unsigned DEFAULT 'NULL',
	`g_money_sum` double(10,2) unsigned DEFAULT 'NULL',
	`d_money_tax` double(10,2) unsigned DEFAULT 'NULL',
	`d_money_insurance` double(10,2) unsigned DEFAULT 'NULL',
	`d_money_cooperative` double(10,2) unsigned DEFAULT 'NULL',
	`d_money_electric_water` double(10,2) unsigned DEFAULT 'NULL',
	`d_money_flat_cable` double(10,2) unsigned DEFAULT 'NULL',
	`d_money_minimart` double(10,2) unsigned DEFAULT 'NULL',
	`net_income_ktb` double(10,2) unsigned DEFAULT 'NULL',
	`net_income_scb` double(10,2) unsigned DEFAULT 'NULL',
	`user_bank` varchar(5) DEFAULT 'NULL'
);
--> statement-breakpoint
CREATE TABLE `fin_salary` (
	`salary_id` int(11) AUTO_INCREMENT NOT NULL,
	`salary_date_upload` date DEFAULT 'NULL',
	`salary_date_pay` date DEFAULT 'NULL',
	`g_month` date DEFAULT 'NULL',
	`user_id` int(11) DEFAULT 'NULL',
	`g_salary` double(10,2) DEFAULT 'NULL',
	`g_salary_overdue` double(10,2) DEFAULT 'NULL',
	`g_pks_overdue` double(10,2) DEFAULT 'NULL',
	`g_salay_sum` double(10,2) DEFAULT 'NULL',
	`d_cks` double(10,2) DEFAULT 'NULL',
	`d_pks` double(10,2) DEFAULT 'NULL',
	`d_money_refund` double(10,2) DEFAULT 'NULL',
	`d_money_cooperative` double(10,2) DEFAULT 'NULL',
	`d_money_gsb` double(10,2) DEFAULT 'NULL',
	`d_money_fund` double(10,2) DEFAULT 'NULL',
	`net_income_ktb` double(10,2) DEFAULT 'NULL',
	`net_income_scb` double(10,2) DEFAULT 'NULL',
	`user_bank` varchar(5) DEFAULT 'NULL',
	`user_type` varchar(2) DEFAULT 'NULL'
);
--> statement-breakpoint
CREATE TABLE `permission` (
	`id_permission` int(11) AUTO_INCREMENT NOT NULL,
	`id_user_permission` varchar(15) DEFAULT 'NULL',
	`permission` varchar(5) DEFAULT 'NULL'
);
--> statement-breakpoint
CREATE TABLE `token` (
	`id` int(11) AUTO_INCREMENT NOT NULL,
	`token` varchar(200) DEFAULT 'NULL',
	`time_token` datetime DEFAULT 'NULL',
	`user_id` int(11) DEFAULT 'NULL'
);
--> statement-breakpoint
CREATE TABLE `user_type` (
	`user_type_id` int(11) AUTO_INCREMENT NOT NULL,
	`user_type_name` varchar(30) DEFAULT 'NULL'
);

*/