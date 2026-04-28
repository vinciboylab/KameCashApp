import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, ReactiveFormsModule, Validators, FormGroup } from '@angular/forms';
import { Supabase } from 'src/app/services/supabase';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { ModalController, IonDatetimeButton, IonModal, IonDatetime, IonSpinner } from '@ionic/angular/standalone';

@Component({
  selector: 'app-gastos',
  templateUrl: './gasto.page.html',
  styleUrls: ['./gasto.page.scss'],
  standalone: true,
  imports: [IonSpinner, IonDatetime, IonModal, IonDatetimeButton, CommonModule, FormsModule, ReactiveFormsModule, SHARED_IONIC_COMPONENTS]
})
export class GastosPage implements OnInit {

  @Input() gasto: any; // El objeto que llega del modal
  @Input() esExtra: boolean = false;
  @Input() idExtra: string = '';
  @Input() nombreExtra: string = '';
  @Input() esEdicion: boolean = false; // Recibido desde ExtraPage
  formularioGasto: FormGroup;
  idActual: string | null = null; // Guardamos el ID de la fila de Supabase
  fechaTemporal: string = new Date().toISOString();

  constructor(private supabaseService: Supabase, private fb: FormBuilder, private modalCtrl: ModalController) {
    // Inicializamos el formulario con los campos vacios
    this.formularioGasto = this.fb.group({
      nombre: ['', [Validators.required]],
      valor: ['', [Validators.required]],
      tipo: ['', [Validators.required]],
      comentario: [''],
      // Inicializamos con la fecha y hora actual en formato ISO
      created_at: [new Date().toISOString(), [Validators.required]]
    });
  }

  ngOnInit() {
    // Si el objeto gasto existe, cargamos sus datos en el formulario   
    if (this.gasto) {
      this.idActual = this.gasto.id;
      // Si editamos, cargamos la fecha del gasto
      this.fechaTemporal = this.gasto.created_at || new Date().toISOString();

      this.formularioGasto.patchValue({
        nombre: this.gasto.nombre,
        valor: this.gasto.valor,
        tipo: String(this.gasto.tipo || '').trim(),
        comentario: this.gasto.comentario,
        // Si el gasto tiene fecha, la cargamos; si no, la actual
        //created_at: this.gasto.created_at || new Date().toISOString()
      });
    }
    else {
      // SI ES NUEVO: Creamos la fecha local "plana"
      const ahora = new Date();
      const offset = ahora.getTimezoneOffset() * 60000; // diferencia en milisegundos
      // Esto crea un ISO pero con tu hora local y le quita la 'Z' al final
      this.fechaTemporal = new Date(ahora.getTime() - offset).toISOString().slice(0, -1);
    }

  }

  // Crea una variable de control
  cargando: boolean = false;

  /*async aniadirGasto() {
    if (this.cargando || this.formularioGasto.invalid) return;

    this.cargando = true;
    const datos = this.formularioGasto.value;

    try {
      let res: any;

      // 1. Lógica de guardado (se mantiene igual)
      if (this.idActual && this.idExtra) {
        res = await this.supabaseService.editarGastoExtra(this.idActual, this.idExtra, datos.valor, datos.nombre, datos.created_at);
      }
      else if (this.idActual) {
        res = await this.supabaseService.actualizarGasto(this.idActual, datos);
      }
      else {
        res = await this.supabaseService.crearGasto({ ...datos, tarjeta_id: this.idExtra || null });
        if (this.idExtra && !res.error) {
          await this.supabaseService.descontarSaldoExtra(this.idExtra, datos.valor);
        }
      }

      if (res?.error) throw res.error;

      // --- AQUÍ ESTÁ EL TRUCO PARA QUE FUNCIONE EN AMBOS CASOS ---

      // 2. Intentamos obtener el modal superior
      const modalActual = await this.modalCtrl.getTop();

      if (modalActual) {
        // CASO MODAL: Si existe un modal, lo cerramos y devolvemos la señal de éxito
        this.formularioGasto.reset();
        await this.modalCtrl.dismiss({ actualizado: true, guardado: true });
      } else {
        // CASO PÁGINA: Si no hay modal, solo limpiamos el formulario para seguir escribiendo
        this.formularioGasto.reset();
      }

    } catch (err: any) {
      console.error("Error al guardar:", err);
    } finally {
      this.cargando = false;
    }
  }*/

