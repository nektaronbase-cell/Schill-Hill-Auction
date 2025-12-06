import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Activity } from "lucide-react";
import type { BidWithUser } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BidActivityProps {
  bids: BidWithUser[];
  maxVisible?: number;
}

export function BidActivity({ bids, maxVisible = 10 }: BidActivityProps) {
  const displayBids = bids.slice(0, maxVisible);

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);

    if (diffSecs < 60) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <Card className="border-card-border" data-testid="bid-activity">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-display">
          <Activity className="h-4 w-4" />
          Live Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {bids.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            <p className="text-sm">No bids yet</p>
            <p className="text-xs mt-1">Be the first to make a move!</p>
          </div>
        ) : (
          <ScrollArea className="h-[200px]">
            <div className="space-y-1 p-4 pt-0">
              {displayBids.map((bid, index) => (
                <div
                  key={bid.id}
                  className={cn(
                    "flex items-center gap-3 p-2 rounded-md",
                    index === 0 && "bg-primary/5"
                  )}
                  data-testid={`bid-item-${bid.id}`}
                >
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={bid.user.avatarUrl || undefined} />
                    <AvatarFallback className="text-[10px]">
                      {bid.user.displayName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      <span className="font-medium">{bid.user.displayName}</span>
                      <span className="text-muted-foreground"> bid </span>
                      <span className="font-bold text-primary">
                        ${bid.amount.toLocaleString()}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatTime(bid.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
