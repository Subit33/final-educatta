--
-- PostgreSQL database dump
--

\restrict zRsq2Dj03jxRn7LlDSYcOb9XGNIkvaA1Ir0wgLle3dPlfOcJq65TJsDTWNyVuaT

-- Dumped from database version 15.16 (Homebrew)
-- Dumped by pg_dump version 15.16 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.permissions (id, key, name, description, module, is_active, created_at, updated_at) FROM stdin;
1	*	All Permissions	Wildcard permission for full access	system	t	2026-03-24 19:25:53.354061	2026-05-29 18:59:03.462375
2	admin.access	Admin Access	Access admin area	admin	t	2026-03-24 19:25:53.354491	2026-05-29 18:59:03.527682
3	users.read	View Users	View user list and role assignments	users	t	2026-03-24 19:25:53.35473	2026-05-29 18:59:03.528162
4	users.create	Create Users	Create users from admin portal	users	t	2026-03-24 19:25:53.354947	2026-05-29 18:59:03.528582
5	users.assign_roles	Assign Roles	Assign and update user roles	users	t	2026-03-24 19:25:53.355146	2026-05-29 18:59:03.528961
6	roles.read	View Roles	View available RBAC roles	roles	t	2026-03-24 19:25:53.355502	2026-05-29 18:59:03.529325
7	permissions.read	View Permissions	View permission catalog	permissions	t	2026-03-24 19:25:53.355676	2026-05-29 18:59:03.529663
8	branches.read	View Branches	View branch directory	branches	t	2026-03-24 19:25:53.355848	2026-05-29 18:59:03.530064
9	branches.create	Create Branches	Create branches	branches	t	2026-03-24 19:25:53.35604	2026-05-29 18:59:03.530389
10	teacher.portal.access	Teacher Portal Access	Access teacher portal	teacher	t	2026-03-24 19:25:53.356203	2026-05-29 18:59:03.530714
11	student.portal.access	Student Portal Access	Access student portal	student	t	2026-03-24 19:25:53.356374	2026-05-29 18:59:03.531022
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.roles (id, key, name, description, is_system, is_active, created_at, updated_at) FROM stdin;
1	super_admin	Super Admin	Full platform access	t	t	2026-03-24 19:25:53.351588	2026-05-29 18:59:03.269245
2	admin	Admin	Administrative access	t	t	2026-03-24 19:25:53.353245	2026-05-29 18:59:03.461293
3	branch_manager	Branch Manager	Branch scoped administrative access	t	t	2026-03-24 19:25:53.353493	2026-05-29 18:59:03.461675
4	teacher	Teacher	Teacher portal access	t	t	2026-03-24 19:25:53.353688	2026-05-29 18:59:03.461946
5	student	Student	Student portal access	t	t	2026-03-24 19:25:53.353874	2026-05-29 18:59:03.462163
\.


--
-- Data for Name: role_permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.role_permissions (role_id, permission_id, created_at) FROM stdin;
1	1	2026-03-24 19:25:53.356608
2	2	2026-03-24 19:25:53.357958
2	3	2026-03-24 19:25:53.357958
2	4	2026-03-24 19:25:53.357958
2	5	2026-03-24 19:25:53.357958
2	6	2026-03-24 19:25:53.357958
2	7	2026-03-24 19:25:53.357958
2	8	2026-03-24 19:25:53.357958
2	9	2026-03-24 19:25:53.357958
3	2	2026-03-24 19:25:53.358332
3	3	2026-03-24 19:25:53.358332
3	5	2026-03-24 19:25:53.358332
3	6	2026-03-24 19:25:53.358332
3	7	2026-03-24 19:25:53.358332
3	8	2026-03-24 19:25:53.358332
4	10	2026-03-24 19:25:53.358584
5	11	2026-03-24 19:25:53.358786
\.


--
-- Name: permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.permissions_id_seq', 1375, true);


--
-- Name: roles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.roles_id_seq', 625, true);


--
-- PostgreSQL database dump complete
--

\unrestrict zRsq2Dj03jxRn7LlDSYcOb9XGNIkvaA1Ir0wgLle3dPlfOcJq65TJsDTWNyVuaT

