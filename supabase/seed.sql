-- IDRISI BANK STUDIO — Fictional Demo Seed Data for Supabase PostgreSQL

INSERT INTO public.roles (id, name, description) VALUES
  ('super_admin', 'Super Admin', 'Full administrative control over branch operations, users, theme, and database.'),
  ('branch_manager', 'Branch Manager', 'Oversees customers, accounts, loan approvals, employees, cash, and reports.'),
  ('cashier', 'Cashier', 'Processes deposits, withdrawals, transfers, and daily cash registers.'),
  ('accountant', 'Accountant', 'Manages ledgers, cash reconciliation, financial reports, and audit logs.'),
  ('employee', 'Employee', 'Handles customer onboarding, account creation, and loan intake.'),
  ('read_only', 'Read Only User', 'Inspection-only access across branch records and reports.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.branches (branch_code, branch_name, ifsc_demo_code, city, state, manager_name, status) VALUES
  ('IDR0001', 'Connaught Place Main Branch', 'IDRI0DEMO01', 'New Delhi', 'Delhi', 'Tariq Mahmood Idrisi', 'Active'),
  ('IDR0002', 'Hazratganj Commercial Branch', 'IDRI0DEMO02', 'Lucknow', 'Uttar Pradesh', 'Nadia Qureshi', 'Active'),
  ('IDR0003', 'Bandra Corporate Desk', 'IDRI0DEMO03', 'Mumbai', 'Maharashtra', 'Rohan Deshmukh', 'Active')
ON CONFLICT (branch_code) DO NOTHING;

INSERT INTO public.bank_profile (
  id, bank_name, tagline, branch_name, branch_code, ifsc_demo_code,
  branch_address, city, state, pin_code, contact_number, email, manager_name, opening_date
) VALUES (
  'bank_main_01',
  'IDRISI BANK STUDIO',
  'Trusted Branch Banking Operations — Independent Demo Edition',
  'Connaught Place Main Branch',
  'IDR0001',
  'IDRI0DEMO01',
  'Plot 14, Outer Circle, Institutional Plaza, Connaught Place',
  'New Delhi',
  'Delhi',
  '110001',
  '+91 11 4000 8820',
  'branch.cp@idrisi-demo.bank',
  'Tariq Mahmood Idrisi',
  '2016-04-12'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.customers (
  customer_id, full_name, father_name, mother_name, date_of_birth, gender,
  mobile_number, email, address, city, state, pin_code, occupation, registration_date, status
) VALUES
  ('IDR-C-1001', 'Aarav Sharma', 'Rajesh Sharma', 'Sunita Sharma', '1990-03-14', 'Male', '+91 98101 22310', 'aarav.sharma@demo.example', '24 Karol Bagh Lane', 'New Delhi', 'Delhi', '110005', 'Software Architect', '2023-02-10', 'Active'),
  ('IDR-C-1002', 'Fatima Zahra Khan', 'Salman Khan', 'Rukhsana Begum', '1988-11-22', 'Female', '+91 98202 33412', 'fatima.khan@demo.example', '12 Gomti Nagar Extension', 'Lucknow', 'Uttar Pradesh', '226010', 'Medical Consultant', '2023-03-04', 'Active'),
  ('IDR-C-1003', 'Rohan Malhotra', 'Vikram Malhotra', 'Kavita Malhotra', '1985-07-08', 'Male', '+91 98303 44519', 'rohan.malhotra@demo.example', '88 Linking Road, Bandra West', 'Mumbai', 'Maharashtra', '400050', 'Textile Exporter', '2023-04-19', 'Active'),
  ('IDR-C-1004', 'Priya Nair', 'Suresh Nair', 'Lakshmi Nair', '1994-01-30', 'Female', '+91 98404 55621', 'priya.nair@demo.example', '41 Indiranagar 100ft Road', 'Bengaluru', 'Karnataka', '560038', 'Product Designer', '2023-05-12', 'Active'),
  ('IDR-C-1005', 'Bilal Ahmed Qureshi', 'Nadeem Qureshi', 'Shabnam Qureshi', '1991-09-18', 'Male', '+91 98505 66732', 'bilal.qureshi@demo.example', '7 Banjara Hills Road 12', 'Hyderabad', 'Telangana', '500034', 'Civil Engineer', '2023-06-28', 'Active'),
  ('IDR-C-1006', 'Sneha Patel', 'Dinesh Patel', 'Meena Patel', '1987-05-25', 'Female', '+91 98606 77843', 'sneha.patel@demo.example', '55 Satellite Road', 'Ahmedabad', 'Gujarat', '380015', 'Chartered Accountant', '2023-07-15', 'Active'),
  ('IDR-C-1007', 'Arjun Verma', 'Manoj Verma', 'Pooja Verma', '1996-12-02', 'Male', '+91 98707 88954', 'arjun.verma@demo.example', '19 Civil Lines', 'Jaipur', 'Rajasthan', '302006', 'University Lecturer', '2023-08-22', 'Active'),
  ('IDR-C-1008', 'Aisha Siddiqui', 'Khalid Siddiqui', 'Nasreen Siddiqui', '1992-06-11', 'Female', '+91 98808 99065', 'aisha.siddiqui@demo.example', '33 Park Street', 'Kolkata', 'West Bengal', '700016', 'Hospital Administrator', '2023-09-10', 'Active'),
  ('IDR-C-1009', 'Karan Singhania', 'Harsh Singhania', 'Rekha Singhania', '1982-10-04', 'Male', '+91 98909 10176', 'karan.singhania@demo.example', '10 Koregaon Park', 'Pune', 'Maharashtra', '411001', 'Logistics Director', '2024-01-14', 'Active'),
  ('IDR-C-1010', 'Neha Joshi', 'Prakash Joshi', 'Asha Joshi', '1995-02-27', 'Female', '+91 97110 21287', 'neha.joshi@demo.example', '64 Sector 17 Plaza', 'Chandigarh', 'Chandigarh', '160017', 'Pharmacist', '2024-02-20', 'Active'),
  ('IDR-C-1011', 'Yusuf Raza Merchant', 'Iqbal Merchant', 'Yasmin Merchant', '1984-08-19', 'Male', '+91 97211 32398', 'yusuf.merchant@demo.example', '16 Arera Colony', 'Bhopal', 'Madhya Pradesh', '462016', 'Retail Business Owner', '2024-04-06', 'Active'),
  ('IDR-C-1012', 'Divya Menon', 'Gopal Menon', 'Radha Menon', '1993-04-09', 'Female', '+91 97312 43409', 'divya.menon@demo.example', '28 Vijay Nagar', 'Indore', 'Madhya Pradesh', '452010', 'Research Analyst', '2024-06-11', 'KYC Pending'),
  ('IDR-C-1013', 'Siddharth Kulkarni', 'Nitin Kulkarni', 'Seema Kulkarni', '1989-11-05', 'Male', '+91 97413 54510', 'siddharth.k@demo.example', '5 Athwa Lines', 'Surat', 'Gujarat', '395007', 'Jewellery Wholesaler', '2024-08-18', 'Active'),
  ('IDR-C-1014', 'Zoya Mirza', 'Rehan Mirza', 'Farah Mirza', '1997-07-16', 'Female', '+91 97514 65621', 'zoya.mirza@demo.example', '72 Sector 62', 'Noida', 'Uttar Pradesh', '201309', 'Digital Strategist', '2025-01-09', 'Active'),
  ('IDR-C-1015', 'Vikramaditya Rao', 'Raghav Rao', 'Sujata Rao', '1979-03-29', 'Male', '+91 97615 76732', 'vikram.rao@demo.example', '39 Dharampeth', 'Nagpur', 'Maharashtra', '440010', 'Industrial Supplier', '2025-03-24', 'Inactive')
ON CONFLICT (customer_id) DO NOTHING;

INSERT INTO public.accounts (
  account_number, customer_id, account_holder_name, account_type, opening_date,
  opening_balance, current_balance, interest_rate, status, branch_code
) VALUES
  ('IDR10010020101', 'IDR-C-1001', 'Aarav Sharma', 'Savings', '2023-02-12', 125000, 284500, 4.00, 'Active', 'IDR0001'),
  ('IDR10010020102', 'IDR-C-1002', 'Fatima Zahra Khan', 'Savings', '2023-03-06', 210000, 412800, 4.00, 'Active', 'IDR0001'),
  ('IDR10010020103', 'IDR-C-1003', 'Rohan Malhotra', 'Current', '2023-04-21', 500000, 1245000, 0.00, 'Active', 'IDR0001'),
  ('IDR10010020104', 'IDR-C-1004', 'Priya Nair', 'Recurring Deposit', '2023-05-15', 60000, 198000, 6.50, 'Active', 'IDR0001'),
  ('IDR10010020105', 'IDR-C-1005', 'Bilal Ahmed Qureshi', 'Savings', '2023-07-01', 85000, 173250, 4.00, 'Active', 'IDR0001'),
  ('IDR10010020106', 'IDR-C-1006', 'Sneha Patel', 'Fixed Deposit', '2023-07-20', 800000, 862000, 7.25, 'Active', 'IDR0001'),
  ('IDR10010020107', 'IDR-C-1007', 'Arjun Verma', 'Savings', '2023-08-24', 45000, 92400, 4.00, 'Active', 'IDR0001'),
  ('IDR10010020108', 'IDR-C-1008', 'Aisha Siddiqui', 'Savings', '2023-09-12', 140000, 265900, 4.00, 'Active', 'IDR0001'),
  ('IDR10010020109', 'IDR-C-1009', 'Karan Singhania', 'Current', '2024-01-16', 950000, 1890000, 0.00, 'Active', 'IDR0001'),
  ('IDR10010020110', 'IDR-C-1010', 'Neha Joshi', 'Recurring Deposit', '2024-02-22', 30000, 118500, 6.50, 'Active', 'IDR0001'),
  ('IDR10010020111', 'IDR-C-1011', 'Yusuf Raza Merchant', 'Current', '2024-04-08', 420000, 745600, 0.00, 'Active', 'IDR0001'),
  ('IDR10010020112', 'IDR-C-1012', 'Divya Menon', 'Savings', '2024-06-14', 25000, 48200, 4.00, 'Frozen', 'IDR0001'),
  ('IDR10010020113', 'IDR-C-1013', 'Siddharth Kulkarni', 'Fixed Deposit', '2024-08-20', 600000, 643500, 7.25, 'Active', 'IDR0001'),
  ('IDR10010020114', 'IDR-C-1014', 'Zoya Mirza', 'Savings', '2025-01-12', 52000, 134700, 4.00, 'Active', 'IDR0001'),
  ('IDR10010020115', 'IDR-C-1015', 'Vikramaditya Rao', 'Current', '2025-03-26', 180000, 18000, 0.00, 'Dormant', 'IDR0001')
ON CONFLICT (account_number) DO NOTHING;

INSERT INTO public.employees (employee_id, name, designation, department, mobile, email, joining_date, salary_demo, status) VALUES
  ('EMP-101', 'Tariq Mahmood Idrisi', 'Branch Manager', 'Branch Operations', '+91 98111 00101', 'tariq.idrisi@idrisi-demo.bank', '2016-04-12', 145000, 'Active'),
  ('EMP-102', 'Zainab Idrisi', 'System Administrator', 'Administration', '+91 98111 00102', 'zainab.idrisi@idrisi-demo.bank', '2017-01-18', 132000, 'Active'),
  ('EMP-103', 'Imran Siddiqui', 'Senior Head Cashier', 'Cash & Teller', '+91 98111 00103', 'imran.siddiqui@idrisi-demo.bank', '2018-06-04', 68000, 'Active'),
  ('EMP-104', 'Ananya Kulkarni', 'Chief Accountant', 'Accounts & Audit', '+91 98111 00104', 'ananya.kulkarni@idrisi-demo.bank', '2019-03-11', 92000, 'Active'),
  ('EMP-105', 'Farhan Ansari', 'Customer Service Officer', 'Customer Desk', '+91 98111 00105', 'farhan.ansari@idrisi-demo.bank', '2020-09-14', 54000, 'Active'),
  ('EMP-106', 'Meera Nair', 'Internal Compliance Officer', 'Internal Audit', '+91 98111 00106', 'meera.nair@idrisi-demo.bank', '2021-05-22', 88000, 'Active'),
  ('EMP-107', 'Deepak Tiwari', 'Loan Processing Officer', 'Credit & Loans', '+91 98111 00107', 'deepak.tiwari@idrisi-demo.bank', '2022-02-01', 62000, 'On Leave'),
  ('EMP-108', 'Sana Mirza', 'Junior Teller Associate', 'Cash & Teller', '+91 98111 00108', 'sana.mirza@idrisi-demo.bank', '2023-11-08', 41000, 'Active')
ON CONFLICT (employee_id) DO NOTHING;

INSERT INTO public.theme_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;
