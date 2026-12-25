"use client"

import { useState } from "react"
import * as AlertDialog from "@radix-ui/react-alert-dialog"
import * as Dialog from "@radix-ui/react-dialog"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DatePicker from "@/components/ui/date-picker"
import CurrencyAmount from "@/components/currency-amount"
import { Plus, Trash2, X, Receipt, ChevronDown, Banknote, CreditCard, Landmark, Smartphone } from "lucide-react"

const budgetTotal = (budget) => Number(budget.total_amount ?? budget.amount_enc ?? 0) || 0
const blankBudget = { name: "", total_amount: "", description: "", start_date: "", end_date: "", category_wise: false }

function BudgetDonut({ spent, budget, size = 72 }) {
  const ratio = budget > 0 ? Math.max(0, spent / budget) : 0
  const percent = Math.round(ratio * 100)
  const color = ratio >= 0.9 ? "var(--destructive)" : ratio >= 0.7 ? "var(--primary)" : "var(--chart-2)"
  const radius = 23
  const circumference = 2 * Math.PI * radius
  const ringPercent = Math.min(1, ratio)

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`${percent}% of budget spent${ratio > 1 ? ", over budget" : ""}`} role="img">
      <svg viewBox="0 0 56 56" className="h-full w-full -rotate-90">
        <circle cx="28" cy="28" r={radius} fill="none" stroke="var(--border)" strokeWidth="6" />
        <circle
          cx="28" cy="28" r={radius} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - ringPercent)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-foreground">{percent}%</span>
    </div>
  )
}

function budgetTransactions(transactions, budget) {
  let start = budget.start_date ? new Date(`${budget.start_date}T00:00:00`) : null
  let end = budget.end_date ? new Date(`${budget.end_date}T23:59:59.999`) : null
  return transactions.filter((transaction) => {
    if (transaction.budget_id !== budget.id || transaction.type !== "expense") return false
    const date = new Date(transaction.date)
    return (!start || date >= start) && (!end || date <= end)
  })
}

function netSpent(transactions) {
  return transactions.reduce((sum, transaction) => {
    const amount = Number(transaction.amount) || 0
    if (transaction.type === "expense") return sum + amount
    return sum
  }, 0)
}

