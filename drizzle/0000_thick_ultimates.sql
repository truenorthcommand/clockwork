CREATE TABLE `heads` (
	`owner` text PRIMARY KEY NOT NULL,
	`stream` text NOT NULL,
	`rev` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ledger` (
	`owner` text NOT NULL,
	`stream` text NOT NULL,
	`seq` integer NOT NULL,
	`id` text NOT NULL,
	`body` text NOT NULL,
	PRIMARY KEY(`owner`, `stream`, `seq`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `command_once` ON `ledger` (`owner`,`stream`,`id`);