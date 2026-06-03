--
-- PostgreSQL database dump
--

-- Dumped from database version 17.1
-- Dumped by pg_dump version 17.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: activity_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activity_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid,
    action character varying(100) NOT NULL,
    entity_type character varying(50),
    entity_id uuid,
    details jsonb,
    ip_address character varying(45),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: email_verification_otps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_verification_otps (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    otp_hash character varying(255) NOT NULL,
    purpose character varying(30) DEFAULT 'registration'::character varying NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    used_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT email_verification_otps_purpose_check CHECK (((purpose)::text = ANY ((ARRAY['registration'::character varying, 'password_reset'::character varying])::text[])))
);


--
-- Name: fire_extinguishers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fire_extinguishers (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    serial_number character varying(100) NOT NULL,
    location character varying(255) NOT NULL,
    type character varying(30) NOT NULL,
    size character varying(10) NOT NULL,
    installation_date date NOT NULL,
    expiry_date date NOT NULL,
    status character varying(30) DEFAULT 'ACTIVE'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fire_extinguishers_size_check CHECK (((size)::text = ANY ((ARRAY['1.5_LB'::character varying, '5_LB'::character varying, '9_LB'::character varying, '12_LB'::character varying])::text[]))),
    CONSTRAINT fire_extinguishers_status_check CHECK (((status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'EXPIRED'::character varying, 'MAINTENANCE'::character varying, 'DECOMMISSIONED'::character varying])::text[]))),
    CONSTRAINT fire_extinguishers_type_check CHECK (((type)::text = ANY ((ARRAY['WATER'::character varying, 'CO2'::character varying, 'FOAM'::character varying, 'DRY_CHEMICAL'::character varying])::text[])))
);


--
-- Name: inspections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inspections (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    extinguisher_id uuid NOT NULL,
    scheduled_date date NOT NULL,
    scheduled_time time without time zone NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    inspector_id uuid,
    requested_by uuid,
    notes text,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    issue_report text,
    CONSTRAINT inspections_status_check CHECK (((status)::text = ANY ((ARRAY['REQUESTED'::character varying, 'ASSIGNED'::character varying, 'IN_PROGRESS'::character varying, 'COMPLETED'::character varying, 'OVERDUE'::character varying, 'CANCELLED'::character varying])::text[])))
);


--
-- Name: maintenance_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.maintenance_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    extinguisher_id uuid NOT NULL,
    inspector_id uuid NOT NULL,
    action_taken character varying(500) NOT NULL,
    maintenance_date date NOT NULL,
    issues_identified text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    type character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    read boolean DEFAULT false NOT NULL,
    related_entity_type character varying(50),
    related_entity_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: password_reset_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_reset_tokens (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    token_hash character varying(255) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    used_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refresh_tokens (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    token_hash character varying(255) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(20) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    account_status character varying(30) DEFAULT 'ACTIVE'::character varying NOT NULL,
    CONSTRAINT users_account_status_check CHECK (((account_status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'PENDING_VERIFICATION'::character varying])::text[]))),
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['ADMIN'::character varying, 'INSPECTOR'::character varying, 'USER'::character varying])::text[])))
);


