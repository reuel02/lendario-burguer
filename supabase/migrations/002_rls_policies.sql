-- Lendário Burger — Etapa 1: Row Level Security (RLS)

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.option_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.option_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_option_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_item_options ENABLE ROW LEVEL SECURITY;

-- Função auxiliar para verificar membro ativo da equipe autenticada
CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_profiles sp
    WHERE sp.user_id = auth.uid()
      AND sp.is_active = TRUE
  );
$$;

-- Leitura pública apenas do cardápio ativo
DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active products" ON public.products;
CREATE POLICY "Public read active products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active option groups" ON public.option_groups;
CREATE POLICY "Public read active option groups"
  ON public.option_groups FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active option items" ON public.option_items;
CREATE POLICY "Public read active option items"
  ON public.option_items FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read product option links" ON public.product_option_groups;
CREATE POLICY "Public read product option links"
  ON public.product_option_groups FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Staff profiles: cada membro vê apenas o próprio perfil
DROP POLICY IF EXISTS "Staff reads own profile" ON public.staff_profiles;
CREATE POLICY "Staff reads own profile"
  ON public.staff_profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Pedidos: acesso exclusivo à equipe autenticada e ativa (zero acesso para anon)
DROP POLICY IF EXISTS "Staff read orders" ON public.orders;
CREATE POLICY "Staff read orders"
  ON public.orders FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Staff update order status" ON public.orders;
CREATE POLICY "Staff update order status"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_active_staff())
  WITH CHECK (public.is_active_staff());

DROP POLICY IF EXISTS "Staff read order items" ON public.order_items;
CREATE POLICY "Staff read order items"
  ON public.order_items FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Staff read order item options" ON public.order_item_options;
CREATE POLICY "Staff read order item options"
  ON public.order_item_options FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

-- Somente service_role (backend Next.js) pode executar a criação atômica de pedidos
REVOKE ALL ON FUNCTION public.create_order_atomic(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_atomic(JSONB) TO service_role;
