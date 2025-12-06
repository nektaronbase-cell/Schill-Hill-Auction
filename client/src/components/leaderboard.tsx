import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CrownIcon } from "@/components/crown-icon";
import { Trophy, Clock, DollarSign } from "lucide-react";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";

interface LeaderboardProps {
  users: User[];
  maxVisible?: number;
}

export function Leaderboard({ users, maxVisible = 10 }: LeaderboardProps) {
  const sortedUsers = [...users]
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, maxVisible);

  const formatAirtime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const getRankStyle = (index: number) => {
    if (index === 0) return "bg-amber-500/10 border-amber-500/20";
    if (index === 1) return "bg-gray-400/10 border-gray-400/20";
    if (index === 2) return "bg-amber-700/10 border-amber-700/20";
    return "";
  };

  const getRankIcon = (index: number) => {
    if (index === 0) return <CrownIcon className="h-5 w-5" />;
    if (index === 1) return <Trophy className="h-4 w-4 text-gray-400" />;
    if (index === 2) return <Trophy className="h-4 w-4 text-amber-700" />;
    return <span className="text-sm font-bold text-muted-foreground">{index + 1}</span>;
  };

  return (
    <Card className="border-card-border" data-testid="leaderboard">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-display">
          <Trophy className="h-4 w-4 text-amber-500" />
          Top Kings
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {users.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            <p className="text-sm">No kings crowned yet</p>
            <p className="text-xs mt-1">Be the first to claim glory!</p>
          </div>
        ) : (
          <ScrollArea className="h-[350px]">
            <div className="space-y-2 p-4 pt-0">
              {sortedUsers.map((user, index) => (
                <div
                  key={user.id}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg border border-transparent hover-elevate",
                    getRankStyle(index)
                  )}
                  data-testid={`leaderboard-item-${user.id}`}
                >
                  <div className="flex items-center justify-center w-8 h-8">
                    {getRankIcon(index)}
                  </div>
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={user.avatarUrl || undefined} />
                    <AvatarFallback>
                      {user.displayName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{user.displayName}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatAirtime(user.totalAirtime)}
                      </span>
                      <span className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        {user.totalSpent.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
