export type Task = {
  rowIndex: number;
  fecha: string;
  dia: string;
  tarea: string;
  responsable: string;
  apoyo: string;
  apoyo2: string;
  prioridad: string;
  estado: string;
  observacion: string;
  desviacion: string;
  area: string;
  planificado: string;
};

export type Faltante = {
  rowIndex: number;
  fecha: string;
  maquina: string;
  material: string;
  cantidad: string;
  area: string;
  fechaOrdenable: number;
};

export type Deviation = {
  createdAt: string;
  usuario: string;
  descripcion: string;
  imageUrl?: string;
  source: 'local' | 'backend';
};
