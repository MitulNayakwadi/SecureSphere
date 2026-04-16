import { supabase } from './supabase';

export async function testSupabaseConnection() {
  try {
    const { data, error } = await supabase.from('scam_reports').select('count').limit(1);
    if (error) {
      if (error.message.includes('relation "scam_reports" does not exist')) {
        return { success: false, message: 'Connected to Supabase, but tables are missing. Please run the SQL schema.' };
      }
      return { success: false, message: `Connection failed: ${error.message}` };
    }
    return { success: true, message: 'Successfully connected to Supabase!' };
  } catch (err: any) {
    return { success: false, message: `Unexpected error: ${err.message}` };
  }
}
