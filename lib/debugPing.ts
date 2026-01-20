import { supabase } from './supabaseClient';

// Pode remover este arquivo depois que Auth e profiles estiverem ok.
export const sendDebugPing = async () => {
  try {
    console.log("Iniciando Debug Ping (Insert + Select)...");

    // 1. Insert
    const { data: insertData, error: insertError } = await supabase
      .from('debug_pings')
      .insert([
        { source: 'web', message: 'Ping do app iniciado' }
      ])
      .select();

    if (insertError) {
      console.error("Erro ao inserir debug_ping:", insertError);
    } else {
      console.log("Ping inserido com sucesso", insertData);
    }

    // 2. Select Last 5
    const { data: selectData, error: selectError } = await supabase
      .from('debug_pings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);

    if (selectError) {
      console.error("Erro ao ler debug_pings:", selectError);
    } else {
      console.log("Ultimos pings", selectData);
    }

  } catch (err) {
    console.error("Erro inesperado na função sendDebugPing:", err);
  }
};