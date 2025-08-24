import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Send,
  CheckCircle,
  Clock,
  XCircle,
  MessageSquare,
  Filter,
} from "lucide-react";
import { useState } from "react";

export default function MessageHistory() {
  const [deviceFilter, setDeviceFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Build query parameters
  const queryParams = new URLSearchParams();
  if (deviceFilter) queryParams.append("deviceId", deviceFilter);
  if (statusFilter) queryParams.append("status", statusFilter);
  const queryString = queryParams.toString();
  const queryUrl = `/api/messages${queryString ? `?${queryString}` : ""}`;

  const { data: messages, isLoading } = useQuery({
    queryKey: [queryUrl],
  });

  const { data: devices } = useQuery({
    queryKey: ["/api/devices"],
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "delivered":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "sent":
        return <Send className="w-4 h-4 text-blue-600" />;
      case "read":
        return <CheckCircle className="w-4 h-4 text-emerald-600" />;
      case "pending":
        return <Clock className="w-4 h-4 text-amber-600" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-red-600" />;
      default:
        return <MessageSquare className="w-4 h-4 text-slate-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-green-100 text-green-800";
      case "sent":
        return "bg-blue-100 text-blue-800";
      case "read":
        return "bg-emerald-100 text-emerald-800";
      case "pending":
        return "bg-amber-100 text-amber-800";
      case "failed":
        return "bg-red-100 text-red-800";
      default:
        return "bg-slate-100 text-slate-800";
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card className="animate-pulse">
          <CardContent className="p-6">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-slate-200 rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800">
          Message History
        </h1>
        <p className="text-slate-500 mt-1">View all sent messages</p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Device</label>
              <Select value={deviceFilter} onValueChange={setDeviceFilter}>
                <SelectTrigger data-testid="filter-device">
                  <SelectValue placeholder="All devices" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All devices</SelectItem>
                  {Array.isArray(devices) &&
                    devices.map((device: any) => (
                      <SelectItem key={device.id} value={device.id}>
                        {device.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger data-testid="filter-status">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setDeviceFilter("");
                setStatusFilter("");
              }}
              data-testid="button-clear-filters"
            >
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sent Messages</CardTitle>
        </CardHeader>
        <CardContent>
          {!Array.isArray(messages) || !messages.length ? (
            <div className="text-center py-8">
              <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No messages found</p>
              <p className="text-sm text-slate-400">
                Messages will appear here once you start sending
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {Array.isArray(messages) &&
                messages.map((message: any) => (
                  <div
                    key={message.id}
                    className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50"
                  >
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0">
                        {getStatusIcon(message.status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <h3 className="font-medium text-slate-800">
                              {message.type === "outbound" ? "To: " : "From: "}
                              {message.contact?.name || "Unknown"}
                            </h3>
                            {message.contact?.phoneNumber && (
                              <span className="text-sm text-slate-500">
                                ({message.contact.phoneNumber})
                              </span>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge className={getStatusColor(message.status)}>
                              {message.status}
                            </Badge>
                            {message.type === "inbound" && (
                              <Badge
                                variant="outline"
                                className="bg-purple-50 text-purple-800 border-purple-200"
                              >
                                Inbox
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="mb-3">
                          <p className="text-slate-700">{message.content}</p>
                          {message.imageUrl && (
                            <div className="mt-2 p-2 bg-slate-100 rounded border">
                              <p className="text-sm text-slate-500">
                                📎 Image attachment
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-sm text-slate-500">
                          <div className="flex items-center space-x-4">
                            {message.device?.name && (
                              <span>Device: {message.device.name}</span>
                            )}
                            {message.template?.name && (
                              <span>Template: {message.template.name}</span>
                            )}
                          </div>
                          <div className="flex items-center space-x-4">
                            {message.sentAt && (
                              <span>
                                Sent:{" "}
                                {new Date(message.sentAt).toLocaleString()}
                              </span>
                            )}
                            <span>
                              Created:{" "}
                              {new Date(message.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
