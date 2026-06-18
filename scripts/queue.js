class Queue {
    constructor () {
        this.matchmakingQueue = [];
    }

    has(user) {
        return this.matchmakingQueue.includes(user);
    }
    
    add (userId) {
        this.matchmakingQueue.push(userId);
    }

    shift () {
        return this.matchmakingQueue.shift();
    }

    remove (userId) {
        this.matchmakingQueue = this.matchmakingQueue.filter(id => id !== userId);
    }

    get size () {
        return this.matchmakingQueue.length;
    }
}

module.exports = Queue;