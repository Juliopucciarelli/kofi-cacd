import { obterPrisma } from '@kofi/db';

export async function cpfEmClaro(usuarioId: string) {
  return obterPrisma().dados_fiscais_usuario.findUnique({ where: { usuario_id: usuarioId } });
}
