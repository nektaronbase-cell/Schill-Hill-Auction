import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock, Lock, Users } from "lucide-react";
import type { TimeSlotWithUser } from "@/lib/types";

interface QueueDisplayProps {
  queue: TimeSlotWithUser[];
  maxVisible?: number;
}

export function QueueDisplay({ queue, maxVisible = 5 }: QueueDisplayProps) {
  const displayQueue = queue.slice(0, maxVisible);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    return `${mins} min`;
  };

  return (
    <Card className="border-card-border" data-testid="queue-display">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-display">
          <Users className="h-4 w-4" />
          Up Next
          {queue.length > 0 && (
            <Badge variant="secondary" className="ml-auto">
              {queue.length} in queue
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {queue.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            <p className="text-sm">No one in queue</p>
            <p className="text-xs mt-1">Be the first to claim the throne!</p>
          </div>
        ) : (
          <ScrollArea className="h-[280px]">
            <div className="space-y-2 p-4 pt-0">
              {displayQueue.map((slot, index) => (
                <div
                  key={slot.id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover-elevate"
                  data-testid={`queue-item-${slot.id}`}
                >
                  <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
                    {index + 1}
                  </div>
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={slot.user.avatarUrl || undefined} />
                    <AvatarFallback className="text-xs">
                      {slot.user.displayName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {slot.user.displayName}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(slot.duration)}
                      </span>
                      <span>${slot.bidAmount}</span>
                    </div>
                  </div>
                  {slot.isLocked && (
                    <Lock className="h-4 w-4 text-amber-500" />
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
