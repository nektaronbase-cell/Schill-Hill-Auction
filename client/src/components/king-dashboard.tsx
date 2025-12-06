import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { CrownIcon } from "@/components/crown-icon";
import { Save, ExternalLink, Image as ImageIcon, FileText, Loader2, Check } from "lucide-react";
import type { KingContent, TimeSlotWithUser } from "@/lib/types";

interface KingDashboardProps {
  currentKing: TimeSlotWithUser;
  currentContent: KingContent | null;
}

export function KingDashboard({ currentKing, currentContent }: KingDashboardProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [title, setTitle] = useState(currentContent?.title || "");
  const [description, setDescription] = useState(currentContent?.description || "");
  const [imageUrl, setImageUrl] = useState(currentContent?.imageUrl || "");
  const [linkUrl, setLinkUrl] = useState(currentContent?.linkUrl || "");
  const [linkText, setLinkText] = useState(currentContent?.linkText || "");
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (currentContent) {
      setTitle(currentContent.title || "");
      setDescription(currentContent.description || "");
      setImageUrl(currentContent.imageUrl || "");
      setLinkUrl(currentContent.linkUrl || "");
      setLinkText(currentContent.linkText || "");
    }
  }, [currentContent]);

  useEffect(() => {
    const contentChanged =
      title !== (currentContent?.title || "") ||
      description !== (currentContent?.description || "") ||
      imageUrl !== (currentContent?.imageUrl || "") ||
      linkUrl !== (currentContent?.linkUrl || "") ||
      linkText !== (currentContent?.linkText || "");
    setHasChanges(contentChanged);
  }, [title, description, imageUrl, linkUrl, linkText, currentContent]);

  const createContentMutation = useMutation({
    mutationFn: async (data: {
      timeSlotId: string;
      contentType: string;
      title: string;
      description: string;
      imageUrl: string;
      linkUrl: string;
      linkText: string;
    }) => {
      const response = await apiRequest("POST", "/api/content", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Content Saved!",
        description: "Your promotional content is now live.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/arena"] });
      setHasChanges(false);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Session Expired",
          description: "Please log in again.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Failed to Save",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateContentMutation = useMutation({
    mutationFn: async (data: {
      id: string;
      contentType: string;
      title: string;
      description: string;
      imageUrl: string;
      linkUrl: string;
      linkText: string;
      timeSlotId: string;
    }) => {
      const response = await apiRequest("PUT", `/api/content/${data.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Content Updated!",
        description: "Your changes are now live.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/arena"] });
      setHasChanges(false);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Session Expired",
          description: "Please log in again.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Failed to Update",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    const contentType = imageUrl ? "image" : linkUrl ? "link" : "text";

    if (currentContent) {
      updateContentMutation.mutate({
        id: currentContent.id,
        contentType,
        title,
        description,
        imageUrl,
        linkUrl,
        linkText,
        timeSlotId: currentKing.id,
      });
    } else {
      createContentMutation.mutate({
        timeSlotId: currentKing.id,
        contentType,
        title,
        description,
        imageUrl,
        linkUrl,
        linkText,
      });
    }
  };

  const isLoading = createContentMutation.isPending || updateContentMutation.isPending;

  return (
    <Card className="border-card-border" data-testid="king-dashboard">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="flex items-center gap-2 text-base font-display">
            <CrownIcon className="h-5 w-5" />
            King Dashboard
          </CardTitle>
          <Badge variant="default" className="gap-1">
            <Check className="h-3 w-3" />
            You're Live
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Customize what viewers see while you hold the throne. Updates appear immediately.
        </p>

        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="What are you promoting?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              data-testid="input-content-title"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Tell viewers more about your content..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="resize-none"
              rows={3}
              data-testid="input-content-description"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="imageUrl" className="flex items-center gap-1">
              <ImageIcon className="h-3 w-3" />
              Image URL
            </Label>
            <Input
              id="imageUrl"
              placeholder="https://example.com/image.jpg"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              data-testid="input-content-image-url"
            />
            {imageUrl && (
              <div className="relative aspect-video bg-muted rounded-md overflow-hidden">
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                  data-testid="img-content-preview"
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkUrl" className="flex items-center gap-1">
              <ExternalLink className="h-3 w-3" />
              Link URL
            </Label>
            <Input
              id="linkUrl"
              placeholder="https://example.com"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              data-testid="input-content-link-url"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkText" className="flex items-center gap-1">
              <FileText className="h-3 w-3" />
              Link Button Text
            </Label>
            <Input
              id="linkText"
              placeholder="Check it out"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              data-testid="input-content-link-text"
            />
          </div>
        </div>

        <Button
          onClick={handleSave}
          disabled={isLoading || (!hasChanges && !!currentContent)}
          className="w-full"
          data-testid="button-save-content"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : currentContent && !hasChanges ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Content Saved
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              {currentContent ? "Update Content" : "Publish Content"}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
