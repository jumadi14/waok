import { useEffect, useRef } from 'react';
import { queryClient } from '@/lib/queryClient';

export function useSocket() {
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      console.log('WebSocket connected');
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message received:', data);
        
        // Handle different message types
        switch (data.type) {
          case 'device_status_update':
            queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
            queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
            break;
          case 'message_status_update':
            queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
            queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
            break;
          case 'new_inbox_message':
            queryClient.invalidateQueries({ queryKey: ['/api/inbox'] });
            break;
          case 'blast_progress_update':
            queryClient.invalidateQueries({ queryKey: ['/api/message-blasts'] });
            break;
          default:
            // Handle other message types or ignore
            break;
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    socket.onclose = () => {
      console.log('WebSocket disconnected');
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return () => {
      socket.close();
    };
  }, []);

  return socketRef.current;
}
