'use server';

import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validations/auth';

import { getDashboardPath, isUserRole } from '@/lib/auth/roles';

export type LoginState = {
  error?: string;

  fieldErrors?: {
    email?: string[];
    password?: string[];
  };
};

export async function login(_previousState: LoginState, formData: FormData): Promise<LoginState> {
  const result = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!result.success) {
    return {
      fieldErrors: result.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: result.data.email,
    password: result.data.password,
  });

  if (error || !data.user) {
    return {
      error: 'Unable to sign in. Check your credentials and try again.',
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .maybeSingle();

  if (profileError || !profile || !isUserRole(profile.role)) {
    const { error: signOutError } = await supabase.auth.signOut({
      scope: 'local',
    });

    if (signOutError) {
      console.error('Unable to clear an invalid application session.');
    }

    return {
      error: 'Your account could not be authorized. Contact the administrator.',
    };
  }

  redirect(getDashboardPath(profile.role));
}
