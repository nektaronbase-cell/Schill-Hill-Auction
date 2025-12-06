import { cn } from "@/lib/utils";
import { Crown, Clock, DollarSign, Users } from "lucide-react";

interface StatsTickerProps {
  currentBid: number;
  kingsToday: number;
  totalAirtimeSold: number;
  activeUsers: number;
  className?: string;
}

export function StatsTicker({
  currentBid,
  kingsToday,
  totalAirtimeSold,
  activeUsers,
  className,
}: StatsTickerProps) {
  const formatAirtime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const stats = [
    {
      icon: DollarSign,
      label: "Current Bid",
      value: `$${currentBid.toLocaleString()}`,
    },
    {
      icon: Crown,
      label: "Kings Today",
      value: kingsToday.toString(),
    },
    {
      icon: Clock,
      label: "Airtime Sold",
      value: formatAirtime(totalAirtimeSold),
    },
    {
      icon: Users,
      label: "Active Now",
      value: activeUsers.toString(),
    },
  ];

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-6",
        className
      )}
      data-testid="stats-ticker"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex items-center gap-2 text-white/90"
        >
          <stat.icon className="h-4 w-4 text-amber-400" />
          <span className="text-sm">
            <span className="font-bold">{stat.value}</span>
            <span className="text-white/60 ml-1">{stat.label}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
