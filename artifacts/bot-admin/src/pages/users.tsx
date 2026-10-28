import { useState, useRef } from "react";
import { 
  useListBotUsers, 
  useBanBotUser, 
  useUnbanBotUser, 
  useClearBotUserWarns,
  getListBotUsersQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Users, AlertCircle, Ban as BanIcon, CheckCircle2, MoreVertical, X, ShieldCheck } from "lucide-react";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const limit = 15;
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  const { data, isLoading } = useListBotUsers({ page, limit, status: statusFilter }, { query: { keepPreviousData: true } });
  const totalPages = data ? Math.ceil(data.total / limit) : 1;

  const [banningUser, setBanningUser] = useState<number | null>(null);

  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const unbanMutation = useUnbanBotUser();
  const clearWarnsMutation = useClearBotUserWarns();

  const handleUnban = (id: number) => {
    unbanMutation.mutate({ userId: id }, {
      onSuccess: () => {
        toast({ title: "User unbanned successfully" });
        queryClient.invalidateQueries({ queryKey: getListBotUsersQueryKey() });
      },
      onError: (err: any) => toast({ variant: "destructive", title: "Error unbanning user", description: err.message })
    });
  };

  const handleClearWarns = (id: number) => {
    clearWarnsMutation.mutate({ userId: id }, {
      onSuccess: () => {
        toast({ title: "Warnings cleared" });
        queryClient.invalidateQueries({ queryKey: getListBotUsersQueryKey() });
      },
      onError: (err: any) => toast({ variant: "destructive", title: "Error clearing warns", description: err.message })
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-mono font-bold uppercase tracking-tight text-primary flex items-center gap-2">
            <Users className="w-6 h-6" /> User Directory
          </h2>
          <p className="text-muted-foreground font-mono text-sm mt-1">Manage bot subscribers and enforcement</p>
        </div>

        <div className="flex bg-card border border-border p-1">
          <Button 
            variant={statusFilter === null ? "default" : "ghost"} 
            size="sm" 
            onClick={() => { setStatusFilter(null); setPage(1); }}
            className="h-8 text-xs"
          >
            All
          </Button>
          <Button 
            variant={statusFilter === "banned" ? "default" : "ghost"} 
            size="sm" 
            onClick={() => { setStatusFilter("banned"); setPage(1); }}
            className="h-8 text-xs"
          >
            Banned
          </Button>
          <Button 
            variant={statusFilter === "warned" ? "default" : "ghost"} 
            size="sm" 
            onClick={() => { setStatusFilter("warned"); setPage(1); }}
            className="h-8 text-xs"
          >
            Warned
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px] text-center">Warns</TableHead>
                <TableHead className="w-[150px]">Joined</TableHead>
                <TableHead className="text-right w-[200px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && !data ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    No users found matching the criteria.
                  </TableCell>
                </TableRow>
              ) : (
                data?.items.map((user) => (
                  <TableRow key={user.id} className="group">
                    <TableCell className="font-mono text-muted-foreground">{user.id}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-foreground">
                          {user.full_name || "Unknown"}
                        </span>
                        {user.username && (
                          <span className="text-xs text-muted-foreground font-mono">
                            @{user.username}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.is_banned ? (
                        <Badge variant="destructive" className="flex w-fit items-center gap-1">
                          <BanIcon className="w-3 h-3" /> Banned
                        </Badge>
                      ) : (
                        <Badge variant="success" className="flex w-fit items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={`font-mono font-bold ${user.warn_count > 0 ? "text-amber-500" : "text-muted-foreground"}`}>
                        {user.warn_count} / 3
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                      {format(new Date(user.created_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      {user.warn_count > 0 && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 border-amber-500/50 text-amber-500 hover:bg-amber-500/10 hover:text-amber-400"
                          onClick={() => handleClearWarns(user.id)}
                          disabled={clearWarnsMutation.isPending}
                        >
                          <ShieldCheck className="w-3 h-3 mr-1" /> Clear
                        </Button>
                      )}
                      
                      {user.is_banned ? (
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          className="h-8"
                          onClick={() => handleUnban(user.id)}
                          disabled={unbanMutation.isPending}
                        >
                          Unban
                        </Button>
                      ) : (
                        <Button 
                          variant="destructive" 
                          size="sm" 
                          className="h-8"
                          onClick={() => setBanningUser(user.id)}
                        >
                          Ban
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex justify-between font-mono text-sm border-t border-border pt-4">
        <span className="text-muted-foreground">Page {page} of {totalPages || 1}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1 || isLoading}>Prev</Button>
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages || isLoading}>Next</Button>
        </div>
      </div>

      <BanDialog 
        userId={banningUser} 
        onClose={() => setBanningUser(null)} 
        onSuccess={() => {
          setBanningUser(null);
          queryClient.invalidateQueries({ queryKey: getListBotUsersQueryKey() });
        }}
      />
    </div>
  );
}

function BanDialog({ userId, onClose, onSuccess }: { userId: number | null, onClose: () => void, onSuccess: () => void }) {
  const [reason, setReason] = useState("");
  const [hours, setHours] = useState("");
  
  const banMutation = useBanBotUser();
  const { toast } = useToast();

  const handleBan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !reason) return;
    
    banMutation.mutate({ 
      userId, 
      data: { reason, hours: hours ? parseInt(hours, 10) : undefined } 
    }, {
      onSuccess: () => {
        toast({ title: "User banned successfully" });
        onSuccess();
        setReason("");
        setHours("");
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Error banning user", description: err.message });
      }
    });
  };

  return (
    <Dialog open={userId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <BanIcon className="w-5 h-5" /> Enforce Ban
          </DialogTitle>
          <DialogDescription>
            Specify the reason for banning user ID {userId}. Optionally specify a duration in hours.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleBan} className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase text-muted-foreground">Reason (Required)</label>
            <Input 
              autoFocus
              placeholder="e.g. Spam, Rule violation" 
              value={reason} 
              onChange={e => setReason(e.target.value)} 
              required
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase text-muted-foreground">Duration in Hours (Optional)</label>
            <Input 
              type="number" 
              placeholder="Leave blank for permanent" 
              value={hours} 
              onChange={e => setHours(e.target.value)} 
              min={1}
            />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="destructive" disabled={banMutation.isPending || !reason}>
              {banMutation.isPending ? "Executing..." : "Execute Ban"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
