import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AuthStore } from '../../../../core/auth/store/auth.store';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-inventario-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex flex-col flex-1 min-h-0 h-full w-full'
  },
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatTabsModule,
    MatIconModule
  ],
  template: `
    <div class="bg-gray-50 rounded-2xl p-4 md:p-6 mx-auto  w-full h-full flex flex-col min-h-0">
      <div class="mb-4 shrink-0">
        <h1 class="text-xl md:text-2xl font-bold text-blue-800 leading-tight m-0">
          Inventário do Mobiliário
        </h1>
        <p class="text-sm text-gray-500 mt-1 mb-0">
          Controle patrimonial de bens móveis da Procuradoria Geral do Município
        </p>
      </div>

      <nav
        mat-tab-nav-bar
        [tabPanel]="tabPanel"
        class="bg-white rounded-t-xl border border-b-0 border-gray-200 px-2 shrink-0"
      >
        @for (tab of tabs(); track tab.link) {
          <a
            mat-tab-link
            [routerLink]="tab.link"
            routerLinkActive
            #rla="routerLinkActive"
            [active]="rla.isActive"
          >
            <mat-icon class="!mr-2 !text-lg">{{ tab.icon }}</mat-icon>
            {{ tab.label }}
          </a>
        }
      </nav>

      <mat-tab-nav-panel
        #tabPanel
        class="bg-white rounded-b-xl shadow-sm border border-gray-200 p-4 flex-1 flex flex-col min-h-0"
      >
        <router-outlet />
      </mat-tab-nav-panel>
    </div>
  `
})
export default class InventarioShellPage {
  readonly authStore = inject(AuthStore);

  readonly tabs = computed(() => {
    const base = [{
      label: 'Itens Patrimoniais',
      link: '/inventario/itens',
      icon: 'inventory_2'
    }];

    if (this.authStore.canGerenciarInventario()) {
      base.push(
        {
          label: 'Tipos de Ativo',
          link: '/inventario/tipos-movel',
          icon: 'category'
        },
        {
          label: 'Características',
          link: '/inventario/caracteristicas',
          icon: 'list_alt'
        }
      );
    }
    return base;
  });
}
