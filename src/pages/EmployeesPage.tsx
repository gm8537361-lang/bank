import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Eye, CalendarCheck2 } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { DataTable, ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { StatusText } from '../components/StatusText';
import { AttendanceStatus, EmployeeRecord, EmployeeStatus } from '../types';
import { createEmployee, markAttendance, updateEmployee } from '../services/bankStore';
import { formatCurrency, formatDate, todayISO, validateEmail } from '../utils/formatters';

export function EmployeesPage() {
  const { db, session, can, updateDb, notify } = useBank();
  const [tab, setTab] = useState<'directory' | 'attendance'>('directory');
  const [deptFilter, setDeptFilter] = useState('All');
  const [attDate, setAttDate] = useState(todayISO());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeRecord | null>(null);
  const [viewing, setViewing] = useState<EmployeeRecord | null>(null);

  const [form, setForm] = useState({
    name: '',
    designation: '',
    department: 'Branch Operations',
    mobile: '',
    email: '',
    joiningDate: todayISO(),
    salaryDemo: '50000',
    status: 'Active' as EmployeeStatus,
  });

  const departments = useMemo(() => {
    if (!db) return ['All'];
    return ['All', ...Array.from(new Set(db.employees.map((e) => e.department)))];
  }, [db]);

  const filtered = useMemo(() => {
    if (!db) return [];
    if (deptFilter === 'All') return db.employees;
    return db.employees.filter((e) => e.department === deptFilter);
  }, [db, deptFilter]);

  if (!db) return null;
  const canManage = can('employees.manage');
  const sym = db.appSettings.currencySymbol;
  const dateFmt = db.appSettings.dateFormat;

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      designation: '',
      department: 'Branch Operations',
      mobile: '',
      email: '',
      joiningDate: todayISO(),
      salaryDemo: '50000',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (e: EmployeeRecord) => {
    setEditing(e);
    setForm({
      name: e.name,
      designation: e.designation,
      department: e.department,
      mobile: e.mobile,
      email: e.email,
      joiningDate: e.joiningDate,
      salaryDemo: String(e.salaryDemo),
      status: e.status,
    });
    setModalOpen(true);
  };

  const handleSave = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validateEmail(form.email)) {
      notify('error', 'Invalid email', 'Enter a valid staff email.');
      return;
    }
    try {
      const payload = {
        ...form,
        salaryDemo: Number(form.salaryDemo) || 0,
      };
      if (editing) {
        updateDb(updateEmployee(db, session, editing.id, payload));
        notify('success', 'Employee updated', form.name);
      } else {
        updateDb(createEmployee(db, session, payload));
        notify('success', 'Employee added', form.name);
      }
      setModalOpen(false);
    } catch (err) {
      notify('error', 'Save failed', err instanceof Error ? err.message : 'Error.');
    }
  };

  const handleMarkAtt = (emp: EmployeeRecord, status: AttendanceStatus) => {
    try {
      updateDb(
        markAttendance(db, session, {
          employeeId: emp.employeeId,
          employeeName: emp.name,
          date: attDate,
          status,
          checkIn: status === 'Present' || status === 'Half Day' ? '09:15' : undefined,
        })
      );
      notify('success', 'Attendance updated', `${emp.name}: ${status}`);
    } catch (err) {
      notify('error', 'Cannot mark attendance', err instanceof Error ? err.message : 'Error.');
    }
  };

  const columns: ColumnDef<EmployeeRecord>[] = [
    {
      key: 'id',
      header: 'Employee ID',
      sortValue: (r) => r.employeeId,
      render: (r) => <span className="font-mono-num text-xs font-medium">{r.employeeId}</span>,
    },
    {
      key: 'name',
      header: 'Name & Designation',
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">{r.name}</p>
          <p className="text-[11px] text-slate-500">{r.designation}</p>
        </div>
      ),
    },
    {
      key: 'dept',
      header: 'Department',
      sortValue: (r) => r.department,
      render: (r) => <span className="text-xs">{r.department}</span>,
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (r) => (
        <div>
          <p className="text-xs font-mono-num">{r.mobile}</p>
          <p className="text-[11px] text-slate-500">{r.email}</p>
        </div>
      ),
    },
    {
      key: 'salary',
      header: 'Salary (Demo)',
      align: 'right',
      sortValue: (r) => r.salaryDemo,
      render: (r) => <span className="font-mono-num text-xs font-medium">{formatCurrency(r.salaryDemo, sym)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusText status={r.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewing(r)}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1627] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--idrisi-accent)]';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            Employee Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {db.employees.length} staff members · Demo monthly payroll:{' '}
            <span className="font-mono-num font-medium">
              {formatCurrency(db.employees.reduce((s, e) => s + e.salaryDemo, 0), sym)}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#0D1627]">
            <button
              type="button"
              onClick={() => setTab('directory')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === 'directory'
                  ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Staff Directory
            </button>
            <button
              type="button"
              onClick={() => setTab('attendance')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === 'attendance'
                  ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <CalendarCheck2 className="w-3.5 h-3.5" /> Attendance
            </button>
          </div>
          {canManage && tab === 'directory' && (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Add Employee
            </button>
          )}
        </div>
      </div>

      {tab === 'directory' ? (
        <DataTable
          data={filtered}
          columns={columns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search name, ID, designation, or dept..."
          searchFn={(r, q) =>
            [r.employeeId, r.name, r.designation, r.department, r.email]
              .join(' ')
              .toLowerCase()
              .includes(q)
          }
          toolbarExtra={
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1627]"
            >
              {departments.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          }
        />
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Daily Attendance Sheet</h3>
            <input
              type="date"
              value={attDate}
              onChange={(e) => setAttDate(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1627]"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-[#0D1627] border-b border-slate-200 dark:border-slate-800 text-xs">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Employee</th>
                  <th className="px-4 py-2.5 font-semibold">Department</th>
                  <th className="px-4 py-2.5 font-semibold">Recorded Status</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Mark Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {db.employees.map((emp) => {
                  const rec = db.attendance.find(
                    (a) => a.employeeId === emp.employeeId && a.date === attDate
                  );
                  return (
                    <tr key={emp.id}>
                      <td className="px-4 py-3 font-medium">
                        {emp.name}{' '}
                        <span className="font-mono-num text-slate-400">({emp.employeeId})</span>
                      </td>
                      <td className="px-4 py-3">{emp.department}</td>
                      <td className="px-4 py-3">
                        {rec ? <StatusText status={rec.status} /> : <span className="text-slate-400">Unmarked</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canManage ? (
                          <div className="inline-flex items-center gap-1">
                            {(['Present', 'Absent', 'Leave', 'Half Day'] as AttendanceStatus[]).map(
                              (st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleMarkAtt(emp, st)}
                                  className={`px-2 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                                    rec?.status === st
                                      ? 'bg-[var(--idrisi-primary)] text-white border-[var(--idrisi-primary)]'
                                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {st}
                                </button>
                              )
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Read only</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Employee Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Employee — ${editing.employeeId}` : 'Add New Employee'}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" form="emp-form" className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white cursor-pointer">
              Save Employee
            </button>
          </>
        }
      >
        <form id="emp-form" onSubmit={handleSave} className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Designation</label>
            <input required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Department</label>
            <input required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Mobile</label>
            <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Joining Date</label>
            <input type="date" required value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Salary Demo ({sym})</label>
            <input type="number" min="0" required value={form.salaryDemo} onChange={(e) => setForm({ ...form, salaryDemo: e.target.value })} className={`${inputCls} font-mono-num`} />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EmployeeStatus })} className={inputCls}>
              <option>Active</option>
              <option>On Leave</option>
              <option>Inactive</option>
            </select>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.name ?? ''} maxWidthClass="max-w-md">
        {viewing && (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-slate-500">Employee ID</dt><dd className="font-mono-num">{viewing.employeeId}</dd></div>
            <div><dt className="text-xs text-slate-500">Status</dt><dd><StatusText status={viewing.status} /></dd></div>
            <div><dt className="text-xs text-slate-500">Designation</dt><dd>{viewing.designation}</dd></div>
            <div><dt className="text-xs text-slate-500">Department</dt><dd>{viewing.department}</dd></div>
            <div><dt className="text-xs text-slate-500">Joining Date</dt><dd className="font-mono-num">{formatDate(viewing.joiningDate, dateFmt)}</dd></div>
            <div><dt className="text-xs text-slate-500">Salary (Demo)</dt><dd className="font-mono-num font-semibold">{formatCurrency(viewing.salaryDemo, sym)}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-slate-500">Contact</dt><dd className="text-xs">{viewing.mobile} · {viewing.email}</dd></div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
