import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CrownIcon } from "@/components/crown-icon";
import { DollarSign, Plus, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

interface BidInputProps {
  currentHighestBid: number;
  minimumIncrement?: number;
  onPlaceBid: (amount: number) => void;
  isLoading?: boolean;
  disabled?: boolean;
  useStripeCheckout?: boolean;
}

const QUICK_INCREMENTS = [5, 10, 25, 50];

export function BidInput({
  currentHighestBid,
  minimumIncrement = 5,
  onPlaceBid,
  isLoading = false,
  disabled = false,
  useStripeCheckout = true,
}: BidInputProps) {
  const [bidAmount, setBidAmount] = useState(
    currentHighestBid + minimumIncrement
  );

  const handleQuickIncrement = (increment: number) => {
    setBidAmount((prev) => prev + increment);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (bidAmount > currentHighestBid) {
      onPlaceBid(bidAmount);
    }
  };

  const isValidBid = bidAmount > currentHighestBid;

  return (
    <div className="space-y-4" data-testid="bid-input-container">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">Current Highest</span>
        <span className="text-2xl font-display font-bold" data-testid="text-current-bid">
          ${currentHighestBid.toLocaleString()}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="number"
            value={bidAmount}
            onChange={(e) => setBidAmount(Number(e.target.value))}
            className="pl-10 text-xl font-display font-bold h-14"
            min={currentHighestBid + minimumIncrement}
            step={1}
            disabled={disabled}
            data-testid="input-bid-amount"
          />
        </div>

        <div className="grid grid-cols-4 gap-2">
          {QUICK_INCREMENTS.map((increment) => (
            <Button
              key={increment}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handleQuickIncrement(increment)}
              disabled={disabled}
              data-testid={`button-increment-${increment}`}
            >
              <Plus className="h-3 w-3 mr-1" />${increment}
            </Button>
          ))}
        </div>

        <Button
          type="submit"
          size="lg"
          className={cn(
            "w-full h-14 text-lg font-display font-bold",
            isValidBid && "bg-primary"
          )}
          disabled={!isValidBid || isLoading || disabled}
          data-testid="button-place-bid"
        >
          {useStripeCheckout ? (
            <CreditCard className="h-5 w-5 mr-2" />
          ) : (
            <CrownIcon className="h-5 w-5 mr-2" />
          )}
          {isLoading ? "Processing..." : useStripeCheckout ? "Pay & Claim Throne" : "Claim the Throne"}
        </Button>
      </form>

      <p className="text-xs text-center text-muted-foreground">
        Minimum 2 minutes guaranteed airtime. Higher bids can claim the throne.
      </p>
    </div>
  );
}
