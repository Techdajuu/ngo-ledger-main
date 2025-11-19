import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { useToast } from "@/hooks/use-toast";
import { DataTable } from "@/components/DataTable";
import { journalEntriesApi, vouchersApi, accountsApi } from "@/lib/supabase";

type JournalHeader = {
  id: string | number;
  date: string;
  voucher_no: string;
  description: string;
  created_by: string;
  voucher_id?: number;
};

type JournalLine = {
  id: string | number;
  journal_id: string | number;
  account_id: number;
  account_code?: string;
  account_name?: string;
  debit: number | null;
  credit: number | null;
};

type JournalFormValues = {
  voucher_id: string;
  description: string;
  created_by: string;
};

const Journal = () => {
  const [open, setOpen] = useState(false);
  const [viewingEntry, setViewingEntry] = useState<JournalHeader | null>(null);
  const [viewingLines, setViewingLines] = useState<JournalLine[]>([]);
  const [expandedEntryId, setExpandedEntryId] = useState<string | number | null>(null);
  const [deleteId, setDeleteId] = useState<string | number | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: journalEntries = [], isLoading } = useQuery({
    queryKey: ["journal_entries"],
    queryFn: journalEntriesApi.getAll,
  });

  const { data: vouchers = [] } = useQuery({
    queryKey: ["vouchers"],
    queryFn: vouchersApi.getAll,
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: accountsApi.getAll,
  });

  const form = useForm<JournalFormValues>({
    defaultValues: {
      voucher_id: "",
      description: "",
      created_by: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: journalEntriesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal_entries"] });
      setOpen(false);
      form.reset();
      toast({ title: "Journal entry created successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating journal entry",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: journalEntriesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal_entries"] });
      setDeleteId(null);
      toast({ title: "Journal entry deleted successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting journal entry",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: JournalFormValues) => {
    if (!values.voucher_id) {
      toast({
        title: "Error",
        description: "Please select a voucher",
        variant: "destructive",
      });
      return;
    }

    const selectedVoucher = (vouchers as any[]).find(
      (v: any) => String(v.id) === values.voucher_id
    );

    const payload = {
      date: selectedVoucher?.voucher_date || new Date().toISOString().split("T")[0],
      voucher_no: selectedVoucher?.voucher_number || "",
      description: values.description.trim(),
      created_by: values.created_by.trim(),
      voucher_id: parseInt(values.voucher_id),
    };

    createMutation.mutate(payload);
  };

  // Group journal lines by journal entry
  const journalEntriesWithLines = useMemo(() => {
    return (journalEntries as any[]).map((entry: any) => {
      const lines = (entry.journal_lines || []).map((line: any) => {
        const account = (accounts as any[]).find((a: any) => a.id === line.account_id);
        return {
          ...line,
          account_code: account?.code,
          account_name: account?.name,
        };
      });

      return {
        ...entry,
        journal_lines: lines,
        totalDebit: lines.reduce((sum: number, line: any) => sum + (line.debit || 0), 0),
        totalCredit: lines.reduce((sum: number, line: any) => sum + (line.credit || 0), 0),
      };
    });
  }, [journalEntries, accounts]);

  const columns = [
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }: any) => {
        const date = row.original.date;
        return date ? new Date(date).toLocaleDateString() : "-";
      },
    },
    {
      accessorKey: "voucher_no",
      header: "Voucher #",
      cell: ({ row }: any) => (
        <button
          onClick={() => setViewingEntry(row.original)}
          className="text-primary hover:underline font-medium"
        >
          {row.original.voucher_no}
        </button>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }: any) => (
        <div className="max-w-md">
          <div className="truncate">{row.original.description || "-"}</div>
        </div>
      ),
    },
    {
      id: "totals",
      header: "Debit / Credit",
      cell: ({ row }: any) => (
        <div className="text-sm">
          <div className="text-green-600 font-medium">D: NPR {Number(row.original.totalDebit || 0).toFixed(2)}</div>
          <div className="text-red-600 font-medium">C: NPR {Number(row.original.totalCredit || 0).toFixed(2)}</div>
        </div>
      ),
    },
    {
      accessorKey: "created_by",
      header: "Created By",
    },
    {
      id: "expand",
      header: "",
      cell: ({ row }: any) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            setExpandedEntryId(
              expandedEntryId === row.original.id ? null : row.original.id
            )
          }
        >
          {expandedEntryId === row.original.id ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </Button>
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
            onClick={() => setViewingEntry(row.original)}
          >
            <Eye className="h-4 w-4" />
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
          <h1 className="text-3xl font-bold">Journal</h1>
          <p className="text-muted-foreground">
            View and manage journal entries organized by vouchers.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Journal Entry
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Journal Entry from Voucher</DialogTitle>
              <DialogDescription>
                Select a voucher to create its corresponding journal entry.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="voucher_id">Voucher *</Label>
                <Select
                  value={form.watch("voucher_id")}
                  onValueChange={(value) => form.setValue("voucher_id", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a voucher" />
                  </SelectTrigger>
                  <SelectContent>
                    {(vouchers as any[])?.map((voucher: any) => (
                      <SelectItem key={voucher.id} value={String(voucher.id)}>
                        {voucher.voucher_number} - {new Date(voucher.voucher_date).toLocaleDateString()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...form.register("description")}
                  placeholder="Journal entry description"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="created_by">Created By *</Label>
                <Input
                  id="created_by"
                  {...form.register("created_by", {
                    required: "Created by is required",
                  })}
                  placeholder="Your name"
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium">Date</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Voucher #</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Description</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Debit / Credit</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Created By</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    Loading...
                  </td>
                </tr>
              ) : journalEntriesWithLines.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    No journal entries
                  </td>
                </tr>
              ) : (
                journalEntriesWithLines.map((entry: any) => (
                  <tbody key={entry.id}>
                    {/* Header Row */}
                    <tr className="border-b hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3 text-sm">
                        {new Date(entry.date).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <button
                          onClick={() => setViewingEntry(entry)}
                          className="text-primary hover:underline font-medium"
                        >
                          {entry.voucher_no}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-sm">{entry.description}</td>
                      <td className="px-4 py-3 text-sm">
                        <div className="text-green-600 font-medium">D: NPR {Number(entry.totalDebit).toFixed(2)}</div>
                        <div className="text-red-600 font-medium">C: NPR {Number(entry.totalCredit).toFixed(2)}</div>
                      </td>
                      <td className="px-4 py-3 text-sm">{entry.created_by}</td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setExpandedEntryId(
                                expandedEntryId === entry.id ? null : entry.id
                              )
                            }
                          >
                            {expandedEntryId === entry.id ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setViewingEntry(entry)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteId(entry.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded Lines Rows */}
                    {expandedEntryId === entry.id && entry.journal_lines && (
                      entry.journal_lines.map((line: any, idx: number) => (
                        <tr key={`${entry.id}-${idx}`} className="border-b bg-muted/30">
                          <td colSpan={2} className="px-8 py-2 text-xs text-muted-foreground">
                            {line.account_code} - {line.account_name}
                          </td>
                          <td className="px-4 py-2 text-xs text-muted-foreground">
                            Line {idx + 1}
                          </td>
                          <td className="px-4 py-2 text-xs">
                            {line.debit ? (
                              <span className="text-green-600 font-medium">
                                D: NPR {Number(line.debit).toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-red-600 font-medium">
                                C: NPR {Number(line.credit || 0).toFixed(2)}
                              </span>
                            )}
                          </td>
                          <td colSpan={2} />
                        </tr>
                      ))
                    )}
                  </tbody>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Journal Entry Detail Dialog */}
      <Dialog open={!!viewingEntry} onOpenChange={() => setViewingEntry(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Journal Entry Details</DialogTitle>
            <DialogDescription>
              {viewingEntry?.voucher_no} - {viewingEntry?.date && new Date(viewingEntry.date).toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>

          {viewingEntry && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Voucher #</p>
                  <p className="font-medium text-lg">{viewingEntry.voucher_no}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium text-lg">
                    {viewingEntry.date && new Date(viewingEntry.date).toLocaleDateString()}
                  </p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="font-medium">{viewingEntry.description || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Created By</p>
                  <p className="font-medium">{viewingEntry.created_by}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold">Journal Lines</h3>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted border-b">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium">Account</th>
                        <th className="px-4 py-2 text-right font-medium">Debit</th>
                        <th className="px-4 py-2 text-right font-medium">Credit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(viewingEntry as any).journal_lines?.map((line: any, idx: number) => (
                        <tr key={idx} className="border-b">
                          <td className="px-4 py-2">
                            {line.account_code} - {line.account_name}
                          </td>
                          <td className="px-4 py-2 text-right font-medium text-green-600">
                            {line.debit ? `NPR ${Number(line.debit).toFixed(2)}` : "-"}
                          </td>
                          <td className="px-4 py-2 text-right font-medium text-red-600">
                            {line.credit ? `NPR ${Number(line.credit).toFixed(2)}` : "-"}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-muted border-t-2 border-b font-semibold">
                        <td className="px-4 py-2">Total</td>
                        <td className="px-4 py-2 text-right text-green-600">
                          NPR {Number((viewingEntry as any).journal_lines?.reduce((sum: number, line: any) => sum + (line.debit || 0), 0) || 0).toFixed(2)}
                        </td>
                        <td className="px-4 py-2 text-right text-red-600">
                          NPR {Number((viewingEntry as any).journal_lines?.reduce((sum: number, line: any) => sum + (line.credit || 0), 0) || 0).toFixed(2)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingEntry(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Journal Entry</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this journal entry? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deleteId!)}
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

export default Journal;
