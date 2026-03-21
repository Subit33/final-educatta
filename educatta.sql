

--
-- PostgreSQL database cluster dump
--

-- Started on 2026-02-25 14:09:00

\restrict z3FzetTTkEKjnQ0557SKrMEGlranSwBno14CAPJd1eqfKKVdpH3HJ0sR8daBcXG

SET default_transaction_read_only = off;

SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

--
-- Roles
--

CREATE ROLE postgres;
ALTER ROLE postgres WITH SUPERUSER INHERIT CREATEROLE CREATEDB LOGIN REPLICATION BYPASSRLS PASSWORD 'SCRAM-SHA-256$4096:nx5WcZ43XtZO3tiuOO5raw==$T2D2lCxuOQdFxFBf8pxa/JWX1VJ/YqQiygfVBipD6hQ=:8UYn2wldMaQGkeBcFtbkK1+HLhPhVxLB+rYyEFIcVVU=';

--
-- User Configurations
--








\unrestrict z3FzetTTkEKjnQ0557SKrMEGlranSwBno14CAPJd1eqfKKVdpH3HJ0sR8daBcXG

--
-- Databases
--

--
-- Database "template1" dump
--

\connect template1

--
-- PostgreSQL database dump
--

\restrict TAWYfp9cDOClon27hQXFIhif7gp5X3tqKOcIuXiMWadypwwzCc7xP7vTOcPwaRr

-- Dumped from database version 18.0
-- Dumped by pg_dump version 18.0

-- Started on 2026-02-25 14:09:00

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

-- Completed on 2026-02-25 14:09:00

--
-- PostgreSQL database dump complete
--

\unrestrict TAWYfp9cDOClon27hQXFIhif7gp5X3tqKOcIuXiMWadypwwzCc7xP7vTOcPwaRr

--
-- Database "educatta_db" dump
--

--
-- PostgreSQL database dump
--

\restrict BYD9dGjeCEhpMjYagryj1tn7uAHDl5xdO8HX5zLxypkcj5W8RA9Pr29AlIE2tV3

-- Dumped from database version 18.0
-- Dumped by pg_dump version 18.0

-- Started on 2026-02-25 14:09:00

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
-- TOC entry 5885 (class 1262 OID 19782)
-- Name: educatta_db; Type: DATABASE; Schema: -; Owner: postgres
--

CREATE DATABASE educatta_db WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'en_US.UTF-8';


ALTER DATABASE educatta_db OWNER TO postgres;

