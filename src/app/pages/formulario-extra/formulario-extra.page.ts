import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, Validators } from '@angular/forms';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { ModalController, NavParams } from '@ionic/angular/standalone';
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
  saldo = 0;
  colorSeleccionado: string = '#3880ff';
  listaColores = [
    '#3880ff', '#2fdf75', '#ffd534', '#919191', '#a333c8', '#d58230',
    '#44aeeb', '#20dabb', '#bca137', '#c1c1c1', '#d260d2', '#e4a260',
  ];
  @Input() extra: any; // Recibe la tarjeta si editas

  constructor(private modalCtrl: ModalController, private supabaseService: Supabase) { }

  ngOnInit(): void {
    // SI HAY INFO EN 'EXTRA', RELLENAMOS LAS VARIABLES
    if (this.extra) {
      this.nombre = this.extra.nombre;
      this.saldo = this.extra.saldo_inicial; // OJO: usa el nombre exacto de tu tabla
      this.colorSeleccionado = this.extra.color || '#4facfe';
    }
  }

  cancelar() {
    this.modalCtrl.dismiss();
  }

  guardar() {
    // Creamos el objeto con los datos de las variables [(ngModel)]
    const datosTarjeta = {
      nombre: this.nombre,
      saldo_inicial: Number(this.saldo), // Forzamos que sea número
      color: this.colorSeleccionado
    };

    console.log('Datos que salen del modal:', datosTarjeta);

    // Enviamos los datos de vuelta a la página que abrió el modal
    this.modalCtrl.dismiss(datosTarjeta);
  }
}
