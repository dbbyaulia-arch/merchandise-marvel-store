import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://wgcoafsakjqwvdmcklmp.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndnY29hZnNha2pxd3ZkbWNrbG1wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMzM4MDUsImV4cCI6MjExMTgwOTgwNX0.c5Zn-QQ2-mn36GR7cY_ScD4o5VNMGRKWfhwEmLzvjzM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);