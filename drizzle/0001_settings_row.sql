-- Die einzige Einstellungs-Zeile direkt anlegen.
insert into "settings" ("id") values (1) on conflict do nothing;
