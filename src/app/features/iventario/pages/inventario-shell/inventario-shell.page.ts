import { Component, computed, inject } from '@angular/core';
import { AuthStore } from '../../../../core/auth/store/auth.store';

@Component({
  selector: 'app-inventario-shell',
  imports: [],
  template: ` <p>inventario-shell works!</p> `,
  styles: ``
})
export class InventarioShellPage {
  readonly authStore = inject(AuthStore);

  readonly tabs = computed(() => {
    const base = [{
      label: 'Itens Patrimoniais',
      link: '/inventario/itens',
      icon: 'inventory_2'
    }];

    if (this.authStore.canGerenciarInventario()) {
      base.push(
        { label: 'Tipos de Bem', link: '/inventario/tipos-movel', icon: 'category' },
        { label: 'Características', link: '/inventario/caracteristicas', icon: 'list_alt' }
      );
    }
    return base;
  });
}
