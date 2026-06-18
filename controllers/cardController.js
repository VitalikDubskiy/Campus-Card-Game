const Card = require('../models/cards');

class CardController {
  static async getCards(req, res) {
    res.json(await Card.getAllCards());
  }
}

module.exports = CardController;
