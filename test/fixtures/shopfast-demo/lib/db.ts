import { createClient } from '@supabase/supabase-js'

// Server-side database client. Used by the API routes.
export const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!)
