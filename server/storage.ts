import { 
  users, devices, templates, contacts, messages, messageBlasts, messageQueue,
  type User, type InsertUser, type Device, type InsertDevice, 
  type Template, type InsertTemplate, type Contact, type InsertContact,
  type Message, type InsertMessage, type MessageBlast, type InsertMessageBlast,
  type MessageQueue, type InsertMessageQueue
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, sql, count } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Device methods
  getDevices(): Promise<Device[]>;
  getDevice(id: string): Promise<Device | undefined>;
  createDevice(device: InsertDevice): Promise<Device>;
  updateDevice(id: string, updates: Partial<Device>): Promise<Device | undefined>;
  deleteDevice(id: string): Promise<boolean>;

  // Template methods
  getTemplates(): Promise<Template[]>;
  getTemplate(id: string): Promise<Template | undefined>;
  createTemplate(template: InsertTemplate): Promise<Template>;
  updateTemplate(id: string, updates: Partial<Template>): Promise<Template | undefined>;
  deleteTemplate(id: string): Promise<boolean>;

  // Contact methods
  getContacts(): Promise<Contact[]>;
  getContact(id: string): Promise<Contact | undefined>;
  createContact(contact: InsertContact): Promise<Contact>;
  createContacts(contacts: InsertContact[]): Promise<Contact[]>;

  // Message methods
  getMessages(limit?: number): Promise<(Message & { device: Device | null; contact: Contact | null; template: Template | null })[]>;
  getMessage(id: string): Promise<Message | undefined>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: string, updates: Partial<Message>): Promise<Message | undefined>;
  getInboxMessages(limit?: number): Promise<Message[]>;

  // Message blast methods
  getMessageBlasts(): Promise<MessageBlast[]>;
  createMessageBlast(blast: InsertMessageBlast): Promise<MessageBlast>;
  updateMessageBlast(id: string, updates: Partial<MessageBlast>): Promise<MessageBlast | undefined>;

  // Message queue methods
  getQueueItems(): Promise<MessageQueue[]>;
  createQueueItem(item: InsertMessageQueue): Promise<MessageQueue>;
  updateQueueItem(id: string, updates: Partial<MessageQueue>): Promise<MessageQueue | undefined>;

  // Statistics
  getStats(): Promise<{
    devicesCount: number;
    messagesCount: number;
    deliveryRate: number;
    queueCount: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getDevices(): Promise<Device[]> {
    return await db.select().from(devices).orderBy(desc(devices.createdAt));
  }

  async getDevice(id: string): Promise<Device | undefined> {
    const [device] = await db.select().from(devices).where(eq(devices.id, id));
    return device || undefined;
  }

  async createDevice(device: InsertDevice): Promise<Device> {
    const [newDevice] = await db.insert(devices).values(device).returning();
    return newDevice;
  }

  async updateDevice(id: string, updates: Partial<Device>): Promise<Device | undefined> {
    const [updated] = await db.update(devices).set(updates).where(eq(devices.id, id)).returning();
    return updated || undefined;
  }

  async deleteDevice(id: string): Promise<boolean> {
    try {
      // Delete related records first to avoid foreign key constraint errors
      await db.delete(messageQueue).where(eq(messageQueue.deviceId, id));
      await db.delete(messageBlasts).where(eq(messageBlasts.deviceId, id));
      await db.delete(messages).where(eq(messages.deviceId, id));
      
      // Now delete the device
      const result = await db.delete(devices).where(eq(devices.id, id));
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error("Error in deleteDevice:", error);
      throw error;
    }
  }

  async getTemplates(): Promise<Template[]> {
    return await db.select().from(templates).orderBy(desc(templates.createdAt));
  }

  async getTemplate(id: string): Promise<Template | undefined> {
    const [template] = await db.select().from(templates).where(eq(templates.id, id));
    return template || undefined;
  }

  async createTemplate(template: InsertTemplate): Promise<Template> {
    const [newTemplate] = await db.insert(templates).values(template).returning();
    return newTemplate;
  }

  async updateTemplate(id: string, updates: Partial<Template>): Promise<Template | undefined> {
    const [updated] = await db.update(templates).set(updates).where(eq(templates.id, id)).returning();
    return updated || undefined;
  }

  async deleteTemplate(id: string): Promise<boolean> {
    const result = await db.delete(templates).where(eq(templates.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getContacts(): Promise<Contact[]> {
    return await db.select().from(contacts).orderBy(desc(contacts.createdAt));
  }

  async getContact(id: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.id, id));
    return contact || undefined;
  }

  async createContact(contact: InsertContact): Promise<Contact> {
    const [newContact] = await db.insert(contacts).values(contact).returning();
    return newContact;
  }

  async createContacts(contactList: InsertContact[]): Promise<Contact[]> {
    return await db.insert(contacts).values(contactList).returning();
  }

  async getMessages(limit = 50, filters?: {
    type?: string;
    deviceId?: string;
    status?: string;
  }): Promise<(Message & { device: Device | null; contact: Contact | null; template: Template | null })[]> {
    let query = db.select({
      id: messages.id,
      deviceId: messages.deviceId,
      contactId: messages.contactId,
      templateId: messages.templateId,
      content: messages.content,
      imageUrl: messages.imageUrl,
      status: messages.status,
      type: messages.type,
      scheduledAt: messages.scheduledAt,
      sentAt: messages.sentAt,
      createdAt: messages.createdAt,
      device: devices,
      contact: contacts,
      template: templates,
    })
    .from(messages)
    .leftJoin(devices, eq(messages.deviceId, devices.id))
    .leftJoin(contacts, eq(messages.contactId, contacts.id))
    .leftJoin(templates, eq(messages.templateId, templates.id));

    // Apply filters
    const conditions = [];
    if (filters?.type) {
      conditions.push(eq(messages.type, filters.type));
    }
    if (filters?.deviceId) {
      conditions.push(eq(messages.deviceId, filters.deviceId));
    }
    if (filters?.status) {
      conditions.push(eq(messages.status, filters.status));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const result = await query
      .orderBy(desc(messages.createdAt))
      .limit(limit);

    return result;
  }

  async getMessage(id: string): Promise<Message | undefined> {
    const [message] = await db.select().from(messages).where(eq(messages.id, id));
    return message || undefined;
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    return newMessage;
  }

  async updateMessage(id: string, updates: Partial<Message>): Promise<Message | undefined> {
    const [updated] = await db.update(messages).set(updates).where(eq(messages.id, id)).returning();
    return updated || undefined;
  }

  async getInboxMessages(limit = 50): Promise<Message[]> {
    return await db.select().from(messages)
      .where(eq(messages.type, "inbound"))
      .orderBy(desc(messages.createdAt))
      .limit(limit);
  }

  async getMessageBlasts(): Promise<MessageBlast[]> {
    return await db.select().from(messageBlasts).orderBy(desc(messageBlasts.createdAt));
  }

  async createMessageBlast(blast: InsertMessageBlast): Promise<MessageBlast> {
    const [newBlast] = await db.insert(messageBlasts).values(blast).returning();
    return newBlast;
  }

  async updateMessageBlast(id: string, updates: Partial<MessageBlast>): Promise<MessageBlast | undefined> {
    const [updated] = await db.update(messageBlasts).set(updates).where(eq(messageBlasts.id, id)).returning();
    return updated || undefined;
  }

  async getQueueItems(): Promise<MessageQueue[]> {
    return await db.select().from(messageQueue).orderBy(desc(messageQueue.createdAt));
  }

  async createQueueItem(item: InsertMessageQueue): Promise<MessageQueue> {
    const [newItem] = await db.insert(messageQueue).values(item).returning();
    return newItem;
  }

  async updateQueueItem(id: string, updates: Partial<MessageQueue>): Promise<MessageQueue | undefined> {
    const [updated] = await db.update(messageQueue).set(updates).where(eq(messageQueue.id, id)).returning();
    return updated || undefined;
  }

  async getStats(): Promise<{
    devicesCount: number;
    messagesCount: number;
    deliveryRate: number;
    queueCount: number;
  }> {
    const devicesResult = await db.select({ count: count() }).from(devices);
    const messagesResult = await db.select({ count: count() }).from(messages)
      .where(and(
        eq(messages.type, "outbound"),
        sql`DATE(${messages.createdAt}) = CURRENT_DATE`
      ));
    
    const deliveredResult = await db.select({ count: count() }).from(messages)
      .where(and(
        eq(messages.type, "outbound"),
        or(eq(messages.status, "delivered"), eq(messages.status, "read")),
        sql`DATE(${messages.createdAt}) = CURRENT_DATE`
      ));

    const queueResult = await db.select({ count: count() }).from(messageQueue)
      .where(eq(messageQueue.status, "pending"));

    const devicesCount = devicesResult[0]?.count || 0;
    const messagesCount = messagesResult[0]?.count || 0;
    const deliveredCount = deliveredResult[0]?.count || 0;
    const queueCount = queueResult[0]?.count || 0;

    const deliveryRate = messagesCount > 0 ? Math.round((deliveredCount / messagesCount) * 100) : 0;

    return {
      devicesCount,
      messagesCount,
      deliveryRate,
      queueCount,
    };
  }
}

export const storage = new DatabaseStorage();
