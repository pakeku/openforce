alter table roles drop constraint role_not_reserved;

alter table roles add constraint role_not_reserved check (name not in ('owner', 'member', 'service', 'admin'));
