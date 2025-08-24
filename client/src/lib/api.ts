import { apiRequest } from "./queryClient";

export const api = {
  // Stats
  getStats: () => fetch('/api/stats').then(res => res.json()),

  // Devices
  getDevices: () => fetch('/api/devices').then(res => res.json()),
  createDevice: (data: any) => apiRequest('POST', '/api/devices', data),
  updateDevice: (id: string, data: any) => apiRequest('PUT', `/api/devices/${id}`, data),
  deleteDevice: (id: string) => apiRequest('DELETE', `/api/devices/${id}`),

  // Templates
  getTemplates: () => fetch('/api/templates').then(res => res.json()),
  createTemplate: (data: any) => apiRequest('POST', '/api/templates', data),
  updateTemplate: (id: string, data: any) => apiRequest('PUT', `/api/templates/${id}`, data),
  deleteTemplate: (id: string) => apiRequest('DELETE', `/api/templates/${id}`),

  // Messages
  getMessages: () => fetch('/api/messages').then(res => res.json()),
  getInboxMessages: () => fetch('/api/inbox').then(res => res.json()),

  // Message Blasts
  getMessageBlasts: () => fetch('/api/message-blasts').then(res => res.json()),
  createMessageBlast: (data: any) => apiRequest('POST', '/api/message-blasts', data),

  // File uploads
  uploadContacts: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetch('/api/contacts/upload', {
      method: 'POST',
      body: formData,
    }).then(res => res.json());
  },

  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return fetch('/api/images/upload', {
      method: 'POST',
      body: formData,
    }).then(res => res.json());
  },
};
