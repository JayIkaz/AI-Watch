import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { usePageMeta } from "@/hooks/usePageMeta";
import { NOT_FOUND } from "@/lib/pageMeta";

export default function NotFound() {
  usePageMeta(NOT_FOUND);
  return (
    <div className="min-h-screen w-full flex items-center justify-center">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-raspberry" />
            <h1 className="text-2xl font-bold text-foreground">Page not found</h1>
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            This page does not exist or has moved. <Link href="/feed" className="font-medium text-primary hover:underline">See the latest updates</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
