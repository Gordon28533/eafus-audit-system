insert into public.centres (code, name) values ('KUM','Kumasi'),('TEM','Tema'),('TAK','Takoradi'),('HO','Head Office') on conflict (code) do nothing;
