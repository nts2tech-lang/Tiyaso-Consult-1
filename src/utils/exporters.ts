import type {
  ActivityLog,
  Appointment,
  ContactInquiry,
  NewsletterSubscriber,
  ServiceItem,
} from '../types/advisory';

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel DDE safety)
 * and applies RFC 4180 quoting.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function rowsToCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

export function buildActivityLogsCsv(logs: ActivityLog[]): string {
  const headers = [
    'Log ID',
    'Timestamp (ISO)',
    'Actor Email',
    'Role',
    'Action',
    'Resource',
    'Severity',
    'Region',
    'Details',
  ];
  const rows = logs.map((log) => [
    log.id,
    log.timestamp,
    log.actorEmail,
    log.actorRole,
    log.action,
    log.resource,
    log.severity,
    log.region,
    log.details,
  ]);
  return rowsToCsv(headers, rows);
}

export function buildMonthlyPerformanceCsv(params: {
  monthLabel: string;
  appointments: Appointment[];
  inquiries: ContactInquiry[];
  subscribers: NewsletterSubscriber[];
  services: ServiceItem[];
}): string {
  const { monthLabel, appointments, inquiries, subscribers, services } = params;
  const verticals: { slug: ServiceItem['vertical']; label: string }[] = [
    { slug: 'business-growth', label: 'Business Growth & Development' },
    { slug: 'play-school', label: 'Play School Setup & Development' },
    { slug: 'election-campaign', label: 'Election Campaign & Political Consulting' },
    { slug: 'ngo-growth', label: 'NGO Growth & Development' },
  ];

  const headers = [
    'Reporting Period',
    'Business Vertical',
    'Active Services',
    'Total Appointments',
    'Confirmed / Completed',
    'Pending Appointments',
    'Contact Inquiries',
    'Newsletter Subscribers (Total)',
  ];

  const rows = verticals.map((v) => {
    const verticalServices = services.filter((s) => s.vertical === v.slug && s.active);
    const verticalApts = appointments.filter((a) => a.vertical === v.slug);
    const confirmedOrDone = verticalApts.filter(
      (a) => a.status === 'confirmed' || a.status === 'completed'
    ).length;
    const pending = verticalApts.filter((a) => a.status === 'pending').length;
    const verticalInq = inquiries.filter((i) => i.vertical === v.slug).length;

    return [
      monthLabel,
      v.label,
      verticalServices.length,
      verticalApts.length,
      confirmedOrDone,
      pending,
      verticalInq,
      subscribers.filter((s) => s.active).length,
    ];
  });

  return rowsToCsv(headers, rows);
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
