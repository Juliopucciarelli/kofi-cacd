import { z } from 'zod';

const PREENCHA = 'Preencha este campo.';

/**
 * E-mail do Admin, sempre em minúsculas: o Better Auth procura o usuário com `email.toLowerCase()`,
 * e `usuarios.email` diferencia maiúsculas (design.md, Contrato).
 */
const Email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, PREENCHA)
  .pipe(z.email({ message: 'Informe um e-mail válido.' }).max(254, { message: 'Informe um e-mail válido.' }));

/** Login do Admin em /admin/entrar: os campos vazios são marcados sem chamar o servidor (ADMAUTH-13). */
export const EntrarAdminReq = z.object({
  email: Email,
  senha: z.string().min(1, PREENCHA).max(128),
});

export type EntrarAdminReq = z.infer<typeof EntrarAdminReq>;

/** Convite de admin: e-mail fora do formato ou com mais de 254 caracteres marca o campo (ADMAUTH-50). */
export const ConvidarAdminReq = z.object({ email: Email });

export type ConvidarAdminReq = z.infer<typeof ConvidarAdminReq>;

/** Resposta do convite: o e-mail normalizado, que a tela põe em "Convite enviado para <e-mail>." (ADMAUTH-17). */
export const ConviteCriadoRes = z.object({ email: z.string() });

export type ConviteCriadoRes = z.infer<typeof ConviteCriadoRes>;

/** Senha do Admin: de 12 a 128 caracteres (REQ-015). */
const Senha = z.string().min(12, 'A senha precisa ter de 12 a 128 caracteres.').max(128, 'A senha precisa ter de 12 a 128 caracteres.');

/** A confirmação diferente da senha marca o campo da confirmação (ADMAUTH-23, ADMAUTH-27). */
const confirmacaoConfere: [(dados: { senha: string; confirmacao: string }) => boolean, { message: string; path: string[] }] = [
  (dados) => dados.senha === dados.confirmacao,
  { message: 'As senhas não conferem.', path: ['confirmacao'] },
];

/**
 * Aceite do convite. O token vai no corpo, nunca no caminho que a rota loga (ADMAUTH-46). Nome vazio,
 * senha fora de 12 a 128 ou confirmação diferente marcam o campo (ADMAUTH-23).
 */
export const AceitarConviteReq = z
  .object({
    token: z.string().min(1).max(64),
    nome: z.string().trim().min(1, PREENCHA).max(180),
    senha: Senha,
    confirmacao: z.string(),
  })
  .refine(...confirmacaoConfere);

export type AceitarConviteReq = z.infer<typeof AceitarConviteReq>;

/** Resposta do aceite: o e-mail do novo admin, que a tela usa para entrar (ADMAUTH-20). */
export const ConviteAceitoRes = z.object({ email: z.string() });

export type ConviteAceitoRes = z.infer<typeof ConviteAceitoRes>;

/** Resposta de desativar e reativar: a situação gravada (ADMAUTH-31, ADMAUTH-32). */
export const AdminAlteradoRes = z.object({ id: z.string(), ativo: z.boolean() });

export type AdminAlteradoRes = z.infer<typeof AdminAlteradoRes>;

/** Pedido do link de redefinição em /admin/redefinir-senha (ADMAUTH-24). */
export const PedirRedefinicaoReq = z.object({ email: Email });

export type PedirRedefinicaoReq = z.infer<typeof PedirRedefinicaoReq>;

/** Senha nova pelo link de redefinição: 12 a 128 caracteres e confirmação igual (ADMAUTH-27). */
export const NovaSenhaReq = z.object({ senha: Senha, confirmacao: z.string() }).refine(...confirmacaoConfere);

export type NovaSenhaReq = z.infer<typeof NovaSenhaReq>;

/** O primeiro admin, lido de ADMIN_EMAIL, ADMIN_SENHA e ADMIN_NOME (ADMAUTH-35, ADMAUTH-37). */
export const PrimeiroAdmin = z.object({
  email: Email,
  senha: Senha,
  nome: z
    .string()
    .trim()
    .max(180)
    .optional()
    .transform((nome) => nome || 'Administrador'),
});
