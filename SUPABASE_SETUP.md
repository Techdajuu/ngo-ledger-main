# Supabase Integration Guide

## Setup Complete ✅

Your Supabase integration is now configured and ready to use!

## Environment Variables

Your credentials are stored in `.env.local`:
```
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

**⚠️ Important**: Never commit `.env.local` to git. It's already in `.gitignore`.

## How to Use Supabase

### 1. **Direct Operations** (from `src/lib/supabase.ts`)

```typescript
import { supabaseOperations } from '@/lib/supabase';

// Fetch all records
const projects = await supabaseOperations.query('projects');

// Fetch with specific columns
const data = await supabaseOperations.query('projects', 'id, name, created_at');

// Get a single record by ID
const project = await supabaseOperations.getById('projects', 'project-id');

// Get filtered records
const filtered = await supabaseOperations.getFiltered('projects', { 
  status: 'active' 
});

// Insert data
const result = await supabaseOperations.insert('projects', {
  name: 'New Project',
  description: 'Project description'
});

// Update data
const updated = await supabaseOperations.update('projects', 'project-id', {
  name: 'Updated Name'
});

// Delete data
await supabaseOperations.delete('projects', 'project-id');
```

### 2. **React Hooks** (from `src/hooks/useSupabase.ts`) - RECOMMENDED

#### Fetching Data
```typescript
import { useSupabaseQuery, useSupabaseFiltered, useSupabaseById } from '@/hooks/useSupabase';

// In your component:
function ProjectList() {
  const { data: projects, isLoading, error } = useSupabaseQuery('projects');
  
  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  
  return (
    <ul>
      {projects?.map(project => (
        <li key={project.id}>{project.name}</li>
      ))}
    </ul>
  );
}

// With filters
function ActiveProjects() {
  const { data } = useSupabaseFiltered('projects', { status: 'active' });
  return <div>{/* render data */}</div>;
}

// Get single record
function ProjectDetail({ projectId }) {
  const { data: project } = useSupabaseById('projects', projectId);
  return <div>{project?.name}</div>;
}
```

#### Creating Data
```typescript
import { useSupabaseInsert } from '@/hooks/useSupabase';

function AddProject() {
  const insertMutation = useSupabaseInsert('projects');
  
  const handleCreate = async () => {
    await insertMutation.mutateAsync({
      name: 'New Project',
      description: 'Description'
    });
  };
  
  return (
    <button 
      onClick={handleCreate}
      disabled={insertMutation.isPending}
    >
      {insertMutation.isPending ? 'Creating...' : 'Create Project'}
    </button>
  );
}
```

#### Updating Data
```typescript
import { useSupabaseUpdate } from '@/hooks/useSupabase';

function EditProject({ projectId }) {
  const updateMutation = useSupabaseUpdate('projects');
  
  const handleUpdate = async () => {
    await updateMutation.mutateAsync({
      id: projectId,
      data: { name: 'Updated Name' }
    });
  };
  
  return <button onClick={handleUpdate}>Update</button>;
}
```

#### Deleting Data
```typescript
import { useSupabaseDelete } from '@/hooks/useSupabase';

function DeleteProject({ projectId }) {
  const deleteMutation = useSupabaseDelete('projects');
  
  const handleDelete = async () => {
    await deleteMutation.mutateAsync(projectId);
  };
  
  return <button onClick={handleDelete}>Delete</button>;
}
```

## Your Supabase Tables

You can now link your Supabase database tables. Here are the expected table structures:

### Projects Table
```sql
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Sub-Projects Table
```sql
CREATE TABLE subprojects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Donors Table
```sql
CREATE TABLE donors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  organization TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Funding Table
```sql
CREATE TABLE funding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  donor_id UUID REFERENCES donors(id),
  amount DECIMAL(10, 2),
  currency TEXT DEFAULT 'USD',
  status TEXT DEFAULT 'pending',
  date TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Expenses Table
```sql
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  description TEXT NOT NULL,
  amount DECIMAL(10, 2),
  category TEXT,
  status TEXT DEFAULT 'pending',
  date TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

## Next Steps

1. **Create tables in Supabase** - Use the SQL templates above
2. **Update existing pages** - Modify Dashboard.tsx, Projects.tsx, etc. to use the hooks
3. **Add more tables** - Create any additional tables you need
4. **Set up Row Level Security (RLS)** - Protect your data with policies

## Troubleshooting

**Error: "Missing Supabase environment variables"**
- Ensure `.env.local` has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Restart your dev server after updating env variables

**Data not updating in UI**
- The hooks automatically cache for 5 minutes. Mutations invalidate the cache.
- Use the `enabled` prop to conditionally fetch data

**CORS errors**
- Make sure CORS is configured in your Supabase project
- Check your app URL is in the allowed URLs

## Need Help?

- [Supabase Docs](https://supabase.com/docs)
- [TanStack Query Docs](https://tanstack.com/query/latest)
- Check the example implementations in existing components
