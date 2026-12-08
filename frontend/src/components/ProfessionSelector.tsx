import React from 'react';
import {
  Dna,
  Activity,
  Pill,
  HeartPulse,
  Award,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { CategoriaProfissional } from '../types';

export interface CategoriaLaboratorialItem {
  id: CategoriaProfissional;
  label: string;
  conselho: string;
  descricao: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORIAS_LABORATORIO: CategoriaLaboratorialItem[] = [
  {
    id: 'BIOMEDICO',
    label: 'Biomédico(a)',
    conselho: 'CRBM',
    descricao: 'Análises clínicas, citopatologia e validação técnica de bancada.',
    icon: Dna,
  },
  {
    id: 'BIOLOGO',
    label: 'Biólogo(a)',
    conselho: 'CRBio',
    descricao: 'Diagnóstico molecular, genética e biologia laboratorial.',
    icon: Activity,
  },
  {
    id: 'FARMACEUTICO',
    label: 'Farmacêutico(a)',
    conselho: 'CRF',
    descricao: 'Bioquímica clínica, hematologia e controle de reagentes.',
    icon: Pill,
  },
  {
    id: 'TEC_ENFERMAGEM',
    label: 'Téc. Enfermagem',
    conselho: 'COREN',
    descricao: 'Coleta sanguínea, triagem pré-analítica e punção especializada.',
    icon: HeartPulse,
  },
  {
    id: 'MEDICO',
    label: 'Médico(a)',
    conselho: 'CRM',
    descricao: 'Patologia clínica, auditoria médica e liberação de laudos críticos.',
    icon: Award,
  },
];

interface ProfessionSelectorProps {
  selected: CategoriaProfissional | null;
  onSelect: (categoria: CategoriaProfissional) => void;
  disabled?: boolean;
}

export const ProfessionSelector: React.FC<ProfessionSelectorProps> = ({
  selected,
  onSelect,
  disabled = false,
}) => {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider font-sans">
          Categoria Profissional (Conselho)
        </span>
        <span className="text-[11px] font-medium text-slate-500 font-numeric tracking-tight">
          RDC 786/2023
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
        {CATEGORIAS_LABORATORIO.map((cat, idx) => {
          const Icon = cat.icon;
          const isSelected = selected === cat.id;
          const colSpanClass = idx < 3 ? 'sm:col-span-2' : 'sm:col-span-3';

          return (
            <button
              key={cat.id}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => onSelect(cat.id)}
              title={cat.descricao}
              className={`text-left px-2.5 py-2 rounded-2xl border transition-all duration-300 ease-out group cursor-pointer flex items-center justify-between gap-2 disabled:opacity-60 disabled:cursor-not-allowed ${colSpanClass} ${
                isSelected
                  ? 'border-primary bg-primary-light/70 shadow-sm shadow-black/10 ring-2 ring-primary/20'
                  : 'bg-white border-slate-200/80 hover:border-primary/45 hover:bg-primary-light/25 shadow-xs shadow-black/5 hover:shadow-sm'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-colors duration-300 ${
                    isSelected
                      ? 'bg-primary border-primary text-white shadow-xs'
                      : 'bg-slate-100 border-slate-200 text-slate-700 group-hover:bg-primary group-hover:border-primary group-hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-semibold text-slate-900 font-sans truncate leading-tight">
                    {cat.label}
                  </h3>
                  <span
                    className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md border uppercase font-numeric tracking-tight ${
                      isSelected
                        ? 'bg-primary text-white border-primary'
                        : 'text-primary bg-primary-light border-primary/25'
                    }`}
                  >
                    {cat.conselho}
                  </span>
                </div>
              </div>

              {isSelected ? (
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ProfessionSelector;
