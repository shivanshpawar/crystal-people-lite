begin;

do $$
begin
    if (
        select count(*)
        from public.profiles
        where role = 'employee'
          and employee_code ~ '^EMP0(0[1-9]|1[0-9]|20)$'
    ) <> 20 then
        raise exception 'Provision the 20 demo employees first';
    end if;

    if not exists (
        select 1
        from public.profiles
        where employee_code = 'MGR001'
          and role = 'manager'
    ) then
        raise exception 'Provision the demo manager first';
    end if;
end;
$$;

with employees as (
    select
        id,
        department,
        substring(employee_code from 4)::integer as employee_number
    from public.profiles
    where role = 'employee'
      and employee_code ~ '^EMP0(0[1-9]|1[0-9]|20)$'
),

manager as (
    select id
    from public.profiles
    where employee_code = 'MGR001'
      and role = 'manager'
),

months as (
    select
        month_offset,
        (
            date_trunc(
                'month',
                now() at time zone 'Asia/Kolkata'
            ) - make_interval(months => month_offset)
        )::date as review_month
    from generate_series(0, 5) as month_offset
),

ratings as (
    select
        e.id as employee_id,
        m.id as manager_id,
        e.department,
        mo.review_month,

        (3 + mod(
            e.employee_number + mo.month_offset,
            3
        ))::smallint as output_quality,

        (2 + mod(
            e.employee_number * 3 + mo.month_offset,
            4
        ))::smallint as attendance,

        (3 + mod(
            e.employee_number * 2 + mo.month_offset,
            3
        ))::smallint as teamwork

    from employees e
    cross join manager m
    cross join months mo

    where mo.month_offset > 0
       or e.employee_number <= 12
)

insert into public.reviews (
    employee_id,
    manager_id,
    review_month,
    output_quality,
    attendance,
    teamwork,
    comment,
    created_at,
    updated_at
)

select
    employee_id,
    manager_id,
    review_month,
    output_quality,
    attendance,
    teamwork,

    concat(
        case
            when output_quality = 5 then
                'Consistently delivers accurate, high-quality work. '
            when output_quality = 4 then
                'Maintains good work quality with minor corrections. '
            else
                'Meets core expectations but should improve attention to detail. '
        end,

        case
            when attendance >= 4 then
                'Demonstrates reliable attendance and shift readiness. '
            when attendance = 3 then
                'Attendance is generally acceptable but could be more consistent. '
            else
                'Needs to improve punctuality and communicate scheduling issues early. '
        end,

        case
            when teamwork = 5 then
                'Actively supports colleagues and coordinates effectively. '
            when teamwork = 4 then
                'Collaborates well and contributes to team objectives. '
            else
                'Should communicate more proactively during team activities. '
        end,

        case department
            when 'Operations' then
                'Focus next month on accurate shift handovers.'
            when 'Quality' then
                'Continue strengthening inspection and documentation practices.'
            when 'Logistics' then
                'Prioritize timely dispatch coordination.'
            when 'Engineering' then
                'Maintain consistent preventive maintenance documentation.'
            when 'Administration' then
                'Improve follow-through on administrative tasks.'
            else
                'Focus on accurate inventory reconciliation.'
        end
    ),

    least(
        now(),
        (review_month::timestamp + interval '10 days')
            at time zone 'Asia/Kolkata'
    ),

    least(
        now(),
        (review_month::timestamp + interval '10 days')
            at time zone 'Asia/Kolkata'
    )

from ratings

on conflict (employee_id, review_month)
do nothing;

commit;