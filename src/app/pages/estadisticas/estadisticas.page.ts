import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { Supabase } from 'src/app/services/supabase';
import { NgApexchartsModule } from "ng-apexcharts";
import { IonList, IonCheckbox } from "@ionic/angular/standalone";
import { IonModal } from '@ionic/angular';

@Component({
  selector: 'app-estadisticas',
  templateUrl: './estadisticas.page.html',
  styleUrls: ['./estadisticas.page.scss'],
  standalone: true,
  imports: [IonCheckbox, IonList, SHARED_IONIC_COMPONENTS, CommonModule, FormsModule, NgApexchartsModule]
})
export class EstadisticasPage implements OnInit {

  hayDatos: any;
  mesMaximo: string = '';
  mediaGasto: number = 0;
  chartOptions: any;
  listaMesesDisponibles: any[] = [];
  @ViewChild('miModal') modal!: IonModal;
  mesesSeleccionados: string[] = [];
  mayorSubida: string = '';
  porcentajeDiferencia: number = 0;
  categoriaPrincipal: string = '';
  totalesMeses: any[] = [];
  porcentajeCategoriaPrincipal: number = 0;
  topCatMes1: any;
  topCatMes2: any;
  statsLuchadores: any;
  statsBatalla: any[] = [];

  constructor(private supabaseService: Supabase) { }

  ngOnInit() { }

  async ionViewWillEnter() {
    const meses = await this.supabaseService.obtenerMesesDisponibles();
    if (meses) {
      this.listaMesesDisponibles = meses;
    }
  }

  async actualizarEstadisticas(event: any) {
    const mesesSeleccionados = event.detail.value; // Ejemplo: ['2026-01', '2026-02']

    if (mesesSeleccionados.length === 0) {
      this.hayDatos = false;
      return;
    }

    // Llamamos a una nueva función RPC que acepte un array
    const { data, error } = await this.supabaseService.obtenerComparativaMeses(mesesSeleccionados);

    console.log(data);

    if (data) {
      this.hayDatos = true;
      this.procesarDatosGrafica(data);
    }
  }

  procesarDatosGrafica(data: any[]) {
    if (!data || data.length === 0) {
      this.hayDatos = false;
      return;
    }

    const todasLasCategorias = [...new Set(data.map(item => item.categoria))];
    const gruposPorMes = data.reduce((acc, curr) => {
      if (!acc[curr.mes_id]) acc[curr.mes_id] = [];
      acc[curr.mes_id].push(curr);
      return acc;
    }, {});

    const series = Object.keys(gruposPorMes).map(mesId => {
      const itemsDelMes = gruposPorMes[mesId];

      // Simplemente tomamos el nombre formateado que ya viene del SQL
      const nombreParaLeyenda = itemsDelMes[0].mes_nombre_formateado;

      const datosNormalizados = todasLasCategorias.map(cat => {
        const registro = itemsDelMes.find((i: any) => i.categoria === cat);
        return registro ? registro.total_categoria : 0;
      });

      return {
        name: nombreParaLeyenda, // Ejemplo: "Mar 2026"
        data: datosNormalizados
      };
    });

    // 4. Configurar ApexCharts con la Línea Suave (la de antes)
    this.chartOptions = {
      series: series,
      chart: {
        type: 'line',
        height: 380,
        toolbar: {
          show: false
        },
        animations: {
          enabled: true
        },
        background: 'transparent',
        dropShadow: {
          enabled: false
        },
        zoom: {
          enabled: false
        }
      },
      // Líneas sólidas y finas como en la captura
      stroke: {
        curve: 'straight', // Cambiamos 'smooth' por 'straight' para ese look técnico
        width: 2
      },
      // Los puntos (Markers) son la clave
      markers: {
        size: 5, // <--- Esto los hace visibles siempre
        colors: ['#ffffff'],
        strokeColors: ['#3880ff', '#2dd36f', '#eb445a'],
        fillOpacity: 1,
        strokeOpacity: 1,
        strokeWidth: 3,
        shape: "circle",
        alwaysOnKey: 'any',
        discrete: [],
        hover: {
          size: 8, // Crece al pulsar
          sizeOffset: 3
        }
      },
      xaxis: {
        categories: todasLasCategorias,
        position: 'bottom',
        labels: {
          show: true,
          rotate: -25,
          rotateAlways: true,
          minHeight: 60, // <--- IMPORTANTE: Da espacio para que el texto no se corte
          style: {
            colors: '#ffffff', // <--- Cambia a blanco puro para que resalte
            fontSize: '12px',
            fontWeight: 500
          }
        },
        axisBorder: { show: true, color: '#444' },
        axisTicks: { show: true }
      },
      yaxis: {
        labels: {
          style: { colors: '#888' },
          formatter: (val: number) => val.toLocaleString() // Formato con miles
        }
      },
      grid: {
        padding: {
          bottom: 20, // Empuja la gráfica hacia arriba para que quepan las etiquetas
          left: 10,
          right: 10
        },
        borderColor: 'rgba(255,255,255,0.1)'
      },
      legend: {
        position: 'bottom', // En tu imagen la leyenda está abajo
        horizontalAlign: 'center',
        labels: {
          colors: '#c5c5c5'
        },
        itemMargin: {
          horizontal: 15, // Espacio entre un mes y otro
          vertical: 10    // Espacio por arriba/abajo
        },
        markers: {
          width: 12,
          height: 12,
          strokeWidth: 0,
          radius: 12,    // Hace que el marcador de la leyenda sea un círculo perfecto
          offsetX: -5    // <--- ESTO separa el punto del texto del propio mes
        }
      },
      tooltip: {
        theme: 'dark',
        shared: true,
        intersect: false,
        y: {
          formatter: (val: number) => val.toFixed(2) + ' €'
        }
      }
    };

    // 5. Y por supuesto, calcular los dos valores de abajo
    this.calcularInsights();
  }

  cerrarYActualizar() {
    // Filtramos los meses que el usuario marcó en el modal
    this.mesesSeleccionados = this.listaMesesDisponibles.filter(m => m.seleccionado).map(m => m.valor);
    console.log(this.mesesSeleccionados);

    if (this.modal) {
      this.modal.dismiss();
    }

    // Llamamos a la función que ya teníamos para cargar la gráfica
    this.actualizarEstadisticasConArray(this.mesesSeleccionados);
  }

  async actualizarEstadisticasConArray(meses: string[]) {
    if (meses.length === 0) {
      this.hayDatos = false;
      return;
    }

    const data = await this.supabaseService.obtenerComparativaMeses(meses);
    if (data) {
      this.hayDatos = true;
      this.procesarDatosGrafica(data);
    }
  }

  async calcularInsights() {
    // Solo pedimos la "batalla" si hay exactamente 2 meses seleccionados
    if (this.mesesSeleccionados && this.mesesSeleccionados.length === 2) {
      try {
        // Llamamos al servicio y esperamos los datos ya calculados por SQL
        this.statsBatalla = await this.supabaseService.obtenerBatallaMeses(this.mesesSeleccionados);
      } catch (error) {
        console.error('Error al cargar la batalla:', error);
        this.statsBatalla = [];
      }
    } else {
      // Si no hay 2 meses, vaciamos para que el *ngIf oculte la sección de batalla
      this.statsBatalla = [];
    }
  }
}