--
-- Data for Name: activity_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.activity_logs (id, user_id, action, entity_type, entity_id, details, ip_address, created_at) FROM stdin;
3848139d-9027-4307-b63d-d097bc04fd5b	347f0e32-4262-4ad5-8b59-8fb6ae865606	INSPECTOR_REGISTERED	user	cfe3eb58-bc12-4b6d-a8ef-ec46218ca32c	{"email": "jessy@gmail.com"}	::1	2026-06-03 11:16:15.479453+01
8779d2c1-c44d-4970-8918-8518e2623bee	347f0e32-4262-4ad5-8b59-8fb6ae865606	USER_LOGIN	\N	\N	{"email": "admin@tzw.ltd"}	::1	2026-06-03 11:17:25.893953+01
cd88e00d-ad09-4840-9fc9-f662a15633c3	21b56b18-65e4-4c93-bd0a-f975696635e1	USER_REGISTERED	user	21b56b18-65e4-4c93-bd0a-f975696635e1	{"email": "newuser4.test@example.com"}	::1	2026-06-03 11:43:39.864178+01
d7ee8b4b-13fb-45d7-823a-5ab6e5ed6676	21b56b18-65e4-4c93-bd0a-f975696635e1	EMAIL_VERIFIED	user	21b56b18-65e4-4c93-bd0a-f975696635e1	\N	::1	2026-06-03 11:44:02.432709+01
f6ca415c-12f5-4298-87c1-410e16944563	f00264f6-89bd-4e62-9f4e-433fc845cda0	USER_REGISTERED	user	f00264f6-89bd-4e62-9f4e-433fc845cda0	{"email": "jessyneige@gmail.com"}	::1	2026-06-03 11:47:42.928465+01
e849a213-f216-4870-a665-5ea93601e61f	f00264f6-89bd-4e62-9f4e-433fc845cda0	EMAIL_VERIFIED	user	f00264f6-89bd-4e62-9f4e-433fc845cda0	\N	::1	2026-06-03 11:48:08.590711+01
3e347f9c-da58-4e22-878c-2ac5464f722c	f00264f6-89bd-4e62-9f4e-433fc845cda0	USER_LOGIN	\N	\N	{"email": "jessyneige@gmail.com"}	::1	2026-06-03 11:48:41.37859+01
8f6efa2d-79eb-4efd-804f-48bc9481dd80	f00264f6-89bd-4e62-9f4e-433fc845cda0	INSPECTION_REQUESTED	inspection	09b6e7d3-818b-4213-9837-65016050f73c	{"serialNumber": "FE-2026-002"}	::1	2026-06-03 11:52:26.689419+01
cec079c8-62b7-43c5-931d-0179a8fe7a06	b82154c0-a992-43cf-be00-15fed756432f	USER_REGISTERED	user	b82154c0-a992-43cf-be00-15fed756432f	{"email": "belyseniyodushima@gmail.com"}	::1	2026-06-03 12:13:29.797945+01
30ea2e22-90dc-4701-b18d-8108c6894112	347f0e32-4262-4ad5-8b59-8fb6ae865606	USER_LOGIN	\N	\N	{"email": "admin@tzw.ltd"}	::1	2026-06-03 12:30:00.311042+01
\.


--
-- Data for Name: email_verification_otps; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.email_verification_otps (id, user_id, otp_hash, purpose, expires_at, used_at, created_at) FROM stdin;
513209ca-da39-4cb6-89c8-2b2f8f893bb1	18c8bf6c-c367-47cf-ac09-4c02cb9d3330	$2b$10$OXqF8qjyRK9h2xWYHxc8yO1ew9mGcVEoRjYtjMR4Wu3krXgAOhDvy	registration	2026-06-03 11:33:59.717+01	\N	2026-06-03 11:18:59.721849+01
beabbb7d-1a32-469e-84ee-27d88276931a	21b56b18-65e4-4c93-bd0a-f975696635e1	$2b$10$GYQJrHB2NQDARfS3hEjypeG02Bp1aiRPyAtvGjT4c8FBL6viOBTa.	registration	2026-06-03 11:58:39.859+01	2026-06-03 11:44:02.430614+01	2026-06-03 11:43:39.862396+01
33c39bd6-22af-467d-a2d0-a574a4c21c05	f00264f6-89bd-4e62-9f4e-433fc845cda0	$2b$10$Y2MIGPxxi6yik/pfg6i/g.by.BmPrGBjDPuqFxtQFxabqmh4xQMV.	registration	2026-06-03 12:02:42.919+01	2026-06-03 11:48:08.581101+01	2026-06-03 11:47:42.925594+01
fa66078e-f65a-4a7c-9cdc-56065340b23e	b82154c0-a992-43cf-be00-15fed756432f	$2b$10$SBXTbM/P4y3DntHrIfFfRemX4ZsFv9PqgxhQL4eknCNbJJ3lAoBca	registration	2026-06-03 12:28:29.779+01	\N	2026-06-03 12:13:29.787993+01
f5fc64c8-6754-45e2-a973-26d35e9d54e1	b82154c0-a992-43cf-be00-15fed756432f	$2b$10$EMNlBxeJ.t/uXqpkC2rXLezrXOJyddAuWdY96zxo8xTPp9D/mTT8e	password_reset	2026-06-03 12:29:54.814+01	2026-06-03 12:17:07.156965+01	2026-06-03 12:14:54.821726+01
35a8c56e-9e80-4b11-b9f0-a12da69ad97b	b82154c0-a992-43cf-be00-15fed756432f	$2b$10$Y1UnBIdPOiDSnEY3ChlJkO4plw4NSdQfD1P2Gzp1/RGiXaithVbPm	password_reset	2026-06-03 12:32:07.155+01	2026-06-03 12:26:24.103032+01	2026-06-03 12:17:07.166903+01
64dd0c16-1eae-4ba5-bf96-d6a620a6dab9	b82154c0-a992-43cf-be00-15fed756432f	$2b$10$KV1TTyRg.o6FfBQD3fp8LOeuVegqzS2RzCOq7gSpuZTTwngOX1YAm	password_reset	2026-06-03 12:41:24.102+01	\N	2026-06-03 12:26:24.118126+01
\.


