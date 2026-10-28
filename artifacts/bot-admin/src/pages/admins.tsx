import { useListBotAdmins } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Key, Shield, UserCog, BadgeCheck, XCircle } from "lucide-react";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

function getRoleIcon(role: string) {
  switch(role.toLowerCase()) {
    case 'owner': return <Key className="w-3 h-3 mr-1" />;
    case 'senior_admin': return <Shield className="w-3 h-3 mr-1" />;
    case 'moderator': return <UserCog className="w-3 h-3 mr-1" />;
    default: return null;
  }
}

function getRoleVariant(role: string): "default" | "secondary" | "destructive" | "outline" | "success" {
  switch(role.toLowerCase()) {
    case 'owner': return "destructive"; // Red/bold for owner
    case 'senior_admin': return "primary" as any; // default/primary
    case 'moderator': return "secondary";
    default: return "outline";
  }
}

export default function AdminsPage() {
  const { data: admins, isLoading } = useListBotAdmins();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-mono font-bold uppercase tracking-tight text-primary flex items-center gap-2">
            <Key className="w-6 h-6" /> Access Control
          </h2>
          <p className="text-muted-foreground font-mono text-sm mt-1">System administrators and permissions</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">ID</TableHead>
                <TableHead>Administrator</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Added By</TableHead>
                <TableHead className="text-right">Granted At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : !admins || admins.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-mono text-sm">
                    No administrators found. System may be unsecured.
                  </TableCell>
                </TableRow>
              ) : (
                admins.map((admin) => (
                  <TableRow key={admin.id} className="group">
                    <TableCell className="font-mono text-muted-foreground text-xs">
                      {admin.user_id}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-foreground">
                          {admin.full_name || "Unknown"}
                        </span>
                        {admin.username && (
                          <span className="text-xs text-muted-foreground font-mono">
                            @{admin.username}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getRoleVariant(admin.role)} className="flex w-fit items-center">
                        {getRoleIcon(admin.role)}
                        {admin.role.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {admin.is_active ? (
                        <div className="flex items-center text-green-400 text-xs font-mono uppercase font-bold">
                          <BadgeCheck className="w-4 h-4 mr-1" /> Active
                        </div>
                      ) : (
                        <div className="flex items-center text-muted-foreground text-xs font-mono uppercase font-bold">
                          <XCircle className="w-4 h-4 mr-1" /> Inactive
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {admin.added_by ? `Admin ${admin.added_by}` : "System"}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                      {format(new Date(admin.created_at), "MMM d, yyyy")}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
