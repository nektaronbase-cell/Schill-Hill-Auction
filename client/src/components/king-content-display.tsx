import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Image as ImageIcon, FileText, Megaphone } from "lucide-react";
import type { KingContent, User } from "@/lib/types";

interface KingContentDisplayProps {
  content: KingContent | null;
  king: User | null;
}

export function KingContentDisplay({ content, king }: KingContentDisplayProps) {
  if (!content || !king) {
    return (
      <Card className="border-card-border" data-testid="king-content-empty">
        <CardContent className="p-8 text-center">
          <Megaphone className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">
            Waiting for the King to share their content...
          </p>
        </CardContent>
      </Card>
    );
  }

  const getContentIcon = () => {
    switch (content.contentType) {
      case "image":
        return <ImageIcon className="h-4 w-4" />;
      case "link":
        return <ExternalLink className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <Card className="border-card-border overflow-hidden" data-testid="king-content">
      <CardContent className="p-0">
        {content.imageUrl && (
          <div className="relative aspect-video bg-muted">
            <img
              src={content.imageUrl}
              alt={content.title || "King's content"}
              className="w-full h-full object-cover"
              data-testid="img-king-content"
            />
          </div>
        )}
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="flex-1 min-w-0">
              {content.title && (
                <h3 className="font-display font-bold text-lg truncate" data-testid="text-content-title">
                  {content.title}
                </h3>
              )}
              <Badge variant="secondary" className="mt-1">
                {getContentIcon()}
                <span className="ml-1 capitalize">{content.contentType}</span>
              </Badge>
            </div>
          </div>
          
          {content.description && (
            <p className="text-sm text-muted-foreground" data-testid="text-content-description">
              {content.description}
            </p>
          )}
          
          {content.linkUrl && (
            <Button
              variant="default"
              className="w-full"
              asChild
            >
              <a
                href={content.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="link-king-content"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                {content.linkText || "Check it out"}
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
