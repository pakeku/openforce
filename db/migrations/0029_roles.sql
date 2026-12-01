create table roles (
    organization_id uuid not null references organizations (id),
    name text not null,
    label text not null,
    created_at timestamptz not null default now(),
    primary key (organization_id, name),
    constraint role_name_ok check (name ~ '^[a-z][a-z0-9_]*$'),
    constraint role_not_reserved check (name not in ('owner', 'member', 'service'))
);

alter table memberships drop constraint membership_role_ok;

alter table memberships add constraint membership_role_ok check (role ~ '^[a-z][a-z0-9_]*$');
