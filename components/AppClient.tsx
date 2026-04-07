'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Boxes, Calculator, Camera, CheckCircle2, Circle, ClipboardList, Loader2, RefreshCcw, Smartphone } from 'lucide-react';
import type { Deviation, Faltante, Task } from '@/lib/types';

const BACKEND_URL = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL || '';

function todayKey() {
  const now = new Date();
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Argentina/Cordoba',
  }).format(now);
}

function matchesToday(fecha: string) {
  const value = (fecha || '').toLowerCase();
  const today = todayKey();
  const [dd, mm] = today.split('/');
  return value.includes(today) || value.includes(`${dd}-${monthAbbr(Number(mm))}`) || value.includes(`${dd}/${mm}`);
}

function monthAbbr(month: number) {
  const arr = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return arr[month - 1];
}

export default function AppClient() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [faltantes, setFaltantes] = useState<Faltante[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [usuario, setUsuario] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [savingDeviation, setSavingDeviation] = useState(false);
  const [deviations, setDeviations] = useState<Deviation[]>([]);
  const [peso, setPeso] = useState('');
  const [syncingTask, setSyncingTask] = useState<number | null>(null);

  async function loadData() {
    try {
      setLoading(true);
      setError('');
      const [tasksRes, faltantesRes] = await Promise.all([
        fetch('/api/tasks', { cache: 'no-store' }),
        fetch('/api/faltantes', { cache: 'no-store' }),
      ]);

      if (!tasksRes.ok || !faltantesRes.ok) {
        throw new Error('No se pudieron cargar los datos.');
      }

      const [tasksData, faltantesData] = await Promise.all([tasksRes.json(), faltantesRes.json()]);
      setTasks(tasksData);
      setFaltantes(faltantesData);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    const saved = localStorage.getItem('logistica-deviations');
    if (saved) {
      try {
        setDeviations(JSON.parse(saved));
      } catch {}
    }
  }, []);

  const todaysTasks = useMemo(() => {
    const filtered = tasks.filter((task) => matchesToday(task.fecha));
    return filtered.length > 0 ? filtered : tasks.slice(0, 12);
  }, [tasks]);

  const completedCount = todaysTasks.filter((task) => /si|hecho|ok|completo/i.test(task.estado || task.planificado)).length;
  const pendingCount = Math.max(todaysTasks.length - completedCount, 0);
  const metros = peso ? Number(peso.replace(',', '.')) * 1.27 : 0;

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageBase64(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  async function submitDeviation() {
    if (!descripcion.trim()) return;
    setSavingDeviation(true);

    const payload = {
      action: 'createDeviation',
      usuario: usuario.trim() || 'Sin nombre',
      descripcion: descripcion.trim(),
      imageBase64,
      createdAt: new Date().toISOString(),
    };

    try {
      if (BACKEND_URL) {
        const res = await fetch(BACKEND_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('No se pudo guardar en el backend.');
      }

      const item: Deviation = {
        createdAt: payload.createdAt,
        usuario: payload.usuario,
        descripcion: payload.descripcion,
        imageUrl: imageBase64,
        source: BACKEND_URL ? 'backend' : 'local',
      };
      const next = [item, ...deviations].slice(0, 20);
      setDeviations(next);
      localStorage.setItem('logistica-deviations', JSON.stringify(next));
      setDescripcion('');
      setImageBase64('');
      alert(BACKEND_URL ? 'Desvío guardado.' : 'Desvío guardado en modo local. Para guardarlo centralmente configurá Apps Script.');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'No se pudo guardar el desvío.');
    } finally {
      setSavingDeviation(false);
    }
  }

  async function markTaskDone(task: Task) {
    setSyncingTask(task.rowIndex);
    try {
      if (BACKEND_URL) {
        const res = await fetch(BACKEND_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'markTaskDone',
            rowIndex: task.rowIndex,
            estado: 'SI',
          }),
        });
        if (!res.ok) throw new Error('No se pudo actualizar la tarea en Google Sheets.');
      }

      setTasks((prev) => prev.map((item) => item.rowIndex === task.rowIndex ? { ...item, estado: 'SI' } : item));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'No se pudo actualizar la tarea.');
    } finally {
      setSyncingTask(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl p-4 md:p-6">
      <header className="mb-6 rounded-3xl bg-slate-900 p-5 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm">
              <Smartphone size={14} /> App operativa logística
            </p>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Panel de logística Balcami</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300 md:text-base">
              Tareas del día, carga de desvíos, calculadora rápida y ranking de faltantes en una sola pantalla.
            </p>
          </div>
          <button onClick={loadData} className="btn-secondary border-white/20 bg-white/10 text-white hover:bg-white/20">
            <RefreshCcw size={18} className="mr-2" /> Actualizar
          </button>
        </div>
      </header>

      {error && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}

      <section className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-slate-500"><ClipboardList size={18} /> Hoy</div>
          <div className="text-3xl font-semibold">{todaysTasks.length}</div>
          <div className="text-sm text-slate-500">tareas visibles</div>
        </div>
        <div className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-slate-500"><CheckCircle2 size={18} /> Hechas</div>
          <div className="text-3xl font-semibold">{completedCount}</div>
          <div className="text-sm text-slate-500">marcadas como realizadas</div>
        </div>
        <div className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-slate-500"><AlertTriangle size={18} /> Pendientes</div>
          <div className="text-3xl font-semibold">{pendingCount}</div>
          <div className="text-sm text-slate-500">para revisar</div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <section className="card p-4 md:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="section-title">Tareas del día</h2>
              <span className="text-sm text-slate-500">Google Sheets</span>
            </div>
            {loading ? (
              <div className="flex items-center gap-2 text-slate-500"><Loader2 className="animate-spin" size={18} /> Cargando tareas...</div>
            ) : (
              <div className="grid gap-3">
                {todaysTasks.map((task) => {
                  const done = /si|hecho|ok|completo/i.test(task.estado || task.planificado);
                  return (
                    <div key={task.rowIndex} className="rounded-2xl border border-slate-200 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="mb-1 flex items-center gap-2 text-sm text-slate-500">
                            {done ? <CheckCircle2 size={16} className="text-emerald-600" /> : <Circle size={16} className="text-slate-400" />}
                            {task.fecha || 'Sin fecha'} · {task.dia || 'Sin día'}
                          </div>
                          <h3 className="text-lg font-semibold leading-tight">{task.tarea}</h3>
                          <p className="mt-2 text-sm text-slate-600">
                            <strong>Responsable:</strong> {task.responsable || '-'}
                            {task.apoyo ? <> · <strong>Apoyo:</strong> {task.apoyo}</> : null}
                            {task.apoyo2 ? <> · <strong>Apoyo 2:</strong> {task.apoyo2}</> : null}
                          </p>
                          {(task.observacion || task.desviacion) && (
                            <p className="mt-2 text-sm text-amber-700">
                              {task.observacion || task.desviacion}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className={`mb-3 inline-flex rounded-full px-3 py-1 text-xs font-medium ${done ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                            {done ? 'Completada' : 'Pendiente'}
                          </div>
                          <button
                            onClick={() => markTaskDone(task)}
                            disabled={done || syncingTask === task.rowIndex}
                            className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {syncingTask === task.rowIndex ? <Loader2 size={18} className="animate-spin" /> : 'Marcar hecha'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card p-4 md:p-5">
            <div className="mb-4 flex items-center gap-2">
              <AlertTriangle size={20} />
              <h2 className="section-title">Carga de desvíos</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <input className="input" placeholder="Nombre del operario" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
                <textarea className="input min-h-28" placeholder="Ej: esto no va acá, hay desorden en estantería 4" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
                <label className="btn-secondary cursor-pointer">
                  <Camera size={18} className="mr-2" /> Subir foto
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
                </label>
                <button onClick={submitDeviation} disabled={savingDeviation} className="btn-primary w-full disabled:opacity-60">
                  {savingDeviation ? 'Guardando...' : 'Guardar desvío'}
                </button>
                {!BACKEND_URL && <p className="text-xs text-slate-500">Modo actual: local. Para guardar centralmente, configurá el Apps Script incluido.</p>}
              </div>
              <div className="rounded-2xl border border-dashed border-slate-300 p-4">
                <p className="mb-3 text-sm font-medium text-slate-700">Vista previa / últimos desvíos</p>
                {imageBase64 ? <img src={imageBase64} alt="Vista previa" className="mb-3 h-40 w-full rounded-xl object-cover" /> : null}
                <div className="space-y-3">
                  {deviations.length === 0 && <p className="text-sm text-slate-500">Todavía no hay desvíos guardados.</p>}
                  {deviations.map((item, index) => (
                    <div key={`${item.createdAt}-${index}`} className="rounded-xl border border-slate-200 p-3">
                      <div className="text-sm font-medium">{item.descripcion}</div>
                      <div className="mt-1 text-xs text-slate-500">{item.usuario} · {new Date(item.createdAt).toLocaleString('es-AR')}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-4 md:p-5">
            <div className="mb-4 flex items-center gap-2">
              <Calculator size={20} />
              <h2 className="section-title">Metros de alambre</h2>
            </div>
            <label className="mb-2 block text-sm text-slate-600">Peso en kg</label>
            <input className="input" inputMode="decimal" placeholder="Ej: 25" value={peso} onChange={(e) => setPeso(e.target.value)} />
            <div className="mt-4 rounded-2xl bg-slate-900 p-5 text-white">
              <div className="text-sm text-slate-300">Resultado</div>
              <div className="mt-1 text-4xl font-semibold">{Number.isFinite(metros) ? metros.toFixed(2) : '0.00'} m</div>
              <div className="mt-2 text-sm text-slate-300">Fórmula: peso × 1,27</div>
            </div>
          </section>

          <section className="card p-4 md:p-5">
            <div className="mb-4 flex items-center gap-2">
              <Boxes size={20} />
              <h2 className="section-title">Faltantes prioritarios</h2>
            </div>
            {loading ? (
              <div className="flex items-center gap-2 text-slate-500"><Loader2 className="animate-spin" size={18} /> Cargando faltantes...</div>
            ) : (
              <div className="space-y-3">
                {faltantes.slice(0, 12).map((item, index) => (
                  <div key={item.rowIndex} className="rounded-2xl border border-slate-200 p-3">
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${index < 3 ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                        Prioridad {index + 1}
                      </span>
                      <span className="text-xs text-slate-500">{item.fecha || 'Sin fecha'}</span>
                    </div>
                    <div className="font-medium leading-tight">{item.material || item.maquina}</div>
                    <div className="mt-1 text-sm text-slate-600">{item.maquina}</div>
                    <div className="mt-2 text-sm"><strong>Cantidad:</strong> {item.cantidad || '-'}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card p-4 md:p-5">
            <h2 className="section-title mb-4">Mejoras propuestas</h2>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="rounded-xl bg-slate-50 p-3"><strong>1. Semáforo diario:</strong> ver en rojo tareas vencidas, en amarillo pendientes y en verde hechas.</div>
              <div className="rounded-xl bg-slate-50 p-3"><strong>2. Botón de desvío crítico:</strong> para marcar problemas urgentes que deban verse primero.</div>
              <div className="rounded-xl bg-slate-50 p-3"><strong>3. Historial por operario:</strong> medir quién carga tareas y desvíos para seguimiento y mejora continua.</div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
