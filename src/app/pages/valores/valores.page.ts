import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormGroup, FormControl, FormArray } from '@angular/forms';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { Supabase } from 'src/app/services/supabase';
import { Calculos } from 'src/app/services/calculos';
import { IonList } from "@ionic/angular/standalone";

@Component({
  selector: 'app-valores',
  templateUrl: './valores.page.html',
  styleUrls: ['./valores.page.scss'],
  standalone: true,
  imports: [IonList,  CommonModule, FormsModule, ReactiveFormsModule, SHARED_IONIC_COMPONENTS ]
})
export class ValoresPage implements OnInit {

  authForm: FormGroup;
  objetoGastos: any = null; // Para que el *ngIf no falle
  idActual: number | null = null; // Guardamos el ID de la fila de Supabase
  anioActual = new Date().getFullYear();
  fechaActualizacion = "";

  constructor(private supabaseService: Supabase, private calculosService: Calculos) {
    // Inicializamos el formulario con los campos que pide el HTML
    this.authForm = new FormGroup({
      sueldoMensual: new FormControl(null),
      mesesRestantes: new FormControl(null),
      pagasExtraCantidad: new FormControl(null),
      pagasExtraNumero: new FormControl(null),
      viajesPorcentaje: new FormControl(null),
      imprevistosPorcentaje: new FormControl(null),
      regalosPorcentaje: new FormControl(null),
      ahorroPorcentaje: new FormControl(null),
      pagosFijos: new FormArray([])
    });
  }

  ngOnInit() {
    this.cargarConfiguracionBBDD();
  }

  // --------------------------- COGER PAGOS FIJOS ---------------------------
  get getPagosFijosArray() {
    return this.authForm.get('pagosFijos') as FormArray;
  }

  // --------------------------- AÑADIR PAGOS FIJOS ---------------------------
  aniadirPagoFijo() {
    const nuevoGasto = new FormGroup({
      nombre: new FormControl(''),
      valor: new FormControl('')
    });
    this.getPagosFijosArray.push(nuevoGasto);
  }
  // --------------------------- ELIMINAR PAGOS FIJOS ---------------------------
  eliminarPagoFijo(index: number) {
    this.getPagosFijosArray.removeAt(index);
  }

  // --------------------------- CALCULAR AHORRO ---------------------------
  calcularAhorro() {
    const datosForm = this.authForm.value;
    const resp = this.calculosService.calcularAhorro(datosForm);
    this.objetoGastos = {
      limiteDiario: resp.limiteDiario,
      limiteMensual: resp.limiteMensual,
      limiteViajes: resp.limiteViajes,
      limiteImprevistos: resp.limiteImprevistos,
      limiteRegalos: resp.limiteRegalos,
      ahorroAnual: resp.ahorroAnual,
      ahorroMensual: resp.ahorroMensual,
      gastoFijoTotal: resp.gastoFijoTotal,
      limiteAnual: resp.limiteAnual
    };
  }

  async cargarConfiguracionBBDD() {
    try {
      const datos = await this.supabaseService.recuperarValores();

      // Si no hay datos (ej. año nuevo), no hacemos nada y dejamos los placeholders
      if (!datos) {
        return;
      }

      // Guardamos el ID para saber que la próxima vez es una actualización (UPDATE)
      this.idActual = datos.id;

      // Saco la fecha de actualizacion
      const fecha = new Date(datos.updated_at);
      const fechaFormateada = new Intl.DateTimeFormat('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false // Para formato 24h
      }).format(fecha).replace(',', '');

      this.fechaActualizacion = fechaFormateada;

      const clean = (val: any) => (val === 0 ? null : val);

      // 🔸 Rellenar campos simples
      this.authForm.patchValue({
        sueldoMensual: clean(datos.sueldo_mensual),
        mesesRestantes: clean(datos.meses_restantes),
        pagasExtraCantidad: clean(datos.pagas_extra_cantidad),
        pagasExtraNumero: clean(datos.pagas_extra_numero),
        viajesPorcentaje: clean(datos.viajes_porcentaje),
        imprevistosPorcentaje: clean(datos.imprevistos_porcentaje),
        regalosPorcentaje: clean(datos.regalos_porcentaje),
        ahorroPorcentaje: clean(datos.ahorro_porcentaje),
      });

      // 🔸 Rellenar FormArray de Pagos Fijos
      this.getPagosFijosArray.clear();
      if (datos.pagos_fijos && Array.isArray(datos.pagos_fijos)) {
        datos.pagos_fijos.forEach((pago: any) => {
          const nuevoGasto = new FormGroup({
            nombre: new FormControl(pago.nombre || ''),
            valor: new FormControl(clean(pago.valor))
          });
          this.getPagosFijosArray.push(nuevoGasto);
        });
      }

    } catch (error) {
      console.error('Error cargando datos de Supabase:', error);
    }
  }

  async guardarConfiguracion() {
    const valoresForm = this.authForm.value;
    const payload = {
      ...(this.idActual && { id: this.idActual }),
      sueldo_mensual: Number(valoresForm.sueldoMensual) || 0,
      meses_restantes: Number(valoresForm.mesesRestantes) || 0,
      pagas_extra_cantidad: Number(valoresForm.pagasExtraCantidad) || 0,
      pagas_extra_numero: Number(valoresForm.pagasExtraNumero) || 0,
      viajes_porcentaje: Number(valoresForm.viajesPorcentaje) || 0,
      imprevistos_porcentaje: Number(valoresForm.imprevistosPorcentaje) || 0,
      regalos_porcentaje: Number(valoresForm.regalosPorcentaje) || 0,
      ahorro_porcentaje: Number(valoresForm.ahorroPorcentaje) || 0,
      pagos_fijos: valoresForm.pagosFijos || [],
      fecha: new Date().toISOString(), // Usar formato ISO suele ser más seguro para SQL
      updated_at: new Date().toISOString(),
      limite_diario: this.objetoGastos.limiteDiario,
      limite_mensual: this.objetoGastos.limiteMensual,
      limite_viajes: this.objetoGastos.limiteViajes,
      limite_imprevistos: this.objetoGastos.limiteImprevistos,
      limite_regalos: this.objetoGastos.limiteRegalos,
      ahorro_anual: this.objetoGastos.ahorroAnual,
      ahorro_mensual: this.objetoGastos.ahorroMensual,
      gasto_fijo_total: this.objetoGastos.gastoFijoTotal,
      limite_anual: this.objetoGastos.limiteAnual
    };

    try {
      const res: any = await this.supabaseService.guardarValores(payload);

      if (res?.error) {
        console.error("Error de Supabase detectado:", res.error);
        return;
      }

      if (res?.data && res.data.length > 0) {
        this.idActual = res.data[0].id;
        console.log('¡Plan guardado correctamente!');
      }
    } catch (err) {
      console.error("Error crítico en el bloque try/catch:", err);
    }
  }
}