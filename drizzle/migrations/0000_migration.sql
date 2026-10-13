CREATE TABLE public.readings (
  id bigserial PRIMARY KEY,
  device_id text NOT NULL,
  hr real, spo2 real, temp real, pressure real,
  steps integer, finger_on boolean NOT NULL DEFAULT false,
  wifi_rssi integer, uptime_s integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX readings_created_idx ON public.readings(created_at DESC);
CREATE TABLE public.events (
  id bigserial PRIMARY KEY,
  device_id text NOT NULL,
  type text NOT NULL,
  hr real, spo2 real, temp real, steps integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX events_created_idx ON public.events(created_at DESC);
GRANT SELECT ON public.readings, public.events TO anon, authenticated;
GRANT ALL ON public.readings, public.events TO service_role;
GRANT USAGE ON SEQUENCE public.readings_id_seq, public.events_id_seq TO service_role;
ALTER TABLE public.readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read readings" ON public.readings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public read events" ON public.events FOR SELECT TO anon, authenticated USING (true);
CREATE OR REPLACE FUNCTION public.prune_old_readings() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF random() < 0.01 THEN
    DELETE FROM public.readings WHERE created_at < now() - interval '7 days';
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER prune_readings AFTER INSERT ON public.readings FOR EACH STATEMENT EXECUTE FUNCTION public.prune_old_readings();
ALTER PUBLICATION supabase_realtime ADD TABLE public.readings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
INSERT INTO public.readings (device_id,hr,spo2,temp,pressure,steps,finger_on,wifi_rssi,uptime_s,created_at)
SELECT 'wearable-01', 72+round((sin(g/5.0)*8+random()*4)::numeric,0), 97+round(random()::numeric*2,0), 31.2+round((random()*0.6)::numeric,1), 1008+round((random()*2)::numeric,1), 1200+g*3, true, -58, 3600+g*10, now() - (g||' minutes')::interval
FROM generate_series(1,120) g;
INSERT INTO public.events (device_id,type,hr,spo2,temp,steps,created_at) VALUES
('wearable-01','FALL',94,96,31.4,1290,now()-interval '95 minutes'),
('wearable-01','FALL_CANCELLED',88,97,31.4,1290,now()-interval '94 minutes');