import { Printer, Download } from 'lucide-react';
import { BankProfile, TransactionRecord } from '../types';
import { downloadCSV, formatCurrency, formatDate } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';
import { Modal } from './Modal';

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  transaction: TransactionRecord | null;
  bankProfile: BankProfile;
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD';
  currencySymbol: string;
}

export function ReceiptModal({
  open,
  onClose,
  transaction,
  bankProfile,
  dateFormat,
  currencySymbol,
}: ReceiptModalProps) {
  if (!transaction) return null;

  const handleExportCSV = () => {
    downloadCSV(
      `receipt-${transaction.referenceId}`,
      [
        'Reference ID',
        'Date',
        'Time',
        'Account Number',
        'Destination Account',
        'Customer ID',
        'Account Holder',
        'Type',
        'Amount',
        'Balance Before',
        'Balance After',
        'Channel',
        'Performed By',
        'Status',
        'Description',
        'Notice',
      ],
      [
        [
          transaction.referenceId,
          transaction.date,
          transaction.time,
          transaction.accountNumber,
          transaction.toAccountNumber ?? '',
          transaction.customerId,
          transaction.accountHolderName,
          transaction.transactionType,
          transaction.amount,
          transaction.balanceBefore,
          transaction.balanceAfter,
          transaction.channel,
          transaction.performedBy,
          transaction.status,
          transaction.description,
          'DEMO TRANSACTION - NO REAL MONEY MOVED',
        ],
      ]
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Transaction Receipt"
      subtitle={`Reference ID: ${transaction.referenceId}`}
      maxWidthClass="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Receipt
          </button>
        </>
      }
    >
      <div className="print-area space-y-5">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo logoDataUrl={bankProfile.logoDataUrl} size={40} />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {bankProfile.bankName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {bankProfile.branchName} · {bankProfile.branchCode}
              </p>
              <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                IFSC Demo: {bankProfile.ifscDemoCode}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 px-3 py-2 text-center text-xs font-semibold text-amber-800 dark:text-amber-300">
          DEMO TRANSACTION – NO REAL MONEY MOVED
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Reference ID</dt>
            <dd className="font-mono-num font-medium text-slate-900 dark:text-slate-100">
              {transaction.referenceId}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Date & Time</dt>
            <dd className="font-mono-num text-slate-900 dark:text-slate-100">
              {formatDate(transaction.date, dateFormat)} · {transaction.time}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Account Holder</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {transaction.accountHolderName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Account Number</dt>
            <dd className="font-mono-num text-slate-900 dark:text-slate-100">
              {transaction.accountNumber}
            </dd>
          </div>
          {transaction.toAccountNumber && (
            <div className="col-span-2">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Counterparty Account</dt>
              <dd className="font-mono-num text-slate-900 dark:text-slate-100">
                {transaction.toAccountNumber}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Transaction Type</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {transaction.transactionType}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Status</dt>
            <dd className="font-medium text-emerald-700 dark:text-emerald-400">
              {transaction.status}
            </dd>
          </div>
        </dl>

        <div className="rounded-lg bg-slate-50 dark:bg-[#0D1627] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Balance Before</span>
            <span className="font-mono-num">
              {formatCurrency(transaction.balanceBefore, currencySymbol)}
            </span>
          </div>
          <div className="flex items-center justify-between text-base font-semibold text-slate-900 dark:text-slate-100">
            <span>Amount ({transaction.transactionType})</span>
            <span className="font-mono-num">
              {formatCurrency(transaction.amount, currencySymbol)}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
            <span>Closing Demo Balance</span>
            <span className="font-mono-num">
              {formatCurrency(transaction.balanceAfter, currencySymbol)}
            </span>
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
          <p>
            <span className="font-medium text-slate-700 dark:text-slate-300">Remarks:</span>{' '}
            {transaction.description}
          </p>
          <p>
            <span className="font-medium text-slate-700 dark:text-slate-300">Processed By:</span>{' '}
            {transaction.performedBy} · {transaction.channel}
          </p>
        </div>
      </div>
    </Modal>
  );
}