\unrestrict BYD9dGjeCEhpMjYagryj1tn7uAHDl5xdO8HX5zLxypkcj5W8RA9Pr29AlIE2tV3
\connect educatta_db
\restrict BYD9dGjeCEhpMjYagryj1tn7uAHDl5xdO8HX5zLxypkcj5W8RA9Pr29AlIE2tV3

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
-- TOC entry 300 (class 1255 OID 22044)
-- Name: update_student_profile_details_updated_at(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_student_profile_details_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
 $$;


ALTER FUNCTION public.update_student_profile_details_updated_at() OWNER TO postgres;

--
-- TOC entry 299 (class 1255 OID 20933)
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
 $$;


ALTER FUNCTION public.update_updated_at_column() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 248 (class 1259 OID 21435)
-- Name: assignments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.assignments (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_offering_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    instructions text,
    due_date timestamp with time zone,
    total_points integer DEFAULT 100 NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    allow_late_submission boolean DEFAULT false NOT NULL,
    late_submission_penalty numeric(5,2),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.assignments OWNER TO postgres;

--
-- TOC entry 247 (class 1259 OID 21434)
-- Name: assignments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.assignments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.assignments_id_seq OWNER TO postgres;

--
-- TOC entry 5886 (class 0 OID 0)
-- Dependencies: 247
-- Name: assignments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.assignments_id_seq OWNED BY public.assignments.id;


--
-- TOC entry 246 (class 1259 OID 21393)
-- Name: attendance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.attendance (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_offering_id integer NOT NULL,
    student_id integer NOT NULL,
    date date NOT NULL,
    status character varying(20) NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT attendance_status_check CHECK (((status)::text = ANY ((ARRAY['present'::character varying, 'absent'::character varying, 'late'::character varying, 'excused'::character varying])::text[])))
);


ALTER TABLE public.attendance OWNER TO postgres;

--
-- TOC entry 245 (class 1259 OID 21392)
-- Name: attendance_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.attendance_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.attendance_id_seq OWNER TO postgres;

--
-- TOC entry 5887 (class 0 OID 0)
-- Dependencies: 245
-- Name: attendance_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.attendance_id_seq OWNED BY public.attendance.id;


--
-- TOC entry 272 (class 1259 OID 21845)
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id integer,
    action character varying(100) NOT NULL,
    table_name character varying(100) NOT NULL,
    record_id integer NOT NULL,
    old_values jsonb,
    new_values jsonb,
    ip_address inet,
    user_agent text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.audit_logs OWNER TO postgres;

--
-- TOC entry 271 (class 1259 OID 21844)
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.audit_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.audit_logs_id_seq OWNER TO postgres;

--
-- TOC entry 5888 (class 0 OID 0)
-- Dependencies: 271
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.audit_logs_id_seq OWNED BY public.audit_logs.id;


--
-- TOC entry 236 (class 1259 OID 21216)
-- Name: course_offerings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.course_offerings (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id integer NOT NULL,
    teacher_id integer NOT NULL,
    academic_year integer NOT NULL,
    term character varying(20) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    schedule jsonb,
    location character varying(255),
    max_capacity integer DEFAULT 30 NOT NULL,
    current_enrollment integer DEFAULT 0 NOT NULL,
    status character varying(20) DEFAULT 'planned'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    enrollment_code character varying(10),
    campus character varying(100) DEFAULT 'Bentley'::character varying,
    room_number character varying(20),
    CONSTRAINT course_offerings_term_check CHECK (((term)::text = ANY ((ARRAY['term1'::character varying, 'term2'::character varying, 'term3'::character varying, 'term4'::character varying])::text[])))
);


ALTER TABLE public.course_offerings OWNER TO postgres;

--
-- TOC entry 235 (class 1259 OID 21215)
-- Name: course_offerings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.course_offerings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.course_offerings_id_seq OWNER TO postgres;

--
-- TOC entry 5889 (class 0 OID 0)
-- Dependencies: 235
-- Name: course_offerings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.course_offerings_id_seq OWNED BY public.course_offerings.id;


--
-- TOC entry 292 (class 1259 OID 22117)
-- Name: course_schedules; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.course_schedules (
    id integer NOT NULL,
    course_offering_id integer NOT NULL,
    day_of_week character varying(10) NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    room_number character varying(20),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT course_schedules_day_of_week_check CHECK (((day_of_week)::text = ANY ((ARRAY['sunday'::character varying, 'monday'::character varying, 'tuesday'::character varying, 'wednesday'::character varying, 'thursday'::character varying, 'friday'::character varying, 'saturday'::character varying])::text[])))
);


ALTER TABLE public.course_schedules OWNER TO postgres;

--
-- TOC entry 291 (class 1259 OID 22116)
-- Name: course_schedules_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.course_schedules_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.course_schedules_id_seq OWNER TO postgres;

--
-- TOC entry 5890 (class 0 OID 0)
-- Dependencies: 291
-- Name: course_schedules_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.course_schedules_id_seq OWNED BY public.course_schedules.id;


--
-- TOC entry 240 (class 1259 OID 21301)
-- Name: course_sections; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.course_sections (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    order_index integer NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.course_sections OWNER TO postgres;

--
-- TOC entry 239 (class 1259 OID 21300)
-- Name: course_sections_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.course_sections_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.course_sections_id_seq OWNER TO postgres;

--
-- TOC entry 5891 (class 0 OID 0)
-- Dependencies: 239
-- Name: course_sections_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.course_sections_id_seq OWNED BY public.course_sections.id;


--
-- TOC entry 234 (class 1259 OID 21178)
-- Name: courses; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.courses (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    program_id integer,
    department_id integer,
    code character varying(20) NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    credits integer DEFAULT 3 NOT NULL,
    level character varying(20),
    prerequisites text[],
    syllabus_url text,
    status character varying(20) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.courses OWNER TO postgres;

--
-- TOC entry 233 (class 1259 OID 21177)
-- Name: courses_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.courses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.courses_id_seq OWNER TO postgres;

--
-- TOC entry 5892 (class 0 OID 0)
-- Dependencies: 233
-- Name: courses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.courses_id_seq OWNED BY public.courses.id;


--
-- TOC entry 230 (class 1259 OID 21102)
-- Name: departments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.departments (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    institution_id integer NOT NULL,
    name character varying(100) NOT NULL,
    code character varying(20) NOT NULL,
    description text,
    head_id integer,
    status character varying(20) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.departments OWNER TO postgres;

--
-- TOC entry 229 (class 1259 OID 21101)
-- Name: departments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.departments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.departments_id_seq OWNER TO postgres;

--
-- TOC entry 5893 (class 0 OID 0)
-- Dependencies: 229
-- Name: departments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.departments_id_seq OWNED BY public.departments.id;


--
-- TOC entry 238 (class 1259 OID 21265)
-- Name: enrollments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.enrollments (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id integer NOT NULL,
    course_offering_id integer NOT NULL,
    enrollment_date date DEFAULT CURRENT_DATE NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying,
    grade character varying(2),
    grade_points numeric(3,2),
    feedback text,
    certificate_url text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.enrollments OWNER TO postgres;

--
-- TOC entry 237 (class 1259 OID 21264)
-- Name: enrollments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.enrollments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.enrollments_id_seq OWNER TO postgres;

--
-- TOC entry 5894 (class 0 OID 0)
-- Dependencies: 237
-- Name: enrollments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.enrollments_id_seq OWNED BY public.enrollments.id;


--
-- TOC entry 268 (class 1259 OID 21783)
-- Name: forum_replies; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.forum_replies (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    thread_id integer NOT NULL,
    content text NOT NULL,
    created_by integer NOT NULL,
    parent_reply_id integer,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.forum_replies OWNER TO postgres;

--
-- TOC entry 267 (class 1259 OID 21782)
-- Name: forum_replies_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.forum_replies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.forum_replies_id_seq OWNER TO postgres;

--
-- TOC entry 5895 (class 0 OID 0)
-- Dependencies: 267
-- Name: forum_replies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.forum_replies_id_seq OWNED BY public.forum_replies.id;


--
-- TOC entry 266 (class 1259 OID 21744)
-- Name: forum_threads; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.forum_threads (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    forum_id integer NOT NULL,
    title character varying(255) NOT NULL,
    content text NOT NULL,
    created_by integer NOT NULL,
    is_pinned boolean DEFAULT false NOT NULL,
    is_locked boolean DEFAULT false NOT NULL,
    view_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.forum_threads OWNER TO postgres;

--
-- TOC entry 265 (class 1259 OID 21743)
-- Name: forum_threads_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.forum_threads_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.forum_threads_id_seq OWNER TO postgres;

--
-- TOC entry 5896 (class 0 OID 0)
-- Dependencies: 265
-- Name: forum_threads_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.forum_threads_id_seq OWNED BY public.forum_threads.id;


--
-- TOC entry 264 (class 1259 OID 21712)
-- Name: forums; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.forums (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_offering_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    created_by integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.forums OWNER TO postgres;

--
-- TOC entry 263 (class 1259 OID 21711)
-- Name: forums_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.forums_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.forums_id_seq OWNER TO postgres;

--
-- TOC entry 5897 (class 0 OID 0)
-- Dependencies: 263
-- Name: forums_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.forums_id_seq OWNED BY public.forums.id;


--
-- TOC entry 226 (class 1259 OID 21034)
-- Name: high_schools; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.high_schools (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    suburb character varying(100),
    city character varying(100) DEFAULT 'Perth'::character varying,
    state character varying(100) DEFAULT 'Western Australia'::character varying,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.high_schools OWNER TO postgres;

--
-- TOC entry 225 (class 1259 OID 21033)
-- Name: high_schools_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.high_schools_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.high_schools_id_seq OWNER TO postgres;

--
-- TOC entry 5898 (class 0 OID 0)
-- Dependencies: 225
-- Name: high_schools_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.high_schools_id_seq OWNED BY public.high_schools.id;


--
-- TOC entry 228 (class 1259 OID 21078)
-- Name: institutions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.institutions (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    type character varying(50) NOT NULL,
    description text,
    address text,
    city character varying(100),
    state character varying(100),
    country character varying(100) DEFAULT 'United States'::character varying,
    postal_code character varying(20),
    phone character varying(20),
    email character varying(255),
    website character varying(255),
    logo_url text,
    status character varying(20) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT institutions_type_check CHECK (((type)::text = ANY ((ARRAY['school'::character varying, 'college'::character varying, 'university'::character varying, 'training_center'::character varying])::text[])))
);


ALTER TABLE public.institutions OWNER TO postgres;

--
-- TOC entry 227 (class 1259 OID 21077)
-- Name: institutions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.institutions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.institutions_id_seq OWNER TO postgres;

--
-- TOC entry 5899 (class 0 OID 0)
-- Dependencies: 227
-- Name: institutions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.institutions_id_seq OWNED BY public.institutions.id;


--
-- TOC entry 282 (class 1259 OID 21955)
-- Name: interview_slots; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.interview_slots (
    id integer NOT NULL,
    admin_id integer NOT NULL,
    available_date date NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    is_booked boolean DEFAULT false,
    booked_by integer,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.interview_slots OWNER TO postgres;

--
-- TOC entry 281 (class 1259 OID 21954)
-- Name: interview_slots_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.interview_slots_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.interview_slots_id_seq OWNER TO postgres;

--
-- TOC entry 5900 (class 0 OID 0)
-- Dependencies: 281
-- Name: interview_slots_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.interview_slots_id_seq OWNED BY public.interview_slots.id;


--
-- TOC entry 244 (class 1259 OID 21361)
-- Name: lesson_progress; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lesson_progress (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id integer NOT NULL,
    lesson_id integer NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completion_date timestamp with time zone,
    time_spent integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.lesson_progress OWNER TO postgres;

--
-- TOC entry 243 (class 1259 OID 21360)
-- Name: lesson_progress_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lesson_progress_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lesson_progress_id_seq OWNER TO postgres;

--
-- TOC entry 5901 (class 0 OID 0)
-- Dependencies: 243
-- Name: lesson_progress_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lesson_progress_id_seq OWNED BY public.lesson_progress.id;


--
-- TOC entry 242 (class 1259 OID 21330)
-- Name: lessons; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lessons (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    section_id integer NOT NULL,
    title character varying(255) NOT NULL,
    content text,
    video_url text,
    duration integer,
    order_index integer NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    is_preview boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.lessons OWNER TO postgres;

--
-- TOC entry 241 (class 1259 OID 21329)
-- Name: lessons_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lessons_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lessons_id_seq OWNER TO postgres;

--
-- TOC entry 5902 (class 0 OID 0)
-- Dependencies: 241
-- Name: lessons_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lessons_id_seq OWNED BY public.lessons.id;


--
-- TOC entry 262 (class 1259 OID 21674)
-- Name: messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.messages (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    sender_id integer NOT NULL,
    recipient_id integer NOT NULL,
    subject character varying(255),
    content text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    is_deleted_by_sender boolean DEFAULT false NOT NULL,
    is_deleted_by_recipient boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.messages OWNER TO postgres;

--
-- TOC entry 261 (class 1259 OID 21673)
-- Name: messages_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.messages_id_seq OWNER TO postgres;

--
-- TOC entry 5903 (class 0 OID 0)
-- Dependencies: 261
-- Name: messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.messages_id_seq OWNED BY public.messages.id;


--
-- TOC entry 288 (class 1259 OID 22055)
-- Name: milestones; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.milestones (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    order_index integer NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.milestones OWNER TO postgres;

--
-- TOC entry 287 (class 1259 OID 22054)
-- Name: milestones_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.milestones_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.milestones_id_seq OWNER TO postgres;

--
-- TOC entry 5904 (class 0 OID 0)
-- Dependencies: 287
-- Name: milestones_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.milestones_id_seq OWNED BY public.milestones.id;


--
-- TOC entry 260 (class 1259 OID 21644)
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id integer NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    type character varying(50) NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- TOC entry 259 (class 1259 OID 21643)
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notifications_id_seq OWNER TO postgres;

--
-- TOC entry 5905 (class 0 OID 0)
-- Dependencies: 259
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- TOC entry 278 (class 1259 OID 21917)
-- Name: parent_guardian_details; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.parent_guardian_details (
    id integer NOT NULL,
    student_id integer NOT NULL,
    full_name character varying(255) NOT NULL,
    phone_number character varying(20),
    email_address character varying(255),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.parent_guardian_details OWNER TO postgres;

--
-- TOC entry 277 (class 1259 OID 21916)
-- Name: parent_guardian_details_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.parent_guardian_details_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.parent_guardian_details_id_seq OWNER TO postgres;

--
-- TOC entry 5906 (class 0 OID 0)
-- Dependencies: 277
-- Name: parent_guardian_details_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.parent_guardian_details_id_seq OWNED BY public.parent_guardian_details.id;


--
-- TOC entry 232 (class 1259 OID 21140)
-- Name: programs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.programs (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    institution_id integer NOT NULL,
    department_id integer,
    name character varying(255) NOT NULL,
    code character varying(20) NOT NULL,
    type character varying(50) NOT NULL,
    duration_years integer NOT NULL,
    description text,
    status character varying(20) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT programs_type_check CHECK (((type)::text = ANY ((ARRAY['certificate'::character varying, 'diploma'::character varying, 'bachelor'::character varying, 'master'::character varying, 'doctorate'::character varying])::text[])))
);


ALTER TABLE public.programs OWNER TO postgres;

--
-- TOC entry 231 (class 1259 OID 21139)
-- Name: programs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.programs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.programs_id_seq OWNER TO postgres;

--
-- TOC entry 5907 (class 0 OID 0)
-- Dependencies: 231
-- Name: programs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.programs_id_seq OWNED BY public.programs.id;


--
-- TOC entry 256 (class 1259 OID 21572)
-- Name: quiz_attempts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_attempts (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id integer NOT NULL,
    student_id integer NOT NULL,
    attempt_number integer NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone,
    score numeric(5,2),
    max_score numeric(5,2),
    is_completed boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.quiz_attempts OWNER TO postgres;

--
-- TOC entry 255 (class 1259 OID 21571)
-- Name: quiz_attempts_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.quiz_attempts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quiz_attempts_id_seq OWNER TO postgres;

--
-- TOC entry 5908 (class 0 OID 0)
-- Dependencies: 255
-- Name: quiz_attempts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.quiz_attempts_id_seq OWNED BY public.quiz_attempts.id;


--
-- TOC entry 254 (class 1259 OID 21541)
-- Name: quiz_questions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_questions (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id integer NOT NULL,
    question_text text NOT NULL,
    question_type character varying(50) NOT NULL,
    options jsonb,
    correct_answer text,
    points integer DEFAULT 1 NOT NULL,
    order_index integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT quiz_questions_question_type_check CHECK (((question_type)::text = ANY ((ARRAY['multiple_choice'::character varying, 'true_false'::character varying, 'short_answer'::character varying, 'essay'::character varying])::text[])))
);


ALTER TABLE public.quiz_questions OWNER TO postgres;

--
-- TOC entry 253 (class 1259 OID 21540)
-- Name: quiz_questions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.quiz_questions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quiz_questions_id_seq OWNER TO postgres;

--
-- TOC entry 5909 (class 0 OID 0)
-- Dependencies: 253
-- Name: quiz_questions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.quiz_questions_id_seq OWNED BY public.quiz_questions.id;


--
-- TOC entry 258 (class 1259 OID 21605)
-- Name: quiz_responses; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_responses (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    attempt_id integer NOT NULL,
    question_id integer NOT NULL,
    response text,
    is_correct boolean,
    points_earned numeric(5,2),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.quiz_responses OWNER TO postgres;

--
-- TOC entry 257 (class 1259 OID 21604)
-- Name: quiz_responses_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.quiz_responses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quiz_responses_id_seq OWNER TO postgres;

--
-- TOC entry 5910 (class 0 OID 0)
-- Dependencies: 257
-- Name: quiz_responses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.quiz_responses_id_seq OWNED BY public.quiz_responses.id;


--
-- TOC entry 252 (class 1259 OID 21507)
-- Name: quizzes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quizzes (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_offering_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    instructions text,
    time_limit integer,
    allowed_attempts integer DEFAULT 1 NOT NULL,
    shuffle_questions boolean DEFAULT false NOT NULL,
    show_results boolean DEFAULT true NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    start_date timestamp with time zone,
    end_date timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.quizzes OWNER TO postgres;

--
-- TOC entry 251 (class 1259 OID 21506)
-- Name: quizzes_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.quizzes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quizzes_id_seq OWNER TO postgres;

--
-- TOC entry 5911 (class 0 OID 0)
-- Dependencies: 251
-- Name: quizzes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.quizzes_id_seq OWNED BY public.quizzes.id;


--
-- TOC entry 294 (class 1259 OID 22141)
-- Name: rooms; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rooms (
    id integer NOT NULL,
    campus character varying(100) DEFAULT 'Bentley'::character varying NOT NULL,
    room_number character varying(20) NOT NULL,
    capacity integer DEFAULT 12 NOT NULL,
    room_type character varying(50) DEFAULT 'classroom'::character varying,
    equipment jsonb DEFAULT '{}'::jsonb,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.rooms OWNER TO postgres;

--
-- TOC entry 293 (class 1259 OID 22140)
-- Name: rooms_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.rooms_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.rooms_id_seq OWNER TO postgres;

--
-- TOC entry 5912 (class 0 OID 0)
-- Dependencies: 293
-- Name: rooms_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.rooms_id_seq OWNED BY public.rooms.id;


--
-- TOC entry 284 (class 1259 OID 21981)
-- Name: student_interviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.student_interviews (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id integer NOT NULL,
    event_uri text NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    status character varying(20) DEFAULT 'scheduled'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_second_interview boolean DEFAULT false
);


ALTER TABLE public.student_interviews OWNER TO postgres;

--
-- TOC entry 283 (class 1259 OID 21980)
-- Name: student_interviews_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.student_interviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.student_interviews_id_seq OWNER TO postgres;

--
-- TOC entry 5913 (class 0 OID 0)
-- Dependencies: 283
-- Name: student_interviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.student_interviews_id_seq OWNED BY public.student_interviews.id;


--
-- TOC entry 280 (class 1259 OID 21935)
-- Name: student_profile_details; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.student_profile_details (
    id integer NOT NULL,
    student_id integer NOT NULL,
    academic_level character varying(50),
    dream_university_career text,
    school_awards_aiming text,
    learning_style text[],
    previous_tutoring_experience boolean DEFAULT false,
    previous_tutoring_good text,
    previous_tutoring_bad text,
    previous_tutoring_location text,
    passionate_about text,
    favourite_subject text,
    sports_played text,
    favourite_movie_tv text,
    dream_job text,
    proudest_achievement text,
    languages_spoken text[],
    fun_fact text,
    pets text,
    favourite_holiday text,
    preferred_music_genre text,
    siblings text,
    like_about_school text,
    free_time_activities text,
    has_job boolean DEFAULT false,
    tags text[],
    goal_atar numeric(5,2),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    availability jsonb,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.student_profile_details OWNER TO postgres;

--
-- TOC entry 279 (class 1259 OID 21934)
-- Name: student_profile_details_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.student_profile_details_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.student_profile_details_id_seq OWNER TO postgres;

--
-- TOC entry 5914 (class 0 OID 0)
-- Dependencies: 279
-- Name: student_profile_details_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.student_profile_details_id_seq OWNED BY public.student_profile_details.id;


--
-- TOC entry 276 (class 1259 OID 21901)
-- Name: student_subjects; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.student_subjects (
    id integer NOT NULL,
    student_id integer NOT NULL,
    subject_name character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.student_subjects OWNER TO postgres;

--
-- TOC entry 275 (class 1259 OID 21900)
-- Name: student_subjects_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.student_subjects_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.student_subjects_id_seq OWNER TO postgres;

--
-- TOC entry 5915 (class 0 OID 0)
-- Dependencies: 275
-- Name: student_subjects_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.student_subjects_id_seq OWNED BY public.student_subjects.id;


--
-- TOC entry 224 (class 1259 OID 20958)
-- Name: students; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.students (
    id integer NOT NULL,
    user_id integer NOT NULL,
    student_id character varying(20) NOT NULL,
    date_of_birth date,
    gender character varying(20),
    course_program character varying(100),
    year_or_semester character varying(20),
    section_or_batch character varying(20),
    guardian_contact character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    enrollment_number character varying(50),
    admission_date date,
    expected_graduation_date date,
    gpa numeric(3,2),
    academic_standing character varying(20),
    emergency_contact_name character varying(100),
    emergency_contact_phone character varying(20),
    emergency_contact_relation character varying(50),
    disabilities text[],
    special_needs text,
    is_deleted boolean DEFAULT false NOT NULL,
    high_school_id integer,
    home_address text,
    year_level character varying(10),
    interview_scheduled boolean DEFAULT false,
    interview_completed boolean DEFAULT false,
    trial_start_date timestamp without time zone,
    trial_end_date timestamp without time zone,
    is_paid boolean DEFAULT false,
    second_interview_completed boolean DEFAULT false,
    profile_completed boolean DEFAULT false,
    CONSTRAINT students_year_level_check CHECK (((year_level)::text = ANY ((ARRAY['10'::character varying, '11'::character varying, '12'::character varying])::text[])))
);


ALTER TABLE public.students OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 20957)
-- Name: students_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.students_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.students_id_seq OWNER TO postgres;

--
-- TOC entry 5916 (class 0 OID 0)
-- Dependencies: 223
-- Name: students_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.students_id_seq OWNED BY public.students.id;


--
-- TOC entry 250 (class 1259 OID 21467)
-- Name: submissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.submissions (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    assignment_id integer NOT NULL,
    student_id integer NOT NULL,
    submission_content text,
    attachment_url text,
    submission_date timestamp with time zone,
    grade character varying(2),
    score numeric(5,2),
    feedback text,
    graded_at timestamp with time zone,
    graded_by integer,
    status character varying(20) DEFAULT 'not_submitted'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.submissions OWNER TO postgres;

--
-- TOC entry 249 (class 1259 OID 21466)
-- Name: submissions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.submissions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.submissions_id_seq OWNER TO postgres;

--
-- TOC entry 5917 (class 0 OID 0)
-- Dependencies: 249
-- Name: submissions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.submissions_id_seq OWNED BY public.submissions.id;


--
-- TOC entry 296 (class 1259 OID 22166)
-- Name: syllabi; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.syllabi (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    content text NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.syllabi OWNER TO postgres;

--
-- TOC entry 295 (class 1259 OID 22165)
-- Name: syllabi_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.syllabi_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.syllabi_id_seq OWNER TO postgres;

--
-- TOC entry 5918 (class 0 OID 0)
-- Dependencies: 295
-- Name: syllabi_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.syllabi_id_seq OWNED BY public.syllabi.id;


--
-- TOC entry 270 (class 1259 OID 21826)
-- Name: system_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.system_settings (
    id integer NOT NULL,
    setting_key character varying(100) NOT NULL,
    setting_value text NOT NULL,
    description text,
    is_system boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.system_settings OWNER TO postgres;

--
-- TOC entry 269 (class 1259 OID 21825)
-- Name: system_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.system_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.system_settings_id_seq OWNER TO postgres;

--
-- TOC entry 5919 (class 0 OID 0)
-- Dependencies: 269
-- Name: system_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.system_settings_id_seq OWNED BY public.system_settings.id;


--
-- TOC entry 286 (class 1259 OID 22013)
-- Name: teacher_interviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teacher_interviews (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    teacher_id integer NOT NULL,
    event_uri text NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    status character varying(20) DEFAULT 'scheduled'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.teacher_interviews OWNER TO postgres;

--
-- TOC entry 285 (class 1259 OID 22012)
-- Name: teacher_interviews_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.teacher_interviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teacher_interviews_id_seq OWNER TO postgres;

--
-- TOC entry 5920 (class 0 OID 0)
-- Dependencies: 285
-- Name: teacher_interviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.teacher_interviews_id_seq OWNED BY public.teacher_interviews.id;


--
-- TOC entry 290 (class 1259 OID 22075)
-- Name: teacher_milestone_progress; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teacher_milestone_progress (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    teacher_id integer NOT NULL,
    milestone_id integer NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.teacher_milestone_progress OWNER TO postgres;

--
-- TOC entry 289 (class 1259 OID 22074)
-- Name: teacher_milestone_progress_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.teacher_milestone_progress_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teacher_milestone_progress_id_seq OWNER TO postgres;

--
-- TOC entry 5921 (class 0 OID 0)
-- Dependencies: 289
-- Name: teacher_milestone_progress_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.teacher_milestone_progress_id_seq OWNED BY public.teacher_milestone_progress.id;


--
-- TOC entry 222 (class 1259 OID 20936)
-- Name: teachers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teachers (
    id integer NOT NULL,
    user_id integer NOT NULL,
    teacher_id character varying(20) NOT NULL,
    department character varying(100),
    specialization text,
    qualification character varying(100),
    experience_years integer,
    office_hours text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id character varying(50),
    designation character varying(100),
    bio text,
    profile_visibility character varying(20) DEFAULT 'public'::character varying,
    research_interests text[],
    publications jsonb DEFAULT '[]'::jsonb,
    social_links jsonb DEFAULT '{}'::jsonb,
    rating numeric(3,2) DEFAULT 0,
    total_ratings integer DEFAULT 0,
    is_deleted boolean DEFAULT false NOT NULL,
    interview_completed boolean DEFAULT false,
    training_completed boolean DEFAULT false,
    profile_completed boolean DEFAULT false,
    documents_submitted boolean DEFAULT false,
    approved boolean DEFAULT false,
    trial_start_date timestamp without time zone,
    trial_end_date timestamp without time zone,
    interview_scheduled boolean DEFAULT false,
    milestones_completed integer DEFAULT 0,
    application_status character varying(20) DEFAULT 'pending'::character varying,
    date_of_birth date,
    gender character varying(20),
    phone_number character varying(20),
    atar_score character varying(20),
    academic_awards text,
    teaching_subjects text[],
    tutoring_experience boolean DEFAULT false,
    tutoring_details text,
    currently_working boolean DEFAULT false,
    current_job character varying(100),
    current_job_duration character varying(50),
    current_job_hours integer,
    currently_studying boolean DEFAULT false,
    university_course character varying(100),
    study_mode character varying(20),
    study_year integer,
    description text,
    how_hear_about_us character varying(50),
    available_days text[],
    max_hours integer,
    CONSTRAINT teachers_application_status_check CHECK (((application_status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying, 'interview_scheduled'::character varying, 'interview_completed'::character varying, 'active'::character varying])::text[])))
);


ALTER TABLE public.teachers OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 20935)
-- Name: teachers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.teachers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teachers_id_seq OWNER TO postgres;

--
-- TOC entry 5922 (class 0 OID 0)
-- Dependencies: 221
-- Name: teachers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.teachers_id_seq OWNED BY public.teachers.id;


--
-- TOC entry 274 (class 1259 OID 21868)
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_sessions (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id integer NOT NULL,
    refresh_token character varying(255) NOT NULL,
    device_info text,
    ip_address inet,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_revoked boolean DEFAULT false NOT NULL
);


ALTER TABLE public.user_sessions OWNER TO postgres;

--
-- TOC entry 273 (class 1259 OID 21867)
-- Name: user_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.user_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_sessions_id_seq OWNER TO postgres;

--
-- TOC entry 5923 (class 0 OID 0)
-- Dependencies: 273
-- Name: user_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.user_sessions_id_seq OWNED BY public.user_sessions.id;


--
-- TOC entry 220 (class 1259 OID 20915)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id integer NOT NULL,
    email character varying(100) NOT NULL,
    password character varying(100) NOT NULL,
    role character varying(20) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    first_name character varying(50),
    last_name character varying(50),
    phone_number character varying(20),
    profile_picture text,
    status character varying(20) DEFAULT 'active'::character varying,
    last_login timestamp without time zone,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    email_verified boolean DEFAULT false NOT NULL,
    phone_verified boolean DEFAULT false NOT NULL,
    last_login_ip inet,
    last_login_user_agent text,
    failed_login_attempts integer DEFAULT 0 NOT NULL,
    account_locked_until timestamp without time zone,
    password_reset_token character varying(255),
    password_reset_expires timestamp without time zone,
    preferences jsonb DEFAULT '{}'::jsonb,
    timezone character varying(50) DEFAULT 'UTC'::character varying,
    language character varying(10) DEFAULT 'en'::character varying,
    is_deleted boolean DEFAULT false NOT NULL,
    sign_up_status character varying(50) DEFAULT 'pending'::character varying,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['admin'::character varying, 'teacher'::character varying, 'student'::character varying])::text[]))),
    CONSTRAINT users_sign_up_status_check CHECK (((sign_up_status)::text = ANY (ARRAY[('pending'::character varying)::text, ('interview_scheduled'::character varying)::text, ('interview_completed'::character varying)::text, ('active'::character varying)::text, ('trial'::character varying)::text, ('paid'::character varying)::text, ('inactive'::character varying)::text, ('pending_approval'::character varying)::text])))
);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 20914)
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- TOC entry 5924 (class 0 OID 0)
-- Dependencies: 219
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- TOC entry 298 (class 1259 OID 22196)
-- Name: weekly_syllabus; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.weekly_syllabus (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id integer NOT NULL,
    week_number integer NOT NULL,
    term_number integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    content text,
    student_booklet_url text,
    teacher_lesson_plan_url text,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT weekly_syllabus_term_number_check CHECK (((term_number >= 1) AND (term_number <= 4))),
    CONSTRAINT weekly_syllabus_week_number_check CHECK (((week_number >= 1) AND (week_number <= 40)))
);


ALTER TABLE public.weekly_syllabus OWNER TO postgres;

--
-- TOC entry 297 (class 1259 OID 22195)
-- Name: weekly_syllabus_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.weekly_syllabus_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.weekly_syllabus_id_seq OWNER TO postgres;

--
-- TOC entry 5925 (class 0 OID 0)
-- Dependencies: 297
-- Name: weekly_syllabus_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.weekly_syllabus_id_seq OWNED BY public.weekly_syllabus.id;


--
-- TOC entry 5168 (class 2604 OID 21438)
-- Name: assignments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignments ALTER COLUMN id SET DEFAULT nextval('public.assignments_id_seq'::regclass);


--
-- TOC entry 5163 (class 2604 OID 21396)
-- Name: attendance id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance ALTER COLUMN id SET DEFAULT nextval('public.attendance_id_seq'::regclass);


--
-- TOC entry 5242 (class 2604 OID 21848)
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- TOC entry 5128 (class 2604 OID 21219)
-- Name: course_offerings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings ALTER COLUMN id SET DEFAULT nextval('public.course_offerings_id_seq'::regclass);


--
-- TOC entry 5282 (class 2604 OID 22120)
-- Name: course_schedules id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_schedules ALTER COLUMN id SET DEFAULT nextval('public.course_schedules_id_seq'::regclass);


--
-- TOC entry 5144 (class 2604 OID 21304)
-- Name: course_sections id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_sections ALTER COLUMN id SET DEFAULT nextval('public.course_sections_id_seq'::regclass);


--
-- TOC entry 5121 (class 2604 OID 21181)
-- Name: courses id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses ALTER COLUMN id SET DEFAULT nextval('public.courses_id_seq'::regclass);


--
-- TOC entry 5109 (class 2604 OID 21105)
-- Name: departments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments ALTER COLUMN id SET DEFAULT nextval('public.departments_id_seq'::regclass);


--
-- TOC entry 5137 (class 2604 OID 21268)
-- Name: enrollments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments ALTER COLUMN id SET DEFAULT nextval('public.enrollments_id_seq'::regclass);


--
-- TOC entry 5233 (class 2604 OID 21786)
-- Name: forum_replies id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies ALTER COLUMN id SET DEFAULT nextval('public.forum_replies_id_seq'::regclass);


--
-- TOC entry 5225 (class 2604 OID 21747)
-- Name: forum_threads id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads ALTER COLUMN id SET DEFAULT nextval('public.forum_threads_id_seq'::regclass);


--
-- TOC entry 5220 (class 2604 OID 21715)
-- Name: forums id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums ALTER COLUMN id SET DEFAULT nextval('public.forums_id_seq'::regclass);


--
-- TOC entry 5097 (class 2604 OID 21037)
-- Name: high_schools id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.high_schools ALTER COLUMN id SET DEFAULT nextval('public.high_schools_id_seq'::regclass);


--
-- TOC entry 5102 (class 2604 OID 21081)
-- Name: institutions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.institutions ALTER COLUMN id SET DEFAULT nextval('public.institutions_id_seq'::regclass);


--
-- TOC entry 5258 (class 2604 OID 21958)
-- Name: interview_slots id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interview_slots ALTER COLUMN id SET DEFAULT nextval('public.interview_slots_id_seq'::regclass);


--
-- TOC entry 5157 (class 2604 OID 21364)
-- Name: lesson_progress id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress ALTER COLUMN id SET DEFAULT nextval('public.lesson_progress_id_seq'::regclass);


--
-- TOC entry 5150 (class 2604 OID 21333)
-- Name: lessons id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lessons ALTER COLUMN id SET DEFAULT nextval('public.lessons_id_seq'::regclass);


--
-- TOC entry 5212 (class 2604 OID 21677)
-- Name: messages id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages ALTER COLUMN id SET DEFAULT nextval('public.messages_id_seq'::regclass);


--
-- TOC entry 5272 (class 2604 OID 22058)
-- Name: milestones id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.milestones ALTER COLUMN id SET DEFAULT nextval('public.milestones_id_seq'::regclass);


--
-- TOC entry 5206 (class 2604 OID 21647)
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- TOC entry 5251 (class 2604 OID 21920)
-- Name: parent_guardian_details id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_guardian_details ALTER COLUMN id SET DEFAULT nextval('public.parent_guardian_details_id_seq'::regclass);


--
-- TOC entry 5115 (class 2604 OID 21143)
-- Name: programs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs ALTER COLUMN id SET DEFAULT nextval('public.programs_id_seq'::regclass);


--
-- TOC entry 5197 (class 2604 OID 21575)
-- Name: quiz_attempts id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts ALTER COLUMN id SET DEFAULT nextval('public.quiz_attempts_id_seq'::regclass);


--
-- TOC entry 5191 (class 2604 OID 21544)
-- Name: quiz_questions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions ALTER COLUMN id SET DEFAULT nextval('public.quiz_questions_id_seq'::regclass);


--
-- TOC entry 5202 (class 2604 OID 21608)
-- Name: quiz_responses id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses ALTER COLUMN id SET DEFAULT nextval('public.quiz_responses_id_seq'::regclass);


--
-- TOC entry 5182 (class 2604 OID 21510)
-- Name: quizzes id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quizzes ALTER COLUMN id SET DEFAULT nextval('public.quizzes_id_seq'::regclass);


--
-- TOC entry 5285 (class 2604 OID 22144)
-- Name: rooms id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rooms ALTER COLUMN id SET DEFAULT nextval('public.rooms_id_seq'::regclass);


--
-- TOC entry 5261 (class 2604 OID 21984)
-- Name: student_interviews id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews ALTER COLUMN id SET DEFAULT nextval('public.student_interviews_id_seq'::regclass);


--
-- TOC entry 5253 (class 2604 OID 21938)
-- Name: student_profile_details id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_profile_details ALTER COLUMN id SET DEFAULT nextval('public.student_profile_details_id_seq'::regclass);


--
-- TOC entry 5249 (class 2604 OID 21904)
-- Name: student_subjects id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_subjects ALTER COLUMN id SET DEFAULT nextval('public.student_subjects_id_seq'::regclass);


--
-- TOC entry 5087 (class 2604 OID 20961)
-- Name: students id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students ALTER COLUMN id SET DEFAULT nextval('public.students_id_seq'::regclass);


--
-- TOC entry 5176 (class 2604 OID 21470)
-- Name: submissions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions ALTER COLUMN id SET DEFAULT nextval('public.submissions_id_seq'::regclass);


--
-- TOC entry 5293 (class 2604 OID 22169)
-- Name: syllabi id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.syllabi ALTER COLUMN id SET DEFAULT nextval('public.syllabi_id_seq'::regclass);


--
-- TOC entry 5238 (class 2604 OID 21829)
-- Name: system_settings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_settings ALTER COLUMN id SET DEFAULT nextval('public.system_settings_id_seq'::regclass);


--
-- TOC entry 5267 (class 2604 OID 22016)
-- Name: teacher_interviews id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_interviews ALTER COLUMN id SET DEFAULT nextval('public.teacher_interviews_id_seq'::regclass);


--
-- TOC entry 5277 (class 2604 OID 22078)
-- Name: teacher_milestone_progress id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_milestone_progress ALTER COLUMN id SET DEFAULT nextval('public.teacher_milestone_progress_id_seq'::regclass);


--
-- TOC entry 5066 (class 2604 OID 20939)
-- Name: teachers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers ALTER COLUMN id SET DEFAULT nextval('public.teachers_id_seq'::regclass);


--
-- TOC entry 5245 (class 2604 OID 21871)
-- Name: user_sessions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions ALTER COLUMN id SET DEFAULT nextval('public.user_sessions_id_seq'::regclass);


--
-- TOC entry 5053 (class 2604 OID 20918)
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- TOC entry 5299 (class 2604 OID 22199)
-- Name: weekly_syllabus id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.weekly_syllabus ALTER COLUMN id SET DEFAULT nextval('public.weekly_syllabus_id_seq'::regclass);


--
-- TOC entry 5829 (class 0 OID 21435)
-- Dependencies: 248
-- Data for Name: assignments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.assignments (id, uuid, course_offering_id, title, description, instructions, due_date, total_points, is_published, allow_late_submission, late_submission_penalty, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5827 (class 0 OID 21393)
-- Dependencies: 246
-- Data for Name: attendance; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.attendance (id, uuid, course_offering_id, student_id, date, status, notes, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5853 (class 0 OID 21845)
-- Dependencies: 272
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_logs (id, uuid, user_id, action, table_name, record_id, old_values, new_values, ip_address, user_agent, created_at) FROM stdin;
\.


--
-- TOC entry 5817 (class 0 OID 21216)
-- Dependencies: 236
-- Data for Name: course_offerings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.course_offerings (id, uuid, course_id, teacher_id, academic_year, term, start_date, end_date, schedule, location, max_capacity, current_enrollment, status, created_at, updated_at, is_deleted, enrollment_code, campus, room_number) FROM stdin;
13	5542d12e-3943-4a51-aadc-2a7b34bbbf1a	12	19	2025	term1	2025-12-03	2025-12-05	\N	\N	12	0	planned	2025-12-04 14:00:47.811286+05:45	2025-12-04 14:00:47.811286+05:45	f	\N	Bentley	\N
\.


--
-- TOC entry 5873 (class 0 OID 22117)
-- Dependencies: 292
-- Data for Name: course_schedules; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.course_schedules (id, course_offering_id, day_of_week, start_time, end_time, room_number, created_at, updated_at) FROM stdin;
6	13	monday	09:00:00	10:00:00	Room 101	2025-12-04 14:00:47.811286+05:45	2025-12-04 14:00:47.811286+05:45
\.


--
-- TOC entry 5821 (class 0 OID 21301)
-- Dependencies: 240
-- Data for Name: course_sections; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.course_sections (id, uuid, course_id, title, description, order_index, is_published, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5815 (class 0 OID 21178)
-- Dependencies: 234
-- Data for Name: courses; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.courses (id, uuid, program_id, department_id, code, title, description, credits, level, prerequisites, syllabus_url, status, created_at, updated_at, is_deleted) FROM stdin;
5	1b05d9b8-ba17-4cc7-8fe9-abee04786075	\N	\N	CS112	Chemistry	This is a test.	3	intermediate	{}		active	2025-11-20 21:17:29.881123+05:45	2025-11-21 16:43:35.450443+05:45	t
12	4c480dda-7d4a-4a16-8f25-c352db8ddeb9	\N	\N	CS112	Chemistry	This is for chem.	3	year-10	{}		active	2025-11-21 17:04:54.126386+05:45	2025-11-21 17:04:54.126386+05:45	f
14	8a42be52-a3df-4eeb-8749-077368564866	\N	\N	PHYS11	Physics	Physics if a good subject	3	year-11	{}		active	2025-11-21 20:03:42.689575+05:45	2025-11-21 20:03:42.689575+05:45	f
\.


--
-- TOC entry 5811 (class 0 OID 21102)
-- Dependencies: 230
-- Data for Name: departments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.departments (id, uuid, institution_id, name, code, description, head_id, status, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5819 (class 0 OID 21265)
-- Dependencies: 238
-- Data for Name: enrollments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.enrollments (id, uuid, student_id, course_offering_id, enrollment_date, status, grade, grade_points, feedback, certificate_url, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5849 (class 0 OID 21783)
-- Dependencies: 268
-- Data for Name: forum_replies; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.forum_replies (id, uuid, thread_id, content, created_by, parent_reply_id, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5847 (class 0 OID 21744)
-- Dependencies: 266
-- Data for Name: forum_threads; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.forum_threads (id, uuid, forum_id, title, content, created_by, is_pinned, is_locked, view_count, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5845 (class 0 OID 21712)
-- Dependencies: 264
-- Data for Name: forums; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.forums (id, uuid, course_offering_id, title, description, created_by, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5807 (class 0 OID 21034)
-- Dependencies: 226
-- Data for Name: high_schools; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.high_schools (id, name, suburb, city, state, is_active, created_at) FROM stdin;
1	Applecross Senior High School	Applecross	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
2	Aquinas College	Salter Point	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
3	Ballajura Community College	Ballajura	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
4	Balcatta Senior High School	Balcatta	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
5	Banksia Senior High School	Leederville	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
6	Bateman Senior College	Bateman	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
7	Belmont City College	Belmont	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
8	Bertram Secondary College	Bertram	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
9	Cannington Community College	Cannington	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
10	Carine Senior High School	Carine	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
11	Cecil Andrews Senior High School	Seville Grove	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
12	Churchlands Senior High School	Churchlands	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
13	City Beach Senior High School	City Beach	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
14	Collier Primary School	Collier	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
15	Comet Bay Primary School	Comet Bay	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
16	Coolbellup Community School	Coolbellup	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
17	Cottesloe Primary School	Cottesloe	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
18	Dianella Secondary College	Dianella	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
19	East Victoria Park Primary School	East Victoria Park	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
20	Embleton Primary School	Embleton	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
21	Floreat Park Primary School	Floreat	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
22	Girrawheen Senior High School	Girrawheen	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
23	Greenwood Senior High School	Greenwood	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
24	Hampton Park Primary School	Hampton Park	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
25	Helena Valley Primary School	Helena Valley	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
26	Highgate Primary School	Highgate	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
27	Inglewood Primary School	Inglewood	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
28	John Curtin College of the Arts	Fremantle	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
29	Kent Street Senior High School	Victoria Park	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
30	Kewdale Primary School	Kewdale	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
31	Lake Gwelup Primary School	Lake Gwelup	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
32	Leeming Senior High School	Leeming	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
33	Lynwood Senior High School	Lynwood	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
34	Majella Primary School	Kingsley	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
35	Mercy College	Koondoola	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
36	Mirrabooka Senior High School	Mirrabooka	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
37	Morley Senior High School	Morley	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
38	Mount Lawley Senior High School	Mount Lawley	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
39	Nedlands Primary School	Nedlands	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
40	North Beach Primary School	North Beach	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
41	Ocean Reef Senior High School	Ocean Reef	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
42	Padbury Primary School	Padbury	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
43	Palmyra Primary School	Palmyra	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
44	Parkerville Primary School	Parkerville	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
45	Perth Modern School	Subiaco	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
46	Rossmoyne Senior High School	Rossmoyne	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
47	Scarborough Senior High School	Scarborough	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
48	Shenton College	Shenton Park	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
49	South Perth Primary School	South Perth	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
50	Subiaco Primary School	Subiaco	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
51	Wanneroo Senior High School	Wanneroo	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
52	Warwick Senior High School	Warwick	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
53	Westminster Junior Primary School	Westminster	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
54	Woodlands Primary School	Woodlands	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
55	Other	\N	Perth	Western Australia	t	2025-11-01 20:33:17.210241+05:45
\.


--
-- TOC entry 5809 (class 0 OID 21078)
-- Dependencies: 228
-- Data for Name: institutions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.institutions (id, uuid, name, type, description, address, city, state, country, postal_code, phone, email, website, logo_url, status, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5863 (class 0 OID 21955)
-- Dependencies: 282
-- Data for Name: interview_slots; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.interview_slots (id, admin_id, available_date, start_time, end_time, is_booked, booked_by, created_at) FROM stdin;
\.


--
-- TOC entry 5825 (class 0 OID 21361)
-- Dependencies: 244
-- Data for Name: lesson_progress; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lesson_progress (id, uuid, student_id, lesson_id, is_completed, completion_date, time_spent, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5823 (class 0 OID 21330)
-- Dependencies: 242
-- Data for Name: lessons; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lessons (id, uuid, section_id, title, content, video_url, duration, order_index, is_published, is_preview, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5843 (class 0 OID 21674)
-- Dependencies: 262
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.messages (id, uuid, sender_id, recipient_id, subject, content, is_read, is_deleted_by_sender, is_deleted_by_recipient, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5869 (class 0 OID 22055)
-- Dependencies: 288
-- Data for Name: milestones; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.milestones (id, uuid, title, description, order_index, is_active, created_at, updated_at) FROM stdin;
2	69e8899c-f607-4a2d-be16-3a29e1988cf0	Learning to teach	This is how you teach students.	2	t	2025-11-02 22:00:02.523745+05:45	2025-11-02 22:00:02.523745+05:45
4	c841a895-706c-4a85-b53a-6ed96dd100cd	Fourth	This is third	3	t	2025-11-26 12:12:57.538928+05:45	2025-11-26 12:12:57.538928+05:45
5	281d708e-948f-4bf6-b45e-e96d11b961ef	Fifth	This is fifthasdad	4	t	2025-11-26 12:13:08.501781+05:45	2025-11-26 12:13:08.501781+05:45
1	e9ce5115-e883-4dbc-b733-ca0086adee40	Quiz	This is a quiz	5	t	2025-11-02 21:58:24.745267+05:45	2025-11-26 12:13:21.57286+05:45
3	a2ea5640-85db-46ca-ba8f-ec1eaf0663cc	Third	This is third	3	t	2025-11-26 12:12:52.283421+05:45	2025-11-26 12:37:37.202725+05:45
\.


--
-- TOC entry 5841 (class 0 OID 21644)
-- Dependencies: 260
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.notifications (id, uuid, user_id, title, message, type, is_read, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5859 (class 0 OID 21917)
-- Dependencies: 278
-- Data for Name: parent_guardian_details; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.parent_guardian_details (id, student_id, full_name, phone_number, email_address, created_at) FROM stdin;
6	9	Denton Vazquez	+1 (243) 106-4566	wevehabi@mailinator.com	2025-11-09 13:56:21.351735+05:45
30	23	Wallace Reilly	+1 (513) 607-5808	hadogeg@mailinator.com	2025-11-12 11:21:29.321243+05:45
32	24	Hollee Cole	+1 (803) 196-7474	bojygiz@mailinator.com	2025-11-12 11:31:12.073019+05:45
35	30	Raj Shrestha	9841457755	raj@gmail.com	2025-11-26 07:22:07.722344+05:45
\.


--
-- TOC entry 5813 (class 0 OID 21140)
-- Dependencies: 232
-- Data for Name: programs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.programs (id, uuid, institution_id, department_id, name, code, type, duration_years, description, status, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5837 (class 0 OID 21572)
-- Dependencies: 256
-- Data for Name: quiz_attempts; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quiz_attempts (id, uuid, quiz_id, student_id, attempt_number, start_time, end_time, score, max_score, is_completed, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5835 (class 0 OID 21541)
-- Dependencies: 254
-- Data for Name: quiz_questions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quiz_questions (id, uuid, quiz_id, question_text, question_type, options, correct_answer, points, order_index, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5839 (class 0 OID 21605)
-- Dependencies: 258
-- Data for Name: quiz_responses; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quiz_responses (id, uuid, attempt_id, question_id, response, is_correct, points_earned, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5833 (class 0 OID 21507)
-- Dependencies: 252
-- Data for Name: quizzes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quizzes (id, uuid, course_offering_id, title, description, instructions, time_limit, allowed_attempts, shuffle_questions, show_results, is_published, start_date, end_date, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5875 (class 0 OID 22141)
-- Dependencies: 294
-- Data for Name: rooms; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rooms (id, campus, room_number, capacity, room_type, equipment, is_active, created_at, updated_at) FROM stdin;
1	Bentley	Room 101	12	classroom	{}	t	2025-11-20 20:51:34.326231+05:45	2025-11-20 20:51:34.326231+05:45
2	Bentley	Room 102	12	classroom	{}	t	2025-11-20 20:51:34.326231+05:45	2025-11-20 20:51:34.326231+05:45
3	Bentley	Room 103	12	classroom	{}	t	2025-11-20 20:51:34.326231+05:45	2025-11-20 20:51:34.326231+05:45
4	Bentley	Room 201	12	classroom	{}	t	2025-11-20 20:51:34.326231+05:45	2025-11-20 20:51:34.326231+05:45
5	Bentley	Room 202	12	classroom	{}	t	2025-11-20 20:51:34.326231+05:45	2025-11-20 20:51:34.326231+05:45
6	Bentley	Room 203	12	classroom	{}	t	2025-11-20 20:51:34.326231+05:45	2025-11-20 20:51:34.326231+05:45
\.


--
-- TOC entry 5865 (class 0 OID 21981)
-- Dependencies: 284
-- Data for Name: student_interviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.student_interviews (id, uuid, student_id, event_uri, start_time, end_time, status, created_at, updated_at, is_second_interview) FROM stdin;
11	8d2dc15d-f599-4509-a52c-3a80e0e9b277	9	https://api.calendly.com/scheduled_events/ac845d3f-85a6-4a61-ba8d-f408f8f869ed	2025-11-12 00:15:00+05:45	2025-11-12 00:45:00+05:45	approved	2025-11-09 13:55:58.521382+05:45	2025-11-09 13:56:04.824721+05:45	f
27	d316f547-d637-45da-ad0f-06800e98a672	23	https://api.calendly.com/scheduled_events/e6761343-8c1b-41e3-afeb-8953bd5a9af8	2025-11-14 20:15:00+05:45	2025-11-14 20:45:00+05:45	approved	2025-11-12 11:21:09.875644+05:45	2025-11-12 11:21:16.381258+05:45	f
28	fcac786e-c0d7-4724-be0e-b7ef3171351b	23	https://api.calendly.com/scheduled_events/1298acd2-c22c-41be-a545-649d1ba62052	2025-11-20 19:45:00+05:45	2025-11-20 20:15:00+05:45	approved	2025-11-12 11:22:07.504987+05:45	2025-11-12 11:22:19.465471+05:45	t
29	4dde08ec-7652-4539-9348-b7ec3c1af4ed	24	https://api.calendly.com/scheduled_events/10b012a3-5de6-42e1-9df0-fc2db5d8ad2c	2025-11-28 19:45:00+05:45	2025-11-28 20:15:00+05:45	approved	2025-11-12 11:30:33.778591+05:45	2025-11-12 11:30:46.205712+05:45	f
30	c7b1ddf2-637f-4aee-9e8c-a553546edb52	24	https://api.calendly.com/scheduled_events/ded9d610-79f9-493a-8c68-a21d68ea16af	2025-11-14 21:15:00+05:45	2025-11-14 21:45:00+05:45	scheduled	2025-11-12 11:43:27.423447+05:45	2025-11-12 11:43:27.423447+05:45	t
35	4906d72b-6cb5-4b09-916f-15fb5ffb66b4	30	https://api.calendly.com/scheduled_events/c35a5060-a2ac-4d08-9ac8-772962f06d94	2025-11-28 22:15:00+05:45	2025-11-28 22:45:00+05:45	approved	2025-11-26 07:17:59.887023+05:45	2025-11-26 07:20:57.83993+05:45	f
36	9898f9d5-afe3-42b2-a710-1e55fa98e62c	30	https://api.calendly.com/scheduled_events/38d2e615-7c3b-4242-a0b8-d7026b278c96	2025-11-27 03:15:00+05:45	2025-11-27 03:45:00+05:45	approved	2025-11-26 07:22:25.760249+05:45	2025-11-26 07:22:37.081806+05:45	t
\.


--
-- TOC entry 5861 (class 0 OID 21935)
-- Dependencies: 280
-- Data for Name: student_profile_details; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.student_profile_details (id, student_id, academic_level, dream_university_career, school_awards_aiming, learning_style, previous_tutoring_experience, previous_tutoring_good, previous_tutoring_bad, previous_tutoring_location, passionate_about, favourite_subject, sports_played, favourite_movie_tv, dream_job, proudest_achievement, languages_spoken, fun_fact, pets, favourite_holiday, preferred_music_genre, siblings, like_about_school, free_time_activities, has_job, tags, goal_atar, created_at, availability, updated_at) FROM stdin;
6	9	40-50%	Engineering	Placeat corrupti a	{"I learn by all methods"}	t	Eligendi velit fugi	Quos proident volup		Non praesentium aliq	Ratione praesentium 	Aute explicabo Eius	Proident alias mini	Quis magna velit es	Hic tempore consequ	{English,Mandarin,Hindi,French,German,Italian,Japanese,Korean,Arabic}	Quod dignissimos eve	Laudantium tempor v	4	Beatae saepe consect	Sed voluptatem Solu	Culpa ab consequatur	Modi fuga Dolor non	t	{enthusiastic,"hard working",organized,friendly,shy,outgoing,curious}	90.00	2025-11-09 13:56:21.342874+05:45	[["Monday", "Tuesday", "Thursday", "Saturday", "Sunday"]]	2025-11-09 15:13:25.956211
30	23	40-50%	Arts/Humanities	Et voluptatem dolor	{"I learn with good explanations"}	t	Numquam eum hic culp	Molestiae omnis ut e		Ut voluptatem placea	Eius mollitia eaque 	Nisi ut at placeat 	Qui voluptatibus adi	Voluptate earum in v	Tempora neque mollit	{English,Hindi,French,Japanese,Arabic}	Cupiditate deserunt 	Assumenda omnis est	3	A ut qui ad ut ex se	Quibusdam enim labor	Aliquip incidunt bl	Eaque quis sit est 	t	{enthusiastic,tired,creative,analytical,organized,outgoing,curious,determined}	98.00	2025-11-12 11:21:29.321243+05:45	[["Wednesday", "Saturday"]]	2025-11-12 11:21:39.71798
32	24	90-100%	Law	Sed sint id repudi	{"I learn by doing"}	f				Pariatur Id corrup	Odio aspernatur eius	Sunt facilis ut nul	Qui sapiente aliquid	Saepe doloribus dolo	Commodo aperiam in c	{English,Hindi,Italian,Korean,Arabic,Other}	Ex et reprehenderit 	In et sint iure nih	5	Sunt quia accusamus 	Cupidatat illo id do	Officia mollit asper	Qui natus repellendu	t	{tired,"quick learner",creative,shy,determined}	75.00	2025-11-12 11:31:12.073019+05:45	[["Monday", "Tuesday", "Friday", "Sunday"]]	2025-11-12 11:32:26.97217
35	30	70-80%	Science	DUX	{"I learn by memorising"}	f				I love it	English	Football	GOT	IT	Loving	{Mandarin,English}	I love it	Yes	Nepal	Rock	No	I love.	I love doing.	f	{enthusiastic,analytical}	90.00	2025-11-26 07:22:07.722344+05:45	[["Monday", "Tuesday"]]	2025-11-26 07:22:07.722344
\.


--
-- TOC entry 5857 (class 0 OID 21901)
-- Dependencies: 276
-- Data for Name: student_subjects; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.student_subjects (id, student_id, subject_name, created_at) FROM stdin;
58	9	English	2025-11-09 13:56:21.353913+05:45
59	9	Mathematics	2025-11-09 13:56:21.358398+05:45
60	9	Chemistry	2025-11-09 13:56:21.359197+05:45
61	9	Biology	2025-11-09 13:56:21.360066+05:45
62	9	Accounting	2025-11-09 13:56:21.360974+05:45
63	9	Music	2025-11-09 13:56:21.361659+05:45
64	9	Drama	2025-11-09 13:56:21.362357+05:45
65	9	Physical Education	2025-11-09 13:56:21.36348+05:45
66	9	Languages	2025-11-09 13:56:21.36414+05:45
88	9	Physics	2025-11-09 13:59:28.690293+05:45
90	9	Geography	2025-11-09 13:59:28.69436+05:45
91	9	Economics	2025-11-09 13:59:28.695172+05:45
92	9	Business	2025-11-09 13:59:28.69697+05:45
94	9	Health	2025-11-09 13:59:28.698206+05:45
95	9	Design and Technology	2025-11-09 13:59:28.699119+05:45
119	9	History	2025-11-09 14:42:59.69235+05:45
121	9	Art	2025-11-09 14:42:59.698652+05:45
131	9	Psychology	2025-11-09 14:43:20.389331+05:45
144	9	Computer Science	2025-11-09 15:13:25.971934+05:45
342	30	English	2025-11-26 07:22:07.722344+05:45
343	30	History	2025-11-26 07:22:07.722344+05:45
302	23	Mathematics	2025-11-12 11:21:29.321243+05:45
303	23	History	2025-11-12 11:21:29.321243+05:45
304	23	Economics	2025-11-12 11:21:29.321243+05:45
305	23	Chemistry	2025-11-12 11:21:39.71798+05:45
306	23	Biology	2025-11-12 11:21:39.71798+05:45
309	23	Business	2025-11-12 11:21:39.71798+05:45
310	23	Physical Education	2025-11-12 11:21:39.71798+05:45
311	23	Psychology	2025-11-12 11:21:39.71798+05:45
312	24	Mathematics	2025-11-12 11:31:12.073019+05:45
313	24	Biology	2025-11-12 11:31:12.073019+05:45
314	24	Economics	2025-11-12 11:31:12.073019+05:45
315	24	Business	2025-11-12 11:31:12.073019+05:45
316	24	Music	2025-11-12 11:31:12.073019+05:45
317	24	Drama	2025-11-12 11:31:12.073019+05:45
318	24	Health	2025-11-12 11:31:12.073019+05:45
319	24	Accounting	2025-11-12 11:31:12.073019+05:45
320	24	Languages	2025-11-12 11:31:12.073019+05:45
321	24	Psychology	2025-11-12 11:31:12.073019+05:45
322	24	Physics	2025-11-12 11:32:26.97217+05:45
324	24	History	2025-11-12 11:32:26.97217+05:45
325	24	Geography	2025-11-12 11:32:26.97217+05:45
328	24	Art	2025-11-12 11:32:26.97217+05:45
330	24	Design and Technology	2025-11-12 11:32:26.97217+05:45
\.


--
-- TOC entry 5805 (class 0 OID 20958)
-- Dependencies: 224
-- Data for Name: students; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.students (id, user_id, student_id, date_of_birth, gender, course_program, year_or_semester, section_or_batch, guardian_contact, created_at, updated_at, uuid, enrollment_number, admission_date, expected_graduation_date, gpa, academic_standing, emergency_contact_name, emergency_contact_phone, emergency_contact_relation, disabilities, special_needs, is_deleted, high_school_id, home_address, year_level, interview_scheduled, interview_completed, trial_start_date, trial_end_date, is_paid, second_interview_completed, profile_completed) FROM stdin;
9	14	STU1762675708652	2009-03-18	female	\N	\N	\N	\N	2025-11-09 13:53:28.653093	2025-11-09 15:13:25.976789	8bb8e162-1156-499e-bb35-dc641ebe37ab	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	9	Voluptatem proident	\N	f	f	2025-11-09 13:56:04.846145	2025-11-16 13:56:04.843	f	f	t
23	31	STU1762925747498	1987-01-11	female	\N	\N	\N	\N	2025-11-12 11:20:47.508063	2025-11-12 11:22:19.465471	f06ed185-5aca-4677-9467-f0e9fe44212e	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	11	Ea et deleniti nisi 	\N	f	f	2025-11-12 11:21:16.381258	2025-11-19 11:21:16.373	f	t	t
24	33	STU1762926260559	2025-05-12	other	\N	\N	\N	\N	2025-11-12 11:29:20.56098	2025-11-12 11:32:26.97217	47f21892-5c4a-4b67-b6d4-77b24a77aa08	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	32	At ut pariatur Quas	\N	f	f	2025-11-12 11:30:46.205712	2025-11-19 11:30:46.206	f	f	t
26	35	STU1763042257203	\N	\N	\N	\N	\N	\N	2025-11-13 19:42:37.200201	2025-11-13 19:42:37.200201	932e2398-7294-4456-94e5-3fb3c8826ab9	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	4	\N	\N	f	f	\N	\N	f	f	f
30	48	STU1764120739247	1999-11-11	female	\N	\N	\N	\N	2025-11-26 07:17:19.24897	2025-11-26 07:22:37.081806	368623f3-ddec-4739-a3a0-8ab7531cd577	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	7	Kathmandu	\N	f	f	2025-11-26 07:20:57.83993	2025-12-03 07:20:57.846	f	t	t
\.


--
-- TOC entry 5831 (class 0 OID 21467)
-- Dependencies: 250
-- Data for Name: submissions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.submissions (id, uuid, assignment_id, student_id, submission_content, attachment_url, submission_date, grade, score, feedback, graded_at, graded_by, status, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5877 (class 0 OID 22166)
-- Dependencies: 296
-- Data for Name: syllabi; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.syllabi (id, uuid, course_id, title, description, content, is_active, created_at, updated_at, is_deleted) FROM stdin;
1	28d6e355-1e02-4ea9-9b93-a33aed420d15	12	Essay on Chemistry	This is a content description for the chemistry subject.	This is good.	t	2025-11-21 20:56:09.369866+05:45	2025-11-21 20:56:09.369866+05:45	f
\.


--
-- TOC entry 5851 (class 0 OID 21826)
-- Dependencies: 270
-- Data for Name: system_settings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.system_settings (id, setting_key, setting_value, description, is_system, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5867 (class 0 OID 22013)
-- Dependencies: 286
-- Data for Name: teacher_interviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.teacher_interviews (id, uuid, teacher_id, event_uri, start_time, end_time, status, created_at, updated_at) FROM stdin;
3	957ee4ec-d764-4a1b-aab4-a0a8615df640	4	https://api.calendly.com/scheduled_events/67e58e13-6a8c-4afa-91f5-11ef33c7466d	2025-11-14 01:45:00+05:45	2025-11-14 02:15:00+05:45	scheduled	2025-11-09 15:14:30.020955+05:45	2025-11-09 15:14:30.020955+05:45
12	2eeeeacb-6f6f-423b-8070-daa1628f0a93	15	https://api.calendly.com/scheduled_events/71a58563-aa06-4eee-b452-2e6696a6b459	2025-11-21 22:45:00+05:45	2025-11-21 23:15:00+05:45	scheduled	2025-11-17 13:28:20.099526+05:45	2025-11-17 13:28:20.099526+05:45
22	d97fbcdf-80b2-43b7-9612-9622dec726cb	18	https://api.calendly.com/scheduled_events/dd761588-92e4-4b82-8668-fb65b410bc07	2025-11-29 02:45:00+05:45	2025-11-29 03:15:00+05:45	approved	2025-11-26 12:05:24.864315+05:45	2025-11-26 12:05:28.690581+05:45
23	1868095a-884c-4636-8e81-51a852547f84	19	https://api.calendly.com/scheduled_events/0d159ef0-f5df-4f56-b02f-8eb5934bb981	2025-11-29 00:15:00+05:45	2025-11-29 00:45:00+05:45	approved	2025-11-26 12:56:36.240407+05:45	2025-11-26 12:56:40.067532+05:45
24	9b480429-18f3-4603-8be5-75c41781f71e	19	https://api.calendly.com/scheduled_events/0d159ef0-f5df-4f56-b02f-8eb5934bb981	2025-11-29 00:15:00+05:45	2025-11-29 00:45:00+05:45	approved	2025-11-26 12:56:41.846064+05:45	2025-11-26 12:56:59.100023+05:45
\.


--
-- TOC entry 5871 (class 0 OID 22075)
-- Dependencies: 290
-- Data for Name: teacher_milestone_progress; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.teacher_milestone_progress (id, uuid, teacher_id, milestone_id, is_completed, completed_at, created_at, updated_at) FROM stdin;
3	fc656c2f-df38-4790-838a-3138c9322ace	18	2	t	2025-11-26 12:42:48.523954+05:45	2025-11-26 12:42:48.523954+05:45	2025-11-26 12:42:48.523954+05:45
4	86a1a815-e7eb-4385-8e4f-62ccd3333b8c	18	4	t	2025-11-26 12:42:50.967788+05:45	2025-11-26 12:42:50.967788+05:45	2025-11-26 12:42:50.967788+05:45
5	c0b1adeb-444f-4a88-8db5-a0cad5fa62c2	18	3	t	2025-11-26 12:42:53.256026+05:45	2025-11-26 12:42:53.256026+05:45	2025-11-26 12:42:53.256026+05:45
6	fd4beeb0-c01e-4303-865d-3c944dbff6b9	18	5	t	2025-11-26 12:42:54.645472+05:45	2025-11-26 12:42:54.645472+05:45	2025-11-26 12:42:54.645472+05:45
7	3f0ed667-6cf2-48e9-b633-2c04af67ca1e	18	1	t	2025-11-26 12:42:56.921677+05:45	2025-11-26 12:42:56.921677+05:45	2025-11-26 12:42:56.921677+05:45
8	8256ef20-f037-48ab-8de0-c7fbdca8dc57	19	2	t	2025-11-26 12:57:05.220438+05:45	2025-11-26 12:57:05.220438+05:45	2025-11-26 12:57:05.220438+05:45
9	92c78d89-7986-4101-8eed-ed1b9478c506	19	4	t	2025-11-26 12:57:05.37133+05:45	2025-11-26 12:57:05.37133+05:45	2025-11-26 12:57:05.37133+05:45
10	e8beebab-1d87-493d-9572-7537c4dc00ac	19	3	t	2025-11-26 12:57:05.426995+05:45	2025-11-26 12:57:05.426995+05:45	2025-11-26 12:57:05.426995+05:45
11	1a6fb959-a98b-43d7-82b9-165883b9f3e2	19	5	t	2025-11-26 12:57:05.476908+05:45	2025-11-26 12:57:05.476908+05:45	2025-11-26 12:57:05.476908+05:45
12	75ee02e8-d22b-4765-ae1c-b7c00205e3f9	19	1	t	2025-11-26 12:57:05.528463+05:45	2025-11-26 12:57:05.528463+05:45	2025-11-26 12:57:05.528463+05:45
\.


--
-- TOC entry 5803 (class 0 OID 20936)
-- Dependencies: 222
-- Data for Name: teachers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.teachers (id, user_id, teacher_id, department, specialization, qualification, experience_years, office_hours, created_at, updated_at, uuid, employee_id, designation, bio, profile_visibility, research_interests, publications, social_links, rating, total_ratings, is_deleted, interview_completed, training_completed, profile_completed, documents_submitted, approved, trial_start_date, trial_end_date, interview_scheduled, milestones_completed, application_status, date_of_birth, gender, phone_number, atar_score, academic_awards, teaching_subjects, tutoring_experience, tutoring_details, currently_working, current_job, current_job_duration, current_job_hours, currently_studying, university_course, study_mode, study_year, description, how_hear_about_us, available_days, max_hours) FROM stdin;
15	46	TCH1763365365392	\N	\N	Ut laborum Labore n	\N	\N	2025-11-17 13:27:45.395492	2025-11-17 13:28:20.122299	b4df407a-3ceb-493d-ad70-b60365e63dc6	\N	\N	\N	public	\N	[]	{}	0.00	0	f	f	f	f	f	f	\N	\N	t	0	approved	2004-03-19	other	+1 (804) 162-6791	Commodo aut ad dolor	Beatae animi deseru	{"Delectus aliquip qu"}	f	\N	f	\N	\N	\N	f	\N	\N	\N	Aliquip laboriosam 	friend	{24}	12
18	50	TCH1764137992816	\N	\N	Masters	\N	\N	2025-11-26 12:04:52.817683	2025-11-26 12:54:33.249916	19f4a276-e043-43e3-9f88-320360dfcba3	\N	\N	\N	public	\N	[]	{}	0.00	0	f	t	f	f	f	f	\N	\N	t	5	active	2025-11-10	male	9841457755	95	DUX	{Maths}	f	\N	f	\N	\N	\N	f	\N	\N	\N	I love.	social_media	{Monday}	20
4	15	TCH1762680543136	\N	\N	\N	\N	\N	2025-11-09 15:14:03.137614	2025-11-10 19:33:47.594015	85e9c497-60a8-4992-89bd-f5a1359a60be	\N	\N	\N	public	\N	[]	{}	0.00	0	f	f	f	f	f	f	\N	\N	t	0	approved	\N	\N	\N	\N	\N	\N	f	\N	f	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	\N
19	51	TCH1764141076165	\N	\N	Masters	\N	\N	2025-11-26 12:56:16.166777	2025-12-08 09:49:27.892928	4586e251-ba20-48a9-b2e4-f60a938f8308	\N	\N	\N	public	\N	[]	{}	0.00	0	f	t	f	f	f	f	\N	\N	t	5	active	2025-11-15	male	9841457755	95	\N	{Maths}	f	\N	f	\N	\N	\N	f	\N	\N	\N	\N	\N	{Monday}	20
\.


--
-- TOC entry 5855 (class 0 OID 21868)
-- Dependencies: 274
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_sessions (id, uuid, user_id, refresh_token, device_info, ip_address, expires_at, created_at, is_revoked) FROM stdin;
\.


--
-- TOC entry 5801 (class 0 OID 20915)
-- Dependencies: 220
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, email, password, role, created_at, first_name, last_name, phone_number, profile_picture, status, last_login, updated_at, uuid, email_verified, phone_verified, last_login_ip, last_login_user_agent, failed_login_attempts, account_locked_until, password_reset_token, password_reset_expires, preferences, timezone, language, is_deleted, sign_up_status) FROM stdin;
1	admin@example.com	$2b$10$Fp55AMo56PHaH9BlaOiKaO3bOsxHZkVstQD/elC3jLETVBXU7O2a2	admin	2025-11-01 20:43:37.310584+05:45	Admin	User	1234567890	\N	active	\N	2025-11-01 20:43:37.310584	67f0cfc9-470a-4720-96e5-51fb83286c0d	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	pending
46	budi@gmail.com	$2b$10$trjSy2csZ/DOXv.WuldBieR3r2IWo1x2Gc2oZr0ppeJZYu1Y6BuRG	teacher	2025-11-17 13:27:45.388336+05:45	Wylie	Berry	\N	\N	active	\N	2025-11-17 13:27:45.388336	a75f3425-3821-4645-8666-546ece4f52da	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	pending
31	hemanta@gmail.com	$2b$10$tVGHcqWShxE0kAGkksPvDeWMFG2.r8hXeGIRWA3tTJGa4YDMCukea	student	2025-11-12 11:20:47.472298+05:45	Hemanta	Acharya	\N	\N	active	\N	2025-11-12 11:22:19.465471	d9cde5d4-7f8c-4f66-89fb-7ae6ba381052	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	active
14	rocky@gmail.com	$2b$10$nigMREPvi0I1TnDmlC2wQO8BaPsZWO.kF7c1Y7wXWE0DOZWHZZgwC	student	2025-11-09 13:53:28.64038+05:45	Rocky	Don	\N	\N	active	\N	2025-11-09 14:01:05.858834	64b82b9b-8440-41fa-b836-d054dde8f94a	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	trial
15	ram@gmail.com	$2b$10$kJBQij64fmlYjWsBBgPCAOfKZX3nXKokBjhPfWFoTTwF/cvAkCGXK	teacher	2025-11-09 15:14:03.13311+05:45	Ram	ram	\N	\N	active	\N	2025-11-09 15:14:03.13311	babef563-6d35-4fac-8fc8-59bc91f21bac	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	pending
33	roxy@gmail.com	$2b$10$Lzvw0orUKB9E5fc5y.kgkO8iKN0pOpx9Ai6AElGqhA6nWJf14I1r6	student	2025-11-12 11:29:20.557902+05:45	Roxy	Moxie	\N	\N	active	\N	2025-11-12 11:32:26.97217	06f249d1-a50b-488c-a3a4-766e74e39111	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	pending_approval
35	hari@gmail.com	$2b$10$UZwuGDImHNhI2JKnmIXCDukU945iI2Ytvu99RO6.aY17oQoaU35DG	student	2025-11-13 19:42:37.189366+05:45	Hari	Wagle	\N	\N	active	\N	2025-11-13 19:42:37.189366	840744ab-c251-4910-b91e-ad6bb704dbab	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	pending
48	sita@gmail.com	$2b$10$sUKC/LMUZLKXuFnCeLJuKeUp0XN4nGlqzairUZm9B7BjS08f8vdim	student	2025-11-26 07:17:18.608656+05:45	Sita	Ram	\N	\N	active	\N	2025-11-26 07:22:37.081806	490127c8-6872-416c-90be-efa74529e22c	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	active
50	subit@gmail.com	$2b$10$6rLBMU0EDkIIr4AkKzlq2eKvDkpZHlNoAghJgZS1JTq7/YU65O02K	teacher	2025-11-26 12:04:52.807021+05:45	Subit	Timalsina	\N	\N	active	\N	2025-11-26 12:42:56.970023	c1d14896-a778-4345-8872-a095146090fc	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	pending
51	rukesh@gmail.com	$2b$10$dAkgrEljehsCfuiy448owuagaV.tZlgdJSXoNo0YdcN7MSftQOW6a	teacher	2025-11-26 12:56:16.155427+05:45	Rukesh	Shrestha	\N	\N	active	\N	2025-11-26 12:57:05.550544	74453d98-3c6b-43e6-be9a-58713649e01a	f	f	\N	\N	0	\N	\N	\N	{}	UTC	en	f	pending
\.


--
-- TOC entry 5879 (class 0 OID 22196)
-- Dependencies: 298
-- Data for Name: weekly_syllabus; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.weekly_syllabus (id, uuid, course_id, week_number, term_number, title, description, content, student_booklet_url, teacher_lesson_plan_url, is_active, created_at, updated_at, is_deleted) FROM stdin;
1	5965216e-c1bd-42c9-a4ce-f7fe5394bcb6	12	1	1	Course 1	This is a good course	This is content?	uploads\\student_booklets\\student_booklet_mieabt5chld4qmvgy3o.pdf	uploads\\teacher_lesson_plans\\teacher_lesson_plan_miead4uscbiubig90xg.pdf	t	2025-11-25 13:37:41.268305+05:45	2025-11-25 13:45:29.095298+05:45	f
2	79f45016-c2ce-42eb-8178-0a69c827f0d9	14	28	3	Introduction to Physics	This is for physics	This is good.	\N	\N	t	2025-11-25 13:55:56.977701+05:45	2025-11-25 13:55:56.977701+05:45	f
3	1b3db336-6011-4d5b-9a03-f6d6d13eafe5	12	19	2	Test	Test	Test	\N	\N	t	2025-11-25 15:52:59.253366+05:45	2025-11-25 15:52:59.253366+05:45	f
\.


--
-- TOC entry 5926 (class 0 OID 0)
-- Dependencies: 247
-- Name: assignments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.assignments_id_seq', 1, false);


--
-- TOC entry 5927 (class 0 OID 0)
-- Dependencies: 245
-- Name: attendance_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.attendance_id_seq', 1, false);


--
-- TOC entry 5928 (class 0 OID 0)
-- Dependencies: 271
-- Name: audit_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.audit_logs_id_seq', 1, false);


--
-- TOC entry 5929 (class 0 OID 0)
-- Dependencies: 235
-- Name: course_offerings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.course_offerings_id_seq', 13, true);


--
-- TOC entry 5930 (class 0 OID 0)
-- Dependencies: 291
-- Name: course_schedules_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.course_schedules_id_seq', 6, true);


--
-- TOC entry 5931 (class 0 OID 0)
-- Dependencies: 239
-- Name: course_sections_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.course_sections_id_seq', 1, false);


--
-- TOC entry 5932 (class 0 OID 0)
-- Dependencies: 233
-- Name: courses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.courses_id_seq', 14, true);


--
-- TOC entry 5933 (class 0 OID 0)
-- Dependencies: 229
-- Name: departments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.departments_id_seq', 1, false);


--
-- TOC entry 5934 (class 0 OID 0)
-- Dependencies: 237
-- Name: enrollments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.enrollments_id_seq', 1, false);


--
-- TOC entry 5935 (class 0 OID 0)
-- Dependencies: 267
-- Name: forum_replies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.forum_replies_id_seq', 1, false);


--
-- TOC entry 5936 (class 0 OID 0)
-- Dependencies: 265
-- Name: forum_threads_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.forum_threads_id_seq', 1, false);


--
-- TOC entry 5937 (class 0 OID 0)
-- Dependencies: 263
-- Name: forums_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.forums_id_seq', 1, false);


--
-- TOC entry 5938 (class 0 OID 0)
-- Dependencies: 225
-- Name: high_schools_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.high_schools_id_seq', 55, true);


--
-- TOC entry 5939 (class 0 OID 0)
-- Dependencies: 227
-- Name: institutions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.institutions_id_seq', 1, false);


--
-- TOC entry 5940 (class 0 OID 0)
-- Dependencies: 281
-- Name: interview_slots_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.interview_slots_id_seq', 1, false);


--
-- TOC entry 5941 (class 0 OID 0)
-- Dependencies: 243
-- Name: lesson_progress_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lesson_progress_id_seq', 1, false);


--
-- TOC entry 5942 (class 0 OID 0)
-- Dependencies: 241
-- Name: lessons_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lessons_id_seq', 1, false);


--
-- TOC entry 5943 (class 0 OID 0)
-- Dependencies: 261
-- Name: messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.messages_id_seq', 1, false);


--
-- TOC entry 5944 (class 0 OID 0)
-- Dependencies: 287
-- Name: milestones_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.milestones_id_seq', 5, true);


--
-- TOC entry 5945 (class 0 OID 0)
-- Dependencies: 259
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.notifications_id_seq', 1, false);


--
-- TOC entry 5946 (class 0 OID 0)
-- Dependencies: 277
-- Name: parent_guardian_details_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.parent_guardian_details_id_seq', 35, true);


--
-- TOC entry 5947 (class 0 OID 0)
-- Dependencies: 231
-- Name: programs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.programs_id_seq', 1, false);


--
-- TOC entry 5948 (class 0 OID 0)
-- Dependencies: 255
-- Name: quiz_attempts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quiz_attempts_id_seq', 1, false);


--
-- TOC entry 5949 (class 0 OID 0)
-- Dependencies: 253
-- Name: quiz_questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quiz_questions_id_seq', 1, false);


--
-- TOC entry 5950 (class 0 OID 0)
-- Dependencies: 257
-- Name: quiz_responses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quiz_responses_id_seq', 1, false);


--
-- TOC entry 5951 (class 0 OID 0)
-- Dependencies: 251
-- Name: quizzes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quizzes_id_seq', 1, false);


--
-- TOC entry 5952 (class 0 OID 0)
-- Dependencies: 293
-- Name: rooms_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.rooms_id_seq', 6, true);


--
-- TOC entry 5953 (class 0 OID 0)
-- Dependencies: 283
-- Name: student_interviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.student_interviews_id_seq', 36, true);


--
-- TOC entry 5954 (class 0 OID 0)
-- Dependencies: 279
-- Name: student_profile_details_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.student_profile_details_id_seq', 35, true);


--
-- TOC entry 5955 (class 0 OID 0)
-- Dependencies: 275
-- Name: student_subjects_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.student_subjects_id_seq', 343, true);


--
-- TOC entry 5956 (class 0 OID 0)
-- Dependencies: 223
-- Name: students_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.students_id_seq', 30, true);


--
-- TOC entry 5957 (class 0 OID 0)
-- Dependencies: 249
-- Name: submissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.submissions_id_seq', 1, false);


--
-- TOC entry 5958 (class 0 OID 0)
-- Dependencies: 295
-- Name: syllabi_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.syllabi_id_seq', 1, true);


--
-- TOC entry 5959 (class 0 OID 0)
-- Dependencies: 269
-- Name: system_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.system_settings_id_seq', 1, false);


--
-- TOC entry 5960 (class 0 OID 0)
-- Dependencies: 285
-- Name: teacher_interviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.teacher_interviews_id_seq', 24, true);


--
-- TOC entry 5961 (class 0 OID 0)
-- Dependencies: 289
-- Name: teacher_milestone_progress_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.teacher_milestone_progress_id_seq', 12, true);


--
-- TOC entry 5962 (class 0 OID 0)
-- Dependencies: 221
-- Name: teachers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.teachers_id_seq', 19, true);


--
-- TOC entry 5963 (class 0 OID 0)
-- Dependencies: 273
-- Name: user_sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.user_sessions_id_seq', 1, false);


--
-- TOC entry 5964 (class 0 OID 0)
-- Dependencies: 219
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 51, true);


--
-- TOC entry 5965 (class 0 OID 0)
-- Dependencies: 297
-- Name: weekly_syllabus_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.weekly_syllabus_id_seq', 3, true);


--
-- TOC entry 5418 (class 2606 OID 21457)
-- Name: assignments assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_pkey PRIMARY KEY (id);


--
-- TOC entry 5420 (class 2606 OID 21459)
-- Name: assignments assignments_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_uuid_key UNIQUE (uuid);


--
-- TOC entry 5410 (class 2606 OID 21416)
-- Name: attendance attendance_course_offering_id_student_id_date_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_course_offering_id_student_id_date_key UNIQUE (course_offering_id, student_id, date);


--
-- TOC entry 5412 (class 2606 OID 21412)
-- Name: attendance attendance_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_pkey PRIMARY KEY (id);


--
-- TOC entry 5414 (class 2606 OID 21414)
-- Name: attendance attendance_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_uuid_key UNIQUE (uuid);


--
-- TOC entry 5486 (class 2606 OID 21859)
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- TOC entry 5488 (class 2606 OID 21861)
-- Name: audit_logs audit_logs_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_uuid_key UNIQUE (uuid);


--
-- TOC entry 5376 (class 2606 OID 21246)
-- Name: course_offerings course_offerings_enrollment_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_enrollment_code_key UNIQUE (enrollment_code);


--
-- TOC entry 5378 (class 2606 OID 21242)
-- Name: course_offerings course_offerings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_pkey PRIMARY KEY (id);


--
-- TOC entry 5380 (class 2606 OID 21244)
-- Name: course_offerings course_offerings_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_uuid_key UNIQUE (uuid);


--
-- TOC entry 5544 (class 2606 OID 22132)
-- Name: course_schedules course_schedules_course_offering_id_day_of_week_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_schedules
    ADD CONSTRAINT course_schedules_course_offering_id_day_of_week_key UNIQUE (course_offering_id, day_of_week);


--
-- TOC entry 5546 (class 2606 OID 22130)
-- Name: course_schedules course_schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_schedules
    ADD CONSTRAINT course_schedules_pkey PRIMARY KEY (id);


--
-- TOC entry 5395 (class 2606 OID 21320)
-- Name: course_sections course_sections_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_sections
    ADD CONSTRAINT course_sections_pkey PRIMARY KEY (id);


--
-- TOC entry 5397 (class 2606 OID 21322)
-- Name: course_sections course_sections_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_sections
    ADD CONSTRAINT course_sections_uuid_key UNIQUE (uuid);


--
-- TOC entry 5369 (class 2606 OID 21203)
-- Name: courses courses_department_id_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_department_id_code_key UNIQUE (department_id, code);


--
-- TOC entry 5371 (class 2606 OID 21199)
-- Name: courses courses_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_pkey PRIMARY KEY (id);


--
-- TOC entry 5373 (class 2606 OID 21201)
-- Name: courses courses_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_uuid_key UNIQUE (uuid);


--
-- TOC entry 5354 (class 2606 OID 21124)
-- Name: departments departments_institution_id_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_institution_id_code_key UNIQUE (institution_id, code);


--
-- TOC entry 5356 (class 2606 OID 21120)
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- TOC entry 5358 (class 2606 OID 21122)
-- Name: departments departments_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_uuid_key UNIQUE (uuid);


--
-- TOC entry 5386 (class 2606 OID 21284)
-- Name: enrollments enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_pkey PRIMARY KEY (id);


--
-- TOC entry 5388 (class 2606 OID 21288)
-- Name: enrollments enrollments_student_id_course_offering_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_student_id_course_offering_id_key UNIQUE (student_id, course_offering_id);


--
-- TOC entry 5390 (class 2606 OID 21286)
-- Name: enrollments enrollments_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_uuid_key UNIQUE (uuid);


--
-- TOC entry 5478 (class 2606 OID 21800)
-- Name: forum_replies forum_replies_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_pkey PRIMARY KEY (id);


--
-- TOC entry 5480 (class 2606 OID 21802)
-- Name: forum_replies forum_replies_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_uuid_key UNIQUE (uuid);


--
-- TOC entry 5474 (class 2606 OID 21768)
-- Name: forum_threads forum_threads_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads
    ADD CONSTRAINT forum_threads_pkey PRIMARY KEY (id);


--
-- TOC entry 5476 (class 2606 OID 21770)
-- Name: forum_threads forum_threads_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads
    ADD CONSTRAINT forum_threads_uuid_key UNIQUE (uuid);


--
-- TOC entry 5470 (class 2606 OID 21729)
-- Name: forums forums_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums
    ADD CONSTRAINT forums_pkey PRIMARY KEY (id);


--
-- TOC entry 5472 (class 2606 OID 21731)
-- Name: forums forums_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums
    ADD CONSTRAINT forums_uuid_key UNIQUE (uuid);


--
-- TOC entry 5346 (class 2606 OID 21047)
-- Name: high_schools high_schools_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.high_schools
    ADD CONSTRAINT high_schools_pkey PRIMARY KEY (id);


--
-- TOC entry 5350 (class 2606 OID 21097)
-- Name: institutions institutions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_pkey PRIMARY KEY (id);


--
-- TOC entry 5352 (class 2606 OID 21099)
-- Name: institutions institutions_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_uuid_key UNIQUE (uuid);


--
-- TOC entry 5516 (class 2606 OID 21967)
-- Name: interview_slots interview_slots_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interview_slots
    ADD CONSTRAINT interview_slots_pkey PRIMARY KEY (id);


--
-- TOC entry 5404 (class 2606 OID 21376)
-- Name: lesson_progress lesson_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_pkey PRIMARY KEY (id);


--
-- TOC entry 5406 (class 2606 OID 21380)
-- Name: lesson_progress lesson_progress_student_id_lesson_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_student_id_lesson_id_key UNIQUE (student_id, lesson_id);


--
-- TOC entry 5408 (class 2606 OID 21378)
-- Name: lesson_progress lesson_progress_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_uuid_key UNIQUE (uuid);


--
-- TOC entry 5399 (class 2606 OID 21351)
-- Name: lessons lessons_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_pkey PRIMARY KEY (id);


--
-- TOC entry 5401 (class 2606 OID 21353)
-- Name: lessons lessons_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_uuid_key UNIQUE (uuid);


--
-- TOC entry 5466 (class 2606 OID 21697)
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- TOC entry 5468 (class 2606 OID 21699)
-- Name: messages messages_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_uuid_key UNIQUE (uuid);


--
-- TOC entry 5533 (class 2606 OID 22070)
-- Name: milestones milestones_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.milestones
    ADD CONSTRAINT milestones_pkey PRIMARY KEY (id);


--
-- TOC entry 5535 (class 2606 OID 22072)
-- Name: milestones milestones_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.milestones
    ADD CONSTRAINT milestones_uuid_key UNIQUE (uuid);


--
-- TOC entry 5459 (class 2606 OID 21664)
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- TOC entry 5461 (class 2606 OID 21666)
-- Name: notifications notifications_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_uuid_key UNIQUE (uuid);


--
-- TOC entry 5506 (class 2606 OID 21928)
-- Name: parent_guardian_details parent_guardian_details_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_guardian_details
    ADD CONSTRAINT parent_guardian_details_pkey PRIMARY KEY (id);


--
-- TOC entry 5363 (class 2606 OID 21165)
-- Name: programs programs_institution_id_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_institution_id_code_key UNIQUE (institution_id, code);


--
-- TOC entry 5365 (class 2606 OID 21161)
-- Name: programs programs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_pkey PRIMARY KEY (id);


--
-- TOC entry 5367 (class 2606 OID 21163)
-- Name: programs programs_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_uuid_key UNIQUE (uuid);


--
-- TOC entry 5444 (class 2606 OID 21588)
-- Name: quiz_attempts quiz_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_pkey PRIMARY KEY (id);


--
-- TOC entry 5446 (class 2606 OID 21592)
-- Name: quiz_attempts quiz_attempts_quiz_id_student_id_attempt_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_quiz_id_student_id_attempt_number_key UNIQUE (quiz_id, student_id, attempt_number);


--
-- TOC entry 5448 (class 2606 OID 21590)
-- Name: quiz_attempts quiz_attempts_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_uuid_key UNIQUE (uuid);


--
-- TOC entry 5438 (class 2606 OID 21562)
-- Name: quiz_questions quiz_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_pkey PRIMARY KEY (id);


--
-- TOC entry 5440 (class 2606 OID 21564)
-- Name: quiz_questions quiz_questions_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_uuid_key UNIQUE (uuid);


--
-- TOC entry 5450 (class 2606 OID 21623)
-- Name: quiz_responses quiz_responses_attempt_id_question_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_attempt_id_question_id_key UNIQUE (attempt_id, question_id);


--
-- TOC entry 5452 (class 2606 OID 21619)
-- Name: quiz_responses quiz_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_pkey PRIMARY KEY (id);


--
-- TOC entry 5454 (class 2606 OID 21621)
-- Name: quiz_responses quiz_responses_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_uuid_key UNIQUE (uuid);


--
-- TOC entry 5434 (class 2606 OID 21531)
-- Name: quizzes quizzes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_pkey PRIMARY KEY (id);


--
-- TOC entry 5436 (class 2606 OID 21533)
-- Name: quizzes quizzes_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_uuid_key UNIQUE (uuid);


--
-- TOC entry 5549 (class 2606 OID 22161)
-- Name: rooms rooms_campus_room_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_campus_room_number_key UNIQUE (campus, room_number);


--
-- TOC entry 5551 (class 2606 OID 22159)
-- Name: rooms rooms_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_pkey PRIMARY KEY (id);


--
-- TOC entry 5518 (class 2606 OID 21999)
-- Name: student_interviews student_interviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT student_interviews_pkey PRIMARY KEY (id);


--
-- TOC entry 5520 (class 2606 OID 22001)
-- Name: student_interviews student_interviews_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT student_interviews_uuid_key UNIQUE (uuid);


--
-- TOC entry 5510 (class 2606 OID 21947)
-- Name: student_profile_details student_profile_details_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_profile_details
    ADD CONSTRAINT student_profile_details_pkey PRIMARY KEY (id);


--
-- TOC entry 5502 (class 2606 OID 21910)
-- Name: student_subjects student_subjects_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_subjects
    ADD CONSTRAINT student_subjects_pkey PRIMARY KEY (id);


--
-- TOC entry 5340 (class 2606 OID 20968)
-- Name: students students_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_pkey PRIMARY KEY (id);


--
-- TOC entry 5342 (class 2606 OID 20970)
-- Name: students students_student_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_student_id_key UNIQUE (student_id);


--
-- TOC entry 5344 (class 2606 OID 21057)
-- Name: students students_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_uuid_key UNIQUE (uuid);


--
-- TOC entry 5427 (class 2606 OID 21489)
-- Name: submissions submissions_assignment_id_student_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_assignment_id_student_id_key UNIQUE (assignment_id, student_id);


--
-- TOC entry 5429 (class 2606 OID 21485)
-- Name: submissions submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_pkey PRIMARY KEY (id);


--
-- TOC entry 5431 (class 2606 OID 21487)
-- Name: submissions submissions_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_uuid_key UNIQUE (uuid);


--
-- TOC entry 5555 (class 2606 OID 22184)
-- Name: syllabi syllabi_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.syllabi
    ADD CONSTRAINT syllabi_pkey PRIMARY KEY (id);


--
-- TOC entry 5557 (class 2606 OID 22186)
-- Name: syllabi syllabi_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.syllabi
    ADD CONSTRAINT syllabi_uuid_key UNIQUE (uuid);


--
-- TOC entry 5482 (class 2606 OID 21840)
-- Name: system_settings system_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_settings
    ADD CONSTRAINT system_settings_pkey PRIMARY KEY (id);


--
-- TOC entry 5484 (class 2606 OID 21842)
-- Name: system_settings system_settings_setting_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_settings
    ADD CONSTRAINT system_settings_setting_key_key UNIQUE (setting_key);


--
-- TOC entry 5528 (class 2606 OID 22031)
-- Name: teacher_interviews teacher_interviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_interviews
    ADD CONSTRAINT teacher_interviews_pkey PRIMARY KEY (id);


--
-- TOC entry 5530 (class 2606 OID 22033)
-- Name: teacher_interviews teacher_interviews_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_interviews
    ADD CONSTRAINT teacher_interviews_uuid_key UNIQUE (uuid);


--
-- TOC entry 5538 (class 2606 OID 22089)
-- Name: teacher_milestone_progress teacher_milestone_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_milestone_progress
    ADD CONSTRAINT teacher_milestone_progress_pkey PRIMARY KEY (id);


--
-- TOC entry 5540 (class 2606 OID 22093)
-- Name: teacher_milestone_progress teacher_milestone_progress_teacher_id_milestone_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_milestone_progress
    ADD CONSTRAINT teacher_milestone_progress_teacher_id_milestone_id_key UNIQUE (teacher_id, milestone_id);


--
-- TOC entry 5542 (class 2606 OID 22091)
-- Name: teacher_milestone_progress teacher_milestone_progress_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_milestone_progress
    ADD CONSTRAINT teacher_milestone_progress_uuid_key UNIQUE (uuid);


--
-- TOC entry 5331 (class 2606 OID 20948)
-- Name: teachers teachers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers
    ADD CONSTRAINT teachers_pkey PRIMARY KEY (id);


--
-- TOC entry 5333 (class 2606 OID 20950)
-- Name: teachers teachers_teacher_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers
    ADD CONSTRAINT teachers_teacher_id_key UNIQUE (teacher_id);


--
-- TOC entry 5335 (class 2606 OID 21021)
-- Name: teachers teachers_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers
    ADD CONSTRAINT teachers_uuid_key UNIQUE (uuid);


--
-- TOC entry 5522 (class 2606 OID 22009)
-- Name: student_interviews unique_event_uri; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT unique_event_uri UNIQUE (event_uri);


--
-- TOC entry 5508 (class 2606 OID 22048)
-- Name: parent_guardian_details unique_parent_guardian_student_id; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_guardian_details
    ADD CONSTRAINT unique_parent_guardian_student_id UNIQUE (student_id);


--
-- TOC entry 5512 (class 2606 OID 22046)
-- Name: student_profile_details unique_student_profile_details_student_id; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_profile_details
    ADD CONSTRAINT unique_student_profile_details_student_id UNIQUE (student_id);


--
-- TOC entry 5504 (class 2606 OID 22050)
-- Name: student_subjects unique_student_subject; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_subjects
    ADD CONSTRAINT unique_student_subject UNIQUE (student_id, subject_name);


--
-- TOC entry 5524 (class 2606 OID 22011)
-- Name: student_interviews unique_student_time; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT unique_student_time UNIQUE (student_id, start_time);


--
-- TOC entry 5496 (class 2606 OID 21884)
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- TOC entry 5498 (class 2606 OID 21888)
-- Name: user_sessions user_sessions_refresh_token_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_refresh_token_key UNIQUE (refresh_token);


--
-- TOC entry 5500 (class 2606 OID 21886)
-- Name: user_sessions user_sessions_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_uuid_key UNIQUE (uuid);


--
-- TOC entry 5322 (class 2606 OID 20932)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 5324 (class 2606 OID 20930)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 5326 (class 2606 OID 20992)
-- Name: users users_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_uuid_key UNIQUE (uuid);


--
-- TOC entry 5562 (class 2606 OID 22221)
-- Name: weekly_syllabus weekly_syllabus_course_id_week_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.weekly_syllabus
    ADD CONSTRAINT weekly_syllabus_course_id_week_number_key UNIQUE (course_id, week_number);


--
-- TOC entry 5564 (class 2606 OID 22217)
-- Name: weekly_syllabus weekly_syllabus_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.weekly_syllabus
    ADD CONSTRAINT weekly_syllabus_pkey PRIMARY KEY (id);


--
-- TOC entry 5566 (class 2606 OID 22219)
-- Name: weekly_syllabus weekly_syllabus_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.weekly_syllabus
    ADD CONSTRAINT weekly_syllabus_uuid_key UNIQUE (uuid);


--
-- TOC entry 5421 (class 1259 OID 21636)
-- Name: idx_assignments_course_offering_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_assignments_course_offering_id ON public.assignments USING btree (course_offering_id);


--
-- TOC entry 5422 (class 1259 OID 21635)
-- Name: idx_assignments_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_assignments_uuid ON public.assignments USING btree (uuid);


--
-- TOC entry 5415 (class 1259 OID 21432)
-- Name: idx_attendance_course_offering_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_attendance_course_offering_id ON public.attendance USING btree (course_offering_id);


--
-- TOC entry 5416 (class 1259 OID 21433)
-- Name: idx_attendance_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_attendance_student_id ON public.attendance USING btree (student_id);


--
-- TOC entry 5489 (class 1259 OID 21895)
-- Name: idx_audit_logs_action; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_logs_action ON public.audit_logs USING btree (action);


--
-- TOC entry 5490 (class 1259 OID 21897)
-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at);


--
-- TOC entry 5491 (class 1259 OID 21896)
-- Name: idx_audit_logs_table_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_logs_table_name ON public.audit_logs USING btree (table_name);


--
-- TOC entry 5492 (class 1259 OID 21894)
-- Name: idx_audit_logs_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);


--
-- TOC entry 5381 (class 1259 OID 21261)
-- Name: idx_course_offerings_course_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_offerings_course_id ON public.course_offerings USING btree (course_id);


--
-- TOC entry 5382 (class 1259 OID 21263)
-- Name: idx_course_offerings_enrollment_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_offerings_enrollment_code ON public.course_offerings USING btree (enrollment_code);


--
-- TOC entry 5383 (class 1259 OID 21262)
-- Name: idx_course_offerings_teacher_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_offerings_teacher_id ON public.course_offerings USING btree (teacher_id);


--
-- TOC entry 5384 (class 1259 OID 21260)
-- Name: idx_course_offerings_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_offerings_uuid ON public.course_offerings USING btree (uuid);


--
-- TOC entry 5547 (class 1259 OID 22139)
-- Name: idx_course_schedules_course_offering_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_schedules_course_offering_id ON public.course_schedules USING btree (course_offering_id);


--
-- TOC entry 5374 (class 1259 OID 21259)
-- Name: idx_courses_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_courses_uuid ON public.courses USING btree (uuid);


--
-- TOC entry 5359 (class 1259 OID 21138)
-- Name: idx_departments_institution_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_departments_institution_id ON public.departments USING btree (institution_id);


--
-- TOC entry 5360 (class 1259 OID 21137)
-- Name: idx_departments_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_departments_uuid ON public.departments USING btree (uuid);


--
-- TOC entry 5391 (class 1259 OID 21430)
-- Name: idx_enrollments_course_offering_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_enrollments_course_offering_id ON public.enrollments USING btree (course_offering_id);


--
-- TOC entry 5392 (class 1259 OID 21429)
-- Name: idx_enrollments_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_enrollments_student_id ON public.enrollments USING btree (student_id);


--
-- TOC entry 5393 (class 1259 OID 21428)
-- Name: idx_enrollments_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_enrollments_uuid ON public.enrollments USING btree (uuid);


--
-- TOC entry 5347 (class 1259 OID 21048)
-- Name: idx_high_schools_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_high_schools_name ON public.high_schools USING btree (name);


--
-- TOC entry 5348 (class 1259 OID 21136)
-- Name: idx_institutions_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_institutions_uuid ON public.institutions USING btree (uuid);


--
-- TOC entry 5513 (class 1259 OID 21979)
-- Name: idx_interview_slots_admin; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_interview_slots_admin ON public.interview_slots USING btree (admin_id);


--
-- TOC entry 5514 (class 1259 OID 21978)
-- Name: idx_interview_slots_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_interview_slots_date ON public.interview_slots USING btree (available_date);


--
-- TOC entry 5402 (class 1259 OID 21431)
-- Name: idx_lesson_progress_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_lesson_progress_student_id ON public.lesson_progress USING btree (student_id);


--
-- TOC entry 5462 (class 1259 OID 21824)
-- Name: idx_messages_recipient_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_recipient_id ON public.messages USING btree (recipient_id);


--
-- TOC entry 5463 (class 1259 OID 21823)
-- Name: idx_messages_sender_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_sender_id ON public.messages USING btree (sender_id);


--
-- TOC entry 5464 (class 1259 OID 21822)
-- Name: idx_messages_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_uuid ON public.messages USING btree (uuid);


--
-- TOC entry 5531 (class 1259 OID 22105)
-- Name: idx_milestones_order; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_milestones_order ON public.milestones USING btree (order_index);


--
-- TOC entry 5455 (class 1259 OID 21821)
-- Name: idx_notifications_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_created_at ON public.notifications USING btree (created_at);


--
-- TOC entry 5456 (class 1259 OID 21820)
-- Name: idx_notifications_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_user_id ON public.notifications USING btree (user_id);


--
-- TOC entry 5457 (class 1259 OID 21819)
-- Name: idx_notifications_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_uuid ON public.notifications USING btree (uuid);


--
-- TOC entry 5361 (class 1259 OID 21258)
-- Name: idx_programs_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_programs_uuid ON public.programs USING btree (uuid);


--
-- TOC entry 5441 (class 1259 OID 21641)
-- Name: idx_quiz_attempts_quiz_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_attempts_quiz_id ON public.quiz_attempts USING btree (quiz_id);


--
-- TOC entry 5442 (class 1259 OID 21642)
-- Name: idx_quiz_attempts_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_attempts_student_id ON public.quiz_attempts USING btree (student_id);


--
-- TOC entry 5432 (class 1259 OID 21640)
-- Name: idx_quizzes_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quizzes_uuid ON public.quizzes USING btree (uuid);


--
-- TOC entry 5336 (class 1259 OID 21075)
-- Name: idx_students_course_program; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_students_course_program ON public.students USING btree (course_program);


--
-- TOC entry 5337 (class 1259 OID 21076)
-- Name: idx_students_is_deleted; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_students_is_deleted ON public.students USING btree (is_deleted);


--
-- TOC entry 5338 (class 1259 OID 21074)
-- Name: idx_students_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_students_uuid ON public.students USING btree (uuid);


--
-- TOC entry 5423 (class 1259 OID 21638)
-- Name: idx_submissions_assignment_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_submissions_assignment_id ON public.submissions USING btree (assignment_id);


--
-- TOC entry 5424 (class 1259 OID 21639)
-- Name: idx_submissions_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_submissions_student_id ON public.submissions USING btree (student_id);


--
-- TOC entry 5425 (class 1259 OID 21637)
-- Name: idx_submissions_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_submissions_uuid ON public.submissions USING btree (uuid);


--
-- TOC entry 5552 (class 1259 OID 22193)
-- Name: idx_syllabi_course_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_syllabi_course_id ON public.syllabi USING btree (course_id);


--
-- TOC entry 5553 (class 1259 OID 22194)
-- Name: idx_syllabi_is_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_syllabi_is_active ON public.syllabi USING btree (is_active);


--
-- TOC entry 5525 (class 1259 OID 22040)
-- Name: idx_teacher_interviews_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teacher_interviews_status ON public.teacher_interviews USING btree (status);


--
-- TOC entry 5526 (class 1259 OID 22039)
-- Name: idx_teacher_interviews_teacher_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teacher_interviews_teacher_id ON public.teacher_interviews USING btree (teacher_id);


--
-- TOC entry 5536 (class 1259 OID 22106)
-- Name: idx_teacher_milestone_progress_teacher_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teacher_milestone_progress_teacher_id ON public.teacher_milestone_progress USING btree (teacher_id);


--
-- TOC entry 5327 (class 1259 OID 21031)
-- Name: idx_teachers_department; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teachers_department ON public.teachers USING btree (department);


--
-- TOC entry 5328 (class 1259 OID 21032)
-- Name: idx_teachers_is_deleted; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teachers_is_deleted ON public.teachers USING btree (is_deleted);


--
-- TOC entry 5329 (class 1259 OID 21030)
-- Name: idx_teachers_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teachers_uuid ON public.teachers USING btree (uuid);


--
-- TOC entry 5493 (class 1259 OID 21899)
-- Name: idx_user_sessions_refresh_token; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_sessions_refresh_token ON public.user_sessions USING btree (refresh_token);


--
-- TOC entry 5494 (class 1259 OID 21898)
-- Name: idx_user_sessions_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_sessions_user_id ON public.user_sessions USING btree (user_id);


--
-- TOC entry 5317 (class 1259 OID 21003)
-- Name: idx_users_email_verified; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_email_verified ON public.users USING btree (email_verified);


--
-- TOC entry 5318 (class 1259 OID 21005)
-- Name: idx_users_is_deleted; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_is_deleted ON public.users USING btree (is_deleted);


--
-- TOC entry 5319 (class 1259 OID 21004)
-- Name: idx_users_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_status ON public.users USING btree (status);


--
-- TOC entry 5320 (class 1259 OID 21002)
-- Name: idx_users_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_uuid ON public.users USING btree (uuid);


--
-- TOC entry 5558 (class 1259 OID 22228)
-- Name: idx_weekly_syllabus_course_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_weekly_syllabus_course_id ON public.weekly_syllabus USING btree (course_id);


--
-- TOC entry 5559 (class 1259 OID 22230)
-- Name: idx_weekly_syllabus_term_number; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_weekly_syllabus_term_number ON public.weekly_syllabus USING btree (term_number);


--
-- TOC entry 5560 (class 1259 OID 22229)
-- Name: idx_weekly_syllabus_week_number; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_weekly_syllabus_week_number ON public.weekly_syllabus USING btree (week_number);


--
-- TOC entry 5633 (class 2620 OID 21465)
-- Name: assignments update_assignments_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_assignments_updated_at BEFORE UPDATE ON public.assignments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5632 (class 2620 OID 21427)
-- Name: attendance update_attendance_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_attendance_updated_at BEFORE UPDATE ON public.attendance FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5627 (class 2620 OID 21257)
-- Name: course_offerings update_course_offerings_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_course_offerings_updated_at BEFORE UPDATE ON public.course_offerings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5649 (class 2620 OID 22138)
-- Name: course_schedules update_course_schedules_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_course_schedules_updated_at BEFORE UPDATE ON public.course_schedules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5629 (class 2620 OID 21328)
-- Name: course_sections update_course_sections_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_course_sections_updated_at BEFORE UPDATE ON public.course_sections FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5626 (class 2620 OID 21214)
-- Name: courses update_courses_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5624 (class 2620 OID 21135)
-- Name: departments update_departments_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5628 (class 2620 OID 21299)
-- Name: enrollments update_enrollments_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_enrollments_updated_at BEFORE UPDATE ON public.enrollments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5643 (class 2620 OID 21818)
-- Name: forum_replies update_forum_replies_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_forum_replies_updated_at BEFORE UPDATE ON public.forum_replies FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5642 (class 2620 OID 21781)
-- Name: forum_threads update_forum_threads_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_forum_threads_updated_at BEFORE UPDATE ON public.forum_threads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5641 (class 2620 OID 21742)
-- Name: forums update_forums_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_forums_updated_at BEFORE UPDATE ON public.forums FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5623 (class 2620 OID 21100)
-- Name: institutions update_institutions_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_institutions_updated_at BEFORE UPDATE ON public.institutions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5631 (class 2620 OID 21391)
-- Name: lesson_progress update_lesson_progress_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_lesson_progress_updated_at BEFORE UPDATE ON public.lesson_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5630 (class 2620 OID 21359)
-- Name: lessons update_lessons_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_lessons_updated_at BEFORE UPDATE ON public.lessons FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5640 (class 2620 OID 21710)
-- Name: messages update_messages_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_messages_updated_at BEFORE UPDATE ON public.messages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5647 (class 2620 OID 22073)
-- Name: milestones update_milestones_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_milestones_updated_at BEFORE UPDATE ON public.milestones FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5639 (class 2620 OID 21672)
-- Name: notifications update_notifications_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5625 (class 2620 OID 21176)
-- Name: programs update_programs_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_programs_updated_at BEFORE UPDATE ON public.programs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5637 (class 2620 OID 21603)
-- Name: quiz_attempts update_quiz_attempts_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_quiz_attempts_updated_at BEFORE UPDATE ON public.quiz_attempts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5636 (class 2620 OID 21570)
-- Name: quiz_questions update_quiz_questions_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_quiz_questions_updated_at BEFORE UPDATE ON public.quiz_questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5638 (class 2620 OID 21634)
-- Name: quiz_responses update_quiz_responses_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_quiz_responses_updated_at BEFORE UPDATE ON public.quiz_responses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5635 (class 2620 OID 21539)
-- Name: quizzes update_quizzes_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_quizzes_updated_at BEFORE UPDATE ON public.quizzes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5650 (class 2620 OID 22162)
-- Name: rooms update_rooms_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_rooms_updated_at BEFORE UPDATE ON public.rooms FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5646 (class 2620 OID 22007)
-- Name: student_interviews update_student_interviews_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_student_interviews_updated_at BEFORE UPDATE ON public.student_interviews FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5645 (class 2620 OID 21953)
-- Name: student_profile_details update_student_profile_details_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_student_profile_details_updated_at BEFORE UPDATE ON public.student_profile_details FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5622 (class 2620 OID 20976)
-- Name: students update_students_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5634 (class 2620 OID 21505)
-- Name: submissions update_submissions_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_submissions_updated_at BEFORE UPDATE ON public.submissions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5651 (class 2620 OID 22192)
-- Name: syllabi update_syllabi_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_syllabi_updated_at BEFORE UPDATE ON public.syllabi FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5644 (class 2620 OID 21843)
-- Name: system_settings update_system_settings_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON public.system_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5648 (class 2620 OID 22104)
-- Name: teacher_milestone_progress update_teacher_milestone_progress_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_teacher_milestone_progress_updated_at BEFORE UPDATE ON public.teacher_milestone_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5621 (class 2620 OID 20956)
-- Name: teachers update_teachers_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_teachers_updated_at BEFORE UPDATE ON public.teachers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5620 (class 2620 OID 20934)
-- Name: users update_users_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5652 (class 2620 OID 22227)
-- Name: weekly_syllabus update_weekly_syllabus_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_weekly_syllabus_updated_at BEFORE UPDATE ON public.weekly_syllabus FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5586 (class 2606 OID 21460)
-- Name: assignments assignments_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5584 (class 2606 OID 21417)
-- Name: attendance attendance_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5585 (class 2606 OID 21422)
-- Name: attendance attendance_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5606 (class 2606 OID 21862)
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5576 (class 2606 OID 21247)
-- Name: course_offerings course_offerings_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- TOC entry 5577 (class 2606 OID 21252)
-- Name: course_offerings course_offerings_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.teachers(id) ON DELETE CASCADE;


--
-- TOC entry 5617 (class 2606 OID 22133)
-- Name: course_schedules course_schedules_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_schedules
    ADD CONSTRAINT course_schedules_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5580 (class 2606 OID 21323)
-- Name: course_sections course_sections_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_sections
    ADD CONSTRAINT course_sections_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- TOC entry 5574 (class 2606 OID 21209)
-- Name: courses courses_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- TOC entry 5575 (class 2606 OID 21204)
-- Name: courses courses_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE CASCADE;


--
-- TOC entry 5570 (class 2606 OID 21130)
-- Name: departments departments_head_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_head_id_fkey FOREIGN KEY (head_id) REFERENCES public.teachers(id);


--
-- TOC entry 5571 (class 2606 OID 21125)
-- Name: departments departments_institution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_institution_id_fkey FOREIGN KEY (institution_id) REFERENCES public.institutions(id) ON DELETE CASCADE;


--
-- TOC entry 5578 (class 2606 OID 21294)
-- Name: enrollments enrollments_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5579 (class 2606 OID 21289)
-- Name: enrollments enrollments_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5603 (class 2606 OID 21808)
-- Name: forum_replies forum_replies_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- TOC entry 5604 (class 2606 OID 21813)
-- Name: forum_replies forum_replies_parent_reply_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_parent_reply_id_fkey FOREIGN KEY (parent_reply_id) REFERENCES public.forum_replies(id) ON DELETE SET NULL;


--
-- TOC entry 5605 (class 2606 OID 21803)
-- Name: forum_replies forum_replies_thread_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_thread_id_fkey FOREIGN KEY (thread_id) REFERENCES public.forum_threads(id) ON DELETE CASCADE;


--
-- TOC entry 5601 (class 2606 OID 21776)
-- Name: forum_threads forum_threads_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads
    ADD CONSTRAINT forum_threads_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- TOC entry 5602 (class 2606 OID 21771)
-- Name: forum_threads forum_threads_forum_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads
    ADD CONSTRAINT forum_threads_forum_id_fkey FOREIGN KEY (forum_id) REFERENCES public.forums(id) ON DELETE CASCADE;


--
-- TOC entry 5599 (class 2606 OID 21732)
-- Name: forums forums_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums
    ADD CONSTRAINT forums_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5600 (class 2606 OID 21737)
-- Name: forums forums_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums
    ADD CONSTRAINT forums_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- TOC entry 5611 (class 2606 OID 21968)
-- Name: interview_slots interview_slots_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interview_slots
    ADD CONSTRAINT interview_slots_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.users(id);


--
-- TOC entry 5612 (class 2606 OID 21973)
-- Name: interview_slots interview_slots_booked_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interview_slots
    ADD CONSTRAINT interview_slots_booked_by_fkey FOREIGN KEY (booked_by) REFERENCES public.users(id);


--
-- TOC entry 5582 (class 2606 OID 21386)
-- Name: lesson_progress lesson_progress_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


--
-- TOC entry 5583 (class 2606 OID 21381)
-- Name: lesson_progress lesson_progress_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5581 (class 2606 OID 21354)
-- Name: lessons lessons_section_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.course_sections(id) ON DELETE CASCADE;


--
-- TOC entry 5597 (class 2606 OID 21705)
-- Name: messages messages_recipient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5598 (class 2606 OID 21700)
-- Name: messages messages_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5596 (class 2606 OID 21667)
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5609 (class 2606 OID 21929)
-- Name: parent_guardian_details parent_guardian_details_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_guardian_details
    ADD CONSTRAINT parent_guardian_details_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5572 (class 2606 OID 21171)
-- Name: programs programs_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- TOC entry 5573 (class 2606 OID 21166)
-- Name: programs programs_institution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_institution_id_fkey FOREIGN KEY (institution_id) REFERENCES public.institutions(id) ON DELETE CASCADE;


--
-- TOC entry 5592 (class 2606 OID 21593)
-- Name: quiz_attempts quiz_attempts_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;


--
-- TOC entry 5593 (class 2606 OID 21598)
-- Name: quiz_attempts quiz_attempts_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5591 (class 2606 OID 21565)
-- Name: quiz_questions quiz_questions_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;


--
-- TOC entry 5594 (class 2606 OID 21624)
-- Name: quiz_responses quiz_responses_attempt_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES public.quiz_attempts(id) ON DELETE CASCADE;


--
-- TOC entry 5595 (class 2606 OID 21629)
-- Name: quiz_responses quiz_responses_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.quiz_questions(id) ON DELETE CASCADE;


--
-- TOC entry 5590 (class 2606 OID 21534)
-- Name: quizzes quizzes_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5613 (class 2606 OID 22002)
-- Name: student_interviews student_interviews_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT student_interviews_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5610 (class 2606 OID 21948)
-- Name: student_profile_details student_profile_details_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_profile_details
    ADD CONSTRAINT student_profile_details_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5608 (class 2606 OID 21911)
-- Name: student_subjects student_subjects_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_subjects
    ADD CONSTRAINT student_subjects_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5568 (class 2606 OID 21058)
-- Name: students students_high_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_high_school_id_fkey FOREIGN KEY (high_school_id) REFERENCES public.high_schools(id);


--
-- TOC entry 5569 (class 2606 OID 20971)
-- Name: students students_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5587 (class 2606 OID 21490)
-- Name: submissions submissions_assignment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_assignment_id_fkey FOREIGN KEY (assignment_id) REFERENCES public.assignments(id) ON DELETE CASCADE;


--
-- TOC entry 5588 (class 2606 OID 21500)
-- Name: submissions submissions_graded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_graded_by_fkey FOREIGN KEY (graded_by) REFERENCES public.users(id);


--
-- TOC entry 5589 (class 2606 OID 21495)
-- Name: submissions submissions_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5618 (class 2606 OID 22187)
-- Name: syllabi syllabi_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.syllabi
    ADD CONSTRAINT syllabi_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- TOC entry 5614 (class 2606 OID 22034)
-- Name: teacher_interviews teacher_interviews_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_interviews
    ADD CONSTRAINT teacher_interviews_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.teachers(id) ON DELETE CASCADE;


--
-- TOC entry 5615 (class 2606 OID 22099)
-- Name: teacher_milestone_progress teacher_milestone_progress_milestone_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_milestone_progress
    ADD CONSTRAINT teacher_milestone_progress_milestone_id_fkey FOREIGN KEY (milestone_id) REFERENCES public.milestones(id) ON DELETE CASCADE;


--
-- TOC entry 5616 (class 2606 OID 22094)
-- Name: teacher_milestone_progress teacher_milestone_progress_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_milestone_progress
    ADD CONSTRAINT teacher_milestone_progress_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.teachers(id) ON DELETE CASCADE;


--
-- TOC entry 5567 (class 2606 OID 20951)
-- Name: teachers teachers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers
    ADD CONSTRAINT teachers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5607 (class 2606 OID 21889)
-- Name: user_sessions user_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5619 (class 2606 OID 22222)
-- Name: weekly_syllabus weekly_syllabus_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.weekly_syllabus
    ADD CONSTRAINT weekly_syllabus_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


-- Completed on 2026-02-25 14:09:01

--
-- PostgreSQL database dump complete
--

\unrestrict BYD9dGjeCEhpMjYagryj1tn7uAHDl5xdO8HX5zLxypkcj5W8RA9Pr29AlIE2tV3

--
-- Database "postgres" dump
--

\connect postgres

--
-- PostgreSQL database dump
--

\restrict QjduKfd9InhMFMAU9AAMVoTRk7K4l20agOUNkdU23cqEGkJWMHFBd3FyRCIebBg

-- Dumped from database version 18.0
-- Dumped by pg_dump version 18.0

-- Started on 2026-02-25 14:09:01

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
-- TOC entry 287 (class 1255 OID 16408)
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
 $$;


ALTER FUNCTION public.update_updated_at_column() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 248 (class 1259 OID 16910)
-- Name: assignments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.assignments (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_offering_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    instructions text,
    due_date timestamp with time zone,
    total_points integer DEFAULT 100 NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    allow_late_submission boolean DEFAULT false NOT NULL,
    late_submission_penalty numeric(5,2),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.assignments OWNER TO postgres;

--
-- TOC entry 247 (class 1259 OID 16909)
-- Name: assignments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.assignments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.assignments_id_seq OWNER TO postgres;

--
-- TOC entry 5743 (class 0 OID 0)
-- Dependencies: 247
-- Name: assignments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.assignments_id_seq OWNED BY public.assignments.id;


--
-- TOC entry 246 (class 1259 OID 16868)
-- Name: attendance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.attendance (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_offering_id integer NOT NULL,
    student_id integer NOT NULL,
    date date NOT NULL,
    status character varying(20) NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT attendance_status_check CHECK (((status)::text = ANY ((ARRAY['present'::character varying, 'absent'::character varying, 'late'::character varying, 'excused'::character varying])::text[])))
);


ALTER TABLE public.attendance OWNER TO postgres;

--
-- TOC entry 245 (class 1259 OID 16867)
-- Name: attendance_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.attendance_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.attendance_id_seq OWNER TO postgres;

--
-- TOC entry 5744 (class 0 OID 0)
-- Dependencies: 245
-- Name: attendance_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.attendance_id_seq OWNED BY public.attendance.id;


--
-- TOC entry 272 (class 1259 OID 17320)
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id integer,
    action character varying(100) NOT NULL,
    table_name character varying(100) NOT NULL,
    record_id integer NOT NULL,
    old_values jsonb,
    new_values jsonb,
    ip_address inet,
    user_agent text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.audit_logs OWNER TO postgres;

--
-- TOC entry 271 (class 1259 OID 17319)
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.audit_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.audit_logs_id_seq OWNER TO postgres;

--
-- TOC entry 5745 (class 0 OID 0)
-- Dependencies: 271
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.audit_logs_id_seq OWNED BY public.audit_logs.id;


--
-- TOC entry 236 (class 1259 OID 16691)
-- Name: course_offerings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.course_offerings (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id integer NOT NULL,
    teacher_id integer NOT NULL,
    academic_year integer NOT NULL,
    term character varying(20) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    schedule jsonb,
    location character varying(255),
    max_capacity integer DEFAULT 30 NOT NULL,
    current_enrollment integer DEFAULT 0 NOT NULL,
    status character varying(20) DEFAULT 'planned'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    enrollment_code character varying(10),
    CONSTRAINT course_offerings_term_check CHECK (((term)::text = ANY ((ARRAY['fall'::character varying, 'spring'::character varying, 'summer'::character varying, 'winter'::character varying])::text[])))
);


ALTER TABLE public.course_offerings OWNER TO postgres;

--
-- TOC entry 235 (class 1259 OID 16690)
-- Name: course_offerings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.course_offerings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.course_offerings_id_seq OWNER TO postgres;

--
-- TOC entry 5746 (class 0 OID 0)
-- Dependencies: 235
-- Name: course_offerings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.course_offerings_id_seq OWNED BY public.course_offerings.id;


--
-- TOC entry 240 (class 1259 OID 16776)
-- Name: course_sections; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.course_sections (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    order_index integer NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.course_sections OWNER TO postgres;

--
-- TOC entry 239 (class 1259 OID 16775)
-- Name: course_sections_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.course_sections_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.course_sections_id_seq OWNER TO postgres;

--
-- TOC entry 5747 (class 0 OID 0)
-- Dependencies: 239
-- Name: course_sections_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.course_sections_id_seq OWNED BY public.course_sections.id;


--
-- TOC entry 234 (class 1259 OID 16653)
-- Name: courses; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.courses (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    program_id integer,
    department_id integer NOT NULL,
    code character varying(20) NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    credits integer DEFAULT 3 NOT NULL,
    level character varying(20) DEFAULT 'intermediate'::character varying,
    prerequisites text[],
    syllabus_url text,
    status character varying(20) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.courses OWNER TO postgres;

--
-- TOC entry 233 (class 1259 OID 16652)
-- Name: courses_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.courses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.courses_id_seq OWNER TO postgres;

--
-- TOC entry 5748 (class 0 OID 0)
-- Dependencies: 233
-- Name: courses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.courses_id_seq OWNED BY public.courses.id;


--
-- TOC entry 230 (class 1259 OID 16577)
-- Name: departments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.departments (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    institution_id integer NOT NULL,
    name character varying(100) NOT NULL,
    code character varying(20) NOT NULL,
    description text,
    head_id integer,
    status character varying(20) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.departments OWNER TO postgres;

--
-- TOC entry 229 (class 1259 OID 16576)
-- Name: departments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.departments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.departments_id_seq OWNER TO postgres;

--
-- TOC entry 5749 (class 0 OID 0)
-- Dependencies: 229
-- Name: departments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.departments_id_seq OWNED BY public.departments.id;


--
-- TOC entry 238 (class 1259 OID 16740)
-- Name: enrollments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.enrollments (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id integer NOT NULL,
    course_offering_id integer NOT NULL,
    enrollment_date date DEFAULT CURRENT_DATE NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying,
    grade character varying(2),
    grade_points numeric(3,2),
    feedback text,
    certificate_url text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.enrollments OWNER TO postgres;

--
-- TOC entry 237 (class 1259 OID 16739)
-- Name: enrollments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.enrollments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.enrollments_id_seq OWNER TO postgres;

--
-- TOC entry 5750 (class 0 OID 0)
-- Dependencies: 237
-- Name: enrollments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.enrollments_id_seq OWNED BY public.enrollments.id;


--
-- TOC entry 268 (class 1259 OID 17258)
-- Name: forum_replies; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.forum_replies (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    thread_id integer NOT NULL,
    content text NOT NULL,
    created_by integer NOT NULL,
    parent_reply_id integer,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.forum_replies OWNER TO postgres;

--
-- TOC entry 267 (class 1259 OID 17257)
-- Name: forum_replies_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.forum_replies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.forum_replies_id_seq OWNER TO postgres;

--
-- TOC entry 5751 (class 0 OID 0)
-- Dependencies: 267
-- Name: forum_replies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.forum_replies_id_seq OWNED BY public.forum_replies.id;


--
-- TOC entry 266 (class 1259 OID 17219)
-- Name: forum_threads; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.forum_threads (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    forum_id integer NOT NULL,
    title character varying(255) NOT NULL,
    content text NOT NULL,
    created_by integer NOT NULL,
    is_pinned boolean DEFAULT false NOT NULL,
    is_locked boolean DEFAULT false NOT NULL,
    view_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.forum_threads OWNER TO postgres;

--
-- TOC entry 265 (class 1259 OID 17218)
-- Name: forum_threads_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.forum_threads_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.forum_threads_id_seq OWNER TO postgres;

--
-- TOC entry 5752 (class 0 OID 0)
-- Dependencies: 265
-- Name: forum_threads_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.forum_threads_id_seq OWNED BY public.forum_threads.id;


--
-- TOC entry 264 (class 1259 OID 17187)
-- Name: forums; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.forums (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_offering_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    created_by integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.forums OWNER TO postgres;

--
-- TOC entry 263 (class 1259 OID 17186)
-- Name: forums_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.forums_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.forums_id_seq OWNER TO postgres;

--
-- TOC entry 5753 (class 0 OID 0)
-- Dependencies: 263
-- Name: forums_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.forums_id_seq OWNED BY public.forums.id;


--
-- TOC entry 226 (class 1259 OID 16509)
-- Name: high_schools; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.high_schools (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    suburb character varying(100),
    city character varying(100) DEFAULT 'Perth'::character varying,
    state character varying(100) DEFAULT 'Western Australia'::character varying,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.high_schools OWNER TO postgres;

--
-- TOC entry 225 (class 1259 OID 16508)
-- Name: high_schools_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.high_schools_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.high_schools_id_seq OWNER TO postgres;

--
-- TOC entry 5754 (class 0 OID 0)
-- Dependencies: 225
-- Name: high_schools_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.high_schools_id_seq OWNED BY public.high_schools.id;


--
-- TOC entry 228 (class 1259 OID 16553)
-- Name: institutions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.institutions (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    type character varying(50) NOT NULL,
    description text,
    address text,
    city character varying(100),
    state character varying(100),
    country character varying(100) DEFAULT 'United States'::character varying,
    postal_code character varying(20),
    phone character varying(20),
    email character varying(255),
    website character varying(255),
    logo_url text,
    status character varying(20) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT institutions_type_check CHECK (((type)::text = ANY ((ARRAY['school'::character varying, 'college'::character varying, 'university'::character varying, 'training_center'::character varying])::text[])))
);


ALTER TABLE public.institutions OWNER TO postgres;

--
-- TOC entry 227 (class 1259 OID 16552)
-- Name: institutions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.institutions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.institutions_id_seq OWNER TO postgres;

--
-- TOC entry 5755 (class 0 OID 0)
-- Dependencies: 227
-- Name: institutions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.institutions_id_seq OWNED BY public.institutions.id;


--
-- TOC entry 282 (class 1259 OID 17430)
-- Name: interview_slots; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.interview_slots (
    id integer NOT NULL,
    admin_id integer NOT NULL,
    available_date date NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    is_booked boolean DEFAULT false,
    booked_by integer,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.interview_slots OWNER TO postgres;

--
-- TOC entry 281 (class 1259 OID 17429)
-- Name: interview_slots_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.interview_slots_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.interview_slots_id_seq OWNER TO postgres;

--
-- TOC entry 5756 (class 0 OID 0)
-- Dependencies: 281
-- Name: interview_slots_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.interview_slots_id_seq OWNED BY public.interview_slots.id;


--
-- TOC entry 244 (class 1259 OID 16836)
-- Name: lesson_progress; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lesson_progress (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id integer NOT NULL,
    lesson_id integer NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completion_date timestamp with time zone,
    time_spent integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.lesson_progress OWNER TO postgres;

--
-- TOC entry 243 (class 1259 OID 16835)
-- Name: lesson_progress_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lesson_progress_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lesson_progress_id_seq OWNER TO postgres;

--
-- TOC entry 5757 (class 0 OID 0)
-- Dependencies: 243
-- Name: lesson_progress_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lesson_progress_id_seq OWNED BY public.lesson_progress.id;


--
-- TOC entry 242 (class 1259 OID 16805)
-- Name: lessons; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lessons (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    section_id integer NOT NULL,
    title character varying(255) NOT NULL,
    content text,
    video_url text,
    duration integer,
    order_index integer NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    is_preview boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.lessons OWNER TO postgres;

--
-- TOC entry 241 (class 1259 OID 16804)
-- Name: lessons_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lessons_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lessons_id_seq OWNER TO postgres;

--
-- TOC entry 5758 (class 0 OID 0)
-- Dependencies: 241
-- Name: lessons_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lessons_id_seq OWNED BY public.lessons.id;


--
-- TOC entry 262 (class 1259 OID 17149)
-- Name: messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.messages (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    sender_id integer NOT NULL,
    recipient_id integer NOT NULL,
    subject character varying(255),
    content text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    is_deleted_by_sender boolean DEFAULT false NOT NULL,
    is_deleted_by_recipient boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.messages OWNER TO postgres;

--
-- TOC entry 261 (class 1259 OID 17148)
-- Name: messages_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.messages_id_seq OWNER TO postgres;

--
-- TOC entry 5759 (class 0 OID 0)
-- Dependencies: 261
-- Name: messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.messages_id_seq OWNED BY public.messages.id;


--
-- TOC entry 260 (class 1259 OID 17119)
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id integer NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    type character varying(50) NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- TOC entry 259 (class 1259 OID 17118)
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notifications_id_seq OWNER TO postgres;

--
-- TOC entry 5760 (class 0 OID 0)
-- Dependencies: 259
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- TOC entry 278 (class 1259 OID 17392)
-- Name: parent_guardian_details; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.parent_guardian_details (
    id integer NOT NULL,
    student_id integer NOT NULL,
    full_name character varying(255) NOT NULL,
    phone_number character varying(20),
    email_address character varying(255),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.parent_guardian_details OWNER TO postgres;

--
-- TOC entry 277 (class 1259 OID 17391)
-- Name: parent_guardian_details_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.parent_guardian_details_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.parent_guardian_details_id_seq OWNER TO postgres;

--
-- TOC entry 5761 (class 0 OID 0)
-- Dependencies: 277
-- Name: parent_guardian_details_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.parent_guardian_details_id_seq OWNED BY public.parent_guardian_details.id;


--
-- TOC entry 232 (class 1259 OID 16615)
-- Name: programs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.programs (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    institution_id integer NOT NULL,
    department_id integer,
    name character varying(255) NOT NULL,
    code character varying(20) NOT NULL,
    type character varying(50) NOT NULL,
    duration_years integer NOT NULL,
    description text,
    status character varying(20) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT programs_type_check CHECK (((type)::text = ANY ((ARRAY['certificate'::character varying, 'diploma'::character varying, 'bachelor'::character varying, 'master'::character varying, 'doctorate'::character varying])::text[])))
);


ALTER TABLE public.programs OWNER TO postgres;

--
-- TOC entry 231 (class 1259 OID 16614)
-- Name: programs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.programs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.programs_id_seq OWNER TO postgres;

--
-- TOC entry 5762 (class 0 OID 0)
-- Dependencies: 231
-- Name: programs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.programs_id_seq OWNED BY public.programs.id;


--
-- TOC entry 256 (class 1259 OID 17047)
-- Name: quiz_attempts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_attempts (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id integer NOT NULL,
    student_id integer NOT NULL,
    attempt_number integer NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone,
    score numeric(5,2),
    max_score numeric(5,2),
    is_completed boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.quiz_attempts OWNER TO postgres;

--
-- TOC entry 255 (class 1259 OID 17046)
-- Name: quiz_attempts_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.quiz_attempts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quiz_attempts_id_seq OWNER TO postgres;

--
-- TOC entry 5763 (class 0 OID 0)
-- Dependencies: 255
-- Name: quiz_attempts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.quiz_attempts_id_seq OWNED BY public.quiz_attempts.id;


--
-- TOC entry 254 (class 1259 OID 17016)
-- Name: quiz_questions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_questions (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id integer NOT NULL,
    question_text text NOT NULL,
    question_type character varying(50) NOT NULL,
    options jsonb,
    correct_answer text,
    points integer DEFAULT 1 NOT NULL,
    order_index integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT quiz_questions_question_type_check CHECK (((question_type)::text = ANY ((ARRAY['multiple_choice'::character varying, 'true_false'::character varying, 'short_answer'::character varying, 'essay'::character varying])::text[])))
);


ALTER TABLE public.quiz_questions OWNER TO postgres;

--
-- TOC entry 253 (class 1259 OID 17015)
-- Name: quiz_questions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.quiz_questions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quiz_questions_id_seq OWNER TO postgres;

--
-- TOC entry 5764 (class 0 OID 0)
-- Dependencies: 253
-- Name: quiz_questions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.quiz_questions_id_seq OWNED BY public.quiz_questions.id;


--
-- TOC entry 258 (class 1259 OID 17080)
-- Name: quiz_responses; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_responses (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    attempt_id integer NOT NULL,
    question_id integer NOT NULL,
    response text,
    is_correct boolean,
    points_earned numeric(5,2),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.quiz_responses OWNER TO postgres;

--
-- TOC entry 257 (class 1259 OID 17079)
-- Name: quiz_responses_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.quiz_responses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quiz_responses_id_seq OWNER TO postgres;

--
-- TOC entry 5765 (class 0 OID 0)
-- Dependencies: 257
-- Name: quiz_responses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.quiz_responses_id_seq OWNED BY public.quiz_responses.id;


--
-- TOC entry 252 (class 1259 OID 16982)
-- Name: quizzes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quizzes (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    course_offering_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    instructions text,
    time_limit integer,
    allowed_attempts integer DEFAULT 1 NOT NULL,
    shuffle_questions boolean DEFAULT false NOT NULL,
    show_results boolean DEFAULT true NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    start_date timestamp with time zone,
    end_date timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.quizzes OWNER TO postgres;

--
-- TOC entry 251 (class 1259 OID 16981)
-- Name: quizzes_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.quizzes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quizzes_id_seq OWNER TO postgres;

--
-- TOC entry 5766 (class 0 OID 0)
-- Dependencies: 251
-- Name: quizzes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.quizzes_id_seq OWNED BY public.quizzes.id;


--
-- TOC entry 284 (class 1259 OID 17456)
-- Name: student_interviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.student_interviews (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id integer NOT NULL,
    event_uri text NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    status character varying(20) DEFAULT 'scheduled'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.student_interviews OWNER TO postgres;

--
-- TOC entry 283 (class 1259 OID 17455)
-- Name: student_interviews_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.student_interviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.student_interviews_id_seq OWNER TO postgres;

--
-- TOC entry 5767 (class 0 OID 0)
-- Dependencies: 283
-- Name: student_interviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.student_interviews_id_seq OWNED BY public.student_interviews.id;


--
-- TOC entry 280 (class 1259 OID 17410)
-- Name: student_profile_details; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.student_profile_details (
    id integer NOT NULL,
    student_id integer NOT NULL,
    academic_level character varying(50),
    dream_university_career text,
    school_awards_aiming text,
    learning_style text[],
    previous_tutoring_experience boolean DEFAULT false,
    previous_tutoring_good text,
    previous_tutoring_bad text,
    previous_tutoring_location text,
    passionate_about text,
    favourite_subject text,
    sports_played text,
    favourite_movie_tv text,
    dream_job text,
    proudest_achievement text,
    languages_spoken text[],
    fun_fact text,
    pets text,
    favourite_holiday text,
    preferred_music_genre text,
    siblings text,
    like_about_school text,
    free_time_activities text,
    has_job boolean DEFAULT false,
    tags text[],
    goal_atar numeric(5,2),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    availability jsonb
);


ALTER TABLE public.student_profile_details OWNER TO postgres;

--
-- TOC entry 279 (class 1259 OID 17409)
-- Name: student_profile_details_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.student_profile_details_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.student_profile_details_id_seq OWNER TO postgres;

--
-- TOC entry 5768 (class 0 OID 0)
-- Dependencies: 279
-- Name: student_profile_details_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.student_profile_details_id_seq OWNED BY public.student_profile_details.id;


--
-- TOC entry 276 (class 1259 OID 17376)
-- Name: student_subjects; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.student_subjects (
    id integer NOT NULL,
    student_id integer NOT NULL,
    subject_name character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.student_subjects OWNER TO postgres;

--
-- TOC entry 275 (class 1259 OID 17375)
-- Name: student_subjects_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.student_subjects_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.student_subjects_id_seq OWNER TO postgres;

--
-- TOC entry 5769 (class 0 OID 0)
-- Dependencies: 275
-- Name: student_subjects_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.student_subjects_id_seq OWNED BY public.student_subjects.id;


--
-- TOC entry 224 (class 1259 OID 16433)
-- Name: students; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.students (
    id integer NOT NULL,
    user_id integer NOT NULL,
    student_id character varying(20) NOT NULL,
    date_of_birth date,
    gender character varying(20),
    course_program character varying(100),
    year_or_semester character varying(20),
    section_or_batch character varying(20),
    guardian_contact character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    enrollment_number character varying(50),
    admission_date date,
    expected_graduation_date date,
    gpa numeric(3,2),
    academic_standing character varying(20),
    emergency_contact_name character varying(100),
    emergency_contact_phone character varying(20),
    emergency_contact_relation character varying(50),
    disabilities text[],
    special_needs text,
    is_deleted boolean DEFAULT false NOT NULL,
    high_school_id integer,
    home_address text,
    year_level character varying(10),
    interview_scheduled boolean DEFAULT false,
    interview_completed boolean DEFAULT false,
    trial_start_date timestamp without time zone,
    trial_end_date timestamp without time zone,
    is_paid boolean DEFAULT false,
    CONSTRAINT students_year_level_check CHECK (((year_level)::text = ANY ((ARRAY['10'::character varying, '11'::character varying, '12'::character varying])::text[])))
);


ALTER TABLE public.students OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 16432)
-- Name: students_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.students_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.students_id_seq OWNER TO postgres;

--
-- TOC entry 5770 (class 0 OID 0)
-- Dependencies: 223
-- Name: students_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.students_id_seq OWNED BY public.students.id;


--
-- TOC entry 250 (class 1259 OID 16942)
-- Name: submissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.submissions (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    assignment_id integer NOT NULL,
    student_id integer NOT NULL,
    submission_content text,
    attachment_url text,
    submission_date timestamp with time zone,
    grade character varying(2),
    score numeric(5,2),
    feedback text,
    graded_at timestamp with time zone,
    graded_by integer,
    status character varying(20) DEFAULT 'not_submitted'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.submissions OWNER TO postgres;

--
-- TOC entry 249 (class 1259 OID 16941)
-- Name: submissions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.submissions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.submissions_id_seq OWNER TO postgres;

--
-- TOC entry 5771 (class 0 OID 0)
-- Dependencies: 249
-- Name: submissions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.submissions_id_seq OWNED BY public.submissions.id;


--
-- TOC entry 270 (class 1259 OID 17301)
-- Name: system_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.system_settings (
    id integer NOT NULL,
    setting_key character varying(100) NOT NULL,
    setting_value text NOT NULL,
    description text,
    is_system boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.system_settings OWNER TO postgres;

--
-- TOC entry 269 (class 1259 OID 17300)
-- Name: system_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.system_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.system_settings_id_seq OWNER TO postgres;

--
-- TOC entry 5772 (class 0 OID 0)
-- Dependencies: 269
-- Name: system_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.system_settings_id_seq OWNED BY public.system_settings.id;


--
-- TOC entry 286 (class 1259 OID 17488)
-- Name: teacher_interviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teacher_interviews (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    teacher_id integer NOT NULL,
    event_uri text NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    status character varying(20) DEFAULT 'scheduled'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.teacher_interviews OWNER TO postgres;

--
-- TOC entry 285 (class 1259 OID 17487)
-- Name: teacher_interviews_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.teacher_interviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teacher_interviews_id_seq OWNER TO postgres;

--
-- TOC entry 5773 (class 0 OID 0)
-- Dependencies: 285
-- Name: teacher_interviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.teacher_interviews_id_seq OWNED BY public.teacher_interviews.id;


--
-- TOC entry 222 (class 1259 OID 16411)
-- Name: teachers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teachers (
    id integer NOT NULL,
    user_id integer NOT NULL,
    teacher_id character varying(20) NOT NULL,
    department character varying(100),
    specialization text,
    qualification character varying(100),
    experience_years integer,
    office_hours text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id character varying(50),
    designation character varying(100),
    bio text,
    profile_visibility character varying(20) DEFAULT 'public'::character varying,
    research_interests text[],
    publications jsonb DEFAULT '[]'::jsonb,
    social_links jsonb DEFAULT '{}'::jsonb,
    rating numeric(3,2) DEFAULT 0,
    total_ratings integer DEFAULT 0,
    is_deleted boolean DEFAULT false NOT NULL,
    interview_completed boolean DEFAULT false,
    training_completed boolean DEFAULT false,
    profile_completed boolean DEFAULT false,
    documents_submitted boolean DEFAULT false,
    approved boolean DEFAULT false,
    trial_start_date timestamp without time zone,
    trial_end_date timestamp without time zone,
    interview_scheduled boolean DEFAULT false
);


ALTER TABLE public.teachers OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 16410)
-- Name: teachers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.teachers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teachers_id_seq OWNER TO postgres;

--
-- TOC entry 5774 (class 0 OID 0)
-- Dependencies: 221
-- Name: teachers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.teachers_id_seq OWNED BY public.teachers.id;


--
-- TOC entry 274 (class 1259 OID 17343)
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_sessions (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id integer NOT NULL,
    refresh_token character varying(255) NOT NULL,
    device_info text,
    ip_address inet,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    is_revoked boolean DEFAULT false NOT NULL
);


ALTER TABLE public.user_sessions OWNER TO postgres;

--
-- TOC entry 273 (class 1259 OID 17342)
-- Name: user_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.user_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_sessions_id_seq OWNER TO postgres;

--
-- TOC entry 5775 (class 0 OID 0)
-- Dependencies: 273
-- Name: user_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.user_sessions_id_seq OWNED BY public.user_sessions.id;


--
-- TOC entry 220 (class 1259 OID 16390)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id integer NOT NULL,
    email character varying(100) NOT NULL,
    password character varying(100) NOT NULL,
    role character varying(20) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    first_name character varying(50),
    last_name character varying(50),
    phone_number character varying(20),
    profile_picture text,
    status character varying(20) DEFAULT 'active'::character varying,
    last_login timestamp without time zone,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    uuid uuid DEFAULT gen_random_uuid() NOT NULL,
    email_verified boolean DEFAULT false NOT NULL,
    phone_verified boolean DEFAULT false NOT NULL,
    last_login_ip inet,
    last_login_user_agent text,
    failed_login_attempts integer DEFAULT 0 NOT NULL,
    account_locked_until timestamp without time zone,
    password_reset_token character varying(255),
    password_reset_expires timestamp without time zone,
    preferences jsonb DEFAULT '{}'::jsonb,
    timezone character varying(50) DEFAULT 'UTC'::character varying,
    language character varying(10) DEFAULT 'en'::character varying,
    is_deleted boolean DEFAULT false NOT NULL,
    sign_up_status character varying(50) DEFAULT 'pending'::character varying,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['admin'::character varying, 'teacher'::character varying, 'student'::character varying])::text[]))),
    CONSTRAINT users_sign_up_status_check CHECK (((sign_up_status)::text = ANY ((ARRAY['pending'::character varying, 'interview_scheduled'::character varying, 'interview_completed'::character varying, 'active'::character varying, 'trial'::character varying, 'paid'::character varying, 'inactive'::character varying])::text[])))
);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 16389)
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- TOC entry 5776 (class 0 OID 0)
-- Dependencies: 219
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- TOC entry 5130 (class 2604 OID 16913)
-- Name: assignments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignments ALTER COLUMN id SET DEFAULT nextval('public.assignments_id_seq'::regclass);


--
-- TOC entry 5125 (class 2604 OID 16871)
-- Name: attendance id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance ALTER COLUMN id SET DEFAULT nextval('public.attendance_id_seq'::regclass);


--
-- TOC entry 5204 (class 2604 OID 17323)
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- TOC entry 5091 (class 2604 OID 16694)
-- Name: course_offerings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings ALTER COLUMN id SET DEFAULT nextval('public.course_offerings_id_seq'::regclass);


--
-- TOC entry 5106 (class 2604 OID 16779)
-- Name: course_sections id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_sections ALTER COLUMN id SET DEFAULT nextval('public.course_sections_id_seq'::regclass);


--
-- TOC entry 5083 (class 2604 OID 16656)
-- Name: courses id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses ALTER COLUMN id SET DEFAULT nextval('public.courses_id_seq'::regclass);


--
-- TOC entry 5071 (class 2604 OID 16580)
-- Name: departments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments ALTER COLUMN id SET DEFAULT nextval('public.departments_id_seq'::regclass);


--
-- TOC entry 5099 (class 2604 OID 16743)
-- Name: enrollments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments ALTER COLUMN id SET DEFAULT nextval('public.enrollments_id_seq'::regclass);


--
-- TOC entry 5195 (class 2604 OID 17261)
-- Name: forum_replies id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies ALTER COLUMN id SET DEFAULT nextval('public.forum_replies_id_seq'::regclass);


--
-- TOC entry 5187 (class 2604 OID 17222)
-- Name: forum_threads id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads ALTER COLUMN id SET DEFAULT nextval('public.forum_threads_id_seq'::regclass);


--
-- TOC entry 5182 (class 2604 OID 17190)
-- Name: forums id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums ALTER COLUMN id SET DEFAULT nextval('public.forums_id_seq'::regclass);


--
-- TOC entry 5059 (class 2604 OID 16512)
-- Name: high_schools id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.high_schools ALTER COLUMN id SET DEFAULT nextval('public.high_schools_id_seq'::regclass);


--
-- TOC entry 5064 (class 2604 OID 16556)
-- Name: institutions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.institutions ALTER COLUMN id SET DEFAULT nextval('public.institutions_id_seq'::regclass);


--
-- TOC entry 5219 (class 2604 OID 17433)
-- Name: interview_slots id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interview_slots ALTER COLUMN id SET DEFAULT nextval('public.interview_slots_id_seq'::regclass);


--
-- TOC entry 5119 (class 2604 OID 16839)
-- Name: lesson_progress id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress ALTER COLUMN id SET DEFAULT nextval('public.lesson_progress_id_seq'::regclass);


--
-- TOC entry 5112 (class 2604 OID 16808)
-- Name: lessons id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lessons ALTER COLUMN id SET DEFAULT nextval('public.lessons_id_seq'::regclass);


--
-- TOC entry 5174 (class 2604 OID 17152)
-- Name: messages id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages ALTER COLUMN id SET DEFAULT nextval('public.messages_id_seq'::regclass);


--
-- TOC entry 5168 (class 2604 OID 17122)
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- TOC entry 5213 (class 2604 OID 17395)
-- Name: parent_guardian_details id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_guardian_details ALTER COLUMN id SET DEFAULT nextval('public.parent_guardian_details_id_seq'::regclass);


--
-- TOC entry 5077 (class 2604 OID 16618)
-- Name: programs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs ALTER COLUMN id SET DEFAULT nextval('public.programs_id_seq'::regclass);


--
-- TOC entry 5159 (class 2604 OID 17050)
-- Name: quiz_attempts id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts ALTER COLUMN id SET DEFAULT nextval('public.quiz_attempts_id_seq'::regclass);


--
-- TOC entry 5153 (class 2604 OID 17019)
-- Name: quiz_questions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions ALTER COLUMN id SET DEFAULT nextval('public.quiz_questions_id_seq'::regclass);


--
-- TOC entry 5164 (class 2604 OID 17083)
-- Name: quiz_responses id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses ALTER COLUMN id SET DEFAULT nextval('public.quiz_responses_id_seq'::regclass);


--
-- TOC entry 5144 (class 2604 OID 16985)
-- Name: quizzes id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quizzes ALTER COLUMN id SET DEFAULT nextval('public.quizzes_id_seq'::regclass);


--
-- TOC entry 5222 (class 2604 OID 17459)
-- Name: student_interviews id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews ALTER COLUMN id SET DEFAULT nextval('public.student_interviews_id_seq'::regclass);


--
-- TOC entry 5215 (class 2604 OID 17413)
-- Name: student_profile_details id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_profile_details ALTER COLUMN id SET DEFAULT nextval('public.student_profile_details_id_seq'::regclass);


--
-- TOC entry 5211 (class 2604 OID 17379)
-- Name: student_subjects id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_subjects ALTER COLUMN id SET DEFAULT nextval('public.student_subjects_id_seq'::regclass);


--
-- TOC entry 5051 (class 2604 OID 16436)
-- Name: students id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students ALTER COLUMN id SET DEFAULT nextval('public.students_id_seq'::regclass);


--
-- TOC entry 5138 (class 2604 OID 16945)
-- Name: submissions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions ALTER COLUMN id SET DEFAULT nextval('public.submissions_id_seq'::regclass);


--
-- TOC entry 5200 (class 2604 OID 17304)
-- Name: system_settings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_settings ALTER COLUMN id SET DEFAULT nextval('public.system_settings_id_seq'::regclass);


--
-- TOC entry 5227 (class 2604 OID 17491)
-- Name: teacher_interviews id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_interviews ALTER COLUMN id SET DEFAULT nextval('public.teacher_interviews_id_seq'::regclass);


--
-- TOC entry 5035 (class 2604 OID 16414)
-- Name: teachers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers ALTER COLUMN id SET DEFAULT nextval('public.teachers_id_seq'::regclass);


--
-- TOC entry 5207 (class 2604 OID 17346)
-- Name: user_sessions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions ALTER COLUMN id SET DEFAULT nextval('public.user_sessions_id_seq'::regclass);


--
-- TOC entry 5022 (class 2604 OID 16393)
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- TOC entry 5699 (class 0 OID 16910)
-- Dependencies: 248
-- Data for Name: assignments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.assignments (id, uuid, course_offering_id, title, description, instructions, due_date, total_points, is_published, allow_late_submission, late_submission_penalty, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5697 (class 0 OID 16868)
-- Dependencies: 246
-- Data for Name: attendance; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.attendance (id, uuid, course_offering_id, student_id, date, status, notes, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5723 (class 0 OID 17320)
-- Dependencies: 272
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_logs (id, uuid, user_id, action, table_name, record_id, old_values, new_values, ip_address, user_agent, created_at) FROM stdin;
\.


--
-- TOC entry 5687 (class 0 OID 16691)
-- Dependencies: 236
-- Data for Name: course_offerings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.course_offerings (id, uuid, course_id, teacher_id, academic_year, term, start_date, end_date, schedule, location, max_capacity, current_enrollment, status, created_at, updated_at, is_deleted, enrollment_code) FROM stdin;
\.


--
-- TOC entry 5691 (class 0 OID 16776)
-- Dependencies: 240
-- Data for Name: course_sections; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.course_sections (id, uuid, course_id, title, description, order_index, is_published, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5685 (class 0 OID 16653)
-- Dependencies: 234
-- Data for Name: courses; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.courses (id, uuid, program_id, department_id, code, title, description, credits, level, prerequisites, syllabus_url, status, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5681 (class 0 OID 16577)
-- Dependencies: 230
-- Data for Name: departments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.departments (id, uuid, institution_id, name, code, description, head_id, status, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5689 (class 0 OID 16740)
-- Dependencies: 238
-- Data for Name: enrollments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.enrollments (id, uuid, student_id, course_offering_id, enrollment_date, status, grade, grade_points, feedback, certificate_url, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5719 (class 0 OID 17258)
-- Dependencies: 268
-- Data for Name: forum_replies; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.forum_replies (id, uuid, thread_id, content, created_by, parent_reply_id, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5717 (class 0 OID 17219)
-- Dependencies: 266
-- Data for Name: forum_threads; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.forum_threads (id, uuid, forum_id, title, content, created_by, is_pinned, is_locked, view_count, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5715 (class 0 OID 17187)
-- Dependencies: 264
-- Data for Name: forums; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.forums (id, uuid, course_offering_id, title, description, created_by, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5677 (class 0 OID 16509)
-- Dependencies: 226
-- Data for Name: high_schools; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.high_schools (id, name, suburb, city, state, is_active, created_at) FROM stdin;
1	Applecross Senior High School	Applecross	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
2	Aquinas College	Salter Point	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
3	Ballajura Community College	Ballajura	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
4	Balcatta Senior High School	Balcatta	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
5	Banksia Senior High School	Leederville	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
6	Bateman Senior College	Bateman	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
7	Belmont City College	Belmont	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
8	Bertram Secondary College	Bertram	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
9	Cannington Community College	Cannington	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
10	Carine Senior High School	Carine	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
11	Cecil Andrews Senior High School	Seville Grove	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
12	Churchlands Senior High School	Churchlands	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
13	City Beach Senior High School	City Beach	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
14	Collier Primary School	Collier	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
15	Comet Bay Primary School	Comet Bay	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
16	Coolbellup Community School	Coolbellup	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
17	Cottesloe Primary School	Cottesloe	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
18	Dianella Secondary College	Dianella	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
19	East Victoria Park Primary School	East Victoria Park	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
20	Embleton Primary School	Embleton	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
21	Floreat Park Primary School	Floreat	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
22	Girrawheen Senior High School	Girrawheen	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
23	Greenwood Senior High School	Greenwood	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
24	Hampton Park Primary School	Hampton Park	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
25	Helena Valley Primary School	Helena Valley	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
26	Highgate Primary School	Highgate	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
27	Inglewood Primary School	Inglewood	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
28	John Curtin College of the Arts	Fremantle	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
29	Kent Street Senior High School	Victoria Park	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
30	Kewdale Primary School	Kewdale	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
31	Lake Gwelup Primary School	Lake Gwelup	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
32	Leeming Senior High School	Leeming	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
33	Lynwood Senior High School	Lynwood	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
34	Majella Primary School	Kingsley	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
35	Mercy College	Koondoola	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
36	Mirrabooka Senior High School	Mirrabooka	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
37	Morley Senior High School	Morley	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
38	Mount Lawley Senior High School	Mount Lawley	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
39	Nedlands Primary School	Nedlands	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
40	North Beach Primary School	North Beach	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
41	Ocean Reef Senior High School	Ocean Reef	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
42	Padbury Primary School	Padbury	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
43	Palmyra Primary School	Palmyra	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
44	Parkerville Primary School	Parkerville	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
45	Perth Modern School	Subiaco	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
46	Rossmoyne Senior High School	Rossmoyne	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
47	Scarborough Senior High School	Scarborough	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
48	Shenton College	Shenton Park	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
49	South Perth Primary School	South Perth	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
50	Subiaco Primary School	Subiaco	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
51	Wanneroo Senior High School	Wanneroo	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
52	Warwick Senior High School	Warwick	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
53	Westminster Junior Primary School	Westminster	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
54	Woodlands Primary School	Woodlands	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
55	Other	\N	Perth	Western Australia	t	2025-10-30 13:12:49.572084+05:45
\.


--
-- TOC entry 5679 (class 0 OID 16553)
-- Dependencies: 228
-- Data for Name: institutions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.institutions (id, uuid, name, type, description, address, city, state, country, postal_code, phone, email, website, logo_url, status, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5733 (class 0 OID 17430)
-- Dependencies: 282
-- Data for Name: interview_slots; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.interview_slots (id, admin_id, available_date, start_time, end_time, is_booked, booked_by, created_at) FROM stdin;
\.


--
-- TOC entry 5695 (class 0 OID 16836)
-- Dependencies: 244
-- Data for Name: lesson_progress; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lesson_progress (id, uuid, student_id, lesson_id, is_completed, completion_date, time_spent, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5693 (class 0 OID 16805)
-- Dependencies: 242
-- Data for Name: lessons; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lessons (id, uuid, section_id, title, content, video_url, duration, order_index, is_published, is_preview, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5713 (class 0 OID 17149)
-- Dependencies: 262
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.messages (id, uuid, sender_id, recipient_id, subject, content, is_read, is_deleted_by_sender, is_deleted_by_recipient, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5711 (class 0 OID 17119)
-- Dependencies: 260
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.notifications (id, uuid, user_id, title, message, type, is_read, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5729 (class 0 OID 17392)
-- Dependencies: 278
-- Data for Name: parent_guardian_details; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.parent_guardian_details (id, student_id, full_name, phone_number, email_address, created_at) FROM stdin;
\.


--
-- TOC entry 5683 (class 0 OID 16615)
-- Dependencies: 232
-- Data for Name: programs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.programs (id, uuid, institution_id, department_id, name, code, type, duration_years, description, status, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5707 (class 0 OID 17047)
-- Dependencies: 256
-- Data for Name: quiz_attempts; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quiz_attempts (id, uuid, quiz_id, student_id, attempt_number, start_time, end_time, score, max_score, is_completed, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5705 (class 0 OID 17016)
-- Dependencies: 254
-- Data for Name: quiz_questions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quiz_questions (id, uuid, quiz_id, question_text, question_type, options, correct_answer, points, order_index, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5709 (class 0 OID 17080)
-- Dependencies: 258
-- Data for Name: quiz_responses; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quiz_responses (id, uuid, attempt_id, question_id, response, is_correct, points_earned, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5703 (class 0 OID 16982)
-- Dependencies: 252
-- Data for Name: quizzes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quizzes (id, uuid, course_offering_id, title, description, instructions, time_limit, allowed_attempts, shuffle_questions, show_results, is_published, start_date, end_date, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5735 (class 0 OID 17456)
-- Dependencies: 284
-- Data for Name: student_interviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.student_interviews (id, uuid, student_id, event_uri, start_time, end_time, status, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5731 (class 0 OID 17410)
-- Dependencies: 280
-- Data for Name: student_profile_details; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.student_profile_details (id, student_id, academic_level, dream_university_career, school_awards_aiming, learning_style, previous_tutoring_experience, previous_tutoring_good, previous_tutoring_bad, previous_tutoring_location, passionate_about, favourite_subject, sports_played, favourite_movie_tv, dream_job, proudest_achievement, languages_spoken, fun_fact, pets, favourite_holiday, preferred_music_genre, siblings, like_about_school, free_time_activities, has_job, tags, goal_atar, created_at, availability) FROM stdin;
\.


--
-- TOC entry 5727 (class 0 OID 17376)
-- Dependencies: 276
-- Data for Name: student_subjects; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.student_subjects (id, student_id, subject_name, created_at) FROM stdin;
\.


--
-- TOC entry 5675 (class 0 OID 16433)
-- Dependencies: 224
-- Data for Name: students; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.students (id, user_id, student_id, date_of_birth, gender, course_program, year_or_semester, section_or_batch, guardian_contact, created_at, updated_at, uuid, enrollment_number, admission_date, expected_graduation_date, gpa, academic_standing, emergency_contact_name, emergency_contact_phone, emergency_contact_relation, disabilities, special_needs, is_deleted, high_school_id, home_address, year_level, interview_scheduled, interview_completed, trial_start_date, trial_end_date, is_paid) FROM stdin;
\.


--
-- TOC entry 5701 (class 0 OID 16942)
-- Dependencies: 250
-- Data for Name: submissions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.submissions (id, uuid, assignment_id, student_id, submission_content, attachment_url, submission_date, grade, score, feedback, graded_at, graded_by, status, created_at, updated_at, is_deleted) FROM stdin;
\.


--
-- TOC entry 5721 (class 0 OID 17301)
-- Dependencies: 270
-- Data for Name: system_settings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.system_settings (id, setting_key, setting_value, description, is_system, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5737 (class 0 OID 17488)
-- Dependencies: 286
-- Data for Name: teacher_interviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.teacher_interviews (id, uuid, teacher_id, event_uri, start_time, end_time, status, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 5673 (class 0 OID 16411)
-- Dependencies: 222
-- Data for Name: teachers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.teachers (id, user_id, teacher_id, department, specialization, qualification, experience_years, office_hours, created_at, updated_at, uuid, employee_id, designation, bio, profile_visibility, research_interests, publications, social_links, rating, total_ratings, is_deleted, interview_completed, training_completed, profile_completed, documents_submitted, approved, trial_start_date, trial_end_date, interview_scheduled) FROM stdin;
\.


--
-- TOC entry 5725 (class 0 OID 17343)
-- Dependencies: 274
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_sessions (id, uuid, user_id, refresh_token, device_info, ip_address, expires_at, created_at, is_revoked) FROM stdin;
\.


--
-- TOC entry 5671 (class 0 OID 16390)
-- Dependencies: 220
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, email, password, role, created_at, first_name, last_name, phone_number, profile_picture, status, last_login, updated_at, uuid, email_verified, phone_verified, last_login_ip, last_login_user_agent, failed_login_attempts, account_locked_until, password_reset_token, password_reset_expires, preferences, timezone, language, is_deleted, sign_up_status) FROM stdin;
\.


--
-- TOC entry 5777 (class 0 OID 0)
-- Dependencies: 247
-- Name: assignments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.assignments_id_seq', 1, false);


--
-- TOC entry 5778 (class 0 OID 0)
-- Dependencies: 245
-- Name: attendance_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.attendance_id_seq', 1, false);


--
-- TOC entry 5779 (class 0 OID 0)
-- Dependencies: 271
-- Name: audit_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.audit_logs_id_seq', 1, false);


--
-- TOC entry 5780 (class 0 OID 0)
-- Dependencies: 235
-- Name: course_offerings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.course_offerings_id_seq', 1, false);


--
-- TOC entry 5781 (class 0 OID 0)
-- Dependencies: 239
-- Name: course_sections_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.course_sections_id_seq', 1, false);


--
-- TOC entry 5782 (class 0 OID 0)
-- Dependencies: 233
-- Name: courses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.courses_id_seq', 1, false);


--
-- TOC entry 5783 (class 0 OID 0)
-- Dependencies: 229
-- Name: departments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.departments_id_seq', 1, false);


--
-- TOC entry 5784 (class 0 OID 0)
-- Dependencies: 237
-- Name: enrollments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.enrollments_id_seq', 1, false);


--
-- TOC entry 5785 (class 0 OID 0)
-- Dependencies: 267
-- Name: forum_replies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.forum_replies_id_seq', 1, false);


--
-- TOC entry 5786 (class 0 OID 0)
-- Dependencies: 265
-- Name: forum_threads_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.forum_threads_id_seq', 1, false);


--
-- TOC entry 5787 (class 0 OID 0)
-- Dependencies: 263
-- Name: forums_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.forums_id_seq', 1, false);


--
-- TOC entry 5788 (class 0 OID 0)
-- Dependencies: 225
-- Name: high_schools_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.high_schools_id_seq', 55, true);


--
-- TOC entry 5789 (class 0 OID 0)
-- Dependencies: 227
-- Name: institutions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.institutions_id_seq', 1, false);


--
-- TOC entry 5790 (class 0 OID 0)
-- Dependencies: 281
-- Name: interview_slots_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.interview_slots_id_seq', 1, false);


--
-- TOC entry 5791 (class 0 OID 0)
-- Dependencies: 243
-- Name: lesson_progress_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lesson_progress_id_seq', 1, false);


--
-- TOC entry 5792 (class 0 OID 0)
-- Dependencies: 241
-- Name: lessons_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lessons_id_seq', 1, false);


--
-- TOC entry 5793 (class 0 OID 0)
-- Dependencies: 261
-- Name: messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.messages_id_seq', 1, false);


--
-- TOC entry 5794 (class 0 OID 0)
-- Dependencies: 259
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.notifications_id_seq', 1, false);


--
-- TOC entry 5795 (class 0 OID 0)
-- Dependencies: 277
-- Name: parent_guardian_details_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.parent_guardian_details_id_seq', 1, false);


--
-- TOC entry 5796 (class 0 OID 0)
-- Dependencies: 231
-- Name: programs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.programs_id_seq', 1, false);


--
-- TOC entry 5797 (class 0 OID 0)
-- Dependencies: 255
-- Name: quiz_attempts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quiz_attempts_id_seq', 1, false);


--
-- TOC entry 5798 (class 0 OID 0)
-- Dependencies: 253
-- Name: quiz_questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quiz_questions_id_seq', 1, false);


--
-- TOC entry 5799 (class 0 OID 0)
-- Dependencies: 257
-- Name: quiz_responses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quiz_responses_id_seq', 1, false);


--
-- TOC entry 5800 (class 0 OID 0)
-- Dependencies: 251
-- Name: quizzes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quizzes_id_seq', 1, false);


--
-- TOC entry 5801 (class 0 OID 0)
-- Dependencies: 283
-- Name: student_interviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.student_interviews_id_seq', 1, false);


--
-- TOC entry 5802 (class 0 OID 0)
-- Dependencies: 279
-- Name: student_profile_details_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.student_profile_details_id_seq', 1, false);


--
-- TOC entry 5803 (class 0 OID 0)
-- Dependencies: 275
-- Name: student_subjects_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.student_subjects_id_seq', 1, false);


--
-- TOC entry 5804 (class 0 OID 0)
-- Dependencies: 223
-- Name: students_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.students_id_seq', 1, false);


--
-- TOC entry 5805 (class 0 OID 0)
-- Dependencies: 249
-- Name: submissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.submissions_id_seq', 1, false);


--
-- TOC entry 5806 (class 0 OID 0)
-- Dependencies: 269
-- Name: system_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.system_settings_id_seq', 1, false);


--
-- TOC entry 5807 (class 0 OID 0)
-- Dependencies: 285
-- Name: teacher_interviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.teacher_interviews_id_seq', 1, false);


--
-- TOC entry 5808 (class 0 OID 0)
-- Dependencies: 221
-- Name: teachers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.teachers_id_seq', 1, false);


--
-- TOC entry 5809 (class 0 OID 0)
-- Dependencies: 273
-- Name: user_sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.user_sessions_id_seq', 1, false);


--
-- TOC entry 5810 (class 0 OID 0)
-- Dependencies: 219
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 1, false);


--
-- TOC entry 5341 (class 2606 OID 16932)
-- Name: assignments assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_pkey PRIMARY KEY (id);


--
-- TOC entry 5343 (class 2606 OID 16934)
-- Name: assignments assignments_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_uuid_key UNIQUE (uuid);


--
-- TOC entry 5333 (class 2606 OID 16891)
-- Name: attendance attendance_course_offering_id_student_id_date_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_course_offering_id_student_id_date_key UNIQUE (course_offering_id, student_id, date);


--
-- TOC entry 5335 (class 2606 OID 16887)
-- Name: attendance attendance_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_pkey PRIMARY KEY (id);


--
-- TOC entry 5337 (class 2606 OID 16889)
-- Name: attendance attendance_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_uuid_key UNIQUE (uuid);


--
-- TOC entry 5409 (class 2606 OID 17334)
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- TOC entry 5411 (class 2606 OID 17336)
-- Name: audit_logs audit_logs_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_uuid_key UNIQUE (uuid);


--
-- TOC entry 5299 (class 2606 OID 16721)
-- Name: course_offerings course_offerings_enrollment_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_enrollment_code_key UNIQUE (enrollment_code);


--
-- TOC entry 5301 (class 2606 OID 16717)
-- Name: course_offerings course_offerings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_pkey PRIMARY KEY (id);


--
-- TOC entry 5303 (class 2606 OID 16719)
-- Name: course_offerings course_offerings_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_uuid_key UNIQUE (uuid);


--
-- TOC entry 5318 (class 2606 OID 16795)
-- Name: course_sections course_sections_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_sections
    ADD CONSTRAINT course_sections_pkey PRIMARY KEY (id);


--
-- TOC entry 5320 (class 2606 OID 16797)
-- Name: course_sections course_sections_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_sections
    ADD CONSTRAINT course_sections_uuid_key UNIQUE (uuid);


--
-- TOC entry 5292 (class 2606 OID 16678)
-- Name: courses courses_department_id_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_department_id_code_key UNIQUE (department_id, code);


--
-- TOC entry 5294 (class 2606 OID 16674)
-- Name: courses courses_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_pkey PRIMARY KEY (id);


--
-- TOC entry 5296 (class 2606 OID 16676)
-- Name: courses courses_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_uuid_key UNIQUE (uuid);


--
-- TOC entry 5277 (class 2606 OID 16599)
-- Name: departments departments_institution_id_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_institution_id_code_key UNIQUE (institution_id, code);


--
-- TOC entry 5279 (class 2606 OID 16595)
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- TOC entry 5281 (class 2606 OID 16597)
-- Name: departments departments_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_uuid_key UNIQUE (uuid);


--
-- TOC entry 5309 (class 2606 OID 16759)
-- Name: enrollments enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_pkey PRIMARY KEY (id);


--
-- TOC entry 5311 (class 2606 OID 16763)
-- Name: enrollments enrollments_student_id_course_offering_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_student_id_course_offering_id_key UNIQUE (student_id, course_offering_id);


--
-- TOC entry 5313 (class 2606 OID 16761)
-- Name: enrollments enrollments_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_uuid_key UNIQUE (uuid);


--
-- TOC entry 5401 (class 2606 OID 17275)
-- Name: forum_replies forum_replies_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_pkey PRIMARY KEY (id);


--
-- TOC entry 5403 (class 2606 OID 17277)
-- Name: forum_replies forum_replies_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_uuid_key UNIQUE (uuid);


--
-- TOC entry 5397 (class 2606 OID 17243)
-- Name: forum_threads forum_threads_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads
    ADD CONSTRAINT forum_threads_pkey PRIMARY KEY (id);


--
-- TOC entry 5399 (class 2606 OID 17245)
-- Name: forum_threads forum_threads_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads
    ADD CONSTRAINT forum_threads_uuid_key UNIQUE (uuid);


--
-- TOC entry 5393 (class 2606 OID 17204)
-- Name: forums forums_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums
    ADD CONSTRAINT forums_pkey PRIMARY KEY (id);


--
-- TOC entry 5395 (class 2606 OID 17206)
-- Name: forums forums_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums
    ADD CONSTRAINT forums_uuid_key UNIQUE (uuid);


--
-- TOC entry 5269 (class 2606 OID 16522)
-- Name: high_schools high_schools_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.high_schools
    ADD CONSTRAINT high_schools_pkey PRIMARY KEY (id);


--
-- TOC entry 5273 (class 2606 OID 16572)
-- Name: institutions institutions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_pkey PRIMARY KEY (id);


--
-- TOC entry 5275 (class 2606 OID 16574)
-- Name: institutions institutions_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_uuid_key UNIQUE (uuid);


--
-- TOC entry 5433 (class 2606 OID 17442)
-- Name: interview_slots interview_slots_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interview_slots
    ADD CONSTRAINT interview_slots_pkey PRIMARY KEY (id);


--
-- TOC entry 5327 (class 2606 OID 16851)
-- Name: lesson_progress lesson_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_pkey PRIMARY KEY (id);


--
-- TOC entry 5329 (class 2606 OID 16855)
-- Name: lesson_progress lesson_progress_student_id_lesson_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_student_id_lesson_id_key UNIQUE (student_id, lesson_id);


--
-- TOC entry 5331 (class 2606 OID 16853)
-- Name: lesson_progress lesson_progress_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_uuid_key UNIQUE (uuid);


--
-- TOC entry 5322 (class 2606 OID 16826)
-- Name: lessons lessons_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_pkey PRIMARY KEY (id);


--
-- TOC entry 5324 (class 2606 OID 16828)
-- Name: lessons lessons_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_uuid_key UNIQUE (uuid);


--
-- TOC entry 5389 (class 2606 OID 17172)
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- TOC entry 5391 (class 2606 OID 17174)
-- Name: messages messages_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_uuid_key UNIQUE (uuid);


--
-- TOC entry 5382 (class 2606 OID 17139)
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- TOC entry 5384 (class 2606 OID 17141)
-- Name: notifications notifications_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_uuid_key UNIQUE (uuid);


--
-- TOC entry 5427 (class 2606 OID 17403)
-- Name: parent_guardian_details parent_guardian_details_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_guardian_details
    ADD CONSTRAINT parent_guardian_details_pkey PRIMARY KEY (id);


--
-- TOC entry 5286 (class 2606 OID 16640)
-- Name: programs programs_institution_id_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_institution_id_code_key UNIQUE (institution_id, code);


--
-- TOC entry 5288 (class 2606 OID 16636)
-- Name: programs programs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_pkey PRIMARY KEY (id);


--
-- TOC entry 5290 (class 2606 OID 16638)
-- Name: programs programs_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_uuid_key UNIQUE (uuid);


--
-- TOC entry 5367 (class 2606 OID 17063)
-- Name: quiz_attempts quiz_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_pkey PRIMARY KEY (id);


--
-- TOC entry 5369 (class 2606 OID 17067)
-- Name: quiz_attempts quiz_attempts_quiz_id_student_id_attempt_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_quiz_id_student_id_attempt_number_key UNIQUE (quiz_id, student_id, attempt_number);


--
-- TOC entry 5371 (class 2606 OID 17065)
-- Name: quiz_attempts quiz_attempts_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_uuid_key UNIQUE (uuid);


--
-- TOC entry 5361 (class 2606 OID 17037)
-- Name: quiz_questions quiz_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_pkey PRIMARY KEY (id);


--
-- TOC entry 5363 (class 2606 OID 17039)
-- Name: quiz_questions quiz_questions_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_uuid_key UNIQUE (uuid);


--
-- TOC entry 5373 (class 2606 OID 17098)
-- Name: quiz_responses quiz_responses_attempt_id_question_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_attempt_id_question_id_key UNIQUE (attempt_id, question_id);


--
-- TOC entry 5375 (class 2606 OID 17094)
-- Name: quiz_responses quiz_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_pkey PRIMARY KEY (id);


--
-- TOC entry 5377 (class 2606 OID 17096)
-- Name: quiz_responses quiz_responses_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_uuid_key UNIQUE (uuid);


--
-- TOC entry 5357 (class 2606 OID 17006)
-- Name: quizzes quizzes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_pkey PRIMARY KEY (id);


--
-- TOC entry 5359 (class 2606 OID 17008)
-- Name: quizzes quizzes_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_uuid_key UNIQUE (uuid);


--
-- TOC entry 5435 (class 2606 OID 17474)
-- Name: student_interviews student_interviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT student_interviews_pkey PRIMARY KEY (id);


--
-- TOC entry 5437 (class 2606 OID 17476)
-- Name: student_interviews student_interviews_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT student_interviews_uuid_key UNIQUE (uuid);


--
-- TOC entry 5429 (class 2606 OID 17422)
-- Name: student_profile_details student_profile_details_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_profile_details
    ADD CONSTRAINT student_profile_details_pkey PRIMARY KEY (id);


--
-- TOC entry 5425 (class 2606 OID 17385)
-- Name: student_subjects student_subjects_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_subjects
    ADD CONSTRAINT student_subjects_pkey PRIMARY KEY (id);


--
-- TOC entry 5263 (class 2606 OID 16443)
-- Name: students students_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_pkey PRIMARY KEY (id);


--
-- TOC entry 5265 (class 2606 OID 16445)
-- Name: students students_student_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_student_id_key UNIQUE (student_id);


--
-- TOC entry 5267 (class 2606 OID 16532)
-- Name: students students_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_uuid_key UNIQUE (uuid);


--
-- TOC entry 5350 (class 2606 OID 16964)
-- Name: submissions submissions_assignment_id_student_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_assignment_id_student_id_key UNIQUE (assignment_id, student_id);


--
-- TOC entry 5352 (class 2606 OID 16960)
-- Name: submissions submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_pkey PRIMARY KEY (id);


--
-- TOC entry 5354 (class 2606 OID 16962)
-- Name: submissions submissions_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_uuid_key UNIQUE (uuid);


--
-- TOC entry 5405 (class 2606 OID 17315)
-- Name: system_settings system_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_settings
    ADD CONSTRAINT system_settings_pkey PRIMARY KEY (id);


--
-- TOC entry 5407 (class 2606 OID 17317)
-- Name: system_settings system_settings_setting_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_settings
    ADD CONSTRAINT system_settings_setting_key_key UNIQUE (setting_key);


--
-- TOC entry 5445 (class 2606 OID 17506)
-- Name: teacher_interviews teacher_interviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_interviews
    ADD CONSTRAINT teacher_interviews_pkey PRIMARY KEY (id);


--
-- TOC entry 5447 (class 2606 OID 17508)
-- Name: teacher_interviews teacher_interviews_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_interviews
    ADD CONSTRAINT teacher_interviews_uuid_key UNIQUE (uuid);


--
-- TOC entry 5254 (class 2606 OID 16423)
-- Name: teachers teachers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers
    ADD CONSTRAINT teachers_pkey PRIMARY KEY (id);


--
-- TOC entry 5256 (class 2606 OID 16425)
-- Name: teachers teachers_teacher_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers
    ADD CONSTRAINT teachers_teacher_id_key UNIQUE (teacher_id);


--
-- TOC entry 5258 (class 2606 OID 16496)
-- Name: teachers teachers_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers
    ADD CONSTRAINT teachers_uuid_key UNIQUE (uuid);


--
-- TOC entry 5439 (class 2606 OID 17484)
-- Name: student_interviews unique_event_uri; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT unique_event_uri UNIQUE (event_uri);


--
-- TOC entry 5441 (class 2606 OID 17486)
-- Name: student_interviews unique_student_time; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT unique_student_time UNIQUE (student_id, start_time);


--
-- TOC entry 5419 (class 2606 OID 17359)
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- TOC entry 5421 (class 2606 OID 17363)
-- Name: user_sessions user_sessions_refresh_token_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_refresh_token_key UNIQUE (refresh_token);


--
-- TOC entry 5423 (class 2606 OID 17361)
-- Name: user_sessions user_sessions_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_uuid_key UNIQUE (uuid);


--
-- TOC entry 5245 (class 2606 OID 16407)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 5247 (class 2606 OID 16405)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 5249 (class 2606 OID 16467)
-- Name: users users_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_uuid_key UNIQUE (uuid);


--
-- TOC entry 5344 (class 1259 OID 17111)
-- Name: idx_assignments_course_offering_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_assignments_course_offering_id ON public.assignments USING btree (course_offering_id);


--
-- TOC entry 5345 (class 1259 OID 17110)
-- Name: idx_assignments_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_assignments_uuid ON public.assignments USING btree (uuid);


--
-- TOC entry 5338 (class 1259 OID 16907)
-- Name: idx_attendance_course_offering_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_attendance_course_offering_id ON public.attendance USING btree (course_offering_id);


--
-- TOC entry 5339 (class 1259 OID 16908)
-- Name: idx_attendance_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_attendance_student_id ON public.attendance USING btree (student_id);


--
-- TOC entry 5412 (class 1259 OID 17370)
-- Name: idx_audit_logs_action; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_logs_action ON public.audit_logs USING btree (action);


--
-- TOC entry 5413 (class 1259 OID 17372)
-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at);


--
-- TOC entry 5414 (class 1259 OID 17371)
-- Name: idx_audit_logs_table_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_logs_table_name ON public.audit_logs USING btree (table_name);


--
-- TOC entry 5415 (class 1259 OID 17369)
-- Name: idx_audit_logs_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);


--
-- TOC entry 5304 (class 1259 OID 16736)
-- Name: idx_course_offerings_course_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_offerings_course_id ON public.course_offerings USING btree (course_id);


--
-- TOC entry 5305 (class 1259 OID 16738)
-- Name: idx_course_offerings_enrollment_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_offerings_enrollment_code ON public.course_offerings USING btree (enrollment_code);


--
-- TOC entry 5306 (class 1259 OID 16737)
-- Name: idx_course_offerings_teacher_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_offerings_teacher_id ON public.course_offerings USING btree (teacher_id);


--
-- TOC entry 5307 (class 1259 OID 16735)
-- Name: idx_course_offerings_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_offerings_uuid ON public.course_offerings USING btree (uuid);


--
-- TOC entry 5297 (class 1259 OID 16734)
-- Name: idx_courses_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_courses_uuid ON public.courses USING btree (uuid);


--
-- TOC entry 5282 (class 1259 OID 16613)
-- Name: idx_departments_institution_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_departments_institution_id ON public.departments USING btree (institution_id);


--
-- TOC entry 5283 (class 1259 OID 16612)
-- Name: idx_departments_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_departments_uuid ON public.departments USING btree (uuid);


--
-- TOC entry 5314 (class 1259 OID 16905)
-- Name: idx_enrollments_course_offering_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_enrollments_course_offering_id ON public.enrollments USING btree (course_offering_id);


--
-- TOC entry 5315 (class 1259 OID 16904)
-- Name: idx_enrollments_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_enrollments_student_id ON public.enrollments USING btree (student_id);


--
-- TOC entry 5316 (class 1259 OID 16903)
-- Name: idx_enrollments_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_enrollments_uuid ON public.enrollments USING btree (uuid);


--
-- TOC entry 5270 (class 1259 OID 16523)
-- Name: idx_high_schools_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_high_schools_name ON public.high_schools USING btree (name);


--
-- TOC entry 5271 (class 1259 OID 16611)
-- Name: idx_institutions_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_institutions_uuid ON public.institutions USING btree (uuid);


--
-- TOC entry 5430 (class 1259 OID 17454)
-- Name: idx_interview_slots_admin; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_interview_slots_admin ON public.interview_slots USING btree (admin_id);


--
-- TOC entry 5431 (class 1259 OID 17453)
-- Name: idx_interview_slots_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_interview_slots_date ON public.interview_slots USING btree (available_date);


--
-- TOC entry 5325 (class 1259 OID 16906)
-- Name: idx_lesson_progress_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_lesson_progress_student_id ON public.lesson_progress USING btree (student_id);


--
-- TOC entry 5385 (class 1259 OID 17299)
-- Name: idx_messages_recipient_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_recipient_id ON public.messages USING btree (recipient_id);


--
-- TOC entry 5386 (class 1259 OID 17298)
-- Name: idx_messages_sender_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_sender_id ON public.messages USING btree (sender_id);


--
-- TOC entry 5387 (class 1259 OID 17297)
-- Name: idx_messages_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_uuid ON public.messages USING btree (uuid);


--
-- TOC entry 5378 (class 1259 OID 17296)
-- Name: idx_notifications_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_created_at ON public.notifications USING btree (created_at);


--
-- TOC entry 5379 (class 1259 OID 17295)
-- Name: idx_notifications_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_user_id ON public.notifications USING btree (user_id);


--
-- TOC entry 5380 (class 1259 OID 17294)
-- Name: idx_notifications_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_uuid ON public.notifications USING btree (uuid);


--
-- TOC entry 5284 (class 1259 OID 16733)
-- Name: idx_programs_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_programs_uuid ON public.programs USING btree (uuid);


--
-- TOC entry 5364 (class 1259 OID 17116)
-- Name: idx_quiz_attempts_quiz_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_attempts_quiz_id ON public.quiz_attempts USING btree (quiz_id);


--
-- TOC entry 5365 (class 1259 OID 17117)
-- Name: idx_quiz_attempts_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_attempts_student_id ON public.quiz_attempts USING btree (student_id);


--
-- TOC entry 5355 (class 1259 OID 17115)
-- Name: idx_quizzes_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quizzes_uuid ON public.quizzes USING btree (uuid);


--
-- TOC entry 5259 (class 1259 OID 16550)
-- Name: idx_students_course_program; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_students_course_program ON public.students USING btree (course_program);


--
-- TOC entry 5260 (class 1259 OID 16551)
-- Name: idx_students_is_deleted; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_students_is_deleted ON public.students USING btree (is_deleted);


--
-- TOC entry 5261 (class 1259 OID 16549)
-- Name: idx_students_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_students_uuid ON public.students USING btree (uuid);


--
-- TOC entry 5346 (class 1259 OID 17113)
-- Name: idx_submissions_assignment_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_submissions_assignment_id ON public.submissions USING btree (assignment_id);


--
-- TOC entry 5347 (class 1259 OID 17114)
-- Name: idx_submissions_student_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_submissions_student_id ON public.submissions USING btree (student_id);


--
-- TOC entry 5348 (class 1259 OID 17112)
-- Name: idx_submissions_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_submissions_uuid ON public.submissions USING btree (uuid);


--
-- TOC entry 5442 (class 1259 OID 17515)
-- Name: idx_teacher_interviews_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teacher_interviews_status ON public.teacher_interviews USING btree (status);


--
-- TOC entry 5443 (class 1259 OID 17514)
-- Name: idx_teacher_interviews_teacher_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teacher_interviews_teacher_id ON public.teacher_interviews USING btree (teacher_id);


--
-- TOC entry 5250 (class 1259 OID 16506)
-- Name: idx_teachers_department; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teachers_department ON public.teachers USING btree (department);


--
-- TOC entry 5251 (class 1259 OID 16507)
-- Name: idx_teachers_is_deleted; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teachers_is_deleted ON public.teachers USING btree (is_deleted);


--
-- TOC entry 5252 (class 1259 OID 16505)
-- Name: idx_teachers_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teachers_uuid ON public.teachers USING btree (uuid);


--
-- TOC entry 5416 (class 1259 OID 17374)
-- Name: idx_user_sessions_refresh_token; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_sessions_refresh_token ON public.user_sessions USING btree (refresh_token);


--
-- TOC entry 5417 (class 1259 OID 17373)
-- Name: idx_user_sessions_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_sessions_user_id ON public.user_sessions USING btree (user_id);


--
-- TOC entry 5240 (class 1259 OID 16478)
-- Name: idx_users_email_verified; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_email_verified ON public.users USING btree (email_verified);


--
-- TOC entry 5241 (class 1259 OID 16480)
-- Name: idx_users_is_deleted; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_is_deleted ON public.users USING btree (is_deleted);


--
-- TOC entry 5242 (class 1259 OID 16479)
-- Name: idx_users_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_status ON public.users USING btree (status);


--
-- TOC entry 5243 (class 1259 OID 16477)
-- Name: idx_users_uuid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_uuid ON public.users USING btree (uuid);


--
-- TOC entry 5509 (class 2620 OID 16940)
-- Name: assignments update_assignments_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_assignments_updated_at BEFORE UPDATE ON public.assignments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5508 (class 2620 OID 16902)
-- Name: attendance update_attendance_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_attendance_updated_at BEFORE UPDATE ON public.attendance FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5503 (class 2620 OID 16732)
-- Name: course_offerings update_course_offerings_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_course_offerings_updated_at BEFORE UPDATE ON public.course_offerings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5505 (class 2620 OID 16803)
-- Name: course_sections update_course_sections_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_course_sections_updated_at BEFORE UPDATE ON public.course_sections FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5502 (class 2620 OID 16689)
-- Name: courses update_courses_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5500 (class 2620 OID 16610)
-- Name: departments update_departments_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5504 (class 2620 OID 16774)
-- Name: enrollments update_enrollments_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_enrollments_updated_at BEFORE UPDATE ON public.enrollments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5519 (class 2620 OID 17293)
-- Name: forum_replies update_forum_replies_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_forum_replies_updated_at BEFORE UPDATE ON public.forum_replies FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5518 (class 2620 OID 17256)
-- Name: forum_threads update_forum_threads_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_forum_threads_updated_at BEFORE UPDATE ON public.forum_threads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5517 (class 2620 OID 17217)
-- Name: forums update_forums_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_forums_updated_at BEFORE UPDATE ON public.forums FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5499 (class 2620 OID 16575)
-- Name: institutions update_institutions_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_institutions_updated_at BEFORE UPDATE ON public.institutions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5507 (class 2620 OID 16866)
-- Name: lesson_progress update_lesson_progress_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_lesson_progress_updated_at BEFORE UPDATE ON public.lesson_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5506 (class 2620 OID 16834)
-- Name: lessons update_lessons_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_lessons_updated_at BEFORE UPDATE ON public.lessons FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5516 (class 2620 OID 17185)
-- Name: messages update_messages_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_messages_updated_at BEFORE UPDATE ON public.messages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5515 (class 2620 OID 17147)
-- Name: notifications update_notifications_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5501 (class 2620 OID 16651)
-- Name: programs update_programs_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_programs_updated_at BEFORE UPDATE ON public.programs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5513 (class 2620 OID 17078)
-- Name: quiz_attempts update_quiz_attempts_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_quiz_attempts_updated_at BEFORE UPDATE ON public.quiz_attempts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5512 (class 2620 OID 17045)
-- Name: quiz_questions update_quiz_questions_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_quiz_questions_updated_at BEFORE UPDATE ON public.quiz_questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5514 (class 2620 OID 17109)
-- Name: quiz_responses update_quiz_responses_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_quiz_responses_updated_at BEFORE UPDATE ON public.quiz_responses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5511 (class 2620 OID 17014)
-- Name: quizzes update_quizzes_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_quizzes_updated_at BEFORE UPDATE ON public.quizzes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5522 (class 2620 OID 17482)
-- Name: student_interviews update_student_interviews_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_student_interviews_updated_at BEFORE UPDATE ON public.student_interviews FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5521 (class 2620 OID 17428)
-- Name: student_profile_details update_student_profile_details_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_student_profile_details_updated_at BEFORE UPDATE ON public.student_profile_details FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5498 (class 2620 OID 16451)
-- Name: students update_students_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5510 (class 2620 OID 16980)
-- Name: submissions update_submissions_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_submissions_updated_at BEFORE UPDATE ON public.submissions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5520 (class 2620 OID 17318)
-- Name: system_settings update_system_settings_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON public.system_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5497 (class 2620 OID 16431)
-- Name: teachers update_teachers_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_teachers_updated_at BEFORE UPDATE ON public.teachers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5496 (class 2620 OID 16409)
-- Name: users update_users_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 5467 (class 2606 OID 16935)
-- Name: assignments assignments_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5465 (class 2606 OID 16892)
-- Name: attendance attendance_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5466 (class 2606 OID 16897)
-- Name: attendance attendance_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance
    ADD CONSTRAINT attendance_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5487 (class 2606 OID 17337)
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5457 (class 2606 OID 16722)
-- Name: course_offerings course_offerings_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- TOC entry 5458 (class 2606 OID 16727)
-- Name: course_offerings course_offerings_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_offerings
    ADD CONSTRAINT course_offerings_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.teachers(id) ON DELETE CASCADE;


--
-- TOC entry 5461 (class 2606 OID 16798)
-- Name: course_sections course_sections_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_sections
    ADD CONSTRAINT course_sections_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- TOC entry 5455 (class 2606 OID 16684)
-- Name: courses courses_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- TOC entry 5456 (class 2606 OID 16679)
-- Name: courses courses_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE CASCADE;


--
-- TOC entry 5451 (class 2606 OID 16605)
-- Name: departments departments_head_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_head_id_fkey FOREIGN KEY (head_id) REFERENCES public.teachers(id);


--
-- TOC entry 5452 (class 2606 OID 16600)
-- Name: departments departments_institution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_institution_id_fkey FOREIGN KEY (institution_id) REFERENCES public.institutions(id) ON DELETE CASCADE;


--
-- TOC entry 5459 (class 2606 OID 16769)
-- Name: enrollments enrollments_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5460 (class 2606 OID 16764)
-- Name: enrollments enrollments_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5484 (class 2606 OID 17283)
-- Name: forum_replies forum_replies_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- TOC entry 5485 (class 2606 OID 17288)
-- Name: forum_replies forum_replies_parent_reply_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_parent_reply_id_fkey FOREIGN KEY (parent_reply_id) REFERENCES public.forum_replies(id) ON DELETE SET NULL;


--
-- TOC entry 5486 (class 2606 OID 17278)
-- Name: forum_replies forum_replies_thread_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_replies
    ADD CONSTRAINT forum_replies_thread_id_fkey FOREIGN KEY (thread_id) REFERENCES public.forum_threads(id) ON DELETE CASCADE;


--
-- TOC entry 5482 (class 2606 OID 17251)
-- Name: forum_threads forum_threads_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads
    ADD CONSTRAINT forum_threads_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- TOC entry 5483 (class 2606 OID 17246)
-- Name: forum_threads forum_threads_forum_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forum_threads
    ADD CONSTRAINT forum_threads_forum_id_fkey FOREIGN KEY (forum_id) REFERENCES public.forums(id) ON DELETE CASCADE;


--
-- TOC entry 5480 (class 2606 OID 17207)
-- Name: forums forums_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums
    ADD CONSTRAINT forums_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5481 (class 2606 OID 17212)
-- Name: forums forums_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.forums
    ADD CONSTRAINT forums_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- TOC entry 5492 (class 2606 OID 17443)
-- Name: interview_slots interview_slots_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interview_slots
    ADD CONSTRAINT interview_slots_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.users(id);


--
-- TOC entry 5493 (class 2606 OID 17448)
-- Name: interview_slots interview_slots_booked_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interview_slots
    ADD CONSTRAINT interview_slots_booked_by_fkey FOREIGN KEY (booked_by) REFERENCES public.users(id);


--
-- TOC entry 5463 (class 2606 OID 16861)
-- Name: lesson_progress lesson_progress_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


--
-- TOC entry 5464 (class 2606 OID 16856)
-- Name: lesson_progress lesson_progress_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5462 (class 2606 OID 16829)
-- Name: lessons lessons_section_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.course_sections(id) ON DELETE CASCADE;


--
-- TOC entry 5478 (class 2606 OID 17180)
-- Name: messages messages_recipient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5479 (class 2606 OID 17175)
-- Name: messages messages_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5477 (class 2606 OID 17142)
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5490 (class 2606 OID 17404)
-- Name: parent_guardian_details parent_guardian_details_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_guardian_details
    ADD CONSTRAINT parent_guardian_details_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5453 (class 2606 OID 16646)
-- Name: programs programs_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- TOC entry 5454 (class 2606 OID 16641)
-- Name: programs programs_institution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_institution_id_fkey FOREIGN KEY (institution_id) REFERENCES public.institutions(id) ON DELETE CASCADE;


--
-- TOC entry 5473 (class 2606 OID 17068)
-- Name: quiz_attempts quiz_attempts_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;


--
-- TOC entry 5474 (class 2606 OID 17073)
-- Name: quiz_attempts quiz_attempts_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5472 (class 2606 OID 17040)
-- Name: quiz_questions quiz_questions_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;


--
-- TOC entry 5475 (class 2606 OID 17099)
-- Name: quiz_responses quiz_responses_attempt_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES public.quiz_attempts(id) ON DELETE CASCADE;


--
-- TOC entry 5476 (class 2606 OID 17104)
-- Name: quiz_responses quiz_responses_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_responses
    ADD CONSTRAINT quiz_responses_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.quiz_questions(id) ON DELETE CASCADE;


--
-- TOC entry 5471 (class 2606 OID 17009)
-- Name: quizzes quizzes_course_offering_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_course_offering_id_fkey FOREIGN KEY (course_offering_id) REFERENCES public.course_offerings(id) ON DELETE CASCADE;


--
-- TOC entry 5494 (class 2606 OID 17477)
-- Name: student_interviews student_interviews_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_interviews
    ADD CONSTRAINT student_interviews_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5491 (class 2606 OID 17423)
-- Name: student_profile_details student_profile_details_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_profile_details
    ADD CONSTRAINT student_profile_details_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5489 (class 2606 OID 17386)
-- Name: student_subjects student_subjects_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.student_subjects
    ADD CONSTRAINT student_subjects_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5449 (class 2606 OID 16533)
-- Name: students students_high_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_high_school_id_fkey FOREIGN KEY (high_school_id) REFERENCES public.high_schools(id);


--
-- TOC entry 5450 (class 2606 OID 16446)
-- Name: students students_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5468 (class 2606 OID 16965)
-- Name: submissions submissions_assignment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_assignment_id_fkey FOREIGN KEY (assignment_id) REFERENCES public.assignments(id) ON DELETE CASCADE;


--
-- TOC entry 5469 (class 2606 OID 16975)
-- Name: submissions submissions_graded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_graded_by_fkey FOREIGN KEY (graded_by) REFERENCES public.users(id);


--
-- TOC entry 5470 (class 2606 OID 16970)
-- Name: submissions submissions_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- TOC entry 5495 (class 2606 OID 17509)
-- Name: teacher_interviews teacher_interviews_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_interviews
    ADD CONSTRAINT teacher_interviews_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.teachers(id) ON DELETE CASCADE;


--
-- TOC entry 5448 (class 2606 OID 16426)
-- Name: teachers teachers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teachers
    ADD CONSTRAINT teachers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5488 (class 2606 OID 17364)
-- Name: user_sessions user_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


-- Completed on 2026-02-25 14:09:01

--
-- PostgreSQL database dump complete
--

\unrestrict QjduKfd9InhMFMAU9AAMVoTRk7K4l20agOUNkdU23cqEGkJWMHFBd3FyRCIebBg

-- Completed on 2026-02-25 14:09:01

--
-- PostgreSQL database cluster dump complete
--

