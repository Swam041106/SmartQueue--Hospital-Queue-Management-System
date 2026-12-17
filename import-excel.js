const path = require('path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env')
});

const ExcelJS = require('exceljs');
const { pool } = require('../src/db');

const folder = path.join(__dirname, '..', 'data', 'excel');

const cell = (row, col) =>
  String(row.getCell(col).value ?? '').trim();

async function openSheet(filename, sheetName) {
  const book = new ExcelJS.Workbook();

  await book.xlsx.readFile(
    path.join(folder, filename)
  );

  const sheet = book.getWorksheet(sheetName);

  if (!sheet) {
    throw new Error(
      `${filename}: Sheet '${sheetName}' not found`
    );
  }

  return sheet;
}

async function main() {

  const hospitalsSheet = await openSheet(
    'hospitals.xlsx',
    'Hospitals'
  );

  const servicesSheet = await openSheet(
    'services.xlsx',
    'Services'
  );

  const db = await pool.connect();

  let hospitals = 0;
  let services = 0;

  try {

    await db.query('BEGIN');

    // IMPORT HOSPITALS

    for (let i = 2; i <= hospitalsSheet.rowCount; i++) {

      const row = hospitalsSheet.getRow(i);

      const name = cell(row, 1);
      const city = cell(row, 2);
      const address = cell(row, 3);
      const phone = cell(row, 4);

      if (!name && !city) continue;

      if (!name || !city) {
        throw new Error(
          `Hospital row ${i}: name and city required`
        );
      }

      const found = await db.query(
        `SELECT id FROM hospitals
         WHERE lower(trim(name)) = lower($1)
         AND lower(trim(city)) = lower($2)
         LIMIT 1`,
        [name, city]
      );

      if (found.rows.length) {

        await db.query(
          `UPDATE hospitals
           SET address = COALESCE(NULLIF($1, ''), address),
               phone = COALESCE(NULLIF($2, ''), phone)
           WHERE id = $3`,
          [address, phone, found.rows[0].id]
        );

      } else {

        await db.query(
          `INSERT INTO hospitals
           (name, city, address, phone)
           VALUES ($1, $2, $3, $4)`,
          [name, city, address || null, phone || null]
        );

      }

      hospitals++;
    }

    // IMPORT SERVICES

    for (let i = 2; i <= servicesSheet.rowCount; i++) {

      const row = servicesSheet.getRow(i);

      const hospitalName = cell(row, 1);
      const city = cell(row, 2);
      const serviceName = cell(row, 3);
      const description = cell(row, 4);

      if (!hospitalName && !city && !serviceName) {
        continue;
      }

      const mins = Number(row.getCell(5).value);
      const limit = Number(row.getCell(6).value);

      if (
        !hospitalName ||
        !city ||
        !serviceName ||
        !Number.isInteger(mins) ||
        mins < 1 ||
        !Number.isInteger(limit) ||
        limit < 1
      ) {
        throw new Error(
          `Invalid service data at row ${i}`
        );
      }

      const found = await db.query(
        `SELECT id FROM hospitals
         WHERE lower(trim(name)) = lower($1)
         AND lower(trim(city)) = lower($2)
         LIMIT 1`,
        [hospitalName, city]
      );

      if (!found.rows.length) {
        throw new Error(
          `Hospital not found at service row ${i}`
        );
      }

      await db.query(
        `INSERT INTO services
         (
           hospital_id,
           name,
           description,
           avg_service_mins,
           daily_token_limit
         )
         VALUES ($1, $2, $3, $4, $5)

         ON CONFLICT (hospital_id, name)

         DO UPDATE SET
         description = EXCLUDED.description,
         avg_service_mins = EXCLUDED.avg_service_mins,
         daily_token_limit = EXCLUDED.daily_token_limit`,
        [
          found.rows[0].id,
          serviceName,
          description || null,
          mins,
          limit
        ]
      );

      services++;
    }

    await db.query('COMMIT');

    console.log('IMPORT SUCCESSFUL!');
    console.log('Hospitals processed:', hospitals);
    console.log('Services processed:', services);

    const result = await db.query(
      `SELECT
       (SELECT COUNT(*) FROM hospitals)::int AS hospitals,
       (SELECT COUNT(*) FROM services)::int AS services`
    );

    console.log('Database totals:', result.rows[0]);

  } catch (error) {

    await db.query('ROLLBACK');
    throw error;

  } finally {

    db.release();

  }
}

main()
  .catch(error => {
    console.error('Import failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
