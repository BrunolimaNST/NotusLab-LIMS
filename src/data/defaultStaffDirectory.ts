import { CategoriaProfissional, SetorFuncionario } from '@prisma/client';
import { hashPassword } from '../utils/security';

export interface FallbackLaboratorio {
  id: string;
  slug: string;
  nome: string;
  ativo: boolean;
}

export interface FallbackFuncionario {
  id: string;
  laboratorioId: string;
  username: string;
  nome: string;
  email: string;
  cargo: string;
  senhaHash: string;
  setor: SetorFuncionario;
  categoriasPermitidas: CategoriaProfissional[];
  registroConselho: string | null;
  ativo: boolean;
}

const FALLBACK_LABORATORIOS: FallbackLaboratorio[] = [
  {
    id: 'fallback-lab-cinesi',
    slug: 'cinesi',
    nome: 'Cinese Análises Clínicas',
    ativo: true,
  },
  {
    id: 'fallback-lab-vitality',
    slug: 'vitality',
    nome: 'Vitality Diagnostics',
    ativo: true,
  },
];

// Senhas cacheadas via scrypt (mesmas credenciais definidas em prisma/seed.ts)
const HASH_CINESI_REC = hashPassword('cinesi123');
const HASH_VITALITY_REC = hashPassword('vitality123');
const HASH_LAB = hashPassword('lab123');
const HASH_ADMIN = hashPassword('admin123');

