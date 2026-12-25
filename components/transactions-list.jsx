"use client"

import { useState } from "react"
import * as AlertDialog from "@radix-ui/react-alert-dialog"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, X } from "lucide-react"
import CurrencyAmount from "@/components/currency-amount"

export default function TransactionsList({ transactions, onDelete }) {
  const [searchQuery, setSearchQuery] = useState("")
  const [visibleCount, setVisibleCount] = useState(5)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState("")
  const [deleting, setDeleting] = useState(false)
  const supabase = createClient()

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError("")
    const { error } = await supabase.from("transactions").delete().eq("id", deleteTarget.id)

    if (error) {
      setDeleteError(error.message)
    } else {
      setDeleteTarget(null)
      onDelete()
    }
    setDeleting(false)
  }

  function formatDate(dateString) {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  // Filter transactions based on search query
  const filteredTransactions = transactions.filter((t) => {
    if (!searchQuery.trim()) return true
    
    const query = searchQuery.toLowerCase().trim()
    const category = (t.category || "").toLowerCase()
    const details = (t.details || "").toLowerCase()
    const type = t.type === "income" || t.type === "earnings" ? "earnings" : "expense"
    const paymentMethod = (t.payment_method || "").toLowerCase()
    const amount = t.amount.toString()
    
    return (
      category.includes(query) ||
      details.includes(query) ||
      type.includes(query) ||
      paymentMethod.includes(query) ||
      amount.includes(query)
    )
  })

  // Get visible transactions based on visibleCount
  const visibleTransactions = filteredTransactions.slice(0, visibleCount)
  const hasMore = filteredTransactions.length > visibleCount

  function handleShowMore() {
    setVisibleCount((prev) => prev + 5)
  }

  function clearSearch() {
    setSearchQuery("")
    setVisibleCount(5)
  }

  if (transactions.length === 0) {
    return (
      <Card className="glass-card">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No transactions yet. Add your first one!</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
    <Card className="glass-card transactions-card">
      <CardHeader>
        <div className="flex flex-col gap-3">
          <CardTitle className="text-xl font-bold text-foreground sm:text-2xl">Recent Transactions</CardTitle>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by category, details, amount..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setVisibleCount(5) // Reset visible count when searching
              }}
              className="h-11 rounded-lg border-border bg-background pl-10 pr-10 text-foreground placeholder:text-muted-foreground"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {searchQuery && (
            <p className="text-sm text-muted-foreground">
              Found {filteredTransactions.length} result{filteredTransactions.length !== 1 ? "s" : ""} for "{searchQuery}"
            </p>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {filteredTransactions.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-muted-foreground">No transactions match your search.</p>
          </div>
        ) : (
          <>
            {visibleTransactions.map((transaction) => (
              <div
                key={transaction.id}
                className="transaction-row flex items-center justify-between gap-4 rounded-[10px] border border-border bg-background/50 p-4"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        transaction.type === "income" || transaction.type === "earnings"
                          ? "bg-green-500/20 text-green-400"
                          : "bg-red-500/20 text-red-400"
                      }`}
                    >
                      {transaction.type === "income" || transaction.type === "earnings" ? "earnings" : "expense"}
                    </span>
                    <span className="rounded-full border border-border px-2 py-1 text-xs capitalize text-muted-foreground">{transaction.payment_method}</span>
                  </div>
                  <div className="font-semibold capitalize text-foreground">
                    {transaction.category}
                    {transaction.details && (
                      <span className="text-muted-foreground font-normal text-sm"> • {transaction.details}</span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{formatDate(transaction.date)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div
                    className={`text-xl font-bold ${transaction.type === "income" || transaction.type === "earnings" ? "text-green-400" : "text-red-400"}`}
                  >
                    <CurrencyAmount value={transaction.amount} sign={transaction.type === "income" || transaction.type === "earnings" ? "+" : "−"} />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { setDeleteError(""); setDeleteTarget(transaction) }}
                    className="h-8 px-2 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
            
            {/* Show More Button */}
            {hasMore && (
              <Button
                variant="outline"
                onClick={handleShowMore}
                className="w-full mt-4 border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground bg-transparent"
              >
                Show More ({filteredTransactions.length - visibleCount} remaining)
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
    <AlertDialog.Root open={Boolean(deleteTarget)} onOpenChange={(open) => { if (!open && !deleting) { setDeleteTarget(null); setDeleteError("") } }}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-110 bg-black/60 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-111 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <AlertDialog.Title className="text-lg font-bold">Delete transaction?</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
            {deleteTarget ? <>Delete <strong className="font-semibold text-foreground">{deleteTarget.category || "this transaction"}</strong> for <strong className="font-semibold text-foreground"><CurrencyAmount value={deleteTarget.amount} /></strong>? This action cannot be undone.</> : "This transaction will be permanently deleted."}
          </AlertDialog.Description>
          {deleteError && <p role="alert" className="mt-3 text-sm text-destructive">{deleteError}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button type="button" variant="outline" disabled={deleting}>Cancel</Button>
            </AlertDialog.Cancel>
            <Button type="button" variant="destructive" onClick={handleDelete} disabled={!deleteTarget || deleting}>
              {deleting ? "Deleting…" : "Delete Transaction"}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
    </>
  )
}
