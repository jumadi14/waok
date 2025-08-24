import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { Upload, Image, Clock, Users, FileText } from "lucide-react";

export default function SendMessages() {
  const [selectedDevice, setSelectedDevice] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [interval, setInterval] = useState("10");
  const [uploadedContacts, setUploadedContacts] = useState<any[]>([]);
  const [messagePreview, setMessagePreview] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  
  const { toast } = useToast();

  const { data: devices } = useQuery({
    queryKey: ["/api/devices"],
  });

  const { data: templates } = useQuery({
    queryKey: ["/api/templates"],
  });

  const uploadContactsMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/contacts/upload', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('Upload failed');
      return response.json();
    },
    onSuccess: (data) => {
      setUploadedContacts(data.contacts || []);
      toast({ title: `Successfully uploaded ${data.count} contacts` });
    },
    onError: () => {
      toast({ title: "Failed to upload contacts", variant: "destructive" });
    },
  });

  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);
      const response = await fetch('/api/images/upload', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('Upload failed');
      return response.json();
    },
    onSuccess: (data) => {
      setImageUrl(data.imageUrl);
      toast({ title: "Image uploaded successfully" });
    },
    onError: () => {
      toast({ title: "Failed to upload image", variant: "destructive" });
    },
  });

  const scheduleBlastMutation = useMutation({
    mutationFn: async (blastData: any) => {
      const response = await apiRequest("POST", "/api/message-blasts", blastData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/message-blasts"] });
      toast({ title: "Message blast scheduled successfully" });
      // Reset form
      setSelectedDevice("");
      setSelectedTemplate("");
      setScheduledTime("");
      setUploadedContacts([]);
      setImageUrl("");
      setMessagePreview("");
    },
    onError: () => {
      toast({ title: "Failed to schedule message blast", variant: "destructive" });
    },
  });

  const handleContactsUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadContactsMutation.mutate(file);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadImageMutation.mutate(file);
    }
  };

  const handleScheduleBlast = () => {
    if (!selectedDevice || !selectedTemplate || !uploadedContacts.length) {
      toast({ title: "Please fill all required fields", variant: "destructive" });
      return;
    }

    const blastData = {
      name: `Blast ${new Date().toLocaleString()}`,
      deviceId: selectedDevice,
      templateId: selectedTemplate,
      scheduledTime,
      interval: parseInt(interval),
      imageUrl,
      totalContacts: uploadedContacts.length,
    };

    scheduleBlastMutation.mutate(blastData);
  };

  // Update message preview when template changes
  const selectedTemplateData = templates?.find((t: any) => t.id === selectedTemplate);
  
  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = templates?.find((t: any) => t.id === templateId);
    if (template) {
      setMessagePreview(template.content);
    }
  };

  const connectedDevices = devices?.filter((device: any) => device.status === 'connected') || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800">Send Bulk Messages</h1>
        <p className="text-slate-500 mt-1">Schedule and send messages to multiple contacts</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Message Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Configuration Panel */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="device-select">Select Device</Label>
                <Select value={selectedDevice} onValueChange={setSelectedDevice}>
                  <SelectTrigger data-testid="select-device">
                    <SelectValue placeholder="Choose a connected device" />
                  </SelectTrigger>
                  <SelectContent>
                    {connectedDevices.map((device: any) => (
                      <SelectItem key={device.id} value={device.id}>
                        {device.name} - {device.phoneNumber || 'No number'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {connectedDevices.length === 0 && (
                  <p className="text-sm text-amber-600 mt-1">No connected devices available</p>
                )}
              </div>

              <div>
                <Label htmlFor="template-select">Message Template</Label>
                <Select value={selectedTemplate} onValueChange={handleTemplateChange}>
                  <SelectTrigger data-testid="select-template">
                    <SelectValue placeholder="Choose a message template" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates?.map((template: any) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                      </SelectItem>
                    )) || []}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="scheduled-time">Schedule Time (Optional)</Label>
                <Input
                  id="scheduled-time"
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  data-testid="input-schedule-time"
                />
              </div>

              <div>
                <Label htmlFor="interval">Interval Between Messages (seconds)</Label>
                <Input
                  id="interval"
                  type="number"
                  min="5"
                  value={interval}
                  onChange={(e) => setInterval(e.target.value)}
                  data-testid="input-interval"
                />
              </div>

              <div>
                <Label>Upload Contact List (Excel)</Label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center">
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="hidden"
                    id="contact-upload"
                    onChange={handleContactsUpload}
                  />
                  <label htmlFor="contact-upload" className="cursor-pointer" data-testid="upload-contacts">
                    <Upload className="w-6 h-6 text-slate-400 mb-2 mx-auto" />
                    <p className="text-sm text-slate-600">Click to upload Excel file</p>
                    <p className="text-xs text-slate-500 mt-1">Format: Column A (Name), Column B (Phone)</p>
                  </label>
                  {uploadContactsMutation.isPending && (
                    <p className="text-sm text-blue-600 mt-2">Uploading...</p>
                  )}
                </div>
              </div>

              <div>
                <Label>Attach Image (Optional)</Label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    id="image-upload"
                    onChange={handleImageUpload}
                  />
                  <label htmlFor="image-upload" className="cursor-pointer" data-testid="upload-image">
                    <Image className="w-6 h-6 text-slate-400 mb-2 mx-auto" />
                    <p className="text-sm text-slate-600">Click to upload image</p>
                    <p className="text-xs text-slate-500 mt-1">Max 10MB, JPG/PNG</p>
                  </label>
                  {uploadImageMutation.isPending && (
                    <p className="text-sm text-blue-600 mt-2">Uploading...</p>
                  )}
                </div>
              </div>
            </div>

            {/* Preview Panel */}
            <div className="space-y-4">
              <div>
                <Label>Message Preview</Label>
                <div className="bg-slate-50 rounded-lg p-4 border min-h-[150px]">
                  {messagePreview ? (
                    <div className="text-sm text-slate-700">
                      <p>{messagePreview}</p>
                      {imageUrl && (
                        <div className="mt-3 p-2 bg-white rounded border">
                          <div className="w-full h-32 bg-slate-200 rounded flex items-center justify-center">
                            <span className="text-slate-500">Image will be displayed here</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-500">
                      <div className="text-center">
                        <FileText className="w-8 h-8 mx-auto mb-2" />
                        <p>Select a template to preview</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <Label>Uploaded Contacts</Label>
                <div className="bg-slate-50 rounded-lg p-4 border max-h-40 overflow-y-auto">
                  {uploadedContacts.length > 0 ? (
                    <div className="text-sm space-y-2">
                      {uploadedContacts.slice(0, 10).map((contact, index) => (
                        <div key={index} className="flex justify-between">
                          <span>{contact.name}</span>
                          <span className="text-slate-500">{contact.phoneNumber}</span>
                        </div>
                      ))}
                      {uploadedContacts.length > 10 && (
                        <div className="text-center text-slate-500 text-xs pt-2 border-t">
                          + {uploadedContacts.length - 10} more contacts
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-20 text-slate-500">
                      <div className="text-center">
                        <Users className="w-6 h-6 mx-auto mb-2" />
                        <p className="text-sm">No contacts uploaded</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Button
                onClick={handleScheduleBlast}
                disabled={scheduleBlastMutation.isPending || !selectedDevice || !selectedTemplate || !uploadedContacts.length}
                className="w-full bg-blue-600 hover:bg-blue-700"
                data-testid="button-schedule-blast"
              >
                <Clock className="w-4 h-4 mr-2" />
                {scheduleBlastMutation.isPending ? "Scheduling..." : "Schedule Blast"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
