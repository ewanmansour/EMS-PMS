import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { getAccessToken } from '../services/api';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

export const useSocket = () => {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const token = getAccessToken();
    
    // Connect to websocket with auth token
    const socket = io('/', {
      auth: { token },
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[SOCKET CONNECTED] Client Socket ID:', socket.id);
    });

    // Listen for incoming notifications
    socket.on('notification', (data: any) => {
      // 1. Invalidate notifications cache to update counters in header
      queryClient.invalidateQueries({ queryKey: ['notifications'] });

      // 2. Determine icon based on notification type
      let emoji = '🔔';
      if (data.type === 'Leave') emoji = '📅';
      if (data.type === 'Payroll') emoji = '💵';
      if (data.type === 'Info') emoji = 'ℹ️';

      // 3. Display real-time toast alert
      toast(`${data.title}: ${data.message}`, {
        icon: emoji,
        duration: 5000,
      });
    });

    socket.on('disconnect', () => {
      console.log('[SOCKET DISCONNECTED] Client Socket ID disconnected');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, user, queryClient]);

  return socketRef.current;
};
export default useSocket;
