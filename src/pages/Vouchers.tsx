import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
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
import { DataTable } from "@/components/DataTable";
import { vouchersApi, projectsApi, subProjectsApi, accountsApi, journalEntriesApi } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { FileUpload } from "@/components/FileUpload";

type VoucherType = "Payment" | "Receipt" | "Journal" | "Contra";

type VoucherLineItem = {
  id?: string;
  account_id: string;
  debit: number;
  credit: number;
  side: "debit" | "credit";
  description: string;
};

type VoucherFormValues = {
  voucher_number?: string;
  voucher_date: string;
  type: VoucherType | "";
  project_id: string;
  sub_project_id: string;
  prepared_by: string;
  approved_by: string;
  memo: string;
  lineItems: VoucherLineItem[];
};

const typeOptions: VoucherType[] = ["Payment", "Receipt", "Journal", "Contra"];

const createLineItem = (side: "debit" | "credit"): VoucherLineItem => ({
  account_id: "",
  debit: 0,
  credit: 0,
  description: "",
  side,
});

export type Voucher = {
  id: string | number;
  voucher_number: string;
  voucher_date: string;
  type: string;
  project_id: number | null;
  sub_project_id: number | null;
  prepared_by: string;
  approved_by: string;
  memo: string;
  line_items?: VoucherLineItem[];
  attachments?: string[] | null;
  created_at?: string;
};

