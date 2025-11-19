import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabaseOperations } from '@/lib/supabase';

/**
 * Hook to fetch data from a Supabase table
 * @param table - Table name
 * @param select - Select query string (default: '*')
 * @param enabled - Whether to enable the query
 */
export function useSupabaseQuery(
  table: string,
  select: string = '*',
  enabled: boolean = true
) {
  return useQuery({
    queryKey: [table, select],
    queryFn: () => supabaseOperations.query(table, select),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to fetch filtered data from a Supabase table
 */
export function useSupabaseFiltered(
  table: string,
  filters: { [key: string]: any },
  enabled: boolean = true
) {
  return useQuery({
    queryKey: [table, 'filtered', filters],
    queryFn: () => supabaseOperations.getFiltered(table, filters),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to fetch a single record by ID
 */
export function useSupabaseById(
  table: string,
  id: string | null,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: [table, id],
    queryFn: () => supabaseOperations.getById(table, id!),
    enabled: enabled && !!id,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to insert data into Supabase
 */
export function useSupabaseInsert(table: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => supabaseOperations.insert(table, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [table] });
    },
  });
}

/**
 * Hook to update data in Supabase
 */
export function useSupabaseUpdate(table: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      supabaseOperations.update(table, id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [table] });
    },
  });
}

/**
 * Hook to delete data from Supabase
 */
export function useSupabaseDelete(table: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => supabaseOperations.delete(table, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [table] });
    },
  });
}
