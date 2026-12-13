import Image from 'next/image'
import { CheckCircle2, XCircle, ShieldCheck } from 'lucide-react'
import { getDeclarationByVerifyToken } from '@/app/actions'
import logoHma from '@/public/logo-hma.png'
import logoPrefeitura from '@/public/logo-prefeitura.png'

export const dynamic = 'force-dynamic'

export default async function ValidarDeclaracaoPage({
  params,
}: {
  params: { code: string }
}) {
  const token = decodeURIComponent(params.code || '')
  const result = await getDeclarationByVerifyToken(token)

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-blue-50/40 to-slate-100 flex items-center justify-center p-4 sm:p-8 font-sans">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-[0_20px_60px_rgba(23,47,117,0.14)] border border-slate-200/80 overflow-hidden">
        {/* TOPO AZUL HMA */}
        <div
          className="px-6 py-5 text-white text-center"
          style={{ backgroundImage: 'linear-gradient(95deg, #172f75 0%, #1d4ed8 50%, #0284c7 100%)' }}
        >
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-blue-100">
            Hospital Municipal de Açailândia — HMA
          </p>
          <h1 className="text-xl font-black tracking-tight mt-1 flex items-center justify-center gap-2">
            <ShieldCheck size={22} />
            Validação de Declaração
          </h1>
        </div>

        {/* LOGOS */}
        <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200/70 flex items-center justify-between gap-4">
          <Image src={logoHma} alt="HMA" width={110} height={36} className="h-9 w-auto object-contain" priority />
          <Image src={logoPrefeitura} alt="Secretaria de Saúde" width={110} height={36} className="h-9 w-auto object-contain" priority />
        </div>

        <div className="p-6 sm:p-8">
          {result.found && result.declaration ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h2 className="text-base font-black text-emerald-900">Documento Autêntico</h2>
                  <p className="text-xs font-semibold text-emerald-700">
                    Declaração registrada oficialmente no sistema do Hospital Municipal de Açailândia.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 divide-y divide-slate-100 text-sm">
                <div className="px-4 py-3 flex justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Protocolo</span>
                  <span className="font-black text-blue-900 text-right">{result.declaration.code}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Código</span>
                  <span className="font-mono font-bold text-slate-800 text-right">{result.declaration.verifyToken}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Servidor</span>
                  <span className="font-extrabold text-slate-900 uppercase text-right">{result.declaration.nurseName}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">CPF</span>
                  <span className="font-semibold text-slate-700 text-right">{result.declaration.maskedCpf}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Função</span>
                  <span className="font-semibold text-slate-700 text-right">{result.declaration.nurseRole}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Vínculo</span>
                  <span className="font-semibold text-slate-700 text-right">{result.declaration.nurseVinculo}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Data / Local</span>
                  <span className="font-semibold text-slate-700 text-right">{result.declaration.dateLocation}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Emitido em</span>
                  <span className="font-semibold text-slate-700 text-right">
                    {new Date(result.declaration.issuedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Assinatura</span>
                  <span className="font-semibold text-slate-700 text-right">{result.declaration.signerTitle}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 space-y-3">
              <div className="h-14 w-14 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
                <XCircle size={30} />
              </div>
              <h2 className="text-lg font-black text-slate-900">Declaração não encontrada</h2>
              <p className="text-sm text-slate-500 font-medium">
                Não foi localizado nenhum registro para o código <strong className="font-mono text-slate-800">{token || '—'}</strong>.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
