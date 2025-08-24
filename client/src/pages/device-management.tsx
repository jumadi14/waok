import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { Plus, QrCode, Smartphone, RotateCcw, Power } from "lucide-react";

export default function DeviceManagement() {
  const [newDeviceName, setNewDeviceName] = useState("");
  const { toast } = useToast();

  const { data: devices = [], isLoading } = useQuery({
    queryKey: ["/api/devices"],
  });

  const createDeviceMutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await apiRequest("POST", "/api/devices", { name, status: "initializing" });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      setNewDeviceName("");
      toast({ title: "Device created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create device", variant: "destructive" });
    },
  });

  const updateDeviceMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const response = await apiRequest("PUT", `/api/devices/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      toast({ title: "Device updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update device", variant: "destructive" });
    },
  });

  const deleteDeviceMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/devices/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      toast({ title: "Device deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete device", variant: "destructive" });
    },
  });

  const handleCreateDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeviceName.trim()) return;
    createDeviceMutation.mutate(newDeviceName.trim());
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
        return 'bg-green-100 text-green-800';
      case 'initializing':
        return 'bg-amber-100 text-amber-800';
      case 'disconnected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <div className="w-1.5 h-1.5 bg-green-400 rounded-full mr-1"></div>;
      case 'initializing':
        return <div className="w-1.5 h-1.5 bg-amber-400 rounded-full mr-1 animate-pulse"></div>;
      default:
        return <div className="w-1.5 h-1.5 bg-red-400 rounded-full mr-1"></div>;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card className="animate-pulse">
          <CardContent className="p-6">
            <div className="h-40 bg-slate-200 rounded"></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Device Management</h1>
          <p className="text-slate-500 mt-1">Manage your WhatsApp devices and connections</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700" data-testid="button-add-device">
          <Plus className="w-4 h-4 mr-2" />
          Add Device
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add New Device</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateDevice} className="flex space-x-3">
            <Input
              placeholder="Device name (e.g., Office_1)"
              value={newDeviceName}
              onChange={(e) => setNewDeviceName(e.target.value)}
              className="flex-1"
              data-testid="input-device-name"
            />
            <Button 
              type="submit" 
              disabled={createDeviceMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
              data-testid="button-initialize-device"
            >
              {createDeviceMutation.isPending ? "Creating..." : "Initialize Device"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* QR Code Section - Show when there's an initializing device */}
      {devices?.some((device: any) => device.status === 'initializing') && (
        <Card>
          <CardContent className="p-6">
            <div className="bg-blue-50 border-2 border-dashed border-blue-300 rounded-lg p-6 text-center">
              <h4 className="font-medium text-blue-800 mb-3">
                <QrCode className="w-5 h-5 inline mr-2" />
                Scan QR Code for Device Setup
              </h4>
              <div className="w-64 h-64 mx-auto bg-white rounded-lg border-2 border-slate-200 shadow-sm flex items-center justify-center">
                <div className="text-center text-slate-500">
                  <QrCode className="w-16 h-16 mx-auto mb-4" />
                  <p>QR Code will appear here</p>
                  <p className="text-xs mt-2">Generated by WhatsApp service</p>
                </div>
              </div>
              <div className="mt-4 text-sm text-blue-700 space-y-1">
                <p>1. Open WhatsApp on your phone</p>
                <p>2. Tap Menu → Settings → Linked Devices</p>
                <p>3. Tap "Link a Device"</p>
                <p>4. Scan this QR code</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Device List */}
      <Card>
        <CardHeader>
          <CardTitle>Connected Devices</CardTitle>
        </CardHeader>
        <CardContent>
          {!devices?.length ? (
            <div className="text-center py-8">
              <Smartphone className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No devices connected yet</p>
              <p className="text-sm text-slate-400">Add your first device to get started</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Device Name</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Phone Number</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Last Active</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {devices?.map((device: any) => (
                    <tr key={device.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">{device.name}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(device.status)}`}>
                          {getStatusIcon(device.status)}
                          {device.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {device.phoneNumber || "-"}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {device.lastActive 
                          ? new Date(device.lastActive).toLocaleString()
                          : "Never"
                        }
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateDeviceMutation.mutate({
                              id: device.id,
                              updates: { status: 'initializing' }
                            })}
                            disabled={updateDeviceMutation.isPending}
                            data-testid={`button-restart-${device.id}`}
                          >
                            <RotateCcw className="w-3 h-3 mr-1" />
                            Restart
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => deleteDeviceMutation.mutate(device.id)}
                            disabled={deleteDeviceMutation.isPending}
                            data-testid={`button-delete-${device.id}`}
                          >
                            <Power className="w-3 h-3 mr-1" />
                            Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
