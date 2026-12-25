"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import AddTransactionForm from "@/components/add-transaction-form"
import TransactionsList from "@/components/transactions-list"
import MonthlyReports from "@/components/monthly-reports"
import YearlyReports from "@/components/yearly-reports"
import BudgetsManager from "@/components/budgets-manager"
import CurrencyAmount from "@/components/currency-amount"
import Loader from "@/components/loader"
import ThemeToggle from "@/components/theme-toggle"
import { TrendingUp, TrendingDown, Wallet, Plus, LayoutDashboard, BarChart3, CalendarDays, PiggyBank } from "lucide-react"

export default function DashboardClient({ user, initialTransactions }) {
  const [transactions, setTransactions] = useState(initialTransactions)
  const [budgets, setBudgets] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [activeTab, setActiveTab] = useState("dashboard")
  const [loggingOut, setLoggingOut] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function refreshBudgets() {
    const { data, error } = await supabase
      .from("budgets")
      .select("*, budget_categories(*)")
      .order("created_at", { ascending: false })

    if (!error && data) setBudgets(data)
  }

  useEffect(() => {
    refreshBudgets()
  }, [])

  // Scroll to top when tab changes
  useEffect(() => {
    setTimeout(() => {
      const contentDiv = document.querySelector("[data-scroll-container]")
      if (contentDiv) {
        contentDiv.scrollTop = 0
      }
    }, 0)
  }, [activeTab])

  async function handleLogout() {
    setLoggingOut(true)
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  async function refreshTransactions() {
    const { data } = await supabase.from("transactions").select("*").order("date", { ascending: false })

    if (data) {
      setTransactions(data)
    }
  }

  function handleTransactionAdded() {
    setShowForm(false)
    refreshTransactions()
  }

  // Keep the dashboard and reports strictly separate from budget expenses.
  const personalTransactions = transactions.filter((transaction) => !transaction.is_budget_expense && !transaction.budget_id)

  const totalEarnings = personalTransactions
    .filter((t) => t.type === "income" || t.type === "earnings")
    .reduce((sum, t) => sum + Number.parseFloat(t.amount), 0)

  const totalExpense = personalTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number.parseFloat(t.amount), 0)

  const bankDeposits = personalTransactions
    .filter((t) => t.type === "bank_deposit")
    .reduce((sum, t) => sum + Number.parseFloat(t.amount), 0)

  const bankWithdrawals = personalTransactions
    .filter((t) => t.type === "bank_withdrawal")
    .reduce((sum, t) => sum + Number.parseFloat(t.amount), 0)

  // Bank deposits reduce current balance, withdrawals increase it
  const balance = totalEarnings - totalExpense - bankDeposits + bankWithdrawals

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {loggingOut && <Loader message="Signing out..." />}

      {/* Fixed Header */}
      <div
        className={`fixed top-0 left-0 right-0 z-50 bg-background py-3 md:py-4 ${loggingOut ? "opacity-0" : "opacity-100"} transition-opacity duration-300`}
      >
        <div className="app-container flex items-center justify-between">
          <div>
            <h1 className="app-logo text-[1.75rem] font-extrabold leading-none tracking-[-0.06em] text-primary sm:text-[1.65rem]">XPENSE</h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="outline"
              onClick={handleLogout}
              disabled={loggingOut}
              className="app-logout h-9 rounded-lg border-border bg-transparent px-4 text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              {loggingOut ? "Signing out..." : "Logout"}
            </Button>
          </div>
        </div>
      </div>

      {/* Fixed Tabs - positioned below header */}
      <div
        className={`fixed top-18 md:top-20 left-0 right-0 z-40 bg-background ${loggingOut ? "opacity-0" : "opacity-100"} transition-opacity duration-300`}
      >
        <div className="app-container py-2">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full transition-all duration-300">
              <TabsList className="grid h-auto w-full grid-cols-4 rounded-xl border border-border bg-card p-1">
                <TabsTrigger
                  value="dashboard"
                  className="min-h-10 gap-2 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:text-sm"
                >
                  <LayoutDashboard aria-hidden="true" className="h-4 w-4" />
                  <span>Dashboard</span>
                </TabsTrigger>
                <TabsTrigger
                  value="reports"
                  className="min-h-10 gap-2 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:text-sm"
                >
                  <BarChart3 aria-hidden="true" className="h-4 w-4" />
                  <span>Monthly Reports</span>
                </TabsTrigger>
                <TabsTrigger
                  value="yearly"
                  className="min-h-10 gap-2 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:text-sm"
                >
                  <CalendarDays aria-hidden="true" className="h-4 w-4" />
                  <span>Yearly Reports</span>
                </TabsTrigger>
                <TabsTrigger
                  value="budgets"
                  className="min-h-10 gap-2 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:text-sm"
                >
                  <PiggyBank aria-hidden="true" className="h-4 w-4" />
                  <span>Budgets</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
        </div>
      </div>

      {/* Main Content - starts below both header and tabs */}
      <div
        className={`min-h-0 flex-1 overflow-y-auto pt-36.75 md:pt-37.5 ${loggingOut ? "opacity-0" : "opacity-100"} transition-opacity duration-300`}
        data-scroll-container
      >
        <div className="app-container space-y-6 pb-4 md:pb-8">
            {/* Tab Content */}
            <div>
              {/* Dashboard Tab */}
              {activeTab === "dashboard" && (
                <div className="space-y-5 animate-fadeIn">
                  {/* Summary Cards */}
                  <div className="grid gap-4">
                    {/* Current Balance - Full Width */}
                      <Card className="glass-card balance-card">
                        <CardHeader className="flex min-h-28 flex-row items-center justify-between gap-4 py-5 sm:min-h-33">
                          <div className="min-w-0">
                            <CardDescription className="mb-1 text-sm font-medium">Current Balance</CardDescription>
                            <CardTitle className="wrap-break-word text-4xl font-extrabold tracking-tight text-primary sm:text-5xl"><CurrencyAmount value={balance} /></CardTitle>
                          </div>
                          <Wallet className="h-10 w-10 shrink-0 text-muted-foreground/25 sm:h-12 sm:w-12" strokeWidth={1.8} />
                      </CardHeader>
                    </Card>

                    {/* Earnings and Expense Cards Side by Side */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Card className="glass-card">
                        <CardHeader className="min-h-25 pb-4">
                          <div className="flex items-center justify-between">
                            <CardDescription className="text-foreground/60">Total Earnings</CardDescription>
                            <TrendingUp className="w-5 h-5 text-green-400" />
                          </div>
                          <CardTitle className="text-2xl text-green-400"><CurrencyAmount value={totalEarnings} /></CardTitle>
                        </CardHeader>
                      </Card>

                      <Card className="glass-card">
                        <CardHeader className="min-h-25 pb-4">
                          <div className="flex items-center justify-between">
                            <CardDescription className="text-foreground/60">Total Expense</CardDescription>
                            <TrendingDown className="w-5 h-5 text-red-400" />
                          </div>
                          <CardTitle className="text-2xl text-red-400"><CurrencyAmount value={totalExpense} /></CardTitle>
                        </CardHeader>
                      </Card>
                    </div>

                    {/* Add Transaction Button */}
                    {!showForm && (
                      <Button
                        onClick={() => setShowForm(true)}
                        className="h-12 w-full rounded-[10px] bg-primary text-base font-bold text-primary-foreground hover:bg-accent"
                      >
                        <Plus className="mr-2 h-5 w-5" /> Add Transaction
                      </Button>
                    )}

                    {/* Add Transaction Form */}
                    {showForm && (
                      <AddTransactionForm
                        userId={user.id}
                        onSuccess={handleTransactionAdded}
                        onCancel={() => setShowForm(false)}
                      />
                    )}

                    {/* Transactions List */}
                    <TransactionsList transactions={personalTransactions} onDelete={refreshTransactions} />
                  </div>
                </div>
              )}

              {/* Reports Tab */}
              {activeTab === "reports" && (
                <div className="animate-fadeIn">
                  <MonthlyReports transactions={personalTransactions} />
                </div>
              )}

              {/* Yearly Reports Tab */}
              {activeTab === "yearly" && (
                <div className="animate-fadeIn">
                  <YearlyReports transactions={personalTransactions} />
                </div>
              )}

              {activeTab === "budgets" && (
                <div className="animate-fadeIn">
                  <BudgetsManager
                    userId={user.id}
                    budgets={budgets}
                    transactions={transactions}
                    onRefresh={refreshBudgets}
                    onTransactionsRefresh={refreshTransactions}
                  />
                </div>
              )}
            </div>
        </div>
      </div>

      {/* Footer */}
      <footer className={`floating-footer ${loggingOut ? "opacity-0" : "opacity-100"}`}>
        © 2026 XPENSE by habib
      </footer>
    </div>
  )
}
