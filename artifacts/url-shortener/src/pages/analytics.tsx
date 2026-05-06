import { useParams, Link } from "wouter";
import { format, parseISO } from "date-fns";
import { ArrowLeft, ExternalLink, Calendar, MousePointerClick, Globe, Monitor, ShieldAlert } from "lucide-react";
import { 
  useGetAnalytics, 
  getGetAnalyticsQueryKey 
} from "@workspace/api-client-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";

export default function Analytics() {
  const params = useParams();
  const shortCode = params.shortCode || "";
  
  const { data: analytics, isLoading, error } = useGetAnalytics(shortCode, {
    query: {
      enabled: !!shortCode,
      queryKey: getGetAnalyticsQueryKey(shortCode)
    }
  });

  const getShortUrl = (code: string) => `${window.location.origin}/r/${code}`;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="w-10 h-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <Skeleton className="h-96 rounded-xl w-full" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <ShieldAlert className="w-16 h-16 text-destructive" />
        <h2 className="text-2xl font-bold">Analytics Not Found</h2>
        <p className="text-muted-foreground">The short code '{shortCode}' doesn't exist or you don't have access.</p>
        <Button asChild className="mt-4">
          <Link href="/">
            <ArrowLeft className="mr-2 w-4 h-4" /> Back to Home
          </Link>
        </Button>
      </div>
    );
  }

  const chartData = [...analytics.clicksByDay].reverse().map(d => ({
    date: format(parseISO(d.date), "MMM d"),
    clicks: d.count
  }));

  // Browser/OS detection helper
  const parseUserAgent = (ua: string | null | undefined) => {
    if (!ua) return "Unknown";
    if (ua.includes("Chrome")) return "Chrome";
    if (ua.includes("Firefox")) return "Firefox";
    if (ua.includes("Safari")) return "Safari";
    if (ua.includes("Edge")) return "Edge";
    return "Other";
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <Button variant="ghost" size="sm" asChild className="-ml-3 mb-2 text-muted-foreground">
            <Link href="/">
              <ArrowLeft className="mr-2 w-4 h-4" /> Back
            </Link>
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight font-mono text-primary">/{analytics.shortCode}</h1>
            <CopyButton value={getShortUrl(analytics.shortCode)} />
            <Button variant="outline" size="icon" asChild>
              <a href={getShortUrl(analytics.shortCode)} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" />
              </a>
            </Button>
          </div>
          <a href={analytics.originalUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground mt-2 block truncate max-w-xl hover:text-foreground transition-colors text-sm font-mono flex items-center gap-1">
            {analytics.originalUrl}
          </a>
        </div>
        <div className="flex items-center gap-2 bg-secondary px-4 py-2 rounded-lg border border-border">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Created {format(parseISO(analytics.createdAt), "MMM d, yyyy")}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Clicks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-mono tracking-tight text-foreground flex items-center gap-2">
              <MousePointerClick className="w-6 h-6 text-primary" />
              {analytics.totalClicks.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Click Rate (Last 30d)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-mono tracking-tight text-foreground">
              {analytics.clicksByDay.length > 0 
                ? (analytics.totalClicks / analytics.clicksByDay.length).toFixed(1) 
                : "0"} <span className="text-lg text-muted-foreground font-sans">/ day</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Traffic Overview</CardTitle>
          <CardDescription>Daily click volume over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12, fontFamily: "var(--app-font-mono)" }}
                    allowDecimals={false}
                  />
                  <RechartsTooltip 
                    cursor={{ fill: "hsl(var(--secondary))", opacity: 0.5 }}
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--popover))", 
                      borderColor: "hsl(var(--border))",
                      borderRadius: "var(--radius)",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                      color: "hsl(var(--foreground))"
                    }}
                    itemStyle={{ color: "hsl(var(--primary))", fontWeight: "bold", fontFamily: "var(--app-font-mono)" }}
                    labelStyle={{ color: "hsl(var(--muted-foreground))", marginBottom: "4px" }}
                  />
                  <Bar 
                    dataKey="clicks" 
                    fill="hsl(var(--primary))" 
                    radius={[4, 4, 0, 0]}
                    maxBarSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground border border-dashed rounded-lg">
                No traffic data available yet
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest clicks and referrers</CardDescription>
        </CardHeader>
        <div className="rounded-b-lg border-t border-border overflow-hidden">
          <Table>
            <TableHeader className="bg-secondary/50">
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Browser</TableHead>
                <TableHead>Referrer</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analytics.recentClicks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    No clicks recorded yet.
                  </TableCell>
                </TableRow>
              ) : (
                analytics.recentClicks.map((click) => (
                  <TableRow key={click.id}>
                    <TableCell className="font-mono text-sm whitespace-nowrap">
                      {format(parseISO(click.clickedAt), "MMM d, HH:mm:ss")}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {click.ipAddress || "Unknown"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Monitor className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">{parseUserAgent(click.userAgent)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {click.referer ? (
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm truncate max-w-[200px]" title={click.referer}>{click.referer}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm italic">Direct</span>
                      )}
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
