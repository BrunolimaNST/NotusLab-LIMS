import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme, TenantId } from '../contexts/ThemeContext';
import {
  logoNotus,
  logoCinesi,
  logoVitality,
  fachadaCinesi,
  fachadaVitality,
} from '../assets';
import {
  identifyStaffApi,
  loginStaffApi,
  IdentifyStaffResponse,
} from '../services/api';
import { ProfessionSelector } from '../components/ProfessionSelector';
import { CategoriaProfissional, UserRole } from '../types';
import {
  Users,
  Microscope,
  ShieldCheck,
  Shield,
  ArrowRight,
  ArrowLeft,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  Sparkles,
  Building2,
  AlertCircle,
  Loader2,
  BadgeCheck,
} from 'lucide-react';

// Tipos do Smart Login (Etapa 1: Laboratório | Etapa 2: Login Unificado de Funcionários)
export type SmartLoginStep = 1 | 2;

gsap.registerPlugin(useGSAP);

const SECTOR_META: Record<
  UserRole,
  {
    label: string;
    hint: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  RECEPCAO: {
    label: 'Recepção',
    hint: 'Acesso direto ao painel de atendimento',
    icon: Users,
  },
  LABORATORIO: {
    label: 'Laboratório / Bancada',
    hint: 'Selecione sua categoria profissional abaixo',
    icon: Microscope,
  },
  ADMIN: {
    label: 'Gestão / RT',
    hint: 'Acesso administrativo ao laboratório',
    icon: Shield,
  },
};

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAuthenticatedSession } = useAuth();
  const { tenant, config, switchTenant, resetTenant } = useTheme();

  // Estados do Smart Login
  const [currentStep, setCurrentStep] = useState<SmartLoginStep>(1);
  const [domainInput, setDomainInput] = useState('');
  const [workspacePin, setWorkspacePin] = useState('');
  const [selectedTenant, setSelectedTenant] = useState<TenantId | null>(null);

  // Estados do Login Unificado (Etapa 2)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [identifiedStaff, setIdentifiedStaff] = useState<IdentifyStaffResponse | null>(null);
  const [staffLookupStatus, setStaffLookupStatus] = useState<'idle' | 'loading' | 'found' | 'not_found'>('idle');
  const [selectedCategoria, setSelectedCategoria] = useState<CategoriaProfissional | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const identifyReqIdRef = useRef(0);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const step2Ref = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      if (currentStep !== 2 || !step2Ref.current) return;
      gsap.fromTo(
        '.gsap-step2-item',
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          stagger: 0.04,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    },
    { dependencies: [currentStep], scope: step2Ref }
  );

  const isVitality =
    selectedTenant === 'VITALITY' ||
    tenant === 'VITALITY' ||
    (domainInput && domainInput.toLowerCase().includes('vitality'));

  const tenantSlug = selectedTenant === 'VITALITY' ? 'vitality' : 'cinesi';
  const currentCoverImage = isVitality ? fachadaVitality : fachadaCinesi;
  const isStep1 = currentStep === 1;

  // Força o reset para a Etapa 1 e limpa qualquer resquício na montagem da LoginPage
  useEffect(() => {
    setCurrentStep(1);
    setDomainInput('');
    setWorkspacePin('');
    setSelectedTenant(null);
    setUsername('');
    setPassword('');
    setIdentifiedStaff(null);
    setStaffLookupStatus('idle');
    setSelectedCategoria(null);
    setError(null);
    resetTenant();

    localStorage.removeItem('@NotusLab:step');
    localStorage.removeItem('notuslab_step');
    localStorage.removeItem('@NotusLab:module');
    localStorage.removeItem('notuslab_module');
    localStorage.removeItem('@NotusLab:role');
    localStorage.removeItem('notuslab_role');
    sessionStorage.clear();
  }, [resetTenant]);

  // Manipulador para Identificação de Domínio do Laboratório (Etapa 1 - INALTERADA)
  const handleDomainSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanDomain = domainInput.trim().toLowerCase();
    const cleanPin = workspacePin.trim();

    if (!cleanDomain) {
      setError('Por favor, informe o domínio do seu laboratório (ex: cinesi).');
      return;
    }

    if (!cleanPin) {
      setError('Por favor, informe o PIN de Acesso do workspace.');
      return;
    }

    if (cleanDomain.includes('cinesi')) {
      setSelectedTenant('CINESI');
      switchTenant('CINESI');
      setError(null);
      setCurrentStep(2);
    } else if (cleanDomain.includes('vitality')) {
      setSelectedTenant('VITALITY');
      switchTenant('VITALITY');
      setError(null);
      setCurrentStep(2);
    } else {
      setError('Domínio não localizado. Verifique se digitou corretamente (ex: cinesi ou vitality) ou consulte o administrador.');
    }
  };

  // Reiniciar Fluxo Completo
  const handleResetFlow = () => {
    identifyReqIdRef.current += 1;
    setError(null);
    setSelectedTenant(null);
    setDomainInput('');
    setWorkspacePin('');
    setUsername('');
    setPassword('');
    setIdentifiedStaff(null);
    setStaffLookupStatus('idle');
    setSelectedCategoria(null);
    resetTenant();
    setCurrentStep(1);
  };

  // Consulta o back-end para identificar automaticamente o setor do funcionário dentro do tenant ativo
  const lookupStaff = useCallback(
    async (rawUsername: string): Promise<IdentifyStaffResponse | null> => {
      const clean = rawUsername.trim();
      if (clean.length < 2) {
        setIdentifiedStaff(null);
        setStaffLookupStatus('idle');
        return null;
      }

      const reqId = ++identifyReqIdRef.current;
      setStaffLookupStatus('loading');

      try {
        const result = await identifyStaffApi(tenantSlug, clean);
        if (reqId !== identifyReqIdRef.current) return null;

        if (result.found && result.setor) {
          setIdentifiedStaff(result);
          setStaffLookupStatus('found');
          if (result.setor !== 'LABORATORIO') {
            setSelectedCategoria(null);
          }
          return result;
        } else {
          setIdentifiedStaff(null);
          setStaffLookupStatus('not_found');
          setSelectedCategoria(null);
          return result;
        }
      } catch (err) {
        if (reqId !== identifyReqIdRef.current) return null;
        setIdentifiedStaff(null);
        setStaffLookupStatus('idle');
        if (axios.isAxiosError(err) && err.response?.data?.error?.message) {
          setError(err.response.data.error.message);
        } else {
          setError(
            'Não foi possível conectar ao servidor de autenticação (:3333). Inicie o backend na raiz com "npm run dev" (ou "npm run dev:all").'
          );
        }
        return null;
      }
    },
    [tenantSlug]
  );

  // Debounce automático ao digitar o nome de usuário na Etapa 2
  useEffect(() => {
    if (currentStep !== 2) return;
    const clean = username.trim();

    if (clean.length < 2) {
      identifyReqIdRef.current += 1;
      setIdentifiedStaff(null);
      setStaffLookupStatus('idle');
      setSelectedCategoria(null);
      return;
    }

    if (
      identifiedStaff?.found &&
      (identifiedStaff.username ?? '').toLowerCase() === clean.toLowerCase()
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      void lookupStaff(clean);
    }, 280);

    return () => window.clearTimeout(timer);
  }, [currentStep, username, identifiedStaff, lookupStaff]);

  const handleUsernameChange = (value: string) => {
    setUsername(value);
    if (error) setError(null);
    if (
      identifiedStaff &&
      value.trim().toLowerCase() !== (identifiedStaff.username ?? '').toLowerCase()
    ) {
      setIdentifiedStaff(null);
      setSelectedCategoria(null);
      setStaffLookupStatus('idle');
    }
  };

  const handleSelectCategoria = (categoria: CategoriaProfissional) => {
    setSelectedCategoria(categoria);
    if (error) setError(null);
    window.setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 60);
  };

  // Autenticação obrigatória no back-end (valida tenant, usuário, senha, setor e profissão)
  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUsername = username.trim();
    if (!cleanUsername) {
      setError('Informe seu nome de usuário para continuar.');
      return;
    }

    let staff = identifiedStaff;
    if (!staff || !staff.found || !staff.setor) {
      staff = await lookupStaff(cleanUsername);
      if (!staff) {
        return;
      }
      if (!staff.found || !staff.setor) {
        setError('Colaborador não localizado ou inativo neste laboratório.');
        return;
      }
    }

    if (staff.setor === 'LABORATORIO' && !selectedCategoria) {
      setError('Selecione sua categoria profissional antes de autenticar.');
      return;
    }

    if (!password) {
      setError('Digite sua senha de acesso.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await loginStaffApi({
        tenant: tenantSlug,
        username: staff.username || cleanUsername,
        password,
        setor: staff.setor,
        categoria: staff.setor === 'LABORATORIO' ? selectedCategoria : null,
      });

      setAuthenticatedSession(response.user, response.token);
      navigate(response.destino, { replace: true });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.error?.message) {
        setError(err.response.data.error.message);
      } else {
        setError('Falha ao autenticar com o servidor. Verifique sua conexão e tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const quickUsers =
    selectedTenant === 'VITALITY'
      ? [
          { username: 'mariana', fullName: 'Mariana Ribeiro', roleLabel: 'Recepção' },
          { username: 'lucas', fullName: 'Dr. Lucas Ferreira', roleLabel: 'Laboratório' },
          { username: 'bruno', fullName: 'Bruno da Silva Lima', roleLabel: 'Laboratório' },
        ]
      : [
          { username: 'mariana', fullName: 'Mariana Souza', roleLabel: 'Recepção' },
          { username: 'lucas', fullName: 'Dr. Lucas Prado', roleLabel: 'Laboratório' },
          { username: 'bruno', fullName: 'Bruno da Silva Lima', roleLabel: 'Laboratório' },
        ];

  const activeSectorMeta = identifiedStaff?.setor ? SECTOR_META[identifiedStaff.setor] : null;
  const SectorIcon = activeSectorMeta?.icon;
  const requiresProfession = identifiedStaff?.setor === 'LABORATORIO';
  const showPasswordField = Boolean(identifiedStaff?.found && identifiedStaff.setor);

  return (
    <div
      className={`flex flex-col lg:flex-row ${
        isStep1 ? 'min-h-screen' : 'min-h-screen lg:h-screen lg:overflow-hidden'
      } bg-white font-sans selection:bg-slate-900 selection:text-white`}
    >
      {/* ========================================================================= */}
      {/* 1. LADO ESQUERDO: ÁREA DE AUTENTICAÇÃO (100% na Etapa 1, 50% na Etapa 2)  */}
      {/* ========================================================================= */}
      <div
        className={`w-full ${
          isStep1
            ? 'lg:w-full p-8 sm:p-12 lg:p-16 xl:p-20 min-h-screen'
            : 'lg:w-[54%] xl:w-[52%] px-5 sm:px-8 lg:px-10 py-3 min-h-screen lg:min-h-0 lg:h-full'
        } flex flex-col items-center justify-between bg-white relative z-10 overflow-y-auto transition-all duration-700 ease-in-out`}
      >
        {/* Topo do Lado Esquerdo: Preservado na Etapa 1; Unificado na Etapa 2 */}
        {isStep1 ? (
          <header className="w-full max-w-lg pt-2 pb-6 flex items-center justify-between transition-all duration-500 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-slate-50 border border-slate-200/80 shadow-xs flex items-center justify-center group-hover:scale-105 transition-transform">
                <ArrowLeft className="w-3.5 h-3.5 text-slate-600" />
              </div>
              <span>Início</span>
            </Link>

            {/* Selo de Criptografia / Ambiente Seguro */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200/80 text-[11px] font-medium text-slate-600 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Smart Login v2.0</span>
            </div>
          </header>
        ) : (
          <header className="w-full max-w-lg pb-2.5 mb-2.5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetFlow}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary transition-colors py-1 px-2.5 rounded-xl hover:bg-primary-light/50 cursor-pointer -ml-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar</span>
              </button>
              <span className="text-slate-300 text-xs">•</span>
              <Link
                to="/"
                className="text-xs font-medium text-slate-400 hover:text-slate-700 transition-colors"
              >
                Início
              </Link>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-50 border border-slate-200/80 text-[11px] font-medium text-slate-600">
                <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
                <span>Smart Login</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-secondary" title="Etapa 1 concluída" />
                <div className="h-2 w-7 rounded-full bg-primary transition-all duration-300" title="Etapa 2" />
                <span className="text-[11px] font-semibold text-slate-500 ml-1 font-numeric tracking-tight">
                  2/2
                </span>
              </div>
            </div>
          </header>
        )}

        {/* Conteúdo Central Clean: Formulários e Passos Fundidos no Fundo Branco */}
        <main
          className={`w-full ${
            isStep1 ? 'max-w-lg py-4' : 'max-w-lg py-1'
          } my-auto transition-all duration-500`}
        >
          <div className="w-full">
            {/* Barra de Navegação & Indicador de Etapas (Preservada na Etapa 1) */}
            {isStep1 && (
              <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-100">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                  <span>Acesso Seguro</span>
                </div>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4].map((stepNumber) => {
                    const isStepActive = currentStep === stepNumber;
                    return (
                      <div key={stepNumber} className="flex items-center gap-1">
                        <div
                          className={`h-2 rounded-full transition-all duration-300 ${
                            isStepActive ? 'w-7 bg-slate-900' : 'w-2 bg-slate-200'
                          }`}
                          title={`Etapa ${stepNumber}`}
                        />
                      </div>
                    );
                  })}
                  <span className="text-[11px] font-semibold text-slate-400 ml-1.5 font-mono">
                    1/4
                  </span>
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* ETAPA 1: IDENTIFICAÇÃO DO WORKSPACE (DOMÍNIO DO LABORATÓRIO + PIN)        */}
            {/* ========================================================================= */}
            {currentStep === 1 && (
              <div
                key="step-1"
                className="animate-in fade-in slide-in-from-right space-y-6"
              >
                {/* Logo Oficial NotusLab LIMS Centralizada no Topo do Card */}
                <div className="flex flex-col items-center justify-center">
                  <img
                    src={logoNotus}
                    alt="NotusLab LIMS"
                    className="w-72 sm:w-80 md:w-96 h-auto object-contain mx-auto transform scale-150 -my-10 drop-shadow-sm"
                  />
                </div>

                <div className="text-center">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Etapa 1 de 4 • Workspace Seguro
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-['Outfit']">
                    Identifique seu Laboratório
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed max-w-md mx-auto">
                    Informe o domínio institucional e o PIN de acesso da sua unidade para carregar as políticas clínicas e a identidade visual.
                  </p>
                </div>

                {/* Mensagem de Erro de Validação de Domínio / PIN */}
                {error && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Formulário com Domínio e PIN de Acesso */}
                <form onSubmit={handleDomainSubmit} className="space-y-4 pt-1">
                  {/* Campo 1: Domínio do Laboratório */}
                  <div>
                    <label
                      htmlFor="domainInput"
                      className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2"
                    >
                      Domínio do Laboratório
                    </label>
                    <div className="relative flex items-center">
                      <div className="absolute left-3.5 flex items-center pointer-events-none text-slate-400">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <input
                        id="domainInput"
                        type="text"
                        autoFocus
                        value={domainInput}
                        onChange={(e) => {
                          setDomainInput(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="ex: cinesi"
                        className="w-full bg-slate-50/80 border border-slate-300 rounded-2xl pl-10 pr-24 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 focus:bg-white transition-all shadow-inner font-medium"
                      />
                      <div className="absolute right-3.5 text-[11px] font-mono font-medium text-slate-400 pointer-events-none select-none hidden sm:block">
                        .notuslab.lims
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      Subdomínio corporativo cadastrado (ex: cinesi ou vitality).
                    </p>
                  </div>

                  {/* Campo 2: PIN de Acesso / Senha do Workspace */}
                  <div>
                    <label
                      htmlFor="workspacePin"
                      className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2"
                    >
                      PIN de Acesso
                    </label>
                    <div className="relative flex items-center">
                      <div className="absolute left-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        id="workspacePin"
                        type="password"
                        value={workspacePin}
                        onChange={(e) => {
                          setWorkspacePin(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="••••••"
                        required
                        className="w-full bg-slate-50/80 border border-slate-300 rounded-2xl pl-10 pr-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 focus:bg-white transition-all shadow-inner font-mono tracking-widest"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      Código de segurança institucional fornecido pela gestão do laboratório.
                    </p>
                  </div>

                  {/* Botão Primário Apple HIG: Avançar */}
                  <button
                    type="submit"
                    className="w-full mt-2 py-4 px-6 rounded-2xl bg-slate-900 hover:bg-black active:bg-slate-800 text-white font-bold text-sm shadow-lg shadow-slate-900/15 hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <span>Avançar</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}

            {/* ========================================================================= */}
            {/* ETAPA 2: LOGIN UNIFICADO DOS FUNCIONÁRIOS (RECEPCAO + LABORATORIO)        */}
            {/* ========================================================================= */}
            {currentStep === 2 && (
              <div
                ref={step2Ref}
                key="step-2-unified"
                className="space-y-3"
              >
                {/* Card Horizontal Compacto da Unidade Conectada (Apple HIG) */}
                <div className="gsap-step2-item rounded-2xl bg-slate-50/90 backdrop-blur-md border border-slate-200/80 shadow-sm shadow-black/5 px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={selectedTenant === 'CINESI' ? logoCinesi : logoVitality}
                      alt={config.nome}
                      className="h-10 sm:h-11 w-auto max-w-[110px] object-contain shrink-0 drop-shadow-xs"
                    />
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 font-sans tracking-tight leading-tight truncate">
                        {config.nome}
                      </h2>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-light text-primary border border-secondary/40 text-[10px] font-bold uppercase tracking-wider font-sans">
                          <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                          <span>CONECTADO</span>
                        </span>
                        <span className="text-[11px] text-slate-400 font-numeric tracking-tight truncate">
                          {tenantSlug}.notuslab.lims
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetFlow}
                    className="text-xs font-medium text-slate-500 hover:text-primary px-2 py-1 rounded-xl hover:bg-white transition-all duration-300 ease-out cursor-pointer shrink-0"
                    title="Trocar laboratório"
                  >
                    (Trocar)
                  </button>
                </div>

                {/* Título Enxuto do Login Unificado */}
                <div className="gsap-step2-item">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary block mb-0.5 font-sans">
                    Acesso de Colaboradores
                  </span>
                  <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight font-sans">
                    Entre com seu usuário
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5 leading-snug font-sans">
                    Setor e conselhos habilitados são validados automaticamente nesta unidade.
                  </p>
                </div>

                {/* Alerta de Erro de Segurança / Validação */}
                {error && (
                  <div className="p-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 animate-in fade-in font-sans">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Formulário Único Fluido (Sem Mudança de Página) */}
                <form onSubmit={handleSubmitLogin} className="gsap-step2-item space-y-3">
                  {/* 1. Campo Nome de Usuário */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="staffUsername"
                        className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider font-sans"
                      >
                        Nome de Usuário
                      </label>

                      {staffLookupStatus === 'loading' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 font-sans">
                          <Loader2 className="w-3 h-3 animate-spin text-primary" />
                          <span>Verificando...</span>
                        </span>
                      )}

                      {staffLookupStatus === 'found' && activeSectorMeta && SectorIcon && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border font-sans ${
                            identifiedStaff?.setor === 'LABORATORIO'
                              ? 'bg-primary-light text-primary border-primary/25'
                              : 'bg-secondary-light text-primary border-secondary/40'
                          }`}
                        >
                          <SectorIcon className="w-3 h-3" />
                          <span>{activeSectorMeta.label}</span>
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="staffUsername"
                        type="text"
                        autoFocus
                        autoComplete="username"
                        value={username}
                        onChange={(e) => handleUsernameChange(e.target.value)}
                        onBlur={() => {
                          if (username.trim().length >= 2 && !identifiedStaff?.found) {
                            void lookupStaff(username);
                          }
                        }}
                        placeholder="ex: mariana, lucas ou bruno"
                        className="w-full bg-slate-50/80 border border-slate-300 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary focus:bg-white transition-all duration-300 ease-out shadow-inner font-medium font-sans"
                      />
                    </div>

                    <AnimatePresence mode="wait">
                      {staffLookupStatus === 'found' && identifiedStaff && (
                        <motion.div
                          key={`identified-${identifiedStaff.username}`}
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2 }}
                          className="mt-1.5 px-3 py-1.5 rounded-xl bg-primary-light/35 border border-primary/15 flex items-center justify-between gap-2 font-sans"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <BadgeCheck className="w-4 h-4 text-primary shrink-0" />
                            <div className="truncate text-xs">
                              <strong className="text-slate-900 font-semibold">
                                {identifiedStaff.nome}
                              </strong>
                              <span className="text-slate-600"> • {identifiedStaff.cargo}</span>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {staffLookupStatus === 'not_found' && username.trim().length >= 2 && (
                        <motion.p
                          key="not-found-hint"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="mt-1 text-[11px] text-amber-700 font-medium font-sans"
                        >
                          Usuário não localizado para {config.nome}. Confira o identificador digitado.
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* 2. Cards de Profissão (Reaproveitados e Animados apenas para Laboratório) */}
                  <AnimatePresence initial={false}>
                    {requiresProfession && (
                      <motion.div
                        key="profession-selector-section"
                        initial={{ opacity: 0, height: 0, y: -8 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -8 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <ProfessionSelector
                          selected={selectedCategoria}
                          onSelect={handleSelectCategoria}
                          disabled={isLoading}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* 3. Campo Senha + Botão Entrar (Revelado fluidamente após reconhecer o setor) */}
                  <AnimatePresence initial={false}>
                    {showPasswordField && (
                      <motion.div
                        key="password-auth-section"
                        initial={{ opacity: 0, height: 0, y: -8 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -8 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden space-y-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label
                              htmlFor="staffPassword"
                              className="text-[11px] font-bold text-slate-700 uppercase tracking-wider font-sans"
                            >
                              Senha Corporativa
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setError(
                                  'Para redefinir sua senha, contate o Responsável Técnico de TI do laboratório.'
                                )
                              }
                              className="text-[11px] text-slate-500 hover:text-primary font-semibold transition-colors cursor-pointer font-sans"
                            >
                              Esqueceu a senha?
                            </button>
                          </div>

                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                            <input
                              ref={passwordInputRef}
                              id="staffPassword"
                              type={showPassword ? 'text' : 'password'}
                              autoComplete="current-password"
                              value={password}
                              onChange={(e) => {
                                setPassword(e.target.value);
                                if (error) setError(null);
                              }}
                              placeholder="••••••••••••"
                              required
                              className="w-full bg-slate-50/80 border border-slate-300 rounded-2xl pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary focus:bg-white transition-all duration-300 ease-out shadow-inner font-sans"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                              className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isLoading || (requiresProfession && !selectedCategoria)}
                          className="w-full py-3 px-6 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-lg shadow-black/10 hover:shadow-xl transition-all duration-300 ease-out flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed font-sans"
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Validando Credenciais...</span>
                            </>
                          ) : (
                            <>
                              <span>Entrar no Sistema</span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </form>

                {/* Atalhos de Teste com Nomes Completos (Preenchem apenas o username) */}
                <div className="gsap-step2-item pt-2 border-t border-slate-100 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-sans">
                    Acesso rápido:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {quickUsers.map((item) => (
                      <button
                        key={item.username}
                        type="button"
                        onClick={() => {
                          setError(null);
                          setPassword('');
                          setSelectedCategoria(null);
                          setUsername(item.username);
                          void lookupStaff(item.username);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 bg-slate-50 hover:bg-primary-light hover:border-primary/30 border border-slate-200/90 text-[11px] font-medium text-slate-700 hover:text-primary transition-all duration-300 ease-out cursor-pointer font-sans"
                      >
                        <span className="font-semibold">{item.fullName}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/90 border border-slate-200/80 text-slate-500 font-medium">
                          {item.roleLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Rodapé do Lado Esquerdo */}
        <footer
          className={`w-full ${
            isStep1 ? 'max-w-lg py-4 text-xs' : 'max-w-lg py-2 text-[11px]'
          } text-center text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-100 transition-all duration-500 shrink-0`}
        >
          <div className="flex items-center gap-2">
            <img src={logoNotus} alt="NotusLab LIMS" className="h-4 w-auto object-contain opacity-70" />
            <span>NotusLab LIMS</span>
          </div>
          <span
            className={
              isStep1
                ? 'text-[11px] text-slate-400'
                : 'text-[11px] text-slate-400 font-numeric tracking-tight'
            }
          >
            {isStep1 ? 'Conformidade RDC 786/2023 & ISO 15189' : 'RDC 786/2023 & ISO 15189'}
          </span>
        </footer>
      </div>

      {/* ========================================================================= */}
      {/* 2. LADO DIREITO: FACHADA IMERSIVA (ATIVADO NA ETAPA 2)                    */}
      {/* ========================================================================= */}
      <div
        className={`${
          isStep1 ? 'hidden' : 'hidden lg:block lg:w-[46%] xl:w-[48%] lg:h-screen'
        } relative overflow-hidden bg-slate-900 transition-all duration-700 ease-in-out`}
      >
        {/* Imagem de Fundo Dinâmica com Transição Suave de 700ms */}
        <div
          className="absolute inset-0 w-full h-full bg-cover bg-center transition-all duration-700 ease-in-out"
          style={{ backgroundImage: `url(${currentCoverImage})` }}
        />

        {/* Gradiente Elegante para Contraste Apple HIG */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20 transition-opacity duration-700 ease-in-out" />

        {/* Informações Flutuantes no Lado Direito */}
        <div className="absolute inset-0 p-8 xl:p-12 flex flex-col justify-between text-white z-10">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-lg shadow-black/10 text-xs font-semibold tracking-wide font-sans">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              <span>{config.nome}</span>
            </div>

            <span className="text-xs font-numeric tracking-tight text-white/85 bg-black/40 px-3 py-1.5 rounded-full backdrop-blur-md border border-white/10 shadow-sm shadow-black/10">
              {tenantSlug}.notuslab.lims
            </span>
          </div>

          <div className="space-y-2.5 max-w-lg">
            <div className="inline-block px-3 py-1 rounded-xl bg-secondary/25 text-white border border-secondary/40 text-xs font-bold uppercase tracking-wider backdrop-blur-md font-sans">
              Unidade Conectada
            </div>
            <h3 className="text-2xl xl:text-3xl font-extrabold tracking-tight font-sans leading-tight">
              {config.nome}
            </h3>
            <p className="text-sm text-slate-200 leading-relaxed font-sans">
              Recepção, triagem pré-analítica, bancada e laudos sob políticas{' '}
              <span className="font-numeric tracking-tight font-medium text-white">CLSI H3-A6</span> e{' '}
              <span className="font-numeric tracking-tight font-medium text-white">RDC 786/2023</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
