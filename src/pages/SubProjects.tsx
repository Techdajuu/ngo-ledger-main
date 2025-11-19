import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { subProjectsApi, projectsApi } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";

const SubProjects = () => {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingSubProject, setEditingSubProject] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | number | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [selectedProjectName, setSelectedProjectName] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: subProjects, isLoading } = useQuery({
    queryKey: ["sub_projects"],
    queryFn: subProjectsApi.getAll,
  });

  const { data: projects } = useQuery({
    queryKey: ["projects"],
    queryFn: projectsApi.getAll,
  });

  // Compute status options from data if available, otherwise fallback to empty list
  const statusOptions = useMemo(() => {
    const unique = Array.from(new Set((subProjects || []).map((s: any) => s.status).filter(Boolean)));
    return unique; // avoid hardcoded defaults to match DB constraints
  }, [subProjects]);

  // Keep selectedStatus within allowed values
  useEffect(() => {
    if (!editingSubProject && statusOptions.length > 0 && !statusOptions.includes(selectedStatus)) {
      setSelectedStatus(statusOptions[0]);
    }
  }, [statusOptions, editingSubProject]);

  const showStatusSelect = Boolean(editingSubProject?.status) || statusOptions.length > 0;

  // Helper to create sub-project with fallback for project_name/project_id
  const safeCreate = async (payload: any) => {
    console.log("Attempting to create sub-project payload:", payload);
    try {
      return await subProjectsApi.create(payload);
    } catch (err: any) {
      console.error('safeCreate error:', err);
      const message: string = String(err?.message || err || "");
      const lower = message.toLowerCase();
      // If the server reports project_name column missing, try project_id fallback
      if (lower.includes("project_name")) {
        const project = projects?.find((p: any) => p.name === selectedProjectName) as any;
        if (project) {
          const fallback = { ...payload, project_id: project.id };
          console.log("Fallback: server rejects project_name, trying payload:", fallback);
          return await subProjectsApi.create(fallback);
        }
        throw err;
      }
      // If the server reports project_id column missing, try project_name fallback
      if (lower.includes("project_id")) {
        const fallback = { ...payload, project_name: selectedProjectName };
        console.log("Fallback: server rejects project_id, trying payload:", fallback);
        return await subProjectsApi.create(fallback);
      }
      if (lower.includes("sub_projects_status_check") || lower.includes("violates check constraint")) {
        console.error('Status constraint failed for payload:', payload);
        throw new Error(`Invalid status value: ${payload.status}`);
      }
      throw err;
    }
  };

  // Helper to update sub-project with similar fallback logic
  const safeUpdate = async ({ id, data }: { id: number; data: any }) => {
    console.log("Attempting to update sub-project id ->", id, "payload:", data);
    try {
      return await subProjectsApi.update(id, data);
    } catch (err: any) {
      console.error('safeUpdate error:', err);
      const message: string = String(err?.message || err || "");
      const lower = message.toLowerCase();
      if (lower.includes("project_name")) {
        const project = projects?.find((p: any) => p.name === selectedProjectName) as any;
        if (project) {
          const fallbackData = { ...data, project_id: project.id };
          console.log("Fallback update: server rejects project_name, trying payload:", fallbackData);
          return await subProjectsApi.update(id, fallbackData);
        }
        throw err;
      }
      if (lower.includes("project_id")) {
        const fallbackData = { ...data, project_name: selectedProjectName };
        console.log("Fallback update: server rejects project_id, trying payload:", fallbackData);
        return await subProjectsApi.update(id, fallbackData);
      }
      if (lower.includes("sub_projects_status_check") || lower.includes("violates check constraint")) {
        console.error('Status constraint failed for payload:', data);
        throw new Error(`Invalid status value: ${data.status}`);
      }
      throw err;
    }
  };

  const createMutation = useMutation({
    mutationFn: (data: any) => safeCreate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sub_projects"] });
      setIsCreateOpen(false);
      toast({ title: "Sub-project created successfully" });
    },
    onError: (error: any) => {
      console.error('createMutation error:', error);
      const description = error?.message || JSON.stringify(error);
      toast({
        title: "Error creating sub-project",
        description,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => safeUpdate({ id, data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sub_projects"] });
      setEditingSubProject(null);
      toast({ title: "Sub-project updated successfully" });
    },
    onError: (error: any) => {
      console.error('updateMutation error:', error);
      const description = error?.message || JSON.stringify(error);
      toast({
        title: "Error updating sub-project",
        description,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: subProjectsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sub_projects"] });
      setDeleteId(null);
      toast({ title: "Sub-project deleted successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting sub-project",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const selectedProject = projects?.find((p: any) => p.name === selectedProjectName) as any;
    
    const baseData: any = {
      name: String(formData.get("name") || "").trim(),
      description: String(formData.get("description") || "").trim(),
      project_name: selectedProject?.name || selectedProjectName || "",
    };

    // Only include status if DB already has status options or we're editing an existing sub-project
    if (editingSubProject && editingSubProject.status) {
      baseData.status = editingSubProject.status;
    } else if (statusOptions.length > 0) {
      if (statusOptions.includes(selectedStatus)) {
        baseData.status = selectedStatus; // send exact value from DB, do NOT normalize
      } else {
        // If user selected an invalid status for existing DB, show error and stop
        toast({ title: "Invalid status", description: `Status '${selectedStatus}' is not valid for sub-projects`, variant: "destructive" });
        return;
      }
    }

    const data: any = baseData;

    // If editing include id via updateMutation
    if (editingSubProject) {
      console.log("Updating sub-project payload:", { id: editingSubProject.id, data });
      updateMutation.mutate({ id: editingSubProject.id, data });
    } else {
      console.log("Creating sub-project payload:", data);
      createMutation.mutate(data);
    }
  };

  const columns = [
    {
      accessorKey: "id",
      header: "ID",
    },
    {
      accessorKey: "name",
      header: "Name",
    },
    {
      accessorKey: "description",
      header: "Description",
    },
    {
      accessorKey: "project_name",
      header: "Parent Project",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }: any) => (
        <Badge variant={row.original.status === "active" ? "default" : "secondary"}>
          {row.original.status}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }: any) => (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditingSubProject(row.original);
              setSelectedStatus(row.original.status);
              // Determine existing parent project name from either project_name or project_id
              const existingProjectName = (row.original.project_name as string)
                || (projects as any[] | undefined)?.find((p: any) => p.id === row.original.project_id)?.name
                || "";
              setSelectedProjectName(existingProjectName);
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setDeleteId(row.original.id)}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Sub-Projects</h1>
          <p className="text-muted-foreground">Manage project sub-components</p>
        </div>
        <Dialog
          open={isCreateOpen || !!editingSubProject}
          onOpenChange={(open) => {
            setIsCreateOpen(open);
            if (!open) {
              setEditingSubProject(null);
              setSelectedStatus(statusOptions[0] || "");
              setSelectedProjectName("");
            }
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Sub-Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingSubProject ? "Edit Sub-Project" : "Create Sub-Project"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="projectId">Parent Project</Label>
                <Select
                  value={editingSubProject?.project_name || selectedProjectName}
                  onValueChange={(value) => {
                    setSelectedProjectName(value);
                  }}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects?.map((project: any) => (
                      <SelectItem key={project.id} value={project.name}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  key={editingSubProject?.id || "new"}
                  defaultValue={editingSubProject?.name || ""}
                  placeholder="Enter sub-project name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  key={editingSubProject?.id || "new"}
                  defaultValue={editingSubProject?.description || ""}
                  placeholder="Enter description"
                  rows={3}
                />
              </div>
              {showStatusSelect && (
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={editingSubProject?.status || selectedStatus}
                    onValueChange={(value) => setSelectedStatus(value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((status: string) => (
                        <SelectItem key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreateOpen(false);
                    setEditingSubProject(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? "Saving..."
                    : editingSubProject
                    ? "Update"
                    : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border bg-card">
        <DataTable
          columns={columns}
          data={subProjects || []}
          searchKey="name"
          isLoading={isLoading}
        />
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Sub-Project</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
};

export default SubProjects;

