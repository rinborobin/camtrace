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
