import { storage } from './storage';
import { whatsappService } from './whatsapp-service';
import type { MessageBlast, Contact, Template } from '@shared/schema';

class QueueProcessor {
  private isProcessing = false;
  private intervalId?: NodeJS.Timeout;

  start() {
    if (this.intervalId) return;
    
    console.log('Queue processor started');
    
    // Process queue every 30 seconds
    this.intervalId = setInterval(() => {
      this.processQueue();
    }, 30000);

    // Process immediately on start
    this.processQueue();
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
      console.log('Queue processor stopped');
    }
  }

  private async processQueue() {
    if (this.isProcessing) return;
    
    this.isProcessing = true;
    
    try {
      // Get pending message blasts that should be executed
      const blasts = await storage.getMessageBlasts();
      const now = new Date();

      for (const blast of blasts) {
        await this.processMessageBlast(blast, now);
      }

      // Process individual queued messages
      await this.processQueuedMessages();
      
    } catch (error) {
      console.error('Error processing queue:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  private async processMessageBlast(blast: MessageBlast, now: Date) {
    // Skip if already processing or completed
    if (blast.status === 'processing' || blast.status === 'completed') {
      return;
    }

    // Check if it's time to send (for scheduled blasts)
    if (blast.scheduledTime) {
      const scheduledTime = new Date(blast.scheduledTime);
      if (scheduledTime > now) {
        return; // Not time yet
      }
    }

    console.log(`Processing message blast: ${blast.name}`);

    try {
      // Update blast status to processing
      await storage.updateMessageBlast(blast.id, { 
        status: 'processing',
        startedAt: now 
      });

      // Get template and contacts
      const template = blast.templateId ? await storage.getTemplate(blast.templateId) : null;
      if (!template) {
        await storage.updateMessageBlast(blast.id, { 
          status: 'failed',
          completedAt: now 
        });
        return;
      }

      const contacts = await storage.getContacts();
      
      if (!contacts.length) {
        await storage.updateMessageBlast(blast.id, { 
          status: 'completed',
          completedAt: now,
          sentCount: 0,
          failedCount: 0
        });
        return;
      }

      // Create queue items for each contact
      let queuedCount = 0;
      for (const contact of contacts) {
        let scheduledAt: Date;
        
        if (blast.scheduledTime) {
          // Parse the scheduled time - handle both ISO string and time string
          try {
            if (blast.scheduledTime.includes(':')) {
              // Time format like "14:30"
              const today = new Date();
              const [hours, minutes] = blast.scheduledTime.split(':');
              scheduledAt = new Date(today.getFullYear(), today.getMonth(), today.getDate(), parseInt(hours), parseInt(minutes));
            } else {
              scheduledAt = new Date(blast.scheduledTime);
            }
          } catch (error) {
            console.error('Error parsing scheduled time:', blast.scheduledTime, error);
            scheduledAt = now;
          }
        } else {
          scheduledAt = now;
        }

        // Add interval delay for each contact
        scheduledAt.setSeconds(scheduledAt.getSeconds() + (queuedCount * (blast.interval || 10)));

        // Replace placeholders in template content
        let messageContent = template.content;
        messageContent = messageContent.replace(/\{nama\}/gi, contact.name);
        messageContent = messageContent.replace(/\{name\}/gi, contact.name);
        messageContent = messageContent.replace(/\{nomor\}/gi, contact.phoneNumber);
        messageContent = messageContent.replace(/\{phone\}/gi, contact.phoneNumber);
        
        console.log(`Template replacement for ${contact.name}: "${template.content}" -> "${messageContent}"`);

        await storage.createQueueItem({
          messageBlastId: blast.id,
          deviceId: blast.deviceId,
          contactId: contact.id,
          templateId: blast.templateId,
          content: messageContent, // Use replaced content
          imageUrl: blast.imageUrl,
          scheduledAt: scheduledAt,
          status: 'pending'
        });

        // Create message record immediately with pending status for history
        await storage.createMessage({
          deviceId: blast.deviceId,
          contactId: contact.id,
          templateId: blast.templateId,
          content: messageContent,
          imageUrl: blast.imageUrl,
          type: 'outbound',
          status: 'pending',
          scheduledAt: scheduledAt
        });

        queuedCount++;
      }

      console.log(`Queued ${queuedCount} messages for blast: ${blast.name}`);

    } catch (error) {
      console.error(`Error processing blast ${blast.name}:`, error);
      await storage.updateMessageBlast(blast.id, { 
        status: 'failed',
        completedAt: now 
      });
    }
  }

  private async processQueuedMessages() {
    const queueItems = await storage.getQueueItems();
    const now = new Date();

    let sentCount = 0;
    let failedCount = 0;
    const processedBlastIds = new Set<string>();

    for (const item of queueItems) {
      if (item.status !== 'pending') continue;

      // Check if it's time to send
      if (item.scheduledAt && new Date(item.scheduledAt) > now) {
        continue;
      }

      try {
        // Get contact information
        const contact = item.contactId ? await storage.getContact(item.contactId) : null;
        if (!contact) {
          await storage.updateQueueItem(item.id, { 
            status: 'failed',
            sentAt: now,
            error: 'Contact not found'
          });
          failedCount++;
          continue;
        }

        // Send message via WhatsApp
        const result = await whatsappService.sendMessage(
          item.deviceId,
          contact.phoneNumber,
          item.content,
          item.imageUrl || undefined
        );

        if (result.success) {
          // Update queue item as sent
          await storage.updateQueueItem(item.id, {
            status: 'sent',
            sentAt: now,
            messageId: result.messageId
          });

          // Create message record for history
          await storage.createMessage({
            deviceId: item.deviceId,
            contactId: item.contactId,
            templateId: item.templateId,
            content: item.content,
            imageUrl: item.imageUrl,
            type: 'outbound',
            status: 'sent',
            sentAt: now,
            scheduledAt: item.scheduledAt
          });

          sentCount++;
          console.log(`Message sent to ${contact.phoneNumber}: ${result.messageId}`);
        } else {
          // Update queue item as failed
          await storage.updateQueueItem(item.id, {
            status: 'failed',
            sentAt: now,
            error: result.error
          });

          // Still create message record for history with failed status
          await storage.createMessage({
            deviceId: item.deviceId,
            contactId: item.contactId,
            templateId: item.templateId,
            content: item.content,
            imageUrl: item.imageUrl,
            type: 'outbound',
            status: 'failed',
            scheduledAt: item.scheduledAt
          });

          failedCount++;
          console.log(`Failed to send message to ${contact.phoneNumber}: ${result.error}`);
        }

        // Track which blasts we've processed
        if (item.messageBlastId) {
          processedBlastIds.add(item.messageBlastId);
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (error) {
        console.error(`Error sending queued message ${item.id}:`, error);
        await storage.updateQueueItem(item.id, {
          status: 'failed',
          sentAt: now,
          error: String(error)
        });
        failedCount++;
      }
    }

    // Update blast completion status
    for (const blastId of processedBlastIds) {
      await this.updateBlastCompletion(blastId);
    }

    if (sentCount > 0 || failedCount > 0) {
      console.log(`Queue processing completed: ${sentCount} sent, ${failedCount} failed`);
    }
  }

  private async updateBlastCompletion(blastId: string) {
    try {
      const queueItems = await storage.getQueueItems();
      const blastItems = queueItems.filter(item => item.messageBlastId === blastId);
      
      const pendingItems = blastItems.filter(item => item.status === 'pending');
      
      // If no pending items, mark blast as completed
      if (pendingItems.length === 0) {
        const sentItems = blastItems.filter(item => item.status === 'sent');
        const failedItems = blastItems.filter(item => item.status === 'failed');
        
        await storage.updateMessageBlast(blastId, {
          status: 'completed',
          completedAt: new Date(),
          sentCount: sentItems.length,
          failedCount: failedItems.length
        });

        console.log(`Blast ${blastId} completed: ${sentItems.length} sent, ${failedItems.length} failed`);
      }
    } catch (error) {
      console.error(`Error updating blast completion for ${blastId}:`, error);
    }
  }
}

export const queueProcessor = new QueueProcessor();