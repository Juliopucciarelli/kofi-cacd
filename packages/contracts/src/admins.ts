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
