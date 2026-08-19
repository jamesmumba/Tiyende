insert into public.cities (id, name, country, latitude, longitude)
values ('11111111-1111-1111-1111-111111111111', 'Lusaka', 'Zambia', -15.4167, 28.2869)
on conflict do nothing;

insert into public.operators (id, name, contact_phone, verified) values
('22222222-2222-2222-2222-222222222222', 'Copperbelt Express', '+260970000001', true),
('33333333-3333-3333-3333-333333333333', 'Southern Coach', '+260970000002', true)
on conflict do nothing;

insert into public.routes (id, city_id, name, short_name, origin, destination, transport_type, fare_note) values
('lusaka-kabwata-001', '11111111-1111-1111-1111-111111111111', 'Town Centre to Kabwata', 'KBT-1', 'Kulima Tower', 'Kabwata Market', 'minibus', 'Pay on board. Cash and mobile money commonly accepted.'),
('lusaka-manda-002', '11111111-1111-1111-1111-111111111111', 'CBD to Manda Hill', 'MH-2', 'City Market', 'Manda Hill', 'city_bus', 'Pay on board. Ask conductor for current fare.'),
('lusaka-chilenje-003', '11111111-1111-1111-1111-111111111111', 'Town Centre to Chilenje', 'CHL-3', 'Lusaka CBD', 'Chilenje', 'minibus', 'Pay on board. Cash recommended during peak periods.')
on conflict do nothing;

insert into public.stops (id, city_id, name, latitude, longitude, zone) values
('kulima', '11111111-1111-1111-1111-111111111111', 'Kulima Tower', -15.4167, 28.2869, 'CBD'),
('civic', '11111111-1111-1111-1111-111111111111', 'Civic Centre', -15.4216, 28.2928, 'CBD'),
('kabwata', '11111111-1111-1111-1111-111111111111', 'Kabwata Market', -15.4372, 28.3018, 'Kabwata'),
('city-market', '11111111-1111-1111-1111-111111111111', 'City Market', -15.4141, 28.2837, 'CBD'),
('arcades', '11111111-1111-1111-1111-111111111111', 'Arcades', -15.3927, 28.3138, 'Great East Road'),
('manda', '11111111-1111-1111-1111-111111111111', 'Manda Hill', -15.3948, 28.3078, 'Great East Road'),
('cbd', '11111111-1111-1111-1111-111111111111', 'Lusaka CBD', -15.4160, 28.2820, 'CBD'),
('longacres', '11111111-1111-1111-1111-111111111111', 'Longacres', -15.4230, 28.3130, 'Longacres'),
('chilenje', '11111111-1111-1111-1111-111111111111', 'Chilenje Market', -15.4540, 28.3260, 'Chilenje')
on conflict do nothing;

insert into public.route_stops (route_id, stop_id, stop_order) values
('lusaka-kabwata-001', 'kulima', 1), ('lusaka-kabwata-001', 'civic', 2), ('lusaka-kabwata-001', 'kabwata', 3),
('lusaka-manda-002', 'city-market', 1), ('lusaka-manda-002', 'arcades', 2), ('lusaka-manda-002', 'manda', 3),
('lusaka-chilenje-003', 'cbd', 1), ('lusaka-chilenje-003', 'longacres', 2), ('lusaka-chilenje-003', 'chilenje', 3)
on conflict do nothing;

insert into public.vehicles (id, operator_id, route_id, plate_number, capacity) values
('KBT-1-01', null, 'lusaka-kabwata-001', 'ALB 1001', 18),
('MH-2-01', null, 'lusaka-manda-002', 'ALB 2001', 32),
('CHL-3-01', null, 'lusaka-chilenje-003', 'ALB 3001', 18)
on conflict do nothing;

insert into public.trips (id, operator_id, origin, destination, departure_time, arrival_time, duration_minutes, fare, amenities, seats_available, seat_class) values
('trip-lsk-ndola-0700', '22222222-2222-2222-2222-222222222222', 'Lusaka', 'Ndola', now() + interval '1 day 7 hours', now() + interval '1 day 13 hours', 360, 280, array['AC','USB','Reclining seats'], 18, 'standard'),
('trip-lsk-lstone-0830', '33333333-3333-3333-3333-333333333333', 'Lusaka', 'Livingstone', now() + interval '1 day 8 hours 30 minutes', now() + interval '1 day 15 hours 30 minutes', 420, 330, array['AC','Refreshment stop'], 9, 'executive')
on conflict do nothing;
