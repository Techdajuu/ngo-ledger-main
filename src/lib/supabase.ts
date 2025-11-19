import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env.local file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper functions for common operations
export const supabaseOperations = {
  // Generic query function
  async query(table: string, select: string = '*') {
    const { data, error } = await supabase
      .from(table)
      .select(select);
    
    if (error) throw error;
    return data || [];
  },

  // Insert data
  async insert(table: string, data: any) {
    const { data: result, error } = await supabase
      .from(table)
      .insert([data]);
    
    if (error) throw error;
    return result ? result[0] : null;
  },

  // Update data
  async update(table: string, id: string | number, data: any) {
    const { data: result, error } = await supabase
      .from(table)
      .update(data)
      .eq('id', id);
    
    if (error) throw error;
    return result ? result[0] : null;
  },

  // Delete data
  async delete(table: string, id: string | number) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return true;
  },

  // Get single record by ID
  async getById(table: string, id: string | number) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  // Get records with filters
  async getFiltered(table: string, filters: { [key: string]: any }) {
    let query = supabase.from(table).select('*');
    
    Object.entries(filters).forEach(([key, value]) => {
      query = query.eq(key, value);
    });
    
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },
};

// Projects API
export const projectsApi = {
  getAll: () => supabaseOperations.query('projects'),
  getById: (id: string | number) => supabaseOperations.getById('projects', id),
  create: (data: any) => supabaseOperations.insert('projects', data),
  update: (id: string | number, data: any) => supabaseOperations.update('projects', id, data),
  delete: (id: string | number) => supabaseOperations.delete('projects', id),
};

// Sub-Projects API
export const subProjectsApi = {
  getAll: () => supabaseOperations.query('sub_projects'),
  getById: (id: string | number) => supabaseOperations.getById('sub_projects', id),
  create: (data: any) => supabaseOperations.insert('sub_projects', data),
  update: (id: string | number, data: any) => supabaseOperations.update('sub_projects', id, data),
  delete: (id: string | number) => supabaseOperations.delete('sub_projects', id),
  // Provide helpers for both column styles depending on your DB schema
  getByProjectId: (projectId: string | number) => 
    supabaseOperations.getFiltered('sub_projects', { project_id: projectId }),
  getByProjectName: (projectName: string) => 
    supabaseOperations.getFiltered('sub_projects', { project_name: projectName }),
};

// Accounts API (Chart of Accounts)
export const accountsApi = {
  getAll: () => supabaseOperations.query('accounts'),
  getById: (id: string | number) => supabaseOperations.getById('accounts', id),
  create: (data: any) => supabaseOperations.insert('accounts', data),
  update: (id: string | number, data: any) => supabaseOperations.update('accounts', id, data),
  delete: (id: string | number) => supabaseOperations.delete('accounts', id),
};

// Storage bucket name for voucher attachments
// Update this to match your Supabase Storage bucket name
const VOUCHER_ATTACHMENTS_BUCKET = 'voucher_attachments';

// Helper function to upload file to Supabase Storage
const uploadFileToStorage = async (file: File): Promise<string> => {
  // Sanitize filename to remove special characters
  const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const fileName = `${Date.now()}-${sanitizedFileName}`;
  const filePath = `vouchers/${fileName}`;
  
  // Upload file to Supabase Storage
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from(VOUCHER_ATTACHMENTS_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false, // Don't overwrite existing files
    });
  
  if (uploadError) {
    console.error('Storage upload error:', uploadError);
    throw new Error(`Failed to upload file: ${uploadError.message}`);
  }
  
  // Get public URL for the uploaded file
  const { data: { publicUrl } } = supabase.storage
    .from(VOUCHER_ATTACHMENTS_BUCKET)
    .getPublicUrl(filePath);
  
  if (!publicUrl) {
    throw new Error('Failed to get public URL for uploaded file');
  }
  
  return publicUrl;
};

