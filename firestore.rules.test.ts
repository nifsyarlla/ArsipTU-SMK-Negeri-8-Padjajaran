/**
 * Security test specification for Firestore rules verification.
 * Documents the 12 adversarial payloads ("Dirty Dozen") that must yield PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated read on archives',
    operation: 'get',
    path: '/archives/doc-2026-001',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Unverified email creating archive document',
    operation: 'create',
    path: '/archives/doc-unverified',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Non-admin self-assigning admin role in /users/{uid}',
    operation: 'create',
    path: '/users/attacker-uid',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Shadow field injection on archive create',
    operation: 'create',
    path: '/archives/doc-shadow',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Non-admin escalating permissions on own /users/{uid}',
    operation: 'update',
    path: '/users/operator-uid',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Spoofed createdByUid on archive creation',
    operation: 'create',
    path: '/archives/doc-spoof',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Non-admin listing /users collection (PII leak)',
    operation: 'list',
    path: '/users',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Deactivated user updating archive document',
    operation: 'update',
    path: '/archives/doc-2026-001',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Viewer role updating archive document',
    operation: 'update',
    path: '/archives/doc-2026-001',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Invalid document ID poisoning (>128 chars or invalid chars)',
    operation: 'create',
    path: '/archives/invalid$id@poison',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Client-spoofed timestamp on /access_logs',
    operation: 'create',
    path: '/access_logs/log-spoof',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Oversized attachment dataUrl exceeding 980KB limit',
    operation: 'create',
    path: '/attachments/att-oversize',
    expected: 'PERMISSION_DENIED',
  },
];
