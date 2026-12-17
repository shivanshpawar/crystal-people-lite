import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const managerPassword = process.env.DEMO_MANAGER_PASSWORD;
const employeePassword = process.env.DEMO_EMPLOYEE_PASSWORD;

if (!url || !secretKey || !managerPassword || !employeePassword) {
  throw new Error('Missing required provisioning environment variables.');
}

if (
  managerPassword.length < 12 ||
  employeePassword.length < 12 ||
  managerPassword === employeePassword
) {
  throw new Error('Use distinct manager and employee passwords of at least 12 characters.');
}

const supabase = createClient(url, secretKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

const employees = [
  ['Aarav Sharma', 'Operations', 'Operations Executive'],
  ['Ananya Verma', 'Operations', 'Shift Coordinator'],
  ['Rohan Mehta', 'Operations', 'Warehouse Associate'],
  ['Priya Singh', 'Operations', 'Inventory Executive'],
  ['Karan Patel', 'Operations', 'Warehouse Associate'],
  ['Neha Gupta', 'Quality', 'Quality Executive'],
  ['Aditya Rao', 'Quality', 'Quality Inspector'],
  ['Ishita Das', 'Quality', 'Quality Analyst'],
  ['Vivek Nair', 'Logistics', 'Logistics Executive'],
  ['Sneha Roy', 'Logistics', 'Dispatch Coordinator'],
  ['Rahul Joshi', 'Logistics', 'Transport Executive'],
  ['Meera Shah', 'Logistics', 'Logistics Associate'],
  ['Arjun Kumar', 'Engineering', 'Maintenance Technician'],
  ['Kavya Iyer', 'Engineering', 'Maintenance Executive'],
  ['Siddharth Bose', 'Engineering', 'Refrigeration Technician'],
  ['Riya Kapoor', 'Administration', 'Admin Executive'],
  ['Dev Malhotra', 'Administration', 'Accounts Assistant'],
  ['Pooja Mishra', 'Administration', 'HR Coordinator'],
  ['Nikhil Sinha', 'Inventory', 'Inventory Associate'],
  ['Aditi Kulkarni', 'Inventory', 'Inventory Executive'],
];

const users = [
  {
    email: 'manager@crystalpeople.example',
    password: managerPassword,
    full_name: 'Vikram Sen',
    employee_code: 'MGR001',
    role: 'manager',
    department: 'Operations',
    job_title: 'Operations Manager',
  },

  ...employees.map(([name, department, title], index) => {
    const number = String(index + 1).padStart(3, '0');

    return {
      email: `employee${number}@crystalpeople.example`,
      password: employeePassword,
      full_name: name,
      employee_code: `EMP${number}`,
      role: 'employee',
      department,
      job_title: title,
    };
  }),
];

async function getExistingUsers() {
  const existing = new Map();
  let page = 1;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 100,
    });

    if (error) {
      throw error;
    }

    for (const user of data.users) {
      if (user.email) {
        existing.set(user.email.toLowerCase(), user);
      }
    }

    if (data.users.length < 100) {
      break;
    }

    page++;
  }

  return existing;
}

async function seedUsers() {
  const existingUsers = await getExistingUsers();

  let created = 0;
  let reused = 0;

  for (const user of users) {
    let authUser = existingUsers.get(user.email);

    if (!authUser) {
      const { data, error } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
      });

      if (error) {
        throw new Error(`${user.employee_code}: ${error.message}`);
      }

      authUser = data.user;

      if (!authUser) {
        throw new Error(`No auth user returned for ${user.employee_code}`);
      }

      created++;
    } else {
      reused++;
    }

    const { error } = await supabase.from('profiles').upsert(
      {
        id: authUser.id,
        full_name: user.full_name,
        employee_code: user.employee_code,
        role: user.role,
        department: user.department,
        job_title: user.job_title,
      },
      {
        onConflict: 'id',
      },
    );

    if (error) {
      throw new Error(`${user.employee_code}: ${error.message}`);
    }

    console.log(`[PASS] ${user.employee_code} - ${user.full_name}`);
  }

  console.log('\n===== USER PROVISIONING COMPLETE =====');
  console.log(`Created: ${created}`);
  console.log(`Reused: ${reused}`);
  console.log(`Total profiles: ${users.length}`);
}

seedUsers().catch((error) => {
  console.error('Provisioning failed:', error.message);
  process.exitCode = 1;
});
