const pool = require('../database/db');
const Model = require('./model');
const TABLE = 'cards';

class Card extends Model {
  constructor(data) {
    super();

    this.tableName = TABLE;
    this.alias = data.alias || null,
    this.cost = data.cost || null,
    this.description = data.description || null,
    this.attack_point = data.attack_point || null,
    this.defence_point = data.defence_point || null,
    this.img = data.img || null
  }

  static async getAllCards() {
    const [cards] = await pool.query(`select * from ${TABLE}`);

    return cards.map(({ id, ...rest }) => rest);
  }

  static async drawRandomCards() {
    const [cards] = await pool.query(`select * from ${TABLE} order by rand() limit 5`);
    
    return cards.map(({ id, ...rest }) => rest);
  }
}

module.exports = Card;
