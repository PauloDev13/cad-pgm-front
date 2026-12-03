// ==========================================
// 1. TIPO DE BEM (TipoMovel)
// ==========================================
import { TipoMovelFormModel } from '../models/tipo-movel.model';
import { disabled, maxLength, required, schema, validate } from '@angular/forms/signals';
import { CaracteristicaFormModel } from '../models/caracteristica.model';
import { InventarioFormModel } from '../models/inventario.model';

export const initialTipoMovelModel: TipoMovelFormModel = {
  nome: '',
  descricao: '',
  ativo: true
};

export const tipoMovelSchema = schema<TipoMovelFormModel>((path) => {
  required(path.nome, { message: 'O nome do tipo de bem é obrigatório' });
  validate(path.nome, ({ value }) => {
    if (value() && value().trim().length === 0) {
      return {
        kind: 'notBlank',
        message: 'O nome não pode conter apenas espaços'
      };
    }
    return null;
  });
  maxLength(path.nome, 100, { message: 'O nome deve ter no máximo 100 caracteres' });

  maxLength(path.descricao, 255, { message: 'A descrição deve ter no máximo 255 caracteres' });
});

// ==========================================
// 2. CARACTERÍSTICA (DescricaoCaracteristica)
// ==========================================
export const initialCaracteristicaModel: CaracteristicaFormModel = {
  tipoMovelId: null,
  descricao: '',
  ativo: true
};

export const caracteristicaSchema = schema<CaracteristicaFormModel>((path) => {
  required(path.tipoMovelId, { message: 'Selecione o tipo de bem vinculado' });
  required(path.descricao, { message: 'A descrição da característica é obrigatória' });
  validate(path.descricao, ({ value }) => {
    if (value() && value().trim().length === 0) {
      return {
        kind: 'notBlank',
        message: 'A descrição não pode conter apenas espaços'
      };
    }
    return null;
  });

  maxLength(path.descricao, 150, { message: 'A descrição deve ter no máximo 150 caracteres' });
});

// ==========================================
// 3. ITEM PATRIMONIAL (Inventario)
// ==========================================
export const initialInventarioModel: InventarioFormModel = {
  numeroTombo: '',
  tipoMovelId: null,
  descricaoCaracteristicaId: null,
  andar: null,
  salaId: null,
  estadoConservacao: null,
  observacao: ''
};

export const inventarioSchema = schema<InventarioFormModel>((path) => {
  required(path.numeroTombo, { message: 'O número do tombo é obrigatório' });
  validate(path.numeroTombo, ({ value }) => {
    if (value() && value().trim().length === 0) {
      return { kind: 'notBlank', message: 'O número do tombo não pode conter apenas espaços' };
    }
    return null;
  });
  maxLength(path.numeroTombo, 50, { message: 'O tombo deve ter no máximo 50 caracteres' });

  required(path.tipoMovelId, { message: 'Selecione o tipo de bem' });

  // Cascata 1: desabilita Característica enquanto Tipo de Bem não for selecionado
  disabled(path.descricaoCaracteristicaId, ({ valueOf }) => !valueOf(path.tipoMovelId));
  required(path.descricaoCaracteristicaId, { message: 'Selecione a característica' });

  required(path.andar, { message: 'Selecione o andar' });

  // Cascata 2: desabilita Sala enquanto Andar não for selecionado
  disabled(path.salaId, ({ valueOf }) => !valueOf(path.andar));
  required(path.salaId, { message: 'Selecione a sala' });

  required(path.estadoConservacao, { message: 'Selecione o estado de conservação' });
});
