import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile, { type Row } from 'write-excel-file/browser';
import type { Player, Role, Team } from '../types/board';
import { TEAM_COLORS } from './defaultState';

const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB cap
const MAX_IMPORT_ROWS = 200;
const MAX_FIELD_LEN = 80;
const MAX_NOTES_LEN = 200;

function clip(value: unknown, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

function normalizeRole(value: unknown): Role {
  const s = clip(value, 32).toLowerCase();
  if (s.includes('tank') || s === 't') return 'Tank';
  if (s.includes('heal') || s === 'h' || s === 'support') return 'Healer';
  return 'DPS';
}

/**
 * Simple RFC-4180 compliant CSV parser (no eval, no catastrophic regex backtracking).
 */
function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      if (rows.length > MAX_IMPORT_ROWS + 1) break;
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      if (rows.length > MAX_IMPORT_ROWS + 1) break;
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((c) => c.trim().length > 0) && rows.length <= MAX_IMPORT_ROWS + 1) {
    rows.push(row);
  }
  return rows;
}

function buildPlayersFromRows(
  rows: unknown[][],
  existingTeams: Team[],
): { players: Player[]; teams: Team[] } {
  if (rows.length === 0) return { players: [], teams: existingTeams };

  const headerRow = rows[0].map((cell) => clip(cell, 40).toLowerCase());
  const findCol = (aliases: string[], fallbackIdx: number): number => {
    const idx = headerRow.findIndex((h) => aliases.includes(h));
    return idx !== -1 ? idx : fallbackIdx;
  };

  const hasHeader =
    headerRow.some((h) => ['name', 'player', 'ign', 'role', 'team'].includes(h));
  const dataRows = (hasHeader ? rows.slice(1) : rows).slice(0, MAX_IMPORT_ROWS);

  const nameIdx = hasHeader ? findCol(['name', 'player', 'ign'], 0) : 0;
  const roleIdx = hasHeader ? findCol(['role'], 1) : 1;
  const teamIdx = hasHeader ? findCol(['team'], 2) : 2;
  const w1Idx = hasHeader ? findCol(['weapon1', 'weapon 1'], 3) : 3;
  const w2Idx = hasHeader ? findCol(['weapon2', 'weapon 2'], 4) : 4;
  const notesIdx = hasHeader ? findCol(['notes', 'note'], 5) : 5;

  const nextTeams = [...existingTeams];
  const findOrCreateTeam = (rawTeam: unknown): string | null => {
    const teamName = clip(rawTeam, MAX_FIELD_LEN);
    if (!teamName || teamName.toLowerCase() === 'unassigned') return null;
    const match = nextTeams.find((t) => t.name.toLowerCase() === teamName.toLowerCase());
    if (match) return match.id;
    if (nextTeams.length >= 30) return null;
    const created: Team = {
      id: `team-${crypto.randomUUID().slice(0, 8)}`,
      name: teamName,
      color: TEAM_COLORS[nextTeams.length % TEAM_COLORS.length],
    };
    nextTeams.push(created);
    return created.id;
  };

  const players: Player[] = [];
  for (const r of dataRows) {
    const name = clip(r[nameIdx], MAX_FIELD_LEN);
    if (!name) continue;
    players.push({
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      name,
      role: normalizeRole(r[roleIdx]),
      teamId: findOrCreateTeam(r[teamIdx]),
      weapon1: clip(r[w1Idx], MAX_FIELD_LEN),
      weapon2: clip(r[w2Idx], MAX_FIELD_LEN),
      notes: clip(r[notesIdx], MAX_NOTES_LEN),
    });
  }
  return { players, teams: nextTeams };
}

export async function importRosterFromFile(
  file: File,
  existingTeams: Team[],
): Promise<{ players: Player[]; teams: Team[] }> {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new Error('File too large. Maximum allowed size is 2 MB.');
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const rows = parseCsvRows(text);
    return buildPlayersFromRows(rows, existingTeams);
  }
  if (lower.endsWith('.xlsx')) {
    const rows = await readSheet(file);
    return buildPlayersFromRows(rows, existingTeams);
  }
  throw new Error('Please upload an .xlsx or .csv file.');
}

