# Database Setup Guide

## Prerequisites
- PostgreSQL 14+
- Node.js 18+
- pnpm installed

## Initial Setup

1. **Create database:**
```bash
createdb prm_dev
```

2. **Set environment variables:**
```bash
export DB_HOST=localhost
export DB_PORT=5432
export DB_USER=postgres
export DB_PASS=postgres
export DB_NAME=prm_dev
```

Hoặc tạo file `.env`:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASS=postgres
DB_NAME=prm_dev
```

3. **Run migrations and seed data:**
```bash
pnpm db:setup
```

This will:
- Run all migrations
- Seed development data

## Daily Development

### Create new migration:
```bash
pnpm migration:create src/database/migrations/partner/1700001000000-AddEmailColumn
```

### Generate migration from entity changes:
```bash
pnpm migration:generate src/database/migrations/partner/AddEmailColumn -n AddEmailColumn
```

### Run migrations:
```bash
pnpm migration:run
```

### Revert last migration:
```bash
pnpm migration:revert
```

### Check migration status:
```bash
pnpm migration:show
```

### Reset database (revert all migrations then run again):
```bash
pnpm db:reset
```

### Run seeds only:
```bash
pnpm db:seed
```

## Migration Naming Convention

**Format:** `{timestamp}-{DescriptiveName}.ts`

**Ví dụ:**
- `1700000000000-CreatePartnersTable.ts`
- `1700001000000-AddPartnerEmailColumn.ts`
- `1700002000000-CreateCommissionsTable.ts`
- `1700003000000-AddIndexToPartnersStatus.ts`

**Quy tắc:**
- Timestamp: 13 chữ số (milliseconds since epoch)
- PascalCase cho class name
- Mô tả rõ ràng action + table/column
- Group by module in subdirectories (`migrations/partner/`, `migrations/commission/`)

## Migration Structure

```
src/database/
  migrations/
    partner/
      1700000000000-CreatePartnersTable.ts
      1700001000000-AddPartnerEmailColumn.ts
    commission/
      1700002000000-CreateCommissionsTable.ts
    common/
      1700000001000-CreateBaseTables.ts
  seeds/
    development/
      partner.seed.ts
    production/
      admin-user.seed.ts
```

## Troubleshooting

### Migration fails with "relation already exists"
- Check if table already exists in database
- Use `migration:show` to see which migrations have been run
- If needed, manually drop the table and run migration again

### Can't connect to database
- Verify PostgreSQL is running: `pg_isready`
- Check environment variables are set correctly
- Verify database exists: `psql -l`

### Seed data not loading
- Ensure migrations have been run first (`pnpm migration:run`)
- Check seed file path is correct
- Verify NODE_ENV is set to 'development' for dev seeds

## Best Practices

1. **Always test migrations locally before committing**
2. **Use transactions in migrations when possible**
3. **Include both `up()` and `down()` methods**
4. **Don't modify existing migrations, create new ones instead**
5. **Keep migrations small and focused on one change**
6. **Use descriptive names that explain what the migration does**
7. **Group related migrations by module**

