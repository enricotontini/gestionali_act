import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || 'https://cbmvlymtkqouaiuqbtwc.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'sb_publishable_EUVW31lLmDRrktm98_bR2Q_4wPAp2Ip';

const supabase = createClient(supabaseUrl, supabaseKey);

async function caricaMenu() {
  const { data, error } = await supabase
    .from('menu')
    .select('*');

  if (error) {
    console.error('Errore durante il caricamento del menu:', error.message);
    return [];
  }

  console.log('Voci menu trovate:', data.length);
  console.log('Dati:', data);
  return data;
}

caricaMenu();