// Vouchers/Journal API
export const vouchersApi = {
  getAll: () => supabaseOperations.query('vouchers'),
  getById: (id: string | number) => supabaseOperations.getById('vouchers', id),
  create: async (data: any) => {
    // Handle file uploads if attachments are provided
    if (data.attachments && Array.isArray(data.attachments) && data.attachments.length > 0) {
      const uploadedUrls: string[] = [];
      
      // Separate existing URLs from new files
      const existingUrls = data.attachments.filter((item: any) => typeof item === 'string');
      const newFiles = data.attachments.filter((item: any) => item instanceof File);
      
      // Add existing URLs
      uploadedUrls.push(...existingUrls);
      
      // Upload new files
      for (const file of newFiles) {
        try {
          const publicUrl = await uploadFileToStorage(file);
          uploadedUrls.push(publicUrl);
        } catch (error: any) {
          console.error('Error uploading file:', error);
          throw new Error(`Failed to upload attachment: ${error.message}`);
        }
      }
      
      data.attachments = uploadedUrls;
    }
    return supabaseOperations.insert('vouchers', data);
  },
  update: async (id: string | number, data: any) => {
    // Handle file uploads if new attachments are provided
    if (data.attachments && Array.isArray(data.attachments) && data.attachments.length > 0) {
      const uploadedUrls: string[] = [];
      
      // Separate existing URLs from new files
      const existingUrls = data.attachments.filter((item: any) => typeof item === 'string');
      const newFiles = data.attachments.filter((item: any) => item instanceof File);
      
      // Add existing URLs
      uploadedUrls.push(...existingUrls);
      
      // Upload new files
      for (const file of newFiles) {
        try {
          const publicUrl = await uploadFileToStorage(file);
          uploadedUrls.push(publicUrl);
        } catch (error: any) {
          console.error('Error uploading file:', error);
          throw new Error(`Failed to upload attachment: ${error.message}`);
        }
      }
      
      data.attachments = uploadedUrls;
    }
    return supabaseOperations.update('vouchers', id, data);
  },
  delete: (id: string | number) => supabaseOperations.delete('vouchers', id),
  // Helper to delete attachment from storage
  deleteAttachment: async (fileUrl: string) => {
    try {
      // Extract file path from URL
      // Supabase URLs are typically like: https://{project}.supabase.co/storage/v1/object/public/{bucket}/{path}
      const url = new URL(fileUrl);
      const pathname = url.pathname;
      
      // Try multiple patterns to extract the file path
      let filePath: string | null = null;
      
      // Pattern 1: /storage/v1/object/public/{bucket}/{path}
      if (pathname.includes('/storage/v1/object/public/')) {
        const parts = pathname.split('/storage/v1/object/public/');
        if (parts.length > 1) {
          const remaining = parts[1];
          // Remove bucket name from the beginning
          const bucketPrefix = `${VOUCHER_ATTACHMENTS_BUCKET}/`;
          if (remaining.startsWith(bucketPrefix)) {
            filePath = remaining.substring(bucketPrefix.length);
          }
        }
      }
      
      // Pattern 2: Direct bucket path
      if (!filePath && pathname.includes(`/${VOUCHER_ATTACHMENTS_BUCKET}/`)) {
        const parts = pathname.split(`/${VOUCHER_ATTACHMENTS_BUCKET}/`);
        if (parts.length > 1) {
          filePath = parts[1];
        }
      }
      
      if (!filePath) {
        console.warn('Could not extract file path from URL:', fileUrl);
        return true; // Don't fail, URL might already be deleted or inaccessible
      }
      
      const { error } = await supabase.storage
        .from(VOUCHER_ATTACHMENTS_BUCKET)
        .remove([filePath]);
      
      if (error) {
        console.warn('Error deleting file from storage:', error);
        return true; // Don't fail on delete errors
      }
      return true;
    } catch (error: any) {
      console.warn('Error deleting attachment:', error);
      return true; // Don't throw, just warn
    }
  },
};

// Journal Entries API
export const journalEntriesApi = {
  getAll: () => supabaseOperations.query('journal_entries'),
  getById: (id: string | number) => supabaseOperations.getById('journal_entries', id),
  create: async (data: any) => {
    // Separate line_items from header data
    const { line_items, ...headerData } = data;
    
    // Insert journal entry header
    const entryResult = await supabaseOperations.insert('journal_entries', headerData);
    
    // If there are line items, insert them as separate records
    if (line_items && Array.isArray(line_items) && entryResult?.data?.id) {
      const journalId = entryResult.data.id;
      const linesToInsert = line_items.map((line: any) => ({
        journal_id: journalId,
        account_id: line.account_id,
        debit: line.debit || null,
        credit: line.credit || null,
      }));
      
      try {
        await Promise.all(
          linesToInsert.map((line: any) => 
            supabaseOperations.insert('journal_lines', line)
          )
        );
      } catch (error: any) {
        console.error('Error creating journal lines:', error);
        // Don't fail the entry creation if lines fail
      }
    }
    
    return entryResult;
  },
  update: (id: string | number, data: any) => supabaseOperations.update('journal_entries', id, data),
  delete: (id: string | number) => supabaseOperations.delete('journal_entries', id),
};

// Journal Lines API
export const journalLinesApi = {
  getAll: () => supabaseOperations.query('journal_lines'),
  getById: (id: string | number) => supabaseOperations.getById('journal_lines', id),
  create: (data: any) => supabaseOperations.insert('journal_lines', data),
  update: (id: string | number, data: any) => supabaseOperations.update('journal_lines', id, data),
  delete: (id: string | number) => supabaseOperations.delete('journal_lines', id),
};

// Ledger API - for generating reports from journal data
export const ledgerApi = {
  // Get complete ledger view
  getLedgerView: async () => {
    const { data, error } = await supabase
      .from('ledger_view')
      .select('*')
      .order('date', { ascending: true })
      .order('account_code', { ascending: true });
    
    if (error) throw error;
    return { data, error: null };
  },

  // Get account balance as of a specific date
  getAccountBalance: async (accountId: number, asOfDate: string = new Date().toISOString().split('T')[0]) => {
    const { data, error } = await supabase.rpc('get_account_balance', {
      p_account_id: accountId,
      p_until_date: asOfDate,
    });
    
    if (error) throw error;
    return { data, error: null };
  },

  // Get trial balance as of a specific date
  getTrialBalance: async (asOfDate: string = new Date().toISOString().split('T')[0]) => {
    const { data, error } = await supabase.rpc('get_trial_balance', {
      p_as_of_date: asOfDate,
    });
    
    if (error) throw error;
    return { data, error: null };
  },

  // Get account ledger (detailed transactions)
  getAccountLedger: async (
    accountId: number,
    fromDate: string = '1900-01-01',
    toDate: string = new Date().toISOString().split('T')[0]
  ) => {
    const { data, error } = await supabase.rpc('get_account_ledger', {
      p_account_id: accountId,
      p_from_date: fromDate,
      p_to_date: toDate,
    });
    
    if (error) throw error;
    return { data, error: null };
  },
};