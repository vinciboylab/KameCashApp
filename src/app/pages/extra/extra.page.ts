import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';
import { FormularioExtraPage } from '../formulario-extra/formulario-extra.page';
import { ModalController, IonList, IonItemSliding, IonItemOptions, IonItemOption } from '@ionic/angular/standalone';
import { Supabase } from 'src/app/services/supabase';
import { AlertController } from '@ionic/angular';
import { GastosPage } from '../gasto/gasto.page';

@Component({
  selector: 'app-extra',
  templateUrl: './extra.page.html',
  styleUrls: ['./extra.page.scss'],
  standalone: true,
  imports: [IonItemOption, IonItemOptions, IonItemSliding, IonList, SHARED_IONIC_COMPONENTS, CommonModule, FormsModule]
})
export class ExtraPage implements OnInit {

  listaExtras: any[] = [];
  pagosPorTarjeta: { [key: string]: any[] } = {};

  constructor(private supabaseService: Supabase, private modalCtrl: ModalController, private alertCtrl: AlertController) { }

  ngOnInit() {
    this.cargarExtras();
  }

  async cargarExtras() {
    const { data: tarjetas, error } = await this.supabaseService.recuperarTarjetasExtras();

    if (!error && tarjetas) {
      this.listaExtras = tarjetas.map(t => ({ ...t, abierto: false }));

      // Cargamos los pagos y los guardamos en nuestro diccionario
      for (let tarjeta of this.listaExtras) {
        const { data: pagos } = await this.supabaseService.recuperarCargosExtras(tarjeta.id);
        // Guardamos los pagos usando el ID como llave
        this.pagosPorTarjeta[tarjeta.id] = pagos || [];
      }
    }
  }

  toggleDetalle(extra: any) {
    extra.abierto = !extra.abierto;
  }

  async anyadirGasto(fondo: any) {
    const modal = await this.modalCtrl.create({
      component: GastosPage,
      componentProps: {
        esExtra: true,
        idExtra: fondo.id,
        nombreExtra: fondo.nombre
      },
      mode: 'ios'
    });

    await modal.present();
    const { data } = await modal.onDidDismiss();

    if (data?.guardado) {
      await this.cargarExtras(); // Recargamos todo para actualizar saldos y listas
    }
  }

  // Esta es la que te pide el error en la línea 46
  async verDetalle(extra: any) {
    // 1. Si ya está abierto, lo cerramos
    if (extra.abierto) {
      extra.abierto = false;
      return;
    }

    // 2. Si vamos a abrir y no tenemos los datos, los cargamos
    if (!extra.movimientos || extra.movimientos.length === 0) {
      const { data, error } = await this.supabaseService.recuperarCargosExtras(extra.id);
      if (!error) {
        extra.movimientos = data;
      }
    }

    // 3. Abrimos el desplegable
    extra.abierto = true;
  }

  async abrirFormulario() {
    const modal = await this.modalCtrl.create({
      component: FormularioExtraPage,
      breakpoints: [0, 0.5, 0.85],
      initialBreakpoint: 0.85,
      handle: true
    });

    await modal.present();
    const { data } = await modal.onDidDismiss();

    // CAMBIO: Si data existe, es que el usuario rellenó el modal y dio a "Crear"
    if (data) {
      const { error } = await this.supabaseService.crearExtra(data);
      if (!error) {
        await this.cargarExtras(); // Recargamos la lista
      } else {
        console.error('Error al crear tarjeta:', error);
      }
    }
  }

  async borrarTarjeta(tarjeta: any) {
    const alert = await this.alertCtrl.create({
      header: '¡CUIDADO!',
      subHeader: `Vas a eliminar la tarjeta "${tarjeta.nombre}"`,
      message: 'Se borrarán permanentemente la tarjeta y todos los gastos asociados. Esta acción no se puede deshacer.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'ELIMINAR TODO',
          cssClass: 'danger-button', // Puedes darle estilo rojo en el CSS
          handler: async () => {
            const { error } = await this.supabaseService.eliminarTarjetaCompleta(tarjeta.id);

            if (!error) {
              // Actualizamos la lista local eliminando la tarjeta
              this.listaExtras = this.listaExtras.filter(t => t.id !== tarjeta.id);
              // También limpiamos el diccionario de pagos de esa tarjeta
              delete this.pagosPorTarjeta[tarjeta.id];
            } else {
              console.error("Error al eliminar tarjeta:", error);
            }
          }
        }
      ]
    });

    await alert.present();
  }

  async eliminarGasto(gasto: any, tarjeta: any) {
    const alert = await this.alertCtrl.create({
      header: 'Confirmar borrado',
      message: `¿Eliminar "${gasto.nombre}"? Se devolverán ${gasto.valor}€ al saldo.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          handler: async () => {
            // LLAMADA AL RPC DE SQL: Maneja borrado y suma de saldo en un solo paso
            const { error } = await this.supabaseService.eliminarGastoExtra(gasto.id, tarjeta.id, gasto.valor);

            if (!error) {
              this.cargarExtras();
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async editarGasto(gasto: any, tarjeta: any) {
    const modal = await this.modalCtrl.create({
      component: GastosPage,
      componentProps: {
        gasto: gasto,
        esEdicion: true,
        esExtra: true,
        idExtra: tarjeta.id
      },
      mode: 'ios'
    });

    await modal.present();
    const { data } = await modal.onDidDismiss();

    // El modal de GastosPage debe llamar al RPC de editar_gasto_extra al guardar
    if (data?.actualizado) {
      this.cargarExtras();
    }
  }

  async editarTarjeta(extra: any) {
    const modal = await this.modalCtrl.create({
      component: FormularioExtraPage,
      componentProps: { extra: { ...extra } } // Le pasamos la tarjeta al modal
    });

    await modal.present();
    const { data } = await modal.onDidDismiss();

    if (data) {
      const { error } = await this.supabaseService.editarTarjetaExtra(
        extra.id,
        data.nombre,
        data.saldo_inicial,
        data.color
      );

      if (!error) {
        await this.cargarExtras();
      } else {
      }
    }
  }

  getNivelKi(extra: any): string {
    const porcentaje = (extra.saldo_actual / extra.saldo_inicial) * 100;
    if (porcentaje <= 15) return 'ki-critico';  // Rojo y rápido
    if (porcentaje <= 50) return 'ki-bajo';      // Naranja/Amarillo
    return 'ki-normal';                          // El que ya tienes (verde/azul)
  }
}