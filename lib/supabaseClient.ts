import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://zwtnpcaisfjwovrfuych.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_pzbOukN8_qoJ4IgYDfm3Vw_nKK86Tn4';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
