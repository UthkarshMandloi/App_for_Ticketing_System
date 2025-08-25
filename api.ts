// The base URL for your deployed backend API
export const API_BASE = 'https://ticketing-system-backend-3srm.onrender.com/api';

// --- NEW: Login function ---
export async function loginScanner(scannerId: string, scannerPassword: string) {
  const response = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scanner_id: scannerId, scanner_password: scannerPassword }),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || 'Login failed');
  }
  return await response.json();
}

// --- NEW: Function to fetch all attendees ---
export async function fetchAllAttendees() {
  const response = await fetch(`${API_BASE}/attendees`);
  if (!response.ok) throw new Error('Failed to fetch attendees');
  return await response.json();
}

// --- Function to fetch a single attendee ---
export async function fetchAttendee(attendeeId: string) {
  const response = await fetch(`${API_BASE}/attendee/${encodeURIComponent(attendeeId)}`);
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || `Error fetching attendee`);
  }
  return await response.json();
}

// --- Function to mark attendance ---
export async function markAttendance(attendeeId: string, credentials: { scannerId: string; scannerPassword: string; }) {
  const response = await fetch(`${API_BASE}/attendee/${encodeURIComponent(attendeeId)}/mark`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      scanner_id: credentials.scannerId,
      scanner_password: credentials.scannerPassword,
    }),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || `Error marking attendance`);
  }
  return await response.json();
}

// --- Function to fetch statistics ---
export async function fetchStats() {
  const response = await fetch(`${API_BASE}/stats`);
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || 'Failed to fetch stats');
  }
  return await response.json();
}

// --- NEW: Function to fetch branch-specific statistics ---
export async function fetchBranchStats() {
  const response = await fetch(`${API_BASE}/stats/by-branch`);
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || 'Failed to fetch branch stats');
  }
  return await response.json();
}
