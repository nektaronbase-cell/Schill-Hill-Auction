export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  totalAirtime: number;
  totalSpent: number;
}

export interface Bid {
  id: string;
  userId: string;
  amount: number;
  createdAt: string;
  status: string;
}

export interface TimeSlot {
  id: string;
  userId: string;
  startTime: string | null;
  endTime: string | null;
  duration: number;
  bidAmount: number;
  status: string;
  isLocked: boolean;
  position: number;
}

export interface KingContent {
  id: string;
  timeSlotId: string;
  userId: string;
  contentType: string;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  linkUrl: string | null;
  linkText: string | null;
}

export interface TimeSlotWithUser extends TimeSlot {
  user: User;
}

export interface BidWithUser extends Bid {
  user: User;
}

export interface ArenaState {
  currentKing: TimeSlotWithUser | null;
  currentContent: KingContent | null;
  queue: TimeSlotWithUser[];
  recentBids: BidWithUser[];
  highestBid: number;
  timeRemaining: number;
}

export interface StreamStatus {
  isLive: boolean;
  broadcasterId: string | null;
  timeSlotId: string | null;
}
