import { CategoriaProfissional, SetorFuncionario } from '@prisma/client';
import prisma from '../prisma';
import { AppError } from '../errors/AppError';
import { SessionTokenPayload, signSessionToken, verifyPassword } from '../utils/security';
import {
  FallbackFuncionario,
  FallbackLaboratorio,
  findFallbackFuncionario,
  findFallbackLaboratorioBySlug,
} from '../data/defaultStaffDirectory';

export const DESTINATION_BY_CATEGORY: Record<CategoriaProfissional, string> = {
  BIOMEDICO: '/workspace/coleta',
  BIOLOGO: '/workspace/coleta',
  FARMACEUTICO: '/workspace/qualidade',
  TEC_ENFERMAGEM: '/workspace/sala-coleta',
  MEDICO: '/workspace/laudo',
};

export interface IdentifyStaffResult {
  found: boolean;
  username?: string;
  nome?: string;
  cargo?: string;
  setor?: SetorFuncionario;
  requerCategoria?: boolean;
  tenant?: string;
}

export interface LoginStaffInput {
  tenant: string;
  username: string;
  password: string;
  setor?: SetorFuncionario;
  categoria?: CategoriaProfissional | null;
}

export function normalizeTenantSlug(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\.notuslab\.lims$/, '');
  if (cleaned.includes('cinesi')) return 'cinesi';
  if (cleaned.includes('vitality')) return 'vitality';
  return cleaned;
}

function normalizeIdentifier(raw: string): string {
  return raw.trim().toLowerCase();
}

function resolvePerfisPermitidos(setor: SetorFuncionario): SetorFuncionario[] {
  if (setor === SetorFuncionario.ADMIN) {
    return [SetorFuncionario.RECEPCAO, SetorFuncionario.LABORATORIO, SetorFuncionario.ADMIN];
  }
  return [setor];
}

function resolveDestination(setor: SetorFuncionario, categoria: CategoriaProfissional | null): string {
  if (setor === SetorFuncionario.LABORATORIO && categoria) {
    return DESTINATION_BY_CATEGORY[categoria] || '/workspace/coleta';
  }
  return '/workspace/recepcao';
}

let loggedFallbackWarning = false;

function isDatabaseUnavailableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as { name?: string; code?: string; message?: string };
  if (candidate.name === 'PrismaClientInitializationError') return true;
  if (candidate.code && ['P1001', 'P1002', 'P2021', 'P2022'].includes(candidate.code)) return true;
  return Boolean(
    candidate.message &&
      (candidate.message.includes("Can't reach database server") ||
        candidate.message.includes('does not exist in the current database'))
  );
}

function handleDevFallbackOrThrow(err: unknown): void {
  if (!isDatabaseUnavailableError(err)) {
    throw err;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new AppError('Banco de dados indisponível no momento. Tente novamente.', 503);
  }
  if (!loggedFallbackWarning) {
    loggedFallbackWarning = true;
    console.warn(
      '[AuthService] PostgreSQL indisponível em desenvolvimento — operando com diretório server-side de contingência e validações RBAC completas.'
    );
  }
}

async function findActiveLaboratorio(slug: string): Promise<FallbackLaboratorio | null> {
  try {
    return await prisma.laboratorio.findFirst({
      where: { slug, ativo: true },
      select: { id: true, slug: true, nome: true, ativo: true },
    });
  } catch (err) {
    handleDevFallbackOrThrow(err);
    return findFallbackLaboratorioBySlug(slug);
  }
}

async function findFuncionarioByIdentifier(
  laboratorioId: string,
  identifier: string
): Promise<FallbackFuncionario | null> {
  try {
    const found = await prisma.funcionario.findFirst({
      where: {
        laboratorioId,
        OR: [{ username: identifier }, { email: identifier }],
      },
    });
    if (!found) return null;
    return {
      ...found,
      email: found.email ?? `${found.username}@notuslab.lims`,
    };
  } catch (err) {
    handleDevFallbackOrThrow(err);
    return findFallbackFuncionario(laboratorioId, identifier);
  }
}

async function findActiveFuncionarioById(
  laboratorioId: string,
  id: string
): Promise<FallbackFuncionario | null> {
  try {
    const found = await prisma.funcionario.findFirst({
      where: {
        id,
        laboratorioId,
        ativo: true,
      },
    });
    if (!found) return null;
    return {
      ...found,
      email: found.email ?? `${found.username}@notuslab.lims`,
    };
  } catch (err) {
    handleDevFallbackOrThrow(err);
    const fallback = findFallbackFuncionario(laboratorioId, id);
    return fallback && fallback.ativo ? fallback : null;
  }
}

export class AuthService {
  /**
   * Identifica o colaborador apenas no contexto do laboratório (tenant) informado,
   * sem expor senhaHash nem categoriasPermitidas antes da autenticação.
   */
  static async identifyStaff(tenantRaw: string, usernameRaw: string): Promise<IdentifyStaffResult> {
    const slug = normalizeTenantSlug(tenantRaw);
    const identifier = normalizeIdentifier(usernameRaw);

    if (!slug) {
      throw new AppError('Domínio do laboratório é obrigatório.', 400);
    }

    const laboratorio = await findActiveLaboratorio(slug);

    if (!laboratorio) {
      throw new AppError('Laboratório não encontrado ou inativo.', 404);
    }

    if (!identifier) {
      return { found: false };
    }

    const funcionario = await findFuncionarioByIdentifier(laboratorio.id, identifier);

    if (!funcionario || !funcionario.ativo) {
      return { found: false };
    }

    return {
      found: true,
      username: funcionario.username,
      nome: funcionario.nome,
      cargo: funcionario.cargo,
      setor: funcionario.setor,
      requerCategoria: funcionario.setor === SetorFuncionario.LABORATORIO,
      tenant: laboratorio.slug,
    };
  }

