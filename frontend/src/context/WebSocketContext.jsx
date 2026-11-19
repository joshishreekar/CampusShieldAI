
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { useAuth } from "./AuthContext";
import { getToken } from "../services/authService";

const WebSocketContext = createContext(null);

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export function WebSocketProvider({ children }) {
  const { user } = useAuth();

  const [status, setStatus] = useState("disconnected");
  const [lastMessage, setLastMessage] = useState(null);

  useEffect(() => {
    if (!user) {
      setStatus("disconnected");
      setLastMessage(null);
      return;
    }

    let socket;
    let reconnectTimer;
    let active = true;

    function connect() {
      if (!active) return;

      const token = getToken();

      if (!token) return;

      const wsBase = API_BASE_URL
        .replace(/^http/, "ws")
        .replace(/\/$/, "");

      socket = new WebSocket(
        `${wsBase}/api/ws?token=${encodeURIComponent(token)}`
      );

      setStatus("connecting");

      socket.onopen = () => {
        setStatus("connected");
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "notification") {
            setLastMessage({
              ...data,
              receivedAt: Date.now(),
            });
          }
        } catch (error) {
          console.error("Invalid WebSocket message:", error);
        }
      };

      socket.onclose = () => {
        setStatus("disconnected");

        if (active) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };

      socket.onerror = () => {
        socket.close();
      };
    }

    connect();

    return () => {
      active = false;
      clearTimeout(reconnectTimer);

      if (socket) {
        socket.onclose = null;
        socket.close();
      }

      setStatus("disconnected");
    };
  }, [user?.id]);

  return (
    <WebSocketContext.Provider
      value={{ status, lastMessage }}
    >
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket() {
  const context = useContext(WebSocketContext);

  if (!context) {
    throw new Error(
      "useWebSocket must be used inside WebSocketProvider"
    );
  }

  return context;
}
