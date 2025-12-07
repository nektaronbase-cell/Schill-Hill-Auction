import { useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Video, VideoOff, Mic, MicOff, Radio } from "lucide-react";
import { CrownIcon } from "@/components/crown-icon";

interface KingBroadcastPanelProps {
  isBroadcasting: boolean;
  localStream: MediaStream | null;
  onStartBroadcast: () => void;
  onStopBroadcast: () => void;
  isConnected: boolean;
}

export function KingBroadcastPanel({
  isBroadcasting,
  localStream,
  onStartBroadcast,
  onStopBroadcast,
  isConnected,
}: KingBroadcastPanelProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && localStream) {
      videoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
      }
    }
  };

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
      }
    }
  };

  const isVideoEnabled = localStream?.getVideoTracks()[0]?.enabled ?? false;
  const isAudioEnabled = localStream?.getAudioTracks()[0]?.enabled ?? false;

  return (
    <Card className="border-primary/20" data-testid="king-broadcast-panel">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CrownIcon className="h-5 w-5" />
            <CardTitle className="text-lg">Broadcast Controls</CardTitle>
          </div>
          {isBroadcasting && (
            <Badge variant="destructive" className="gap-1">
              <Radio className="h-3 w-3 animate-pulse" />
              LIVE
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isBroadcasting && localStream ? (
          <>
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
                data-testid="local-video-preview"
              />
              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-center gap-2">
                <Button
                  size="icon"
                  variant={isVideoEnabled ? "secondary" : "destructive"}
                  onClick={toggleVideo}
                  data-testid="button-toggle-video"
                >
                  {isVideoEnabled ? (
                    <Video className="h-4 w-4" />
                  ) : (
                    <VideoOff className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  size="icon"
                  variant={isAudioEnabled ? "secondary" : "destructive"}
                  onClick={toggleAudio}
                  data-testid="button-toggle-audio"
                >
                  {isAudioEnabled ? (
                    <Mic className="h-4 w-4" />
                  ) : (
                    <MicOff className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <Button
              variant="destructive"
              className="w-full"
              onClick={onStopBroadcast}
              data-testid="button-stop-broadcast"
            >
              <VideoOff className="h-4 w-4 mr-2" />
              Stop Broadcasting
            </Button>
          </>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              You are the current King! Start broadcasting to share your content live.
            </p>
            <Button
              className="w-full"
              onClick={onStartBroadcast}
              disabled={!isConnected}
              data-testid="button-start-broadcast"
            >
              <Video className="h-4 w-4 mr-2" />
              Start Broadcasting
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
