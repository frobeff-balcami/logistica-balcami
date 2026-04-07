import { Faltante, Task } from './types';

const TASKS_SHEET_ID = process.env.TASKS_SHEET_ID || '1XrWrRznjT7geN7kvR_L2yuTnthLAULTyr0JEaQVq7_o';
const TASKS_GID = process.env.TASKS_GID || '0';
const FALTANTES_SHEET_ID = process.env.FALTANTES_SHEET_ID || '1gUABUn3h-49DJz92Bt_Y495AyVlBIpiGoXD2dAB8lUg';
const FALTANTES_GID = process.env.FALTANTES_GID || '0';

function csvUrl(sheetId: string, gid: string) {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;
}

function normalize(value: string | undefined) {
  return (value || '').replace(/^\uFEFF/, '').trim();
}

function splitCsvLine(line: string) {
  const result: string[] = [];
  let current = '';
  let insideQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === '"') {
      const next = line[i + 1];
      if (insideQuotes && next === '"') {
        current += '"';
        i += 1;
      } else {
        insideQuotes = !insideQuotes;
      }
      continue;
    }

    if (char === ',' && !insideQuotes) {
      result.push(current);
      current = '';
      continue;
    }

    current += char;
  }

  result.push(current);
  return result.map((item) => item.trim());
}

function parseCsv(csv: string) {
  return csv
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map(splitCsvLine);
}

function parseDateFlexible(raw: string) {
  const value = normalize(raw).toLowerCase();
  if (!value) return 0;

  const monthMap: Record<string, number> = {
    ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5,
    jul: 6, ago: 7, sep: 8, oct: 9, nov: 10, dic: 11,
    jan: 0, apr: 3, aug: 7, dec: 11,
  };

  const slash = value.match(/^(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?$/);
  if (slash) {
    const day = Number(slash[1]);
    const month = Number(slash[2]) - 1;
    const year = slash[3] ? Number(slash[3].length === 2 ? `20${slash[3]}` : slash[3]) : new Date().getFullYear();
    return new Date(year, month, day).getTime();
  }

  const text = value.match(/^(\d{1,2})[-\s]([a-záéíóú]{3,})$/i);
  if (text) {
    const day = Number(text[1]);
    const monthKey = text[2].slice(0, 3).normalize('NFD').replace(/[^a-z]/g, '');
    const month = monthMap[monthKey];
    if (month !== undefined) {
      return new Date(new Date().getFullYear(), month, day).getTime();
    }
  }

  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

export async function getTasks(): Promise<Task[]> {
  const response = await fetch(csvUrl(TASKS_SHEET_ID, TASKS_GID), { cache: 'no-store' });
  if (!response.ok) throw new Error('No pude leer la planilla de tareas.');
  const csv = await response.text();
  const rows = parseCsv(csv);
  const dataRows = rows.slice(1);

  return dataRows
    .map((row, index) => ({
      rowIndex: index + 2,
      fecha: normalize(row[0]),
      dia: normalize(row[3]),
      tarea: normalize(row[4]),
      responsable: normalize(row[5]),
      apoyo: normalize(row[6]),
      apoyo2: normalize(row[7]),
      prioridad: normalize(row[8]),
      estado: normalize(row[9]),
      observacion: normalize(row[10]),
      desviacion: normalize(row[11]),
      area: normalize(row[12]),
      planificado: normalize(row[13]),
    }))
    .filter((task) => task.tarea && task.responsable);
}

export async function getFaltantes(): Promise<Faltante[]> {
  const response = await fetch(csvUrl(FALTANTES_SHEET_ID, FALTANTES_GID), { cache: 'no-store' });
  if (!response.ok) throw new Error('No pude leer la planilla de faltantes.');
  const csv = await response.text();
  const rows = parseCsv(csv);
  const dataRows = rows.slice(1);

  return dataRows
    .map((row, index) => ({
      rowIndex: index + 2,
      fecha: normalize(row[0]),
      maquina: normalize(row[1]),
      material: normalize(row[2]),
      cantidad: normalize(row[3]),
      area: normalize(row[4]),
      fechaOrdenable: parseDateFlexible(row[0]),
    }))
    .filter((item) => item.material || item.maquina)
    .sort((a, b) => a.fechaOrdenable - b.fechaOrdenable);
}
