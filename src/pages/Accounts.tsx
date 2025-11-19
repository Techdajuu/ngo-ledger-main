import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Plus, Pencil, Wallet, FileText, TrendingUp, Receipt } from "lucide-react";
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
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { DataTable } from "@/components/DataTable";
import { accountsApi } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";

type AccountType = "Asset" | "Liability" | "Equity" | "Income" | "Expense" | "Contra";

type AccountCategory =
  | "Current Asset"
  | "Non-Current Asset"
  | "Current Liability"
  | "Long-Term Liability"
  | "Donor Income"
  | "Other Income"
  | "Program Expense"
  | "Administrative Expense";

type AccountFormValues = {
  code: string;
  name: string;
  type: AccountType | "";
  category: AccountCategory | "";
  description: string;
};

const typeOptions: AccountType[] = ["Asset", "Liability", "Equity", "Income", "Expense", "Contra"];

const categoryOptions: Record<AccountType, AccountCategory[]> = {
  Asset: ["Current Asset", "Non-Current Asset"],
  Liability: ["Current Liability", "Long-Term Liability"],
  Equity: [],
  Income: ["Donor Income", "Other Income"],
  Expense: ["Program Expense", "Administrative Expense"],
  Contra: [],
};

// Mapping between UI labels and database enum/text values for category.
// Adjust these values if your Supabase CHECK constraint expects different strings.
const CATEGORY_LABEL_TO_DB: Record<AccountCategory, string> = {
  "Current Asset": "current_asset",
  "Non-Current Asset": "non_current_asset",
  "Current Liability": "current_liability",
  "Long-Term Liability": "long_term_liability",
  "Donor Income": "donor_income",
  "Other Income": "other_income",
  "Program Expense": "program_expense",
  "Administrative Expense": "administrative_expense",
};

const CATEGORY_DB_TO_LABEL: Record<string, AccountCategory> = {
  current_asset: "Current Asset",
  non_current_asset: "Non-Current Asset",
  current_liability: "Current Liability",
  long_term_liability: "Long-Term Liability",
  donor_income: "Donor Income",
  other_income: "Other Income",
  program_expense: "Program Expense",
  administrative_expense: "Administrative Expense",
};

export type Account = {
  id: string | number;
  code: string;
  name: string;
  type: string;
  category: string;
  description: string;
};

