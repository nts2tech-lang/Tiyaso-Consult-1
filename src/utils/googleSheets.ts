import type {
  Appointment,
  ContactInquiry,
  NewsletterSubscriber,
  PackageEnquiry,
} from '../types/advisory';
import {
  googleSheetLeadPayloadSchema,
  type ValidatedCsrDonorInquiryValues,
} from './enquirySchemas';

export const DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbyGDLUJHwkLEuqFo_GMoqOu6Xo5xDekRsRgUSF9KKQsz43TxkeS0gnKSIkVavvpqXmF/exec';

const DEPRECATED_GOOGLE_SHEETS_WEBHOOK_URLS = new Set<string>([
  'https://script.google.com/macros/s/AKfycbxZlukac3YZzbXI0fbfZKHsOtbAkzshLTNK7swsarKMlvLBQQ1Q6U2BWxENEpNK1uh3/exec',
]);

/**
 * Resolves the active Google Sheets webhook URL.
 * Automatically upgrades undefined or superseded default deployment URLs to the
 * latest active Web App URL, while honoring an explicit empty string (disabled)
 * or any newly saved custom URL.
 */
export function resolveGoogleSheetsWebhookUrl(
  configuredUrl: string | undefined
): string {
  if (configuredUrl === undefined) {
    return DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL;
  }
  const trimmed = configuredUrl.trim();
  if (!trimmed) {
    return '';
  }
  if (DEPRECATED_GOOGLE_SHEETS_WEBHOOK_URLS.has(trimmed)) {
    return DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL;
  }
  return trimmed;
}

export type GoogleSheetLeadType =
  | 'Package Enquiry'
  | 'Contact Inquiry'
  | 'CSR / Donor Inquiry'
  | 'Consultation Booking'
  | 'Newsletter Signup'
  | 'Test Lead';

export interface GoogleSheetLeadPayload {
  timestamp: string;
  date: string;
  referenceCode: string;
  leadType: GoogleSheetLeadType;
  name: string;
  phone: string;
  email: string;
  city: string;
  category: string;
  packageName: string;
  price: string;
  message: string;
  status: string;
  sourceUrl: string;
}

/**
 * Validates that a Google Sheets Apps Script webhook URL is either empty (disabled)
 * or a valid HTTPS Google Apps Script Web App endpoint (/macros/s/.../exec).
 */
export function isValidGoogleSheetsWebhookUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 400) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'script.google.com' &&
      /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

function formatIstDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return iso;
  }
}

function getSafeSourceUrl(): string {
  if (typeof window !== 'undefined' && window.location?.href) {
    return window.location.href;
  }
  return 'https://tiyaso.com';
}

export function buildPackageEnquirySheetPayload(
  enquiry: PackageEnquiry
): GoogleSheetLeadPayload {
  return {
    timestamp: enquiry.createdAt,
    date: formatIstDateTime(enquiry.createdAt),
    referenceCode: enquiry.referenceCode,
    leadType: 'Package Enquiry',
    name: enquiry.fullName,
    phone: enquiry.phone,
    email: enquiry.email,
    city: enquiry.city,
    category: enquiry.categoryName,
    packageName: enquiry.packageName,
    price: enquiry.packagePriceLabel,
    message: enquiry.message,
    status: enquiry.status,
    sourceUrl: getSafeSourceUrl(),
  };
}

export function buildContactInquirySheetPayload(
  inquiry: ContactInquiry
): GoogleSheetLeadPayload {
  return {
    timestamp: inquiry.createdAt,
    date: formatIstDateTime(inquiry.createdAt),
    referenceCode: inquiry.id,
    leadType: 'Contact Inquiry',
    name: inquiry.name,
    phone: inquiry.phone || '',
    email: inquiry.email,
    city: '',
    category: inquiry.vertical || 'general',
    packageName: inquiry.subject,
    price: '',
    message: inquiry.message,
    status: inquiry.status,
    sourceUrl: getSafeSourceUrl(),
  };
}

export function buildCsrDonorInquirySheetPayload(
  inquiry: ContactInquiry,
  details: ValidatedCsrDonorInquiryValues
): GoogleSheetLeadPayload {
  const contactDisplay = details.designation
    ? `${details.contactName} (${details.designation})`
    : details.contactName;
  return {
    timestamp: inquiry.createdAt,
    date: formatIstDateTime(inquiry.createdAt),
    referenceCode: inquiry.id,
    leadType: 'CSR / Donor Inquiry',
    name: contactDisplay.slice(0, 120),
    phone: details.phone.slice(0, 32),
    email: details.email,
    city: `${details.organizationName} · ${details.geography}`.slice(0, 120),
    category: `${details.donorType} · ${details.focusArea}`.slice(0, 120),
    packageName: 'CSR Companies & Donors Partnership Inquiry',
    price: details.budgetBand.slice(0, 120),
    message: inquiry.message.slice(0, 2500),
    status: inquiry.status,
    sourceUrl: getSafeSourceUrl(),
  };
}

