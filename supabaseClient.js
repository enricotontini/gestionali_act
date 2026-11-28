import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'IL_TUO_PROJECT_URL'
const supabaseKey = 'LA_TUA_ANON_PUBLIC_KEY'

export const supabase = createClient(supabaseUrl, supabaseKey)