function buildExportRows(players: Player[], teams: Team[]): Row[] {
  const teamNameMap = new Map(teams.map((t) => [t.id, t.name]));
  const header: Row = [
    { value: 'Name', fontWeight: 'bold' },
    { value: 'Role', fontWeight: 'bold' },
    { value: 'Team', fontWeight: 'bold' },
    { value: 'Weapon 1', fontWeight: 'bold' },
    { value: 'Weapon 2', fontWeight: 'bold' },
    { value: 'Notes', fontWeight: 'bold' },
  ];
  const body: Row[] = players.map((p) => [
    { value: p.name },
    { value: p.role },
    { value: p.teamId ? teamNameMap.get(p.teamId) ?? 'Unassigned' : 'Unassigned' },
    { value: p.weapon1 },
    { value: p.weapon2 },
    { value: p.notes },
  ]);
  return [header, ...body];
}

export async function exportRosterToExcel(
  players: Player[],
  teams: Team[],
  filename = 'roti-roster.xlsx',
): Promise<void> {
  const rows = buildExportRows(players, teams);
  await writeXlsxFile(rows, {
    sheet: 'Roster',
    columns: [{ width: 20 }, { width: 10 }, { width: 22 }, { width: 24 }, { width: 24 }, { width: 30 }],
  }).toFile(filename);
}

export async function downloadRosterTemplate(): Promise<void> {
  const rows: Row[] = [
    [
      { value: 'Name', fontWeight: 'bold' },
      { value: 'Role', fontWeight: 'bold' },
      { value: 'Team', fontWeight: 'bold' },
      { value: 'Weapon 1', fontWeight: 'bold' },
      { value: 'Weapon 2', fontWeight: 'bold' },
      { value: 'Notes', fontWeight: 'bold' },
    ],
    [
      { value: 'LinXiao' },
      { value: 'Tank' },
      { value: 'Team 1 · Vanguard' },
      { value: 'Stormbreaker Spear' },
      { value: 'Thundercry Blade' },
      { value: 'Frontline lead' },
    ],
    [
      { value: 'SuWan' },
      { value: 'Healer' },
      { value: 'Team 1 · Vanguard' },
      { value: 'Panacea Fan' },
      { value: 'Soulshade Umbrella' },
      { value: '' },
    ],
    [
      { value: 'ChenYu' },
      { value: 'DPS' },
      { value: 'Team 1 · Vanguard' },
      { value: 'Nameless Sword' },
      { value: 'Nameless Spear' },
      { value: '' },
    ],
  ];
  await writeXlsxFile(rows, {
    sheet: 'Roster Template',
    columns: [{ width: 20 }, { width: 10 }, { width: 22 }, { width: 24 }, { width: 24 }, { width: 26 }],
  }).toFile('roti-roster-template.xlsx');
}

export function parseTsvPaste(
  text: string,
  existingTeams: Team[],
): { players: Player[]; teams: Team[] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0)
    .slice(0, MAX_IMPORT_ROWS + 1);
  const rows = lines.map((line) => line.split('\t'));
  return buildPlayersFromRows(rows, existingTeams);
}

export function formatPlayersAsTsv(players: Player[], teams: Team[]): string {
  const teamNameMap = new Map(teams.map((t) => [t.id, t.name]));
  const header = ['Name', 'Role', 'Team', 'Weapon 1', 'Weapon 2', 'Notes'].join('\t');
  const body = players.map((p) =>
    [p.name, p.role, p.teamId ? teamNameMap.get(p.teamId) ?? '' : 'Unassigned', p.weapon1, p.weapon2, p.notes].join(
      '\t',
    ),
  );
  return [header, ...body].join('\n');
}
