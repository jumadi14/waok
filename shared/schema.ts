import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const devices = pgTable("devices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  phoneNumber: text("phone_number"),
  status: text("status").notNull().default("disconnected"), // connected, disconnected, initializing
  qrCode: text("qr_code"),
  lastActive: timestamp("last_active"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const templates = pgTable("templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  content: text("content").notNull(),
  usageCount: integer("usage_count").default(0),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const contacts = pgTable("contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  phoneNumber: text("phone_number").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  deviceId: varchar("device_id").references(() => devices.id),
  contactId: varchar("contact_id").references(() => contacts.id),
  templateId: varchar("template_id").references(() => templates.id),
  content: text("content").notNull(),
  imageUrl: text("image_url"),
  status: text("status").notNull().default("pending"), // pending, sent, delivered, read, failed
  type: text("type").notNull().default("outbound"), // outbound, inbound
  scheduledAt: timestamp("scheduled_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const messageBlasts = pgTable("message_blasts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  deviceId: varchar("device_id").references(() => devices.id),
  templateId: varchar("template_id").references(() => templates.id),
  scheduledTime: text("scheduled_time"),
  interval: integer("interval").default(10),
  imageUrl: text("image_url"),
  status: text("status").notNull().default("pending"), // pending, processing, completed, failed
  totalContacts: integer("total_contacts").default(0),
  sentCount: integer("sent_count").default(0),
  deliveredCount: integer("delivered_count").default(0),
  failedCount: integer("failed_count").default(0),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const messageQueue = pgTable("message_queue", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  messageBlastId: varchar("message_blast_id").references(() => messageBlasts.id),
  deviceId: varchar("device_id").references(() => devices.id),
  contactId: varchar("contact_id").references(() => contacts.id),
  templateId: varchar("template_id").references(() => templates.id),
  content: text("content").notNull(),
  imageUrl: text("image_url"),
  status: text("status").notNull().default("pending"), // pending, sent, failed
  messageId: text("message_id"), // WhatsApp message ID
  error: text("error"),
  scheduledAt: timestamp("scheduled_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

// Relations
export const devicesRelations = relations(devices, ({ many }) => ({
  messages: many(messages),
  messageBlasts: many(messageBlasts),
}));

export const templatesRelations = relations(templates, ({ many }) => ({
  messages: many(messages),
  messageBlasts: many(messageBlasts),
}));

export const contactsRelations = relations(contacts, ({ many }) => ({
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  device: one(devices, { fields: [messages.deviceId], references: [devices.id] }),
  contact: one(contacts, { fields: [messages.contactId], references: [contacts.id] }),
  template: one(templates, { fields: [messages.templateId], references: [templates.id] }),
}));

export const messageBlastsRelations = relations(messageBlasts, ({ one, many }) => ({
  device: one(devices, { fields: [messageBlasts.deviceId], references: [devices.id] }),
  template: one(templates, { fields: [messageBlasts.templateId], references: [templates.id] }),
  queueItems: many(messageQueue),
}));

export const messageQueueRelations = relations(messageQueue, ({ one }) => ({
  blast: one(messageBlasts, { fields: [messageQueue.messageBlastId], references: [messageBlasts.id] }),
  device: one(devices, { fields: [messageQueue.deviceId], references: [devices.id] }),
  contact: one(contacts, { fields: [messageQueue.contactId], references: [contacts.id] }),
  template: one(templates, { fields: [messageQueue.templateId], references: [templates.id] }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export const insertDeviceSchema = createInsertSchema(devices).omit({
  id: true,
  createdAt: true,
  lastActive: true,
});

export const insertTemplateSchema = createInsertSchema(templates).omit({
  id: true,
  createdAt: true,
  usageCount: true,
});

export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
  sentAt: true,
});

export const insertMessageBlastSchema = createInsertSchema(messageBlasts).omit({
  id: true,
  createdAt: true,
  sentCount: true,
  deliveredCount: true,
  failedCount: true,
  startedAt: true,
  completedAt: true,
});

export const insertMessageQueueSchema = createInsertSchema(messageQueue).omit({
  id: true,
  createdAt: true,
  sentAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Device = typeof devices.$inferSelect;
export type InsertDevice = z.infer<typeof insertDeviceSchema>;

export type Template = typeof templates.$inferSelect;
export type InsertTemplate = z.infer<typeof insertTemplateSchema>;

export type Contact = typeof contacts.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export type MessageBlast = typeof messageBlasts.$inferSelect;
export type InsertMessageBlast = z.infer<typeof insertMessageBlastSchema>;

export type MessageQueue = typeof messageQueue.$inferSelect;
export type InsertMessageQueue = z.infer<typeof insertMessageQueueSchema>;
