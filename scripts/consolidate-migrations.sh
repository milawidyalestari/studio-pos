#!/bin/bash
# Script untuk menggabungkan semua file migration menjadi satu file

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MIGRATIONS_DIR="$PROJECT_ROOT/supabase/migrations"
OUTPUT_FILE="$PROJECT_ROOT/database/supabase-complete-migration.sql"

echo "=== Consolidating Supabase Migrations ==="
echo "Source: $MIGRATIONS_DIR"
echo "Output: $OUTPUT_FILE"
echo ""

# Create output directory if not exists
mkdir -p "$(dirname "$OUTPUT_FILE")"

# Header
cat > "$OUTPUT_FILE" << 'EOF'
-- ============================================
-- SUPABASE COMPLETE MIGRATION
-- Generated: $(date '+%Y-%m-%d %H:%M:%S')
-- ============================================
-- This file consolidates all migration files
-- Execute this in Supabase SQL Editor
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Start transaction
BEGIN;

EOF

# Get all SQL files sorted by name
echo "Found migration files:"
ls -1 "$MIGRATIONS_DIR"/*.sql 2>/dev/null | while read file; do
    echo "  - $(basename "$file")"
done
echo ""

# Process each file
for file in "$MIGRATIONS_DIR"/*.sql; do
    if [ -f "$file" ]; then
        filename=$(basename "$file")
        echo "Processing: $filename"
        
        echo "" >> "$OUTPUT_FILE"
        echo "-- ============================================" >> "$OUTPUT_FILE"
        echo "-- Migration: $filename" >> "$OUTPUT_FILE"
        echo "-- ============================================" >> "$OUTPUT_FILE"
        echo "" >> "$OUTPUT_FILE"
        
        cat "$file" >> "$OUTPUT_FILE"
        echo "" >> "$OUTPUT_FILE"
    fi
done

# Footer
cat >> "$OUTPUT_FILE" << 'EOF'

-- Commit transaction
COMMIT;

-- ============================================
-- Migration Complete
-- ============================================
EOF

echo ""
echo "=== Consolidation Complete ==="
echo "Output file: $OUTPUT_FILE"
echo "File size: $(du -h "$OUTPUT_FILE" | cut -f1)"
echo ""
echo "Next steps:"
echo "1. Open Supabase Dashboard > SQL Editor"
echo "2. Copy-paste the content of: $OUTPUT_FILE"
echo "3. Click 'Run' to execute"
echo ""
