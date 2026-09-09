create table if not exists public.file_records (
  id text primary key,
  blob_url text not null,
  blob_pathname text not null,
  file_name text not null,
  file_size bigint not null,
  mime_type text not null,
  uploaded_at timestamptz not null,
  expires_at timestamptz null,
  extraction_code_hash text null,
  extraction_code_salt text null,
  deleted_at timestamptz null
);

create index if not exists idx_file_records_uploaded_at on public.file_records (uploaded_at desc);
create index if not exists idx_file_records_deleted_at on public.file_records (deleted_at);
create index if not exists idx_file_records_expires_at on public.file_records (expires_at);

create table if not exists public.text_records (
  id text primary key,
  content text not null,
  char_count bigint not null,
  uploaded_at timestamptz not null,
  expires_at timestamptz null,
  extraction_code_hash text null,
  extraction_code_salt text null,
  deleted_at timestamptz null
);

create index if not exists idx_text_records_uploaded_at on public.text_records (uploaded_at desc);
create index if not exists idx_text_records_deleted_at on public.text_records (deleted_at);
create index if not exists idx_text_records_expires_at on public.text_records (expires_at);
