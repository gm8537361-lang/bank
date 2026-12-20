import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BankProfile } from '../types';

export function formatCurrency(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return `${safe < 0 ? '-' : ''}${symbol}${formatted}`;
}

export function formatCompactCurrency(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}${symbol}${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}${symbol}${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}${symbol}${(abs / 1e3).toFixed(1)} K`;
  return `${sign}${symbol}${abs.toFixed(0)}`;
}

export function formatDate(dateStr?: string, fmt: 'DD/MM/YYYY' | 'YYYY-MM-DD' = 'DD/MM/YYYY'): string {
  if (!dateStr) return '—';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  if (fmt === 'YYYY-MM-DD') return clean;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function nowTimeHMS(): string {
  const now = new Date();
  return [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}

export function uid(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function generateCustomerId(existingCount: number): string {
  const seq = String(existingCount + 1).padStart(4, '0');
  const rand = String(Math.floor(10 + Math.random() * 89));
  return `IDR-C-${seq}${rand}`;
}

export function generateAccountNumber(existingCount: number): string {
  const base = 100100200 + existingCount * 73 + Math.floor(Math.random() * 40);
  return `IDR${String(base).padStart(11, '0')}`;
}

export function generateTransactionRef(): string {
  const stamp = todayISO().replace(/-/g, '').slice(2);
  const rand = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return `TXN-${stamp}-${rand}`;
}

export function generateLoanId(existingCount: number): string {
  return `LN-${new Date().getFullYear()}-${String(existingCount + 101).padStart(4, '0')}`;
}

export function generateEmployeeId(existingCount: number): string {
  return `EMP-${String(existingCount + 101).padStart(3, '0')}`;
}

/**
 * Standard reducing-balance EMI calculation.
 * EMI = P * r * (1+r)^n / ((1+r)^n - 1)
 */
export function calculateEMI(
  principal: number,
  annualInterestRate: number,
  durationMonths: number
): { emi: number; totalPayable: number; totalInterest: number } {
  const P = Math.max(0, principal);
  const n = Math.max(1, Math.round(durationMonths));
  const r = Math.max(0, annualInterestRate) / 12 / 100;

  if (r === 0) {
    const emi = Math.round((P / n) * 100) / 100;
    return { emi, totalPayable: Math.round(emi * n * 100) / 100, totalInterest: 0 };
  }

  const factor = Math.pow(1 + r, n);
  const rawEmi = (P * r * factor) / (factor - 1);
  const emi = Math.round(rawEmi * 100) / 100;
  const totalPayable = Math.round(emi * n * 100) / 100;
  const totalInterest = Math.round((totalPayable - P) * 100) / 100;
  return { emi, totalPayable, totalInterest };
}

/**
 * Deterministic SHA-256 salted password hashing (Web Crypto when available, pure JS fallback).
 * Never stores plain-text passwords in database records.
 */
export function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `idrisi_studio::${salt}::${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic mixing hash for non-HTTPS environments
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateMobile(mobile: string): boolean {
  return /^[0-9+\-\s]{10,15}$/.test(mobile.trim());
}

export function validatePinCode(pin: string): boolean {
  return /^\d{6}$/.test(pin.trim());
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const escape = (val: unknown): string => {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\r\n'
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function downloadPDFReport(
  filename: string,
  title: string,
  bankProfile: BankProfile,
  headers: string[],
  rows: (string | number | null | undefined)[][],
  summaryLine?: string
): void {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 37, 71);
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(bankProfile.bankName, 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${bankProfile.branchName} (${bankProfile.branchCode})  |  IFSC Demo: ${bankProfile.ifscDemoCode}`,
    14,
    17
  );
  doc.text(
    `${bankProfile.branchAddress}, ${bankProfile.city}, ${bankProfile.state} - ${bankProfile.pinCode}`,
    14,
    22
  );

  doc.setTextColor(184, 147, 58);
  doc.setFontSize(8);
  doc.text('DEMO DATA - NO REAL MONEY', pageWidth - 14, 11, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(title, 14, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(82, 96, 117);
  doc.text(
    `Generated on: ${new Date().toLocaleString('en-IN')}${summaryLine ? `   |   ${summaryLine}` : ''}`,
    14,
    42
  );

  autoTable(doc, {
    startY: 46,
    head: [headers],
    body: rows.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c)))),
    styles: { fontSize: 7.5, cellPadding: 2.5, textColor: [15, 23, 42] },
    headStyles: { fillColor: [15, 37, 71], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
