import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

// 👇 YAHAN APNI KEYS PASTE KARNI HAIN
const supabaseUrl = 'https://ymnyjickhpwwatniuwgb.supabase.co'; 
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InltbnlqaWNraHB3d2F0bml1d2diIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMDI1MzksImV4cCI6MjA4MjU3ODUzOX0.COmBWgcZ6FRD2NaH_nv4MdaVImz0JRexSiFAAtXc5Hw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});