import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertBidSchema, insertUserSchema } from "@shared/schema";
import { z } from "zod";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";
import { setupAuth, isAuthenticated } from "./replitAuth";

const pendingBids = new Map<string, { amount: number; userId: string }>();
const processedSessions = new Set<string>();

let arenaState = {
  timeRemaining: 0,
  highestBid: 0,
  timerInterval: null as NodeJS.Timeout | null,
};

const clients = new Set<WebSocket>();

interface StreamSignaling {
  broadcaster: WebSocket | null;
  broadcasterId: string | null;
  timeSlotId: string | null;
  viewers: Set<WebSocket>;
}

const streamState: StreamSignaling = {
  broadcaster: null,
  broadcasterId: null,
  timeSlotId: null,
  viewers: new Set(),
};

function broadcast(message: object) {
  const data = JSON.stringify(message);
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

function sendToViewer(viewer: WebSocket, message: object) {
  if (viewer.readyState === WebSocket.OPEN) {
    viewer.send(JSON.stringify(message));
  }
}

function sendToBroadcaster(message: object) {
  if (streamState.broadcaster && streamState.broadcaster.readyState === WebSocket.OPEN) {
    streamState.broadcaster.send(JSON.stringify(message));
  }
}

function broadcastToViewers(message: object) {
  const data = JSON.stringify(message);
  streamState.viewers.forEach((viewer) => {
    if (viewer.readyState === WebSocket.OPEN) {
      viewer.send(data);
    }
  });
}

function clearStreamState() {
  streamState.broadcaster = null;
  streamState.broadcasterId = null;
  streamState.timeSlotId = null;
  streamState.viewers.clear();
  broadcast({ type: "stream:stopped" });
}

async function initializeArena() {
  const currentSlot = await storage.getCurrentTimeSlot();
  if (currentSlot && currentSlot.endTime) {
    const endTime = new Date(currentSlot.endTime).getTime();
    const now = Date.now();
    arenaState.timeRemaining = Math.max(0, Math.floor((endTime - now) / 1000));
  }

  const highestBid = await storage.getHighestActiveBid();
  arenaState.highestBid = highestBid || 5;

  if (arenaState.timerInterval) {
    clearInterval(arenaState.timerInterval);
  }

  arenaState.timerInterval = setInterval(async () => {
    if (arenaState.timeRemaining > 0) {
      arenaState.timeRemaining--;
      broadcast({ type: "timer_tick", timeRemaining: arenaState.timeRemaining });
    } else {
      const currentSlot = await storage.getCurrentTimeSlot();
      if (currentSlot) {
        await storage.updateTimeSlot(currentSlot.id, { status: "completed" });
        
        if (streamState.timeSlotId === currentSlot.id) {
          await storage.endStreamSession(currentSlot.id);
          clearStreamState();
        }
        
        const queue = await storage.getQueuedTimeSlots();
        if (queue.length > 0) {
          const nextSlot = queue[0];
          const now = new Date();
          const endTime = new Date(now.getTime() + (nextSlot.duration || 120) * 1000);
          
          await storage.updateTimeSlot(nextSlot.id, {
            status: "active",
            startTime: now,
            endTime: endTime,
            position: 0,
          });
          
          for (let i = 1; i < queue.length; i++) {
            await storage.updateTimeSlot(queue[i].id, { position: i });
          }
          
          arenaState.timeRemaining = Math.max(0, Math.floor((endTime.getTime() - Date.now()) / 1000));
          arenaState.highestBid = nextSlot.bidAmount;
          
          const user = await storage.getUser(nextSlot.userId);
          if (user) {
            await storage.updateUser(nextSlot.userId, {
              totalAirtime: user.totalAirtime + (nextSlot.duration || 120),
            });
          }
        } else {
          arenaState.timeRemaining = 0;
          arenaState.highestBid = 5;
        }
        
        broadcast({ type: "arena_update" });
        broadcast({ type: "leaderboard_update" });
      }
    }
  }, 1000);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);

  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws) => {
    clients.add(ws);

    ws.on("message", async (data) => {
      try {
        const message = JSON.parse(data.toString());
        await handleStreamMessage(ws, message);
      } catch (error) {
        console.error("Error handling WebSocket message:", error);
      }
    });

    ws.on("close", () => {
      clients.delete(ws);
      streamState.viewers.delete(ws);
      if (streamState.broadcaster === ws) {
        clearStreamState();
      }
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
      clients.delete(ws);
      streamState.viewers.delete(ws);
      if (streamState.broadcaster === ws) {
        clearStreamState();
      }
    });
  });

  async function handleStreamMessage(ws: WebSocket, message: any) {
    const { type, userId, timeSlotId, sdp, candidate, viewerId } = message;

    switch (type) {
      case "stream:start": {
        const currentSlot = await storage.getCurrentTimeSlot();
        if (!currentSlot || currentSlot.userId !== userId) {
          sendToViewer(ws, { type: "stream:error", error: "Only the current king can broadcast" });
          return;
        }
        
        streamState.broadcaster = ws;
        streamState.broadcasterId = userId;
        streamState.timeSlotId = currentSlot.id;
        
        await storage.createStreamSession({
          timeSlotId: currentSlot.id,
          userId,
          status: "active",
          streamType: "webcam",
          startedAt: new Date(),
        });
        
        broadcast({ type: "stream:started", userId, timeSlotId: currentSlot.id });
        break;
      }
      
      case "stream:stop": {
        if (streamState.broadcasterId === userId) {
          if (streamState.timeSlotId) {
            await storage.endStreamSession(streamState.timeSlotId);
          }
          clearStreamState();
        }
        break;
      }
      
      case "stream:subscribe": {
        if (!streamState.broadcaster) {
          sendToViewer(ws, { type: "stream:error", error: "No active stream" });
          return;
        }
        streamState.viewers.add(ws);
        sendToBroadcaster({ type: "stream:viewer_joined", viewerId: getViewerId(ws) });
        break;
      }
      
      case "stream:offer": {
        if (streamState.broadcaster !== ws) {
          return;
        }
        const targetViewer = getViewerByIdFromSet(viewerId);
        if (targetViewer) {
          sendToViewer(targetViewer, { type: "stream:offer", sdp });
        }
        break;
      }
      
      case "stream:answer": {
        if (streamState.viewers.has(ws)) {
          sendToBroadcaster({ type: "stream:answer", sdp, viewerId: getViewerId(ws) });
        }
        break;
      }
      
      case "stream:ice": {
        if (streamState.broadcaster === ws) {
          const targetViewer = getViewerByIdFromSet(viewerId);
          if (targetViewer) {
            sendToViewer(targetViewer, { type: "stream:ice", candidate });
          }
        } else if (streamState.viewers.has(ws)) {
          sendToBroadcaster({ type: "stream:ice", candidate, viewerId: getViewerId(ws) });
        }
        break;
      }
      
      case "stream:status": {
        sendToViewer(ws, { 
          type: "stream:status", 
          isLive: !!streamState.broadcaster,
          broadcasterId: streamState.broadcasterId,
          timeSlotId: streamState.timeSlotId,
        });
        break;
      }
    }
  }

  const viewerIds = new WeakMap<WebSocket, string>();
  let viewerIdCounter = 0;

  function getViewerId(ws: WebSocket): string {
    if (!viewerIds.has(ws)) {
      viewerIds.set(ws, `viewer_${++viewerIdCounter}`);
    }
    return viewerIds.get(ws)!;
  }

  function getViewerByIdFromSet(id: string): WebSocket | undefined {
    for (const viewer of Array.from(streamState.viewers)) {
      if (getViewerId(viewer) === id) {
        return viewer;
      }
    }
    return undefined;
  }

  await initializeArena();

  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.get("/api/arena", async (req, res) => {
    try {
      const currentKing = await storage.getCurrentTimeSlot();
      const queue = await storage.getQueuedTimeSlots();
      const recentBids = await storage.getRecentBids(20);
      
      let currentContent = null;
      if (currentKing) {
        currentContent = await storage.getContentByTimeSlot(currentKing.id);
      }

      res.json({
        currentKing,
        currentContent,
        queue,
        recentBids,
        highestBid: arenaState.highestBid,
        timeRemaining: arenaState.timeRemaining,
      });
    } catch (error) {
      console.error("Error fetching arena state:", error);
      res.status(500).json({ error: "Failed to fetch arena state" });
    }
  });

  app.get("/api/leaderboard", async (req, res) => {
    try {
      const topUsers = await storage.getTopUsers(20);
      res.json(topUsers);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  app.post("/api/bids", async (req, res) => {
    try {
      const { amount } = req.body;

      if (!amount || typeof amount !== "number" || !Number.isFinite(amount)) {
        return res.status(400).json({ error: "Amount is required and must be a valid finite number" });
      }
      
      if (amount <= 0) {
        return res.status(400).json({ error: "Amount must be a positive number" });
      }

      if (amount <= arenaState.highestBid) {
        return res.status(400).json({ 
          error: `Bid must be higher than current highest bid of $${arenaState.highestBid}` 
        });
      }

      let user = await storage.getUserByUsername("demo_user");
      if (!user) {
        user = await storage.createUser({
          username: "demo_user",
          displayName: "Demo User",
          avatarUrl: null,
          totalAirtime: 0,
          totalSpent: 0,
        });
      }

      const bidData = insertBidSchema.parse({
        userId: user.id,
        amount,
        status: "active",
      });

      const bid = await storage.createBid(bidData);

      await storage.updateUser(user.id, {
        totalSpent: user.totalSpent + amount,
      });

      arenaState.highestBid = amount;

      const currentSlot = await storage.getCurrentTimeSlot();
      
      if (!currentSlot) {
        const now = new Date();
        const endTime = new Date(now.getTime() + 120 * 1000);

        await storage.createTimeSlot({
          userId: user.id,
          startTime: now,
          endTime: endTime,
          duration: 120,
          bidAmount: amount,
          status: "active",
          isLocked: false,
          position: 0,
        });

        arenaState.timeRemaining = 120;

        await storage.updateUser(user.id, {
          totalAirtime: user.totalAirtime + 120,
        });
      } else {
        const queue = await storage.getQueuedTimeSlots();
        const nextPosition = queue.length + 1;

        await storage.createTimeSlot({
          userId: user.id,
          startTime: null,
          endTime: null,
          duration: 120,
          bidAmount: amount,
          status: "queued",
          isLocked: false,
          position: nextPosition,
        });
      }

      broadcast({ type: "new_bid", bid });
      broadcast({ type: "arena_update" });

      res.json({ success: true, bid });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error placing bid:", error);
      res.status(500).json({ error: "Failed to place bid" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      if (validatedData.username) {
        const existingUser = await storage.getUserByUsername(validatedData.username);
        if (existingUser) {
          return res.status(400).json({ error: "Username already exists" });
        }
      }

      const user = await storage.createUser(validatedData);
      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/content", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { timeSlotId, contentType, title, description, imageUrl, linkUrl, linkText } = req.body;

      if (!timeSlotId || !contentType) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const currentSlot = await storage.getCurrentTimeSlot();
      if (!currentSlot || currentSlot.id !== timeSlotId || currentSlot.userId !== userId) {
        return res.status(403).json({ error: "You can only create content for your active time slot" });
      }

      const content = await storage.createKingContent({
        timeSlotId,
        userId,
        contentType,
        title: title || null,
        description: description || null,
        imageUrl: imageUrl || null,
        linkUrl: linkUrl || null,
        linkText: linkText || null,
      });

      broadcast({ type: "arena_update" });
      res.json(content);
    } catch (error) {
      console.error("Error creating content:", error);
      res.status(500).json({ error: "Failed to create content" });
    }
  });

  app.put("/api/content/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const { title, description, imageUrl, linkUrl, linkText, contentType, timeSlotId } = req.body;

      if (!timeSlotId) {
        return res.status(400).json({ error: "Missing required timeSlotId" });
      }

      const currentSlot = await storage.getCurrentTimeSlot();
      if (!currentSlot) {
        return res.status(403).json({ error: "No active time slot" });
      }

      if (currentSlot.id !== timeSlotId) {
        return res.status(403).json({ error: "Content can only be updated for the active time slot" });
      }

      if (currentSlot.userId !== userId) {
        return res.status(403).json({ error: "Only the current king can update their content" });
      }

      const updateSchema = z.object({
        title: z.string().max(200).nullable().optional(),
        description: z.string().max(1000).nullable().optional(),
        imageUrl: z.string().url().nullable().optional().or(z.literal("")),
        linkUrl: z.string().url().nullable().optional().or(z.literal("")),
        linkText: z.string().max(100).nullable().optional(),
        contentType: z.enum(["image", "link", "text", "promotion"]).optional(),
      });

      const validatedData = updateSchema.parse({
        title: title ?? null,
        description: description ?? null,
        imageUrl: imageUrl || null,
        linkUrl: linkUrl || null,
        linkText: linkText ?? null,
        contentType: contentType || "promotion",
      });

      const content = await storage.updateKingContent(id, {
        title: validatedData.title,
        description: validatedData.description,
        imageUrl: validatedData.imageUrl,
        linkUrl: validatedData.linkUrl,
        linkText: validatedData.linkText,
        contentType: validatedData.contentType || "promotion",
      });

      if (!content) {
        return res.status(404).json({ error: "Content not found" });
      }

      broadcast({ type: "arena_update" });
      res.json(content);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error updating content:", error);
      res.status(500).json({ error: "Failed to update content" });
    }
  });

  app.get("/api/stripe/publishable-key", async (req, res) => {
    try {
      const publishableKey = await getStripePublishableKey();
      res.json({ publishableKey });
    } catch (error) {
      console.error("Error fetching Stripe publishable key:", error);
      res.status(500).json({ error: "Failed to fetch Stripe configuration" });
    }
  });

  app.post("/api/checkout", isAuthenticated, async (req: any, res) => {
    try {
      const { amount } = req.body;

      if (!amount || typeof amount !== "number" || !Number.isFinite(amount)) {
        return res.status(400).json({ error: "Amount is required and must be a valid number" });
      }

      if (amount <= 0) {
        return res.status(400).json({ error: "Amount must be a positive number" });
      }

      if (amount <= arenaState.highestBid) {
        return res.status(400).json({ 
          error: `Bid must be higher than current highest bid of $${arenaState.highestBid}` 
        });
      }

      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found. Please log in again." });
      }

      const stripe = await getUncachableStripeClient();
      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: 'KOTS Throne Bid',
                description: `Bid for $${amount} - 2 minutes guaranteed airtime`,
              },
              unit_amount: Math.round(amount * 100),
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${baseUrl}/arena?payment=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/arena?payment=cancelled`,
        metadata: {
          bidAmount: amount.toString(),
          userId: user.id,
        },
      });

      pendingBids.set(session.id, { amount, userId: user.id });

      res.json({ 
        sessionId: session.id, 
        url: session.url 
      });
    } catch (error) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  app.post("/api/checkout/complete", async (req, res) => {
    try {
      const { sessionId } = req.body;

      if (!sessionId) {
        return res.status(400).json({ error: "Session ID is required" });
      }

      if (processedSessions.has(sessionId)) {
        return res.json({ success: true, alreadyProcessed: true, message: "This payment has already been processed" });
      }

      const stripe = await getUncachableStripeClient();
      const session = await stripe.checkout.sessions.retrieve(sessionId);

      if (session.payment_status !== 'paid') {
        return res.status(400).json({ error: "Payment not completed" });
      }

      processedSessions.add(sessionId);

      const pendingBid = pendingBids.get(sessionId);
      if (!pendingBid) {
        const amount = parseFloat(session.metadata?.bidAmount || '0');
        const userId = session.metadata?.userId;

        if (!amount || !userId) {
          processedSessions.delete(sessionId);
          return res.status(400).json({ error: "Invalid session data" });
        }

        const user = await storage.getUser(userId);
        if (!user) {
          processedSessions.delete(sessionId);
          return res.status(404).json({ error: "User not found" });
        }

        const bid = await processBidPayment(amount, user);
        return res.json({ success: true, bid });
      }

      const { amount, userId } = pendingBid;
      pendingBids.delete(sessionId);

      const user = await storage.getUser(userId);
      if (!user) {
        processedSessions.delete(sessionId);
        return res.status(404).json({ error: "User not found" });
      }

      const bid = await processBidPayment(amount, user);
      res.json({ success: true, bid });
    } catch (error) {
      console.error("Error completing checkout:", error);
      res.status(500).json({ error: "Failed to complete checkout" });
    }
  });

  async function processBidPayment(amount: number, user: NonNullable<Awaited<ReturnType<typeof storage.getUser>>>) {
    const bidData = insertBidSchema.parse({
      userId: user.id,
      amount,
      status: "active",
    });

    const bid = await storage.createBid(bidData);

    await storage.updateUser(user.id, {
      totalSpent: user.totalSpent + amount,
    });

    arenaState.highestBid = amount;

    const currentSlot = await storage.getCurrentTimeSlot();

    if (!currentSlot) {
      const now = new Date();
      const endTime = new Date(now.getTime() + 120 * 1000);

      await storage.createTimeSlot({
        userId: user.id,
        startTime: now,
        endTime: endTime,
        duration: 120,
        bidAmount: amount,
        status: "active",
        isLocked: false,
        position: 0,
      });

      arenaState.timeRemaining = 120;

      await storage.updateUser(user.id, {
        totalAirtime: user.totalAirtime + 120,
      });
    } else {
      const queue = await storage.getQueuedTimeSlots();
      const nextPosition = queue.length + 1;

      await storage.createTimeSlot({
        userId: user.id,
        startTime: null,
        endTime: null,
        duration: 120,
        bidAmount: amount,
        status: "queued",
        isLocked: false,
        position: nextPosition,
      });
    }

    broadcast({ type: "new_bid", bid });
    broadcast({ type: "arena_update" });

    return bid;
  }

  return httpServer;
}
