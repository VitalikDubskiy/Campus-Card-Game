const pool = require('../database/db');
const bcrypt = require('bcrypt');
const salt = 12;
const jwt = require('jsonwebtoken');
const JWTSECRET = 'race01';
const Model = require('./model');
const TABLE = 'users';

class User extends Model {
  constructor(data) {
    super();

    this.tableName = TABLE;
    this.username = data.username || null;
    this.password = data.password || null;
    this.email = data.email || null;
    this.avatar = data.avatar || null;
    this.points = data.points || null;
  }

  static async findUser(username, password) {
    const [data] = await pool.query(`
      select id, username, avatar, password_hash
      from ${TABLE}
      where username = ?`, [username]);

    const user = data[0];

    if (data.length === 0 || !(await bcrypt.compare(password, user.password_hash))) {
      return null;
    }

    return {
      id: user.id,
      avatar: user.avatar
    }
  }

  static async findUserByEmailOrId(identifier) {
    const strIdentifier = String(identifier);
    const isEmail = strIdentifier.endsWith('@gmail.com');
    const queryField = isEmail ? 'email' : 'id';

    const [data] = await pool.query(`
    select id, password_hash
    from ${TABLE}
    where ${queryField} = ?`, [identifier]);
    
    const user = data[0];

    if (data.length === 0) {
      return null;
    }

    return {
      id: user.id,
      password_hash: user.password_hash
    }
  }

  static async getProfile(user_id) {
    const [data] = await pool.query(`
      select id, username, email, avatar, points
      from ${TABLE}
      where id = ?`, [user_id]
    );

    if (data.length === 0) {
      return null;
    }

    const rank = await User.getYourRank(data[0].id, data[0].points);

    return {
      ...data[0],
      rank
    }
  }

  static async getYourRank(user_id, points) {
    const [data] = await pool.query(`
      select user_rank
      from (
        select id,
        row_number() over (order by points desc) as user_rank
        from users
        where points >= ?
      ) as leader_board
      where id = ?;
    `, [points, user_id]);

    if (data.length === 0) {
      return null;
    }

    return data[0].user_rank;
  }

  static async resetPassword(user_id, password_hash) {
    const bcryptPassword = await bcrypt.hash(password_hash, salt);

    await pool.query(`
      update users
      set password_hash = ?
      where id = ?
    `, [bcryptPassword, user_id]);
  }

  static async changeUserData(data) {
    const { id, username, email, avatar } = data;

    try {
      const result = await pool.query(`
        update ${TABLE}
        set username = ?, email = ?, avatar = ?
        where id = ?
      `, [username, email, avatar, id]);

      const token = jwt.sign({ id, username, avatar }, JWTSECRET);
      
      return {
        success: true,
        token 
      };
    } catch (e) {
      return {
        success: false,
        message: `User with such ${e.message.split('users.')[1].slice(0, -1).toUpperCase()} already exists!`
      };
    }
  }

  static async updatePoints(data) {
    const { id, points } = data;

    try {
      await pool.query(`
        update ${TABLE}
        set points = greatest(0, points + ?)
        where id = ?
    `, [points, id]);
        console.log(`updated ${points} for ${id}`);
    } catch (e) {
      console.log(`Troubles with updatePoints!`);
      console.log(e.message);
    }
  }

  static async deleteAccount(data) {
    const { id, username, email } = data;

    return await pool.query(`
      delete from ${TABLE} 
      where id = ? and username = ? and email = ?`, [id, username, email]
    );
  }

  static async getLeaders(page) {
    const [total] = await pool.query(`
      select count(*) as total from ${TABLE};
    `);

    const limit = 15;
    const offset = (page - 1) * limit;

    const [leaders] = await pool.query(`
      select *
      from (
        select id, username, avatar, points,
          row_number() over (order by points desc) as user_rank
        from ${TABLE}
      ) as leader_board
      where user_rank > ? and user_rank <= ?;
    `, [offset, offset + limit]);
  
    const obj = {
      leaders,
      ...total[0]
    }

    return obj;
  }
}

module.exports = User;
