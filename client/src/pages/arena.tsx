import { useState, useEffect, useCallback } from "react";
import { Link, useSearch } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/theme-toggle";
import { CrownIcon } from "@/components/crown-icon";
import { CountdownTimer } from "@/components/countdown-timer";
import { BidInput } from "@/components/bid-input";
import { VideoPlayer } from "@/components/video-player";
import { QueueDisplay } from "@/components/queue-display";
import { BidActivity } from "@/components/bid-activity";
import { KingContentDisplay } from "@/components/king-content-display";
import { Leaderboard } from "@/components/leaderboard";
import { KingBroadcastPanel } from "@/components/king-broadcast-panel";
import { useToast } from "@/hooks/use-toast";
import { useArenaSocket } from "@/hooks/use-arena-socket";
import { useLiveStream } from "@/hooks/use-live-stream";
import { useAuth } from "@/hooks/useAuth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { ArrowLeft, Trophy, Users, Activity, Crown, LogIn, LogOut, Video } from "lucide-react";
import { KingDashboard } from "@/components/king-dashboard";
import type { ArenaState, User, TimeSlotWithUser } from "@/lib/types";

export default function Arena() {
  const { toast } = useToast();
  const { user, isLoading: isLoadingAuth, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState("queue");
  const [localTimeRemaining, setLocalTimeRemaining] = useState<number | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const searchString = useSearch();

  const {
    isConnected: isStreamConnected,
    isBroadcasting,
    streamStatus,
    localStream,
    remoteStream,
    startBroadcast,
    stopBroadcast,
    subscribeToStream,
  } = useLiveStream({
    userId: user?.id,
    onStreamStarted: () => {
      toast({
        title: "Stream Started",
        description: "The King is now broadcasting live!",
      });
    },
    onStreamStopped: () => {
      toast({
        title: "Stream Ended",
        description: "The live broadcast has ended.",
      });
    },
    onError: (error) => {
      toast({
        title: "Stream Error",
        description: error,
        variant: "destructive",
      });
    },
  });

  const { data: arenaState, isLoading: isLoadingArena } = useQuery<ArenaState>({
    queryKey: ["/api/arena"],
    refetchInterval: 10000,
  });

  const { data: leaderboard, isLoading: isLoadingLeaderboard } = useQuery<User[]>({
    queryKey: ["/api/leaderboard"],
    refetchInterval: 30000,
  });

  const handleTimerTick = useCallback((timeRemaining: number) => {
    setLocalTimeRemaining(timeRemaining);
  }, []);

  const handleArenaUpdate = useCallback(() => {
    setLocalTimeRemaining(null);
  }, []);

  useArenaSocket({
    onTimerTick: handleTimerTick,
    onArenaUpdate: handleArenaUpdate,
  });

  useEffect(() => {
    if (arenaState?.timeRemaining !== undefined && localTimeRemaining === null) {
      setLocalTimeRemaining(arenaState.timeRemaining);
    }
  }, [arenaState?.timeRemaining, localTimeRemaining]);

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const payment = params.get('payment');
    const sessionId = params.get('session_id');

    if (payment === 'success' && sessionId && !isProcessingPayment) {
      setIsProcessingPayment(true);
      
      apiRequest("POST", "/api/checkout/complete", { sessionId })
        .then((response) => response.json())
        .then((data) => {
          if (data.success) {
            toast({
              title: "Bid Placed!",
              description: "Payment successful. Your bid is now in the queue!",
            });
            queryClient.invalidateQueries({ queryKey: ["/api/arena"] });
            queryClient.invalidateQueries({ queryKey: ["/api/leaderboard"] });
          }
          window.history.replaceState({}, '', '/arena');
        })
        .catch((error) => {
          toast({
            title: "Payment Error",
            description: error.message || "There was an issue processing your payment.",
            variant: "destructive",
          });
          window.history.replaceState({}, '', '/arena');
        })
        .finally(() => {
          setIsProcessingPayment(false);
        });
    } else if (payment === 'cancelled') {
      toast({
        title: "Payment Cancelled",
        description: "Your bid was not placed. You can try again.",
        variant: "destructive",
      });
      window.history.replaceState({}, '', '/arena');
    }
  }, [searchString, toast, isProcessingPayment]);

  const checkoutMutation = useMutation({
    mutationFn: async (amount: number) => {
      const response = await apiRequest("POST", "/api/checkout", { amount });
      return response.json();
    },
    onSuccess: (data: { url: string; sessionId: string }) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Login Required",
          description: "Please log in to place a bid.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Checkout Failed",
        description: error.message || "Failed to start checkout. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handlePlaceBid = (amount: number) => {
    checkoutMutation.mutate(amount);
  };

  const currentKingSlot = arenaState?.currentKing || null;
  const currentKing = currentKingSlot?.user || null;
  const timeRemaining = localTimeRemaining ?? arenaState?.timeRemaining ?? 0;
  const highestBid = arenaState?.highestBid || 0;
  const queue = arenaState?.queue || [];
  const recentBids = arenaState?.recentBids || [];
  const currentContent = arenaState?.currentContent || null;
  
  const isCurrentKing = !!currentKingSlot && !!user && currentKingSlot.userId === user.id;

  useEffect(() => {
    if (streamStatus.isLive && !isBroadcasting && !isCurrentKing) {
      subscribeToStream();
    }
  }, [streamStatus.isLive, isBroadcasting, isCurrentKing, subscribeToStream]);

  return (
    <div className="min-h-screen bg-background" data-testid="arena-page">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back-home">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <CrownIcon className="h-6 w-6" />
              <span className="font-display font-bold text-lg hidden sm:inline">KOTS Arena</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <a href="/api/logout">
                <Button variant="ghost" size="sm" data-testid="button-logout">
                  <LogOut className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </a>
            ) : (
              <a href="/api/login">
                <Button variant="default" size="sm" data-testid="button-login">
                  <LogIn className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Login</span>
                </Button>
              </a>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {isLoadingArena ? (
              <Skeleton className="aspect-video rounded-xl" />
            ) : (
              <VideoPlayer
                currentKing={currentKing}
                timeRemaining={timeRemaining}
                viewerCount={142}
                isLive={streamStatus.isLive}
                remoteStream={remoteStream}
                isStreaming={streamStatus.isLive}
              />
            )}

            {isCurrentKing && (
              <KingBroadcastPanel
                isBroadcasting={isBroadcasting}
                localStream={localStream}
                onStartBroadcast={startBroadcast}
                onStopBroadcast={stopBroadcast}
                isConnected={isStreamConnected}
              />
            )}

            {isLoadingArena ? (
              <Skeleton className="h-48 rounded-xl" />
            ) : isCurrentKing && currentKingSlot ? (
              <KingDashboard
                currentKing={currentKingSlot}
                currentContent={currentContent}
              />
            ) : (
              <KingContentDisplay
                content={currentContent}
                king={currentKing}
              />
            )}

            <div className="block lg:hidden">
              <Card className="border-card-border" data-testid="mobile-bidding-card">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-display">
                    <CrownIcon className="h-5 w-5" />
                    Place Your Bid
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoadingArena ? (
                    <div className="space-y-4">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-14 w-full" />
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-center mb-4">
                        <CountdownTimer
                          timeRemaining={timeRemaining}
                          totalDuration={120}
                          size="md"
                        />
                      </div>
                      <BidInput
                        currentHighestBid={highestBid}
                        onPlaceBid={handlePlaceBid}
                        isLoading={checkoutMutation.isPending || isProcessingPayment}
                      />
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="lg:hidden">
              <TabsList className={`grid w-full ${isCurrentKing ? "grid-cols-4" : "grid-cols-3"}`}>
                <TabsTrigger value="queue" className="gap-1">
                  <Users className="h-4 w-4" />
                  <span className="hidden xs:inline">Queue</span>
                </TabsTrigger>
                <TabsTrigger value="activity" className="gap-1">
                  <Activity className="h-4 w-4" />
                  <span className="hidden xs:inline">Activity</span>
                </TabsTrigger>
                <TabsTrigger value="leaderboard" className="gap-1">
                  <Trophy className="h-4 w-4" />
                  <span className="hidden xs:inline">Top</span>
                </TabsTrigger>
                {isCurrentKing && (
                  <TabsTrigger value="dashboard" className="gap-1">
                    <Crown className="h-4 w-4" />
                    <span className="hidden xs:inline">Content</span>
                  </TabsTrigger>
                )}
              </TabsList>
              <TabsContent value="queue" className="mt-4">
                <QueueDisplay queue={queue} />
              </TabsContent>
              <TabsContent value="activity" className="mt-4">
                <BidActivity bids={recentBids} />
              </TabsContent>
              <TabsContent value="leaderboard" className="mt-4">
                {isLoadingLeaderboard ? (
                  <Skeleton className="h-[350px] rounded-xl" />
                ) : (
                  <Leaderboard users={leaderboard || []} />
                )}
              </TabsContent>
              {isCurrentKing && currentKingSlot && (
                <TabsContent value="dashboard" className="mt-4">
                  <KingDashboard
                    currentKing={currentKingSlot}
                    currentContent={currentContent}
                  />
                </TabsContent>
              )}
            </Tabs>
          </div>

          <div className="hidden lg:block space-y-6">
            <Card className="border-card-border" data-testid="desktop-bidding-card">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-display">
                  <CrownIcon className="h-5 w-5" />
                  Claim the Throne
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingArena ? (
                  <div className="space-y-4">
                    <Skeleton className="h-32 w-32 rounded-full mx-auto" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-14 w-full" />
                  </div>
                ) : (
                  <>
                    <div className="flex justify-center mb-6">
                      <CountdownTimer
                        timeRemaining={timeRemaining}
                        totalDuration={120}
                        size="lg"
                      />
                    </div>
                    <BidInput
                      currentHighestBid={highestBid}
                      onPlaceBid={handlePlaceBid}
                      isLoading={checkoutMutation.isPending || isProcessingPayment}
                    />
                  </>
                )}
              </CardContent>
            </Card>

            <QueueDisplay queue={queue} />

            <BidActivity bids={recentBids} />

            {isLoadingLeaderboard ? (
              <Skeleton className="h-[350px] rounded-xl" />
            ) : (
              <Leaderboard users={leaderboard || []} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