--
-- Data for Name: fire_extinguishers; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.fire_extinguishers (id, serial_number, location, type, size, installation_date, expiry_date, status, created_at, updated_at) FROM stdin;
42cebf54-19b2-4194-982a-022da33e2c10	FE-2026-001	Main Reception	CO2	5_LB	2026-06-01	2028-06-01	ACTIVE	2026-06-03 09:49:33.468839+01	2026-06-03 09:49:33.468839+01
a7590865-76b6-452a-8045-c378f6e3ab95	FE-2026-002	Server Room	CO2	9_LB	2025-03-15	2027-03-15	ACTIVE	2026-06-03 09:51:40.639076+01	2026-06-03 09:51:40.639076+01
\.


--
-- Data for Name: inspections; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inspections (id, extinguisher_id, scheduled_date, scheduled_time, status, inspector_id, requested_by, notes, completed_at, created_at, updated_at, issue_report) FROM stdin;
09b6e7d3-818b-4213-9837-65016050f73c	a7590865-76b6-452a-8045-c378f6e3ab95	2026-06-03	12:01:00	OVERDUE	\N	f00264f6-89bd-4e62-9f4e-433fc845cda0	\N	\N	2026-06-03 11:52:26.682109+01	2026-06-03 12:30:00.655298+01	the fire extinguisher in the server doesnt work
\.


--
-- Data for Name: maintenance_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.maintenance_logs (id, extinguisher_id, inspector_id, action_taken, maintenance_date, issues_identified, notes, created_at) FROM stdin;
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, user_id, type, title, message, read, related_entity_type, related_entity_id, created_at) FROM stdin;
\.


