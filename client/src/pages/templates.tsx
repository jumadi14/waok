import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { Plus, Edit, Trash2, FileText, Save, X } from "lucide-react";

export default function Templates() {
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateContent, setNewTemplateContent] = useState("");
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const { toast } = useToast();

  const { data: templates, isLoading } = useQuery({
    queryKey: ["/api/templates"],
  });

  const createTemplateMutation = useMutation({
    mutationFn: async (templateData: any) => {
      const response = await apiRequest("POST", "/api/templates", templateData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      setNewTemplateName("");
      setNewTemplateContent("");
      toast({ title: "Template created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create template", variant: "destructive" });
    },
  });

  const updateTemplateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const response = await apiRequest("PUT", `/api/templates/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      setEditingTemplate(null);
      toast({ title: "Template updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update template", variant: "destructive" });
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      toast({ title: "Template deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete template", variant: "destructive" });
    },
  });

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTemplateName.trim() || !newTemplateContent.trim()) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }
    createTemplateMutation.mutate({
      name: newTemplateName.trim(),
      content: newTemplateContent.trim(),
    });
  };

  const handleEditTemplate = (template: any) => {
    setEditingTemplate({
      ...template,
      editName: template.name,
      editContent: template.content,
    });
  };

  const handleUpdateTemplate = () => {
    if (!editingTemplate.editName.trim() || !editingTemplate.editContent.trim()) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }
    updateTemplateMutation.mutate({
      id: editingTemplate.id,
      updates: {
        name: editingTemplate.editName.trim(),
        content: editingTemplate.editContent.trim(),
      },
    });
  };

  const handleCancelEdit = () => {
    setEditingTemplate(null);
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
          <h1 className="text-2xl font-semibold text-slate-800">Message Templates</h1>
          <p className="text-slate-500 mt-1">Create and manage your message templates</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700" data-testid="button-new-template">
          <Plus className="w-4 h-4 mr-2" />
          New Template
        </Button>
      </div>

      {/* Create Template Form */}
      <Card>
        <CardHeader>
          <CardTitle>Create New Template</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateTemplate} className="space-y-4">
            <div>
              <Label htmlFor="template-name">Template Name</Label>
              <Input
                id="template-name"
                placeholder="e.g., Welcome Message"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                data-testid="input-template-name"
              />
            </div>
            <div>
              <Label htmlFor="template-content">Template Content</Label>
              <Textarea
                id="template-content"
                placeholder="Hello {nama}, welcome to our service! Use {discount} to get special offer..."
                rows={4}
                value={newTemplateContent}
                onChange={(e) => setNewTemplateContent(e.target.value)}
                data-testid="textarea-template-content"
              />
              <p className="text-xs text-slate-500 mt-1">
                Use {"{nama}"}, {"{discount}"}, {"{amount}"} for dynamic variables
              </p>
            </div>
            <Button 
              type="submit" 
              disabled={createTemplateMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
              data-testid="button-save-template"
            >
              <Save className="w-4 h-4 mr-2" />
              {createTemplateMutation.isPending ? "Saving..." : "Save Template"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Templates List */}
      <Card>
        <CardHeader>
          <CardTitle>Your Templates</CardTitle>
        </CardHeader>
        <CardContent>
          {!templates?.length ? (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No templates created yet</p>
              <p className="text-sm text-slate-400">Create your first template to get started</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Template Name</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Content Preview</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Usage Count</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {templates?.map((template: any) => (
                    <tr key={template.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        {editingTemplate?.id === template.id ? (
                          <Input
                            value={editingTemplate.editName}
                            onChange={(e) => setEditingTemplate({
                              ...editingTemplate,
                              editName: e.target.value
                            })}
                            className="w-full"
                            data-testid={`input-edit-name-${template.id}`}
                          />
                        ) : (
                          <div className="font-medium text-slate-800">{template.name}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {editingTemplate?.id === template.id ? (
                          <Textarea
                            value={editingTemplate.editContent}
                            onChange={(e) => setEditingTemplate({
                              ...editingTemplate,
                              editContent: e.target.value
                            })}
                            rows={3}
                            className="w-full"
                            data-testid={`textarea-edit-content-${template.id}`}
                          />
                        ) : (
                          <div className="text-sm text-slate-600 truncate max-w-xs">
                            {template.content.substring(0, 50)}
                            {template.content.length > 50 ? "..." : ""}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-slate-500">
                          {template.usageCount || 0} times
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex space-x-2">
                          {editingTemplate?.id === template.id ? (
                            <>
                              <Button
                                size="sm"
                                onClick={handleUpdateTemplate}
                                disabled={updateTemplateMutation.isPending}
                                className="bg-green-100 text-green-800 hover:bg-green-200"
                                data-testid={`button-save-edit-${template.id}`}
                              >
                                <Save className="w-3 h-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={handleCancelEdit}
                                data-testid={`button-cancel-edit-${template.id}`}
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditTemplate(template)}
                                className="bg-blue-50 text-blue-800 hover:bg-blue-100 border-blue-200"
                                data-testid={`button-edit-${template.id}`}
                              >
                                <Edit className="w-3 h-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  if (window.confirm('Are you sure you want to delete this template?')) {
                                    deleteTemplateMutation.mutate(template.id);
                                  }
                                }}
                                disabled={deleteTemplateMutation.isPending}
                                data-testid={`button-delete-${template.id}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </>
                          )}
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
