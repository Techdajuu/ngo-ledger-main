import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/DataTable";
import { Button } from "@/components/ui/button";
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
import { fundingApi, donorsApi, projectsApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const Funding = () => {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingFunding, setEditingFunding] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: funding, isLoading } = useQuery({
    queryKey: ["funding"],
    queryFn: fundingApi.getAll,
  });

  const { data: donors } = useQuery({
    queryKey: ["donors"],
    queryFn: donorsApi.getAll,
  });

  const { data: projects } = useQuery({
    queryKey: ["projects"],
    queryFn: projectsApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: fundingApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["funding"] });
      setIsCreateOpen(false);
      toast({ title: "Funding added successfully" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      fundingApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["funding"] });
      setEditingFunding(null);
      toast({ title: "Funding updated successfully" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: fundingApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["funding"] });
      setDeleteId(null);
      toast({ title: "Funding deleted successfully" });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      donorId: formData.get("donorId"),
      projectId: formData.get("projectId"),
      amount: Number(formData.get("amount")),
      date: formData.get("date"),
      purpose: formData.get("purpose"),
      notes: formData.get("notes"),
    };

    if (editingFunding) {
      updateMutation.mutate({ id: editingFunding.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const columns = [
    {
      accessorKey: "donorName",
      header: "Donor",
    },
    {
      accessorKey: "projectName",
      header: "Project",
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }: any) => `NPR ${row.original.amount?.toLocaleString()}`,
    },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }: any) =>
        new Date(row.original.date).toLocaleDateString(),
    },
    {
      accessorKey: "purpose",
      header: "Purpose",
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }: any) => (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setEditingFunding(row.original)}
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
          <h1 className="text-3xl font-bold">Funding</h1>
          <p className="text-muted-foreground">
            Manage project funding and grants
          </p>
        </div>
        <Dialog
          open={isCreateOpen || !!editingFunding}
          onOpenChange={(open) => {
            setIsCreateOpen(open);
            if (!open) setEditingFunding(null);
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Funding
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingFunding ? "Edit Funding" : "Add Funding"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="donorId">Donor</Label>
                <Select
                  name="donorId"
                  defaultValue={editingFunding?.donorId}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select donor" />
                  </SelectTrigger>
                  <SelectContent>
                    {donors?.map((donor: any) => (
                      <SelectItem key={donor.id} value={donor.id}>
                        {donor.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="projectId">Project</Label>
                <Select
                  name="projectId"
                  defaultValue={editingFunding?.projectId}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects?.map((project: any) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="amount">Amount (NPR)</Label>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  defaultValue={editingFunding?.amount}
                  required
                />
              </div>
              <div>
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  name="date"
                  type="date"
                  defaultValue={editingFunding?.date}
                  required
                />
              </div>
              <div>
                <Label htmlFor="purpose">Purpose</Label>
                <Input
                  id="purpose"
                  name="purpose"
                  defaultValue={editingFunding?.purpose}
                  required
                />
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  defaultValue={editingFunding?.notes}
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreateOpen(false);
                    setEditingFunding(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingFunding ? "Update" : "Add"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        columns={columns}
        data={funding || []}
        searchKey="donorName"
        isLoading={isLoading}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Funding</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
};

export default Funding;
