import { useState } from "react";
import { useListBotLogs } from "@workspace/api-client-react";
import { format } from "date-fns";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollText, ChevronLeft, ChevronRight, Filter } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const EVENT_TYPES = [
  "ALL",
  "NEW_USER",
  "MESSAGE_BLOCKED",
  "USER_WARNED",
  "USER_BANNED",
  "AI_REPLY",
  "BOT_STARTED",
  "BOT_STOPPED",
  "ERROR"
];

function getEventColor(type: string): "default" | "destructive" | "secondary" | "outline" | "success" {
  if (type.includes("BAN") || type.includes("ERROR") || type.includes("BLOCKED")) return "destructive";
  if (type.includes("WARN")) return "secondary";
  if (type.includes("NEW") || type.includes("START")) return "success";
  if (type.includes("AI")) return "default";
  return "outline";
}

export default function Logs() {
  const [page, setPage] = useState(1);
  const limit = 20;
  const [eventTypeFilter, setEventTypeFilter] = useState<string>("ALL");

  const queryParams = { 
    page, 
    limit, 
    event_type: eventTypeFilter === "ALL" ? undefined : eventTypeFilter 
  };

  const { data, isLoading } = useListBotLogs(queryParams, { query: { keepPreviousData: true } });

  const totalPages = data ? Math.ceil(data.total / limit) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-mono font-bold uppercase tracking-tight text-primary flex items-center gap-2">
            <ScrollText className="w-6 h-6" /> Event Stream
          </h2>
          <p className="text-muted-foreground font-mono text-sm mt-1">Raw system and bot interaction logs</p>
        </div>

        <div className="flex items-center gap-2 bg-card border border-border p-1">
          <div className="flex items-center gap-2 px-3 text-muted-foreground">
            <Filter className="w-4 h-4" />
          </div>
          <Select 
            value={eventTypeFilter} 
            onValueChange={(val) => { setEventTypeFilter(val); setPage(1); }}
          >
            <SelectTrigger className="w-[180px] border-0 bg-transparent rounded-none focus:ring-0 focus:ring-offset-0 font-mono text-xs uppercase h-8">
              <SelectValue placeholder="Event Type" />
            </SelectTrigger>
            <SelectContent>
              {EVENT_TYPES.map(type => (
                <SelectItem key={type} value={type} className="font-mono text-xs uppercase">
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[180px]">Timestamp</TableHead>
                <TableHead className="w-[150px]">Event Type</TableHead>
                <TableHead className="w-[120px]">User ID</TableHead>
                <TableHead>Message / Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && !data ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  </TableRow>
                ))
              ) : data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                    No logs found matching the criteria.
                  </TableCell>
                </TableRow>
              ) : (
                data?.items.map((log) => (
                  <TableRow key={log.id} className="group">
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {format(new Date(log.created_at), "yyyy-MM-dd HH:mm:ss")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getEventColor(log.event_type)}>
                        {log.event_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {log.user_id || "-"}
                    </TableCell>
                    <TableCell className="max-w-[300px] sm:max-w-[500px]">
                      <div className="truncate group-hover:whitespace-normal group-hover:break-all transition-all duration-200">
                        {log.message || "-"}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between border-t border-border pt-4">
        <div className="text-sm text-muted-foreground font-mono">
          Showing {data ? Math.min((page - 1) * limit + 1, data.total) : 0} to {data ? Math.min(page * limit, data.total) : 0} of {data?.total || 0} entries
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1 || isLoading}
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Prev
          </Button>
          <div className="flex items-center justify-center px-4 font-mono text-sm">
            {page} / {totalPages || 1}
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || isLoading}
          >
            Next <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
