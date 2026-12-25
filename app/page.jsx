"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ChartPie, Loader2, PencilLine, Wallet } from "lucide-react"

export default function Home() {
  const [loadingGetStarted, setLoadingGetStarted] = useState(false)
  const [loadingLogin, setLoadingLogin] = useState(false)
  const router = useRouter()

  const handleGetStarted = () => {
    setLoadingGetStarted(true)
    router.push("/auth/signup")
  }

  const handleLogin = () => {
    setLoadingLogin(true)
    router.push("/auth/login")
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-5xl text-center">
        <section className="mx-auto max-w-2xl">
          <h1 className="app-logo text-5xl font-extrabold leading-none tracking-[-0.06em] text-primary sm:text-6xl md:text-7xl">XPENSE</h1>
          <h2 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Track your expenses and income with ease.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            Stop typing everything in notes. XPENSE helps you quickly record your daily expenses and income with proper categorization.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="min-w-35 rounded-lg bg-primary font-semibold text-primary-foreground hover:bg-accent"
              onClick={handleGetStarted}
              disabled={loadingGetStarted || loadingLogin}
            >
              {loadingGetStarted ? <Loader2 className="h-5 w-5 animate-spin" /> : "Get Started"}
            </Button>
            <Button
              variant="outline"
                size="lg"
                className="min-w-35 rounded-lg border-border bg-transparent text-foreground hover:border-border hover:bg-secondary hover:text-primary"
              onClick={handleLogin}
              disabled={loadingGetStarted || loadingLogin}
            >
              {loadingLogin ? <Loader2 className="h-5 w-5 animate-spin" /> : "Login"}
            </Button>
          </div>
        </section>

        <section aria-label="XPENSE features" className="mt-12 grid grid-cols-1 gap-4 sm:mt-14 sm:grid-cols-3 sm:gap-5">
          <article className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-border bg-card px-5 py-6">
            <Wallet aria-hidden="true" className="mb-4 h-9 w-9 text-primary" strokeWidth={1.8} />
            <h3 className="text-base font-bold text-foreground">Track Money</h3>
            <p className="mt-2 max-w-56 text-sm leading-5 text-muted-foreground">Record cash and bKash transactions</p>
          </article>
          <article className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-border bg-card px-5 py-6">
            <ChartPie aria-hidden="true" className="mb-4 h-9 w-9 text-primary" strokeWidth={1.8} />
            <h3 className="text-base font-bold text-foreground">Categories</h3>
            <p className="mt-2 max-w-56 text-sm leading-5 text-muted-foreground">Organize by transport, food, visits, and more</p>
          </article>
          <article className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-border bg-card px-5 py-6">
            <PencilLine aria-hidden="true" className="mb-4 h-9 w-9 text-primary" strokeWidth={1.8} />
            <h3 className="text-base font-bold text-foreground">Quick Entry</h3>
            <p className="mt-2 max-w-56 text-sm leading-5 text-muted-foreground">Add details faster than typing notes</p>
          </article>
        </section>
      </div>
    </main>
  )
}
