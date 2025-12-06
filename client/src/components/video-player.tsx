import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CrownIcon } from "@/components/crown-icon";
import { Radio, Users } from "lucide-react";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";

interface VideoPlayerProps {
  currentKing: User | null;
  timeRemaining: number;
  viewerCount?: number;
  isLive?: boolean;
}

export function VideoPlayer({
  currentKing,
  timeRemaining,
  viewerCount = 0,
  isLive = true,
}: VideoPlayerProps) {
  const [isHovered, setIsHovered] = useState(false);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  return (
    <div
      className="relative aspect-video bg-black rounded-xl overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      data-testid="video-player"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />
      
      {!currentKing ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
          <CrownIcon className="h-16 w-16 mb-4 opacity-50" />
          <p className="text-xl font-display font-bold">No King on the Throne</p>
          <p className="text-sm text-white/70 mt-2">Place a bid to claim your spot!</p>
        </div>
      ) : (
        <>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-white">
              <CrownIcon className="h-24 w-24 mx-auto mb-4" animated />
              <p className="text-2xl font-display font-bold">
                {currentKing.displayName} is the King!
              </p>
              <p className="text-white/70 mt-2">Promoting their content now</p>
            </div>
          </div>

          <div
            className={cn(
              "absolute top-0 left-0 right-0 p-4 flex items-start justify-between gap-2 transition-opacity duration-300",
              isHovered ? "opacity-100" : "opacity-80"
            )}
          >
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border-2 border-white/20">
                <AvatarImage src={currentKing.avatarUrl || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {currentKing.displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <CrownIcon className="h-4 w-4" />
                  <span className="font-display font-bold text-white">
                    {currentKing.displayName}
                  </span>
                </div>
                <span className="text-xs text-white/70">Current King</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isLive && (
                <Badge variant="destructive" className="gap-1">
                  <Radio className="h-3 w-3 animate-pulse" />
                  LIVE
                </Badge>
              )}
              <Badge variant="secondary" className="gap-1">
                <Users className="h-3 w-3" />
                {viewerCount.toLocaleString()}
              </Badge>
            </div>
          </div>

          <div
            className={cn(
              "absolute bottom-0 left-0 right-0 p-4 transition-opacity duration-300",
              isHovered ? "opacity-100" : "opacity-80"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-black/50 border-white/20 text-white font-display text-lg px-3 py-1"
                >
                  {formatTime(timeRemaining)}
                </Badge>
                <span className="text-white/70 text-sm">remaining</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
