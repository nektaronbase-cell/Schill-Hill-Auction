import { useEffect, useRef, useCallback, useState } from "react";
import { queryClient } from "@/lib/queryClient";

interface UseArenaSocketOptions {
  onTimerTick?: (timeRemaining: number) => void;
  onNewBid?: (bid: any) => void;
  onArenaUpdate?: () => void;
}

export function useArenaSocket(options: UseArenaSocketOptions = {}) {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const optionsRef = useRef(options);

  optionsRef.current = options;

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        console.log("WebSocket connected");
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          switch (data.type) {
            case "timer_tick":
              optionsRef.current.onTimerTick?.(data.timeRemaining);
              break;
            case "new_bid":
              optionsRef.current.onNewBid?.(data.bid);
              queryClient.invalidateQueries({ queryKey: ["/api/arena"] });
              break;
            case "arena_update":
              optionsRef.current.onArenaUpdate?.();
              queryClient.invalidateQueries({ queryKey: ["/api/arena"] });
              queryClient.invalidateQueries({ queryKey: ["/api/leaderboard"] });
              break;
            case "leaderboard_update":
              queryClient.invalidateQueries({ queryKey: ["/api/leaderboard"] });
              break;
          }
        } catch (e) {
          console.error("WebSocket message parse error:", e);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        console.log("WebSocket disconnected, reconnecting...");
        reconnectTimeoutRef.current = setTimeout(connect, 2000);
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
      };
    } catch (error) {
      console.error("Failed to create WebSocket:", error);
      reconnectTimeoutRef.current = setTimeout(connect, 2000);
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { isConnected };
}
