const pool = require('../database/db');
const Model = require('./model');
const TABLE = 'match_history';
const usersTable = 'users';

class Match extends Model {
  constructor(data) {
    super();

    this.tableName = TABLE;
    this.player1_id = data.player1_id || null;
    this.player2_id = data.player2_id || null;
    this.winner_id = data.winner_id || null;
  }

  static async getAllMatchesHistory(page) {
    const [total] = await pool.query(`
      select count(*) as total from ${TABLE};
    `);

    const limit = 15;
    const offset = (page - 1) * limit;

    const [matches] = await pool.query(`
      select m.id, 
      ifnull(p1.username, '✖️') as player_one, 
      ifnull(p2.username, '✖️') as player_two, 
      ifnull(w.username, '✖️') as winner,
      m.match_date as date
      from ${TABLE} as m
      left join ${usersTable} as p1 on m.player1_id = p1.id
      left join ${usersTable} as p2 on m.player2_id = p2.id
      left join ${usersTable} as w on m.winner_id = w.id
      where m.id <= (? - ?)
      order by m.id desc
      limit ?;
    `, [total[0].total, offset, limit]);

    const obj = {
      matches,
      ...total[0]
    }

    return obj;
  }

  static async getUserHistoryStats(user_id) {
    const [matches] = await pool.query(`
      select row_number() over (order by m.id) AS id, 
      ifnull(p1.username, '✖️') as player_one, 
      ifnull(p2.username, '✖️') as player_two,
      ifnull(w.username, '✖️') as winner,
      m.match_date as date
      from ${TABLE} as m
      left join ${usersTable} as p1 on m.player1_id = p1.id
      left join ${usersTable} as p2 on m.player2_id = p2.id
      left join ${usersTable} as w on m.winner_id = w.id
      where p1.id = ? OR p2.id = ?
      order by m.id desc;
    `, [user_id, user_id]);

    return matches;
  };

  static async getUsersHistory(user_id, page) {
    const [total] = await pool.query(`
      select count(*) as total from ${TABLE} as m
      left join ${usersTable} as p1 on m.player1_id = p1.id
      left join ${usersTable} as p2 on m.player2_id = p2.id
      where p1.id = ? or p2.id = ?;
    `, [user_id, user_id]);

    const limit = 15;
    const offset = (page - 1) * limit;

    const [matches] = await pool.query(`
      select row_number() over (order by m.id) AS id, 
      ifnull(p1.username, '✖️') as player_one, 
      ifnull(p2.username, '✖️') as player_two,
      ifnull(w.username, '✖️') as winner,
      m.match_date as date
      from ${TABLE} as m
      left join ${usersTable} as p1 on m.player1_id = p1.id
      left join ${usersTable} as p2 on m.player2_id = p2.id
      left join ${usersTable} as w on m.winner_id = w.id
      where p1.id = ? OR p2.id = ?
      order by m.id desc
      limit ? offset ?;
    `, [user_id, user_id, limit, offset]);

    const obj = {
      matches,
      ...total[0]
    }

    return obj;
  }
}

module.exports = Match;
