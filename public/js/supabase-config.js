// Supabase Configuration & Initialization
// Replaces firebase-config.js

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://mkhugiozeapqtibfqkuc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1raHVnaW96ZWFwcXRpYmZxa3VjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyOTAwMzcsImV4cCI6MjA5Nzg2NjAzN30.aQSlazAOfTIubvd8lstg5DQ3C1V57W7iS1l0Pbaf3AY';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export { supabase, SUPABASE_URL, SUPABASE_ANON_KEY };
