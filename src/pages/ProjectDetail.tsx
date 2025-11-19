import { useQuery } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/DataTable";
import { projectsApi } from "@/lib/api";

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: project, isLoading } = useQuery({
    queryKey: ["projects", id],
    queryFn: () => projectsApi.getById(id!),
    enabled: !!id,
  });

  const { data: subProjects } = useQuery({
    queryKey: ["subProjects", id],
    queryFn: () => projectsApi.getSubProjects(id!),
    enabled: !!id,
  });

  const columns = [
    {
      accessorKey: "code",
      header: "Code",
    },
    {
      accessorKey: "name",
      header: "Sub-Project Name",
    },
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
      accessorKey: "status",
      header: "Status",
      cell: ({ row }: any) => (
        <Badge variant={row.original.status === "active" ? "default" : "secondary"}>
          {row.original.status}
        </Badge>
      ),
    },
  ];

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/projects")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Project Code</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{project?.code}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Total Budget</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">NPR {project?.budget?.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant={project?.status === "active" ? "default" : "secondary"}>
              {project?.status}
            </Badge>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{project?.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">{project?.description}</p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Sub-Projects</h2>
          <Button onClick={() => navigate("/subprojects/create?projectId=" + id)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Sub-Project
          </Button>
        </div>
        <DataTable
          columns={columns}
          data={subProjects || []}
          searchKey="name"
        />
      </div>
    </motion.div>
  );
};

export default ProjectDetail;
