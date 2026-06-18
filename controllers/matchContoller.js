const Match = require('../models/matches');
const checkToken = require('../controllers/token');

class MatchController {
  static async getUsersHistoryStats(req, res) {
    const token = checkToken(req.cookies.token);
    const matches = await Match.getUserHistoryStats(token.id);

    let matchWin = 0;
    let matchLose = 0;
    
    matches.forEach((el) => {
      if (el.winner.toLowerCase() === token.username.toLowerCase()) {
        matchWin++;
      } else {
        matchLose++;
      }
    })
    
    let winRatePersentage = Math.round((matchWin * 100.0) / (matchWin + matchLose));

    res.json({
      matchWin,
      matchLose,
      winRatePersentage
    });
  }

  static async getUsersHistory(req, res) {
    const token = checkToken(req.cookies.token);
    const result = await Match.getUsersHistory(token.id, Number(req.query.page));

    result.matches.map((match) => {
      if (match.player_two.toLowerCase() === token.username.toLowerCase()) {
        let temp = match.player_one;
        match.player_one = match.player_two;
        match.player_two = temp;
      }

      if (match.winner.toLowerCase() === token.username.toLowerCase()) {
        match.winner = 'You';
      }

      match.player_one = 'You';

      match.date = new Date(match.date).toLocaleString().replace(',', '')

      return match;
    });

    result.total = result.total > 15 ? Math.ceil(result.total / 15) : 0;

    res.json(result);
  }

  static async getGlobalHistory(req, res) {
    const result = await Match.getAllMatchesHistory(Number(req.query.page));

    result.matches.map((match) => {
      match.date = new Date(match.date).toLocaleString().replace(',', '');

      return match;
    });

    result.total = result.total > 15 ? Math.ceil(result.total / 15) : 0;

    res.json(result);
  }
}

module.exports = MatchController;