  async aniadirGasto() {
    // 1. Verificación inicial
    if (this.cargando || this.formularioGasto.invalid) {
      console.log("Formulario no válido o cargando:", this.formularioGasto.value);
      return;
    }

    this.cargando = true;

    // 2. Preparar el Payload
    const datosForm = this.formularioGasto.value;
    const payload = {
      ...datosForm,
      id: this.idActual, // Si es nulo, Supabase creará uno nuevo
      created_at: this.fechaTemporal,
      tarjeta_id: this.idExtra || null
    };

    try {
      let res: any;

      // 3. Ejecutar la acción (Edición RPC o Upsert normal)
      if (this.idActual && this.idExtra) {
        // Caso especial: Editar gasto extra con saldo de tarjeta
        res = await this.supabaseService.editarGastoExtra(
          this.idActual,
          this.idExtra,
          payload.valor,
          payload.nombre,
          payload.created_at
        );
      } else {
        // Caso general: Crear o Editar normal
        console.log('payload: ', payload);
        
        res = await this.supabaseService.crearGasto(payload);
        // Si res no tiene error y existe idExtra, significa que es un gasto nuevo en una tarjeta
        if (!res.error && this.idExtra) {
          await this.supabaseService.descontarSaldoExtra(this.idExtra, payload.valor);
          console.log("Saldo descontado de la tarjeta extra");
        }
      }

      if (res?.error) throw res.error;

      // 4. Lógica de éxito y RESETEO
      const modalActual = await this.modalCtrl.getTop();

      if (modalActual) {
        // Si es modal, reseteamos y cerramos
        this.idActual = null; // IMPORTANTE: Limpiar ID antes de cerrar
        this.formularioGasto.reset();
        await this.modalCtrl.dismiss({ actualizado: true, guardado: true });
      } else {
        // SI ES PÁGINA FIJA (Aquí es donde fallaba el flujo continuo)

        // A. Limpiar el ID para que el próximo registro sea una CREACIÓN
        this.idActual = null;

        // B. Resetear el formulario con valores vacíos
        this.formularioGasto.reset({
          nombre: '',
          valor: '',
          tipo: '',
          comentario: ''
        });

        // C. Limpiar estados de validación para que no salga en rojo
        Object.keys(this.formularioGasto.controls).forEach(key => {
          const control = this.formularioGasto.get(key);
          control?.setErrors(null);
          control?.markAsPristine();
          control?.markAsUntouched();
        });

        // D. Resetear la fecha a "ahora" (Local)
        const ahora = new Date();
        const offset = ahora.getTimezoneOffset() * 60000;
        this.fechaTemporal = new Date(ahora.getTime() - offset).toISOString().slice(0, -1);

        console.log("Gasto guardado. Formulario listo para el siguiente.");
      }

    } catch (error) {
      console.error("Error al guardar:", error);
    } finally {
      // 5. Liberar el estado de carga siempre
      this.cargando = false;
    }
  }

  cambiarFecha(event: any) {
    const nuevoValor = event.detail.value;
    if (nuevoValor) {
      this.fechaTemporal = nuevoValor;
      console.log("Fecha actualizada a:", this.fechaTemporal);
    }
  }

  get titulo() {
    return this.esEdicion ? 'Editar Gasto' : 'Nuevo Gasto';
  }

  get textoBoton() {
    return this.esEdicion ? 'Actualizar Gasto' : 'Guardar Gasto';
  }
}