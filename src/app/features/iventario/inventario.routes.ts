import { roleGuard } from '../../core/auth/guards/auth.guard';
import { Routes } from '@angular/router';

export const INVENTARIO_ROUTES: Routes = [
  {
    path: '',
    canActivate: [roleGuard],
    data: { roles: ['admin', 'admin-daglc', 'almoxarifado', 'tramitador'] },
    loadComponent: () =>
      import('./pages/inventario-shell/inventario-shell.page'),
    children: [
      { path: '', redirectTo: 'itens', pathMatch: 'full' },
      {
        path: 'itens',
        title: 'Itens Patrimoniais | Inventário PGM Natal',
        loadComponent: () =>
          import('./pages/inventario-list/inventario-list.page')
      },
      {
        path: 'tipos-movel',
        title: 'Tipos de Bem | Inventário PGM Natal',
        canActivate: [roleGuard],
        data: { roles: ['admin', 'admin-daglc'] },
        loadComponent: () =>
          import('./pages/tipo-movel-list/tipo-movel-list.page')
      },
      {
        path: 'caracteristicas',
        title: 'Características | Inventário PGM Natal',
        canActivate: [roleGuard],
        data: { roles: ['admin', 'admin-daglc'] },
        loadComponent: () =>
          import('./pages/caracteristica-list/caracteristica-list.page')
      }
    ]
  }
];
