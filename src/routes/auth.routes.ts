import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { CategoriaProfissional, SetorFuncionario } from '@prisma/client';
import AuthService from '../services/AuthService';
import { authenticate } from '../middlewares/auth';

const router = Router();

const identifySchema = z.object({
  tenant: z.string().trim().min(1, 'O domínio do laboratório é obrigatório.'),
  username: z.string().trim().min(1, 'O nome de usuário é obrigatório.'),
});

const loginSchema = z.object({
  tenant: z.string().trim().min(1, 'O domínio do laboratório é obrigatório.'),
  username: z.string().trim().min(1, 'O nome de usuário é obrigatório.'),
  password: z.string().min(1, 'A senha é obrigatória.'),
  setor: z.nativeEnum(SetorFuncionario).optional(),
  categoria: z.nativeEnum(CategoriaProfissional).nullable().optional(),
});

router.post('/identify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tenant, username } = identifySchema.parse(req.body);
    const data = await AuthService.identifyStaff(tenant, username);

    res.json({
      success: true,
      data,
      error: null,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = loginSchema.parse(req.body);
    const data = await AuthService.loginStaff(payload);

    res.json({
      success: true,
      data,
      error: null,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await AuthService.getSessionProfile(req.session!);

    res.json({
      success: true,
      data: profile,
      error: null,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
