import { useEffect, useRef, useCallback, useState } from "react";
import type { StreamStatus } from "@/lib/types";

const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

interface UseLiveStreamOptions {
  userId?: string;
  onStreamStarted?: (streamStatus: StreamStatus) => void;
  onStreamStopped?: () => void;
  onError?: (error: string) => void;
}

interface UseLiveStreamReturn {
  isConnected: boolean;
  isBroadcasting: boolean;
  isWatching: boolean;
  streamStatus: StreamStatus;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  startBroadcast: () => Promise<void>;
  stopBroadcast: () => void;
  subscribeToStream: () => void;
  unsubscribeFromStream: () => void;
}

export function useLiveStream(options: UseLiveStreamOptions = {}): UseLiveStreamReturn {
  const { userId, onStreamStarted, onStreamStopped, onError } = options;

  const wsRef = useRef<WebSocket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const viewerPeerConnectionRef = useRef<RTCPeerConnection | null>(null);

  const [isConnected, setIsConnected] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [isWatching, setIsWatching] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [streamStatus, setStreamStatus] = useState<StreamStatus>({
    isLive: false,
    broadcasterId: null,
    timeSlotId: null,
  });

  const sendMessage = useCallback((message: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const createPeerConnection = useCallback((viewerId: string): RTCPeerConnection => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendMessage({
          type: "stream:ice",
          candidate: event.candidate,
          viewerId,
        });
      }
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    peerConnectionsRef.current.set(viewerId, pc);
    return pc;
  }, [sendMessage]);

  const handleViewerJoined = useCallback(async (viewerId: string) => {
    const pc = createPeerConnection(viewerId);

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendMessage({
        type: "stream:offer",
        sdp: offer,
        viewerId,
      });
    } catch (error) {
      console.error("Error creating offer:", error);
    }
  }, [createPeerConnection, sendMessage]);

  const handleOffer = useCallback(async (sdp: RTCSessionDescriptionInit) => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    viewerPeerConnectionRef.current = pc;

    const newRemoteStream = new MediaStream();
    pc.ontrack = (event) => {
      event.streams[0].getTracks().forEach((track) => {
        newRemoteStream.addTrack(track);
      });
      setRemoteStream(newRemoteStream);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendMessage({
          type: "stream:ice",
          candidate: event.candidate,
        });
      }
    };

    try {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendMessage({
        type: "stream:answer",
        sdp: answer,
      });
    } catch (error) {
      console.error("Error handling offer:", error);
    }
  }, [sendMessage]);

  const handleAnswer = useCallback(async (sdp: RTCSessionDescriptionInit, viewerId: string) => {
    const pc = peerConnectionsRef.current.get(viewerId);
    if (pc) {
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch (error) {
        console.error("Error handling answer:", error);
      }
    }
  }, []);

  const handleIceCandidate = useCallback(async (candidate: RTCIceCandidateInit, viewerId?: string) => {
    if (viewerId) {
      const pc = peerConnectionsRef.current.get(viewerId);
      if (pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error) {
          console.error("Error adding ICE candidate:", error);
        }
      }
    } else if (viewerPeerConnectionRef.current) {
      try {
        await viewerPeerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error("Error adding ICE candidate:", error);
      }
    }
  }, []);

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
        sendMessage({ type: "stream:status" });
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          switch (data.type) {
            case "stream:started":
              setStreamStatus({
                isLive: true,
                broadcasterId: data.userId,
                timeSlotId: data.timeSlotId,
              });
              onStreamStarted?.({
                isLive: true,
                broadcasterId: data.userId,
                timeSlotId: data.timeSlotId,
              });
              break;

            case "stream:stopped":
              setStreamStatus({
                isLive: false,
                broadcasterId: null,
                timeSlotId: null,
              });
              
              // Clean up viewer state
              setRemoteStream(null);
              setIsWatching(false);
              if (viewerPeerConnectionRef.current) {
                viewerPeerConnectionRef.current.close();
                viewerPeerConnectionRef.current = null;
              }
              
              // Clean up broadcaster state (for when server ends the stream)
              if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach((track) => track.stop());
                localStreamRef.current = null;
                setLocalStream(null);
              }
              peerConnectionsRef.current.forEach((pc) => pc.close());
              peerConnectionsRef.current.clear();
              setIsBroadcasting(false);
              
              onStreamStopped?.();
              break;

            case "stream:status":
              setStreamStatus({
                isLive: data.isLive,
                broadcasterId: data.broadcasterId,
                timeSlotId: data.timeSlotId,
              });
              break;

            case "stream:viewer_joined":
              handleViewerJoined(data.viewerId);
              break;

            case "stream:offer":
              handleOffer(data.sdp);
              break;

            case "stream:answer":
              handleAnswer(data.sdp, data.viewerId);
              break;

            case "stream:ice":
              handleIceCandidate(data.candidate, data.viewerId);
              break;

            case "stream:error":
              onError?.(data.error);
              break;
          }
        } catch (e) {
          console.error("WebSocket message parse error:", e);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        setTimeout(connect, 2000);
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
      };
    } catch (error) {
      console.error("Failed to create WebSocket:", error);
      setTimeout(connect, 2000);
    }
  }, [sendMessage, onStreamStarted, onStreamStopped, onError, handleViewerJoined, handleOffer, handleAnswer, handleIceCandidate]);

  const startBroadcast = useCallback(async () => {
    if (!userId) {
      onError?.("User ID required to broadcast");
      return;
    }

    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      localStreamRef.current = stream;
      setLocalStream(stream);

      sendMessage({
        type: "stream:start",
        userId,
      });

      setIsBroadcasting(true);
    } catch (error) {
      console.error("Error accessing camera:", error);
      onError?.("Failed to access camera/microphone");
    }
  }, [userId, sendMessage, onError]);

  const stopBroadcast = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }

    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();

    sendMessage({
      type: "stream:stop",
      userId,
    });

    setIsBroadcasting(false);
  }, [userId, sendMessage]);

  const subscribeToStream = useCallback(() => {
    if (viewerPeerConnectionRef.current) {
      viewerPeerConnectionRef.current.close();
      viewerPeerConnectionRef.current = null;
    }
    setRemoteStream(null);
    sendMessage({ type: "stream:subscribe" });
    setIsWatching(true);
  }, [sendMessage]);

  const unsubscribeFromStream = useCallback(() => {
    if (viewerPeerConnectionRef.current) {
      viewerPeerConnectionRef.current.close();
      viewerPeerConnectionRef.current = null;
    }
    setRemoteStream(null);
    setIsWatching(false);
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      peerConnectionsRef.current.forEach((pc) => pc.close());
      if (viewerPeerConnectionRef.current) {
        viewerPeerConnectionRef.current.close();
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return {
    isConnected,
    isBroadcasting,
    isWatching,
    streamStatus,
    localStream,
    remoteStream,
    startBroadcast,
    stopBroadcast,
    subscribeToStream,
    unsubscribeFromStream,
  };
}