--
-- Data for Name: password_reset_tokens; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at) FROM stdin;
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.refresh_tokens (id, user_id, token_hash, expires_at, revoked_at, created_at) FROM stdin;
02516ecf-bd7e-4b9e-9223-c1e9d194b778	347f0e32-4262-4ad5-8b59-8fb6ae865606	18f3ca9bcdd5ed8d2eb2e0d24f6202e9d870b88a6fb9d1817512af3098a9a117	2026-06-10 09:03:15.273+01	\N	2026-06-03 09:03:15.274693+01
14feeb18-01ea-46bf-9588-f54aec4859d8	347f0e32-4262-4ad5-8b59-8fb6ae865606	f8908462dbdbc890604b5169349566af6b20bcbb6c17dadbcabf6f5500c47e07	2026-06-10 09:10:45.805+01	\N	2026-06-03 09:10:45.805975+01
27a36402-8969-4c33-a3f1-17b4ed0c5b73	347f0e32-4262-4ad5-8b59-8fb6ae865606	484d2757e6a80ba2c8ef0bf72ab737f57707794ebfff3db155ec20d55d9cfa3e	2026-06-10 09:12:04.103+01	\N	2026-06-03 09:12:04.104417+01
cc523e1b-4e8f-47de-8241-915623e73a8c	347f0e32-4262-4ad5-8b59-8fb6ae865606	0543f0d1090f5c6b99f43336f71479220a78c4b3cd850049e4580b204f3cfb43	2026-06-10 09:24:52.945+01	\N	2026-06-03 09:24:52.945811+01
9bfe1a50-d797-467f-ba74-d8db33557b4a	347f0e32-4262-4ad5-8b59-8fb6ae865606	ade934cfb490747a73d05f396fa0714ed8dfebf81a587205046a9e1cda8e476b	2026-06-10 09:31:41.519+01	\N	2026-06-03 09:31:41.520263+01
ec5c75ec-25b0-4905-a689-8aed02d3b01b	a7642015-ede2-40f3-8de4-17824e8506b8	2243c74b7c538b4218dc0cd308ab84cdb30103bc2aa9dbbc52d466a4e53167f1	2026-06-10 10:05:06.92+01	\N	2026-06-03 10:05:06.92124+01
14c06173-904b-45cc-b8a2-6d795f14e9e3	92a3b0e1-db05-46f0-a389-5231ff6559c2	6823ba54cb1a6b145b1824f154360a723b32b577f5a7f63f4188198d9cfb6c16	2026-06-10 10:09:09.635+01	\N	2026-06-03 10:09:09.635639+01
50e3d65e-ad11-42e9-8f40-4b03c8536355	347f0e32-4262-4ad5-8b59-8fb6ae865606	ca365288fe1b8f876c5a0e3714d02ad4b1f2353143e89ac281a83a6d65e5c6fa	2026-06-10 09:43:20.702+01	2026-06-03 10:21:44.1495+01	2026-06-03 09:43:20.703132+01
066cb9c5-5b80-48a0-a4e8-b21b0ca48df5	347f0e32-4262-4ad5-8b59-8fb6ae865606	7ab8aed370beeb670051cc8005d4c90bf0f4873d7d9fbbd44f11426a15857120	2026-06-10 10:22:53.636+01	2026-06-03 11:16:36.268471+01	2026-06-03 10:22:53.637029+01
d66cfb36-6967-4f0f-afe0-55c7e6769f03	347f0e32-4262-4ad5-8b59-8fb6ae865606	e10861d79d8ac3474c839156f80e416a772a2d879a0e0eee4800b7429ffbef7e	2026-06-10 11:17:25.875+01	2026-06-03 11:18:15.721975+01	2026-06-03 11:17:25.876487+01
76b51d03-7327-4c11-8200-242ef3100292	f00264f6-89bd-4e62-9f4e-433fc845cda0	46a19222409c69a8eb3be36410ae1c758dfee10bb3ce00904577e6c1c904fa4e	2026-06-10 11:48:41.365+01	2026-06-03 11:53:09.964917+01	2026-06-03 11:48:41.366653+01
a4cbe03c-bb3a-44c5-af19-b84adde9c7e9	347f0e32-4262-4ad5-8b59-8fb6ae865606	5021dc55f83c427b665c677c538f56e231d6097d77beae2c68580ac89a35f5fa	2026-06-10 12:29:59.874+01	\N	2026-06-03 12:29:59.876384+01
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, first_name, last_name, email, password_hash, role, created_at, updated_at, account_status) FROM stdin;
347f0e32-4262-4ad5-8b59-8fb6ae865606	System	Administrator	admin@tzw.ltd	$2b$12$Tybh99jhaZAH/Zai1r9lweIGui0brFciKvR1c/Mn4dLvuXqQWXT2G	ADMIN	2026-06-03 08:55:15.470368+01	2026-06-03 08:55:15.470368+01	ACTIVE
3a11c1c6-b873-44a6-931a-b24c9a4aeb11	Jane	Inspector	inspector@tzw.ltd	$2b$12$Tybh99jhaZAH/Zai1r9lweIGui0brFciKvR1c/Mn4dLvuXqQWXT2G	INSPECTOR	2026-06-03 08:55:15.470368+01	2026-06-03 08:55:15.470368+01	ACTIVE
c93b1932-3e7b-40a6-81ad-f022ffeddab0	John	User	user@tzw.ltd	$2b$12$Tybh99jhaZAH/Zai1r9lweIGui0brFciKvR1c/Mn4dLvuXqQWXT2G	USER	2026-06-03 08:55:15.470368+01	2026-06-03 08:55:15.470368+01	ACTIVE
4e10fb49-bc49-4cb6-b04e-4253b8d7eeec	Alice	Uwase	alice@example.com	$2b$12$L1gjMbtx.4JEFiwyCopPQ.a9t4YIIqX4Nlt.Wh3vfBP94vLD2j3l6	USER	2026-06-03 09:08:06.747734+01	2026-06-03 09:08:06.747734+01	ACTIVE
d3d1337e-f027-4d6f-9d84-ebf3d13d0d18	Kevine	Uwaseneza	kevine@example.com	$2b$12$Xaq.s/GOcN9GNQRwaXjyjuBcEO9bhrdJxtu04mcRB3XBczloao3rO	USER	2026-06-03 09:14:43.764696+01	2026-06-03 09:14:43.764696+01	ACTIVE
a7642015-ede2-40f3-8de4-17824e8506b8	ange	kevine	angekevine@gmail.com	$2b$12$zUUU4ivWgy.5QuRl6XuN/euZuoegB4o38PsiHdeFLVBFAobAeF/K2	USER	2026-06-03 10:05:06.639772+01	2026-06-03 10:05:06.639772+01	ACTIVE
92a3b0e1-db05-46f0-a389-5231ff6559c2	belyse	niyo	belyse@gmail.com	$2b$12$z5JAXrWRYTH13Zuc5VoYgOx61j0QoNI9qqCWsTDGgFp.KjyYbNkya	USER	2026-06-03 10:09:09.420283+01	2026-06-03 10:09:09.420283+01	ACTIVE
cfe3eb58-bc12-4b6d-a8ef-ec46218ca32c	jessica	muhire	jessy@gmail.com	$2b$12$YGmE86sezBaePEBFbzSRsuSxo80hrSy9wT2XHLquS6Uw554UDpeLq	INSPECTOR	2026-06-03 11:16:15.459716+01	2026-06-03 11:16:15.459716+01	ACTIVE
18c8bf6c-c367-47cf-ac09-4c02cb9d3330	cynthia	marie	cyntia@gmail.com	$2b$12$7S2MnklMi9WMDtJc0SW4FOMdXiFlDkW/YBEe0Nf8/8u5pBLTQDCqW	USER	2026-06-03 11:18:59.651038+01	2026-06-03 11:18:59.651038+01	PENDING_VERIFICATION
21b56b18-65e4-4c93-bd0a-f975696635e1	Test	User	newuser4.test@example.com	$2b$12$RntQTO.sJ0Ekm9rRpv9UoeeLEeT7OicSd.BpmK3PqEXYj2bSdG6eO	USER	2026-06-03 11:43:39.801455+01	2026-06-03 11:44:02.431988+01	ACTIVE
f00264f6-89bd-4e62-9f4e-433fc845cda0	neige	jessy	jessyneige@gmail.com	$2b$12$TR3QOMh7tha5F.oHI1oiI.ANBb17q8hDv//IHSQNaOaOypePw1f/u	USER	2026-06-03 11:47:42.816592+01	2026-06-03 11:48:08.589996+01	ACTIVE
b82154c0-a992-43cf-be00-15fed756432f	darly	lene	belyseniyodushima@gmail.com	$2b$12$Je57QCrcHW4PpVf5AhyDM.NEqw1lSDcwJ3PBtSsbu5hcILe01tBUa	USER	2026-06-03 12:13:29.691071+01	2026-06-03 12:13:29.691071+01	PENDING_VERIFICATION
\.


