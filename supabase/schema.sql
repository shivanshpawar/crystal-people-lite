begin;

-- =============================================
-- 1. Private authorization schema
-- =============================================

create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated;

-- =============================================
-- 2. Employee profiles
-- =============================================

create table public.profiles (
    id uuid primary key
        references auth.users(id) on delete cascade,

    full_name text not null,

    employee_code text not null unique,

    role text not null default 'employee',

    department text not null,

    job_title text not null,

    created_at timestamptz not null default now(),

    constraint profiles_valid_role
        check (role in ('manager', 'employee')),

    constraint profiles_valid_name
        check (char_length(btrim(full_name)) between 1 and 100),

    constraint profiles_valid_employee_code
        check (char_length(btrim(employee_code)) between 1 and 30)
);

-- =============================================
-- 3. Monthly performance reviews
-- =============================================

create table public.reviews (
    id uuid primary key default gen_random_uuid(),

    employee_id uuid not null
        references public.profiles(id) on delete restrict,

    manager_id uuid not null
        references public.profiles(id) on delete restrict,

    review_month date not null,

    output_quality smallint not null,

    attendance smallint not null,

    teamwork smallint not null,

    comment text not null,

    created_at timestamptz not null default now(),

    updated_at timestamptz not null default now(),

    constraint reviews_output_quality_range
        check (output_quality between 1 and 5),

    constraint reviews_attendance_range
        check (attendance between 1 and 5),

    constraint reviews_teamwork_range
        check (teamwork between 1 and 5),

    constraint reviews_valid_comment
        check (char_length(btrim(comment)) between 1 and 2000),

    constraint reviews_normalized_month
        check (extract(day from review_month) = 1),

    constraint reviews_distinct_participants
        check (employee_id <> manager_id),

    constraint reviews_unique_employee_month
        unique (employee_id, review_month)
);

-- =============================================
-- 4. Indexes
-- =============================================

create index profiles_role_idx
    on public.profiles(role);

create index reviews_month_idx
    on public.reviews(review_month desc);

create index reviews_manager_idx
    on public.reviews(manager_id);

-- The unique employee/month constraint already
-- creates an index suitable for employee history.

-- =============================================
-- 5. Authorization helper
-- =============================================

create function private.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.profiles
        where id = (select auth.uid())
          and role = 'manager'
    );
$$;

revoke all on function private.is_manager()
    from public, anon, authenticated;

grant execute on function private.is_manager()
    to authenticated;

-- =============================================
-- 6. Review integrity trigger
-- =============================================

create function private.validate_review_participants()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if not exists (
        select 1
        from public.profiles
        where id = new.employee_id
          and role = 'employee'
    ) then
        raise exception 'Invalid employee reference'
            using errcode = '23514';
    end if;

    if not exists (
        select 1
        from public.profiles
        where id = new.manager_id
          and role = 'manager'
    ) then
        raise exception 'Invalid manager reference'
            using errcode = '23514';
    end if;

    return new;
end;
$$;

revoke all
on function private.validate_review_participants()
from public, anon, authenticated;

create trigger validate_review_participants
before insert or update on public.reviews
for each row
execute function private.validate_review_participants();

-- =============================================
-- 7. Enable Row Level Security
-- =============================================

alter table public.profiles
    enable row level security;

alter table public.reviews
    enable row level security;

-- =============================================
-- 8. Profile access policies
-- =============================================

create policy profiles_select_authorized
on public.profiles
for select
to authenticated
using (
    id = (select auth.uid())
    or (
        (select private.is_manager())
        and role = 'employee'
    )
);

-- No client-side profile creation, update
-- or deletion policies are provided.

-- =============================================
-- 9. Review access policies
-- =============================================

create policy reviews_select_authorized
on public.reviews
for select
to authenticated
using (
    employee_id = (select auth.uid())
    or (select private.is_manager())
);

create policy reviews_insert_manager
on public.reviews
for insert
to authenticated
with check (
    (select private.is_manager())
    and manager_id = (select auth.uid())
);

-- No client-side update or delete policies.

-- =============================================
-- 10. Least-privilege table grants
-- =============================================

revoke all on public.profiles
    from public, anon, authenticated;

revoke all on public.reviews
    from public, anon, authenticated;

grant select on public.profiles
    to authenticated;

grant select on public.reviews
    to authenticated;

grant insert (
    employee_id,
    manager_id,
    review_month,
    output_quality,
    attendance,
    teamwork,
    comment
)
on public.reviews
to authenticated;

grant select, insert, update, delete
    on public.profiles, public.reviews
    to service_role;

commit;