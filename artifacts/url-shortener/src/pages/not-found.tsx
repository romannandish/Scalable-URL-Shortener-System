import { Link } from "wouter";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center space-y-6 animate-in fade-in zoom-in duration-300">
      <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center">
        <AlertCircle className="w-10 h-10 text-primary" />
      </div>
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight">404</h1>
        <p className="text-xl text-muted-foreground">Page not found</p>
      </div>
      <p className="max-w-md text-muted-foreground">
        The page you are looking for doesn't exist or has been moved.
      </p>
      <Button asChild size="lg" className="mt-8 font-medium">
        <Link href="/">
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Dashboard
        </Link>
      </Button>
    </div>
  );
}
