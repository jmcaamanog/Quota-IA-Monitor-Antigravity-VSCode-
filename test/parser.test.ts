import * as assert from 'node:assert/strict';
import test from 'node:test';
import {
  avatarLevel,
  COLORS,
  escapeMarkdown,
  normalizeWindow,
  parseGroups,
  parseTimestamp,
  renderProgressBar,
  stateColor,
} from '../src/api/parser';
import { EN } from '../src/i18n/en';
import { ES } from '../src/i18n/es';
import { resolveLocale } from '../src/i18n';

test('parseTimestamp handles ISO, seconds, milliseconds, protobuf seconds, and invalid values', () => {
  assert.equal(parseTimestamp('2026-11-27T12:00:00.000Z'), '2026-11-27T12:00:00.000Z');
  assert.equal(parseTimestamp(1700000000), '2023-11-14T22:13:20.000Z');
  assert.equal(parseTimestamp(1700000000000), '2023-11-14T22:13:20.000Z');
  assert.equal(parseTimestamp('1700000000'), '2023-11-14T22:13:20.000Z');
  assert.equal(parseTimestamp({ seconds: 1700000000 }), '2023-11-14T22:13:20.000Z');
  assert.equal(parseTimestamp('not-a-date'), null);
  assert.equal(parseTimestamp(null), null);
  assert.equal(parseTimestamp(-5), null);
});

test('avatarLevel maps all quota boundaries accurately', () => {
  assert.equal(avatarLevel(100), 100);
  assert.equal(avatarLevel(80), 100);
  assert.equal(avatarLevel(79), 80);
  assert.equal(avatarLevel(60), 80);
  assert.equal(avatarLevel(59), 60);
  assert.equal(avatarLevel(40), 60);
  assert.equal(avatarLevel(39), 40);
  assert.equal(avatarLevel(20), 40);
  assert.equal(avatarLevel(19), 20);
  assert.equal(avatarLevel(10), 20);
  assert.equal(avatarLevel(9), 10);
  assert.equal(avatarLevel(1), 10);
  assert.equal(avatarLevel(0), 0);
  assert.equal(avatarLevel(null), 80);
});

test('stateColor matches Antigravity threshold colors', () => {
  assert.equal(stateColor(null), COLORS.noData);
  assert.equal(stateColor(0), COLORS.error);
  assert.equal(stateColor(10), COLORS.error);
  assert.equal(stateColor(11), COLORS.warn);
  assert.equal(stateColor(30), COLORS.warn);
  assert.equal(stateColor(31), COLORS.ok);
  assert.equal(stateColor(100), COLORS.ok);
});

test('normalizeWindow resets remaining to 100 when resetTime has passed', () => {
  const now = Date.parse('2026-11-27T12:00:00.000Z');
  const expired = normalizeWindow(
    {
      tipo: 'five_hour',
      restante: 15,
      reinicio: '2026-11-27T11:30:00.000Z',
    },
    EN,
    now
  );
  assert.equal(expired.restante, 100);
  assert.equal(expired.usado, 0);
  assert.equal(expired.reiniciada, true);
  assert.equal(expired.nombre, EN.window5h);

  const active = normalizeWindow(
    {
      tipo: 'seven_day',
      restante: 42,
      reinicio: '2026-11-30T12:00:00.000Z',
    },
    ES,
    now
  );
  assert.equal(active.restante, 42);
  assert.equal(active.usado, 58);
  assert.equal(active.reiniciada, false);
  assert.equal(active.nombre, ES.window7d);
});

test('parseGroups parses RetrieveUserQuotaSummary multi-group responses including omitted 0 remainingFraction', () => {
  const now = Date.parse('2026-11-27T10:00:00.000Z');
  const payload = {
    groups: [
      {
        displayName: 'Claude / GPT',
        buckets: [
          {
            bucketId: '3p-weekly',
            window: 'weekly',
            remainingFraction: 0.72,
            resetTime: '2026-12-01T10:00:00Z',
          },
          {
            bucketId: '3p-5h',
            window: '5h',
            resetTime: '2026-11-27T14:00:00Z',
            // remainingFraction omitted by protobuf3 when 0
          },
        ],
      },
      {
        displayName: 'Gemini',
        buckets: [
          {
            bucketId: 'gemini-5h',
            window: '5h',
            remainingFraction: 0.85,
            resetTime: '2026-11-27T13:00:00Z',
          },
        ],
      },
    ],
  };

  const groups = parseGroups(payload, EN, now);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].id, 'gemini');
  assert.equal(groups[0].ventanas[0].restante, 85);
  assert.equal(groups[1].id, 'claude_gpt');
  assert.equal(groups[1].ventanas[0].tipo, 'five_hour');
  assert.equal(groups[1].ventanas[0].restante, 0);
  assert.equal(groups[1].ventanas[1].tipo, 'seven_day');
  assert.equal(groups[1].ventanas[1].restante, 72);
});

test('parseGroups falls back to GetUserStatus clientModelConfigs', () => {
  const now = Date.parse('2026-11-27T10:00:00.000Z');
  const payload = {
    clientModelConfigs: [
      {
        label: 'Gemini 2.5 Pro',
        quotaInfo: { remainingFraction: 0.65, resetTime: '2026-11-27T15:00:00Z' },
      },
      {
        label: 'Claude Sonnet',
        quotaInfo: { remainingFraction: 0.4, resetTime: '2026-11-27T15:00:00Z' },
      },
    ],
  };
  const groups = parseGroups(payload, EN, now);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].ventanas[0].restante, 65);
  assert.equal(groups[1].ventanas[0].restante, 40);
});

test('renderProgressBar, escapeMarkdown, and resolveLocale work as expected', () => {
  assert.equal(renderProgressBar(100, 10), '▰▰▰▰▰▰▰▰▰▰');
  assert.equal(renderProgressBar(0, 10), '▱▱▱▱▱▱▱▱▱▱');
  assert.equal(renderProgressBar(40, 10), '▱▱▱▱▱▱▰▰▰▰');
  assert.equal(escapeMarkdown('[click](command:bad)'), '\\[click\\]\\(command:bad\\)');
  assert.equal(resolveLocale('auto', 'es-ES'), 'es');
  assert.equal(resolveLocale('auto', 'en-US'), 'en');
  assert.equal(resolveLocale('es', 'en-US'), 'es');
});
