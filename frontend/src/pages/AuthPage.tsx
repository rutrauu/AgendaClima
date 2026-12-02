import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  CloudSunRain,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [defaultCity, setDefaultCity] = useState('São Paulo');

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password, defaultCity);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await login('demo@agendaclima.com', '123456');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conta demo indisponível.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 grid grid-cols-1 lg:grid-cols-12">
      {/* Painel institucional / demonstração de valor */}
      <div className="lg:col-span-6 bg-slate-900 text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-500 text-slate-950 flex items-center justify-center font-black">
              <CloudSunRain className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight">AgendaClima</span>
              <span className="block text-[11px] text-slate-400 font-medium">
                Planejamento Inteligente de Compromissos
              </span>
            </div>
          </div>

          <h1 className="mt-12 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Organize sua rotina sem ser pego de surpresa pelo clima.
          </h1>
          <p className="mt-4 text-slate-300 text-base leading-relaxed max-w-xl">
            Gerencie tarefas, reuniões e eventos ao ar livre com preenchimento automático de
            endereço via <strong className="text-white">ViaCEP</strong> e previsão meteorológica
            integrada pelo <strong className="text-white">Open-Meteo</strong>.
          </p>

          {/* Card ilustrativo realista */}
          <div className="mt-8 rounded-2xl bg-slate-800/90 border border-slate-700/80 p-5 max-w-lg space-y-3">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold">
                Ao Ar Livre
              </span>
              <span className="text-xs text-slate-400">Amanhã • 08:00 – 09:30</span>
            </div>
            <p className="font-bold text-sm text-white">
              Treino Funcional no Parque Ibirapuera
            </p>
            <p className="text-xs text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              Av. Pedro Álvares Cabral • Vila Mariana, São Paulo/SP (04094-050)
            </p>
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-xs text-amber-200">
              🌧️ Open-Meteo: 68% de probabilidade de chuva (18°C – 24°C). Recomendado levar
              corta-vento ou avaliar local coberto.
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="w-4 h-4 text-sky-400 shrink-0" />
            <span>CRUD Completo + Calendário</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>ViaCEP + Geocodificação</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Autenticação JWT Segura</span>
          </div>
        </div>
      </div>

      {/* Painel de Autenticação */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 p-7 sm:p-8 shadow-sm">
          <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Entrar na Conta
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Criar Nova Conta
            </button>
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta gratuita'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {mode === 'login'
              ? 'Acesse seus compromissos e alertas climáticos personalizados.'
              : 'Cadastre-se em segundos para gerenciar sua agenda inteligente.'}
          </p>

          {error && (
            <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nome completo
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Senha {mode === 'register' && '(mínimo 6 caracteres)'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Cidade principal (para clima no painel)
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={defaultCity}
                    onChange={(e) => setDefaultCity(e.target.value)}
                    placeholder="Ex.: São Paulo"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting
                ? 'Autenticando...'
                : mode === 'login'
                  ? 'Entrar na Agenda'
                  : 'Finalizar Cadastro'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200/80">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/70 text-sky-900 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-sky-600" />
              Acessar Conta de Demonstração (1 clique)
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-400">
              Credenciais demo: demo@agendaclima.com • senha: 123456
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