function BudgetExpenseForm({ userId, budget, onSuccess }) {
  const [amount, setAmount] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("cash")
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const supabase = createClient()
  const categories = budget.budget_categories || []

  async function submitExpense(event) {
    event.preventDefault()
    const parsedAmount = Number(amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return setError("Enter an amount greater than zero.")
    if (budget.category_wise && !categoryId) return setError("Select a category before adding this expense.")
    const selectedCategory = categories.find((category) => category.id === categoryId)

    setSaving(true)
    setError("")
    const { error: insertError } = await supabase.from("transactions").insert({
      user_id: userId,
      type: "expense",
      amount: parsedAmount,
      date: new Date(`${date}T12:00:00`).toISOString(),
      payment_method: paymentMethod,
      category: selectedCategory?.name || "uncategorized",
      details: null,
      budget_id: budget.id,
      budget_category_id: selectedCategory?.id || null,
      is_budget_expense: true,
    })

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }
    await onSuccess()
    setSaving(false)
  }

  return (
    <form onSubmit={submitExpense} className="space-y-4 rounded-xl border border-primary/30 bg-secondary/40 p-4">
      <div className="flex items-center gap-2"><Receipt className="h-4 w-4 text-primary" /><h4 className="font-semibold">Add expense to {budget.name}</h4></div>
      {budget.category_wise && !categories.length && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">Add a budget category before recording category-wise expenses.</p>}
      {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="budget-expense-amount">Amount (৳)</Label><Input id="budget-expense-amount" type="number" min="0.01" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" /></div>
        <div className="space-y-1.5"><Label>Date</Label><DatePicker value={date} onChange={setDate} placeholder="Choose expense date" ariaLabel="Choose expense date" /></div>
        {categories.length > 0 && <div className="space-y-1.5 sm:col-span-2"><Label>Category{budget.category_wise ? " *" : " (Optional)"}</Label><Select value={categoryId || "unallocated"} onValueChange={(value) => setCategoryId(value === "unallocated" ? "" : value)}><SelectTrigger className="w-full"><SelectValue placeholder="Choose a budget category" /></SelectTrigger><SelectContent className="z-100">{!budget.category_wise && <SelectItem value="unallocated">Unallocated</SelectItem>}{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent></Select></div>}
        <div className="space-y-1.5 sm:col-span-2"><Label>Payment method</Label><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[{ value: "cash", label: "Cash", Icon: Banknote }, { value: "card", label: "Card", Icon: CreditCard }, { value: "bank", label: "Bank", Icon: Landmark }, { value: "mobile_banking", label: "Mobile banking", Icon: Smartphone }].map(({ value, label, Icon }) => <Button key={value} type="button" size="sm" variant={paymentMethod === value ? "default" : "outline"} onClick={() => setPaymentMethod(value)}><Icon aria-hidden="true" className="h-4 w-4" />{label}</Button>)}</div></div>
      </div>
      <div className="flex justify-end"><Button disabled={saving || (budget.category_wise && (!categories.length || !categoryId))}>{saving ? "Saving…" : "Add Expense"}</Button></div>
    </form>
  )
}

export default function BudgetsManager({ userId, budgets, transactions, onRefresh, onTransactionsRefresh }) {
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(blankBudget)
  const [newCategories, setNewCategories] = useState([])
  const [expandedId, setExpandedId] = useState(null)
  const [addingCategory, setAddingCategory] = useState({})
  const [showExpenseForm, setShowExpenseForm] = useState(false)
  const [showAddFundsForm, setShowAddFundsForm] = useState(false)
  const [fundsAmount, setFundsAmount] = useState("")
  const [newCategory, setNewCategory] = useState({ name: "", allocated_amount: "" })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [expenseDeleteTarget, setExpenseDeleteTarget] = useState(null)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const supabase = createClient()
  const expandedBudget = budgets.find((budget) => budget.id === expandedId) || null

  function validateCategoryList(categories, categoryWise, totalAmount) {
    const normalized = categories.map((item) => ({
      ...item,
      name: item.name.trim(),
      allocated_amount: item.allocated_amount === "" || item.allocated_amount == null ? null : Number(item.allocated_amount),
    }))
    if (!categoryWise && normalized.length === 0) return { categories: normalized }
    if (categoryWise && normalized.length === 0) return { error: "Add at least one category when category-wise budgeting is enabled." }
    if (normalized.some((item) => !item.name)) return { error: "Every category needs a name." }
    if (categoryWise && normalized.some((item) => !Number.isFinite(item.allocated_amount) || item.allocated_amount <= 0)) {
      return { error: "Every category needs a positive budget allocation." }
    }
    if (normalized.some((item) => item.allocated_amount != null && item.allocated_amount <= 0)) {
      return { error: "Category allocations must be positive when provided." }
    }
    const names = normalized.map((item) => item.name.toLocaleLowerCase())
    if (new Set(names).size !== names.length) return { error: "Category names must be unique within a budget." }
    const allocated = normalized.reduce((sum, item) => sum + (item.allocated_amount || 0), 0)
    if (categoryWise && allocated > totalAmount) return { error: "Category allocations cannot exceed the total budget." }
    return { categories: normalized }
  }

  async function createBudget(event) {
    event.preventDefault()
    setError("")
    const total = Number(form.total_amount)
    if (!form.name.trim() || !Number.isFinite(total) || total <= 0) {
      setError("Enter a budget name and a positive total amount.")
      return
    }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      setError("End date must be on or after the start date.")
      return
    }
    const validation = validateCategoryList(newCategories, form.category_wise, total)
    if (validation.error) return setError(validation.error)

    setSaving(true)
    const { data: budget, error: insertError } = await supabase.from("budgets").insert({
      user_id: userId,
      name: form.name.trim(),
      total_amount: total,
      description: form.description.trim() || null,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      category_wise: form.category_wise,
    }).select("id").single()

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    if (validation.categories.length) {
      const { error: categoryError } = await supabase.from("budget_categories").insert(validation.categories.map((category) => ({
        budget_id: budget.id,
        user_id: userId,
        name: category.name,
        allocated_amount: category.allocated_amount,
      })))
      if (categoryError) {
        await supabase.from("budgets").delete().eq("id", budget.id)
        setError(categoryError.message)
        setSaving(false)
        return
      }
    }

    setForm(blankBudget)
    setNewCategories([])
    setCreating(false)
    setSaving(false)
    onRefresh()
  }

  async function addStandaloneCategory(budget) {
    setError("")
    const name = newCategory.name.trim()
    const categories = budget.budget_categories || []
    const categoryWise = Boolean(budget.category_wise)
    const amount = categoryWise && newCategory.allocated_amount !== "" ? Number(newCategory.allocated_amount) : null
    if (!name) return setError("Enter a category name.")
    if (categories.some((category) => category.name.trim().toLowerCase() === name.toLowerCase())) return setError("Category names must be unique within a budget.")
    if (categoryWise && (!Number.isFinite(amount) || amount <= 0)) return setError("Enter a positive category allocation.")
    if (amount != null && amount <= 0) return setError("Category allocation must be positive when provided.")
    if (amount != null && categories.reduce((sum, category) => sum + (Number(category.allocated_amount) || 0), 0) + amount > budgetTotal(budget)) {
      return setError("Category allocations cannot exceed the total budget.")
    }
    const { error: insertError } = await supabase.from("budget_categories").insert({
      budget_id: budget.id, user_id: userId, name, allocated_amount: amount,
    })
    if (insertError) return setError(insertError.message)
    setNewCategory({ name: "", allocated_amount: "" })
    setAddingCategory({})
    onRefresh()
  }

  async function deleteBudget(budget) {
    setError("")
    setDeletingId(budget.id)
    const { error: deleteError } = await supabase.from("budgets").delete().eq("id", budget.id)
    if (deleteError) {
      setError(deleteError.message)
    } else {
      setDeleteTarget(null)
      if (expandedId === budget.id) setExpandedId(null)
      onRefresh()
    }
    setDeletingId(null)
  }

  async function deleteBudgetExpense(transaction) {
    setError("")
    setDeletingId(transaction.id)
    const { error: deleteError } = await supabase.from("transactions").delete().eq("id", transaction.id)
    if (deleteError) {
      setError(deleteError.message)
    } else {
      setExpenseDeleteTarget(null)
      await onTransactionsRefresh?.()
      await onRefresh()
    }
    setDeletingId(null)
  }

  async function addBudgetFunds(budget, event) {
    event.preventDefault()
    const addition = Number(fundsAmount)
    if (!Number.isFinite(addition) || addition <= 0) {
      setError("Enter an amount greater than zero.")
      return
    }
    setSaving(true)
    setError("")
    const { error: updateError } = await supabase.from("budgets").update({ total_amount: budgetTotal(budget) + addition }).eq("id", budget.id)
    if (updateError) {
      setError(updateError.message)
    } else {
      setFundsAmount("")
      setShowAddFundsForm(false)
      await onRefresh()
    }
    setSaving(false)
  }

  const forms = (value, setValue, { includeCategories = false, categories = [], setCategories = null } = {}) => (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Budget Name *</Label><Input required value={value.name} onChange={(event) => setValue({ ...value, name: event.target.value })} placeholder="e.g. Household" /></div>
        <div className="space-y-1.5"><Label>Total Budget Amount (৳) *</Label><Input required min="0.01" step="0.01" type="number" value={value.total_amount} onChange={(event) => setValue({ ...value, total_amount: event.target.value })} placeholder="10000" /></div>
        <div className="space-y-1.5"><Label>Description (Optional)</Label><Input value={value.description} onChange={(event) => setValue({ ...value, description: event.target.value })} placeholder="What is this budget for?" /></div>
        <div className="space-y-1.5"><Label>Start date (Optional)</Label><DatePicker value={value.start_date} onChange={(start_date) => setValue({ ...value, start_date })} placeholder="Choose start date" ariaLabel="Choose budget start date" /></div>
        <div className="space-y-1.5"><Label>End date (Optional)</Label><DatePicker value={value.end_date} onChange={(end_date) => setValue({ ...value, end_date })} placeholder="Choose end date" ariaLabel="Choose budget end date" /></div>
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-secondary/60 p-4">
        <input type="checkbox" checked={Boolean(value.category_wise)} onChange={(event) => setValue({ ...value, category_wise: event.target.checked })} className="mt-1 h-4 w-4 accent-primary" />
        <span><span className="block font-semibold text-foreground">Enable Category-Wise Budgeting</span><span className="mt-1 block text-sm text-muted-foreground">Set individual spending limits for different categories within this budget.</span></span>
      </label>
      {includeCategories && value.category_wise && (
        <section className="space-y-3 rounded-xl border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Budget Categories</h3><Button type="button" size="sm" variant="outline" onClick={() => setCategories([...categories, { name: "", allocated_amount: "" }])}><Plus className="mr-1 h-4 w-4" /> Add Category</Button></div>
          {categories.map((category, index) => <div key={category.id || index} className="grid gap-2 sm:grid-cols-[1fr_180px_auto]"><Input value={category.name} onChange={(event) => setCategories(categories.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))} placeholder="Category name" aria-label="Category name" /><Input type="number" min="0.01" step="0.01" value={category.allocated_amount ?? ""} onChange={(event) => setCategories(categories.map((item, itemIndex) => itemIndex === index ? { ...item, allocated_amount: event.target.value } : item))} placeholder="Allocated budget (৳)" aria-label="Category budget amount" /><Button type="button" variant="outline" size="icon" aria-label="Remove category" onClick={() => setCategories(categories.filter((_, itemIndex) => itemIndex !== index))}><Trash2 className="h-4 w-4" /></Button></div>)}
          {categories.length === 0 && <p className="text-sm text-muted-foreground">No categories yet. Add the categories you want to budget for.</p>}
          {(() => { const allocation = categories.reduce((sum, item) => sum + (Number(item.allocated_amount) || 0), 0); const total = Number(value.total_amount) || 0; return <div className="grid gap-2 border-t border-border pt-3 text-sm sm:grid-cols-3"><p>Total budget: <b><CurrencyAmount value={total} /></b></p><p>Category allocation: <b><CurrencyAmount value={allocation} /></b></p><p>Unallocated: <b className={allocation > total ? "text-destructive" : ""}><CurrencyAmount value={total - allocation} /></b></p></div> })()}
        </section>
      )}
    </>
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-bold">Budgets</h2><p className="mt-1 text-sm text-muted-foreground">Set spending limits and see how your expenses are tracking.</p></div><Button variant={creating ? "destructive" : "default"} onClick={() => { setCreating((value) => !value); setError("") }} aria-expanded={creating} aria-controls="budget-create-form"><Plus className={`mr-2 h-4 w-4 transition-transform duration-300 ease-in-out ${creating ? "rotate-45" : "rotate-0"}`} />{creating ? "Cancel" : "Add New Budget"}</Button></div>

      {error && <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

      <AlertDialog.Root open={Boolean(deleteTarget)} onOpenChange={(open) => { if (!open && !deletingId) setDeleteTarget(null) }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-110 bg-black/60 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-111 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
            <AlertDialog.Title className="text-lg font-bold">Delete budget?</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              {deleteTarget ? <>Delete <strong className="font-semibold text-foreground">{deleteTarget.name}</strong>? Its categories will be removed. Transactions will be kept, but unlinked from this budget.</> : "This budget will be permanently deleted."}
            </AlertDialog.Description>
            {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button type="button" variant="outline" disabled={Boolean(deletingId)} onClick={() => setDeleteTarget(null)}>Cancel</Button>
              </AlertDialog.Cancel>
              <Button type="button" variant="destructive" disabled={!deleteTarget || deletingId === deleteTarget?.id} onClick={() => deleteTarget && deleteBudget(deleteTarget)}>
                {deletingId === deleteTarget?.id ? "Deleting…" : "Delete Budget"}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>

      <Dialog.Root open={creating} onOpenChange={(open) => { setCreating(open); if (!open) setError("") }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-70 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content id="budget-create-form" className="fixed left-1/2 top-1/2 z-71 max-h-[92dvh] w-[calc(100%-1rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-background p-4 text-foreground shadow-2xl outline-none sm:w-[calc(100%-2rem)] sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4"><div><Dialog.Title className="text-xl font-bold">Create Budget</Dialog.Title><Dialog.Description className="mt-1 text-sm text-muted-foreground">No categories are preselected; add only the categories you choose.</Dialog.Description></div><Dialog.Close asChild><Button type="button" size="icon" variant="outline" aria-label="Close budget creation"><X className="h-4 w-4" /></Button></Dialog.Close></div>
            {error && <p role="alert" className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
            <form className="space-y-4" onSubmit={createBudget}>{forms(form, setForm, { includeCategories: true, categories: newCategories, setCategories: setNewCategories })}<div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => { setCreating(false); setError("") }}>Cancel</Button><Button disabled={saving}>{saving ? "Creating…" : "Create Budget"}</Button></div></form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {!budgets.length && !creating && <Card className="glass-card"><CardContent className="py-10 text-center"><p className="font-semibold">No budgets yet</p><p className="mt-1 text-sm text-muted-foreground">Create a budget to start tracking your spending.</p></CardContent></Card>}

      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {budgets.map((budget) => {
        const linked = budgetTransactions(transactions, budget)
        const spent = netSpent(linked)
        const limit = budgetTotal(budget)
        return <Card key={budget.id} className="glass-card h-full overflow-hidden">
          <CardContent className="p-0">
            <button type="button" onClick={() => { setExpandedId(budget.id); setError(""); setShowExpenseForm(false); setShowAddFundsForm(false); setAddingCategory({}) }} className="w-full p-4 text-left transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5">
              <span className="flex items-center justify-between gap-4">
                <span className="min-w-0"><span className="flex flex-wrap items-center gap-2"><span className="truncate text-lg font-bold text-foreground">{budget.name}</span>{budget.category_wise && <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-medium">Category budgets</span>}{spent > limit && <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">Over budget</span>}</span><span className="mt-1 block text-sm text-muted-foreground">{budget.description || (budget.start_date || budget.end_date ? `${budget.start_date || "No start"} – ${budget.end_date || "No end"}` : "All dates")}</span></span>
                <BudgetDonut spent={spent} budget={limit} />
              </span>
              <span className="mt-4 grid gap-2 text-sm sm:grid-cols-3"><span>Budget: <b><CurrencyAmount value={limit} /></b></span><span>Spent: <b className={spent >= limit * 0.9 ? "text-destructive" : "text-foreground"}><CurrencyAmount value={spent} /></b></span><span>Remaining: <b className={limit - spent < 0 ? "text-destructive" : "text-foreground"}><CurrencyAmount value={limit - spent} /></b></span></span>
              <span className="mt-2 flex items-center justify-between text-xs text-muted-foreground"><span>{Math.round(spent / Math.max(limit, 1) * 100)}% used</span><span>Open budget details <ChevronDown className="ml-1 inline h-3.5 w-3.5" /></span></span>
            </button>
          </CardContent>
        </Card>
      })}
      </div>

      <Dialog.Root open={Boolean(expandedBudget)} onOpenChange={(open) => { if (!open) { setExpandedId(null); setShowExpenseForm(false); setShowAddFundsForm(false); setAddingCategory({}); setError("") } }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-70 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          {expandedBudget && (() => {
            const linked = budgetTransactions(transactions, expandedBudget)
            const spent = netSpent(linked)
            const limit = budgetTotal(expandedBudget)
            const remaining = limit - spent
            const categories = expandedBudget.budget_categories || []
            const allocation = categories.reduce((sum, category) => sum + (Number(category.allocated_amount) || 0), 0)
            const unallocatedSpent = netSpent(linked.filter((transaction) => !transaction.budget_category_id))

            return <Dialog.Content className="fixed left-1/2 top-1/2 z-71 max-h-[92dvh] w-[calc(100%-1rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-background p-4 text-foreground shadow-2xl outline-none sm:w-[calc(100%-2rem)] sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0"><Dialog.Title className="text-2xl font-bold">{expandedBudget.name}</Dialog.Title><Dialog.Description className="mt-1 text-sm text-muted-foreground">{expandedBudget.description || "Budget overview"}{expandedBudget.start_date || expandedBudget.end_date ? ` · ${expandedBudget.start_date || "No start"} – ${expandedBudget.end_date || "No end"}` : " · All dates"}</Dialog.Description></div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button size="icon" variant="ghost" onClick={() => setDeleteTarget(expandedBudget)} aria-label={`Delete ${expandedBudget.name} budget`} className="text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></Button>
                  <Dialog.Close asChild><Button size="icon" variant="outline" aria-label="Close budget details"><X className="h-4 w-4" /></Button></Dialog.Close>
                </div>
              </div>

              <section className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border bg-card p-3 sm:gap-4 sm:p-4">
                <div className="min-w-0"><div className="grid gap-2 text-sm sm:grid-cols-3"><p>Total budget <b className="block text-base text-primary"><CurrencyAmount value={limit} /></b></p><p>Spent <b className="block text-base text-destructive"><CurrencyAmount value={spent} /></b></p><p>Remaining <b className={`block text-base ${remaining < 0 ? "text-destructive" : "text-green-500"}`}><CurrencyAmount value={remaining} /></b></p></div></div>
                <div className="flex w-28 shrink-0 flex-col items-center gap-1 sm:w-30"><BudgetDonut spent={spent} budget={limit} size={104} /><span className="text-center text-xs font-medium text-muted-foreground">{Math.round(spent / Math.max(limit, 1) * 100)}% used</span></div>
              </section>

              {expandedBudget.category_wise && <div className="mt-3 grid gap-2 rounded-xl bg-secondary/70 p-3 text-sm sm:grid-cols-3"><p>Category allocation <b className="block"><CurrencyAmount value={allocation} /></b></p><p>Unallocated budget <b className="block"><CurrencyAmount value={limit - allocation} /></b></p><p>Unallocated spending <b className={`block ${unallocatedSpent > 0 ? "text-destructive" : ""}`}><CurrencyAmount value={unallocatedSpent} /></b></p></div>}

              {error && <p role="alert" className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

              <div className="mt-5 flex flex-wrap gap-2">
                <Button variant={showExpenseForm ? "destructive" : "default"} onClick={() => { const next = !showExpenseForm; setShowExpenseForm(next); setShowAddFundsForm(false); setAddingCategory({}); setError("") }}><Plus className={`mr-1 h-4 w-4 transition-transform duration-300 ${showExpenseForm ? "rotate-45" : "rotate-0"}`} />{showExpenseForm ? "Cancel" : "Add Expense"}</Button>
                <Button variant={showAddFundsForm ? "destructive" : "outline"} onClick={() => { const next = !showAddFundsForm; setShowAddFundsForm(next); setShowExpenseForm(false); setAddingCategory({}); setError("") }}><Plus className={`mr-1 h-4 w-4 transition-transform duration-300 ${showAddFundsForm ? "rotate-45" : "rotate-0"}`} />{showAddFundsForm ? "Cancel" : "Add to Budget"}</Button>
                <Button variant={addingCategory[expandedBudget.id] ? "destructive" : "outline"} onClick={() => { const next = !addingCategory[expandedBudget.id]; setAddingCategory(next ? { [expandedBudget.id]: true } : {}); setShowExpenseForm(false); setShowAddFundsForm(false); setError("") }}><Plus className={`mr-1 h-4 w-4 transition-transform duration-300 ${addingCategory[expandedBudget.id] ? "rotate-45" : "rotate-0"}`} />{addingCategory[expandedBudget.id] ? "Cancel" : "Add Category"}</Button>
              </div>

              {showExpenseForm && <div className="mt-4"><BudgetExpenseForm userId={userId} budget={expandedBudget} onSuccess={async () => { setShowExpenseForm(false); await onTransactionsRefresh?.(); await onRefresh() }} /></div>}

              {showAddFundsForm && <form onSubmit={(event) => addBudgetFunds(expandedBudget, event)} className="mt-4 flex flex-wrap items-end gap-3 rounded-xl border border-primary/30 bg-secondary/40 p-4"><div className="min-w-52 flex-1 space-y-1.5"><Label htmlFor="budget-add-funds-amount">Amount to add to total budget (৳)</Label><Input autoFocus id="budget-add-funds-amount" type="number" min="0.01" step="0.01" required value={fundsAmount} onChange={(event) => setFundsAmount(event.target.value)} placeholder="0.00" /></div><Button disabled={saving}>{saving ? "Adding…" : "Add Amount"}</Button></form>}

              {addingCategory[expandedBudget.id] && <div className={`mt-4 grid gap-2 rounded-xl border border-border bg-card p-3 ${expandedBudget.category_wise ? "sm:grid-cols-[1fr_180px_auto]" : "sm:grid-cols-[1fr_auto]"}`}><Input autoFocus value={newCategory.name} onChange={(event) => setNewCategory({ ...newCategory, name: event.target.value })} placeholder="Category name" aria-label="New category name" />{expandedBudget.category_wise && <Input type="number" min="0.01" step="0.01" value={newCategory.allocated_amount} onChange={(event) => setNewCategory({ ...newCategory, allocated_amount: event.target.value })} placeholder="Allocation (৳)" aria-label="New category budget" />}<Button onClick={() => addStandaloneCategory(expandedBudget)}>Save Category</Button></div>}

              <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
                <section className="min-w-0 space-y-3">
                  <h3 className="text-lg font-bold">Budget Categories</h3>
                  {!categories.length && <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">No categories yet. Add categories to organize this budget{expandedBudget.category_wise ? " and set individual limits" : ""}.</p>}
                  {categories.map((category) => {
                    const categoryTransactions = linked.filter((transaction) => transaction.budget_category_id === category.id)
                    const categorySpent = netSpent(categoryTransactions)
                    const categoryLimit = Number(category.allocated_amount) || 0
                    return <article key={category.id} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-center justify-between gap-4">
                        <span className="min-w-0 flex-1"><span className="font-semibold">{category.name}</span><span className="mt-1 flex flex-wrap gap-x-1 text-sm text-muted-foreground">{category.allocated_amount == null ? <>Spent <CurrencyAmount value={categorySpent} /></> : <>Allocated <CurrencyAmount value={categoryLimit} /> · Spent <CurrencyAmount value={categorySpent} /> · Remaining <CurrencyAmount value={categoryLimit - categorySpent} /></>}</span></span>
                        {expandedBudget.category_wise && categoryLimit > 0 && <BudgetDonut spent={categorySpent} budget={categoryLimit} size={58} />}
                      </div>
                      <details className="budget-category-transactions mt-3"><summary className="text-xs font-medium text-muted-foreground">Transactions ({categoryTransactions.length})</summary><div className="mt-2">{categoryTransactions.length ? categoryTransactions.map((transaction) => <div key={transaction.id} className="flex items-center justify-between gap-3 border-t border-border py-2 text-xs"><span>{new Date(transaction.date).toLocaleDateString()} · {transaction.details || transaction.category}</span><span className="flex items-center gap-2"><b className="text-destructive">−<CurrencyAmount value={transaction.amount} /></b><Button type="button" size="icon-sm" variant="ghost" onClick={() => setExpenseDeleteTarget(transaction)} aria-label="Delete budget expense" className="text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /></Button></span></div>) : <p className="border-t border-border py-2 text-xs text-muted-foreground">No expenses assigned to this category yet.</p>}</div></details>
                    </article>
                  })}
                </section>

                <section className="min-w-0 space-y-2">
                  <h3 className="text-lg font-bold">Budget Expenses</h3>
                  {linked.length ? linked.map((transaction) => <div key={transaction.id} className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm"><span className="min-w-0"><span className="block truncate font-medium">{transaction.details || transaction.category || "Uncategorized"}</span><span className="text-xs text-muted-foreground">{new Date(transaction.date).toLocaleDateString()} · {categories.find((category) => category.id === transaction.budget_category_id)?.name || "Unallocated"} · {transaction.payment_method}</span></span><span className="flex items-center gap-2"><b className="text-destructive">−<CurrencyAmount value={transaction.amount} /></b><Button type="button" size="icon-sm" variant="ghost" onClick={() => setExpenseDeleteTarget(transaction)} aria-label="Delete budget expense" className="text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /></Button></span></div>) : <p className="text-sm text-muted-foreground">No expenses have been added to this budget yet.</p>}
                </section>
              </div>
            </Dialog.Content>
          })()}
        </Dialog.Portal>
      </Dialog.Root>

      <AlertDialog.Root open={Boolean(expenseDeleteTarget)} onOpenChange={(open) => { if (!open && !deletingId) setExpenseDeleteTarget(null) }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-110 bg-black/60 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-111 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl outline-none">
            <AlertDialog.Title className="text-lg font-bold">Delete this budget expense?</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm text-muted-foreground">{expenseDeleteTarget ? <>Delete <CurrencyAmount value={expenseDeleteTarget.amount} /> from this budget? The transaction will be removed from your transaction history too.</> : "This transaction will be permanently deleted."}</AlertDialog.Description>
            <div className="mt-6 flex justify-end gap-2"><AlertDialog.Cancel asChild><Button type="button" variant="outline" disabled={Boolean(deletingId)}>Cancel</Button></AlertDialog.Cancel><Button type="button" variant="destructive" disabled={!expenseDeleteTarget || deletingId === expenseDeleteTarget?.id} onClick={() => expenseDeleteTarget && deleteBudgetExpense(expenseDeleteTarget)}>{deletingId === expenseDeleteTarget?.id ? "Deleting…" : "Delete Expense"}</Button></div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  )
}