const FALLBACK_FUNCIONARIOS: FallbackFuncionario[] = [
  // Cinese Análises Clínicas
  {
    id: 'fallback-cinesi-mariana',
    laboratorioId: 'fallback-lab-cinesi',
    username: 'mariana',
    nome: 'Mariana Souza',
    email: 'mariana.recepcao@cinesi.com.br',
    cargo: 'Recepcionista e Triagem de Pacientes',
    senhaHash: HASH_CINESI_REC,
    setor: SetorFuncionario.RECEPCAO,
    categoriasPermitidas: [],
    registroConselho: null,
    ativo: true,
  },
  {
    id: 'fallback-cinesi-lucas',
    laboratorioId: 'fallback-lab-cinesi',
    username: 'lucas',
    nome: 'Dr. Lucas Prado',
    email: 'lucas.prado@cinesi.com.br',
    cargo: 'Biomédico Analista de Bancada',
    senhaHash: HASH_LAB,
    setor: SetorFuncionario.LABORATORIO,
    categoriasPermitidas: [CategoriaProfissional.BIOMEDICO],
    registroConselho: 'CRBM 18.942',
    ativo: true,
  },
  {
    id: 'fallback-cinesi-fernanda',
    laboratorioId: 'fallback-lab-cinesi',
    username: 'fernanda',
    nome: 'Dra. Fernanda Nogueira',
    email: 'fernanda.bio@cinesi.com.br',
    cargo: 'Bióloga Molecular',
    senhaHash: HASH_LAB,
    setor: SetorFuncionario.LABORATORIO,
    categoriasPermitidas: [CategoriaProfissional.BIOLOGO, CategoriaProfissional.BIOMEDICO],
    registroConselho: 'CRBio 44.210',
    ativo: true,
  },
  {
    id: 'fallback-cinesi-rafael',
    laboratorioId: 'fallback-lab-cinesi',
    username: 'rafael',
    nome: 'Dr. Rafael Mendes',
    email: 'rafael.farm@cinesi.com.br',
    cargo: 'Farmacêutico Bioquímico',
    senhaHash: HASH_LAB,
    setor: SetorFuncionario.LABORATORIO,
    categoriasPermitidas: [CategoriaProfissional.FARMACEUTICO],
    registroConselho: 'CRF 31.805',
    ativo: true,
  },
  {
    id: 'fallback-cinesi-carla',
    laboratorioId: 'fallback-lab-cinesi',
    username: 'carla',
    nome: 'Carla Teixeira',
    email: 'carla.coleta@cinesi.com.br',
    cargo: 'Técnica de Enfermagem - Flebotomia',
    senhaHash: HASH_LAB,
    setor: SetorFuncionario.LABORATORIO,
    categoriasPermitidas: [CategoriaProfissional.TEC_ENFERMAGEM],
    registroConselho: 'COREN 209.411',
    ativo: true,
  },
  {
    id: 'fallback-cinesi-roberto',
    laboratorioId: 'fallback-lab-cinesi',
    username: 'roberto',
    nome: 'Dr. Roberto Almeida',
    email: 'roberto.crm@cinesi.com.br',
    cargo: 'Médico Patologista Clínico',
    senhaHash: HASH_LAB,
    setor: SetorFuncionario.LABORATORIO,
    categoriasPermitidas: [CategoriaProfissional.MEDICO],
    registroConselho: 'CRM-SP 142.880',
    ativo: true,
  },
  {
    id: 'fallback-cinesi-bruno',
    laboratorioId: 'fallback-lab-cinesi',
    username: 'bruno',
    nome: 'Bruno da Silva Lima',
    email: 'bruno.lima@cinesi.com.br',
    cargo: 'Médico Patologista Clínico',
    senhaHash: HASH_LAB,
    setor: SetorFuncionario.LABORATORIO,
    categoriasPermitidas: [CategoriaProfissional.MEDICO],
    registroConselho: 'CRM-SP 188.320',
    ativo: true,
  },
  {
    id: 'fallback-cinesi-camila',
    laboratorioId: 'fallback-lab-cinesi',
    username: 'camila',
    nome: 'Dra. Camila Vasconcelos',
    email: 'camila.admin@cinesi.com.br',
    cargo: 'Responsável Técnica & Gestora Geral',
    senhaHash: HASH_ADMIN,
    setor: SetorFuncionario.ADMIN,
    categoriasPermitidas: [CategoriaProfissional.BIOMEDICO, CategoriaProfissional.MEDICO],
    registroConselho: 'CRBM 10.104',
    ativo: true,
  },

  // Vitality Diagnostics
  {
    id: 'fallback-vitality-mariana',
    laboratorioId: 'fallback-lab-vitality',
    username: 'mariana',
    nome: 'Mariana Ribeiro',
    email: 'mariana@vitality.com.br',
    cargo: 'Recepcionista Sênior',
    senhaHash: HASH_VITALITY_REC,
    setor: SetorFuncionario.RECEPCAO,
    categoriasPermitidas: [],
    registroConselho: null,
    ativo: true,
  },
  {
    id: 'fallback-vitality-lucas',
    laboratorioId: 'fallback-lab-vitality',
    username: 'lucas',
    nome: 'Dr. Lucas Ferreira',
    email: 'lucas@vitality.com.br',
    cargo: 'Biomédico Responsável',
    senhaHash: HASH_LAB,
    setor: SetorFuncionario.LABORATORIO,
    categoriasPermitidas: [CategoriaProfissional.BIOMEDICO],
    registroConselho: 'CRBM 27.519',
    ativo: true,
  },
  {
    id: 'fallback-vitality-bruno',
    laboratorioId: 'fallback-lab-vitality',
    username: 'bruno',
    nome: 'Bruno da Silva Lima',
    email: 'bruno.lima@vitality.com.br',
    cargo: 'Médico Patologista Clínico',
    senhaHash: HASH_LAB,
    setor: SetorFuncionario.LABORATORIO,
    categoriasPermitidas: [CategoriaProfissional.MEDICO],
    registroConselho: 'CRM-SP 188.320',
    ativo: true,
  },
  {
    id: 'fallback-vitality-camila',
    laboratorioId: 'fallback-lab-vitality',
    username: 'camila',
    nome: 'Dra. Camila Duarte',
    email: 'camila@vitality.com.br',
    cargo: 'Diretora Clínica',
    senhaHash: HASH_ADMIN,
    setor: SetorFuncionario.ADMIN,
    categoriasPermitidas: [CategoriaProfissional.BIOMEDICO, CategoriaProfissional.MEDICO],
    registroConselho: 'CRBM 11.902',
    ativo: true,
  },
];

export function findFallbackLaboratorioBySlug(slug: string): FallbackLaboratorio | null {
  return FALLBACK_LABORATORIOS.find((lab) => lab.slug === slug && lab.ativo) ?? null;
}

export function findFallbackFuncionario(
  laboratorioId: string,
  identifierOrId: string
): FallbackFuncionario | null {
  const normalized = identifierOrId.trim().toLowerCase();
  return (
    FALLBACK_FUNCIONARIOS.find(
      (func) =>
        func.laboratorioId === laboratorioId &&
        (func.id === identifierOrId ||
          func.username.toLowerCase() === normalized ||
          func.email.toLowerCase() === normalized)
    ) ?? null
  );
}
