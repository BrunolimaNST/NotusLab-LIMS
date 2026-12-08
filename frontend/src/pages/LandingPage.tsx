import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { logoNotus, landingHero } from '../assets';
import {
  ArrowRight,
  FlaskConical,
  ShieldCheck,
  Activity,
  Truck,
  BarChart3,
  Layers,
  CheckCircle2,
  Lock,
} from 'lucide-react';

gsap.registerPlugin(useGSAP);

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      gsap.fromTo(
        '.gsap-landing-item',
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.3,
          stagger: 0.04,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    },
    { scope: containerRef }
  );

  const bentoModules = [
    {
      icon: FlaskConical,
      colSpan: 'lg:col-span-7',
      eyebrow: 'Pré-Analítico',
      meta: 'CLSI H3-A6',
      title: 'Agrupamento e ordem de tubos',
      description:
        'Consolidação de exames por recipiente, cálculo de jejum máximo e emissão de etiquetas térmicas na recepção.',
    },
    {
      icon: Activity,
      colSpan: 'lg:col-span-5',
      eyebrow: 'Bancada Analítica',
      meta: 'RDC 786/2023',
      title: 'Triagem, recoletas e valores críticos',
      description:
        'Controle de estado das amostras, registro de não conformidades e rastreio obrigatório de contato médico.',
    },
    {
      icon: Truck,
      colSpan: 'lg:col-span-5',
      eyebrow: 'Terceirização',
      meta: '2 °C–8 °C',
      title: 'Logística B2B e cadeia fria',
      description:
        'Acompanhamento de remessas para laboratórios de apoio, SLA contratual e monitoramento de excursão térmica.',
    },
    {
      icon: BarChart3,
      colSpan: 'lg:col-span-7',
      eyebrow: 'Gestão e Isolamento',
      meta: 'Multi-Tenant + RBAC',
      title: 'Qualidade, estoque de reagentes e controle por setor',
      description:
        'Auditoria de perdas por recoleta, alertas de validade de insumos e segregação estrita entre Recepção e Laboratório.',
    },
  ];

  return (
    <div
      ref={containerRef}
      className="relative min-h-screen w-full bg-black font-sans text-white overflow-x-hidden flex flex-col justify-between selection:bg-white selection:text-slate-950"
    >
      {/* Background Hero com Imagem e Overlay Gradiente Progressivo */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0 scale-105"
        style={{ backgroundImage: `url(${landingHero})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/80 to-black" />
      </div>

      {/* Cabeçalho */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div
          className="flex items-center gap-3 cursor-pointer group"
          onClick={() => navigate('/')}
        >
          <img
            src={logoNotus}
            alt="NotusLab LIMS"
            className="h-14 sm:h-16 w-auto max-w-xs object-contain drop-shadow-xl group-hover:scale-[1.02] transition-transform duration-300"
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] backdrop-blur-md border border-white/10 text-xs text-slate-200 shadow-lg shadow-black/10">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="font-medium">Operação Ativa</span>
          </div>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-white font-medium text-xs sm:text-sm backdrop-blur-md border border-white/15 shadow-lg shadow-black/10 transition-all duration-300 ease-out cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-slate-300" />
            <span>Portal do Laboratório</span>
          </button>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="relative z-10 w-full max-w-6xl mx-auto px-6 py-6 sm:py-8 md:py-10 my-auto flex flex-col items-center text-center">
        {/* Selo Normativo */}
        <div className="gsap-landing-item inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.07] border border-white/15 text-slate-200 text-[11px] font-semibold tracking-tight font-numeric mb-4 shadow-lg shadow-black/10 backdrop-blur-md">
          <span>RDC 786/2023 • CLSI H3-A6</span>
        </div>

        {/* Título Clínico Objetivo */}
        <h1 className="gsap-landing-item text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08] font-sans max-w-4xl">
          Operação pré-analítica, bancada e laudos em um único LIMS
        </h1>

        {/* Subtítulo Direto */}
        <p className="gsap-landing-item mt-4 text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl font-normal leading-relaxed">
          Ordem de coleta <span className="font-numeric tracking-tight text-white font-medium">CLSI H3-A6</span>, triagem de amostras, comunicação de valores críticos e controle de qualidade multi-unidade.
        </p>

        {/* Ações Principais */}
        <div className="gsap-landing-item mt-6 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full sm:w-auto group flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-sm sm:text-base shadow-lg shadow-black/20 transition-all duration-300 ease-out cursor-pointer"
          >
            <span>Acessar Sistema</span>
            <ArrowRight className="w-4 h-4 text-slate-900 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <a
            href="#modulos"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 hover:text-white font-medium text-sm backdrop-blur-md border border-white/10 transition-all duration-300 ease-out"
          >
            <span>Ver módulos</span>
          </a>
        </div>

        {/* Bento Grid Assimétrico dos Módulos */}
        <div
          id="modulos"
          className="gsap-landing-item mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-3.5 w-full text-left"
        >
          {bentoModules.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`${item.colSpan} p-4 sm:p-5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.09] backdrop-blur-md border border-white/10 hover:border-white/20 transition-all duration-300 ease-out shadow-lg shadow-black/10 flex flex-col justify-between`}
              >
                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <div className="inline-flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-white/[0.08] border border-white/10 flex items-center justify-center text-slate-200">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {item.eyebrow}
                    </span>
                  </div>
                  <span className="text-[11px] font-numeric tracking-tight text-slate-300 px-2 py-0.5 rounded-lg bg-white/[0.06] border border-white/10">
                    {item.meta}
                  </span>
                </div>

                <div>
                  <h2 className="text-sm sm:text-base font-semibold text-white mb-1 font-sans">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Chancelas de Conformidade */}
        <div className="gsap-landing-item mt-6 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Ordem venosa <span className="font-numeric tracking-tight text-slate-300">CLSI H3-A6</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-300" />
            <span>
              Rastreabilidade <span className="font-numeric tracking-tight text-slate-300">RDC 786/2023</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-300" />
            <span>Isolamento multi-tenant e RBAC por setor</span>
          </div>
        </div>
      </main>

      {/* Rodapé Institucional */}
      <footer className="relative z-10 w-full border-t border-white/10 bg-black/70 backdrop-blur-md py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            © <span className="font-numeric tracking-tight">{new Date().getFullYear()}</span> NotusLab LIMS • Sistema de Gestão Laboratorial
          </p>
          <div className="flex items-center gap-5">
            <span className="hover:text-white cursor-pointer transition-colors">Termos de Uso</span>
            <span className="hover:text-white cursor-pointer transition-colors">Privacidade & LGPD</span>
            <span className="hover:text-white cursor-pointer transition-colors">Suporte Técnico</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
