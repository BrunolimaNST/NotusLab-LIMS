import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { logoCinesi, logoVitality } from '../assets';
import {
  ShieldCheck,
  Bell,
  LogOut,
  UserCheck,
  Microscope,
  Shield,
} from 'lucide-react';

const CATEGORIA_LABELS: Record<string, string> = {
  BIOMEDICO: 'Biomédico(a)',
  BIOLOGO: 'Biólogo(a)',
  FARMACEUTICO: 'Farmacêutico(a)',
  TEC_ENFERMAGEM: 'Téc. Enfermagem',
  MEDICO: 'Médico(a)',
};

export const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const { tenant, config, resetTenant } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    resetTenant();
    navigate('/login', { replace: true });
  };

  const clientLogo = config.logoUrl || (tenant === 'CINESI' ? logoCinesi : logoVitality);

  const renderSessionBadge = () => {
    if (!user) return null;

    if (user.perfil === 'ADMIN') {
      return (
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
          <Shield className="w-3.5 h-3.5 text-amber-600" />
          <span>Administração</span>
        </div>
      );
    }

    if (user.perfil === 'LABORATORIO') {
      const catLabel = user.categoria ? CATEGORIA_LABELS[user.categoria] || user.categoria : 'Laboratório';
      return (
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-primary-light border border-primary/20 text-primary text-xs font-semibold">
          <Microscope className="w-3.5 h-3.5 shrink-0" />
          <span>{catLabel}</span>
          {user.registroConselho && (
            <span className="text-[11px] font-numeric tracking-tight opacity-80 border-l border-primary/20 pl-1.5">
              {user.registroConselho}
            </span>
          )}
        </div>
      );
    }

    return (
      <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-secondary-light border border-secondary/40 text-primary text-xs font-semibold">
        <UserCheck className="w-3.5 h-3.5 shrink-0" />
        <span>Recepção</span>
      </div>
    );
  };

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 z-10 shrink-0 shadow-xs shadow-black/5">
      <div className="h-14 px-5 flex items-center justify-between gap-4">
        {/* Lado Esquerdo: Identificação da Unidade e Status do Servidor */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={clientLogo}
              alt={config.nome}
              className="h-9 w-auto max-w-[140px] object-contain drop-shadow-xs transition-transform hover:scale-105 shrink-0"
            />
            <div className="hidden lg:flex flex-col border-l border-slate-200 pl-3 min-w-0">
              <span className="text-xs font-bold text-slate-800 leading-tight truncate">
                {config.nome}
              </span>
              <span className="text-[10px] text-slate-500 font-medium truncate">
                {config.cidadeUnidade}
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-medium shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-numeric tracking-tight">API :3333</span>
            <span className="font-sans">Online</span>
          </div>
        </div>

        {/* Lado Direito: Selo Tenant, Sessão RBAC e Logout */}
        <div className="flex items-center gap-2.5 shrink-0">
          {renderSessionBadge()}

          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs">
            <div className="w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-2xs shrink-0 bg-secondary" />
            <span className="truncate font-numeric tracking-tight">{tenant}</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold border border-rose-200 transition-colors cursor-pointer"
            title="Encerrar sessão no sistema"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-600" />
            <span className="hidden sm:inline">Sair</span>
          </button>

          <div className="h-5 w-px bg-slate-200" />

          <button
            type="button"
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 relative transition-colors"
            title="Notificações do Laboratório"
          >
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full absolute top-1.5 right-1.5 ring-2 ring-white bg-secondary" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
