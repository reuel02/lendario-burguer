-- Lendário Burger — Etapa 1: Schema inicial (Catálogo, Pedidos imutáveis e Equipe)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Categorias do cardápio
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  subtitle TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Produtos do cardápio
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category_id TEXT NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Grupos de complementos / acompanhamentos
CREATE TABLE IF NOT EXISTS public.option_groups (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  selection_type TEXT NOT NULL CHECK (selection_type IN ('SINGLE', 'MULTIPLE')),
  min_selections INTEGER NOT NULL DEFAULT 0 CHECK (min_selections >= 0),
  max_selections INTEGER NOT NULL DEFAULT 1 CHECK (max_selections >= min_selections),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Itens de complemento / acompanhamento
CREATE TABLE IF NOT EXISTS public.option_items (
  id TEXT PRIMARY KEY,
  option_group_id TEXT NOT NULL REFERENCES public.option_groups(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  price_cents INTEGER NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Associação produto <-> grupos aplicáveis
CREATE TABLE IF NOT EXISTS public.product_option_groups (
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  option_group_id TEXT NOT NULL REFERENCES public.option_groups(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, option_group_id)
);

-- 6. Perfis da equipe autorizada para o Kanban
CREATE TABLE IF NOT EXISTS public.staff_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'STAFF' CHECK (role IN ('STAFF', 'ADMIN')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Pedidos (preparado com origem para Etapa 2, inicialmente 'Cardápio próprio')
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number INTEGER GENERATED ALWAYS AS IDENTITY UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL DEFAULT 'Cardápio próprio',
  order_type TEXT NOT NULL CHECK (order_type IN ('DINE_IN', 'DELIVERY')),
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'PREPARING', 'FINISHED')),
  customer_name TEXT NOT NULL,
  table_number TEXT,
  customer_phone TEXT,
  delivery_address TEXT,
  payment_method TEXT CHECK (payment_method IN ('PIX', 'CASH', 'CARD_ON_DELIVERY')),
  subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  preparing_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  CONSTRAINT orders_type_fields_check CHECK (
    (
      order_type = 'DINE_IN'
      AND table_number IS NOT NULL
      AND length(trim(table_number)) > 0
      AND customer_phone IS NULL
      AND delivery_address IS NULL
      AND payment_method IS NULL
    )
    OR
    (
      order_type = 'DELIVERY'
      AND table_number IS NULL
      AND customer_phone IS NOT NULL
      AND length(trim(customer_phone)) > 0
      AND delivery_address IS NOT NULL
      AND length(trim(delivery_address)) > 0
      AND payment_method IS NOT NULL
    )
  )
);

-- 8. Itens do pedido com snapshot imutável
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
  product_name_snapshot TEXT NOT NULL,
  unit_price_cents_snapshot INTEGER NOT NULL CHECK (unit_price_cents_snapshot >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Complementos do item com snapshot imutável
CREATE TABLE IF NOT EXISTS public.order_item_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
  option_item_id TEXT REFERENCES public.option_items(id) ON DELETE SET NULL,
  option_group_name_snapshot TEXT NOT NULL,
  option_item_name_snapshot TEXT NOT NULL,
  option_price_cents_snapshot INTEGER NOT NULL DEFAULT 0 CHECK (option_price_cents_snapshot >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para leitura rápida no cardápio e no Kanban
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_option_items_group ON public.option_items (option_group_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON public.orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_number ON public.orders (order_number DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_item_options_item ON public.order_item_options (order_item_id);

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Função atômica de criação de pedido com deduplicação por idempotency_key
CREATE OR REPLACE FUNCTION public.create_order_atomic(p_order JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_idempotency_key TEXT;
  v_existing_id UUID;
  v_order_id UUID;
  v_deduplicated BOOLEAN := FALSE;
  v_item JSONB;
  v_opt JSONB;
  v_order_item_id UUID;
  v_result JSONB;
BEGIN
  v_idempotency_key := p_order->>'idempotencyKey';
  IF v_idempotency_key IS NULL OR length(trim(v_idempotency_key)) < 8 THEN
    RAISE EXCEPTION 'idempotencyKey inválido';
  END IF;

  -- Lock transacional para evitar condição de corrida em cliques duplos simultâneos
  PERFORM pg_advisory_xact_lock(hashtext(v_idempotency_key));

  SELECT id INTO v_existing_id
  FROM public.orders
  WHERE idempotency_key = v_idempotency_key
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    v_order_id := v_existing_id;
    v_deduplicated := TRUE;
  ELSE
    INSERT INTO public.orders (
      idempotency_key,
      source,
      order_type,
      status,
      customer_name,
      table_number,
      customer_phone,
      delivery_address,
      payment_method,
      subtotal_cents,
      total_cents
    )
    VALUES (
      v_idempotency_key,
      COALESCE(NULLIF(p_order->>'source', ''), 'Cardápio próprio'),
      p_order->>'orderType',
      'NEW',
      p_order->>'customerName',
      NULLIF(p_order->>'tableNumber', ''),
      NULLIF(p_order->>'customerPhone', ''),
      NULLIF(p_order->>'deliveryAddress', ''),
      NULLIF(p_order->>'paymentMethod', ''),
      (p_order->>'subtotalCents')::INTEGER,
      (p_order->>'totalCents')::INTEGER
    )
    RETURNING id INTO v_order_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_order->'items')
    LOOP
      INSERT INTO public.order_items (
        order_id,
        product_id,
        product_name_snapshot,
        unit_price_cents_snapshot,
        quantity,
        line_total_cents
      )
      VALUES (
        v_order_id,
        NULLIF(v_item->>'productId', ''),
        v_item->>'productNameSnapshot',
        (v_item->>'unitPriceCentsSnapshot')::INTEGER,
        (v_item->>'quantity')::INTEGER,
        (v_item->>'lineTotalCents')::INTEGER
      )
      RETURNING id INTO v_order_item_id;

      IF jsonb_typeof(v_item->'options') = 'array' THEN
        FOR v_opt IN SELECT * FROM jsonb_array_elements(v_item->'options')
        LOOP
          INSERT INTO public.order_item_options (
            order_item_id,
            option_item_id,
            option_group_name_snapshot,
            option_item_name_snapshot,
            option_price_cents_snapshot
          )
          VALUES (
            v_order_item_id,
            NULLIF(v_opt->>'optionItemId', ''),
            v_opt->>'optionGroupNameSnapshot',
            v_opt->>'optionItemNameSnapshot',
            (v_opt->>'optionPriceCentsSnapshot')::INTEGER
          );
        END LOOP;
      END IF;
    END LOOP;
  END IF;

  SELECT jsonb_build_object(
    'deduplicated', v_deduplicated,
    'order', jsonb_build_object(
      'id', o.id,
      'orderNumber', o.order_number,
      'idempotencyKey', o.idempotency_key,
      'source', o.source,
      'orderType', o.order_type,
      'status', o.status,
      'customerName', o.customer_name,
      'tableNumber', o.table_number,
      'customerPhone', o.customer_phone,
      'deliveryAddress', o.delivery_address,
      'paymentMethod', o.payment_method,
      'subtotalCents', o.subtotal_cents,
      'totalCents', o.total_cents,
      'createdAt', o.created_at,
      'updatedAt', o.updated_at,
      'preparingAt', o.preparing_at,
      'finishedAt', o.finished_at,
      'items', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', oi.id,
            'productId', oi.product_id,
            'productNameSnapshot', oi.product_name_snapshot,
            'unitPriceCentsSnapshot', oi.unit_price_cents_snapshot,
            'quantity', oi.quantity,
            'lineTotalCents', oi.line_total_cents,
            'options', COALESCE((
              SELECT jsonb_agg(
                jsonb_build_object(
                  'id', oio.id,
                  'optionItemId', oio.option_item_id,
                  'optionGroupNameSnapshot', oio.option_group_name_snapshot,
                  'optionItemNameSnapshot', oio.option_item_name_snapshot,
                  'optionPriceCentsSnapshot', oio.option_price_cents_snapshot
                )
                ORDER BY oio.created_at ASC
              )
              FROM public.order_item_options oio
              WHERE oio.order_item_id = oi.id
            ), '[]'::jsonb)
          )
          ORDER BY oi.created_at ASC
        )
        FROM public.order_items oi
        WHERE oi.order_id = o.id
      ), '[]'::jsonb)
    )
  )
  INTO v_result
  FROM public.orders o
  WHERE o.id = v_order_id;

  RETURN v_result;
END;
$$;
