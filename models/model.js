const pool = require('../database/db');
const bcrypt = require('bcrypt');
const salt = 12;

class Model {
  constructor() {}

  async save() {
    const data = { ...this };
    delete data.tableName;

    if (data.password) {
      data.password_hash = await bcrypt.hash(data.password, salt);
      delete data.password;
    }

    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map(() => '?').join(', ');

    await pool.query(`insert into ${this.tableName} (${keys})
      values (${placeholders})`, values);
  }
}

module.exports = Model;