--
-- Name: activity_logs activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_pkey PRIMARY KEY (id);


--
-- Name: email_verification_otps email_verification_otps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_verification_otps
    ADD CONSTRAINT email_verification_otps_pkey PRIMARY KEY (id);


--
-- Name: fire_extinguishers fire_extinguishers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fire_extinguishers
    ADD CONSTRAINT fire_extinguishers_pkey PRIMARY KEY (id);


--
-- Name: fire_extinguishers fire_extinguishers_serial_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fire_extinguishers
    ADD CONSTRAINT fire_extinguishers_serial_number_key UNIQUE (serial_number);


--
-- Name: inspections inspections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inspections
    ADD CONSTRAINT inspections_pkey PRIMARY KEY (id);


--
-- Name: maintenance_logs maintenance_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maintenance_logs
    ADD CONSTRAINT maintenance_logs_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_token_hash_key UNIQUE (token_hash);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_activity_logs_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activity_logs_created ON public.activity_logs USING btree (created_at DESC);


--
-- Name: idx_activity_logs_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activity_logs_user ON public.activity_logs USING btree (user_id);


--
-- Name: idx_email_otp_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_email_otp_user ON public.email_verification_otps USING btree (user_id);


--
-- Name: idx_extinguishers_expiry; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_extinguishers_expiry ON public.fire_extinguishers USING btree (expiry_date);


