import * as XLSX from 'xlsx';
import type { Player, Role, Team } from '../types/board';
import { TEAM_COLORS } from './defaultState';

function normalizeRole(value: unknown): Role {
  const s = String(value ?? '').trim().toLowerCase();
  if (s.includes('tank') || s === 't') return 'Tank';
  if (s.includes('heal') || s === 'h' || s === 'support') return 'Healer';
  return 'DPS';
}

export function importRosterFromFile(
  file: File,
  existingTeams: Team[],
): Promise<{ players: Player[]; teams: Team[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

        const nextTeams = [...existingTeams];
        const findOrCreateTeam = (rawTeam: unknown): string | null => {
          const teamName = String(rawTeam ?? '').trim();
          if (!teamName || teamName.toLowerCase() === 'unassigned') return null;
          const match = nextTeams.find((t) => t.name.toLowerCase() === teamName.toLowerCase());
          if (match) return match.id;
          const created: Team = {
            id: `team-${crypto.randomUUID().slice(0, 8)}`,
            name: teamName,
            color: TEAM_COLORS[nextTeams.length % TEAM_COLORS.length],
          };
          nextTeams.push(created);
          return created.id;
        };

        const players: Player[] = [];
        for (const row of rows) {
          const name = String(row.Name ?? row.name ?? row.Player ?? row.player ?? '').trim();
          if (!name) continue;
          players.push({
            id: `p-${crypto.randomUUID().slice(0, 8)}`,
            name,
            role: normalizeRole(row.Role ?? row.role),
            teamId: findOrCreateTeam(row.Team ?? row.team),
            weapon1: String(row.Weapon1 ?? row['Weapon 1'] ?? row.weapon1 ?? '').trim(),
            weapon2: String(row.Weapon2 ?? row['Weapon 2'] ?? row.weapon2 ?? '').trim(),
            notes: String(row.Notes ?? row.notes ?? '').trim(),
          });
        }
        resolve({ players, teams: nextTeams });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}

export function exportRosterToExcel(players: Player[], teams: Team[], filename = 'wwm-roster.xlsx'): void {
  const teamNameMap = new Map(teams.map((t) => [t.id, t.name]));
  const rows = players.map((p) => ({
    Name: p.name,
    Role: p.role,
    Team: p.teamId ? teamNameMap.get(p.teamId) ?? '' : 'Unassigned',
    'Weapon 1': p.weapon1,
    'Weapon 2': p.weapon2,
    Notes: p.notes,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 22 }, { wch: 24 }, { wch: 24 }, { wch: 30 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Roster');
  XLSX.writeFile(wb, filename);
}

export function downloadRosterTemplate(): void {
  const rows = [
    {
      Name: 'LinXiao',
      Role: 'Tank',
      Team: 'Team 1 — Vanguard',
      'Weapon 1': 'Stormbreaker Spear',
      'Weapon 2': 'Thundercry Blade',
      Notes: 'Frontline lead',
    },
    {
      Name: 'SuWan',
      Role: 'Healer',
      Team: 'Team 1 — Vanguard',
      'Weapon 1': 'Panacea Fan',
      'Weapon 2': 'Soulshade Umbrella',
      Notes: '',
    },
    {
      Name: 'ChenYu',
      Role: 'DPS',
      Team: 'Team 1 — Vanguard',
      'Weapon 1': 'Nameless Sword',
      'Weapon 2': 'Nameless Spear',
      Notes: '',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 22 }, { wch: 24 }, { wch: 24 }, { wch: 26 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Roster Template');
  XLSX.writeFile(wb, 'war-map-roster-template.xlsx');
}

export function parseTsvPaste(
  text: string,
  existingTeams: Team[],
): { players: Player[]; teams: Team[] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);
  const nextTeams = [...existingTeams];

  const findOrCreateTeam = (raw: string): string | null => {
    const clean = raw.trim();
    if (!clean || clean.toLowerCase() === 'unassigned') return null;
    const found = nextTeams.find((t) => t.name.toLowerCase() === clean.toLowerCase());
    if (found) return found.id;
    const created: Team = {
      id: `team-${crypto.randomUUID().slice(0, 8)}`,
      name: clean,
      color: TEAM_COLORS[nextTeams.length % TEAM_COLORS.length],
    };
    nextTeams.push(created);
    return created.id;
  };

  const players: Player[] = [];
  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i].split('\t').map((c) => c.trim());
    if (i === 0 && cols[0].toLowerCase() === 'name' && (cols[1]?.toLowerCase() === 'role' || cols.length >= 2)) {
      continue;
    }
    if (!cols[0]) continue;
    players.push({
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      name: cols[0],
      role: normalizeRole(cols[1]),
      teamId: findOrCreateTeam(cols[2] ?? ''),
      weapon1: cols[3] ?? '',
      weapon2: cols[4] ?? '',
      notes: cols[5] ?? '',
    });
  }
  return { players, teams: nextTeams };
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
