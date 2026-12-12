import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/guards/auth.guard';

export const MANUTENCAO_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'meus-chamados',
    pathMatch: 'full'
  },
  {
    path: 'meus-chamados',
    title: 'Meus Chamados | Manutenção PGM Natal',
    loadComponent: () => import('./pages/chamados-meus/chamados-meus.page')
  },
  {
    path: 'fila',
    title: 'Fila Geral de Manutenção | PGM Natal',
    canActivate: [roleGuard],
    data: { roles: ['admin', 'admin-daglc', 'tramitador', 'almoxarifado'] }, // Ou perfil de almoxarifado/manutenção
    loadComponent: () => import('./pages/chamados-fila/chamados-fila.page')
  },
  {
    path: 'dashboard',
    title: 'Indicadores de Manutenção | PGM Natal',
    loadComponent: () => import('./pages/manutencao-dashboard/manutencao-dashboard.page')
  },
  {
    path: 'catalogo',
    title: 'Catálogo de Serviços | Manutenção PGM Natal',
    canActivate: [roleGuard],
    data: { roles: ['admin', 'admin-daglc'] },
    loadComponent: () => import('./pages/manutencao-catalogo/manutencao-catalogo.page')
  },
  {
    path: 'salas',
    title: 'Cadastro de Salas | Manutenção PGM Natal',
    canActivate: [roleGuard],
    data: { roles: ['admin', 'admin-daglc'] },
    loadComponent: () => import('./pages/manutencao-salas/manutencao-salas.page')
  }
];
