import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/DataTable";
import { reportsApi } from "@/lib/api";

const Reports = () => {
  const [activeReport, setActiveReport] = useState("trial-balance");

  const { data: trialBalance } = useQuery({
    queryKey: ["reports", "trial-balance"],
    queryFn: reportsApi.getTrialBalance,
    enabled: activeReport === "trial-balance",
  });

  const { data: balanceSheet } = useQuery({
    queryKey: ["reports", "balance-sheet"],
    queryFn: reportsApi.getBalanceSheet,
    enabled: activeReport === "balance-sheet",
  });

  const { data: incomeExpenditure } = useQuery({
    queryKey: ["reports", "income-expenditure"],
    queryFn: reportsApi.getIncomeExpenditure,
    enabled: activeReport === "income-expenditure",
  });

  const { data: projectReport } = useQuery({
    queryKey: ["reports", "project-wise"],
    queryFn: reportsApi.getProjectWise,
    enabled: activeReport === "project-wise",
  });

  const { data: donorReport } = useQuery({
    queryKey: ["reports", "donor-wise"],
    queryFn: reportsApi.getDonorWise,
    enabled: activeReport === "donor-wise",
  });

  const trialBalanceColumns = [
    { accessorKey: "account", header: "Account" },
    {
      accessorKey: "debit",
      header: "Debit",
      cell: ({ row }: any) =>
        row.original.debit ? `NPR ${row.original.debit.toLocaleString()}` : "-",
    },
    {
      accessorKey: "credit",
      header: "Credit",
      cell: ({ row }: any) =>
        row.original.credit ? `NPR ${row.original.credit.toLocaleString()}` : "-",
    },
  ];

  const balanceSheetColumns = [
    { accessorKey: "item", header: "Item" },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }: any) => `NPR ${row.original.amount?.toLocaleString()}`,
    },
  ];

  const projectColumns = [
    { accessorKey: "projectName", header: "Project" },
    {
      accessorKey: "budget",
      header: "Budget",
      cell: ({ row }: any) => `NPR ${row.original.budget?.toLocaleString()}`,
    },
    {
      accessorKey: "spent",
      header: "Spent",
      cell: ({ row }: any) => `NPR ${row.original.spent?.toLocaleString()}`,
    },
    {
      accessorKey: "remaining",
      header: "Remaining",
      cell: ({ row }: any) => `NPR ${row.original.remaining?.toLocaleString()}`,
    },
  ];

  const donorColumns = [
    { accessorKey: "donorName", header: "Donor" },
    {
      accessorKey: "totalGrant",
      header: "Total Grant",
      cell: ({ row }: any) => `NPR ${row.original.totalGrant?.toLocaleString()}`,
    },
    {
      accessorKey: "utilized",
      header: "Utilized",
      cell: ({ row }: any) => `NPR ${row.original.utilized?.toLocaleString()}`,
    },
    {
      accessorKey: "balance",
      header: "Balance",
      cell: ({ row }: any) => `NPR ${row.original.balance?.toLocaleString()}`,
    },
  ];

  const handleExport = (format: "csv" | "pdf") => {
    console.log(`Exporting ${activeReport} as ${format}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Reports</h1>
          <p className="text-muted-foreground">
            View accounting and financial reports
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleExport("csv")}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport("pdf")}>
            <FileText className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      <Tabs value={activeReport} onValueChange={setActiveReport}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="trial-balance">Trial Balance</TabsTrigger>
          <TabsTrigger value="balance-sheet">Balance Sheet</TabsTrigger>
          <TabsTrigger value="income-expenditure">Income & Exp</TabsTrigger>
          <TabsTrigger value="project-wise">Project-wise</TabsTrigger>
          <TabsTrigger value="donor-wise">Donor-wise</TabsTrigger>
        </TabsList>

        <TabsContent value="trial-balance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Trial Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={trialBalanceColumns}
                data={trialBalance || []}
                searchKey="account"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="balance-sheet" className="space-y-4">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Assets</CardTitle>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={balanceSheetColumns}
                  data={balanceSheet?.assets || []}
                  searchKey="item"
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Liabilities & Equity</CardTitle>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={balanceSheetColumns}
                  data={balanceSheet?.liabilities || []}
                  searchKey="item"
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="income-expenditure" className="space-y-4">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Income</CardTitle>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={balanceSheetColumns}
                  data={incomeExpenditure?.income || []}
                  searchKey="item"
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Expenditure</CardTitle>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={balanceSheetColumns}
                  data={incomeExpenditure?.expenditure || []}
                  searchKey="item"
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="project-wise" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Project-wise Expense Report</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={projectColumns}
                data={projectReport || []}
                searchKey="projectName"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="donor-wise" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Donor-wise Grant Report</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={donorColumns}
                data={donorReport || []}
                searchKey="donorName"
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};

export default Reports;
