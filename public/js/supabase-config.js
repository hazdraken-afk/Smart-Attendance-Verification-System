// Supabase Configuration & Initialization
// Replaces firebase-config.js

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://ccytaalsvpxbjguonumf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjeXRhYWxzdnB4YmpndW9udW1mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyOTA2MzksImV4cCI6MjA5Nzg2NjYzOX0.EQEcX0x5Y6G5k-S0gF1CmePmuPyKBhd9KIR1a59piQc';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export { supabase, SUPABASE_URL, SUPABASE_ANON_KEY };
