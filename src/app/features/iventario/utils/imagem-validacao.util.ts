export const INVENTARIO_FOTO_MAX_BYTES = 1_572_864; // 1.5 MB (1536 KB)
export const INVENTARIO_FOTO_TIPOS_PERMITIDOS = ['image/jpeg', 'image/png'] as const;

export interface ValidacaoImagemResult {
  valida: boolean;
  erro?: string;
}

export function validarArquivoFotoInventario(file: File): ValidacaoImagemResult {
  const mimeValido = INVENTARIO_FOTO_TIPOS_PERMITIDOS.includes(
    file.type as (typeof INVENTARIO_FOTO_TIPOS_PERMITIDOS)[number]
  );

  if (!mimeValido) {
    return {
      valida: false,
      erro: 'Formato inválido. Selecione apenas imagens JPG ou PNG.'
    };
  }

  if (file.size > INVENTARIO_FOTO_MAX_BYTES) {
    return {
      valida: false,
      erro: 'A imagem excede o limite máximo de 1.5 MB (1536 KB).'
    };
  }

  return { valida: true };
}
