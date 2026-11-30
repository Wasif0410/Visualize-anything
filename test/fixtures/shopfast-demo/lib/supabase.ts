import { createClient } from '@supabase/supabase-js'

const URL = 'https://shopfast.supabase.co'

const supabase = createClient(URL, 'sb_secret_9f2c...')

export default supabase
