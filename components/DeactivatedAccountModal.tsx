'use client'

import React, { useState } from 'react'
import { ShieldAlert } from 'lucide-react'

interface DeactivatedAccountModalProps {
  message?: string
  loginPath?: string
  logoutAction?: () => Promise<void> | void
  onConfirm?: () => void
}

export default function DeactivatedAccountModal({
  message = 'Seu cadastro encontra-se desativado no sistema e o acesso foi bloqueado. Em caso de dúvidas, procure a Coordenação de RH ou a Coordenação Geral.',
  loginPath = '/',
  logoutAction,
  onConfirm,
}: DeactivatedAccountModalProps) {
  const [closing, setClosing] = useState(false)

  const handleOk = async () => {
    if (closing) return
    setClosing(true)
    try {
      if (logoutAction) {
        await logoutAction()
        return
      }
      if (onConfirm) {
        onConfirm()
        return
      }
      window.location.href = loginPath
    } catch (_) {
      window.location.href = loginPath
    }
  }

  return (
    <div
      className="fixed inset-0 z-[10050] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
      role="alertdialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white shadow-[0_24px_70px_rgba(15,23,42,0.4)] border border-slate-200 overflow-hidden animate-[fadeIn_.2s_ease-out]">
        <div
          className="px-6 py-5 text-white flex items-center gap-3.5"
          style={{ backgroundImage: 'linear-gradient(95deg, #991b1b 0%, #dc2626 55%, #ea580c 100%)' }}
        >
          <div className="h-12 w-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <ShieldAlert size={26} strokeWidth={2.3} className="text-white" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-red-100">
              Acesso Bloqueado
            </p>
            <h2 className="text-xl font-black tracking-tight leading-tight">
              Cadastro Desativado
            </h2>
          </div>
        </div>

        <div className="px-6 py-6 text-center space-y-4">
          <p className="text-sm sm:text-[15px] font-semibold text-slate-700 leading-relaxed">
            {message}
          </p>
          <p className="text-xs font-medium text-slate-500">
            Clique em <strong>OK</strong> para retornar à tela de login.
          </p>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex justify-center">
          <button
            type="button"
            onClick={handleOk}
            disabled={closing}
            className="w-full sm:w-auto min-w-[160px] px-8 py-3 rounded-2xl text-white font-black text-sm uppercase tracking-wider shadow-md hover:shadow-lg transition-all active:scale-[0.98] disabled:opacity-60"
            style={{ backgroundImage: 'linear-gradient(95deg, #172f75 0%, #1d4ed8 55%, #2563eb 100%)' }}
          >
            {closing ? 'Saindo...' : 'OK'}
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  )
}
