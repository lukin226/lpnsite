import React from "react";
import { motion } from "framer-motion";
import { ChevronRight, Shield, Zap, Laptop } from "lucide-react";

export default function LpnLandingHero() {
  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      <BackgroundGlow />

      <header className="relative z-20 border-b border-white/10">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 md:px-10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.06)]">
              <span className="text-sm font-semibold tracking-[0.22em] text-white/90">LPN</span>
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-[0.18em] text-white/90">LPN</div>
              <div className="text-xs text-white/40">Private Network</div>
            </div>
          </div>

          <nav className="hidden items-center gap-8 text-sm text-white/65 md:flex">
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#how-it-works" className="transition hover:text-white">How it works</a>
            <a href="#plans" className="transition hover:text-white">Plans</a>
            <a href="#faq" className="transition hover:text-white">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            <button className="hidden rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 backdrop-blur-md transition hover:bg-white/10 md:inline-flex">
              Login
            </button>
            <button className="rounded-2xl bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:scale-[1.02]">
              Get access
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <section className="mx-auto grid min-h-[calc(100vh-80px)] max-w-7xl grid-cols-1 items-center gap-14 px-6 py-14 md:px-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="max-w-2xl"
          >
            <div className="mb-5 inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.24em] text-white/60 backdrop-blur-md">
              Private network • Premium access
            </div>

            <h1 className="max-w-xl text-5xl font-semibold leading-[0.95] tracking-[-0.04em] text-white sm:text-6xl md:text-7xl">
              LPN — private network, redefined.
            </h1>

            <p className="mt-7 max-w-xl text-base leading-7 text-white/65 md:text-lg md:leading-8">
              Премиальный приватный доступ без лишнего шума. Быстрое подключение,
              удобное управление устройствами и минималистичный интерфейс в одном месте.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button className="group inline-flex items-center justify-center rounded-2xl bg-white px-6 py-3.5 text-sm font-medium text-black transition hover:scale-[1.02]">
                Get access
                <ChevronRight className="ml-2 h-4 w-4 transition group-hover:translate-x-0.5" />
              </button>
              <button className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-medium text-white/90 backdrop-blur-md transition hover:bg-white/10">
                View plans
              </button>
            </div>

            <div className="mt-6 text-sm text-white/42">
              Fast setup • Clean interface • Device control
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FeatureMiniCard
                icon={<Zap className="h-4 w-4" />}
                title="Easy setup"
                text="Запуск за считанные минуты"
              />
              <FeatureMiniCard
                icon={<Shield className="h-4 w-4" />}
                title="Secure access"
                text="Чистый и закрытый доступ"
              />
              <FeatureMiniCard
                icon={<Laptop className="h-4 w-4" />}
                title="2 devices"
                text="На каждую подписку"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 22 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.08, ease: "easeOut" }}
            className="relative flex items-center justify-center"
          >
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,rgba(183,212,255,0.12),transparent_55%)] blur-3xl" />

            <div className="relative w-full max-w-[640px] rounded-[32px] border border-white/10 bg-white/[0.04] p-4 shadow-[0_0_80px_rgba(183,212,255,0.08)] backdrop-blur-2xl md:p-5">
              <div className="absolute inset-0 rounded-[32px] bg-[linear-gradient(135deg,rgba(255,255,255,0.10),rgba(255,255,255,0.02),rgba(183,212,255,0.04))] pointer-events-none" />

              <div className="relative overflow-hidden rounded-[26px] border border-white/10 bg-black/70">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 text-xs uppercase tracking-[0.22em] text-white/45">
                  <span>LPN identity</span>
                  <span>Live preview</span>
                </div>

                <div className="relative flex min-h-[420px] items-center justify-center bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.04),transparent_60%)] p-6 md:min-h-[520px]">
                  <motion.img
                    src="/mnt/data/Композиция 1_4.gif"
                    alt="LPN logo animation"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.9, delay: 0.18, ease: "easeOut" }}
                    className="relative z-10 w-full max-w-[540px] object-contain select-none"
                    draggable={false}
                  />

                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(183,212,255,0.08),transparent_50%)]" />
                  <div className="pointer-events-none absolute inset-x-8 bottom-8 h-24 rounded-full bg-white/5 blur-3xl" />
                </div>
              </div>
            </div>
          </motion.div>
        </section>
      </main>
    </div>
  );
}

function FeatureMiniCard({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.045] p-4 backdrop-blur-xl shadow-[0_0_30px_rgba(255,255,255,0.03)]">
      <div className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/80">
        {icon}
      </div>
      <div className="text-sm font-medium text-white">{title}</div>
      <div className="mt-1 text-sm leading-6 text-white/45">{text}</div>
    </div>
  );
}

function BackgroundGlow() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute left-[-8%] top-[-10%] h-[32rem] w-[32rem] rounded-full bg-white/[0.03] blur-3xl" />
      <div className="absolute right-[-10%] top-[16%] h-[28rem] w-[28rem] rounded-full bg-[#B7D4FF]/[0.08] blur-3xl" />
      <div className="absolute bottom-[-10%] left-[24%] h-[24rem] w-[24rem] rounded-full bg-white/[0.03] blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.02),transparent_18%,transparent_82%,rgba(255,255,255,0.02))]" />
    </div>
  );
}
