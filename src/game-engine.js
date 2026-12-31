export class GameEngine {
  constructor(context) {
    this.context = context;
    this.games = new Map();
    this.active = null;
    this.state = null;
  }

  register(game) {
    this.games.set(game.id, game);
    return this;
  }

  start(id) {
    const game = this.games.get(id);
    if (!game) throw new Error(`Gioco non registrato: ${id}`);
    this.stop();
    this.active = game;
    this.state = game.createInitialState(this.context);
    game.start?.(this.context, this.state);
    return this.state;
  }

  update(deltaSeconds) {
    if (!this.active) return;
    this.active.update?.(this.context, this.state, deltaSeconds);
  }

  action(action) {
    if (!this.active) return;
    this.active.handleAction?.(this.context, this.state, action);
  }

  stop() {
    if (!this.active) return;
    this.active.dispose?.(this.context, this.state);
    this.active = null;
    this.state = null;
  }

  get isRunning() {
    return Boolean(this.active);
  }
}
