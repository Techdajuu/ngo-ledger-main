import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Download, Filter, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { DataTable } from "@/components/DataTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ledgerApi, accountsApi } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";

type LedgerEntry = {
  transaction_date: string;
  voucher_no: string;
  description: string;
  debit: number | null;
  credit: number | null;
  running_balance: number;
  created_by: string;
};

const Ledger = () => {
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [fromDate, setFromDate] = useState(() => {
    const date = new Date();
    date.setFullYear(date.getFullYear(), 0, 1); // First day of year
    return date.toISOString().split("T")[0];
  });
  const [toDate, setToDate] = useState(new Date().toISOString().split("T")[0]);
  const { toast } = useToast();

  // Fetch all accounts
  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: accountsApi.getAll,
  });

  // Fetch ledger data for selected account
  const { data: ledgerData, isLoading: ledgerLoading } = useQuery({
    queryKey: ["ledger", selectedAccountId, fromDate, toDate],
    queryFn: async () => {
      if (!selectedAccountId) return [];
      return ledgerApi.getAccountLedger(
        parseInt(selectedAccountId),
        fromDate,
        toDate
      ).then(result => result.data || []);
    },
    enabled: !!selectedAccountId,
  });

  // Fetch trial balance for overview
  const { data: trialBalance, isLoading: trialBalanceLoading } = useQuery({
    queryKey: ["trial-balance", toDate],
    queryFn: async () => {
      return ledgerApi.getTrialBalance(toDate).then(result => result.data || []);
    },
  });

  const selectedAccount = accounts.find((a: any) => String(a.id) === selectedAccountId);

  // Calculate summary for selected account
  const summary = useMemo(() => {
    if (!ledgerData || ledgerData.length === 0) {
      return {
        totalDebit: 0,
        totalCredit: 0,
        balance: 0,
        transactions: 0,
      };
    }

    const transactions = ledgerData as LedgerEntry[];
    const totalDebit = transactions.reduce((sum, t) => sum + (t.debit || 0), 0);
    const totalCredit = transactions.reduce((sum, t) => sum + (t.credit || 0), 0);
    const balance = totalDebit - totalCredit;

    return {
      totalDebit,
      totalCredit,
      balance,
      transactions: transactions.length,
    };
  }, [ledgerData]);

  // Trial balance summary
  const trialBalanceSummary = useMemo(() => {
    if (!trialBalance || trialBalance.length === 0) {
      return { totalDebit: 0, totalCredit: 0 };
    }

    const totalDebit = trialBalance.reduce((sum: number, a: any) => sum + (a.debit_balance || 0), 0);
    const totalCredit = trialBalance.reduce((sum: number, a: any) => sum + (a.credit_balance || 0), 0);

    return { totalDebit, totalCredit };
  }, [trialBalance]);

  const columns = [
    {
      accessorKey: "transaction_date",
      header: "Date",
      cell: ({ row }: any) => {
        const date = row.original.transaction_date;
        return date ? new Date(date).toLocaleDateString() : "-";
      },
    },
    {
      accessorKey: "voucher_no",
      header: "Voucher #",
      cell: ({ row }: any) => row.original.voucher_no || "-",
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }: any) => (
        <div className="max-w-xs truncate">{row.original.description || "-"}</div>
      ),
    },
    {
      accessorKey: "debit",
      header: "Debit",
      cell: ({ row }: any) => (
        <div className="text-right font-medium">
          {row.original.debit ? row.original.debit.toFixed(2) : "-"}
        </div>
      ),
    },
    {
      accessorKey: "credit",
      header: "Credit",
      cell: ({ row }: any) => (
        <div className="text-right font-medium">
          {row.original.credit ? row.original.credit.toFixed(2) : "-"}
        </div>
      ),
    },
    {
      accessorKey: "running_balance",
      header: "Balance",
      cell: ({ row }: any) => (
        <div className={`text-right font-semibold ${
          row.original.running_balance >= 0 ? "text-green-600" : "text-red-600"
        }`}>
          {row.original.running_balance.toFixed(2)}
        </div>
      ),
    },
    {
      accessorKey: "created_by",
      header: "Posted By",
      cell: ({ row }: any) => row.original.created_by || "-",
    },
  ];

  const trialBalanceColumns = [
    {
      accessorKey: "account_code",
      header: "Code",
    },
    {
      accessorKey: "account_name",
      header: "Account Name",
    },
    {
      accessorKey: "account_type",
      header: "Type",
    },
    {
      accessorKey: "account_category",
      header: "Category",
    },
    {
      accessorKey: "debit_balance",
      header: "Debit Balance",
      cell: ({ row }: any) => (
        <div className="text-right">
          {(row.original.debit_balance || 0).toFixed(2)}
        </div>
      ),
    },
    {
      accessorKey: "credit_balance",
      header: "Credit Balance",
      cell: ({ row }: any) => (
        <div className="text-right">
          {(row.original.credit_balance || 0).toFixed(2)}
        </div>
      ),
    },
    {
      accessorKey: "net_balance",
      header: "Net Balance",
      cell: ({ row }: any) => (
        <div className={`text-right font-semibold ${
          row.original.net_balance >= 0 ? "text-green-600" : "text-red-600"
        }`}>
          {(row.original.net_balance || 0).toFixed(2)}
        </div>
      ),
    },
  ];

  const downloadCSV = () => {
    if (!ledgerData || ledgerData.length === 0) {
      toast({
        title: "No data",
        description: "Please select an account first",
        variant: "destructive",
      });
      return;
    }

    const headers = ["Date", "Voucher #", "Description", "Debit", "Credit", "Balance", "Posted By"];
    const rows = (ledgerData as LedgerEntry[]).map(row => [
      new Date(row.transaction_date).toLocaleDateString(),
      row.voucher_no || "",
      row.description || "",
      row.debit ? row.debit.toFixed(2) : "",
      row.credit ? row.credit.toFixed(2) : "",
      row.running_balance.toFixed(2),
      row.created_by || "",
    ]);

    const csv = [
      `Ledger Report - ${selectedAccount?.code} ${selectedAccount?.name}`,
      `Period: ${new Date(fromDate).toLocaleDateString()} to ${new Date(toDate).toLocaleDateString()}`,
      "",
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(",")),
      "",
      `Total Debit: ${summary.totalDebit.toFixed(2)}`,
      `Total Credit: ${summary.totalCredit.toFixed(2)}`,
      `Balance: ${summary.balance.toFixed(2)}`,
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledger-${selectedAccount?.code}-${toDate}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);

    toast({
      title: "Downloaded",
      description: `Ledger exported successfully`,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold">Ledger</h1>
        <p className="text-muted-foreground">
          View detailed account ledger and trial balance
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <Label htmlFor="account">Account</Label>
              <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts?.map((account: any) => (
                    <SelectItem key={account.id} value={String(account.id)}>
                      {account.code} - {account.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="from_date">From Date</Label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="to_date">To Date</Label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={downloadCSV}
                disabled={!selectedAccountId || ledgerLoading}
                className="w-full"
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account Ledger */}
      {selectedAccountId && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>
                  {selectedAccount?.code} - {selectedAccount?.name}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedAccount?.type} • {selectedAccount?.category}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-4">
              <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground">Total Debit</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {summary.totalDebit.toFixed(2)}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-orange-50 to-orange-100">
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground">Total Credit</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {summary.totalCredit.toFixed(2)}
                  </p>
                </CardContent>
              </Card>

              <Card className={`bg-gradient-to-br ${summary.balance >= 0 ? "from-green-50 to-green-100" : "from-red-50 to-red-100"}`}>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground">Balance</p>
                  <p className={`text-2xl font-bold ${summary.balance >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {summary.balance.toFixed(2)}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-50 to-purple-100">
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground">Transactions</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {summary.transactions}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Ledger Table */}
            {ledgerLoading ? (
              <div className="flex items-center justify-center h-64">Loading ledger...</div>
            ) : ledgerData && ledgerData.length > 0 ? (
              <DataTable columns={columns} data={ledgerData as LedgerEntry[]} />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                No transactions found for this account in the selected period
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Trial Balance Section */}
      <Card>
        <CardHeader>
          <CardTitle>Trial Balance as of {new Date(toDate).toLocaleDateString()}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Trial Balance Summary */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-gradient-to-br from-green-50 to-green-100">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Total Debit</p>
                <p className="text-2xl font-bold text-green-600">
                  {trialBalanceSummary.totalDebit.toFixed(2)}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-orange-50 to-orange-100">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Total Credit</p>
                <p className="text-2xl font-bold text-orange-600">
                  {trialBalanceSummary.totalCredit.toFixed(2)}
                </p>
              </CardContent>
            </Card>

            <Card className={`bg-gradient-to-br ${Math.abs(trialBalanceSummary.totalDebit - trialBalanceSummary.totalCredit) < 0.01 ? "from-green-50 to-green-100" : "from-red-50 to-red-100"}`}>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Difference</p>
                <p className={`text-2xl font-bold ${Math.abs(trialBalanceSummary.totalDebit - trialBalanceSummary.totalCredit) < 0.01 ? "text-green-600" : "text-red-600"}`}>
                  {(trialBalanceSummary.totalDebit - trialBalanceSummary.totalCredit).toFixed(2)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Trial Balance Table */}
          {trialBalanceLoading ? (
            <div className="flex items-center justify-center h-64">Loading trial balance...</div>
          ) : trialBalance && trialBalance.length > 0 ? (
            <DataTable columns={trialBalanceColumns} data={trialBalance} />
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              No data available for trial balance
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default Ledger;

