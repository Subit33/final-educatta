// backend/scripts/createAdmin.js
const bcrypt = require('bcrypt');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

const createAdmin = async () => {
  try {
    // Check if environment variables are loaded
    console.log('Environment variables:');
    console.log('DB_USER:', process.env.DB_USER);
    console.log('DB_HOST:', process.env.DB_HOST);
    console.log('DB_DATABASE:', process.env.DB_DATABASE);
    console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '***' : 'undefined');
    console.log('DB_PORT:', process.env.DB_PORT);

    // Admin user details
    const adminData = {
      first_name: 'Admin',
      last_name: 'User',
      email: 'admin@example.com',
      password: 'admin123', 
      phone_number: '1234567890',
      role: 'admin',
      status: 'active'
    };

    // Hash the password
    const hashedPassword = await bcrypt.hash(adminData.password, 10);
    
    // Insert the admin user
    const query = `
      INSERT INTO users (first_name, last_name, email, password, phone_number, role, status) 
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, first_name, last_name, email, role, status, created_at;
    `;
    
    const values = [
      adminData.first_name,
      adminData.last_name,
      adminData.email,
      hashedPassword,
      adminData.phone_number,
      adminData.role,
      adminData.status
    ];
    
    const result = await pool.query(query, values);
    
    console.log('Admin user created successfully:');
    console.log(result.rows[0]);
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin user:', error);
    process.exit(1);
  }
};

createAdmin();