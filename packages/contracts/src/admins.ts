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
