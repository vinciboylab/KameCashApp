import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { NgxEchartsModule } from 'ngx-echarts';
import { Supabase } from 'src/app/services/supabase';
import { ModalController, IonItemSliding, IonItemOptions, IonItemOption } from '@ionic/angular/standalone';
import { GastosPage } from '../gasto/gasto.page';

@Component({
  selector: 'app-mes',
  templateUrl: './mes.page.html',
  styleUrls: ['./mes.page.scss'],
  standalone: true,
  imports: [IonItemOption, IonItemOptions, IonItemSliding, SHARED_IONIC_COMPONENTS, CommonModule, FormsModule, NgxEchartsModule]
})
export class MesPage implements OnInit {

  // Declarar las variables que el HTML reclama
  options: any = {}; // Para ECharts
  gastoTotal: number = 0;
  limiteMensual: number = 0;
  valorOpcionSelect: string | undefined;
  valorMesSelecciondo: string | undefined;
  listaGastos: any = [];
  gastos: any = [];
  listaOpcionesSelect: any;
  categoriaAbierta: string | undefined;
  datosMes: any = null;
  readonly CATEGORIAS_MASTER = ['Restaurantes', 'Comida', 'Frikeo', 'Gasolina', 'Gamer', 'Otros'];

  constructor(private supabaseService: Supabase, private modalCtrl: ModalController) { }

  ngOnInit() {
    const hoy = new Date().toISOString().substring(0, 7);
    this.valorMesSelecciondo = hoy;
    const fecha = new Date(hoy + '-01');
    const mes = fecha.toLocaleString('es-ES', { month: 'long' });
    const anio = fecha.getFullYear();
    this.valorOpcionSelect = `${mes.charAt(0).toUpperCase()}${mes.slice(1)} ${anio}`;
    this.seleccionaMes({ detail: { value: hoy } });
  }

  calcularTotalCategoria(lista: any[]): string {
    const total = lista.reduce((acc, item) => acc + (parseFloat(item.valor) || 0), 0);
    return total.toFixed(2);
  }

  iconoPorCategoria(categoria: string): string {
    const icons: any = {
      'Restaurantes': 'restaurant-outline',
      'Comida': 'cart-outline',
      'Gasolina': 'car-sport-outline',
      'Frikeo': 'logo-octocat',
      'gamer': 'game-controller-outline',
      'Otros': 'ellipsis-horizontal-outline'
    };
    return icons[categoria] || 'cash-outline';
  }

  async seleccionaMes(event: any) {
    let mesAnio = '';
    if (event?.detail?.value) {
      mesAnio = event?.detail?.value;
    }
    else {
      mesAnio = event;
    }

    this.valorMesSelecciondo = mesAnio;
    const data = await this.supabaseService.obtenerDatosMes(mesAnio);
    if (data) {

      // Recupero los datos de la funcion
      this.datosMes = data;

      // Los meses para el selector vienen aquí ahora
      this.listaOpcionesSelect = data.meses;

      // Los gastos y la gráfica
      this.listaGastos = this.agruparPorCategoria(data.gastos);
      this.prepararGrafica(this.datosMes.gastos);
    }
  }

  private agruparPorCategoria(gastos: any[]): any[] {
    if (!gastos || gastos.length === 0) return [];

    // 1. Agrupamos usando un objeto como mapa temporal
    const grupos = gastos.reduce((acc, gasto) => {
      const categoria = gasto.tipo || 'Otros';
      if (!acc[categoria]) {
        acc[categoria] = [];
      }
      acc[categoria].push(gasto);
      return acc;
    }, {});

    // 2. Lo convertimos al formato que espera tu HTML (GrupoGasto[])
    return Object.keys(grupos).map(key => ({
      nombre: key,
      lista: grupos[key]
    }));
  }

