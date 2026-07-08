ALTER TABLE `REDACTED` ADD `account_id` varchar(30);--> statement-breakpoint
ALTER TABLE `REDACTED` ADD `old_account_id` varchar(30);--> statement-breakpoint
ALTER TABLE `REDACTED` ADD CONSTRAINT `REDACTED_account_id` UNIQUE(`workspace_id`,`account_id`);