export function buildAppointmentSheetPayload(
  appointment: Appointment
): GoogleSheetLeadPayload {
  const details = [
    `Date: ${appointment.preferredDate} (${appointment.preferredSlot})`,
    appointment.organization ? `Org: ${appointment.organization}` : '',
    appointment.notes || '',
  ]
    .filter(Boolean)
    .join(' | ');

  return {
    timestamp: appointment.createdAt,
    date: formatIstDateTime(appointment.createdAt),
    referenceCode: appointment.referenceCode,
    leadType: 'Consultation Booking',
    name: appointment.clientName,
    phone: appointment.clientPhone,
    email: appointment.clientEmail,
    city: appointment.organization || '',
    category: appointment.vertical,
    packageName: appointment.serviceTitle || appointment.vertical,
    price: '',
    message: details,
    status: appointment.status,
    sourceUrl: getSafeSourceUrl(),
  };
}

export function buildNewsletterSubscriberSheetPayload(
  subscriber: NewsletterSubscriber
): GoogleSheetLeadPayload {
  return {
    timestamp: subscriber.subscribedAt,
    date: formatIstDateTime(subscriber.subscribedAt),
    referenceCode: subscriber.id,
    leadType: 'Newsletter Signup',
    name: 'Newsletter Subscriber',
    phone: '',
    email: subscriber.email,
    city: '',
    category: 'Newsletter',
    packageName: 'Footer Newsletter Subscription',
    price: '',
    message: 'Subscribed via TiyaSo Advisory footer newsletter signup.',
    status: subscriber.active ? 'Active' : 'Inactive',
    sourceUrl: getSafeSourceUrl(),
  };
}

export function buildTestLeadSheetPayload(actorEmail: string): GoogleSheetLeadPayload {
  const now = new Date().toISOString();
  return {
    timestamp: now,
    date: formatIstDateTime(now),
    referenceCode: `TEST-${Date.now().toString().slice(-6)}`,
    leadType: 'Test Lead',
    name: 'TiyaSo Admin Connection Test',
    phone: '+91 7257822090',
    email: actorEmail || 'advisory@tiyaso.in',
    city: 'New Delhi',
    category: 'Business Growth',
    packageName: 'Business Growth Package',
    price: 'Contact for Price',
    message: 'Test lead dispatched from TiyaSo Admin Dashboard to verify Google Sheets webhook sync.',
    status: 'New',
    sourceUrl: getSafeSourceUrl(),
  };
}

/**
 * Dispatches a lead row to a Google Apps Script Web App endpoint.
 * Uses a CORS-safelisted text/plain JSON body with no-cors mode so Apps Script
 * 302 redirects and missing OPTIONS preflight headers never block submission.
 */
export async function sendLeadToGoogleSheets(
  webhookUrl: string | undefined,
  payload: GoogleSheetLeadPayload
): Promise<{ sent: boolean; reason?: string }> {
  const targetUrl = (webhookUrl || '').trim();
  if (!targetUrl) {
    return { sent: false, reason: 'Webhook URL is empty' };
  }
  if (!isValidGoogleSheetsWebhookUrl(targetUrl)) {
    return { sent: false, reason: 'Invalid Google Apps Script Web App URL' };
  }

  const validated = googleSheetLeadPayloadSchema.safeParse(payload);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    return {
      sent: false,
      reason: `Validation failed: ${firstIssue?.message || 'Incomplete or invalid lead payload'}`,
    };
  }

  if (typeof fetch !== 'function') {
    return { sent: false, reason: 'Fetch API unavailable' };
  }

  try {
    await fetch(targetUrl, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(validated.data),
    });
    return { sent: true };
  } catch (error) {
    console.warn(
      'Google Sheets lead webhook dispatch failed (lead remains saved in Firestore):',
      error
    );
    return {
      sent: false,
      reason: error instanceof Error ? error.message : 'Network error',
    };
  }
}

export const GOOGLE_APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var headers = [
    'Date (IST)', 'Ref Code', 'Lead Type', 'Name', 'Phone', 'Email',
    'City / Org', 'Category', 'Package / Subject', 'Price', 'Message', 'Status', 'Source URL'
  ];

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }

  var data = {};
  if (e && e.postData && e.postData.contents) {
    data = JSON.parse(e.postData.contents);
  } else if (e && e.parameter) {
    data = e.parameter;
  }

  sheet.appendRow([
    data.date || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    data.referenceCode || '',
    data.leadType || 'Enquiry',
    data.name || '',
    data.phone || '',
    data.email || '',
    data.city || '',
    data.category || '',
    data.packageName || '',
    data.price || '',
    data.message || '',
    data.status || 'New',
    data.sourceUrl || ''
  ]);

  return ContentService
    .createTextOutput(JSON.stringify({ status: 'success' }))
    .setMimeType(ContentService.MimeType.JSON);
}`;
