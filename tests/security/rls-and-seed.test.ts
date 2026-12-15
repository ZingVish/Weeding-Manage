import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = process.cwd();
const MIGRATION_PATH = path.join(
  ROOT_DIR,
  'supabase',
  'migrations',
  '20261215000001_initial_schema.sql'
);
const SEED_PATH = path.join(ROOT_DIR, 'supabase', 'seed.sql');

const migrationSql = fs.readFileSync(MIGRATION_PATH, 'utf8');
const seedSql = fs.readFileSync(SEED_PATH, 'utf8');

describe('Supabase Schema, RLS & RPC Security', () => {
  it('enables RLS on all 6 tables', () => {
    for (const table of [
      'events',
      'guests',
      'wishes',
      'expenses',
      'wedding_settings',
      'admin_users',
    ]) {
      expect(migrationSql).toMatch(
        new RegExp(`ALTER TABLE\\s+${table}\\s+ENABLE ROW LEVEL SECURITY;`, 'i')
      );
    }
  });

  it('defines is_admin() helper and restricts admin policies without USING (true) on sensitive tables', () => {
    expect(migrationSql).toMatch(
      /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+is_admin\s*\(\)/i
    );
    expect(migrationSql).toMatch(/FROM\s+admin_users/i);

    for (const table of ['guests', 'expenses', 'events', 'wishes']) {
      expect(migrationSql).toMatch(
        new RegExp(
          `CREATE POLICY\\s+${table}_admin_all\\s+ON\\s+${table}[\\s\\S]*?USING\\s*\\(is_admin\\(\\)\\)[\\s\\S]*?WITH CHECK\\s*\\(is_admin\\(\\)\\)`,
          'i'
        )
      );
      expect(migrationSql).toMatch(
        new RegExp(
          `CREATE POLICY\\s+${table}_deny_anon_select\\s+ON\\s+${table}\\s+FOR\\s+SELECT\\s+TO\\s+anon\\s+USING\\s*\\(false\\)`,
          'i'
        )
      );
      expect(migrationSql).not.toMatch(
        new RegExp(
          `CREATE POLICY\\s+\\w+\\s+ON\\s+${table}\\b[^;]*?USING\\s*\\(\\s*true\\s*\\)`,
          'i'
        )
      );
    }
  });

  it('defines SECURITY DEFINER RPCs enforcing public data isolation and RSVP invariants', () => {
    expect(migrationSql).toMatch(
      /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+get_invite_by_code\b[\s\S]*?SECURITY DEFINER/i
    );
    expect(migrationSql).toMatch(
      /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+submit_guest_rsvp\b[\s\S]*?SECURITY DEFINER/i
    );
    expect(migrationSql).toMatch(
      /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+submit_guest_wish\b[\s\S]*?SECURITY DEFINER/i
    );

    const getInviteBody = migrationSql.slice(
      migrationSql.indexOf('CREATE OR REPLACE FUNCTION get_invite_by_code'),
      migrationSql.indexOf('CREATE OR REPLACE FUNCTION submit_guest_rsvp')
    );
    expect(getInviteBody).not.toContain('shagun_amount');
    expect(getInviteBody).not.toContain('shagun_note');
    expect(getInviteBody).toMatch(/jsonb_array_elements_text\(v_guest\.allowed_events\)/i);
    // Wishes returned by get_invite_by_code omit invite_code column in jsonb_build_object
    const wishesBuildBlock = getInviteBody.slice(getInviteBody.indexOf('FROM ('));
    expect(wishesBuildBlock).not.toContain('invite_code');

    const submitRsvpBody = migrationSql.slice(
      migrationSql.indexOf('CREATE OR REPLACE FUNCTION submit_guest_rsvp'),
      migrationSql.indexOf('CREATE OR REPLACE FUNCTION submit_guest_wish')
    );
    expect(submitRsvpBody).toContain('v_guest.max_pax');
    expect(submitRsvpBody).toContain('uninvited event in rsvp');
    expect(submitRsvpBody).not.toContain('shagun_amount');
    // Preserves existing arrival_details fields like cab_coordinator_notes via || merge
    expect(submitRsvpBody).toMatch(/coalesce\(v_guest\.arrival_details,\s*'\{\}'::jsonb\)\s*\|\|/i);
    expect(submitRsvpBody).not.toContain("'cab_coordinator_notes'");
  });
});

describe('Supabase Seed Data', () => {
  it('defines 4 events across Jan 30-31, 2027 and 5 guests with differing Reception permissions', () => {
    for (const eventId of ["'haldi'", "'sangeet'", "'wedding'", "'reception'"]) {
      expect(seedSql).toContain(eventId);
    }
    expect(seedSql).toContain("'2027-01-30'");
    expect(seedSql).toContain("'2027-01-31'");

    for (const code of [
      "'sharma-family'",
      "'kapoor-friends'",
      "'verma-colleagues'",
      "'mehta-vip'",
      "'singh-relatives'",
    ]) {
      expect(seedSql).toContain(code);
    }

    // Verify Reception vs non-Reception permissions in seed
    expect(seedSql).toContain('\'["haldi","sangeet","wedding","reception"]\'::jsonb');
    expect(seedSql).toContain('\'["sangeet","wedding","reception"]\'::jsonb');
    expect(seedSql).toContain('\'["wedding"]\'::jsonb');
    expect(seedSql).toContain('\'["haldi","sangeet","wedding"]\'::jsonb');
  });
});
