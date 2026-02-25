const db = require('../config/db');

class User {
  static async create(userData) {
    const { email, password, role, first_name, last_name } = userData;
    const query = `
      INSERT INTO public.users (email, password, role, first_name, last_name)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `;
    const values = [email, password, role, first_name, last_name];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async findByEmail(email) {
    const query = 'SELECT * FROM public.users WHERE email = $1';
    const result = await db.query(query, [email]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM public.users WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = User;