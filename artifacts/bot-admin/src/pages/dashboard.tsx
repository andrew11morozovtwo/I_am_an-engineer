import { useState } from "react";
import { useGetBotStats, useGetBotStatus, useRestartBot, getGetBotStatusQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Activity, Server, Users, Ban, AlertTriangle, Zap, ShieldAlert, RotateCw, Play, Square } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

function formatUptime(seconds: number | null) {
  if (seconds === null) return "OFFLINE";
  const d = Math.floor(seconds / (3600 * 24));
  const h = Math.floor((seconds % (3600 * 24)) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  
  const parts = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(" ");
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetBotStats();
  const { data: status, isLoading: statusLoading } = useGetBotStatus({ query: { refetchInterval: 5000 } });
  const restartBot = useRestartBot();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleRestart = () => {
    restartBot.mutate(undefined, {
      onSuccess: () => {
        toast({
          title: "Restart command sent",
          description: "The bot process is restarting.",
        });
        queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey() });
      },
      onError: (err: any) => {
        toast({
          variant: "destructive",
          title: "Restart failed",
          description: err.message || "Could not restart the bot.",
        });
      }
    });
  };

  const isRunning = status?.running ?? false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-mono font-bold uppercase tracking-tight text-primary flex items-center gap-2">
            <Activity className="w-6 h-6" /> System Overview
          </h2>
          <p className="text-muted-foreground font-mono text-sm mt-1">Real-time metrics and process control</p>
        </div>
        
        <Card className="w-full md:w-auto bg-card/50">
          <div className="px-4 py-3 flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="relative flex h-3 w-3">
                {isRunning && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>}
                <span className={`relative inline-flex rounded-full h-3 w-3 ${isRunning ? 'bg-green-500' : 'bg-destructive'}`}></span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-mono uppercase text-muted-foreground leading-none mb-1">Process Status</span>
                <span className="font-mono text-sm font-bold leading-none">{isRunning ? "RUNNING" : "STOPPED"}</span>
              </div>
            </div>
            
            <div className="flex flex-col border-l border-border pl-6">
              <span className="text-[10px] font-mono uppercase text-muted-foreground leading-none mb-1">Uptime</span>
              <span className="font-mono text-sm font-bold leading-none">
                {statusLoading ? "..." : formatUptime(status?.uptime || null)}
              </span>
            </div>
            
            <div className="flex flex-col border-l border-border pl-6">
              <span className="text-[10px] font-mono uppercase text-muted-foreground leading-none mb-1">PID</span>
              <span className="font-mono text-sm font-bold leading-none">
                {statusLoading ? "..." : (status?.pid || "---")}
              </span>
            </div>

            <div className="pl-2">
              <Button 
                size="sm" 
                variant={isRunning ? "outline" : "default"} 
                className="h-8 gap-2"
                onClick={handleRestart}
                disabled={restartBot.isPending}
              >
                <RotateCw className={`w-3 h-3 ${restartBot.isPending ? "animate-spin" : ""}`} />
                {isRunning ? "Restart" : "Start"}
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard 
          title="Total Users" 
          value={stats?.totalUsers} 
          icon={<Users className="w-4 h-4 text-primary" />} 
          loading={statsLoading} 
        />
        <StatCard 
          title="Active Bans" 
          value={stats?.activeBans} 
          icon={<Ban className="w-4 h-4 text-destructive" />} 
          loading={statsLoading} 
        />
        <StatCard 
          title="Total Warns" 
          value={stats?.totalWarns} 
          icon={<AlertTriangle className="w-4 h-4 text-amber-500" />} 
          loading={statsLoading} 
        />
        <StatCard 
          title="Recent Violations" 
          value={stats?.recentViolations} 
          icon={<ShieldAlert className="w-4 h-4 text-amber-500" />} 
          loading={statsLoading} 
        />
        <StatCard 
          title="AI Calls" 
          value={stats?.aiRequests} 
          icon={<Zap className="w-4 h-4 text-primary" />} 
          loading={statsLoading} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Top Event Types</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {stats?.topEventTypes?.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground font-mono text-sm">No events recorded yet.</div>
                )}
                {stats?.topEventTypes?.map((stat) => {
                  const maxCount = Math.max(...(stats.topEventTypes?.map(s => s.count) || [1]));
                  const percentage = Math.max(2, (stat.count / maxCount) * 100);
                  
                  return (
                    <div key={stat.event_type} className="relative">
                      <div className="flex justify-between items-end mb-1 font-mono text-xs">
                        <span className="text-foreground">{stat.event_type}</span>
                        <span className="text-muted-foreground">{stat.count.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-secondary h-2 rounded-none overflow-hidden">
                        <div 
                          className="bg-primary h-full transition-all duration-1000 ease-out" 
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>System Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 font-mono text-sm">
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Framework</span>
                <span>Node.js / grammY</span>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Total Logs</span>
                <span>{statsLoading ? "..." : stats?.totalLogs.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Database</span>
                <span className="text-green-400">Connected</span>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">AI Service</span>
                <span className="text-green-400">Online</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, loading }: { title: string, value?: number, icon: React.ReactNode, loading: boolean }) {
  return (
    <Card>
      <CardContent className="p-4 flex flex-col justify-between h-full min-h-[100px]">
        <div className="flex justify-between items-start">
          <span className="text-xs font-mono uppercase text-muted-foreground tracking-wider">{title}</span>
          <div className="p-1.5 bg-secondary rounded-sm">
            {icon}
          </div>
        </div>
        <div className="mt-4">
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <span className="text-2xl font-mono font-bold tracking-tight">
              {value?.toLocaleString() || "0"}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
