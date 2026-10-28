import { useState } from "react";
import { 
  useListBotBlacklist, 
  useAddBotBlacklistItem, 
  useDeleteBotBlacklistItem,
  getListBotBlacklistQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ShieldAlert, Trash2, Plus, TerminalSquare } from "lucide-react";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function BlacklistPage() {
  const [page, setPage] = useState(1);
  const limit = 20;
  const [newPhrase, setNewPhrase] = useState("");

  const { data, isLoading } = useListBotBlacklist({ page, limit }, { query: { keepPreviousData: true } });
  const totalPages = data ? Math.ceil(data.total / limit) : 1;

  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const addMutation = useAddBotBlacklistItem();
  const deleteMutation = useDeleteBotBlacklistItem();

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhrase.trim()) return;

    addMutation.mutate({ data: { phrase: newPhrase.trim() } }, {
      onSuccess: () => {
        toast({ title: "Phrase added to blacklist" });
        setNewPhrase("");
        queryClient.invalidateQueries({ queryKey: getListBotBlacklistQueryKey() });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Failed to add phrase", description: err.message });
      }
    });
  };

  const handleDelete = (id: number, phrase: string) => {
    if (!window.confirm(`Are you sure you want to remove "${phrase}" from the blacklist?`)) return;

    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Phrase removed from blacklist" });
        queryClient.invalidateQueries({ queryKey: getListBotBlacklistQueryKey() });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Failed to remove phrase", description: err.message });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-2xl font-mono font-bold uppercase tracking-tight text-primary flex items-center gap-2">
            <ShieldAlert className="w-6 h-6" /> Filter Rules
          </h2>
          <p className="text-muted-foreground font-mono text-sm mt-1">Manage automated phrase blacklists</p>
        </div>

        <Card className="w-full md:w-auto p-1 bg-card border-border">
          <form onSubmit={handleAdd} className="flex items-center gap-2 px-1">
            <TerminalSquare className="w-4 h-4 text-muted-foreground ml-2" />
            <Input 
              placeholder="Enter phrase/regex..." 
              value={newPhrase}
              onChange={e => setNewPhrase(e.target.value)}
              className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 min-w-[250px] font-mono text-sm"
            />
            <Button 
              type="submit" 
              size="sm" 
              disabled={!newPhrase.trim() || addMutation.isPending}
              className="h-8 shrink-0"
            >
              <Plus className="w-4 h-4 mr-1" /> Add Rule
            </Button>
          </form>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Active Filters</CardTitle>
          <CardDescription>Messages containing these phrases will be automatically deleted</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">ID</TableHead>
                <TableHead>Phrase / Pattern</TableHead>
                <TableHead className="w-[150px]">Added By</TableHead>
                <TableHead className="w-[180px]">Date Added</TableHead>
                <TableHead className="w-[100px] text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && !data ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground font-mono text-sm">
                    The blacklist is empty.
                  </TableCell>
                </TableRow>
              ) : (
                data?.items.map((item) => (
                  <TableRow key={item.id} className="group">
                    <TableCell className="font-mono text-muted-foreground text-xs">{item.id}</TableCell>
                    <TableCell className="font-mono font-bold text-destructive">
                      <span className="bg-destructive/10 px-2 py-1 rounded border border-destructive/20 select-all">
                        {item.phrase}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-muted-foreground text-xs">
                      Admin {item.added_by || "System"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                      {format(new Date(item.created_at), "yyyy-MM-dd HH:mm")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(item.id, item.phrase)}
                        disabled={deleteMutation.isPending}
                        title="Remove phrase"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex justify-between font-mono text-sm border-t border-border pt-4">
        <span className="text-muted-foreground">Showing {data?.items.length || 0} rules • Page {page} of {totalPages || 1}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1 || isLoading}>Prev</Button>
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages || isLoading}>Next</Button>
        </div>
      </div>
    </div>
  );
}
