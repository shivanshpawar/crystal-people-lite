import 'server-only';

import { isAuthRetryableFetchError } from '@supabase/supabase-js';

import { isUserRole, type UserRole } from '@/lib/auth/roles';
import { PROFILE_FIELDS } from '@/lib/services/employee.service';
import { createClient } from '@/lib/supabase/server';

import { ApiError, databaseError } from './errors';
import { failure, success } from './response';

import type { Profile } from '@/types/api.types';

type Context = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  profile: Profile;
};

export async function withApi<T>(
  access: UserRole | 'authenticated',
  handler: (context: Context) => T | Promise<T>,
  status = 200,
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      if (isAuthRetryableFetchError(error) || ![400, 401, 403].includes(error.status ?? 0)) {
        throw new ApiError('UPSTREAM_ERROR');
      }
      throw new ApiError('UNAUTHENTICATED');
    }
    if (!user) throw new ApiError('UNAUTHENTICATED');

    const { data, error: profileError } = await supabase
      .from('profiles')
      .select(`${PROFILE_FIELDS},role`)
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) throw databaseError(profileError);
    if (!data || !isUserRole(data.role) || (access !== 'authenticated' && access !== data.role)) {
      throw new ApiError('FORBIDDEN');
    }

    const profile = { ...data, role: data.role };
    return success(await handler({ supabase, profile }), status);
  } catch (cause) {
    return failure(cause);
  }
}
