import { supabase } from './supabaseClient';
import { Session, User } from '@supabase/supabase-js';

// --- EMAIL & PASSWORD AUTH ---

export const signUpWithEmail = async (email: string, password: string, nickname: string) => {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          nickname: nickname,
          full_name: nickname // Compatibilidade padrão
        }
      }
    });
    return { data, error };
  } catch (error) {
    console.error("Erro no Cadastro:", error);
    return { data: null, error };
  }
};

export const signInWithEmail = async (email: string, password: string) => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { data, error };
  } catch (error) {
    console.error("Erro no Login:", error);
    return { data: null, error };
  }
};

// --- EXISTING HELPERS ---

export const signInWithGoogle = async () => {
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) throw error;
  } catch (error) {
    console.error("Erro no Login Google:", error);
  }
};

export const signOut = async () => {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  } catch (error) {
    console.error("Erro no Logout:", error);
  }
};

export const getSession = async (): Promise<Session | null> => {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  } catch (error) {
    console.error("Erro ao pegar sessão:", error);
    return null;
  }
};

export const getUser = async (): Promise<User | null> => {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data.user;
  } catch (error) {
    console.error("Erro ao pegar usuário:", error);
    return null;
  }
};

export const onAuthStateChange = (callback: (event: string, session: Session | null) => void) => {
  return supabase.auth.onAuthStateChange(callback);
};