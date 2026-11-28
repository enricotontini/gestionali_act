import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://cbmvlymtkqouaiuqbtwc.supabase.co'
const supabaseKey = 'sb_publishable_EUVW31lLmDRrktm98_bR2Q_4wPAp2Ip'
const supabase = createClient(supabaseUrl, supabaseKey)

async function test() {
  const { data, error } = await supabase.from('menu').select('*')
  console.log('Dati:', data)
  console.log('Errori:', error)
}

test()
