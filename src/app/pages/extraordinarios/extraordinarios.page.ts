import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { ModalController, IonList, IonItemSliding, IonItemOptions, IonItemOption } from '@ionic/angular/standalone';
import { Supabase } from 'src/app/services/supabase';
import { ActivatedRoute } from '@angular/router';
import { NgxEchartsModule } from 'ngx-echarts';
import { GastosPage } from '../gasto/gasto.page';
import { ViewChild } from '@angular/core';

@Component({
  selector: 'app-extraordinarios',
  templateUrl: './extraordinarios.page.html',
  styleUrls: ['./extraordinarios.page.scss'],
  standalone: true,
  imports: [IonItemOption, IonItemOptions, IonItemSliding, IonList, SHARED_IONIC_COMPONENTS,
    CommonModule, FormsModule, NgxEchartsModule]
})
export class ExtraordinariosPage implements OnInit {

  @ViewChild(IonList) ionList!: IonList; // Añade esta referencia
  categoriaActual: string = '';
  iconoActual: string = '';
  porcentajeConsumo: number = 0;
  datos: any;
  options: any;
  listaGastos: any;

  constructor(private supabaseService: Supabase, private modalCtrl: ModalController, private route: ActivatedRoute) { }

  ngOnInit() {
    this.categoriaActual = this.route.snapshot.paramMap.get('categoria') || '';

    if (this.categoriaActual == 'Regalos') { this.iconoActual = 'gift-outline' }
    if (this.categoriaActual == 'Imprevistos') { this.iconoActual = 'construct-outline' }
    if (this.categoriaActual == 'Viajes') { this.iconoActual = 'airplane-outline' }
    this.cargarDatosAnuales();
  }

  // Función auxiliar para determinar el estado
  get estadoPresupuesto() {
    if (this.porcentajeConsumo >= 90) return 'critico'; // Te pasaste
    if (this.porcentajeConsumo >= 70) return 'advertencia'; // Estás cerca
    return 'ok'; // Todo bajo control
  }

  /*async cargarDatosAnuales() {
    try {
      // Llamamos al RPC pasándole la categoría (ej: 'Viajes')
      const res: any = await this.supabaseService.obtenerDatosExtraordinarios(this.categoriaActual);

      // Verificamos si hay error o si no hay datos
      if (!res) {
        this.listaGastos = []; // Limpiamos si no hay respuesta
        console.error('No se recibió respuesta de Supabase');
        return;
      }

      const { stats, grafica, listado } = res;

      if (stats) {
        this.datos = stats;
        if (this.datos.limite_anual > 0) {
          this.porcentajeConsumo = (this.datos.consumo_anual / this.datos.limite_anual) * 100;
        }
      }

      if (grafica) {
        this.generarGraficaAnual(grafica);
      }

      if (listado) {
        this.listaGastos = listado;

        // Si necesitas un ID de referencia (por ejemplo, de la tabla valores)
        // podrías sacarlo si lo incluyes en el RPC, pero aquí ya tienes los gastos.
      }

    } catch (err) {
      console.error('Error en cargarDatosAnuales:', err);
    }
  }*/

  async cargarDatosAnuales() {
    try {
      const res: any = await this.supabaseService.obtenerDatosExtraordinarios(this.categoriaActual);

      if (!res) {
        this.listaGastos = []; // Limpiamos si no hay respuesta
        return;
      }

      const { stats, grafica, listado } = res;

      // Si listado es nulo o vacío, reseteamos todo a cero
      if (!listado || listado.length === 0) {
        this.listaGastos = [];
        this.porcentajeConsumo = 0;
        this.datos = {
          limite_anual: stats?.limite_anual || 0,
          consumo_anual: 0,
          disponible: stats?.limite_anual || 0
        };
        this.options = null; // Oculta la gráfica si no hay datos
        return;
      }

      // Si hay datos, asignamos normalmente
      this.listaGastos = listado;
      this.datos = stats;
      if (this.datos.limite_anual > 0) {
        this.porcentajeConsumo = (this.datos.consumo_anual / this.datos.limite_anual) * 100;
      }

      if (grafica) {
        this.generarGraficaAnual(grafica);
      }

    } catch (err) {
      console.error('Error en cargarDatosAnuales:', err);
    }
  }

  generarGraficaAnual(datos: any[]) {
    // Mapeamos los meses y los totales
    const meses = datos.map(d => d.etiqueta);
    const totales = datos.map(d => d.total);

    this.options = {
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: meses,
        axisLine: { lineStyle: { color: '#94a3b8' } },
        axisLabel: { color: '#94a3b8', fontSize: 10, interval: 0 }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: this.datos?.limite_anual || 1000,
        // OCULTAMOS LAS ETIQUETAS (Los números de la izquierda)
        axisLabel: {
          show: false
        },
        // OCULTAMOS LA LÍNEA DEL EJE (Opcional, para más limpieza)
        axisLine: {
          show: false
        },
        // OCULTAMOS LOS PEQUEÑOS TICKS
        axisTick: {
          show: false
        },
        // Mantenemos las líneas horizontales de fondo muy sutiles
        splitLine: {
          lineStyle: {
            color: 'rgba(255, 255, 255, 0.03)',
            type: 'solid'
          }
        }
      },
      series: [
        {
          data: totales,
          type: 'bar',
          barWidth: '60%',
          // --- ESTA ES LA PARTE QUE FALTA ---
          label: {
            show: true,
            position: 'top',      // Lo pone encima de la barra
            distance: 10,         // Separación de la barra
            color: '#ffffff',     // Texto blanco para modo oscuro
            fontSize: 10,
            fontWeight: 'bold',
            formatter: (params: any) => {
              // Solo muestra el número si es mayor a 0
              return params.value > 0 ? params.value + '€' : '';
            }
          },
          // ----------------------------------
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: '#3880ff' },
                { offset: 1, color: '#2fdf75' }
              ]
            },
            borderRadius: [4, 4, 0, 0]
          },
          emphasis: {
            itemStyle: { color: '#ffd534' }
          }
        }
      ],
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#1a1f2c',
        borderColor: '#3880ff',
        textStyle: { color: '#fff' },
        formatter: '{b}: <b>{c}€</b>'
      }
    };
  }

  async editarGasto(gasto: any) {
    gasto.tipo = this.categoriaActual;
    const modal = await this.modalCtrl.create({
      component: GastosPage,
      componentProps: {
        gasto: gasto,
        esEdicion: true
      },
      mode: 'ios'
    });

    await modal.present();

    // Esperamos a que el modal se cierre
    const { data } = await modal.onDidDismiss();


    if (data?.actualizado) {
      await this.cargarDatosAnuales();
    }
  }

  async eliminarGasto(gasto: any) {
    // 1. Cerramos cualquier ítem deslizado para que no se bloquee la UI
    if (this.ionList) {
      await this.ionList.closeSlidingItems();
    }

    const { error } = await this.supabaseService.eliminarGasto(gasto.id);

    if (!error) {
      // 2. Refrescamos los datos
      await this.cargarDatosAnuales();
    }
  }
}