  /**
   * Autentica o colaborador validando obrigatoriamente:
   * 1. Laboratório ativo (tenant)
   * 2. Existência e status ativo do funcionário no tenant
   * 3. Senha válida (scrypt timing-safe)
   * 4. Correspondência de setor
   * 5. Correspondência estrita da categoria profissional permitida no banco
   */
  static async loginStaff(input: LoginStaffInput) {
    const slug = normalizeTenantSlug(input.tenant);
    const identifier = normalizeIdentifier(input.username);

    const laboratorio = await findActiveLaboratorio(slug);

    if (!laboratorio) {
      throw new AppError('Laboratório não encontrado ou inativo.', 401);
    }

    const funcionario = await findFuncionarioByIdentifier(laboratorio.id, identifier);

    if (!funcionario) {
      throw new AppError('Credenciais inválidas para este laboratório.', 401);
    }

    if (!funcionario.ativo) {
      throw new AppError('Usuário inativo. Contate o administrador do laboratório.', 403);
    }

    if (!verifyPassword(input.password, funcionario.senhaHash)) {
      throw new AppError('Usuário ou senha inválidos.', 401);
    }

    if (input.setor && input.setor !== funcionario.setor) {
      throw new AppError('O setor informado não corresponde ao cadastro deste colaborador.', 403);
    }

    const categoriaSolicitada = input.categoria ?? null;

    if (funcionario.setor === SetorFuncionario.RECEPCAO && categoriaSolicitada !== null) {
      throw new AppError(
        'Colaboradores da Recepção não podem autenticar com categoria profissional de Laboratório.',
        403
      );
    }

    let categoriaAtiva: CategoriaProfissional | null = null;

    if (funcionario.setor === SetorFuncionario.LABORATORIO) {
      if (!categoriaSolicitada) {
        throw new AppError('Selecione sua categoria profissional para acessar o Laboratório.', 400);
      }

      if (!funcionario.categoriasPermitidas.includes(categoriaSolicitada)) {
        throw new AppError(
          'Categoria profissional não autorizada para este colaborador. Acesso recusado.',
          403
        );
      }

      categoriaAtiva = categoriaSolicitada;
    } else if (funcionario.setor === SetorFuncionario.ADMIN && categoriaSolicitada !== null) {
      if (!funcionario.categoriasPermitidas.includes(categoriaSolicitada)) {
        throw new AppError(
          'Categoria profissional não autorizada para este colaborador. Acesso recusado.',
          403
        );
      }
      categoriaAtiva = categoriaSolicitada;
    }

    const token = signSessionToken({
      sub: funcionario.id,
      tenant: laboratorio.slug,
      setor: funcionario.setor,
      categoria: categoriaAtiva,
    });

    const destino = resolveDestination(funcionario.setor, categoriaAtiva);

    return {
      token,
      destino,
      user: {
        id: funcionario.id,
        username: funcionario.username,
        nome: funcionario.nome,
        email: funcionario.email ?? `${funcionario.username}@${laboratorio.slug}.com.br`,
        cargo: funcionario.cargo,
        perfil: funcionario.setor,
        setor: funcionario.setor,
        categoria: categoriaAtiva,
        categoriasPermitidas: funcionario.categoriasPermitidas,
        registroConselho: funcionario.registroConselho,
        perfisPermitidos: resolvePerfisPermitidos(funcionario.setor),
        tenant: laboratorio.slug,
        laboratorioNome: laboratorio.nome,
      },
    };
  }

  /**
   * Valida se o titular do token permanece ativo e pertencente ao tenant da sessão.
   */
  static async getSessionProfile(session: SessionTokenPayload) {
    const slug = normalizeTenantSlug(session.tenant);

    const laboratorio = await findActiveLaboratorio(slug);

    if (!laboratorio) {
      throw new AppError('Laboratório da sessão não encontrado ou inativo.', 401);
    }

    const funcionario = await findActiveFuncionarioById(laboratorio.id, session.sub);

    if (!funcionario) {
      throw new AppError('Sessão inválida para o laboratório informado.', 401);
    }

    const categoriaAtiva = (session.categoria as CategoriaProfissional | null) ?? null;

    if (
      categoriaAtiva &&
      !funcionario.categoriasPermitidas.includes(categoriaAtiva)
    ) {
      throw new AppError('Permissão profissional revogada para esta sessão.', 403);
    }

    return {
      id: funcionario.id,
      username: funcionario.username,
      nome: funcionario.nome,
      email: funcionario.email ?? `${funcionario.username}@${laboratorio.slug}.com.br`,
      cargo: funcionario.cargo,
      perfil: funcionario.setor,
      setor: funcionario.setor,
      categoria: categoriaAtiva,
      categoriasPermitidas: funcionario.categoriasPermitidas,
      registroConselho: funcionario.registroConselho,
      perfisPermitidos: resolvePerfisPermitidos(funcionario.setor),
      tenant: laboratorio.slug,
      laboratorioNome: laboratorio.nome,
    };
  }
}

export default AuthService;
