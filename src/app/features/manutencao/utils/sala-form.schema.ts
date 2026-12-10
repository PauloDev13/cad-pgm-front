import { SalaFormModel } from '../models/manutencao-sala.model';
import { maxLength, required, schema, validate } from '@angular/forms/signals';
import { signal } from '@angular/core';

export const initialSalaFormModel: SalaFormModel = {
  numeroIdentificacao: '',
  andar: null,
  descricao: '',
  ativo: true
};

export const formModel = signal<SalaFormModel>(initialSalaFormModel);

export const salaSchema = schema<SalaFormModel>((path) => {
  required(path.numeroIdentificacao, {
    message: 'O nome/identificação da sala é obrigatório.'
  });

  validate(path.numeroIdentificacao, ({ value }) => {
    const val = value();
    if (val && val.trim().length === 0) {
      return {
        kind: 'blankIdentificacao',
        message: 'O nome/identificação da sala não pode conter apenas espaços.'
      };
    }
    return null;
  });

  maxLength(path.numeroIdentificacao, 50, {
    message: 'A identificação da sala deve ter no máximo 50 caracteres.'
  });

  required(path.andar, {
    message: 'O andar é obrigatório.'
  });

  maxLength(path.descricao, 255, {
    message: 'A descrição deve ter no máximo 255 caracteres.'
  });
});
