import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { whatsappService } from "./whatsapp-service";
import { insertDeviceSchema, insertTemplateSchema, insertContactSchema, insertMessageSchema, insertMessageBlastSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import * as XLSX from "xlsx";
import { z } from "zod";
import fs from "fs";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Statistics endpoint
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  // Device routes
  app.get("/api/devices", async (req, res) => {
    try {
      const devices = await storage.getDevices();
      res.json(devices);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch devices" });
    }
  });

  app.post("/api/devices", async (req, res) => {
    try {
      const deviceData = insertDeviceSchema.parse(req.body);
      const device = await storage.createDevice(deviceData);
      res.json(device);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid device data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create device" });
      }
    }
  });

  app.put("/api/devices/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const device = await storage.updateDevice(id, updates);
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }
      res.json(device);
    } catch (error) {
      res.status(500).json({ message: "Failed to update device" });
    }
  });

  app.delete("/api/devices/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      // First logout the WhatsApp client if connected
      await whatsappService.logoutDevice(id);
      
      const success = await storage.deleteDevice(id);
      if (!success) {
        return res.status(404).json({ message: "Device not found" });
      }
      res.json({ message: "Device deleted successfully" });
    } catch (error) {
      console.error("Error deleting device:", error);
      res.status(500).json({ message: "Failed to delete device", error: String(error) });
    }
  });

  // WhatsApp specific device endpoints
  app.post("/api/devices/:id/connect", async (req, res) => {
    try {
      const { id } = req.params;
      const device = await storage.getDevice(id);
      
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }

      const result = await whatsappService.initializeDevice(device.name);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to connect device", error: String(error) });
    }
  });

  app.post("/api/devices/:id/disconnect", async (req, res) => {
    try {
      const { id } = req.params;
      const result = await whatsappService.logoutDevice(id);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to disconnect device", error: String(error) });
    }
  });

  app.post("/api/devices/:id/send-message", async (req, res) => {
    try {
      const { id } = req.params;
      const { phoneNumber, message, mediaPath } = req.body;
      
      if (!phoneNumber || !message) {
        return res.status(400).json({ message: "Phone number and message are required" });
      }

      const result = await whatsappService.sendMessage(id, phoneNumber, message, mediaPath);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to send message", error: String(error) });
    }
  });

  app.post("/api/devices/:id/validate-numbers", async (req, res) => {
    try {
      const { id } = req.params;
      const { phoneNumbers } = req.body;
      
      if (!Array.isArray(phoneNumbers)) {
        return res.status(400).json({ message: "phoneNumbers must be an array" });
      }

      const result = await whatsappService.validatePhoneNumbers(id, phoneNumbers);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to validate phone numbers", error: String(error) });
    }
  });

  // Template routes
  app.get("/api/templates", async (req, res) => {
    try {
      const templates = await storage.getTemplates();
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch templates" });
    }
  });

  app.post("/api/templates", async (req, res) => {
    try {
      const templateData = insertTemplateSchema.parse(req.body);
      const template = await storage.createTemplate(templateData);
      res.json(template);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid template data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create template" });
      }
    }
  });

  app.put("/api/templates/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const template = await storage.updateTemplate(id, updates);
      if (!template) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.json(template);
    } catch (error) {
      res.status(500).json({ message: "Failed to update template" });
    }
  });

  app.delete("/api/templates/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteTemplate(id);
      if (!success) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.json({ message: "Template deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete template" });
    }
  });

  // Contact upload endpoint
  app.post("/api/contacts/upload", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

      const contacts = rawData.slice(1).map((row) => ({
        name: (row[0] as string) || '',
        phoneNumber: (row[1] as string) || '',
      })).filter(contact => contact.name && contact.phoneNumber);

      const createdContacts = await storage.createContacts(contacts);
      res.json({ 
        message: "Contacts uploaded successfully", 
        count: createdContacts.length,
        contacts: createdContacts 
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to upload contacts" });
    }
  });

  // Image upload endpoint
  app.post("/api/images/upload", upload.single('image'), (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image uploaded" });
      }

      // In a real implementation, you would save this to cloud storage
      // For now, we'll just return a mock URL
      const imageUrl = `/uploads/${Date.now()}-${req.file.originalname}`;
      res.json({ imageUrl });
    } catch (error) {
      res.status(500).json({ message: "Failed to upload image" });
    }
  });

  // Message routes
  app.get("/api/messages", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const deviceId = req.query.deviceId as string;
      const status = req.query.status as string;
      
      // Only fetch outbound messages with optional filtering
      const messages = await storage.getMessages(limit, {
        type: 'outbound', // Only outbound messages
        deviceId,
        status
      });
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.get("/api/inbox", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const messages = await storage.getInboxMessages(limit);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inbox messages" });
    }
  });

  // Message blast routes
  app.get("/api/message-blasts", async (req, res) => {
    try {
      const blasts = await storage.getMessageBlasts();
      res.json(blasts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch message blasts" });
    }
  });

  app.post("/api/message-blasts", async (req, res) => {
    try {
      const blastData = insertMessageBlastSchema.parse(req.body);
      const blast = await storage.createMessageBlast(blastData);
      res.json(blast);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid blast data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create message blast" });
      }
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Set WebSocket server for WhatsApp service
  whatsappService.setWebSocketServer(wss);

  wss.on('connection', (ws: WebSocket) => {
    console.log('Client connected to WebSocket');

    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message);
        console.log('Received message:', data);
      } catch (error) {
        console.error('Invalid JSON message:', error);
      }
    });

    ws.on('close', () => {
      console.log('Client disconnected from WebSocket');
    });

    // Send initial connection confirmation
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'connection', status: 'connected' }));
    }
  });

  // Broadcast updates to all connected clients
  const broadcast = (data: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  };

  // Store broadcast function for use in other parts of the application
  (httpServer as any).broadcast = broadcast;

  return httpServer;
}
