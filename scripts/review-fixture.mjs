import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

// Only this cleanup routine has privileged access. A lost POST response can still
// be matched by its unpredictable marker and the exact verified participants/month.
export async function cleanup(reviewId, employeeId, managerId, month, marker) {
  assert.equal(process.env.API_TEST_WRITE, 'fictional');
  assert.match(marker, /^Temporary (API|browser) verification [0-9a-f-]{36}$/);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const match = {
    employee_id: employeeId,
    manager_id: managerId,
    review_month: month + '-01',
    comment: marker,
  };
  const found = await admin.from('reviews').select('id').match(match).maybeSingle();
  assert.ifError(found.error);
  if (!reviewId && !found.data) return;
  if (reviewId) assert.equal(found.data?.id, reviewId);
  const id = found.data.id;
  const removed = await admin
    .from('reviews')
    .delete()
    .eq('id', id)
    .match(match)
    .select('id')
    .single();
  assert.ifError(removed.error);
  assert.equal(removed.data.id, id);
  console.log('[FIXTURE] Removed exact temporary review', id);
}