--
-- Name: idx_extinguishers_serial; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_extinguishers_serial ON public.fire_extinguishers USING btree (serial_number);


--
-- Name: idx_extinguishers_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_extinguishers_status ON public.fire_extinguishers USING btree (status);


--
-- Name: idx_inspections_extinguisher; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_inspections_extinguisher ON public.inspections USING btree (extinguisher_id);


--
-- Name: idx_inspections_scheduled; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_inspections_scheduled ON public.inspections USING btree (scheduled_date);


--
-- Name: idx_inspections_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_inspections_status ON public.inspections USING btree (status);


--
-- Name: idx_maintenance_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_maintenance_date ON public.maintenance_logs USING btree (maintenance_date);


--
-- Name: idx_maintenance_extinguisher; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_maintenance_extinguisher ON public.maintenance_logs USING btree (extinguisher_id);


--
-- Name: idx_notifications_read; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_read ON public.notifications USING btree (user_id, read);


--
-- Name: idx_notifications_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user ON public.notifications USING btree (user_id);


--
-- Name: idx_password_reset_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_password_reset_user ON public.password_reset_tokens USING btree (user_id);


--
-- Name: idx_refresh_tokens_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_refresh_tokens_user ON public.refresh_tokens USING btree (user_id);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_role ON public.users USING btree (role);


--
-- Name: activity_logs activity_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: email_verification_otps email_verification_otps_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_verification_otps
    ADD CONSTRAINT email_verification_otps_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: inspections inspections_extinguisher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inspections
    ADD CONSTRAINT inspections_extinguisher_id_fkey FOREIGN KEY (extinguisher_id) REFERENCES public.fire_extinguishers(id) ON DELETE CASCADE;


--
-- Name: inspections inspections_inspector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inspections
    ADD CONSTRAINT inspections_inspector_id_fkey FOREIGN KEY (inspector_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: inspections inspections_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inspections
    ADD CONSTRAINT inspections_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: maintenance_logs maintenance_logs_extinguisher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maintenance_logs
    ADD CONSTRAINT maintenance_logs_extinguisher_id_fkey FOREIGN KEY (extinguisher_id) REFERENCES public.fire_extinguishers(id) ON DELETE CASCADE;


--
-- Name: maintenance_logs maintenance_logs_inspector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maintenance_logs
    ADD CONSTRAINT maintenance_logs_inspector_id_fkey FOREIGN KEY (inspector_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: password_reset_tokens password_reset_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: refresh_tokens refresh_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

