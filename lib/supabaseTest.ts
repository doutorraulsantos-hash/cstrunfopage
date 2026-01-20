import { supabase } from './supabaseClient';

export const testSupabaseConnection = async () => {
  try {
    console.log("Iniciando teste de conexão Supabase...");
    const { data, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error("Supabase ERROR: Falha ao conectar", error);
    } else {
      console.log("Supabase OK: Conexão estabelecida com sucesso", data);
    }
  } catch (err) {
    console.error("Supabase UNEXPECTED ERROR", err);
  }
};
