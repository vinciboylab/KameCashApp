import { Injectable } from '@angular/core';
import { DatosFinancieros } from '../interfaces/datosFinancieros';

@Injectable({
  providedIn: 'root',
})
export class Calculos {

  calcularAhorro(payload: DatosFinancieros) {

    // --- 1. Ganancias ---
    // Forzamos Number para evitar que concatene strings
    const sueldoMensual = Number(payload.sueldoMensual) || 0;
    const mesesRestantes = Number(payload.mesesRestantes) || 0;
    const pagasExtraCantidad = Number(payload.pagasExtraCantidad) || 0;
    const pagasExtraNumero = Number(payload.pagasExtraNumero) || 0;

    const gananciaTotalMeses = sueldoMensual * mesesRestantes;
    const gananciaTotalPagas = pagasExtraCantidad * pagasExtraNumero;
    const gananciasTotal = gananciaTotalMeses + gananciaTotalPagas;

    // --- 2. Gastos Fijos (Sumatorio del FormArray) ---
    let gastosFijos = 0;
    payload.pagosFijos.forEach((element: any) => {
      gastosFijos += (Number(element.valor) || 0);
    });
    const gastosFijosTotalPeriodo = gastosFijos * mesesRestantes;

    // --- 3. Porcentajes ---
    const ahorroAnual = (gananciasTotal * (Number(payload.ahorroPorcentaje) || 0)) / 100;
    const imprevistos = (gananciasTotal * (Number(payload.imprevistosPorcentaje) || 0)) / 100;
    const viajes = (gananciasTotal * (Number(payload.viajesPorcentaje) || 0)) / 100;
    const regalos = (gananciasTotal * (Number(payload.regalosPorcentaje) || 0)) / 100;
    const ahorroMensual = mesesRestantes > 0 ? (ahorroAnual / mesesRestantes) : 0;

    // --- 4. Lógica de Fechas (Tal cual la tenías) ---
    const hoy = new Date();
    const ultimoDiaMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();

    // --- 5. Límites ---
    const gastoTotalComprometido = gastosFijosTotalPeriodo + imprevistos + ahorroAnual + viajes + regalos;
    const limiteAnual = gananciasTotal - gastoTotalComprometido;
    const limiteMensual = mesesRestantes > 0 ? (limiteAnual / mesesRestantes) : 0;
    const limiteDiario = limiteMensual / ultimoDiaMes;

    // --- 6. Devolvemos el objeto con los nombres que quieras guardar en BBDD ---
    return {
      limiteDiario: Number(limiteDiario.toFixed(2)),
      limiteMensual: Number(limiteMensual.toFixed(2)),
      ahorroAnual: Number(ahorroAnual.toFixed(2)),
      ahorroMensual: Number(ahorroMensual.toFixed(2)),
      gastoFijoTotal: Number(gastosFijosTotalPeriodo.toFixed(2)),
      limiteAnual: Number(limiteAnual.toFixed(2)),
      // Viajes
      limiteViajes: Number(viajes.toFixed(2)),
      // Imprevistos    
      limiteImprevistos: Number(imprevistos.toFixed(2)),
      // Regalos    
      limiteRegalos: Number(regalos.toFixed(2)),
      // Totales
    };
  }
}
