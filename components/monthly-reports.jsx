"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"
import CurrencyAmount from "@/components/currency-amount"

const CATEGORY_COLORS = {
  transport: "var(--category-transport)",
  food: "var(--category-food)",
  visit: "var(--category-visit)",
  lending: "var(--category-lending)",
  helped: "var(--category-helped)",
  tour: "var(--category-tour)",
  bills: "var(--category-bills)",
  shopping: "var(--category-shopping)",
  others: "var(--category-others)",
  bank_deposit: "var(--category-bank)",
}

const INCOME_COLORS = {
  salary: "var(--income-salary)",
  others: "var(--income-other)",
}

const CHART_COLORS = [
  "var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)",
  "var(--chart-monthly-6)", "var(--chart-monthly-7)", "var(--chart-monthly-8)", "var(--chart-monthly-9)",
]

export default function MonthlyReports({ transactions }) {
  const currentDate = new Date()
  const [selectedMonth, setSelectedMonth] = useState(String(currentDate.getMonth() + 1).padStart(2, "0"))
  const [selectedYear, setSelectedYear] = useState(String(currentDate.getFullYear()))

  // Generate months list (1-12)
  const months = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1).padStart(2, "0"),
    label: new Date(2024, i).toLocaleString("default", { month: "long" }),
  }))

  // Generate years list (current year and 2 previous years)
  const years = Array.from({ length: 5 }, (_, i) => {
    const year = currentDate.getFullYear() - i
    return String(year)
  })

  // Filter transactions for selected month/year
  const monthlyTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const transDate = new Date(t.date)
      const transMonth = String(transDate.getMonth() + 1).padStart(2, "0")
      const transYear = String(transDate.getFullYear())
      return transMonth === selectedMonth && transYear === selectedYear
    })
  }, [transactions, selectedMonth, selectedYear])

  const monthlyEarnings = useMemo(() => {
    return monthlyTransactions
      .filter((t) => t.type === "income" || t.type === "earnings")
      .reduce((sum, t) => sum + Number.parseFloat(t.amount), 0)
  }, [monthlyTransactions])

  const monthlyExpense = useMemo(() => {
    return monthlyTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number.parseFloat(t.amount), 0)
  }, [monthlyTransactions])

  const netSavings = monthlyEarnings - monthlyExpense

  const previousMonth = selectedMonth === "01" ? "12" : String(Number.parseInt(selectedMonth) - 1).padStart(2, "0")
  const previousYear = selectedMonth === "01" ? String(Number.parseInt(selectedYear) - 1) : selectedYear

  const previousMonthTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const transDate = new Date(t.date)
      const transMonth = String(transDate.getMonth() + 1).padStart(2, "0")
      const transYear = String(transDate.getFullYear())
      return transMonth === previousMonth && transYear === previousYear
    })
  }, [transactions, previousMonth, previousYear])

  const previousMonthExpense = useMemo(() => {
    return previousMonthTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number.parseFloat(t.amount), 0)
  }, [previousMonthTransactions])

  const previousMonthEarnings = useMemo(() => {
    return previousMonthTransactions
      .filter((t) => t.type === "income" || t.type === "earnings")
      .reduce((sum, t) => sum + Number.parseFloat(t.amount), 0)
  }, [previousMonthTransactions])

  const expenseDifference = monthlyExpense - previousMonthExpense
  const expenseDifferencePercent =
    previousMonthExpense > 0 ? ((expenseDifference / previousMonthExpense) * 100).toFixed(1) : 0

  const earningsDifference = monthlyEarnings - previousMonthEarnings
  const earningsDifferencePercent =
    previousMonthEarnings > 0 ? ((earningsDifference / previousMonthEarnings) * 100).toFixed(1) : 0

  // Prepare pie chart data for expense breakdown including bank deposits
  const expenseBreakdown = useMemo(() => {
    const categoryMap = {}
    monthlyTransactions.forEach((t) => {
      if (t.type === "expense") {
        const cat = t.category || "Uncategorized"
        categoryMap[cat] = (categoryMap[cat] || 0) + Number.parseFloat(t.amount)
      } else if (t.type === "bank_deposit") {
        categoryMap["Bank Deposit"] = (categoryMap["Bank Deposit"] || 0) + Number.parseFloat(t.amount)
      }
    })

    return Object.entries(categoryMap)
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: Number.parseFloat(value.toFixed(2)),
      }))
      .sort((a, b) => b.value - a.value)
  }, [monthlyTransactions])

  // Get top spending category (exclude bank deposits)
  const topSpendingCategory =
    expenseBreakdown.filter((cat) => cat.name !== "Bank Deposit").length > 0
      ? expenseBreakdown.filter((cat) => cat.name !== "Bank Deposit")[0]
      : null

  // Prepare pie chart data for income breakdown (Salary vs Others)
  const incomeBreakdown = useMemo(() => {
    let salaryTotal = 0
    let othersTotal = 0

    monthlyTransactions.forEach((t) => {
      if (t.type === "income" || t.type === "earnings") {
        const category = (t.category || "").toLowerCase()
        if (category === "salary") {
          salaryTotal += Number.parseFloat(t.amount)
        } else {
          othersTotal += Number.parseFloat(t.amount)
        }
      }
    })

    const breakdown = []
    if (salaryTotal > 0) {
      breakdown.push({ name: "Salary", value: Number.parseFloat(salaryTotal.toFixed(2)) })
    }
    if (othersTotal > 0) {
      breakdown.push({ name: "Others", value: Number.parseFloat(othersTotal.toFixed(2)) })
    }

    return breakdown
  }, [monthlyTransactions])

  function getIncomeColor(categoryName) {
    if (categoryName === "Salary") {
      return INCOME_COLORS.salary
    }
    return INCOME_COLORS.others
  }

  function getCategoryColor(categoryName) {
    if (categoryName === "Bank Deposit") {
      return CATEGORY_COLORS.bank_deposit
    }
    const categoryKey = Object.keys(CATEGORY_COLORS).find((key) => key.toLowerCase() === categoryName.toLowerCase())
    if (categoryKey) return CATEGORY_COLORS[categoryKey]
    const stableIndex = [...categoryName].reduce((sum, character) => sum + character.charCodeAt(0), 0)
    return CHART_COLORS[stableIndex % CHART_COLORS.length]
  }

  return (
    <div className="space-y-6">
      {/* Month/Year Selection */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-primary">Select Month & Year</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 flex-1">
              <label className="mb-2 block text-sm text-muted-foreground">Month</label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="h-11 bg-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover text-popover-foreground border-border">
                  {months.map((month) => (
                    <SelectItem key={month.value} value={month.value}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="min-w-0 flex-1">
              <label className="mb-2 block text-sm text-muted-foreground">Year</label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="h-11 bg-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover text-popover-foreground border-border">
                  {years.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="glass-card report-summary-card">
          <CardHeader className="pb-3">
            <CardDescription className="text-foreground/60">Monthly Earnings</CardDescription>
            <CardTitle className="wrap-break-word text-2xl font-extrabold text-green-400 sm:text-3xl"><CurrencyAmount value={monthlyEarnings} /></CardTitle>
          </CardHeader>
        </Card>

        <Card className="glass-card report-summary-card">
          <CardHeader className="pb-3">
            <CardDescription className="text-foreground/60">Monthly Expense</CardDescription>
            <CardTitle className="wrap-break-word text-2xl font-extrabold text-red-400 sm:text-3xl"><CurrencyAmount value={monthlyExpense} /></CardTitle>
          </CardHeader>
        </Card>

        <Card className="glass-card report-summary-card">
          <CardHeader className="pb-3">
            <CardDescription className="text-foreground/60">Net Savings</CardDescription>
            <CardTitle className={`wrap-break-word text-2xl font-extrabold sm:text-3xl ${netSavings >= 0 ? "text-primary" : "text-red-400"}`}>
              <CurrencyAmount value={netSavings} />
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <CardDescription className="text-foreground/60">Expense Comparison vs Previous Month</CardDescription>
          <div className="flex items-center justify-between mt-2">
            <CardTitle className={`text-2xl font-extrabold ${expenseDifference > 0 ? "text-red-400" : expenseDifference < 0 ? "text-green-400" : "text-foreground"}`}>
              {expenseDifference > 0 ? "↑" : expenseDifference < 0 ? "↓" : "—"} <CurrencyAmount value={Math.abs(expenseDifference)} />
            </CardTitle>
            <span className={`text-lg font-semibold ${expenseDifference > 0 ? "text-red-400" : expenseDifference < 0 ? "text-green-400" : "text-foreground"}`}>
              {expenseDifferencePercent}%
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {expenseDifference > 0 ? "More" : expenseDifference < 0 ? "Less" : "The same as"} {months.find((m) => m.value === previousMonth)?.label}
          </p>
        </CardHeader>
      </Card>

      {/* Earnings Comparison vs Previous Month */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <CardDescription className="text-foreground/60">Earnings Comparison vs Previous Month</CardDescription>
          <div className="flex items-center justify-between mt-2">
            <CardTitle className={`text-2xl font-extrabold ${earningsDifference > 0 ? "text-green-400" : earningsDifference < 0 ? "text-red-400" : "text-foreground"}`}>
              {earningsDifference >= 0 ? "↑" : "↓"} <CurrencyAmount value={Math.abs(earningsDifference)} />
            </CardTitle>
            <span className={`text-lg font-semibold ${earningsDifference > 0 ? "text-green-400" : earningsDifference < 0 ? "text-red-400" : "text-foreground"}`}>
              {earningsDifferencePercent}%
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {earningsDifference > 0 ? "More" : earningsDifference < 0 ? "Less" : "The same as"} {months.find((m) => m.value === previousMonth)?.label}
          </p>
        </CardHeader>
      </Card>
      </div>

      {/* Top Spending Category */}
      {topSpendingCategory && (
        <Card className="glass-card top-category-card">
          <CardHeader className="pb-3">
            <CardDescription className="text-foreground/60">Top Spending Category</CardDescription>
            <div className="flex items-center justify-between mt-2">
              <CardTitle className="text-2xl text-primary">{topSpendingCategory.name}</CardTitle>
              <span className="text-xl text-primary"><CurrencyAmount value={topSpendingCategory.value} /></span>
            </div>
          </CardHeader>
        </Card>
      )}

      {/* Pie Chart */}
      {expenseBreakdown.length > 0 ? (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-primary">Expense Breakdown by Category</CardTitle>
            <CardDescription>
              Distribution of expenses for {months.find((m) => m.value === selectedMonth)?.label} {selectedYear}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="w-full">
              <div style={{ width: "100%", height: "300px" }} className="md:h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                    <Pie
                      data={expenseBreakdown}
                      cx="50%"
                      cy="45%"
                      labelLine={false}
                      label={false}
                      outerRadius={{ xs: 80, sm: 100, md: 120 }}
                      fill="var(--chart-1)"
                      dataKey="value"
                    >
                      {expenseBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getCategoryColor(entry.name)} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => <CurrencyAmount value={value} />} />
                    <Legend wrapperStyle={{ paddingTop: "20px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {expenseBreakdown.map((entry, index) => (
                      <div key={index} className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-background/60 p-3">
                    <div
                      className="h-4 w-4 shrink-0 rounded-full"
                      style={{ backgroundColor: getCategoryColor(entry.name) }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{entry.name}</p>
                      <p className="text-xs text-muted-foreground"><CurrencyAmount value={entry.value} /></p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="glass-card">
          <CardContent className="pt-6 text-center text-muted-foreground">
            No expense data available for this month
          </CardContent>
        </Card>
      )}

      {/* Income Breakdown Cards */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-green-400">Income Sources</CardTitle>
          <CardDescription>
            Modes of income for {months.find((m) => m.value === selectedMonth)?.label} {selectedYear}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="bg-green-500/10 border-green-500/30 rounded-xl">
              <CardHeader className="p-3 sm:p-4">
                <CardDescription className="text-xs sm:text-sm text-green-400/80">Salary</CardDescription>
                <CardTitle className="mt-2 text-lg wrap-break-word text-green-400 sm:text-xl md:text-2xl">
                  <CurrencyAmount value={incomeBreakdown.find((i) => i.name === "Salary")?.value || 0} />
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className="bg-green-500/10 border-green-500/30 rounded-xl">
              <CardHeader className="p-3 sm:p-4">
                <CardDescription className="text-xs text-green-400/80 sm:text-sm">Others</CardDescription>
                <CardTitle className="mt-2 wrap-break-word text-lg font-bold text-green-400 sm:text-xl md:text-2xl">
                  <CurrencyAmount value={incomeBreakdown.find((i) => i.name === "Others")?.value || 0} />
                </CardTitle>
              </CardHeader>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
