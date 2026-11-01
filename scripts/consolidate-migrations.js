#!/usr/bin/env node
/**
 * Script untuk menggabungkan semua file migration menjadi satu file
 * Node.js Script
 */

const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const migrationsDir = path.join(projectRoot, 'supabase', 'migrations');
const outputFile = path.join(projectRoot, 'database', 'supabase-complete-migration.sql');

console.log('=== Consolidating Supabase Migrations ===');
console.log(`Source: ${migrationsDir}`);
console.log(`Output: ${outputFile}`);
console.log('');

// Ensure output directory exists
const outputDir = path.dirname(outputFile);
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Header
let content = `-- ============================================
-- SUPABASE COMPLETE MIGRATION
-- Generated: ${new Date().toISOString()}
-- ============================================
-- This file consolidates all migration files
-- Execute this in Supabase SQL Editor
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Start transaction
BEGIN;

`;

// Get all SQL files sorted by name
const files = fs.readdirSync(migrationsDir)
  .filter(file => file.endsWith('.sql'))
  .sort();

console.log(`Found ${files.length} migration files:`);
files.forEach(file => {
  console.log(`  - ${file}`);
});
console.log('');

// Process each file
files.forEach(file => {
  console.log(`Processing: ${file}`);
  
  const filePath = path.join(migrationsDir, file);
  const fileContent = fs.readFileSync(filePath, 'utf8');
  
  content += `
-- ============================================
-- Migration: ${file}
-- ============================================

${fileContent}

`;
});

// Footer
content += `
-- Commit transaction
COMMIT;

-- ============================================
-- Migration Complete
-- ============================================
`;

// Write to output file
fs.writeFileSync(outputFile, content, 'utf8');

const stats = fs.statSync(outputFile);
const fileSizeInKB = (stats.size / 1024).toFixed(2);

console.log('');
console.log('=== Consolidation Complete ===');
console.log(`Output file: ${outputFile}`);
console.log(`File size: ${fileSizeInKB} KB`);
console.log('');
console.log('Next steps:');
console.log('1. Open Supabase Dashboard > SQL Editor');
console.log(`2. Copy-paste the content of: ${outputFile}`);
console.log('3. Click \'Run\' to execute');
console.log('');