const Accounts = () => {
  const [open, setOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: accounts, isLoading } = useQuery({
    queryKey: ["accounts"],
    queryFn: accountsApi.getAll,
  });

  const form = useForm<AccountFormValues>({
    defaultValues: {
      code: "",
      name: "",
      type: "",
      category: "",
      description: "",
    },
  });

  const selectedType = form.watch("type") as AccountType | "";

  useEffect(() => {
    if (editingAccount) {
      form.reset({
        code: editingAccount.code,
        name: editingAccount.name,
        type: (editingAccount.type as AccountType) || "",
        category:
          (CATEGORY_DB_TO_LABEL[editingAccount.category] as AccountCategory) || "",
        description: editingAccount.description || "",
      });
    } else {
      form.reset({
        code: "",
        name: "",
        type: "",
        category: "",
        description: "",
      });
    }
  }, [editingAccount, form]);

  const createMutation = useMutation({
    mutationFn: (payload: Omit<Account, "id">) => accountsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setOpen(false);
      toast({ title: "Account created successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating account",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: Omit<Account, "id"> }) =>
      accountsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setEditingAccount(null);
      setOpen(false);
      toast({ title: "Account updated successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating account",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: AccountFormValues) => {
    const trimmedCode = values.code.trim();
    const trimmedName = values.name.trim();

    const list: Account[] = accounts || [];
    const duplicate = list.some((account) => {
      const sameCode = account.code.trim().toLowerCase() === trimmedCode.toLowerCase();
      const isSameRecord = editingAccount && account.id === editingAccount.id;
      return sameCode && !isSameRecord;
    });

    if (duplicate) {
      form.setError("code", {
        type: "manual",
        message: "Code must be unique.",
      });
      return;
    }

    const payload = {
      code: trimmedCode,
      name: trimmedName,
      type: values.type,
      category: values.category
        ? CATEGORY_LABEL_TO_DB[values.category] ?? values.category
        : null,
      description: values.description.trim(),
    };

    if (editingAccount) {
      updateMutation.mutate({ id: editingAccount.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const availableCategories =
    selectedType && categoryOptions[selectedType]?.length
      ? categoryOptions[selectedType]
      : [];

  const sortedAccounts: Account[] = useMemo(() => {
    const list: Account[] = accounts || [];
    return [...list].sort((a, b) => {
      const typeIndexA = typeOptions.indexOf(a.type as AccountType);
      const typeIndexB = typeOptions.indexOf(b.type as AccountType);
      if (typeIndexA !== typeIndexB) return typeIndexA - typeIndexB;
      const categoryLabelA = CATEGORY_DB_TO_LABEL[a.category] ?? a.category ?? "";
      const categoryLabelB = CATEGORY_DB_TO_LABEL[b.category] ?? b.category ?? "";
      const categoryCompare = categoryLabelA.localeCompare(categoryLabelB);
      if (categoryCompare !== 0) return categoryCompare;
      return (a.code || "").localeCompare(b.code || "");
    });
  }, [accounts]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "Asset":
        return <Wallet className="h-4 w-4 text-emerald-500" />;
      case "Liability":
        return <Receipt className="h-4 w-4 text-amber-500" />;
      case "Equity":
        return <TrendingUp className="h-4 w-4 text-indigo-500" />;
      case "Income":
        return <Plus className="h-4 w-4 text-green-500" />;
      case "Expense":
        return <Receipt className="h-4 w-4 text-red-500" />;
      case "Contra":
      default:
        return <FileText className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const columns = [
    {
      accessorKey: "code",
      header: "Code",
    },
    {
      accessorKey: "name",
      header: "Account",
      cell: ({ row }: any) => (
        <div className="flex items-start gap-3">
          <div className="mt-1">{getTypeIcon(row.original.type)}</div>
          <div>
            <div className="font-medium">{row.original.name}</div>
            {row.original.description && (
              <div className="text-xs text-muted-foreground">
                {row.original.description}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }: any) => {
        const raw = row.original.category as string;
        return CATEGORY_DB_TO_LABEL[raw] ?? raw;
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }: any) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setEditingAccount(row.original);
            setOpen(true);
          }}
        >
          <Pencil className="h-4 w-4" />
        </Button>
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
          <h1 className="text-3xl font-bold">Chart of Accounts</h1>
          <p className="text-muted-foreground">
            Manage your chart of accounts. Add, edit, and organize accounts by type and category.
          </p>
        </div>

        <Dialog
          open={open}
          onOpenChange={(openDialog) => {
            setOpen(openDialog);
            if (!openDialog) {
              setEditingAccount(null);
            }
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Account
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingAccount ? "Edit Account" : "Add New Account"}
              </DialogTitle>
              <DialogDescription>
                Fill in the details below to {editingAccount ? "update" : "add"} an account in your chart of accounts.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form
                className="space-y-4"
                onSubmit={form.handleSubmit(onSubmit)}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="code"
                    rules={{ required: "Code is required." }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Code</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. 1001" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="name"
                    rules={{ required: "Name is required." }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Cash at Bank" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="type"
                    rules={{ required: "Type is required." }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <FormControl>
                          <Select
                            value={field.value}
                            onValueChange={(value) => {
                              field.onChange(value as AccountType);
                              form.setValue("category", "");
                            }}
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
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="category"
                    rules={{
                      validate: (value) => {
                        if (!selectedType) return "Select a type first.";
                        const categories = categoryOptions[selectedType] || [];
                        if (categories.length === 0) return true;
                        if (!value) return "Category is required for this type.";
                        return true;
                      },
                    }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <FormControl>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                            disabled={!availableCategories.length}
                          >
                            <SelectTrigger>
                              <SelectValue
                                placeholder={
                                  availableCategories.length
                                    ? "Select category"
                                    : "No categories for this type"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {availableCategories.map((category) => (
                                <SelectItem key={category} value={category}>
                                  {category}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Optional description"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setOpen(false);
                      setEditingAccount(null);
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
                      : editingAccount
                      ? "Update"
                      : "Save"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && !accounts && (
        <div className="flex items-center justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      )}

      {!isLoading && (
        <div className="space-y-4">
          {typeOptions.map((type) => {
            const sectionAccounts = sortedAccounts.filter(
              (account) => account.type === type,
            );

            if (!sectionAccounts.length) return null;

            return (
              <div key={type} className="space-y-2">
                <h2 className="text-lg font-semibold">{type}</h2>
                <div className="rounded-lg border bg-card">
                  <DataTable
                    columns={columns}
                    data={sectionAccounts}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

export default Accounts;


