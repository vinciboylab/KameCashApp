import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'inicio',
    loadComponent: () => import('./pages/inicio/inicio.page').then((m) => m.InicioPage),
  },
  {
    path: '',
    redirectTo: 'inicio',
    pathMatch: 'full',
  },
  {
    path: 'valores',
    loadComponent: () => import('./pages/valores/valores.page').then(m => m.ValoresPage)
  },
  {
    path: 'gasto',
    loadComponent: () => import('./pages/gasto/gasto.page').then( m => m.GastosPage)
  },
  {
    path: 'mes',
    loadComponent: () => import('./pages/mes/mes.page').then( m => m.MesPage)
  },
  {
    path: 'extraordinarios',
    loadComponent: () => import('./pages/extraordinarios/extraordinarios.page').then( m => m.ExtraordinariosPage)
  },
  {
    path: 'extra',
    loadComponent: () => import('./pages/extra/extra.page').then( m => m.ExtraPage)
  },
  {
    path: 'formulario-extra',
    loadComponent: () => import('./pages/formulario-extra/formulario-extra.page').then( m => m.FormularioExtraPage)
  },
  {
    path: 'estadisticas',
    loadComponent: () => import('./pages/estadisticas/estadisticas.page').then( m => m.EstadisticasPage)
  },
  {
    path: 'anuales',
    loadComponent: () => import('./pages/anuales/anuales.page').then( m => m.AnualesPage)
  }
];