  prepararGrafica(gastos: any[]) {
    // 1. Creamos un mapa inicial con todas las categorías a 0
    const totales: { [key: string]: number } = {};
    this.CATEGORIAS_MASTER.forEach(cat => totales[cat] = 0);

    // 2. Sumamos los gastos reales sobre ese mapa
    gastos.forEach(g => {
      const cat = g.tipo || 'Otros';
      // Solo sumamos si la categoría está en nuestra lista maestra
      if (totales.hasOwnProperty(cat)) {
        totales[cat] += g.valor;
      } else {
        totales['Otros'] += g.valor;
      }
    });

    // 3. Extraemos los arrays para ECharts
    const nombresCategorias = Object.keys(totales);
    const valoresTotales = Object.values(totales);

    this.configurarOpcionesGrafica(nombresCategorias, valoresTotales);
  }

  configurarOpcionesGrafica(categorias: string[], valores: number[]) {
    const limiteMaximo = this.limiteMensual || 1000;
    const valorMasAlto = Math.max(...valores);
    const topeEjeY = Math.max(limiteMaximo, valorMasAlto) * 1.1;

    this.options = {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: {
        left: '3%',
        right: '3%',
        bottom: '10%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: categorias,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
        axisLabel: {
          color: '#aaa',
          fontSize: 10,
          fontFamily: 'Orbitron',
          rotate: 60
        }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: topeEjeY,
        interval: limiteMaximo / 4,
        splitLine: {
          lineStyle: { color: 'rgba(255, 255, 255, 0.05)', type: [5, 5] }
        },
        axisLabel: { show: false },
        axisLine: { show: false }
      },
      series: [
        {
          data: valores.map(item => Number(item).toFixed(2)),
          type: 'bar',
          barWidth: '45%',
          showBackground: true,
          backgroundStyle: {
            color: 'rgba(255, 255, 255, 0.02)',
            borderRadius: [5, 5, 0, 0]
          },
          itemStyle: {
            color: {
              type: 'linear', x: 0, y: 1, x2: 0, y2: 0,
              colorStops: [
                { offset: 0, color: '#00f2fe' },
                { offset: 1, color: '#4facfe' }
              ]
            },
            borderRadius: [5, 5, 0, 0],
            shadowBlur: 10,
            shadowColor: 'rgba(79, 172, 254, 0.5)'
          },
          label: {
            show: true,
            position: 'top',
            formatter: '{c}€',
            color: '#fff',
            fontFamily: 'Orbitron',
            fontSize: 13
          },
          markLine: {
            symbol: ['none', 'none'],
            silent: true,
            data: [{
              yAxis: limiteMaximo,
              label: {
                show: true,
                position: 'end',
                formatter: 'LÍMITE',
                color: '#ff4d4d',
                fontFamily: 'Orbitron',
                fontSize: 8
              },
              lineStyle: { color: 'rgba(255, 77, 77, 0.5)', type: 'dashed', width: 2 }
            }]
          }
        }
      ],
      animationDuration: 1200
    };
  }

  async editarItem(datos: any) {
    const modal = await this.modalCtrl.create({
      component: GastosPage,
      componentProps: {
        gasto: datos,
        esEdicion: true
      },
      mode: 'ios'
    });

    await modal.present();

    // Esperamos a que el modal se cierre
    const { data } = await modal.onDidDismiss();

    if (data?.actualizado) {
      this.seleccionaMes(this.valorMesSelecciondo);
    }
  }

  async eliminarItem(datos: any) {
    // Guardamos el nombre de la categoría antes de borrar
    const categoriaActual = this.listaGastos.find((g: { lista: { id: any; }[]; }) => g.lista.some((item: { id: any; }) => item.id === datos.id))?.nombre;

    const { error } = await this.supabaseService.eliminarGasto(datos.id);
    if (!error) {
      this.seleccionaMes({ detail: { value: this.valorMesSelecciondo } });
    }
    // Después de actualizar la lista, forzamos que se mantenga abierta
    setTimeout(() => {
      this.categoriaAbierta = categoriaActual;
    }, 100);
  }

  trackByFn(index: number, item: any) {
    return item.nombre; // O un ID único si lo tienes
  }
}