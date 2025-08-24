import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Smartphone, 
  Send, 
  CheckCircle, 
  Clock, 
  User, 
  FileText,
  Plus,
  TrendingUp
} from "lucide-react";

export default function Dashboard() {
  const { data: stats = { devicesCount: 0, messagesCount: 0, deliveryRate: 0, queueCount: 0 }, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/stats"],
  });

  const { data: recentMessages = [] } = useQuery({
    queryKey: ["/api/messages"],
  });

  const { data: inboxMessages = [] } = useQuery({
    queryKey: ["/api/inbox"],
  });

  const { data: devices = [] } = useQuery({
    queryKey: ["/api/devices"],
  });

  const { data: templates = [] } = useQuery({
    queryKey: ["/api/templates"],
  });

  if (statsLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-20 bg-slate-200 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Connected Devices</p>
                <p className="text-3xl font-bold text-slate-800 mt-2" data-testid="stat-devices">
                  {stats.devicesCount || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Smartphone className="text-blue-600 w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <TrendingUp className="text-green-600 w-4 h-4 mr-1" />
              <span className="text-green-600 font-medium">+1</span>
              <span className="text-slate-500 ml-1">from yesterday</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Messages Sent Today</p>
                <p className="text-3xl font-bold text-slate-800 mt-2" data-testid="stat-messages">
                  {stats.messagesCount || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Send className="text-green-600 w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <TrendingUp className="text-green-600 w-4 h-4 mr-1" />
              <span className="text-green-600 font-medium">+12%</span>
              <span className="text-slate-500 ml-1">from yesterday</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Delivery Rate</p>
                <p className="text-3xl font-bold text-slate-800 mt-2" data-testid="stat-delivery">
                  {stats.deliveryRate || 0}%
                </p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="text-emerald-600 w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <TrendingUp className="text-green-600 w-4 h-4 mr-1" />
              <span className="text-green-600 font-medium">+2.1%</span>
              <span className="text-slate-500 ml-1">from yesterday</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Queue Messages</p>
                <p className="text-3xl font-bold text-slate-800 mt-2" data-testid="stat-queue">
                  {stats.queueCount || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                <Clock className="text-amber-600 w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-amber-600 font-medium">Processing</span>
              <span className="text-slate-500 ml-1">every 30s</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Messages */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Messages</CardTitle>
            <a href="/history" className="text-blue-600 text-sm hover:text-blue-700">
              View All
            </a>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentMessages?.slice(0, 5).map((message: any) => (
                <div key={message.id} className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Send className="text-blue-600 w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-800">
                        {message.contact?.name || "Unknown"}
                      </p>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        message.status === 'delivered' ? 'bg-green-100 text-green-800' :
                        message.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                        message.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {message.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 truncate">
                      {message.content.substring(0, 50)}...
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(message.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              )) || (
                <p className="text-center text-slate-500 py-4">No recent messages</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Inbox Messages */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Inbox Messages</CardTitle>
            <a href="/inbox" className="text-blue-600 text-sm hover:text-blue-700">
              View All
            </a>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {inboxMessages?.slice(0, 5).map((message: any) => (
                <div key={message.id} className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="text-gray-600 w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-800">
                        {message.contact?.name || "Unknown"}
                      </p>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                        New
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 truncate">
                      {message.content.substring(0, 50)}...
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(message.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              )) || (
                <p className="text-center text-slate-500 py-4">No inbox messages</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6 text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Plus className="text-blue-600 w-6 h-6" />
            </div>
            <h3 className="font-medium text-slate-800">Add Device</h3>
            <p className="text-sm text-slate-500 mt-2">Connect a new WhatsApp device</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6 text-center">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Send className="text-green-600 w-6 h-6" />
            </div>
            <h3 className="font-medium text-slate-800">Send Message</h3>
            <p className="text-sm text-slate-500 mt-2">Create a new message blast</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6 text-center">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <FileText className="text-purple-600 w-6 h-6" />
            </div>
            <h3 className="font-medium text-slate-800">New Template</h3>
            <p className="text-sm text-slate-500 mt-2">Create a message template</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
