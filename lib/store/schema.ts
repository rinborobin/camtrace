/** SQLite schema, applied (idempotently) every time the store opens. Plain SQL so it ports to Postgres later. */
export const SCHEMA = `
create table if not exists enrollments (
  person_id   text primary key,
  enrolled_at text not null
);

create table if not exists simulated_checks (
  id         text primary key,
  person_id  text not null,
  data       text not null, -- JSON Verification (CamTrace's own demo data, not a CamDX record)
  created_at text not null
);
create index if not exists simulated_checks_person on simulated_checks(person_id);
`;

export const SCHEMA_V2 = `
create table if not exists alerts (
  id          text primary key,
  person_id   text not null,
  key         text not null,
  rule        text not null,
  level       text not null,
  title       text not null,
  detail      text not null,
  record_type text not null,
  record_id   text not null,
  created_at  text not null,
  response    text,
  case_id     text,
  unique (person_id, key)
);
create index if not exists alerts_person on alerts(person_id, created_at);

create table if not exists disputes (
  case_id        text primary key,
  person_id      text not null,
  alert_id       text not null unique,
  record_type    text not null,
  record_id      text not null,
  requester_name text,
  reason         text,
  routed_to      text not null, -- JSON Institution[]
  status         text not null,
  created_at     text not null,
  history        text not null  -- JSON
);
create index if not exists disputes_person on disputes(person_id);

create table if not exists signal_checks (
  id             integer primary key autoincrement,
  institution    text not null,
  id_number_hash text not null, -- SHA-256; the raw ID number is never stored
  status         text not null,
  checked_at     text not null
);
`;
