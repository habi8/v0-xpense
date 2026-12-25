-- Budget planning, user-managed categories, and transaction associations.
-- Transactions remain intact when a budget/category is deleted: references are nulled.
CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount > 0),
  description TEXT,
  period TEXT NOT NULL DEFAULT 'monthly' CHECK (period IN ('weekly', 'monthly', 'yearly', 'custom')),
  start_date DATE,
  end_date DATE,
  category_wise BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT budgets_date_order CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date),
  CONSTRAINT budgets_id_user_unique UNIQUE (id, user_id)
);

-- Upgrade budgets tables created by an earlier/partial version of this migration.
ALTER TABLE public.budgets
  ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS period TEXT NOT NULL DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE,
  ADD COLUMN IF NOT EXISTS category_wise BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Period is retained only for compatibility with older rows; the UI no longer selects it.
ALTER TABLE public.budgets ALTER COLUMN period SET DEFAULT 'monthly';

-- Older deployments used amount_enc (TEXT). Preserve it, but copy plain numeric
-- values into the canonical total_amount field consumed by the application.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'budgets' AND column_name = 'amount_enc'
  ) THEN
    EXECUTE $migrate$
      UPDATE public.budgets
      SET total_amount = trim(amount_enc)::NUMERIC(12, 2)
      WHERE total_amount IS NULL
        AND trim(amount_enc) ~ '^[0-9]+([.][0-9]{1,2})?$'
    $migrate$;
  END IF;
END $$;

-- New application writes use total_amount. Keep the legacy column and its data,
-- but stop requiring it for new rows after the canonical value is populated.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'budgets'
      AND column_name = 'amount_enc' AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.budgets ALTER COLUMN amount_enc DROP NOT NULL;
  END IF;
END $$;

-- Must exist before budget_categories and transactions add composite FKs.
-- CREATE TABLE IF NOT EXISTS does not add constraints to an existing table.
CREATE UNIQUE INDEX IF NOT EXISTS budgets_id_user_fk_idx
  ON public.budgets(id, user_id);

CREATE TABLE IF NOT EXISTS public.budget_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id UUID NOT NULL,
  user_id UUID NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  allocated_amount NUMERIC(12, 2) CHECK (allocated_amount IS NULL OR allocated_amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT budget_categories_budget_user_fk
    FOREIGN KEY (budget_id, user_id) REFERENCES public.budgets(id, user_id) ON DELETE CASCADE,
  CONSTRAINT budget_categories_id_budget_unique UNIQUE (id, budget_id)
);

-- Ensure composite category references work even if this table pre-existed.
CREATE UNIQUE INDEX IF NOT EXISTS budget_categories_id_budget_fk_idx
  ON public.budget_categories(id, budget_id);

DO $$ BEGIN
  ALTER TABLE public.budget_categories
    ADD CONSTRAINT budget_categories_budget_user_fk
    FOREIGN KEY (budget_id, user_id) REFERENCES public.budgets(id, user_id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS budget_id UUID,
  ADD COLUMN IF NOT EXISTS budget_category_id UUID,
  ADD COLUMN IF NOT EXISTS is_budget_expense BOOLEAN NOT NULL DEFAULT FALSE;

-- Preserve dataset separation for budget expenses already associated with a budget.
UPDATE public.transactions
SET is_budget_expense = TRUE
WHERE budget_id IS NOT NULL AND is_budget_expense = FALSE;

-- Payment methods used by budget expense entry; retain existing values.
ALTER TABLE public.transactions
  DROP CONSTRAINT IF EXISTS transactions_payment_method_check;
ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_payment_method_check
  CHECK (payment_method IN ('cash', 'bkash', 'card', 'bank', 'mobile_banking', 'mobile banking', 'mobile', 'credit_card', 'debit_card'));

DO $$ BEGIN
  ALTER TABLE public.transactions
    ADD CONSTRAINT transactions_budget_user_fk
    FOREIGN KEY (budget_id, user_id) REFERENCES public.budgets(id, user_id) ON DELETE SET NULL (budget_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE public.transactions
    ADD CONSTRAINT transactions_budget_category_fk
    FOREIGN KEY (budget_category_id, budget_id)
    REFERENCES public.budget_categories(id, budget_id) ON DELETE SET NULL (budget_category_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_budgets_user_id ON public.budgets(user_id);
CREATE INDEX IF NOT EXISTS idx_budget_categories_budget_id ON public.budget_categories(budget_id);
CREATE INDEX IF NOT EXISTS idx_transactions_budget_id ON public.transactions(budget_id);
CREATE INDEX IF NOT EXISTS idx_transactions_budget_category_id ON public.transactions(budget_category_id);

ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own budgets" ON public.budgets;
CREATE POLICY "Users manage their own budgets"
  ON public.budgets FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage their own budget categories" ON public.budget_categories;
CREATE POLICY "Users manage their own budget categories"
  ON public.budget_categories FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.budgets
      WHERE budgets.id = budget_categories.budget_id
        AND budgets.user_id = auth.uid()
    )
  );

-- Make newly added columns immediately visible to Supabase's PostgREST API.
NOTIFY pgrst, 'reload schema';
