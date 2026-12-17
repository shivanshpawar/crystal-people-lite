'use server';

import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

export type LogoutState = {
  error?: string;
};

export async function logout(
  _previousState: LogoutState,
  _formData: FormData,
): Promise<LogoutState> {
  const supabase = await createClient();

  const { error } = await supabase.auth.signOut({
    scope: 'local',
  });

  if (error) {
    return {
      error: 'Unable to sign out. Please try again.',
    };
  }

  redirect('/login');
}
