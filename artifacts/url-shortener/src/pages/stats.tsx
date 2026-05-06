import { useGetStats } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { BarChart3, Globe, MousePointerClick, TrendingUp, ArrowRight, Activity, Link2, ExternalLink } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function Stats() {
  const { data: stats, isLoading, error } = useGetStats();

  const getShortUrl = (code: string) => `${window.location.origin}/r/${code}`;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <Skeleton className="h-96 rounded-xl w-full" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <Activity className="w-16 h-16 text-destructive" />
        <h2 className="text-2xl font-bold">Failed to load stats</h2>
        <p className="text-muted-foreground">There was a problem loading the system statistics.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Stats</h1>
        <p className="text-muted-foreground mt-2">Platform-wide analytics and performance metrics.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              Total Links
              <Link2 className="w-4 h-4 text-muted-foreground" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono tracking-tight text-foreground">
              {stats.totalUrls.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              Total Clicks
              <MousePointerClick className="w-4 h-4 text-muted-foreground" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono tracking-tight text-primary">
              {stats.totalClicks.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              Clicks (Last 24h)
              <Activity className="w-4 h-4 text-muted-foreground" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono tracking-tight text-foreground">
              {stats.clicksLast24h.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              Clicks (Last 7d)
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono tracking-tight text-foreground">
              {stats.clicksLast7d.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" />
            Top Performing Links
          </CardTitle>
          <CardDescription>The most clicked shortened URLs across the platform.</CardDescription>
        </CardHeader>
        <div className="rounded-b-lg border-t border-border overflow-hidden">
          <Table>
            <TableHeader className="bg-secondary/50">
              <TableRow>
                <TableHead className="w-12 text-center">#</TableHead>
                <TableHead>Short Link</TableHead>
                <TableHead className="hidden md:table-cell">Original URL</TableHead>
                <TableHead className="text-right">Total Clicks</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.topUrls.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No data available.
                  </TableCell>
                </TableRow>
              ) : (
                stats.topUrls.map((url, index) => (
                  <TableRow key={url.id} className="group">
                    <TableCell className="text-center font-mono text-muted-foreground">
                      {index + 1}
                    </TableCell>
                    <TableCell>
                      <Link href={`/analytics/${url.shortCode}`} className="font-mono text-primary font-medium hover:underline">
                        {url.shortCode}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden md:table-cell max-w-[200px] lg:max-w-[400px]">
                      <div className="truncate text-muted-foreground text-sm font-mono" title={url.originalUrl}>
                        {url.originalUrl}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-foreground">
                      {url.clicks.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" asChild>
                          <a href={getShortUrl(url.shortCode)} target="_blank" rel="noopener noreferrer" title="Visit">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </Button>
                        <Button variant="ghost" size="icon" asChild>
                          <Link href={`/analytics/${url.shortCode}`} title="Analytics">
                            <ArrowRight className="w-4 h-4 text-primary" />
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
