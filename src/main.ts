import { bootstrapApplication } from '@angular/platform-browser';
import { RouteReuseStrategy, provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';
import { APP_ICONS } from './app/icons.config';
import { addIcons } from 'ionicons';

import { routes } from './app/app.routes';
import { AppComponent } from './app/app.component';

import { provideEchartsCore } from 'ngx-echarts';

// Registramos los iconos antes o durante el bootstrap
addIcons(APP_ICONS);

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular({
      mode: 'ios', // Opcional: fuerza el estilo iOS
    }),
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideEchartsCore({ echarts: () => import('echarts') }),
  ],
});
