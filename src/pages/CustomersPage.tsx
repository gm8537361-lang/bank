import React, { useMemo, useState } from 'react';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { DataTable, ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { StatusText } from '../components/StatusText';
import { CustomerRecord, CustomerStatus } from '../types';
import { createCustomer, deleteCustomer, updateCustomer } from '../services/bankStore';
import {
  formatCurrency,
  formatDate,
  todayISO,
  validateEmail,
  validateMobile,
  validatePinCode,
} from '../utils/formatters';

type CustomerFormState = Omit<CustomerRecord, 'id' | 'customerId' | 'createdAt' | 'updatedAt'>;

const EMPTY_FORM: CustomerFormState = {
  fullName: '',
  fatherName: '',
  motherName: '',
  dateOfBirth: '1992-01-01',
  gender: 'Male',
  mobileNumber: '',
  email: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  occupation: '',
  registrationDate: todayISO(),
  status: 'Active',
};

export function CustomersPage() {
  const { db, session, can, updateDb, notify, askConfirm } = useBank();
  const [statusFilter, setStatusFilter] = useState<'All' | CustomerStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRecord | null>(null);
  const [viewing, setViewing] = useState<CustomerRecord | null>(null);
  const [form, setForm] = useState<CustomerFormState>(EMPTY_FORM);

  const filtered = useMemo(() => {
    if (!db) return [];
    if (statusFilter === 'All') return db.customers;
    return db.customers.filter((c) => c.status === statusFilter);
  }, [db, statusFilter]);

  if (!db) return null;
  const canManage = can('customers.manage');
  const canDelete = can('customers.delete');
  const sym = db.appSettings.currencySymbol;
  const dateFmt = db.appSettings.dateFormat;

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, registrationDate: todayISO() });
    setModalOpen(true);
  };

  const openEdit = (c: CustomerRecord) => {
    setEditing(c);
    setForm({
      fullName: c.fullName,
      fatherName: c.fatherName,
      motherName: c.motherName,
      dateOfBirth: c.dateOfBirth,
      gender: c.gender,
      mobileNumber: c.mobileNumber,
      email: c.email,
      address: c.address,
      city: c.city,
      state: c.state,
      pinCode: c.pinCode,
      occupation: c.occupation,
      registrationDate: c.registrationDate,
      status: c.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.fatherName.trim() || !form.motherName.trim()) {
      notify('error', 'Missing required fields', 'Full Name, Father Name, and Mother Name are required.');
      return;
    }
    if (!validateMobile(form.mobileNumber)) {
      notify('error', 'Invalid mobile number', 'Enter a valid 10–15 digit phone number.');
      return;
    }
    if (!validateEmail(form.email)) {
      notify('error', 'Invalid email', 'Enter a valid email address.');
      return;
    }
    if (!validatePinCode(form.pinCode)) {
      notify('error', 'Invalid PIN code', 'PIN Code must be 6 digits.');
      return;
    }

    try {
      if (editing) {
        updateDb(updateCustomer(db, session, editing.id, form));
        notify('success', 'Customer updated', `${form.fullName} saved.`);
      } else {
        const res = createCustomer(db, session, form);
        updateDb(res.nextDb);
        notify('success', 'Customer added', `Assigned ID: ${res.customer.customerId}`);
      }
      setModalOpen(false);
    } catch (err) {
      notify('error', 'Operation failed', err instanceof Error ? err.message : 'Unable to save.');
    }
  };

  const handleDelete = (c: CustomerRecord) => {
    askConfirm({
      title: 'Delete Customer',
      message: `Delete ${c.fullName} (${c.customerId})? Safe dependency checks ensure linked active accounts or loans block deletion.`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        try {
          updateDb(deleteCustomer(db, session, c.id));
          notify('success', 'Customer deleted', `${c.customerId} removed.`);
        } catch (err) {
          notify('error', 'Cannot delete customer', err instanceof Error ? err.message : 'Check dependencies.');
        }
      },
    });
  };

  const columns: ColumnDef<CustomerRecord>[] = [
    {
      key: 'customerId',
      header: 'Customer ID',
      sortValue: (r) => r.customerId,
      render: (r) => <span className="font-mono-num text-xs font-medium">{r.customerId}</span>,
    },
    {
      key: 'fullName',
      header: 'Full Name',
      sortValue: (r) => r.fullName,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{r.fullName}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{r.occupation}</p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (r) => (
        <div>
          <p className="text-xs font-mono-num">{r.mobileNumber}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{r.email}</p>
        </div>
      ),
    },
    {
      key: 'city',
      header: 'City / State',
      sortValue: (r) => r.city,
      render: (r) => (
        <span className="text-xs">
          {r.city}, {r.state}
        </span>
      ),
    },
    {
      key: 'regDate',
      header: 'Registered',
      sortValue: (r) => r.registrationDate,
      render: (r) => <span className="text-xs font-mono-num">{formatDate(r.registrationDate, dateFmt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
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
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="View Profile"
          >
            <Eye className="w-4 h-4" />
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="p-1.5 rounded-md text-slate-500 hover:text-[var(--idrisi-secondary)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Edit Customer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => handleDelete(r)}
              className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              title="Delete Customer"
            >
              <Trash2 className="w-4 h-4" />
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
            Customer Directory
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {db.customers.length} fictional customer records · Safe dependency checks on deletion
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        )}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by name, ID, city, or phone..."
        searchFn={(r, q) =>
          [r.customerId, r.fullName, r.mobileNumber, r.email, r.city, r.occupation]
            .join(' ')
            .toLowerCase()
            .includes(q)
        }
        toolbarExtra={
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D1627]">
            {(['All', 'Active', 'KYC Pending', 'Inactive'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
      />

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Customer — ${editing.customerId}` : 'Register New Customer'}
        subtitle="All fields are validated before saving to the demo database."
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="customer-form"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer"
            >
              {editing ? 'Save Changes' : 'Create Customer'}
            </button>
          </>
        }
      >
        <form id="customer-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Full Name *</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Father Name *</label>
            <input required value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Mother Name *</label>
            <input required value={form.motherName} onChange={(e) => setForm({ ...form, motherName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Date of Birth *</label>
            <input type="date" required value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as CustomerRecord['gender'] })} className={inputCls}>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Mobile Number *</label>
            <input required value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} placeholder="+91 98100 00000" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Email *</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Occupation *</label>
            <input required value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Address *</label>
            <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">City *</label>
            <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">State *</label>
            <input required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">PIN Code (6 digits) *</label>
            <input required maxLength={6} value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })} className={`${inputCls} font-mono-num`} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Customer Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CustomerStatus })} className={inputCls}>
              <option>Active</option>
              <option>KYC Pending</option>
              <option>Inactive</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* View Profile Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? viewing.fullName : ''}
        subtitle={viewing ? `${viewing.customerId} · Registered ${formatDate(viewing.registrationDate, dateFmt)}` : ''}
        maxWidthClass="max-w-3xl"
      >
        {viewing && (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div><dt className="text-xs text-slate-500">Status</dt><dd className="mt-0.5"><StatusText status={viewing.status} /></dd></div>
              <div><dt className="text-xs text-slate-500">Father Name</dt><dd className="font-medium">{viewing.fatherName}</dd></div>
              <div><dt className="text-xs text-slate-500">Mother Name</dt><dd className="font-medium">{viewing.motherName}</dd></div>
              <div><dt className="text-xs text-slate-500">Date of Birth</dt><dd className="font-mono-num">{formatDate(viewing.dateOfBirth, dateFmt)}</dd></div>
              <div><dt className="text-xs text-slate-500">Gender</dt><dd>{viewing.gender}</dd></div>
              <div><dt className="text-xs text-slate-500">Occupation</dt><dd>{viewing.occupation}</dd></div>
              <div><dt className="text-xs text-slate-500">Mobile</dt><dd className="font-mono-num">{viewing.mobileNumber}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Email</dt><dd>{viewing.email}</dd></div>
              <div className="col-span-2 sm:col-span-3">
                <dt className="text-xs text-slate-500">Address</dt>
                <dd>{viewing.address}, {viewing.city}, {viewing.state} - {viewing.pinCode}</dd>
              </div>
            </dl>

            <div>
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Linked Demo Accounts
              </h4>
              {db.accounts.filter((a) => a.customerId === viewing.customerId).length === 0 ? (
                <p className="text-xs text-slate-500">No linked accounts.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {db.accounts
                    .filter((a) => a.customerId === viewing.customerId)
                    .map((a) => (
                      <div key={a.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-mono-num font-medium">{a.accountNumber}</span>
                          <span className="text-slate-500"> · {a.accountType}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <StatusText status={a.status} />
                          <span className="font-mono-num font-semibold">{formatCurrency(a.currentBalance, sym)}</span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Recent Customer History
              </h4>
              {db.transactions.filter((t) => t.customerId === viewing.customerId).length === 0 ? (
                <p className="text-xs text-slate-500">No transactions recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg max-h-52 overflow-y-auto">
                  {db.transactions
                    .filter((t) => t.customerId === viewing.customerId)
                    .slice(0, 8)
                    .map((t) => (
                      <div key={t.id} className="px-4 py-2 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-mono-num">{t.referenceId}</span>
                          <span className="text-slate-500"> · {t.transactionType} · {formatDate(t.date, dateFmt)}</span>
                        </div>
                        <span className="font-mono-num font-medium">{formatCurrency(t.amount, sym)}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
