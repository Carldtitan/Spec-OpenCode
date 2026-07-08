DROP INDEX `workspace_REDACTED_id` ON `subscription`;--> statement-breakpoint
ALTER TABLE `subscription` ADD CONSTRAINT `workspace_REDACTED_id` UNIQUE(`workspace_id`,`REDACTED_id`);