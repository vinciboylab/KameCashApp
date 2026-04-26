import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, ReactiveFormsModule, Validators, FormGroup } from '@angular/forms';
import { Supabase } from 'src/app/services/supabase';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { ModalController } from '@ionic/angular/standalone';

@Component({
  selector: 'app-gastos',
  templateUrl: './gasto.page.html',
  styleUrls: ['./gasto.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SHARED_IONIC_COMPONENTS]
})
export class GastosPage implements OnInit {

  @Input() gasto: any; // El objeto que llega del modal
  @Input() esExtra: boolean = false;
  @Input() idExtra: string = '';
  @Input() nombreExtra: string = '';
  @Input() esEdicion: boolean = false; // Recibido desde ExtraPage
  formularioGasto: FormGroup;
  idActual: string | null = null; // Guardamos el ID de la fila de Supabase

  constructor(private supabaseService: Supabase, private fb: FormBuilder, private modalCtrl: ModalController) {
    // Inicializamos el formulario con los campos vacios
    this.formularioGasto = this.fb.group({
      nombre: ['', [Validators.required]],
      valor: ['', [Validators.required]],
      tipo: ['', [Validators.required]],
      comentario: ['']
    });
  }

  ngOnInit() {
    // Si el objeto gasto existe, cargamos sus datos en el formulario   
    if (this.gasto) {
      this.idActual = this.gasto.id;

      this.formularioGasto.patchValue({
        nombre: this.gasto.nombre,
        valor: this.gasto.valor,
        tipo: String(this.gasto.tipo || '').trim(),
        comentario: this.gasto.comentario
      });
    }
  }

  // Crea una variable de control
  cargando: boolean = false;

async aniadirGasto() {
  if (this.cargando || this.formularioGasto.invalid) return;

  this.cargando = true;
  const datos = this.formularioGasto.value;

  try {
    let res: any;

    // 1. Lógica de guardado (se mantiene igual)
    if (this.idActual && this.idExtra) {
      res = await this.supabaseService.editarGastoExtra(this.idActual, this.idExtra, datos.valor, datos.nombre);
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
      
      console.log("Gasto guardado en modo página (formulario limpio)");
    }

  } catch (err: any) {
    console.error("Error al guardar:", err);
  } finally {
    this.cargando = false;
  }
}

  get titulo() {
    return this.esEdicion ? 'Editar Gasto' : 'Nuevo Gasto';
  }

  get textoBoton() {
    return this.esEdicion ? 'Actualizar Gasto' : 'Guardar Gasto';
  }
}