"use client"

import { useState } from "react"
import * as Popover from "@radix-ui/react-popover"
import { DayPicker } from "react-day-picker"
import { format, isValid, parseISO } from "date-fns"
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

const calendarStart = new Date(new Date().getFullYear() - 100, 0, 1)
const calendarEnd = new Date(new Date().getFullYear() + 20, 11, 31)

function CalendarDropdown({ options, className, components: _components, classNames: _classNames, ...selectProps }) {
  return (
    <select {...selectProps} className={`xpense-calendar-select ${className || ""}`}>
      {options?.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

export default function DatePicker({ value, onChange, placeholder = "Choose a date", ariaLabel }) {
  const selected = value ? parseISO(value) : undefined
  const validSelected = selected && isValid(selected) ? selected : undefined
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(validSelected || new Date())

  function selectDate(date) {
    if (!date) return
    onChange(format(date, "yyyy-MM-dd"))
    setMonth(date)
    setOpen(false)
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={ariaLabel || placeholder}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="h-10 w-full justify-between rounded-lg border-input bg-background px-3 text-left font-normal text-foreground hover:bg-secondary"
        >
          <span className={validSelected ? "text-foreground" : "text-muted-foreground"}>
            {validSelected ? format(validSelected, "MMM d, yyyy") : placeholder}
          </span>
          <CalendarDays aria-hidden="true" className="h-5 w-5 text-primary" />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-100 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg outline-none"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <DayPicker
            mode="single"
            month={month}
            onMonthChange={setMonth}
            selected={validSelected}
            onSelect={selectDate}
            captionLayout="dropdown"
            navLayout="after"
            startMonth={calendarStart}
            endMonth={calendarEnd}
            showOutsideDays
            className="xpense-calendar"
            classNames={{
              months: "flex",
              month: "space-y-4",
              month_caption: "relative flex h-10 min-w-0 items-center justify-start pr-20",
              caption_label: "sr-only",
              dropdowns: "flex min-w-0 items-center justify-start gap-2",
              dropdown: "h-8 rounded-md border border-border bg-background px-2 text-sm text-foreground outline-none hover:border-primary focus:border-primary focus:ring-2 focus:ring-ring/30",
              months_dropdown: "max-w-32",
              years_dropdown: "max-w-24",
              nav: "absolute right-0 top-0 flex items-center gap-1",
              button_previous: "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground transition-colors hover:border-primary hover:bg-primary/15 hover:text-primary",
              button_next: "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground transition-colors hover:border-primary hover:bg-primary/15 hover:text-primary",
              month_grid: "w-full border-collapse",
              weekdays: "flex",
              weekday: "w-9 rounded-md text-center text-xs font-medium text-muted-foreground",
              weeks: "mt-2 flex flex-col gap-1",
              week: "flex w-full",
              day: "relative h-9 w-9 p-0 text-center text-sm",
              day_button: "h-9 w-9 rounded-md p-0 font-normal text-foreground transition-colors hover:bg-primary/15 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              today: "font-bold text-primary",
              selected: "[&>button]:bg-primary [&>button]:font-semibold [&>button]:text-primary-foreground [&>button]:hover:bg-accent [&>button]:hover:text-accent-foreground",
              outside: "text-muted-foreground opacity-50",
              disabled: "text-muted-foreground opacity-40",
              hidden: "invisible",
            }}
            components={{
              Dropdown: CalendarDropdown,
              Chevron: ({ orientation, className }) => orientation === "left"
                ? <ChevronLeft className={className || "h-4 w-4"} />
                : <ChevronRight className={className || "h-4 w-4"} />,
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
