import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})

export class Supabase {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseKey, {
      auth: {
        persistSession: false,      // Evita el error de Navigator Lock
        autoRefreshToken: false,    // No necesitamos refrescar tokens si no hay login
        detectSessionInUrl: false   // Ignora parámetros de sesión en la URL
      }
    });
  }

  // ------------------------------ RECUPERAR VALORES ------------------------------
  async recuperarValores() {
    const year = new Date().getFullYear();
    const { data, error } = await this.supabase
      .from('valores') // Nombre de tabla
      .select('*')
      // Esto equivale a: WHERE fecha >= '2026-01-01' AND fecha <= '2026-12-31'
      .gte('fecha', `${year}-01-01`)
      .lte('fecha', `${year}-12-31`)
      .maybeSingle(); // Usamos maybeSingle para que no de error si no hay registros

    if (error) return null;
    return data;
  }

  // --------------------- ELIMINAR TARJETA + GASTOS ASOCIADOS ----------------------
  async eliminarTarjetaCompleta(idTarjeta: string) {
    return await this.supabase.rpc('eliminar_tarjeta_y_gastos', {
      p_id_tarjeta: idTarjeta
    });
  }

  // ------------------------- GUARDAR O ACTUALIZAR VALORES -------------------------
  async guardarValores(valores: any) {
    // Preparamos el objeto para Supabase
    const dataToSave = {
      // Si viene el ID (desde el payload), lo incluimos para que haga UPDATE
      ...(valores.id && { id: valores.id }),

      // Mapeamos: nombre_columna_sql: valores.nombreCampoAngular
      sueldo_mensual: Number(valores.sueldo_mensual) || 0,
      ahorro_porcentaje: Number(valores.ahorro_porcentaje) || 0,
      imprevistos_porcentaje: Number(valores.imprevistos_porcentaje) || 0,
      regalos_porcentaje: Number(valores.regalos_porcentaje) || 0,
      viajes_porcentaje: Number(valores.viajes_porcentaje) || 0,
      meses_restantes: Number(valores.meses_restantes) || 0,
      pagas_extra_cantidad: Number(valores.pagas_extra_cantidad) || 0,
      pagas_extra_numero: Number(valores.pagas_extra_numero) || 0,

      // El json traga el array directamente
      pagos_fijos: valores.pagos_fijos || [],
      fecha: new Date().toISOString(),
      updated_at: new Date().toISOString(),

      // calculos
      limite_diario: Number(valores.limite_diario),
      limite_mensual: Number(valores.limite_mensual),
      limite_viajes: Number(valores.limite_viajes),
      limite_imprevistos: Number(valores.limite_imprevistos),
      limite_regalos: Number(valores.limite_regalos),
      ahorro_anual: Number(valores.ahorro_anual),
      ahorro_mensual: Number(valores.ahorro_mensual),
      gasto_fijo_total: Number(valores.gasto_fijo_total),
      limite_anual: Number(valores.limite_anual)
    };

    return await this.supabase
      .from('valores')
      .upsert(dataToSave)
      .select();
  }

  // ----------------------------------- CREAR GASTO ---------------------------------
  async crearGasto(nuevoGasto: any) {
    // Preparamos el objeto para Supabase
    const dataToSave = {
      // Si viene el ID (desde el payload), lo incluimos para que haga UPDATE
      ...(nuevoGasto.id && { id: nuevoGasto.id }),
      nombre: String(nuevoGasto.nombre) || '',
      valor: Number(nuevoGasto.valor) || 0,
      tipo: String(nuevoGasto.tipo) || '',
      comentario: String(nuevoGasto.comentario) || '',
      tarjeta_id: String(nuevoGasto.tarjeta_id) || '',
      created_at: nuevoGasto.created_at,
      updated_at: nuevoGasto.created_at
    };

    return await this.supabase
      .from('gastos')
      .upsert(dataToSave)
      .select();
  }

  // ---------------------------------- RECUPERAR GASTOS ------------------------------
  async calculoMensualDiario() {
    try {
      const { data, error } = await this.supabase
        .from('calculo_mensual_diario')
        .select('*')
        .maybeSingle();

      if (error) {
        console.error('Error en Supabase:', error.message);
        return null;
      }

      return data;
    } catch (err) {
      console.error('Error inesperado:', err);
      return null;
    }
  }

  // ----------------------------------- CREAR TARJETA EXTRA ---------------------------------
  async crearExtra(extra: any) {
    // 1. Limpiamos y validamos los datos antes de enviar

    const dataToSave = {
      ...(extra.id && { id: extra.id }),
      nombre: extra.nombre,
      saldo_inicial: Number(extra.saldo_inicial) || 0,
      saldo_actual: Number(extra.saldo_inicial) || 0,
      color: extra.color || ''
    };

    return await this.supabase
      .from('extra')
      .upsert(dataToSave)
      .select();
  }

  // ------------------------------ RECUPERAR TARJETAS EXTRAS --------------------------
  async recuperarTarjetasExtras() {
    try {
      const { data, error } = await this.supabase
        .from('extra') // Tu tabla se llama 'extra'
        .select('*')
        .order('created_at', { ascending: false }); // Opcional: los más nuevos primero

      if (error) {
        console.error('Error en Supabase:', error.message);
        return { data: [], error }; // Devolvemos array vacío para evitar errores de .length
      }

      return { data, error: null };
    } catch (err) {
      console.error('Error inesperado:', err);
      return { data: [], error: err };
    }
  }


  // ------------------------------ EDTAR TARJETAS EXTRAS --------------------------
  async editarTarjetaExtra(idExtra: string, nuevoNombre: string, nuevoSaldoInicial: number, nuevoColor: string) {
    const { data, error } = await this.supabase.rpc('editar_tarjeta_extra', {
      target_id: idExtra,
      nuevo_nombre: nuevoNombre,
      nuevo_saldo_inicial: nuevoSaldoInicial,
      nuevo_color: nuevoColor
    });

    if (error) {
      console.error('Error en RPC editar_tarjeta_extra:', error.message);
    }

    return { data, error };
  }

  // ------------------------------ RECUPERAR CARGOS EXTRAS --------------------------
  async recuperarCargosExtras(idTarjeta: string) {
    return await this.supabase
      .from('gastos')
      .select('*')
      .eq('tipo', 'Extra')
      .eq('tarjeta_id', idTarjeta) // Filtro crítico para agrupar
      .order('created_at', { ascending: false });
  }

  // -------------------------------- ELIMINAR GASTOS EXTRAS --------------------------
  async eliminarGastoExtra(idGasto: string, idExtra: string, valor: number) {
    return await this.supabase.rpc('eliminar_gasto_extra', {
      p_id_gasto: idGasto,
      p_id_tarjeta: idExtra,
      p_valor_gasto: valor
    });
  }

  // -------------------------------- EDITAR GASTOS EXTRAS --------------------------
  async editarGastoExtra(idGasto: string, idExtra: string, nuevoValor: number, nuevoNombre: string, nuevaFecha: string) {
    const { data, error } = await this.supabase.rpc('editar_gasto_extra', {
      p_id_gasto: idGasto,     // Asegúrate que idGasto no sea null
      p_id_tarjeta: idExtra,   // Asegúrate que idExtra no sea null
      p_nuevo_valor: nuevoValor,
      p_nuevo_nombre: nuevoNombre,
      p_nueva_fecha: nuevaFecha
    });

    if (error) console.error('Error en RPC editar_gasto_extra:', error);
    return { data, error };
  }

  // ---------------------------------- DESCONTAR EXTRAS ------------------------------
  async descontarSaldoExtra(idFondo: string, cantidad: number) {
    try {
      // 1. Obtenemos el saldo que tiene la tarjeta ahora mismo
      const { data: fondo, error: errorFetch } = await this.supabase
        .from('extra') // Tu tabla de fondos extra
        .select('saldo_actual')
        .eq('id', idFondo)
        .single();

      if (errorFetch || !fondo) throw errorFetch;

      // 2. Calculamos el nuevo saldo
      const nuevoSaldo = fondo.saldo_actual - cantidad;

      // 3. Actualizamos la tabla con el saldo restado
      const { data, error: errorUpdate } = await this.supabase
        .from('extra')
        .update({ saldo_actual: nuevoSaldo })
        .eq('id', idFondo);

      if (errorUpdate) throw errorUpdate;

      return { data, error: null };

    } catch (err) {
      console.error('Error al descontar saldo:', err);
      return { data: null, error: err };
    }
  }

  // -------------------------------- OBTENER DATOS DEL MES ---------------------------
  async obtenerDatosMes(mesAnio: string) {
    try {
      // Usamos .rpc() para llamar a funciones de base de datos
      const { data, error } = await this.supabase.rpc('obtener_datos_mes', { mes_anio: mesAnio });

      if (error) {
        console.error('Error en Supabase RPC:', error.message);
        return null;
      }

      // Como la función SQL devuelve un JSON, 'data' ya es tu objeto {cumulo, gastos}
      return data;

    } catch (err) {
      console.error('Error inesperado al recuperar el mes:', err);
      return null;
    }
  }

  // ----------------------------- OBTENER DATOS EXTRAORDINARIO -----------------------
  async obtenerDatosExtraordinarios(categoria: string) {
    try {
      const { data, error } = await this.supabase.rpc('obtener_datos_extraordinarios', { p_categoria: categoria });

      if (error) {
        console.error('Error en Supabase RPC:', error.message);
        return null;
      }
      return data;

    } catch (err) {
      console.error('Error inesperado al recuperar el mes:', err);
      return null;
    }
  }

  // ------------------------------------ ELIMINAR GASTO -------------------------------
  async eliminarGasto(id: number) {
    return await this.supabase
      .from('gastos')
      .delete()
      .eq('id', id);
  }

  // ----------------------------------- ACTUALIZAR GASTO ------------------------------
  async actualizarGasto(id: string, nuevosDatos: any) {
    return await this.supabase
      .from('gastos')
      .update(nuevosDatos)
      .eq('id', id);
  }

  // ----------------------------- OBTENER COMPARATIVAS DE MESES ------------------------
  async obtenerComparativaMeses(mesesSeleccionados: string[]) {
    try {
      const { data, error } = await this.supabase
        .rpc('obtener_comparativa_meses', {
          meses_lista: mesesSeleccionados
        });

      if (error) {
        console.error('Error en RPC obtener_comparativa_meses:', error);
        return null;
      }

      return data;
    } catch (err) {
      console.error('Error inesperado:', err);
      return null;
    }
  }

  // ------------------------------- OBTENER MESES DISPONIBLES---------------------------
  async obtenerMesesDisponibles() {
    const { data, error } = await this.supabase.rpc('obtener_meses_disponibles');
    if (error) {
      console.error('Error al obtener meses:', error);
      return [];
    }
    return data;
  }

  // ------------------------------- OBTENER BAATALLA POR MESES ---------------------------
  async obtenerBatallaMeses(meses: string[]) {
    const { data, error } = await this.supabase
      .rpc('obtener_batalla_meses', {
        meses_lista: meses
      });

    if (error) {
      console.error('Error en la batalla de meses:', error);
      return [];
    }
    return data;
  }
}
