import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import { verifySessionToken, SessionTokenPayload } from '../utils/security';

export type SetorAcesso = SessionTokenPayload['setor'];

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      session?: SessionTokenPayload;
    }
  }
}

/** Exige token Bearer válido (assinado e não expirado). */
export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Autenticação obrigatória. Faça login novamente.', 401));
  }

  const payload = verifySessionToken(header.slice(7).trim());
  if (!payload) {
    return next(new AppError('Sessão inválida ou expirada. Faça login novamente.', 401));
  }

  const headerTenant = req.headers['x-tenant-slug'];
  if (typeof headerTenant === 'string' && headerTenant.trim()) {
    const normalizedHeaderTenant = headerTenant.trim().toLowerCase().replace(/\.notuslab\.lims$/, '');
    if (normalizedHeaderTenant !== payload.tenant.toLowerCase()) {
      return next(new AppError('Sessão não pertence ao laboratório ativo.', 403));
    }
  }

  req.session = payload;
  next();
};

/**
 * RBAC: autoriza apenas os setores informados. ADMIN possui acesso universal.
 * Bloqueia acessos cruzados entre Recepção e Laboratório.
 */
export const authorize = (...setores: SetorAcesso[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const setor = req.session?.setor;
    if (!setor) {
      return next(new AppError('Autenticação obrigatória.', 401));
    }
    if (setor !== 'ADMIN' && !setores.includes(setor)) {
      return next(new AppError(`Acesso negado: o setor ${setor} não possui permissão para este recurso.`, 403));
    }
    next();
  };
