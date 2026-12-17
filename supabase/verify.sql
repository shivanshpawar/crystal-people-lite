-- 1. Profile counts
select
    role,
    count(*) as total
from public.profiles
group by role
order by role;

-- 2. Total reviews
select count(*) as total_reviews
from public.reviews;

-- 3. Monthly review distribution
select
    review_month,
    count(*) as completed_reviews
from public.reviews
group by review_month
order by review_month desc;

-- 4. Duplicate review detection
select
    employee_id,
    review_month,
    count(*) as duplicate_count
from public.reviews
group by employee_id, review_month
having count(*) > 1;

-- 5. Invalid score detection
select *
from public.reviews
where output_quality not between 1 and 5
   or attendance not between 1 and 5
   or teamwork not between 1 and 5;

-- 6. Verify RLS
select
    tablename,
    rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'reviews');

-- 7. Inspect RLS policies
select
    tablename,
    policyname,
    cmd,
    roles
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles', 'reviews')
order by tablename, policyname;

-- 8. Review constraints
select
    conname,
    pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.reviews'::regclass
order by conname;

-- 9. Current month completion
select
    count(*) as total_employees,
    count(r.id) as completed_reviews,
    count(*) - count(r.id) as pending_reviews
from public.profiles p
left join public.reviews r
    on r.employee_id = p.id
    and r.review_month = date_trunc(
        'month',
        now() at time zone 'Asia/Kolkata'
    )::date
where p.role = 'employee';