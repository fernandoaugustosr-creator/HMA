'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Calendar, Quote, Sparkles } from 'lucide-react'
import { getNextUnseenMotivationalPhraseForCurrentUser, type MotivationalPhrase } from '@/app/actions'
import logoHmaWhite from '@/public/logo-hma-white.png'

const LAST_NONCE_KEY = 'motivational_popup_last_nonce_v1'
const inFlightByNonce = new Map<string, Promise<MotivationalPhrase | null>>()

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

function formatAcailandiaToday(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Fortaleza',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(new Date())
    const day = Number(parts.find(p => p.type === 'day')?.value)
    const monthIdx = Number(parts.find(p => p.type === 'month')?.value) - 1
    const year = parts.find(p => p.type === 'year')?.value
    if (day && monthIdx >= 0 && monthIdx < 12 && year) {
      return `Açailândia, ${day} de ${MONTHS_PT[monthIdx]} ${year}`
    }
  } catch (_) { /* fallback abaixo */ }
  const now = new Date()
  return `Açailândia, ${now.getDate()} de ${MONTHS_PT[now.getMonth()]} ${now.getFullYear()}`
}

function splitPhraseAndReference(rawText: string): { body: string; reference: string | null } {
  const clean = String(rawText || '').trim()
  const idx = clean.lastIndexOf(' — ')
  if (idx > 0 && idx < clean.length - 3) {
    return {
      body: clean.slice(0, idx).trim(),
      reference: clean.slice(idx + 3).trim(),
    }
  }
  return { body: clean, reference: null }
}

export default function MotivationalPopup({
  phrase: initialPhrase = null,
  loginNonce,
}: {
  phrase?: MotivationalPhrase | null
  loginNonce: string | null
}) {
  const [open, setOpen] = useState(false)
  const [phrase, setPhrase] = useState<MotivationalPhrase | null>(initialPhrase)
  const [todayLabel, setTodayLabel] = useState<string>('')

  useEffect(() => {
    if (!loginNonce) return
    let cancelled = false

    const alreadyShownForNonce = (() => {
      try {
        if (typeof window === 'undefined') return false
        return window.sessionStorage.getItem(LAST_NONCE_KEY) === loginNonce
      } catch (_) {
        return false
      }
    })()

    if (alreadyShownForNonce) return

    const loadPhrase = async () => {
      try {
        let pending = inFlightByNonce.get(loginNonce)
        if (!pending) {
          pending = getNextUnseenMotivationalPhraseForCurrentUser(loginNonce)
          inFlightByNonce.set(loginNonce, pending)
        }
        const nextPhrase = await pending
        if (cancelled) return
        if (!nextPhrase) return

        try {
          window.sessionStorage.setItem(LAST_NONCE_KEY, loginNonce)
        } catch (_) { /* noop */ }

        setPhrase(nextPhrase)
        setTodayLabel(formatAcailandiaToday())
        setOpen(true)
      } catch (_) {
        if (cancelled) return
        if (initialPhrase) {
          try {
            window.sessionStorage.setItem(LAST_NONCE_KEY, loginNonce)
          } catch (_) { /* noop */ }
          setPhrase(initialPhrase)
          setTodayLabel(formatAcailandiaToday())
          setOpen(true)
        }
      } finally {
        inFlightByNonce.delete(loginNonce)
      }
    }

    loadPhrase()
    return () => {
      cancelled = true
    }
  }, [loginNonce, initialPhrase])

  const handleClose = () => {
    setOpen(false)
  }

  if (!open || !phrase) return null

  const { body: phraseBody, reference: phraseRef } = splitPhraseAndReference(phrase.text)

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
        onClick={handleClose}
      />
      <div className="relative w-full max-w-2xl rounded-3xl shadow-[0_24px_70px_rgba(15,23,42,0.45)] overflow-hidden border border-white/25 animate-[fadeIn_.25s_ease-out]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#172f75] via-[#1d4ed8] to-[#3b5bdb]" />
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-sky-300/15 blur-3xl" />

        <div className="relative px-7 sm:px-10 pt-9 pb-7 text-center">
          {/* 🏥 LOGO HMA BRANCA TRANSPARENTE — DIRETO NO GRADIENTE AZUL */}
          <div className="mx-auto mb-5 flex justify-center">
            <Image
              src={logoHmaWhite}
              alt="Logo HMA - Hospital Municipal de Açailândia"
              width={319}
              height={103}
              className="w-64 sm:w-[300px] h-auto object-contain drop-shadow-[0_4px_14px_rgba(15,23,42,0.28)]"
              priority
            />
          </div>

          <div className="my-5 h-px w-40 mx-auto bg-gradient-to-r from-transparent via-white/35 to-transparent" />

          {/* SAUDACAO + DATA DO DIA (MAIOR E EM DESTAQUE HARMONICO) */}
          <h3 className="text-amber-200 text-xs sm:text-[13px] font-black uppercase tracking-[0.24em] drop-shadow-sm">
            Bem-vindo(a) — Frase do Dia
          </h3>

          {todayLabel && (
            <div className="mt-3 mb-6 flex justify-center">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 border border-white/25 text-white text-sm sm:text-base font-semibold tracking-wide shadow-sm backdrop-blur-sm">
                <Calendar size={16} className="text-amber-200 shrink-0" />
                {todayLabel}
              </span>
            </div>
          )}

          {/* QUADRO DA FRASE */}
          <div className="relative rounded-2xl bg-white/[0.08] border border-white/15 px-6 sm:px-9 py-6 shadow-inner">
            <Quote size={26} className="absolute top-3 left-4 text-white/20" />
            <p className="text-white text-xl sm:text-[22px] font-semibold leading-relaxed italic drop-shadow-sm">
              {phraseBody}
            </p>
            {phraseRef && (
              <p className="mt-3 text-amber-100/95 text-sm sm:text-[15px] font-bold tracking-wide not-italic">
                — {phraseRef}
              </p>
            )}
            <Quote size={26} className="absolute bottom-3 right-4 text-white/20 rotate-180" />
          </div>
        </div>

        <div className="relative bg-white/10 backdrop-blur border-t border-white/20 px-7 sm:px-10 py-4 flex justify-end">
          <button
            onClick={handleClose}
            className="px-9 py-2.5 rounded-xl font-bold text-blue-900 bg-white hover:bg-blue-50 active:scale-[0.98] shadow-lg shadow-blue-950/25 transition-all flex items-center gap-2 text-sm sm:text-base"
          >
            OK
            <Sparkles size={16} />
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
