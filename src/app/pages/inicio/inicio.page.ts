import { Component, OnInit } from '@angular/core';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Supabase } from 'src/app/services/supabase';

@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.page.html',
  styleUrls: ['./inicio.page.scss'],
  standalone: true,
  imports: [SHARED_IONIC_COMPONENTS, CommonModule, FormsModule, RouterLink]
})

export class InicioPage implements OnInit {

  informacion: any | undefined

  salida: any;

  principales = [
    { title: 'Gasto', icon: 'card-outline', router: '/gasto' },
    { title: 'Mes', icon: 'calendar-number-outline', router: '/mes' }
  ];

  secundarios = [
    { title: 'Viajes', icon: 'airplane-outline', router: ['/extraordinarios', { categoria: 'Viajes' }] },
    { title: 'Imprevistos', icon: 'construct-outline', router: ['/extraordinarios', { categoria: 'Imprevistos' }] },
    { title: 'Rgalos', icon: 'gift-outline', router: ['/extraordinarios', { categoria: 'Regalos' }] },
    { title: 'Estadisticas', icon: 'stats-chart-outline', router: '/estadisticas' },
    { title: 'Anuales', icon: 'analytics-outline', router: '/anuales' },
    { title: 'Extra', icon: 'star-outline', router: '/extra' },
  ];

  constructor(private supabaseService: Supabase) { }

  ngOnInit() {}

  ionViewWillEnter() {
    console.log('La página va a entrar, refrescando datos...');
    this.cargarGastos();
  }

  getColorClass(dias: number | undefined) {
    if (!dias) return 'safe-zone';
    if (dias > 15) return 'safe-zone';    // Verde - Todo tranquilo
    if (dias > 7) return 'warning-zone';  // Oro - Cuidado (Stamina bajando)
    return 'danger-zone';                 // Rojo - ¡Final Boss! (Vida crítica)
  }

  getGastoClass(consumo: number, limite: number) {
    if (!limite || limite <= 0) return 'safe-gasto';
    const porcentaje = (consumo / limite) * 100;

    if (porcentaje < 50) return 'safe-gasto';    // Todo ok
    if (porcentaje < 85) return 'warning-gasto'; // Alerta
    return 'danger-gasto';                       // ¡Pánico!
  }

  async cargarGastos() {
    const info = await this.supabaseService.calculoMensualDiario();
    if (info) {
      this.informacion = info;
    }
  }
}