SELECT 'CREATE DATABASE sushi_store_test'
WHERE NOT EXISTS (
    SELECT 1 FROM pg_database WHERE datname = 'sushi_store_test'
)
\gexec