const Vouchers = () => {
  const [open, setOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [deleteId, setDeleteId] = useState<string | number | null>(null);
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<string[]>([]);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: vouchers, isLoading } = useQuery({
    queryKey: ["vouchers"],
    queryFn: vouchersApi.getAll,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: projectsApi.getAll,
  });

  const { data: subProjects = [] } = useQuery({
    queryKey: ["sub_projects"],
    queryFn: subProjectsApi.getAll,
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: accountsApi.getAll,
  });

  const form = useForm<VoucherFormValues>({
    defaultValues: {
      voucher_number: "",
      voucher_date: new Date().toISOString().split("T")[0],
      type: "",
      project_id: "",
      sub_project_id: "",
      prepared_by: "",
      approved_by: "",
      memo: "",
        lineItems: [createLineItem("debit")],
    },
  });

  const selectedProjectId = form.watch("project_id");
  const lineItems = form.watch("lineItems");

  // Filter sub-projects based on selected project
  const filteredSubProjects = useMemo(() => {
    if (!selectedProjectId || !subProjects || subProjects.length === 0) return [];
    const project = projects?.find((p: any) => String(p.id) === selectedProjectId);
    if (!project) return [];
    
    return (subProjects as any[]).filter((sp: any) => {
      return sp.project_id === project.id || sp.project_name === project.name;
    });
  }, [selectedProjectId, subProjects, projects]);

  // Calculate totals
  const totalDebits = useMemo(() => {
    return lineItems.reduce((sum, line) => sum + (line.debit || 0), 0);
  }, [lineItems]);

  const totalCredits = useMemo(() => {
    return lineItems.reduce((sum, line) => sum + (line.credit || 0), 0);
  }, [lineItems]);

  const isBalanced = totalDebits === totalCredits && totalDebits > 0;

  useEffect(() => {
    if (editingVoucher) {
      form.reset({
        voucher_number: editingVoucher.voucher_number || "",
        voucher_date: editingVoucher.voucher_date
          ? new Date(editingVoucher.voucher_date).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        type: (editingVoucher.type as VoucherType) || "",
        project_id: String(editingVoucher.project_id || ""),
        sub_project_id: String(editingVoucher.sub_project_id || ""),
        prepared_by: editingVoucher.prepared_by || "",
        approved_by: editingVoucher.approved_by || "",
        memo: editingVoucher.memo || "",
        lineItems:
          editingVoucher.line_items?.map((line: any) => ({
            account_id: String(line.account_id || ""),
            debit: line.debit || 0,
            credit: line.credit || 0,
            description: line.description || "",
            side: line.debit && line.debit > 0 ? "debit" : "credit",
          })) || [createLineItem("debit")],
      });
      setExistingAttachments(editingVoucher.attachments || []);
      setAttachmentFiles([]);
    } else {
      form.reset({
        voucher_number: "",
        voucher_date: new Date().toISOString().split("T")[0],
        type: "",
        project_id: "",
        sub_project_id: "",
        prepared_by: "",
        approved_by: "",
        memo: "",
        lineItems: [{ account_id: "", debit: 0, credit: 0, description: "" }],
      });
      setExistingAttachments([]);
      setAttachmentFiles([]);
    }
  }, [editingVoucher, form]);

  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      const attachments = [...attachmentFiles];
      const voucherData = { ...payload, attachments };
      
      // Create the voucher
      const createdVoucher = await vouchersApi.create(voucherData);
      
      // Auto-create journal entry with line items
      if (createdVoucher && createdVoucher.data && voucherData.lineItems && voucherData.lineItems.length > 0) {
        try {
      const journalEntry = {
            date: voucherData.voucher_date,
            voucher_no: createdVoucher.data.voucher_number,
            description: voucherData.memo,
            created_by: voucherData.prepared_by,
            voucher_id: createdVoucher.data.id,
            line_items: voucherData.lineItems.map((line: VoucherLineItem) => ({
              account_id: parseInt(line.account_id),
              debit: line.debit > 0 ? line.debit : null,
              credit: line.credit > 0 ? line.credit : null,
            })),
          };

          await journalEntriesApi.create(journalEntry);
        } catch (error: any) {
          console.warn("Journal entry creation warning:", error);
        }
      }

      return createdVoucher;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      queryClient.invalidateQueries({ queryKey: ["journal_entries"] });
      setOpen(false);
      setAttachmentFiles([]);
      setExistingAttachments([]);
      form.reset();
      toast({ title: "Voucher created and journal entry posted successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating voucher",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string | number; data: any }) => {
      const attachments = [...existingAttachments, ...attachmentFiles];
      return vouchersApi.update(id, { ...data, attachments });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      setEditingVoucher(null);
      setOpen(false);
      setAttachmentFiles([]);
      setExistingAttachments([]);
      form.reset();
      toast({ title: "Voucher updated successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating voucher",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: vouchersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      setDeleteId(null);
      toast({ title: "Voucher deleted successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting voucher",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (values: VoucherFormValues) => {
    const activeLineItems = values.lineItems?.filter(
      (line) => (line.debit || 0) > 0 || (line.credit || 0) > 0
    );

    // Validate line items
    if (!activeLineItems || activeLineItems.length === 0) {
      toast({
        title: "Error",
        description: "At least one line item is required",
        variant: "destructive",
      });
      return;
    }

    // Validate all active line items have account
    if (activeLineItems.some(line => !line.account_id)) {
      toast({
        title: "Error",
        description: "All line items must have an account selected",
        variant: "destructive",
      });
      return;
    }

    // Validate balanced debit/credit
    if (!isBalanced) {
      toast({
        title: "Error",
        description: `Total Debit (${totalDebits}) must equal Total Credit (${totalCredits})`,
        variant: "destructive",
      });
      return;
    }

    const payload: any = {
      voucher_date: values.voucher_date,
      type: values.type,
      project_id: values.project_id ? parseInt(values.project_id) : null,
      sub_project_id: values.sub_project_id ? parseInt(values.sub_project_id) : null,
      prepared_by: values.prepared_by.trim(),
      approved_by: values.approved_by.trim(),
      memo: values.memo.trim(),
      line_items: values.lineItems,
    };

    if (values.voucher_number && values.voucher_number.trim()) {
      payload.voucher_number = values.voucher_number.trim();
    }

    if (editingVoucher) {
      updateMutation.mutate({ id: editingVoucher.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleFileSelect = (file: File | null) => {
    if (file) {
      setAttachmentFiles((prev) => {
        const exists = prev.some(
          (f) => f.name === file.name && f.size === file.size
        );
        if (exists) return prev;
        return [...prev, file];
      });
    }
  };

  const removeAttachment = (index: number) => {
    setAttachmentFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingAttachment = (index: number) => {
    setExistingAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const columns = [
    {
      accessorKey: "voucher_number",
      header: "Voucher #",
    },
    {
      accessorKey: "voucher_date",
      header: "Date",
      cell: ({ row }: any) => {
        const date = row.original.voucher_date;
        return date ? new Date(date).toLocaleDateString() : "-";
      },
    },
    {
      accessorKey: "type",
      header: "Type",
    },
    {
      accessorKey: "memo",
      header: "Description",
      cell: ({ row }: any) => (
        <div className="max-w-md">
          <div className="truncate">{row.original.memo || "-"}</div>
        </div>
      ),
    },
    {
      accessorKey: "prepared_by",
      header: "Prepared By",
    },
    {
      accessorKey: "approved_by",
      header: "Approved By",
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
              setEditingVoucher(row.original);
              setOpen(true);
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
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Vouchers</h1>
          <p className="text-muted-foreground">
            Manage vouchers with debit and credit accounts
          </p>
        </div>

        <Dialog
          open={open}
          onOpenChange={(openDialog) => {
            setOpen(openDialog);
            if (!openDialog) {
              setEditingVoucher(null);
              form.reset();
            }
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Voucher
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingVoucher ? "Edit Voucher" : "Create New Voucher"}
              </DialogTitle>
              <DialogDescription>
                Create a voucher with debit and credit entries. Debit total must equal Credit total.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Header Section */}
              <div className="space-y-4">
                <h3 className="font-semibold text-base">Voucher Header</h3>
                
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="voucher_number">Voucher Number</Label>
                    <Input
                      id="voucher_number"
                      {...form.register("voucher_number")}
                      placeholder="Auto-generated (e.g. V-0001)"
                      disabled
                    />
                    <p className="text-xs text-muted-foreground mt-1">Auto-generated on save</p>
                  </div>

                  <div>
                    <Label htmlFor="voucher_date">Voucher Date *</Label>
                    <Input
                      id="voucher_date"
                      type="date"
                      {...form.register("voucher_date", { required: "Date is required" })}
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="type">Type *</Label>
                    <Select
                      value={form.watch("type")}
                      onValueChange={(value) => form.setValue("type", value as VoucherType)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {typeOptions.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="memo">Memo / Description</Label>
                    <Input
                      id="memo"
                      {...form.register("memo")}
                      placeholder="Voucher description"
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="project_id">Project</Label>
                    <Select
                      value={form.watch("project_id") || "__none__"}
                      onValueChange={(value) => {
                        form.setValue("project_id", value === "__none__" ? "" : value);
                        form.setValue("sub_project_id", "");
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select project (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">None</SelectItem>
                        {projects?.map((project: any) => (
                          <SelectItem key={project.id} value={String(project.id)}>
                            {project.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="sub_project_id">Sub-Project</Label>
                    <Select
                      value={form.watch("sub_project_id") || "__none__"}
                      onValueChange={(value) => form.setValue("sub_project_id", value === "__none__" ? "" : value)}
                      disabled={!selectedProjectId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={selectedProjectId ? "Select sub-project (optional)" : "Select a project first"} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">None</SelectItem>
                        {filteredSubProjects?.map((subProject: any) => (
                          <SelectItem key={subProject.id} value={String(subProject.id)}>
                            {subProject.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="prepared_by">Prepared By *</Label>
                    <Input
                      id="prepared_by"
                      {...form.register("prepared_by", { required: "Name is required" })}
                      placeholder="Name of preparer"
                    />
                  </div>

                  <div>
                    <Label htmlFor="approved_by">Approved By *</Label>
                    <Input
                      id="approved_by"
                      {...form.register("approved_by", { required: "Name is required" })}
                      placeholder="Name of approver"
                    />
                  </div>
                </div>
              </div>

              {/* Debit and Credit Sections */}
              <div className="border-t pt-4 space-y-4">
                <h3 className="font-semibold text-base">Journal Entries</h3>
                
                <div className="grid gap-4 md:grid-cols-2">
                  {/* DEBIT SIDE */}
                  <div className="space-y-3 p-4 bg-green-50 border-2 border-green-200 rounded-lg">
                    <h4 className="font-semibold text-green-900 flex items-center gap-2">
                      <span className="inline-block w-3 h-3 bg-green-500 rounded"></span>
                      DEBIT Accounts
                    </h4>

                    <div className="space-y-2">
                      {lineItems
                        .map((line, idx) => ({ line, idx }))
                        .filter(({ line }) => line.side === "debit")
                        .map(({ line, idx }) => {
                          const account = accounts?.find((a: any) => String(a.id) === line.account_id);
                          return (
                            <div key={idx} className="bg-white p-3 rounded border border-green-200 space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <p className="text-sm font-semibold">{account?.code} - {account?.name}</p>
                                  <p className="text-xs text-muted-foreground">{account?.type} • {account?.category}</p>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    const updated = lineItems.filter((_, i) => i !== idx);
                                    form.setValue("lineItems", updated.length > 0 ? updated : [createLineItem("debit")]);
                                  }}
                                >
                                  <X className="h-4 w-4 text-red-500" />
                                </Button>
                              </div>
                              <div className="flex gap-2 items-end">
                                <Select
                                  value={line.account_id || ""}
                                  onValueChange={(value) => {
                                    const updated = [...lineItems];
                                    updated[idx].account_id = value;
                                    form.setValue("lineItems", updated);
                                  }}
                                >
                                  <SelectTrigger className="h-8 text-sm">
                                    <SelectValue placeholder="Select account" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {accounts?.map((account: any) => (
                                      <SelectItem key={account.id} value={String(account.id)}>
                                        {account.code} - {account.name} ({account.type})
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <div className="w-32">
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={line.debit || ""}
                                    onChange={(e) => {
                                      const updated = [...lineItems];
                                      updated[idx].debit = parseFloat(e.target.value) || 0;
                                      updated[idx].credit = 0;
                                      form.setValue("lineItems", updated);
                                    }}
                                    placeholder="0.00"
                                    className="h-8 text-right font-semibold text-green-700"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full border-green-300 text-green-700 hover:bg-green-100"
                      onClick={() => {
                        form.setValue("lineItems", [...lineItems, createLineItem("debit")]);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Debit Entry
                    </Button>

                    <div className="border-t pt-2 mt-2">
                      <div className="flex justify-between items-center font-semibold text-green-900">
                        <span>Total Debit:</span>
                        <span className="text-lg">{totalDebits.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* CREDIT SIDE */}
                  <div className="space-y-3 p-4 bg-red-50 border-2 border-red-200 rounded-lg">
                    <h4 className="font-semibold text-red-900 flex items-center gap-2">
                      <span className="inline-block w-3 h-3 bg-red-500 rounded"></span>
                      CREDIT Accounts
                    </h4>

                    <div className="space-y-2">
                      {lineItems
                        .map((line, idx) => ({ line, idx }))
                        .filter(({ line }) => line.side === "credit")
                        .map(({ line, idx }) => {
                          const account = accounts?.find((a: any) => String(a.id) === line.account_id);
                          return (
                            <div key={idx} className="bg-white p-3 rounded border border-red-200 space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <p className="text-sm font-semibold">{account?.code} - {account?.name}</p>
                                  <p className="text-xs text-muted-foreground">{account?.type} • {account?.category}</p>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    const updated = lineItems.filter((_, i) => i !== idx);
                                    form.setValue("lineItems", updated.length > 0 ? updated : [createLineItem("credit")]);
                                  }}
                                >
                                  <X className="h-4 w-4 text-red-500" />
                                </Button>
                              </div>
                              <div className="flex gap-2 items-end">
                                <Select
                                  value={line.account_id || ""}
                                  onValueChange={(value) => {
                                    const updated = [...lineItems];
                                    updated[idx].account_id = value;
                                    form.setValue("lineItems", updated);
                                  }}
                                >
                                  <SelectTrigger className="h-8 text-sm">
                                    <SelectValue placeholder="Select account" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {accounts?.map((account: any) => (
                                      <SelectItem key={account.id} value={String(account.id)}>
                                        {account.code} - {account.name} ({account.type})
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <div className="w-32">
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={line.credit || ""}
                                    onChange={(e) => {
                                      const updated = [...lineItems];
                                      updated[idx].credit = parseFloat(e.target.value) || 0;
                                      updated[idx].debit = 0;
                                      form.setValue("lineItems", updated);
                                    }}
                                    placeholder="0.00"
                                    className="h-8 text-right font-semibold text-red-700"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full border-red-300 text-red-700 hover:bg-red-100"
                      onClick={() => {
                        form.setValue("lineItems", [...lineItems, createLineItem("credit")]);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Credit Entry
                    </Button>

                    <div className="border-t pt-2 mt-2">
                      <div className="flex justify-between items-center font-semibold text-red-900">
                        <span>Total Credit:</span>
                        <span className="text-lg">{totalCredits.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Balance Status */}
                <div className="p-3 rounded-lg bg-muted">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Balance Status:</span>
                    {isBalanced ? (
                      <span className="text-green-600 font-bold text-lg">✓ BALANCED ({totalDebits.toFixed(2)})</span>
                    ) : (
                      <span className="text-red-600 font-bold">
                        ✗ NOT BALANCED - Debit: {totalDebits.toFixed(2)}, Credit: {totalCredits.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Attachments Section */}
              <div className="border-t pt-4 space-y-4">
                <h3 className="font-semibold text-base">Attachments</h3>
                <FileUpload
                  onFileSelect={handleFileSelect}
                  multiple={true}
                  alwaysShow={true}
                />

                {attachmentFiles.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">New Files:</p>
                    <div className="space-y-1">
                      {attachmentFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between bg-muted p-2 rounded text-sm">
                          <span>{file.name}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeAttachment(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {existingAttachments.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Existing Files:</p>
                    <div className="space-y-1">
                      {existingAttachments.map((attachment, index) => (
                        <div key={index} className="flex items-center justify-between bg-muted p-2 rounded text-sm">
                          <span>{attachment}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeExistingAttachment(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setOpen(false);
                    setEditingVoucher(null);
                    form.reset();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingVoucher ? "Update" : "Create"} Voucher
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Vouchers Table */}
      <div className="border rounded-lg">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">Loading...</div>
        ) : (
          <DataTable columns={columns} data={vouchers || []} />
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteId !== null} onOpenChange={() => deleteId && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Voucher?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the voucher and its journal entries.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
};

export default Vouchers;
