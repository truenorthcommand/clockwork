import {sqliteTable,text,integer,primaryKey,uniqueIndex} from "drizzle-orm/sqlite-core";
export const heads=sqliteTable("heads",{owner:text("owner").primaryKey(),stream:text("stream").notNull(),rev:integer("rev").notNull()});
export const ledger=sqliteTable("ledger",{owner:text("owner").notNull(),stream:text("stream").notNull(),seq:integer("seq").notNull(),id:text("id").notNull(),body:text("body").notNull()},t=>[primaryKey({columns:[t.owner,t.stream,t.seq]}),uniqueIndex("command_once").on(t.owner,t.stream,t.id)]);
