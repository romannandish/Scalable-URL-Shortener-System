import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";
import { Link2, ArrowRight, Trash2, ExternalLink, BarChart2 } from "lucide-react";
import { useCreateShortUrl, useListUrls, getListUrlsQueryKey, useDeleteUrl } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { CopyButton } from "@/components/copy-button";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  originalUrl: z.string().url("Please enter a valid URL"),
  customCode: z.string().regex(/^[a-zA-Z0-9-_]*$/, "Alphanumeric characters, hyphens, and underscores only").optional().or(z.literal("")),
});

export default function Home() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: urls, isLoading } = useListUrls();
  const createUrl = useCreateShortUrl();
  const deleteUrl = useDeleteUrl();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      originalUrl: "",
      customCode: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createUrl.mutate(
      { data: { originalUrl: values.originalUrl, customCode: values.customCode || null } },
      {
        onSuccess: () => {
          form.reset();
          queryClient.invalidateQueries({ queryKey: getListUrlsQueryKey() });
          toast({
            title: "URL Shortened successfully",
            description: "Your short URL is ready to use.",
          });
        },
        onError: (error) => {
          toast({
            title: "Error creating URL",
            description: error.error || "An unexpected error occurred.",
            variant: "destructive",
          });
        }
      }
    );
  };

  const handleDelete = (shortCode: string) => {
    deleteUrl.mutate(
      { shortCode },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUrlsQueryKey() });
          toast({
            title: "URL deleted",
            description: `Short code ${shortCode} has been removed.`,
          });
        },
        onError: (error) => {
          toast({
            title: "Error deleting URL",
            description: error.error || "An unexpected error occurred.",
            variant: "destructive",
          });
        }
      }
    );
  };

  const getShortUrl = (code: string) => `${window.location.origin}/r/${code}`;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">URL Shortener</h1>
        <p className="text-muted-foreground mt-2">Create concise links, track clicks, and analyze traffic.</p>
      </div>

      <Card className="border-primary/20 shadow-sm overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-primary/40 to-primary"></div>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-primary" />
            Create New Link
          </CardTitle>
          <CardDescription>Enter a long URL to generate a trackable short link.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="flex flex-col md:flex-row gap-4">
                <FormField
                  control={form.control}
                  name="originalUrl"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="sr-only">Original URL</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="https://example.com/very/long/path" 
                          className="font-mono text-sm bg-background"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customCode"
                  render={({ field }) => (
                    <FormItem className="w-full md:w-48">
                      <FormLabel className="sr-only">Custom Code (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="custom-alias" 
                          className="font-mono text-sm bg-background"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={createUrl.isPending} className="w-full md:w-auto font-medium">
                  {createUrl.isPending ? "Shortening..." : "Shorten"}
                  {!createUrl.isPending && <ArrowRight className="ml-2 w-4 h-4" />}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight">Recent Links</h2>
          {urls && <Badge variant="secondary" className="font-mono">{urls.length} Total</Badge>}
        </div>

        <Card>
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Short Link</TableHead>
                  <TableHead className="hidden md:table-cell">Original URL</TableHead>
                  <TableHead className="text-right">Clicks</TableHead>
                  <TableHead className="hidden sm:table-cell">Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Loading URLs...
                    </TableCell>
                  </TableRow>
                ) : !urls || urls.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Link2 className="w-8 h-8 text-muted" />
                        <p>No URLs created yet.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  urls.map((url) => (
                    <TableRow key={url.id} className="group">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-primary font-medium">{url.shortCode}</span>
                          <CopyButton value={getShortUrl(url.shortCode)} size="sm" variant="ghost" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell max-w-[200px] lg:max-w-[400px]">
                        <div className="truncate text-muted-foreground text-sm font-mono" title={url.originalUrl}>
                          {url.originalUrl}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {url.clicks.toLocaleString()}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground text-sm">
                        {format(new Date(url.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" asChild>
                            <a href={getShortUrl(url.shortCode)} target="_blank" rel="noopener noreferrer" title="Test Link">
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          </Button>
                          <Button variant="ghost" size="icon" asChild>
                            <Link href={`/analytics/${url.shortCode}`} title="Analytics">
                              <BarChart2 className="w-4 h-4 text-primary" />
                            </Link>
                          </Button>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Short URL</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete <span className="font-mono text-foreground">{url.shortCode}</span>? This action cannot be undone and will break any existing links.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handleDelete(url.shortCode)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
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
    </div>
  );
}
