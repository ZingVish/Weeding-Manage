import { NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockRequireAdminUser } = vi.hoisted(() => ({
  mockRequireAdminUser: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  requireAdminUser: mockRequireAdminUser,
}));

import { GET as getEvents, POST as postEvent } from '@/app/api/admin/events/route';
import {
  DELETE as deleteEvent,
  PATCH as patchEvent,
} from '@/app/api/admin/events/[id]/route';
import {
  GET as getExpenses,
  POST as postExpense,
} from '@/app/api/admin/expenses/route';
import {
  DELETE as deleteExpense,
  PATCH as patchExpense,
} from '@/app/api/admin/expenses/[id]/route';
import { GET as exportGuests } from '@/app/api/admin/guests/export/route';
import { POST as importGuests } from '@/app/api/admin/guests/import/route';
import { GET as getGuests, POST as postGuest } from '@/app/api/admin/guests/route';
import {
  DELETE as deleteGuest,
  PATCH as patchGuest,
} from '@/app/api/admin/guests/[id]/route';
import { GET as getOverview } from '@/app/api/admin/overview/route';
import {
  GET as getSettings,
  PATCH as patchSettings,
} from '@/app/api/admin/settings/route';
import { GET as getWishes } from '@/app/api/admin/wishes/route';
import {
  DELETE as deleteWish,
  PATCH as patchWish,
} from '@/app/api/admin/wishes/[id]/route';

type RouteTestCase = {
  label: string;
  call: () => Promise<Response>;
};

const ADMIN_ROUTE_CASES: RouteTestCase[] = [
  {
    label: 'GET /api/admin/overview',
    call: () => getOverview(),
  },
  {
    label: 'GET /api/admin/guests',
    call: () => getGuests(),
  },
  {
    label: 'POST /api/admin/guests',
    call: () =>
      postGuest(
        new Request('http://localhost/api/admin/guests', {
          method: 'POST',
          body: JSON.stringify({}),
        })
      ),
  },
  {
    label: 'PATCH /api/admin/guests/[id]',
    call: () =>
      patchGuest(
        new Request('http://localhost/api/admin/guests/123', {
          method: 'PATCH',
          body: JSON.stringify({}),
        }),
        { params: Promise.resolve({ id: '123' }) }
      ),
  },
  {
    label: 'DELETE /api/admin/guests/[id]',
    call: () =>
      deleteGuest(
        new Request('http://localhost/api/admin/guests/123', {
          method: 'DELETE',
        }),
        { params: Promise.resolve({ id: '123' }) }
      ),
  },
  {
    label: 'POST /api/admin/guests/import',
    call: () =>
      importGuests(
        new Request('http://localhost/api/admin/guests/import', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ csv: '' }),
        })
      ),
  },
  {
    label: 'GET /api/admin/guests/export',
    call: () => exportGuests(),
  },
  {
    label: 'GET /api/admin/expenses',
    call: () => getExpenses(),
  },
  {
    label: 'POST /api/admin/expenses',
    call: () =>
      postExpense(
        new Request('http://localhost/api/admin/expenses', {
          method: 'POST',
          body: JSON.stringify({}),
        })
      ),
  },
  {
    label: 'PATCH /api/admin/expenses/[id]',
    call: () =>
      patchExpense(
        new Request('http://localhost/api/admin/expenses/123', {
          method: 'PATCH',
          body: JSON.stringify({}),
        }),
        { params: Promise.resolve({ id: '123' }) }
      ),
  },
  {
    label: 'DELETE /api/admin/expenses/[id]',
    call: () =>
      deleteExpense(
        new Request('http://localhost/api/admin/expenses/123', {
          method: 'DELETE',
        }),
        { params: Promise.resolve({ id: '123' }) }
      ),
  },
  {
    label: 'GET /api/admin/events',
    call: () => getEvents(),
  },
  {
    label: 'POST /api/admin/events',
    call: () =>
      postEvent(
        new Request('http://localhost/api/admin/events', {
          method: 'POST',
          body: JSON.stringify({}),
        })
      ),
  },
  {
    label: 'PATCH /api/admin/events/[id]',
    call: () =>
      patchEvent(
        new Request('http://localhost/api/admin/events/haldi', {
          method: 'PATCH',
          body: JSON.stringify({}),
        }),
        { params: Promise.resolve({ id: 'haldi' }) }
      ),
  },
  {
    label: 'DELETE /api/admin/events/[id]',
    call: () =>
      deleteEvent(
        new Request('http://localhost/api/admin/events/haldi', {
          method: 'DELETE',
        }),
        { params: Promise.resolve({ id: 'haldi' }) }
      ),
  },
  {
    label: 'GET /api/admin/settings',
    call: () => getSettings(),
  },
  {
    label: 'PATCH /api/admin/settings',
    call: () =>
      patchSettings(
        new Request('http://localhost/api/admin/settings', {
          method: 'PATCH',
          body: JSON.stringify({}),
        })
      ),
  },
  {
    label: 'GET /api/admin/wishes',
    call: () => getWishes(),
  },
  {
    label: 'PATCH /api/admin/wishes/[id]',
    call: () =>
      patchWish(
        new Request('http://localhost/api/admin/wishes/123', {
          method: 'PATCH',
          body: JSON.stringify({ is_approved: true }),
        }),
        { params: Promise.resolve({ id: '123' }) }
      ),
  },
  {
    label: 'DELETE /api/admin/wishes/[id]',
    call: () =>
      deleteWish(
        new Request('http://localhost/api/admin/wishes/123', {
          method: 'DELETE',
        }),
        { params: Promise.resolve({ id: '123' }) }
      ),
  },
];

describe('Admin API Route Auth Boundaries', () => {
  beforeEach(() => {
    mockRequireAdminUser.mockReset();
  });

  it.each(ADMIN_ROUTE_CASES)(
    '$label rejects unauthenticated callers with 401',
    async ({ call }) => {
      mockRequireAdminUser.mockResolvedValueOnce({
        ok: false,
        status: 401,
        error: 'Unauthorized: authentication required.',
        errorResponse: NextResponse.json(
          { error: 'Unauthorized: authentication required.' },
          { status: 401 }
        ),
      });

      const res = await call();
      expect(res.status).toBe(401);
      expect(mockRequireAdminUser).toHaveBeenCalledTimes(1);
    }
  );

  it.each(ADMIN_ROUTE_CASES)(
    '$label rejects authenticated non-admin callers with 403',
    async ({ call }) => {
      mockRequireAdminUser.mockResolvedValueOnce({
        ok: false,
        status: 403,
        error: 'Forbidden: admin access required.',
        errorResponse: NextResponse.json(
          { error: 'Forbidden: admin access required.' },
          { status: 403 }
        ),
      });

      const res = await call();
      expect(res.status).toBe(403);
      expect(mockRequireAdminUser).toHaveBeenCalledTimes(1);
    }
  );
});
