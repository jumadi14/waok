import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, MessageSquare, Clock } from "lucide-react";

export default function Inbox() {
  const { data: inboxMessages, isLoading } = useQuery({
    queryKey: ["/api/inbox"],
  });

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
        <h1 className="text-2xl font-semibold text-slate-800">Inbox</h1>
        <p className="text-slate-500 mt-1">View and manage incoming messages</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Incoming Messages</span>
            {inboxMessages?.length > 0 && (
              <Badge variant="secondary">
                {inboxMessages.length} messages
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!inboxMessages?.length ? (
            <div className="text-center py-8">
              <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No messages in your inbox</p>
              <p className="text-sm text-slate-400">Incoming messages will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {inboxMessages?.map((message: any) => (
                <div key={message.id} className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50">
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="text-gray-600 w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <h3 className="font-medium text-slate-800">
                            {message.contact?.name || 'Unknown Sender'}
                          </h3>
                          {message.contact?.phoneNumber && (
                            <span className="text-sm text-slate-500">
                              {message.contact.phoneNumber}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge className="bg-amber-100 text-amber-800">
                            New
                          </Badge>
                          <div className="flex items-center text-xs text-slate-500">
                            <Clock className="w-3 h-3 mr-1" />
                            {new Date(message.createdAt).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      
                      <div className="mb-3">
                        <p className="text-slate-700">{message.content}</p>
                        {message.imageUrl && (
                          <div className="mt-2 p-2 bg-slate-100 rounded border">
                            <p className="text-sm text-slate-500">📎 Image attachment</p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="text-sm text-slate-500">
                          {message.device?.name && (
                            <span>Received on: {message.device.name}</span>
                          )}
                        </div>
                        <div className="flex space-x-2">
                          <button 
                            className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded hover:bg-blue-200"
                            data-testid={`button-reply-${message.id}`}
                          >
                            Reply
                          </button>
                          <button 
                            className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded hover:bg-green-200"
                            data-testid={`button-mark-read-${message.id}`}
                          >
                            Mark as Read
                          </button>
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
