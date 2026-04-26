import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { ModalController } from '@ionic/angular/standalone';
import { Supabase } from 'src/app/services/supabase';

@Component({
  selector: 'app-formulario-extra',
  templateUrl: './formulario-extra.page.html',
  styleUrls: ['./formulario-extra.page.scss'],
  standalone: true,
  imports: [SHARED_IONIC_COMPONENTS, CommonModule, FormsModule]

})
export class FormularioExtraPage implements OnInit {
  nombre: string = '';
  saldo: number | null = null;
  colorSeleccionado: string = '#3880ff';

  listaColores = [
    '#3880ff', '#2fdf75', '#ffd534', '#919191', '#a333c8', '#d58230', 
    '#44aeeb', '#20dabb', '#bca137', '#c1c1c1', '#d260d2', '#e4a260', 
  ];

  constructor(private modalCtrl: ModalController, private supabaseService: Supabase) { }

  ngOnInit(): void {
  }

  cancelar() {
    this.modalCtrl.dismiss();
  }

  async guardar() { // Añadimos 'async' aquí
    const data = {
      nombre: this.nombre,
      saldo_inicial: this.saldo,
      saldo_actual: this.saldo,
      color: this.colorSeleccionado,
      icono: 'wallet-outline',
      created_at: new Date()
    };

    try {
      // 1. Esperamos a que Supabase responda
      const { error } = await this.supabaseService.crearExtra(data);

      // 2. Comprobamos si hubo un error real en la inserción
      if (!error) {
        // 3. Cerramos devolviendo la señal de éxito
        await this.modalCtrl.dismiss({ creado: true });
      } else {
        console.error("Error de Supabase:", error.message);
        // Opcional: mostrar una alerta al usuario aquí
      }
    } catch (e) {
      console.error("Error inesperado:", e);
    }
  }

}
