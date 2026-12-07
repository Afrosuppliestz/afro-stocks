-- Adds an optional phone number field to profiles (e.g. for admin contact info).
--
-- Run this once in Supabase: Project > SQL Editor > paste > Run.

alter table profiles add column phone text;
