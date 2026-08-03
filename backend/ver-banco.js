cat << 'EOF' > ver-banco.js
import { pool } from './src/db.js';

async function verTabelas() {
  try {
    const { rows } = await pool.query(`
      SELECT table_name, column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name IN ('clientes', 'usuarios')
      ORDER BY table_name, ordinal_position;
    `);
    console.table(rows);
  } catch (error) {
    console.error("Erro ao buscar tabelas:", error);
  } finally {
    process.exit();
  }
}

verTabelas();
EOF
node ver-banco.js
