import pkg from 'whatsapp-web.js';
const { Client, LocalAuth, MessageMedia } = pkg;
import qrcode from 'qrcode-terminal';
import { storage } from './storage';
import type { WebSocketServer } from 'ws';
import { WebSocket } from 'ws';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

interface WhatsAppClient {
  client: Client;
  deviceId: string;
  status: 'initializing' | 'qr' | 'connecting' | 'connected' | 'disconnected';
  qrCode?: string;
  phoneNumber?: string;
}

class WhatsAppService {
  private clients: Map<string, WhatsAppClient> = new Map();
  private wss?: WebSocketServer;

  setWebSocketServer(wss: WebSocketServer) {
    this.wss = wss;
  }

  private broadcast(data: any) {
    if (this.wss) {
      this.wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(data));
        }
      });
    }
  }

  async initializeDevice(deviceName: string): Promise<{ success: boolean; message: string }> {
    try {
      // Create or update device in database
      const devices = await storage.getDevices();
      let device = devices.find(d => d.name === deviceName);
      
      if (!device) {
        device = await storage.createDevice({
          name: deviceName,
          status: 'initializing',
        });
      } else {
        device = await storage.updateDevice(device.id, { status: 'initializing' });
      }

      if (!device) {
        throw new Error('Failed to create/update device');
      }

      // Initialize WhatsApp client
      const sessionPath = path.join(process.cwd(), 'sessions', deviceName);
      
      // Ensure sessions directory exists
      if (!fs.existsSync(path.join(process.cwd(), 'sessions'))) {
        fs.mkdirSync(path.join(process.cwd(), 'sessions'), { recursive: true });
      }

      const client = new Client({
        authStrategy: new LocalAuth({
          clientId: deviceName,
          dataPath: sessionPath,
        }),
        puppeteer: {
          headless: true,
          executablePath: '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium',
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--disable-gpu',
            '--disable-extensions',
            '--disable-web-security',
            '--disable-dev-shm-usage',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--window-size=1920x1080'
          ],
        },
      });

      const whatsappClient: WhatsAppClient = {
        client,
        deviceId: device.id,
        status: 'initializing',
      };

      this.clients.set(device.id, whatsappClient);

      // Setup event handlers
      client.on('qr', async (qr) => {
        console.log(`QR Code generated for ${deviceName}`);
        qrcode.generate(qr, { small: true });
        
        whatsappClient.status = 'qr';
        whatsappClient.qrCode = qr;
        
        await storage.updateDevice(device.id, { 
          status: 'initializing',
          qrCode: qr 
        });

        this.broadcast({
          type: 'device_status_update',
          deviceId: device.id,
          deviceName,
          status: 'qr_code',
          qrCode: qr,
        });
      });

      client.on('ready', async () => {
        console.log(`WhatsApp client ready for ${deviceName}`);
        const info = client.info;
        
        whatsappClient.status = 'connected';
        whatsappClient.phoneNumber = info.wid.user;
        
        await storage.updateDevice(device.id, {
          status: 'connected',
          phoneNumber: info.wid.user,
          qrCode: null,
          lastActive: new Date(),
        });

        this.broadcast({
          type: 'device_status_update',
          deviceId: device.id,
          deviceName,
          status: 'connected',
          phoneNumber: info.wid.user,
        });
      });

      client.on('authenticated', () => {
        console.log(`Authentication successful for ${deviceName}`);
        whatsappClient.status = 'connecting';
      });

      client.on('auth_failure', async (msg) => {
        console.error(`Authentication failed for ${deviceName}:`, msg);
        whatsappClient.status = 'disconnected';
        
        await storage.updateDevice(device.id, { 
          status: 'disconnected',
          qrCode: null 
        });

        this.broadcast({
          type: 'device_status_update',
          deviceId: device.id,
          deviceName,
          status: 'auth_failure',
          error: msg,
        });
      });

      client.on('disconnected', async (reason) => {
        console.log(`Client disconnected for ${deviceName}:`, reason);
        whatsappClient.status = 'disconnected';
        
        await storage.updateDevice(device.id, { 
          status: 'disconnected',
          qrCode: null 
        });

        this.broadcast({
          type: 'device_status_update',
          deviceId: device.id,
          deviceName,
          status: 'disconnected',
          reason,
        });

        this.clients.delete(device.id);
      });

      client.on('message', async (message) => {
        // Handle incoming messages
        if (!message.fromMe) {
          const contact = await message.getContact();
          const chat = await message.getChat();
          
          // Create contact if not exists
          let contactRecord = await storage.createContact({
            name: contact.pushname || contact.name || 'Unknown',
            phoneNumber: contact.number,
          });

          // Save message to database
          await storage.createMessage({
            deviceId: device.id,
            contactId: contactRecord.id,
            content: message.body,
            type: 'inbound',
            status: 'received',
          });

          this.broadcast({
            type: 'new_inbox_message',
            deviceId: device.id,
            from: contact.number,
            message: message.body,
          });
        }
      });

      // Initialize the client
      await client.initialize();

      return {
        success: true,
        message: `WhatsApp client initialized for ${deviceName}. Please scan the QR code.`,
      };

    } catch (error) {
      console.error(`Error initializing WhatsApp client for ${deviceName}:`, error);
      return {
        success: false,
        message: `Failed to initialize WhatsApp client: ${error}`,
      };
    }
  }

  async sendMessage(deviceId: string, phoneNumber: string, message: string, mediaPath?: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const whatsappClient = this.clients.get(deviceId);
      
      console.log(`Sending message: deviceId=${deviceId}, client exists=${!!whatsappClient}, status=${whatsappClient?.status}`);
      console.log(`Active clients:`, Array.from(this.clients.keys()));
      
      if (!whatsappClient || whatsappClient.status !== 'connected') {
        return {
          success: false,
          error: 'WhatsApp client not connected for this device',
        };
      }

      // Format phone number properly for WhatsApp Web.js
      let formattedNumber = phoneNumber;
      
      // Remove any existing @c.us suffix
      if (formattedNumber.includes('@c.us')) {
        formattedNumber = formattedNumber.replace('@c.us', '');
      }
      
      // Remove any non-numeric characters except +
      formattedNumber = formattedNumber.replace(/[^0-9+]/g, '');
      
      // Ensure it starts with country code (62 for Indonesia)
      if (formattedNumber.startsWith('0')) {
        formattedNumber = '62' + formattedNumber.substring(1);
      } else if (!formattedNumber.startsWith('62') && !formattedNumber.startsWith('+62')) {
        formattedNumber = '62' + formattedNumber;
      }
      
      // Remove + if present
      formattedNumber = formattedNumber.replace('+', '');
      
      // Add @c.us suffix
      formattedNumber = `${formattedNumber}@c.us`;
      
      console.log(`Original: ${phoneNumber} → Formatted: ${formattedNumber}`);

      let messageId: string;

      if (mediaPath && fs.existsSync(mediaPath)) {
        // Send with media
        const media = MessageMedia.fromFilePath(mediaPath);
        const sentMessage = await whatsappClient.client.sendMessage(formattedNumber, media, { 
          caption: message 
        });
        messageId = sentMessage.id.id;
      } else {
        // Send text message
        const sentMessage = await whatsappClient.client.sendMessage(formattedNumber, message);
        messageId = sentMessage.id.id;
      }

      return {
        success: true,
        messageId,
      };

    } catch (error) {
      console.error('Error sending message:', error);
      return {
        success: false,
        error: String(error),
      };
    }
  }

  async logoutDevice(deviceId: string): Promise<{ success: boolean; message: string }> {
    try {
      const whatsappClient = this.clients.get(deviceId);
      
      if (whatsappClient) {
        await whatsappClient.client.logout();
        this.clients.delete(deviceId);
      }

      await storage.updateDevice(deviceId, { 
        status: 'disconnected',
        qrCode: null,
        phoneNumber: null 
      });

      return {
        success: true,
        message: 'Device logged out successfully',
      };

    } catch (error) {
      console.error('Error logging out device:', error);
      return {
        success: false,
        message: `Failed to logout device: ${error}`,
      };
    }
  }

  async validatePhoneNumbers(deviceId: string, phoneNumbers: string[]): Promise<{ number: string; isValid: boolean }[]> {
    try {
      const whatsappClient = this.clients.get(deviceId);
      
      if (!whatsappClient || whatsappClient.status !== 'connected') {
        return phoneNumbers.map(number => ({ number, isValid: false }));
      }

      const results = await Promise.all(
        phoneNumbers.map(async (number) => {
          try {
            const formattedNumber = number.includes('@c.us') ? number : `${number}@c.us`;
            const isRegistered = await whatsappClient.client.isRegisteredUser(formattedNumber);
            return { number, isValid: isRegistered };
          } catch (error) {
            return { number, isValid: false };
          }
        })
      );

      return results;

    } catch (error) {
      console.error('Error validating phone numbers:', error);
      return phoneNumbers.map(number => ({ number, isValid: false }));
    }
  }

  getClientStatus(deviceId: string): string {
    const client = this.clients.get(deviceId);
    return client?.status || 'disconnected';
  }

  getAllClientStatuses(): Record<string, string> {
    const statuses: Record<string, string> = {};
    for (const [deviceId, client] of this.clients) {
      statuses[deviceId] = client.status;
    }
    return statuses;
  }
}

export const whatsappService = new WhatsAppService();