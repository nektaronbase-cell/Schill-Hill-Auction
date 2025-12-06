import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { CrownIcon } from "@/components/crown-icon";
import { StatsTicker } from "@/components/stats-ticker";
import {
  Crown,
  Gavel,
  Clock,
  Zap,
  Lock,
  ArrowRight,
  Play,
  Shield,
  CreditCard,
} from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <CrownIcon className="h-7 w-7" />
            <span className="font-display font-bold text-xl">KOTS</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/arena">
              <Button variant="default" data-testid="button-enter-arena-header">
                Enter Arena
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-background" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
        
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
        
        <div className="relative z-10 container mx-auto px-4 py-20">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6 px-4 py-1">
              <Zap className="h-3 w-3 mr-1" />
              The Ultimate Airtime Auction
            </Badge>
            
            <h1 className="font-display font-bold text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-tight mb-6">
              Become the{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-primary to-amber-500">
                King of the Schill
              </span>
            </h1>
            
            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Bid for control of the live feed. Promote your product, showcase your art, 
              share your message. The highest bidder takes the throne.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Link href="/arena">
                <Button size="lg" className="h-14 px-8 text-lg font-display font-bold" data-testid="button-start-bidding">
                  <Crown className="h-5 w-5 mr-2" />
                  Start Bidding
                </Button>
              </Link>
              <Link href="/arena">
                <Button size="lg" variant="outline" className="h-14 px-8 text-lg font-display" data-testid="button-watch-live">
                  <Play className="h-5 w-5 mr-2" />
                  Watch Live
                </Button>
              </Link>
            </div>
            
            <StatsTicker
              currentBid={150}
              kingsToday={24}
              totalAirtimeSold={7200}
              activeUsers={142}
              className="py-4 px-6 rounded-xl bg-black/80 backdrop-blur-sm border border-white/10"
            />
          </div>
        </div>
      </section>

      <section className="py-20 border-t border-border" data-testid="section-how-it-works">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">How It Works</Badge>
            <h2 className="font-display font-bold text-3xl sm:text-4xl mb-4">
              Three Steps to Glory
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Claiming the throne is simple. Follow these steps to become the King of the Schill.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                step: 1,
                icon: Gavel,
                title: "Place Your Bid",
                description:
                  "Enter the arena and place a bid higher than the current king. Use quick increment buttons or enter a custom amount.",
              },
              {
                step: 2,
                icon: Crown,
                title: "Claim the Throne",
                description:
                  "Win the bid and take control of the live feed. You're guaranteed at least 2 minutes of airtime to promote your content.",
              },
              {
                step: 3,
                icon: Zap,
                title: "Share Your Message",
                description:
                  "Upload your content, share links, promote your product or art. The world is watching your moment of glory.",
              },
            ].map((item) => (
              <Card key={item.step} className="relative border-card-border overflow-visible" data-testid={`card-step-${item.step}`}>
                <div className="absolute -top-4 left-6">
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-display font-bold">
                    {item.step}
                  </div>
                </div>
                <CardContent className="pt-8 pb-6 px-6">
                  <item.icon className="h-10 w-10 text-primary mb-4" />
                  <h3 className="font-display font-bold text-xl mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="flex justify-center mt-12">
            <ArrowRight className="h-6 w-6 text-muted-foreground animate-pulse" />
          </div>
        </div>
      </section>

      <section className="py-20 bg-muted/30 border-t border-border" data-testid="section-features">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">Features</Badge>
            <h2 className="font-display font-bold text-3xl sm:text-4xl mb-4">
              Built for Competition
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Every feature designed to create the ultimate bidding experience.
            </p>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {[
              {
                icon: Clock,
                title: "2 Min Guarantee",
                description: "Every king gets at least 2 minutes of uninterrupted airtime.",
              },
              {
                icon: Lock,
                title: "Lock Future Slots",
                description: "Reserve time blocks in advance to secure your spot.",
              },
              {
                icon: Zap,
                title: "Real-Time Bidding",
                description: "Instant updates on bids and throne changes.",
              },
              {
                icon: Shield,
                title: "Secure Payments",
                description: "Safe and encrypted payment processing for all bids.",
              },
            ].map((feature) => (
              <Card key={feature.title} className="border-card-border" data-testid={`card-feature-${feature.title.toLowerCase().replace(/\s+/g, '-')}`}>
                <CardContent className="p-6">
                  <feature.icon className="h-8 w-8 text-primary mb-3" />
                  <h3 className="font-display font-bold mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 border-t border-border" data-testid="section-pricing">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">Pricing</Badge>
            <h2 className="font-display font-bold text-3xl sm:text-4xl mb-4">
              Choose Your Strategy
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Bid for instant access or lock in future time blocks at a premium.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <Card className="border-card-border relative overflow-hidden" data-testid="card-pricing-instant">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/20 to-transparent rounded-bl-full" />
              <CardContent className="p-8">
                <div className="flex items-center gap-2 mb-4">
                  <Gavel className="h-6 w-6 text-primary" />
                  <h3 className="font-display font-bold text-xl">Instant Bidding</h3>
                </div>
                <p className="text-3xl font-display font-bold mb-2">
                  Starting at $5
                </p>
                <p className="text-sm text-muted-foreground mb-6">
                  Outbid the current king to claim the throne immediately.
                </p>
                <ul className="space-y-3 mb-8">
                  {[
                    "Minimum 2 minutes guaranteed",
                    "Real-time bidding war",
                    "Highest bid wins instantly",
                    "Outbid = immediate takeover",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link href="/arena">
                  <Button className="w-full" data-testid="button-start-bidding-instant">
                    Start Bidding
                  </Button>
                </Link>
              </CardContent>
            </Card>
            
            <Card className="border-card-border relative overflow-hidden" data-testid="card-pricing-locked">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-500/20 to-transparent rounded-bl-full" />
              <CardContent className="p-8">
                <div className="flex items-center gap-2 mb-4">
                  <Lock className="h-6 w-6 text-amber-500" />
                  <h3 className="font-display font-bold text-xl">Locked Time Blocks</h3>
                  <Badge variant="secondary" className="ml-auto">Premium</Badge>
                </div>
                <p className="text-3xl font-display font-bold mb-2">
                  Custom Pricing
                </p>
                <p className="text-sm text-muted-foreground mb-6">
                  Reserve future time blocks that cannot be outbid.
                </p>
                <ul className="space-y-3 mb-8">
                  {[
                    "Choose your time slot",
                    "Cannot be outbid once locked",
                    "5, 10, or 15 minute blocks",
                    "Schedule content in advance",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link href="/arena">
                  <Button variant="secondary" className="w-full" data-testid="button-lock-future-slot">
                    <Lock className="h-4 w-4 mr-2" />
                    Lock a Slot
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-20 bg-muted/30 border-t border-border" data-testid="section-cta">
        <div className="container mx-auto px-4">
          <Card className="max-w-3xl mx-auto border-card-border bg-gradient-to-br from-card to-background overflow-hidden" data-testid="card-cta">
            <CardContent className="p-8 sm:p-12 text-center">
              <CrownIcon className="h-16 w-16 mx-auto mb-6" />
              <h2 className="font-display font-bold text-3xl sm:text-4xl mb-4">
                Ready to Claim Your Throne?
              </h2>
              <p className="text-muted-foreground max-w-lg mx-auto mb-8">
                Join the competition. Share your story. Become the King of the Schill.
              </p>
              <Link href="/arena">
                <Button size="lg" className="h-14 px-8 text-lg font-display font-bold" data-testid="button-enter-arena-cta">
                  <Crown className="h-5 w-5 mr-2" />
                  Enter the Arena
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      <footer className="py-12 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CrownIcon className="h-5 w-5" />
              <span className="font-display font-bold">KOTS</span>
              <span className="text-sm text-muted-foreground">King of the Schill</span>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">Terms</a>
              <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
              <a href="#" className="hover:text-foreground transition-colors">Support</a>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CreditCard className="h-4 w-4" />
              <span>Secure Payments</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
