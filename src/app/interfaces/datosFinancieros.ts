// src/app/interfaces/datos.interface.ts

export interface DatosFinancieros {
  id?: number;
  // Campos del formulario
  sueldoMensual: number;
  mesesRestantes: number;
  pagasExtraCantidad: number;
  pagasExtraNumero: number;
  viajesPorcentaje: number;
  imprevistosPorcentaje: number;
  regalosPorcentaje: number;
  ahorroPorcentaje: number;
  pagosFijos: PagoFijo[];

  // Campos calculados para BBDD
  limiteDiario?: string;
  limiteMensual?: string;
  limiteViajes?: string;
  limiteImprevistos?: string;
  limiteRegalos?: string;
  ahorroAnual?: string;
  gastoFijoTotal?: string;
  limiteAnual?: string;

  updated_at?: string;
}

export interface PagoFijo {
  nombre: string;
  valor: number;
}
