-- Create Umami Analytics database
-- This script runs automatically when PostgreSQL container starts for the first time

-- Create umami database if it doesn't exist
SELECT 'CREATE DATABASE umami'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'umami')\gexec

-- Grant privileges to postgres user
GRANT ALL PRIVILEGES ON DATABASE umami TO postgres;

