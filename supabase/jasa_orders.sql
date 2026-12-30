-- RapiKarya / Muhammad Maulana Ibrahimmovic — order & admin backend
-- Tables are private; all access goes through security-definer RPCs.
create table if not exists public.jasa_orders (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  nama text not null,
  whatsapp text not null,
  layanan text not null,
  paket text not null default '',
  brief text not null,
  deadline date,
  budget integer,
  status text not null default 'Baru',
  harga integer,
  catatan text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jasa_orders_created_idx on public.jasa_orders(created_at desc);
alter table public.jasa_orders enable row level security;
revoke all on table public.jasa_orders from anon, authenticated;
grant all on table public.jasa_orders to service_role;

create or replace function public._jasa_pin_ok(p_pin text) returns boolean
language sql immutable security definer set search_path=public,pg_temp as $$
  select md5(coalesce(p_pin,'')) = '2c744dbd44f98ba5f8a2f10fdafec9b0';
$$;
revoke all on function public._jasa_pin_ok(text) from public, anon, authenticated;

create or replace function public.jasa_create_order(
  p_nama text,
  p_whatsapp text,
  p_layanan text,
  p_paket text,
  p_brief text,
  p_deadline text,
  p_budget integer
) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare
  v_kode text;
  v_id uuid;
  v_created timestamptz;
  v_deadline date;
  v_try integer := 0;
  v_wa text;
begin
  p_nama := btrim(coalesce(p_nama,''));
  v_wa := regexp_replace(coalesce(p_whatsapp,''), '[^0-9+]', '', 'g');
  p_layanan := btrim(coalesce(p_layanan,''));
  p_paket := btrim(coalesce(p_paket,''));
  p_brief := btrim(coalesce(p_brief,''));

  if length(p_nama) < 2 or length(p_nama) > 80 then
    raise exception 'Nama minimal 2 karakter dan maksimal 80 karakter.';
  end if;
  if length(regexp_replace(v_wa,'[^0-9]','','g')) < 9 or length(v_wa) > 20 then
    raise exception 'Nomor WhatsApp tidak valid.';
  end if;
  if p_layanan = '' or length(p_layanan) > 80 then
    raise exception 'Layanan tidak valid.';
  end if;
  if length(p_brief) < 5 or length(p_brief) > 1500 then
    raise exception 'Brief minimal 5 karakter dan maksimal 1500 karakter.';
  end if;
  if p_budget is not null and (p_budget < 0 or p_budget > 100000000) then
    raise exception 'Budget tidak valid.';
  end if;
  if coalesce(p_deadline,'') <> '' then
    begin
      v_deadline := p_deadline::date;
    exception when others then
      raise exception 'Tanggal deadline tidak valid.';
    end;
  else
    v_deadline := null;
  end if;

  loop
    v_kode := 'MJ' || to_char(now(),'YYMMDD') || upper(substr(md5(random()::text || clock_timestamp()::text || v_try::text),1,4));
    begin
      insert into public.jasa_orders(nama, whatsapp, layanan, paket, brief, deadline, budget, kode)
      values (p_nama, v_wa, p_layanan, p_paket, p_brief, v_deadline, p_budget, v_kode)
      returning id, created_at into v_id, v_created;
      exit;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 8 then raise exception 'Gagal membuat kode pesanan. Coba lagi.'; end if;
    end;
  end loop;

  return jsonb_build_object('kode', v_kode, 'status', 'Baru', 'created_at', v_created);
end;
$$;

create or replace function public.jasa_track_order(p_kode text) returns jsonb
language sql security definer set search_path=public,pg_temp as $$
  select (to_jsonb(x) - 'whatsapp' - 'id' - 'brief')
  from (
    select * from public.jasa_orders
    where kode = upper(btrim(coalesce(p_kode,'')))
    limit 1
  ) x;
$$;

create or replace function public.jasa_admin_orders(p_pin text) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_result jsonb;
begin
  if not public._jasa_pin_ok(p_pin) then
    raise exception 'PIN admin salah.';
  end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb)
  into v_result
  from public.jasa_orders x;
  return v_result;
end;
$$;

create or replace function public.jasa_admin_update(
  p_pin text,
  p_kode text,
  p_status text,
  p_harga integer,
  p_catatan text
) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_result jsonb;
begin
  if not public._jasa_pin_ok(p_pin) then
    raise exception 'PIN admin salah.';
  end if;
  p_kode := upper(btrim(coalesce(p_kode,'')));
  p_status := btrim(coalesce(p_status,''));
  p_catatan := btrim(coalesce(p_catatan,''));
  if p_status not in ('Baru','Menunggu DP','Dikerjakan','Revisi','Selesai','Dibatalkan') then
    raise exception 'Status tidak valid.';
  end if;
  if p_harga is not null and p_harga < 0 then
    raise exception 'Harga tidak valid.';
  end if;
  if length(p_catatan) > 1000 then
    raise exception 'Catatan maksimal 1000 karakter.';
  end if;
  update public.jasa_orders
  set status = p_status, harga = p_harga, catatan = p_catatan, updated_at = now()
  where kode = p_kode
  returning to_jsonb(jasa_orders) into v_result;
  if v_result is null then raise exception 'Pesanan tidak ditemukan.'; end if;
  return v_result;
end;
$$;

revoke all on function public.jasa_create_order(text,text,text,text,text,text,integer) from public;
revoke all on function public.jasa_track_order(text) from public;
revoke all on function public.jasa_admin_orders(text) from public;
revoke all on function public.jasa_admin_update(text,text,text,integer,text) from public;
grant execute on function public.jasa_create_order(text,text,text,text,text,text,integer) to anon, authenticated;
grant execute on function public.jasa_track_order(text) to anon, authenticated;
grant execute on function public.jasa_admin_orders(text) to anon, authenticated;
grant execute on function public.jasa_admin_update(text,text,text,integer,text) to anon, authenticated;
notify pgrst, 'reload schema';
