import { calcularHashBusca, cifrar, decifrar } from '@kofi/core/cripto';
import { obterPrisma } from '../cliente.js';

export interface DadosFiscais {
  cpf: string;
  nomeFiscal: string;
  cep: string;
  enderecoNumero: string;
  telefone?: string | null;
}

export interface ChavesDadosFiscais {
  /** CHAVE_CIFRA_DADOS decodificada: 32 bytes. */
  cifra: Buffer;
  /** CHAVE_HASH_CPF. */
  hashCpf: string;
}

const soDigitos = (valor: string) => valor.replace(/\D/g, '');

/**
 * Única escrita em dados_fiscais_usuario (N10): CPF, CEP, número e telefone vão cifrados em
 * AES-256-GCM, e o CPF ganha um hash HMAC para busca (BASE-14).
 */
export async function gravarDadosFiscais(usuarioId: string, dados: DadosFiscais, chaves: ChavesDadosFiscais): Promise<void> {
  const cpf = soDigitos(dados.cpf);
  const colunas = {
    cpf_ciphertext: cifrar(cpf, chaves.cifra),
    cpf_hash_busca: calcularHashBusca(cpf, chaves.hashCpf),
    nome_fiscal: dados.nomeFiscal,
    cep: cifrar(dados.cep, chaves.cifra),
    endereco_numero: cifrar(dados.enderecoNumero, chaves.cifra),
    telefone: dados.telefone ? cifrar(dados.telefone, chaves.cifra) : null,
  };
  await obterPrisma().dados_fiscais_usuario.upsert({
    where: { usuario_id: usuarioId },
    create: { usuario_id: usuarioId, ...colunas },
    update: { ...colunas, updated_at: new Date() },
  });
}

/** Lê e decifra os dados fiscais; devolve null quando o usuário não tem. */
export async function lerDadosFiscais(usuarioId: string, chaves: ChavesDadosFiscais): Promise<DadosFiscais | null> {
  const linha = await obterPrisma().dados_fiscais_usuario.findUnique({ where: { usuario_id: usuarioId } });
  if (!linha) return null;
  return {
    cpf: decifrar(linha.cpf_ciphertext, chaves.cifra),
    nomeFiscal: linha.nome_fiscal,
    cep: decifrar(linha.cep, chaves.cifra),
    enderecoNumero: decifrar(linha.endereco_numero, chaves.cifra),
    telefone: linha.telefone ? decifrar(linha.telefone, chaves.cifra) : null,
  };
}
