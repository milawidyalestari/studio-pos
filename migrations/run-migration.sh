#!/bin/bash
# ============================================================================
# Studio POS - Database Migration Runner (Linux/Mac)
# ============================================================================

echo "========================================"
echo "Studio POS - Database Migration"
echo "========================================"
echo ""

# Configuration
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-studio_pos}
DB_USER=${DB_USER:-postgres}

# Prompt for password if not set
if [ -z "$DB_PASSWORD" ]; then
    read -sp "Enter PostgreSQL password: " DB_PASSWORD
    echo ""
fi

export PGPASSWORD=$DB_PASSWORD

echo ""
echo "Configuration:"
echo "- Host: $DB_HOST"
echo "- Port: $DB_PORT"
echo "- Database: $DB_NAME"
echo "- User: $DB_USER"
echo ""

# Check if psql is available
if ! command -v psql &> /dev/null; then
    echo "ERROR: psql command not found!"
    echo "Please install PostgreSQL client tools"
    exit 1
fi

# Step 1: Create database
echo "Step 1: Creating database..."
echo ""
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "CREATE DATABASE $DB_NAME;" 2>/dev/null
if [ $? -eq 0 ]; then
    echo "✓ Database created successfully!"
else
    echo "⚠ Database already exists or error occurred. Continuing..."
fi

# Step 2: Run schema migration
echo ""
echo "Step 2: Running schema migration (001_initial_schema.sql)..."
echo ""
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f 001_initial_schema.sql
if [ $? -ne 0 ]; then
    echo "✗ ERROR: Schema migration failed!"
    exit 1
fi
echo "✓ Schema migration completed!"

# Step 3: Run seed data migration
echo ""
echo "Step 3: Running seed data migration (002_seed_data.sql)..."
echo ""
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f 002_seed_data.sql
if [ $? -ne 0 ]; then
    echo "✗ ERROR: Seed data migration failed!"
    exit 1
fi
echo "✓ Seed data migration completed!"

# Step 4: Verify migration
echo ""
echo "Step 4: Verifying migration..."
echo ""
echo "Table count:"
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = 'public';"
echo ""
echo "Admin user:"
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT username, role FROM users WHERE username = 'admin';"

echo ""
echo "========================================"
echo "✓ Migration completed successfully!"
echo "========================================"
echo ""
echo "Default credentials:"
echo "Username: admin"
echo "Password: admin123"
echo ""
echo "⚠ IMPORTANT: Please change the default password after first login!"
echo ""

# Clear password from environment
unset PGPASSWORD
