import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import Dashboard from "@/pages/dashboard";
import DeviceManagement from "@/pages/device-management";
import SendMessages from "@/pages/send-messages";
import Templates from "@/pages/templates";
import MessageHistory from "@/pages/message-history";
import Inbox from "@/pages/inbox";
import NotFound from "@/pages/not-found";
import { useSocket } from "@/hooks/use-socket";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/devices" component={DeviceManagement} />
      <Route path="/send" component={SendMessages} />
      <Route path="/templates" component={Templates} />
      <Route path="/history" component={MessageHistory} />
      <Route path="/inbox" component={Inbox} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppLayout({ children }: { children: React.ReactNode }) {
  useSocket(); // Initialize WebSocket connection

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar />
      <div className="flex-1 overflow-auto">
        <TopBar />
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <AppLayout>
          <Router />
        </AppLayout>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
