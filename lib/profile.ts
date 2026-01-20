import { supabase } from './supabaseClient';
import { User as AuthUser } from '@supabase/supabase-js';
import { RankTier } from '../types';

export interface Profile {
  id: string;
  nickname: string;
  created_at: string;
  rank_xp: number;
  rank_tier: string;
}

export const ensureProfile = async (user: AuthUser): Promise<Profile | null> => {
  try {
    // 1. Tenta buscar perfil existente
    const { data: existingProfile, error: fetchError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (existingProfile) {
      return existingProfile as Profile;
    }

    // 2. Se não existir, cria um novo
    // Prioridade: Metadata (definido no registro) > Metadata Google > Email > Fallback
    const nickname = user.user_metadata?.nickname || 
                     user.user_metadata?.full_name || 
                     user.email?.split('@')[0] || 
                     'Jogador';

    const newProfile = {
      id: user.id,
      nickname: nickname,
      rank_xp: 0,
      rank_tier: RankTier.SILVER
    };

    const { data: createdProfile, error: insertError } = await supabase
      .from('profiles')
      .insert([newProfile])
      .select()
      .single();

    if (insertError) {
      console.error("Erro ao criar profile no DB (RLS?):", insertError);
      // Fallback: Retorna perfil em memória para não bloquear o login
      // Isso permite que o usuário entre mesmo se o banco falhar na criação
      return {
          id: user.id,
          nickname: nickname,
          created_at: new Date().toISOString(),
          rank_xp: 0,
          rank_tier: RankTier.SILVER
      } as Profile;
    }

    return createdProfile as Profile;

  } catch (error) {
    console.error("Erro inesperado em ensureProfile:", error);
    // Fallback de emergência
    return {
        id: user.id,
        nickname: user.email?.split('@')[0] || 'Jogador',
        created_at: new Date().toISOString(),
        rank_xp: 0,
        rank_tier: RankTier.SILVER
    } as Profile;
  }
};

export const getMyProfile = async (): Promise<Profile | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) throw error;
    return data as Profile;
  } catch (error) {
    console.error("Erro ao buscar meu perfil:", error);
    return null;
  }
};

export const updateNickname = async (userId: string, nickname: string) => {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ nickname })
      .eq('id', userId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Erro ao atualizar nickname:", error);
    return false;
  }
};