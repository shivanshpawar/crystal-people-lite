import 'server-only';

import { cache } from 'react';
import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { getDashboardPath, isUserRole, type UserRole } from './roles';

import type { Database } from '@/types/database.types';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];

export type AuthenticatedProfile = Omit<ProfileRow, 'role'> & {
  role: UserRole;
};

export type AuthSession = {
  userId: string;
  email: string | null;
  profile: AuthenticatedProfile;
};

export const getAuthSession = cache(async (): Promise<AuthSession | null> => {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('Unable to retrieve authenticated profile.', profileError.code);

    return null;
  }

  if (!profile || !isUserRole(profile.role)) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    profile: {
      ...profile,
      role: profile.role,
    },
  };
});

export async function requireAuth(): Promise<AuthSession> {
  const session = await getAuthSession();

  if (!session) {
    redirect('/login');
  }

  return session;
}

export async function requireRole(role: UserRole): Promise<AuthSession> {
  const session = await requireAuth();

  if (session.profile.role !== role) {
    redirect(getDashboardPath(session.profile.role));
  }

  return session;
}
