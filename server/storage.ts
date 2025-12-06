import {
  users,
  bids,
  timeSlots,
  kingContent,
  streamSessions,
  type User,
  type InsertUser,
  type UpsertUser,
  type Bid,
  type InsertBid,
  type TimeSlot,
  type InsertTimeSlot,
  type KingContent,
  type InsertKingContent,
  type StreamSession,
  type InsertStreamSession,
  type TimeSlotWithUser,
  type BidWithUser,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, and } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getTopUsers(limit: number): Promise<User[]>;

  createBid(bid: InsertBid): Promise<Bid>;
  getRecentBids(limit: number): Promise<BidWithUser[]>;
  getHighestActiveBid(): Promise<number>;

  createTimeSlot(slot: InsertTimeSlot): Promise<TimeSlot>;
  getCurrentTimeSlot(): Promise<TimeSlotWithUser | null>;
  getQueuedTimeSlots(): Promise<TimeSlotWithUser[]>;
  updateTimeSlot(id: string, updates: Partial<TimeSlot>): Promise<TimeSlot | undefined>;

  createKingContent(content: InsertKingContent): Promise<KingContent>;
  getContentByTimeSlot(timeSlotId: string): Promise<KingContent | null>;
  updateKingContent(id: string, updates: Partial<KingContent>): Promise<KingContent | undefined>;

  createStreamSession(session: InsertStreamSession): Promise<StreamSession>;
  getActiveStreamSession(timeSlotId: string): Promise<StreamSession | null>;
  updateStreamSession(id: string, updates: Partial<StreamSession>): Promise<StreamSession | undefined>;
  endStreamSession(timeSlotId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        id: userData.id,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        profileImageUrl: userData.profileImageUrl,
        displayName: userData.firstName && userData.lastName 
          ? `${userData.firstName} ${userData.lastName}` 
          : userData.email?.split('@')[0] || `User ${userData.id.slice(0, 6)}`,
      })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getTopUsers(limit: number): Promise<User[]> {
    return db
      .select()
      .from(users)
      .orderBy(desc(users.totalSpent))
      .limit(limit);
  }

  async createBid(insertBid: InsertBid): Promise<Bid> {
    const [bid] = await db.insert(bids).values(insertBid).returning();
    return bid;
  }

  async getRecentBids(limit: number): Promise<BidWithUser[]> {
    const result = await db
      .select({
        id: bids.id,
        userId: bids.userId,
        amount: bids.amount,
        createdAt: bids.createdAt,
        status: bids.status,
        user: users,
      })
      .from(bids)
      .leftJoin(users, eq(bids.userId, users.id))
      .orderBy(desc(bids.createdAt))
      .limit(limit);

    return result.map((row) => ({
      id: row.id,
      userId: row.userId,
      amount: row.amount,
      createdAt: row.createdAt,
      status: row.status,
      user: row.user!,
    }));
  }

  async getHighestActiveBid(): Promise<number> {
    const [result] = await db
      .select({ amount: bids.amount })
      .from(bids)
      .where(eq(bids.status, "active"))
      .orderBy(desc(bids.amount))
      .limit(1);

    return result?.amount || 0;
  }

  async createTimeSlot(insertSlot: InsertTimeSlot): Promise<TimeSlot> {
    const [slot] = await db.insert(timeSlots).values(insertSlot).returning();
    return slot;
  }

  async getCurrentTimeSlot(): Promise<TimeSlotWithUser | null> {
    const result = await db
      .select({
        id: timeSlots.id,
        userId: timeSlots.userId,
        startTime: timeSlots.startTime,
        endTime: timeSlots.endTime,
        duration: timeSlots.duration,
        bidAmount: timeSlots.bidAmount,
        status: timeSlots.status,
        isLocked: timeSlots.isLocked,
        position: timeSlots.position,
        user: users,
      })
      .from(timeSlots)
      .leftJoin(users, eq(timeSlots.userId, users.id))
      .where(eq(timeSlots.status, "active"))
      .limit(1);

    if (result.length === 0 || !result[0].user) return null;

    return {
      id: result[0].id,
      userId: result[0].userId,
      startTime: result[0].startTime,
      endTime: result[0].endTime,
      duration: result[0].duration,
      bidAmount: result[0].bidAmount,
      status: result[0].status,
      isLocked: result[0].isLocked,
      position: result[0].position,
      user: result[0].user,
    };
  }

  async getQueuedTimeSlots(): Promise<TimeSlotWithUser[]> {
    const result = await db
      .select({
        id: timeSlots.id,
        userId: timeSlots.userId,
        startTime: timeSlots.startTime,
        endTime: timeSlots.endTime,
        duration: timeSlots.duration,
        bidAmount: timeSlots.bidAmount,
        status: timeSlots.status,
        isLocked: timeSlots.isLocked,
        position: timeSlots.position,
        user: users,
      })
      .from(timeSlots)
      .leftJoin(users, eq(timeSlots.userId, users.id))
      .where(eq(timeSlots.status, "queued"))
      .orderBy(asc(timeSlots.position));

    return result
      .filter((row) => row.user !== null)
      .map((row) => ({
        id: row.id,
        userId: row.userId,
        startTime: row.startTime,
        endTime: row.endTime,
        duration: row.duration,
        bidAmount: row.bidAmount,
        status: row.status,
        isLocked: row.isLocked,
        position: row.position,
        user: row.user!,
      }));
  }

  async updateTimeSlot(id: string, updates: Partial<TimeSlot>): Promise<TimeSlot | undefined> {
    const [slot] = await db
      .update(timeSlots)
      .set(updates)
      .where(eq(timeSlots.id, id))
      .returning();
    return slot || undefined;
  }

  async createKingContent(insertContent: InsertKingContent): Promise<KingContent> {
    const [content] = await db.insert(kingContent).values(insertContent).returning();
    return content;
  }

  async getContentByTimeSlot(timeSlotId: string): Promise<KingContent | null> {
    const [content] = await db
      .select()
      .from(kingContent)
      .where(eq(kingContent.timeSlotId, timeSlotId));
    return content || null;
  }

  async updateKingContent(id: string, updates: Partial<KingContent>): Promise<KingContent | undefined> {
    const [content] = await db
      .update(kingContent)
      .set(updates)
      .where(eq(kingContent.id, id))
      .returning();
    return content || undefined;
  }

  async createStreamSession(insertSession: InsertStreamSession): Promise<StreamSession> {
    const [session] = await db.insert(streamSessions).values(insertSession).returning();
    return session;
  }

  async getActiveStreamSession(timeSlotId: string): Promise<StreamSession | null> {
    const [session] = await db
      .select()
      .from(streamSessions)
      .where(
        and(
          eq(streamSessions.timeSlotId, timeSlotId),
          eq(streamSessions.status, "active")
        )
      );
    return session || null;
  }

  async updateStreamSession(id: string, updates: Partial<StreamSession>): Promise<StreamSession | undefined> {
    const [session] = await db
      .update(streamSessions)
      .set(updates)
      .where(eq(streamSessions.id, id))
      .returning();
    return session || undefined;
  }

  async endStreamSession(timeSlotId: string): Promise<void> {
    await db
      .update(streamSessions)
      .set({ status: "ended", endedAt: new Date() })
      .where(
        and(
          eq(streamSessions.timeSlotId, timeSlotId),
          eq(streamSessions.status, "active")
        )
      );
  }
}

export const storage = new DatabaseStorage();
